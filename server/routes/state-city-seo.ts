// Programmatic-SEO: per-(state, city) laundromat market pages.
//
// Reads from `laundromat_locations` (35K+ rows). Each (state, city) with
// ≥3 locations becomes an indexable page at /laundromats/:state/:city.
// At time of writing: 30,412 distinct (state,city) pairs — substantial
// long-tail surface area Google currently isn't aware of.
//
// Two endpoints:
//   GET /api/seo/laundromats/:state/:city   — JSON for page render
//   GET /api/seo/laundromat-cities          — list with counts (for sitemap)
//
// All heavy queries cached 1h in memory. State/city slug normalization
// must round-trip exactly with the URL the page is mounted at.

import type { Express, Request, Response } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";

function rows<T = any>(r: any): T[] {
  return (r?.rows ?? r ?? []) as T[];
}

const CACHE_MS = 60 * 60 * 1000;
const cityCache = new Map<string, { data: any; expires: number }>();
let cityListCache: { data: any[]; expires: number } | null = null;

const STATE_NAMES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia",
  HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa",
  KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri",
  MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
  NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio",
  OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
  SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont",
  VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
  DC: "District of Columbia",
};

function slugify(s: string): string {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function registerStateCitySeoRoutes(app: Express) {
  // List of all (state, city) pairs with ≥3 locations — for sitemap.
  // Note: NOT /api/seo/* (that namespace is owned by seo-routes.ts and
  // requires auth). /api/public/* signals "no auth, indexable surface".
  app.get("/api/public/laundromat-cities", async (_req: Request, res: Response) => {
    try {
      if (cityListCache && cityListCache.expires > Date.now()) {
        return res.json(cityListCache.data);
      }
      const r = rows<any>(await db.execute(sql`
        SELECT state, city, count(*)::int AS n
        FROM laundromat_locations
        WHERE state IS NOT NULL AND city IS NOT NULL AND state != '' AND city != ''
        GROUP BY state, city
        HAVING count(*) >= 3
        ORDER BY count(*) DESC
        LIMIT 5000
      `));
      const data = r.map((row: any) => ({
        state: String(row.state).toUpperCase(),
        city: row.city,
        stateSlug: slugify(row.state),
        citySlug: slugify(row.city),
        count: Number(row.n),
      }));
      cityListCache = { data, expires: Date.now() + CACHE_MS };
      res.set("Cache-Control", "public, max-age=3600");
      res.json(data);
    } catch (err: any) {
      console.error("[seo-cities] list error:", err?.message);
      res.status(500).json({ error: "List failed" });
    }
  });

  // Per-city detail
  app.get("/api/public/laundromats/:state/:city", async (req: Request, res: Response) => {
    const stateSlug = String(req.params.state || "").toLowerCase();
    const citySlug = String(req.params.city || "").toLowerCase();
    const cacheKey = `${stateSlug}/${citySlug}`;
    const hit = cityCache.get(cacheKey);
    if (hit && hit.expires > Date.now()) {
      return res.json(hit.data);
    }

    try {
      // Find a state code that slugifies to the URL
      const stateCode = Object.entries(STATE_NAMES).find(
        ([code, name]) => slugify(code) === stateSlug || slugify(name) === stateSlug,
      )?.[0];
      if (!stateCode) return res.status(404).json({ error: "Unknown state" });

      // Get top locations for any city whose slug matches
      const locs = rows<any>(await db.execute(sql`
        SELECT id, name, slug, address, city, state, zip_code, latitude, longitude,
               washer_count, dryer_count, equipment_brand, has_large_machines, is_24_hours
        FROM laundromat_locations
        WHERE upper(state) = ${stateCode}
          AND lower(regexp_replace(city, '[^a-zA-Z0-9]+', '-', 'g')) = ${citySlug}
        ORDER BY (washer_count IS NOT NULL) DESC, washer_count DESC NULLS LAST, name
        LIMIT 20
      `));

      if (locs.length === 0) return res.status(404).json({ error: "No locations" });

      const cityName = locs[0].city;
      const totalCount = rows<any>(await db.execute(sql`
        SELECT count(*)::int AS n FROM laundromat_locations
        WHERE upper(state) = ${stateCode}
          AND lower(regexp_replace(city, '[^a-zA-Z0-9]+', '-', 'g')) = ${citySlug}
      `))[0]?.n || locs.length;

      // Aggregate stats
      const stats = rows<any>(await db.execute(sql`
        SELECT
          COUNT(*) FILTER (WHERE washer_count IS NOT NULL)::int AS with_machine_data,
          AVG(washer_count) FILTER (WHERE washer_count IS NOT NULL)::float AS avg_washers,
          AVG(dryer_count) FILTER (WHERE dryer_count IS NOT NULL)::float AS avg_dryers,
          COUNT(*) FILTER (WHERE is_24_hours = true)::int AS open_24h_count
        FROM laundromat_locations
        WHERE upper(state) = ${stateCode}
          AND lower(regexp_replace(city, '[^a-zA-Z0-9]+', '-', 'g')) = ${citySlug}
      `))[0] || {};

      // T3 SEO push — surface every ZIP this city covers so crawlers + users
      // can jump between the two SSR surfaces. Backfilled zip_codes are clean
      // 5-digit strings; we exclude '00000' (legacy placeholder).
      const zipsInCity = rows<any>(await db.execute(sql`
        SELECT zip_code, count(*)::int AS n
        FROM laundromat_locations
        WHERE upper(state) = ${stateCode}
          AND lower(regexp_replace(city, '[^a-zA-Z0-9]+', '-', 'g')) = ${citySlug}
          AND zip_code ~ '^[0-9]{5}$' AND zip_code != '00000'
        GROUP BY zip_code
        ORDER BY count(*) DESC
        LIMIT 12
      `));

      const data = {
        state: stateCode,
        stateName: STATE_NAMES[stateCode],
        city: cityName,
        stateSlug,
        citySlug,
        totalCount,
        locations: locs,
        stats: {
          avgWashers: stats.avg_washers ? Math.round(Number(stats.avg_washers)) : null,
          avgDryers: stats.avg_dryers ? Math.round(Number(stats.avg_dryers)) : null,
          open24h: Number(stats.open_24h_count) || 0,
          withMachineData: Number(stats.with_machine_data) || 0,
        },
        zipsInCity: zipsInCity.map((r: any) => ({ zip: r.zip_code, count: Number(r.n) })),
      };
      cityCache.set(cacheKey, { data, expires: Date.now() + CACHE_MS });
      res.set("Cache-Control", "public, max-age=3600");
      res.json(data);
    } catch (err: any) {
      console.error("[seo-cities] detail error:", err?.message);
      res.status(500).json({ error: "Lookup failed" });
    }
  });

  // Per-ZIP detail (T1 SEO push) — /laundromats/:state/:zip where zip is 5 digits.
  // Returns laundromats in that ZIP + market stats + nearby ZIPs (for inter-page
  // linking T3). Cached 1h like the city endpoint.
  const zipCache = new Map<string, { data: any; expires: number }>();
  app.get("/api/public/laundromats/:state/zip/:zip", async (req: Request, res: Response) => {
    const stateSlug = String(req.params.state || "").toLowerCase();
    const zip = String(req.params.zip || "").trim();
    if (!/^\d{5}$/.test(zip)) return res.status(400).json({ error: "Invalid ZIP" });

    const cacheKey = `${stateSlug}/${zip}`;
    const hit = zipCache.get(cacheKey);
    if (hit && hit.expires > Date.now()) return res.json(hit.data);

    try {
      const stateCode = Object.entries(STATE_NAMES).find(
        ([code, name]) => slugify(code) === stateSlug || slugify(name) === stateSlug,
      )?.[0];
      if (!stateCode) return res.status(404).json({ error: "Unknown state" });

      const locs = rows<any>(await db.execute(sql`
        SELECT id, name, slug, address, city, state, zip_code, latitude, longitude,
               washer_count, dryer_count, equipment_brand, has_large_machines, is_24_hours
        FROM laundromat_locations
        WHERE upper(state) = ${stateCode} AND zip_code = ${zip}
        ORDER BY (washer_count IS NOT NULL) DESC, washer_count DESC NULLS LAST, name
        LIMIT 30
      `));

      if (locs.length === 0) return res.status(404).json({ error: "No locations" });

      // Pick the dominant city for this ZIP. Source data is dirty (some rows
      // have street addresses stuffed into `city`), so exclude values that
      // start with a digit or contain digits/punctuation typical of addresses.
      const cityRow = rows<any>(await db.execute(sql`
        SELECT city, count(*)::int AS n
        FROM laundromat_locations
        WHERE upper(state) = ${stateCode} AND zip_code = ${zip}
          AND city IS NOT NULL AND city != ''
          AND city !~ '^[0-9]'
          AND city !~ '[#]'
        GROUP BY city
        ORDER BY count(*) DESC
        LIMIT 1
      `))[0];
      const cityName = cityRow?.city || locs.find((l: any) => l.city && !/^[0-9]/.test(l.city))?.city || locs[0].city;
      const citySlug = slugify(cityName);

      const stats = rows<any>(await db.execute(sql`
        SELECT
          count(*)::int AS n,
          COUNT(*) FILTER (WHERE washer_count IS NOT NULL)::int AS with_machine_data,
          AVG(washer_count) FILTER (WHERE washer_count IS NOT NULL)::float AS avg_washers,
          AVG(dryer_count) FILTER (WHERE dryer_count IS NOT NULL)::float AS avg_dryers,
          COUNT(*) FILTER (WHERE is_24_hours = true)::int AS open_24h_count
        FROM laundromat_locations
        WHERE upper(state) = ${stateCode} AND zip_code = ${zip}
      `))[0] || {};

      // Nearby ZIPs (T3): same state + first 3 digits match, exclude self, ordered by count.
      const zip3 = zip.substring(0, 3);
      const nearby = rows<any>(await db.execute(sql`
        SELECT zip_code,
               (SELECT city FROM laundromat_locations l2
                WHERE upper(l2.state) = ${stateCode} AND l2.zip_code = l1.zip_code
                  AND l2.city IS NOT NULL AND l2.city != ''
                  AND l2.city !~ '^[0-9]' AND l2.city !~ '[#]'
                GROUP BY city ORDER BY count(*) DESC LIMIT 1) AS city,
               count(*)::int AS n
        FROM laundromat_locations l1
        WHERE upper(state) = ${stateCode}
          AND zip_code LIKE ${zip3 + "%"}
          AND zip_code != ${zip}
          AND zip_code ~ '^[0-9]{5}$'
        GROUP BY zip_code
        ORDER BY count(*) DESC
        LIMIT 8
      `));

      const data = {
        state: stateCode,
        stateName: STATE_NAMES[stateCode],
        stateSlug,
        zip,
        city: cityName,
        citySlug,
        totalCount: Number(stats.n) || locs.length,
        locations: locs,
        stats: {
          avgWashers: stats.avg_washers ? Math.round(Number(stats.avg_washers)) : null,
          avgDryers: stats.avg_dryers ? Math.round(Number(stats.avg_dryers)) : null,
          open24h: Number(stats.open_24h_count) || 0,
          withMachineData: Number(stats.with_machine_data) || 0,
        },
        nearbyZips: nearby.map((r: any) => ({
          zip: r.zip_code,
          city: r.city,
          count: Number(r.n),
        })),
      };
      zipCache.set(cacheKey, { data, expires: Date.now() + CACHE_MS });
      res.set("Cache-Control", "public, max-age=3600");
      res.json(data);
    } catch (err: any) {
      console.error("[seo-zip] detail error:", err?.message);
      res.status(500).json({ error: "Lookup failed" });
    }
  });
}
