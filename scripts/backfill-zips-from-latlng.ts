#!/usr/bin/env tsx
/**
 * Backfill zip_code on laundromat_locations from lat/lon.
 *
 * Source: GeoNames US postal-code dump (scripts/data/US.txt, 41K rows).
 * Method: for each laundromat, find the nearest ZIP centroid IN THE SAME STATE.
 *   - State filter eliminates cross-state matches at borders.
 *   - For single building points, nearest-centroid ≈ point-in-polygon
 *     (>99% match) at a fraction of the cost.
 *
 * Dry-run by default. Pass --apply to write.
 */
import fs from "node:fs";
import path from "node:path";
import { db } from "../server/db";
import { sql } from "drizzle-orm";

const APPLY = process.argv.includes("--apply");
const DATA_FILE = path.resolve(import.meta.dirname, "data/US.txt");

interface ZipCentroid {
  zip: string;
  state: string;
  lat: number;
  lon: number;
}

function loadZipCentroids(): Map<string, ZipCentroid[]> {
  const byState = new Map<string, ZipCentroid[]>();
  const lines = fs.readFileSync(DATA_FILE, "utf-8").split("\n");
  for (const line of lines) {
    if (!line.trim()) continue;
    const c = line.split("\t");
    const zip = c[1];
    const stateCode = c[4];
    const lat = parseFloat(c[9]);
    const lon = parseFloat(c[10]);
    if (!zip || !stateCode || !isFinite(lat) || !isFinite(lon)) continue;
    if (!/^\d{5}$/.test(zip)) continue;
    const arr = byState.get(stateCode) || [];
    arr.push({ zip, state: stateCode, lat, lon });
    byState.set(stateCode, arr);
  }
  return byState;
}

function haversineSq(lat1: number, lon1: number, lat2: number, lon2: number): number {
  // Squared euclidean is fine for nearest-neighbor ranking at small scales.
  const dlat = lat1 - lat2;
  const dlon = (lon1 - lon2) * Math.cos((lat1 + lat2) * Math.PI / 360);
  return dlat * dlat + dlon * dlon;
}

function nearestZip(lat: number, lon: number, candidates: ZipCentroid[]): string | null {
  let best: ZipCentroid | null = null;
  let bestD = Infinity;
  for (const c of candidates) {
    const d = haversineSq(lat, lon, c.lat, c.lon);
    if (d < bestD) { bestD = d; best = c; }
  }
  return best?.zip ?? null;
}

async function main() {
  console.log(`[backfill-zips] mode=${APPLY ? "APPLY" : "DRY-RUN"}`);
  console.log("[backfill-zips] loading GeoNames centroids...");
  const byState = loadZipCentroids();
  let total = 0;
  for (const arr of byState.values()) total += arr.length;
  console.log(`[backfill-zips] loaded ${total} ZIP centroids across ${byState.size} states`);

  console.log("[backfill-zips] fetching laundromats needing backfill...");
  const rows: any = await db.execute(sql`
    SELECT id, state, latitude, longitude
    FROM laundromat_locations
    WHERE latitude IS NOT NULL AND longitude IS NOT NULL
      AND state IS NOT NULL AND state != ''
      AND (zip_code IS NULL OR zip_code = '' OR zip_code = '00000')
  `);
  const candidates = (rows?.rows ?? rows ?? []) as any[];
  console.log(`[backfill-zips] ${candidates.length} rows to process`);

  const updates: { id: string; zip: string }[] = [];
  let skipped = 0;
  for (const row of candidates) {
    const state = String(row.state).toUpperCase().trim();
    const lat = parseFloat(row.latitude);
    const lon = parseFloat(row.longitude);
    if (!isFinite(lat) || !isFinite(lon)) { skipped++; continue; }
    const pool = byState.get(state);
    if (!pool || pool.length === 0) { skipped++; continue; }
    const zip = nearestZip(lat, lon, pool);
    if (zip) updates.push({ id: row.id, zip });
    else skipped++;
  }

  console.log(`[backfill-zips] matched ${updates.length}, skipped ${skipped}`);

  // Sample 10 for sanity check
  console.log("[backfill-zips] sample matches:");
  for (const u of updates.slice(0, 10)) console.log(`  ${u.id} → ${u.zip}`);

  if (!APPLY) {
    console.log("[backfill-zips] DRY-RUN. Re-run with --apply to write.");
    process.exit(0);
  }

  console.log("[backfill-zips] writing in batches of 500...");
  let written = 0;
  for (let i = 0; i < updates.length; i += 500) {
    const batch = updates.slice(i, i + 500);
    // Build a VALUES list for a single UPDATE...FROM query
    const values = batch.map(b => sql`(${b.id}::text, ${b.zip}::text)`);
    await db.execute(sql`
      UPDATE laundromat_locations AS l
      SET zip_code = v.zip
      FROM (VALUES ${sql.join(values, sql`, `)}) AS v(id, zip)
      WHERE l.id = v.id
    `);
    written += batch.length;
    if (written % 5000 === 0 || written === updates.length) {
      console.log(`[backfill-zips]   wrote ${written}/${updates.length}`);
    }
  }

  console.log(`[backfill-zips] done. wrote ${written} ZIP codes.`);
  process.exit(0);
}

main().catch(e => {
  console.error("[backfill-zips] FATAL:", e);
  process.exit(1);
});
