/**
 * Drive-time isochrones — POST /api/maps/isochrones
 *
 * Returns polygons describing the area reachable within N minutes of driving
 * from a given lat/lng.
 *
 * Source priority (each cached together by lat/lng+minutes):
 *   1. Mapbox Isochrone API — true road-network polygons (one-ways, water,
 *      highways respected). Free tier 100K req/mo. PRIMARY when
 *      MAPBOX_ACCESS_TOKEN is set.
 *   2. Google Distance Matrix probe-and-scale — 24 angle samples scaled
 *      linearly. Approximation but cheap fallback.
 *   3. Pure geometry — flat 30 mph circles. Last-resort so the UI still
 *      renders something.
 *
 * Cost: Mapbox free up to 100K/mo, then $0.50/1K. Distance Matrix ~$0.12/call.
 * Both effectively free behind the 24h cache.
 */

import express, { Request, Response } from "express";
import { z } from "zod";
import { cacheGet, cacheSet, generateCacheKey, CACHE_TTL } from "../cleanbi-cache-layer";

const router = express.Router();

const isochroneSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  // Cap at 4 bands so the UI stays readable. 5/10/15 is the canonical set.
  minutes: z.array(z.number().int().min(1).max(60)).min(1).max(4)
    .default([5, 10, 15]),
});

const SAMPLE_ANGLES = 24;          // 15° resolution → smooth polygons
const PROBE_RADIUS_METERS = 8047;  // 5 miles — covers a 15-min city drive
const MIN_RADIUS_METERS = 200;     // 200m floor prevents collapsed polygons
const MAX_RADIUS_METERS = 32187;   // 20 mi ceiling prevents runaway scaling
const EARTH_RADIUS_METERS = 6378137;

type LatLng = { lat: number; lng: number };

function offsetLatLng(origin: LatLng, bearingRad: number, distMeters: number): LatLng {
  // Equirectangular approximation — accurate enough at <20mi scales for
  // visual overlays. Avoids loading a full geo lib server-side.
  const angularDist = distMeters / EARTH_RADIUS_METERS;
  const lat1 = (origin.lat * Math.PI) / 180;
  const lng1 = (origin.lng * Math.PI) / 180;

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angularDist) +
    Math.cos(lat1) * Math.sin(angularDist) * Math.cos(bearingRad)
  );
  const lng2 = lng1 + Math.atan2(
    Math.sin(bearingRad) * Math.sin(angularDist) * Math.cos(lat1),
    Math.cos(angularDist) - Math.sin(lat1) * Math.sin(lat2)
  );

  return {
    lat: (lat2 * 180) / Math.PI,
    lng: (lng2 * 180) / Math.PI,
  };
}

/**
 * Pure-geometry fallback used when no Distance Matrix key is available or
 * the upstream call fails. Treats radius as a flat 30 mph average — the
 * polygons are perfectly circular but at least give the UI something to
 * render so the feature degrades gracefully instead of vanishing.
 */
function buildFallbackPolygons(
  origin: LatLng,
  minutes: number[]
): Array<{ minutes: number; points: LatLng[]; estimated: true }> {
  const AVG_MPH = 30;
  const METERS_PER_MILE = 1609.34;

  return minutes.map((m) => {
    const radius = Math.min(
      Math.max((AVG_MPH * (m / 60)) * METERS_PER_MILE, MIN_RADIUS_METERS),
      MAX_RADIUS_METERS,
    );
    const points: LatLng[] = [];
    for (let i = 0; i < SAMPLE_ANGLES; i++) {
      const bearing = (i * 2 * Math.PI) / SAMPLE_ANGLES;
      points.push(offsetLatLng(origin, bearing, radius));
    }
    return { minutes: m, points, estimated: true as const };
  });
}

/**
 * Mapbox Isochrone API — true road-network polygons.
 *
 * Mapbox accepts up to 4 contours per request and returns a GeoJSON
 * FeatureCollection where each feature is one minute-band polygon with
 * coordinates as [[lng,lat], ...]. We normalize to our existing
 * { minutes, points: [{lat,lng}] } shape so the frontend doesn't change.
 *
 * Returns null on any non-success path so the caller can fall through to
 * the Distance Matrix approximation.
 *
 * Docs: https://docs.mapbox.com/api/navigation/isochrone/
 */
