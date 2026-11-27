/**
 * CLEANBI heatmap data endpoint.
 *
 * Returns weighted lat/lng points within a viewport bounding box for
 * google.maps.visualization.HeatmapLayer. The "heat" is the actual
 * CLEANBI score on each scored address — so the gradient shows REAL
 * opportunity density across what the platform has analyzed, not a
 * synthetic guess.
 *
 * Data source ranking (first match wins per row):
 *   1. cleanbi_reports — paid PDF reports, has lat/lng + cleanbi_score
 *   2. (future) cleanbi_outcomes joined to cleanbi_reports for live scores
 *
 * Cached briefly (5 min) so a panning user doesn't re-hammer Postgres,
 * but short enough that newly scored addresses appear quickly.
 *
 * Auth: public read. The aggregated data is non-PII (just lat/lng/score).
 */

import express, { Request, Response } from "express";
import { z } from "zod";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { cacheGet, cacheSet, generateCacheKey, CACHE_TTL } from "../cleanbi-cache-layer";

const router = express.Router();

const bboxSchema = z.object({
  // Viewport corners. north > south, east > west (no antimeridian crossing).
  north: z.number().min(-90).max(90),
  south: z.number().min(-90).max(90),
  east: z.number().min(-180).max(180),
  west: z.number().min(-180).max(180),
  // Hard cap so a wide-open view doesn't return 50k points.
  limit: z.number().int().min(50).max(2000).default(1000),
});

router.get("/", async (req: Request, res: Response) => {
  try {
    const parsed = bboxSchema.safeParse({
      north: Number(req.query.north),
      south: Number(req.query.south),
      east: Number(req.query.east),
      west: Number(req.query.west),
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    });
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid bbox", details: parsed.error.flatten() });
    }
    const { north, south, east, west, limit } = parsed.data;
    if (north <= south) {
      return res.status(400).json({ error: "north must be > south" });
    }

    // Round bbox to 3 decimals for cache key — ~110m precision, lets nearby
    // pans hit the same cache entry instead of refetching for every pixel.
    const ck = generateCacheKey("cleanbi:heatmap", {
      n: north.toFixed(3),
      s: south.toFixed(3),
      e: east.toFixed(3),
      w: west.toFixed(3),
      lim: limit,
    });
    const cached = await cacheGet<{ points: Array<{ lat: number; lng: number; weight: number }>; count: number; source: string }>(ck);
    if (cached) {
      res.setHeader("X-Cache", "HIT");
      return res.json(cached);
    }

    // Pull scored reports inside the bbox. cleanbi_score is 0-100; we
    // normalize to 0-1 so HeatmapLayer's gradient maps cleanly.
    // status filter: only completed/ready scores count toward the heat.
    const rows = await db.execute<{ lat: string; lng: string; cleanbi_score: number }>(sql`
      SELECT lat::text, lng::text, cleanbi_score
      FROM cleanbi_reports
      WHERE lat IS NOT NULL
        AND lng IS NOT NULL
        AND cleanbi_score IS NOT NULL
        AND status IN ('completed', 'ready')
        AND lat::numeric BETWEEN ${south} AND ${north}
        AND lng::numeric BETWEEN ${west} AND ${east}
      ORDER BY created_at DESC
      LIMIT ${limit}
    `);

    const points = (rows.rows as any[])
      .map((r) => {
        const lat = parseFloat(r.lat);
        const lng = parseFloat(r.lng);
        const score = Number(r.cleanbi_score);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(score)) return null;
        // Map 0-100 to a heatmap weight. Floor at 0.1 so even low-scored
        // points show some heat — they still represent real activity.
        const weight = Math.max(0.1, Math.min(1, score / 100));
        return { lat, lng, weight };
      })
      .filter((p): p is { lat: number; lng: number; weight: number } => p !== null);

    const payload = { points, count: points.length, source: "cleanbi_reports" as const };
    try { await cacheSet(ck, payload, CACHE_TTL.SCORES); } catch { /* non-fatal */ }
    res.setHeader("X-Cache", "MISS");
    res.json(payload);
  } catch (err: any) {
    console.error("[cleanbi-heatmap] error:", err?.message || err);
    res.status(500).json({ error: "Heatmap query failed" });
  }
});

export default router;
