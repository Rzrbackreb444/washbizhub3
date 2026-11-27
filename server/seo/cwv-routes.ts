/**
 * Core Web Vitals (RUM) routes — Enterprise Grade Hardened
 *  POST /api/rum            — public beacon endpoint, accepts a small payload
 *  GET  /api/admin/cwv/p75  — admin-only p75 over last N days per metric
 *
 * Payload accepted (all fields validated, anything else dropped):
 *   { path, metric, value, rating?, navigationType? }
 */
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { db } from "../db";
import { cwvSamples } from "@shared/schema";
import { sql } from "drizzle-orm";
import { requireAdmin } from "../services/unified-auth";

const ALLOWED_METRICS = new Set(["LCP", "INP", "CLS", "FCP", "TTFB"]);

const beaconSchema = z.object({
  path: z.string().max(512),
  metric: z.string().max(16),
  value: z.number().finite(),
  rating: z.string().max(16).optional(),
  navigationType: z.string().max(32).optional(),
});

// In-process rate limit with memory bounds: max 60 inserts/min per IP.
const ipBucket = new Map<string, { count: number; reset: number }>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 60;
const MAX_BUCKET_SIZE = 10_000; // Prevent memory exhaustion via IP spoofing

function rateLimit(ip: string): boolean {
  const now = Date.now();
  
  // Prune map if it grows too large
  if (ipBucket.size > MAX_BUCKET_SIZE) {
    for (const [key, val] of ipBucket.entries()) {
      if (val.reset < now) ipBucket.delete(key);
    }
  }

  const cur = ipBucket.get(ip);
  if (!cur || cur.reset < now) {
    ipBucket.set(ip, { count: 1, reset: now + RATE_WINDOW_MS });
    return true;
  }
  if (cur.count >= RATE_MAX) return false;
  cur.count++;
  return true;
}

function clientIp(req: Request): string {
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string") return xff.split(",")[0].trim();
  return req.ip || "unknown";
}

export function registerCwvRoutes(app: Express): void {
  // Public beacon — accepts JSON or sendBeacon-style text payload
  app.post("/api/rum", async (req: Request, res: Response) => {
    try {
      if (!rateLimit(clientIp(req))) {
        return res.status(204).end();
      }

      let payload: any = req.body;
      if (typeof payload === "string") {
        try {
          payload = JSON.parse(payload);
        } catch {
          return res.status(204).end();
        }
      }

      const parsed = beaconSchema.safeParse(payload);
      if (!parsed.success) return res.status(204).end();

      const metric = parsed.data.metric.toUpperCase();
      if (!ALLOWED_METRICS.has(metric)) return res.status(204).end();

      let value = parsed.data.value;
      if (metric === "CLS") {
        if (value < 0 || value > 5) return res.status(204).end();
      } else {
        if (value < 0 || value > 60_000) return res.status(204).end();
      }

      const path = parsed.data.path.split("?")[0].split("#")[0].slice(0, 512);

      await db.insert(cwvSamples).values({
        path,
        metric,
        value,
        rating: parsed.data.rating?.slice(0, 16),
        navigationType: parsed.data.navigationType?.slice(0, 32),
      });

      res.status(204).end();
    } catch (err) {
      res.status(204).end();
    }
  });

  // Admin: p75 per metric over the last N days with strict error handling & telemetry
  app.get(
    "/api/admin/cwv/p75",
    requireAdmin,
    async (req: Request, res: Response) => {
      try {
        const days = Math.min(Math.max(Number(req.query.days) || 7, 1), 90);
        const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

        const rows = await db.execute(sql`
          SELECT metric,
                 percentile_cont(0.75) WITHIN GROUP (ORDER BY value) AS p75,
                 percentile_cont(0.5)  WITHIN GROUP (ORDER BY value) AS p50,
                 COUNT(*)::int AS samples
          FROM ${cwvSamples}
          WHERE ts >= ${since}
          GROUP BY metric
          ORDER BY metric
        `);

        const worstLcp = await db.execute(sql`
          SELECT path,
                 percentile_cont(0.75) WITHIN GROUP (ORDER BY value) AS p75,
                 COUNT(*)::int AS samples
          FROM ${cwvSamples}
          WHERE metric = 'LCP' AND ts >= ${since}
          GROUP BY path
          HAVING COUNT(*) >= 3
          ORDER BY p75 DESC
          LIMIT 10
        `);

        res.json({
          windowDays: days,
          metrics: (rows as any).rows || rows,
          worstLcp: (worstLcp as any).rows || worstLcp,
        });
      } catch (err: any) {
        console.error("[cwv/p75] query failed:", err?.message || err);
        res.status(500).json({ error: "cwv query failed", message: err?.message });
      }
    },
  );
}