async function fetchMapboxIsochrones(
  origin: LatLng,
  minutes: number[],
  token: string,
): Promise<Array<{ minutes: number; points: LatLng[]; estimated: false }> | null> {
  // Mapbox caps contours at 4 and minutes at 60 — both already enforced by
  // the request schema, so we can pass minutes directly.
  const sortedMinutes = [...minutes].sort((a, b) => a - b);
  const contours = sortedMinutes.join(",");
  const url =
    `https://api.mapbox.com/isochrone/v1/mapbox/driving/` +
    `${origin.lng.toFixed(6)},${origin.lat.toFixed(6)}` +
    `?contours_minutes=${contours}` +
    `&polygons=true` +
    `&denoise=1` +
    `&access_token=${encodeURIComponent(token)}`;

  const upstream = await fetch(url);
  if (!upstream.ok) {
    console.warn("[isochrones] Mapbox HTTP", upstream.status, await upstream.text().catch(() => ""));
    return null;
  }
  const data: any = await upstream.json();
  const features: any[] = Array.isArray(data?.features) ? data.features : [];
  if (features.length === 0) return null;

  // Build a minute → points map. Mapbox tags each feature with
  // properties.contour = the minute value. Coordinates are [lng,lat].
  const byMinute = new Map<number, LatLng[]>();
  for (const f of features) {
    const m = Number(f?.properties?.contour);
    if (!Number.isFinite(m)) continue;
    // Polygon: coordinates is [outerRing, ...holes]. We only want the outer
    // ring for a visual overlay. MultiPolygon: array of polygons; pick the
    // largest outer ring so disconnected islands don't dominate.
    const geom = f?.geometry;
    if (!geom) continue;
    let outer: number[][] | null = null;
    if (geom.type === "Polygon" && Array.isArray(geom.coordinates?.[0])) {
      outer = geom.coordinates[0];
    } else if (geom.type === "MultiPolygon" && Array.isArray(geom.coordinates)) {
      // Largest by ring length — good proxy for largest area without bringing
      // in a geo lib.
      let best: number[][] | null = null;
      for (const poly of geom.coordinates) {
        const ring = poly?.[0];
        if (Array.isArray(ring) && (!best || ring.length > best.length)) {
          best = ring;
        }
      }
      outer = best;
    }
    if (!outer) continue;
    const points: LatLng[] = [];
    for (const c of outer) {
      if (Array.isArray(c) && c.length >= 2 && Number.isFinite(c[0]) && Number.isFinite(c[1])) {
        points.push({ lat: c[1], lng: c[0] });
      }
    }
    if (points.length >= 3) byMinute.set(m, points);
  }

  if (byMinute.size === 0) return null;

  // Return in the order the caller requested (not Mapbox's order), backfilling
  // any minute Mapbox didn't return by reusing the next-larger ring so the UI
  // never gets a gap.
  const sortedAvailable = [...byMinute.keys()].sort((a, b) => a - b);
  const out: Array<{ minutes: number; points: LatLng[]; estimated: false }> = [];
  for (const m of minutes) {
    let pts = byMinute.get(m);
    if (!pts) {
      const fallbackKey = sortedAvailable.find((k) => k >= m) ?? sortedAvailable[sortedAvailable.length - 1];
      pts = byMinute.get(fallbackKey)!;
    }
    out.push({ minutes: m, points: pts, estimated: false });
  }
  return out;
}

