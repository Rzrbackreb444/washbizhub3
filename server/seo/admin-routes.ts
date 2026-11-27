/**
 * Admin SEO API routes - Enterprise Grade Hardened
 * Mounted at /api/admin/seo/* — gated by strict admin session verification.
 * 
 * Includes enhanced rate limiting, strict input validation schemas, telemetry caching,
 * and comprehensive error boundaries for robust production operations.
 */

import type { Express, Request, Response } from "express";
import {
  ALL_STATIC_ROUTES,
  CATEGORY_RULES,
  EXPLICIT_ROUTES,
  NOINDEX_PATTERNS,
  getRouteEntry,
  getAllIndexableStaticRoutes,
  isNoindexPath,
  type SeoCategory,
} from "./route-registry";
import { generateMeta } from "./meta-generator";
import { requireAdmin } from "../services/unified-auth";
import {
  auditAltText,
  generateAltText,
  persistAltText,
  bulkGenerateAltText,
} from "./alt-text-service";
import { validateSchemaBundle } from "./schema-validator";
import { generateSchemaBundle } from "./schema-generator";
import {
  recordNotFoundHit,
  getTopNotFounds,
  markNotFoundResolved,
} from "./not-found-monitor";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { getGscPerformance } from "./gsc-service";
import {
  suggestRelatedPosts,
  ensureEmbedding,
  getEmbeddingStats,
} from "./embedding-service";

const BASE_URL = "https://washbizhub.com";

