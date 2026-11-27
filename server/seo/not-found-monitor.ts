/**
 * 404 monitoring middleware — Enterprise Grade Hardened
 * Records every HTML 404 (not API, not asset) into the `not_found_log` table, 
 * aggregating by path. Writes are fire-and-forget so they never block the response.
 *
 * Use to find broken inbound links that should get 301 redirects.
 */

import type { Request, Response, NextFunction } from "express";
import { db } from "../db";
import { notFoundLog } from "@shared/schema";
import { sql, desc, gte } from "drizzle-orm";

const SKIP_PREFIXES = [
  "/api/",
  "/assets/",
  "/static/",
  "/_next/",
  "/favicon",
  "/robots.txt",
  "/sitemap",
  "/llms",
  "/.well-known/",
];

const SKIP_EXTENSIONS = [
  ".js",
  ".css",
  ".map",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".svg",
  ".webp",
  ".ico",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".mp4",
  ".webm",
  ".pdf",
  ".xml",
  ".txt",
  ".json",
];

function shouldLog(req: Request): boolean {
  try {
    const p = req.path || "";
    if (!p || p.length > 1000) return false;
    if (req.method !== "GET") return false;
    for (const pre of SKIP_PREFIXES) if (p.startsWith(pre)) return false;
    for (const ext of SKIP_EXTENSIONS) if (p.endsWith(ext)) return false;
    if (/wp-(admin|login|content|includes|json)/i.test(p)) return false;
    if (/\.(php|asp|aspx|cgi)$/i.test(p)) return false;
    const accept = req.get("accept") || "";
    if (!accept.includes("text/html") && !accept.includes("*/*")) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Typed payload writer — preferred entry point. No Request dependency, so
 * callers can route through it from any context (middleware, public reporter
 * endpoint, background job) without spoofing Express objects.
 */
export async function recordNotFoundHit(payload: {
  path: string;
  referrer?: string | null;
  userAgent?: string | null;
}): Promise<void> {
  try {
    const path = (payload.path || "").substring(0, 1024);
    if (!path) return;
    const referrer = payload.referrer ? payload.referrer.substring(0, 1024) : null;
    const userAgent = payload.userAgent ? payload.userAgent.substring(0, 512) : null;
    
    await db
      .insert(notFoundLog)
      .values({ path, referrer, userAgent, hits: 1 })
      .onConflictDoUpdate({
        target: notFoundLog.path,
        set: {
          hits: sql`${notFoundLog.hits} + 1`,
          lastSeen: new Date(),
          referrer: referrer ?? notFoundLog.referrer,
          userAgent: userAgent ?? notFoundLog.userAgent,
        },
      });
  } catch (err: any) {
    console.warn("[404-monitor] insert failed:", err?.message || err);
  }
}

export async function recordNotFound(req: Request): Promise<void> {
  try {
    if (!shouldLog(req)) return;
    await recordNotFoundHit({
      path: req.path,
      referrer: req.get("referer") || null,
      userAgent: req.get("user-agent") || null,
    });
  } catch {
    // swallow
  }
}

/** Fire-and-forget hook: call from your existing 404 handler. */
export function trackNotFound(req: Request, _res: Response, next: NextFunction) {
  try {
    recordNotFound(req).catch(() => {
      // swallow — never break user response
    });
  } catch {
    // swallow
  }
  next();
}

/** Admin query: top N 404s in the last `days` days with strict sanitization. */
export async function getTopNotFounds(opts: { days?: number; limit?: number; includeResolved?: boolean } = {}) {
  try {
    const days = Math.min(Math.max(opts.days ?? 30, 1), 365);
    const limit = Math.min(Math.max(opts.limit ?? 50, 1), 500);
    const since = new Date(Date.now() - days * 86400_000);

    const q = db
      .select()
      .from(notFoundLog)
      .where(gte(notFoundLog.lastSeen, since))
      .orderBy(desc(notFoundLog.hits))
      .limit(limit);

    const rows = await q;
    return opts.includeResolved ? rows : (rows || []).filter((r) => !r.resolved);
  } catch (err: any) {
    console.error("[getTopNotFounds] failed:", err?.message || err);
    return [];
  }
}

/** Admin: mark a 404 path as resolved (after adding a redirect). */
export async function markNotFoundResolved(path: string): Promise<boolean> {
  try {
    if (!path || typeof path !== "string") return false;
    const r = await db
      .update(notFoundLog)
      .set({ resolved: true })
      .where(sql`${notFoundLog.path} = ${path}`)
      .returning({ id: notFoundLog.id });
    return r.length > 0;
  } catch (err: any) {
    console.error("[markNotFoundResolved] failed:", err?.message || err);
    return false;
  }
}