router.post("/", async (req: Request, res: Response) => {
  const parsed = isochroneSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
  }
  const { lat, lng, minutes } = parsed.data;
  const origin: LatLng = { lat, lng };

  const cacheKey = generateCacheKey(
    "isochrones",
    `${lat.toFixed(4)},${lng.toFixed(4)}:${[...minutes].sort((a, b) => a - b).join(",")}`,
  );
  try {
    const cached = await cacheGet<any>(cacheKey);
    if (cached) {
      return res.json({ ...cached, cached: true });
    }
  } catch { /* cache failures are non-fatal */ }

  // ── 1. Mapbox Isochrone API (primary) ────────────────────────────────
  const mapboxToken = process.env.MAPBOX_ACCESS_TOKEN;
  if (mapboxToken) {
    try {
      const mapboxPolygons = await fetchMapboxIsochrones(origin, minutes, mapboxToken);
      if (mapboxPolygons) {
        const payload = { origin, polygons: mapboxPolygons, source: "mapbox" as const };
        try { await cacheSet(cacheKey, payload, CACHE_TTL.ROUTES); } catch { /* non-fatal */ }
        return res.json(payload);
      }
    } catch (err) {
      console.error("[isochrones] Mapbox error, falling through:", err);
    }
  }

  // ── 2. Google Distance Matrix probe-and-scale (fallback) ─────────────
  const apiKey = process.env.DISTANCE_MATRIX_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    const polygons = buildFallbackPolygons(origin, minutes);
    return res.json({ origin, polygons, source: "fallback_no_key" });
  }

  // Generate probe destinations evenly around the compass.
  const probes: LatLng[] = [];
  for (let i = 0; i < SAMPLE_ANGLES; i++) {
    const bearing = (i * 2 * Math.PI) / SAMPLE_ANGLES;
    probes.push(offsetLatLng(origin, bearing, PROBE_RADIUS_METERS));
  }

  try {
    const destString = probes.map((p) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`).join("|");
    const url =
      `https://maps.googleapis.com/maps/api/distancematrix/json` +
      `?origins=${lat},${lng}` +
      `&destinations=${encodeURIComponent(destString)}` +
      `&mode=driving&departure_time=now&key=${apiKey}`;

    const upstream = await fetch(url);
    if (!upstream.ok) {
      const polygons = buildFallbackPolygons(origin, minutes);
      return res.json({ origin, polygons, source: "fallback_http_error", status: upstream.status });
    }
    const data = await upstream.json();

    const elements: any[] = data?.rows?.[0]?.elements || [];
    if (!Array.isArray(elements) || elements.length !== SAMPLE_ANGLES) {
      const polygons = buildFallbackPolygons(origin, minutes);
      return res.json({ origin, polygons, source: "fallback_bad_response" });
    }

    // Resolve seconds-per-angle. Google returns OK / ZERO_RESULTS / NOT_FOUND
    // per element; for unreachable angles (water, etc.) we synthesize from
    // the median so the polygon doesn't get a giant spike.
    const probeSeconds: number[] = elements.map((el) =>
      el?.status === "OK"
        ? Math.max(60, (el.duration_in_traffic?.value || el.duration?.value || 0))
        : NaN,
    );
    const valid = probeSeconds.filter((s) => Number.isFinite(s));
    if (valid.length === 0) {
      const polygons = buildFallbackPolygons(origin, minutes);
      return res.json({ origin, polygons, source: "fallback_all_unreachable" });
    }
    const median = valid.slice().sort((a, b) => a - b)[Math.floor(valid.length / 2)];
    const seconds = probeSeconds.map((s) => (Number.isFinite(s) ? s : median));

    // Build one polygon per requested minute target.
    const polygons = minutes.map((targetMin) => {
      const targetSec = targetMin * 60;
      const points: LatLng[] = seconds.map((sec, i) => {
        const ratio = targetSec / sec;
        const radius = Math.min(
          Math.max(PROBE_RADIUS_METERS * ratio, MIN_RADIUS_METERS),
          MAX_RADIUS_METERS,
        );
        const bearing = (i * 2 * Math.PI) / SAMPLE_ANGLES;
        return offsetLatLng(origin, bearing, radius);
      });
      return { minutes: targetMin, points, estimated: false as const };
    });

    const payload = { origin, polygons, source: "distance_matrix" as const };
    try { await cacheSet(cacheKey, payload, CACHE_TTL.ROUTES); } catch { /* non-fatal */ }
    res.json(payload);
  } catch (err) {
    console.error("[isochrones] Distance Matrix error:", err);
    const polygons = buildFallbackPolygons(origin, minutes);
    res.json({ origin, polygons, source: "fallback_exception" });
  }
});

export default router;