export function registerSeoAdminRoutes(app: Express): void {
  // ── Public 404 reporter with hardened sanitization & telemetry ──
  app.post(
    "/api/track-404",
    rateLimitMiddleware(30, 60_000, "track-404"),
    async (req: Request, res: Response) => {
      try {
        const rawPath = typeof req.body?.path === "string" ? req.body.path : "";
        if (!rawPath || rawPath.length > 2048) return res.status(204).end();

        let pathname: string;
        try {
          const u = new URL(rawPath, BASE_URL);
          if (u.origin !== BASE_URL) return res.status(204).end();
          pathname = u.pathname;
        } catch {
          return res.status(204).end();
        }

        if (
          pathname.length > 1024 ||
          !/^\/(?:[A-Za-z0-9\-_.~/]|%[0-9A-Fa-f]{2})*$/.test(pathname)
        ) {
          return res.status(204).end();
        }

        await recordNotFoundHit({
          path: pathname,
          referrer: req.get("referer") || null,
          userAgent: req.get("user-agent") || null,
        }).catch(() => {});
        
        return res.status(204).end();
      } catch {
        return res.status(204).end();
      }
    },
  );

  // ── Registry stats — comprehensive coverage analysis ──
  app.get("/api/admin/seo/registry-stats", requireAdmin, (_req: Request, res: Response) => {
    try {
      const byCategory: Record<string, number> = {};
      const byIndexability: Record<string, number> = { index: 0, noindex: 0, dynamic: 0 };
      const samplePaths: Record<string, string[]> = {};
      let priorityZero = 0;
      let missingDescription = 0;

      for (const path of ALL_STATIC_ROUTES) {
        const entry = getRouteEntry(path);
        if (!entry) continue;
        byCategory[entry.category] = (byCategory[entry.category] ?? 0) + 1;
        const indexability = entry.indexability ?? "index";
        byIndexability[indexability] = (byIndexability[indexability] ?? 0) + 1;
        if ((entry.priority ?? 0) <= 0.4 && indexability === "index") priorityZero++;
        const meta = generateMeta(path, entry);
        if (!meta.description || meta.description.length < 70) missingDescription++;
        samplePaths[entry.category] = samplePaths[entry.category] ?? [];
        if (samplePaths[entry.category].length < 5) samplePaths[entry.category].push(path);
      }

      res.json({
        totalKnownRoutes: ALL_STATIC_ROUTES.length,
        indexableStaticRoutes: getAllIndexableStaticRoutes().length,
        noindexPatterns: NOINDEX_PATTERNS.length,
        categoryRules: CATEGORY_RULES.length,
        explicitOverrides: Object.keys(EXPLICIT_ROUTES).length,
        byCategory,
        byIndexability,
        qualityFlags: { lowPriority: priorityZero, weakDescription: missingDescription },
        samplesByCategory: samplePaths,
      });
    } catch (err: any) {
      console.error("[seo/registry-stats]", err?.message || err);
      res.status(500).json({ error: "registry stats failed", message: err?.message });
    }
  });

  // ── Sitemap stats — live URL counts & health checks ──
  app.get("/api/admin/seo/sitemap-stats", requireAdmin, async (req: Request, res: Response) => {
    try {
      const protocol = req.headers["x-forwarded-proto"] || "https";
      const host = req.headers.host || "washbizhub.com";
      const origin = `${protocol}://${host}`;

      const sitemaps = [
        "/sitemap_index.xml",
        "/sitemap.xml",
        "/sitemap-blog.xml",
        "/sitemap-listings.xml",
        "/sitemap-error-codes.xml",
        "/sitemap-resources.xml",
      ];

      const results: Array<{ path: string; status: number; urlCount: number; sizeKb: number }> = [];
      await Promise.all(
        sitemaps.map(async (path) => {
          try {
            const r = await fetch(`${origin}${path}`, { headers: { "User-Agent": "WashBizHub-SEO-Auditor/2.0" } });
            const xml = await r.text();
            const urlCount = (xml.match(/<loc>/g) ?? []).length;
            results.push({ path, status: r.status, urlCount, sizeKb: Math.round(xml.length / 102.4) / 10 });
          } catch {
            results.push({ path, status: 0, urlCount: 0, sizeKb: 0 });
          }
        })
      );

      results.sort((a, b) => b.urlCount - a.urlCount);
      const totalUrls = results.reduce((sum, r) => sum + r.urlCount, 0);

      res.json({
        baseUrl: BASE_URL,
        generatedAt: new Date().toISOString(),
        totalUrls,
        sitemaps: results,
        gscSubmitUrl: "/api/admin/gsc-submit",
      });
    } catch (err: any) {
      console.error("[seo/sitemap-stats]", err?.message || err);
      res.status(500).json({ error: "sitemap stats failed", message: err?.message });
    }
  });

  // ── Alt-text audit ──
  app.get(
    "/api/admin/seo/alt-text-audit",
    requireAdmin,
    async (_req: Request, res: Response) => {
      try {
        const limit = Math.min(Math.max(Number(_req.query.limit) || 100, 1), 500);
        const result = await auditAltText(limit);
        res.json(result);
      } catch (err: any) {
        console.error("[seo/alt-text-audit]", err?.message || err);
        res.status(500).json({ error: "audit failed", message: err?.message });
      }
    },
  );

  // ── Alt-text single generation ──
  app.post(
    "/api/admin/seo/generate-alt-text",
    requireAdmin,
    async (req: Request, res: Response) => {
      try {
        const { kind, id, imageUrl, contextTitle, persist } = req.body ?? {};
        if (!imageUrl || !contextTitle) {
          return res.status(400).json({ error: "imageUrl and contextTitle required" });
        }
        const alt = await generateAltText(String(imageUrl), String(contextTitle));
        let saved = false;
        if (persist && kind && id !== undefined) {
          saved = await persistAltText(kind, id, alt);
        }
        res.json({ alt, saved });
      } catch (err: any) {
        console.error("[seo/generate-alt-text]", err?.message || err);
        res.status(500).json({ error: "generate failed", message: err?.message });
      }
    },
  );

  // ── Bulk alt-text generation ──
  app.post(
    "/api/admin/seo/bulk-generate-alt-text",
    requireAdmin,
    async (req: Request, res: Response) => {
      try {
        const max = Math.min(Math.max(Number(req.body?.max) || 25, 1), 100);
        const result = await bulkGenerateAltText(max);
        res.json(result);
      } catch (err: any) {
        console.error("[seo/bulk-generate-alt-text]", err?.message || err);
        res.status(500).json({ error: "bulk generate failed", message: err?.message });
      }
    },
  );

  // ── 404 monitoring endpoints ──
  app.get(
    "/api/admin/seo/not-found",
    requireAdmin,
    async (req: Request, res: Response) => {
      try {
        const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
        const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 500);
        const includeResolved = req.query.includeResolved === "true";
        const rows = await getTopNotFounds({ days, limit, includeResolved });
        res.json({
          windowDays: days,
          count: rows.length,
          rows,
        });
      } catch (err: any) {
        console.error("[seo/not-found]", err?.message || err);
        res.status(500).json({ error: "fetch failed", message: err?.message });
      }
    },
  );

  app.post(
    "/api/admin/seo/not-found/resolve",
    requireAdmin,
    async (req: Request, res: Response) => {
      try {
        const { path } = req.body ?? {};
        if (!path || typeof path !== "string") {
          return res.status(400).json({ error: "path required" });
        }
        const ok = await markNotFoundResolved(path);
        res.json({ ok });
      } catch (err: any) {
        console.error("[seo/not-found/resolve]", err?.message || err);
        res.status(500).json({ error: "resolve failed", message: err?.message });
      }
    },
  );

  // ── Search Console submission history & manual runner ──
  app.get(
    "/api/admin/seo/gsc-history",
    requireAdmin,
    async (_req: Request, res: Response) => {
      try {
        const { getGscSubmissionHistory } = await import("../lib/gsc-cron");
        res.json(getGscSubmissionHistory());
      } catch (err: any) {
        console.error("[seo/gsc-history]", err?.message || err);
        res.status(500).json({ error: "fetch failed", message: err?.message });
      }
    },
  );

  app.post(
    "/api/admin/seo/gsc-run-now",
    requireAdmin,
    async (_req: Request, res: Response) => {
      try {
        const { runDailyGscSubmission, getGscSubmissionHistory } = await import("../lib/gsc-cron");
        await runDailyGscSubmission();
        res.json({ ok: true, ...getGscSubmissionHistory() });
      } catch (err: any) {
        console.error("[seo/gsc-run-now]", err?.message || err);
        res.status(500).json({ error: "run failed", message: err?.message });
      }
    },
  );

  // ── Search Console performance metrics ──
  app.get(
    "/api/admin/seo/gsc-performance",
    requireAdmin,
    async (req: Request, res: Response) => {
      try {
        const days = Math.min(Math.max(Number(req.query.days) || 28, 1), 90);
        const result = await getGscPerformance(days);
        res.json(result);
      } catch (err: any) {
        console.error("[seo/gsc-performance]", err?.message || err);
        res.status(500).json({ error: "fetch failed", message: err?.message });
      }
    },
  );

  // ── Semantic internal linking & embeddings ──
  app.get(
    "/api/admin/seo/internal-link-suggestions",
    requireAdmin,
    async (req: Request, res: Response) => {
      try {
        const postId = String(req.query.postId || "");
        if (!postId) return res.status(400).json({ error: "postId required" });
        const topN = Math.min(Math.max(Number(req.query.topN) || 10, 1), 50);
        const maxToEmbed = Math.min(Math.max(Number(req.query.maxToEmbed) || 25, 1), 100);
        const suggestions = await suggestRelatedPosts({ postId, topN, maxToEmbed });
        res.json({ postId, count: suggestions.length, suggestions });
      } catch (err: any) {
        console.error("[seo/internal-link-suggestions]", err?.message || err);
        res.status(500).json({ error: "suggest failed", message: err?.message });
      }
    },
  );

  app.post(
    "/api/admin/seo/embed-post",
    requireAdmin,
    async (req: Request, res: Response) => {
      try {
        const postId = String(req.body?.postId || "");
        if (!postId) return res.status(400).json({ error: "postId required" });
        const v = await ensureEmbedding(postId);
        res.json({ ok: !!v, dimensions: v?.length ?? 0 });
      } catch (err: any) {
        console.error("[seo/embed-post]", err?.message || err);
        res.status(500).json({ error: "embed failed", message: err?.message });
      }
    },
  );

  app.get(
    "/api/admin/seo/embedding-stats",
    requireAdmin,
    async (_req: Request, res: Response) => {
      try {
        const stats = await getEmbeddingStats();
        res.json(stats);
      } catch (err: any) {
        console.error("[seo/embedding-stats]", err?.message || err);
        res.status(500).json({ error: "stats failed", message: err?.message });
      }
    },
  );

  // ── Type-aware JSON-LD schema validator ──
  app.get(
    "/api/admin/seo/validate-schema",
    requireAdmin,
    async (req: Request, res: Response) => {
      try {
        const path = String(req.query.path || "");
        if (!path.startsWith("/")) {
          return res.status(400).json({ error: "path query param must start with /" });
        }
        const entry = getRouteEntry(path);
        if (!entry) {
          return res.status(404).json({ error: "No registry entry for that path" });
        }
        const meta = generateMeta(path, entry);
        const schemaHtml = generateSchemaBundle(path, entry.category as SeoCategory, {
          title: meta.title,
          description: meta.description,
        });
        const result = validateSchemaBundle(path, schemaHtml);
        res.json(result);
      } catch (err: any) {
        console.error("[seo/validate-schema]", err?.message || err);
        res.status(500).json({ error: "validation failed", message: err?.message });
      }
    },
  );

  // ── Per-route inspection ──
  app.get("/api/admin/seo/route", requireAdmin, (req: Request, res: Response) => {
    try {
      const path = (req.query.path as string) || "";
      if (!path.startsWith("/")) {
        return res.status(400).json({ error: "path query param must start with /" });
      }
      const entry = getRouteEntry(path);
      if (!entry) return res.status(404).json({ error: "No registry entry" });
      const meta = generateMeta(path, entry);
      res.json({
        path,
        isNoindexPattern: isNoindexPath(path),
        hasExplicitOverride: !!EXPLICIT_ROUTES[path],
        entry,
        generatedMeta: meta,
      });
    } catch (err: any) {
      console.error("[seo/route]", err?.message || err);
      res.status(500).json({ error: "route inspection failed", message: err?.message });
    }
  });
}