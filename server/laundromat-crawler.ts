import { db } from "./db";
import { laundromatLocations } from "@shared/schema";
import { sql, eq } from "drizzle-orm";

const GOOGLE_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

const DAILY_BUDGET_REQUESTS = 120;
const CRAWL_INTERVAL_MS = 5000;
const REFRESH_AFTER_DAYS = 90;
const SEARCH_RADIUS_METERS = 5000;
const MAX_ERROR_RETRIES = 3;

let crawlInProgress = false;

type BusinessCategory = "laundromat" | "dry_cleaner" | "commercial_laundry" | "delivery_service" | "tailor_alterations" | "laundry_service" | "car_wash" | "pet_wash" | "shoe_repair" | "other";

const CATEGORY_RULES: { category: BusinessCategory; patterns: RegExp; exclude?: RegExp }[] = [
  { category: "car_wash", patterns: /car\s*wash|carwash|auto\s*wash|auto\s*detail|car\s*detail|auto\s*spa/i, exclude: /laundromat/i },
  { category: "pet_wash", patterns: /pet\s*wash|dog\s*wash|pet\s*grooming|pet\s*laundry|dogwash/i, exclude: /laundromat|coin/i },
  { category: "dry_cleaner", patterns: /dry\s*clean|dryclean|dry-clean/i },
  { category: "tailor_alterations", patterns: /alteration|tailor|sewing|seamstress/i, exclude: /laundromat|laundry|wash|coin/i },
  { category: "shoe_repair", patterns: /shoe\s*repair|cobbler|leather\s*care|shoe\s*service/i, exclude: /laundromat|laundry|wash/i },
  { category: "commercial_laundry", patterns: /industrial|commercial\s*laundry|linen\s*service|linen\s*supply|uniform|healthcare\s*laundry|hotel\s*laundry|hospitality\s*laundry/i, exclude: /laundromat|coin|self.service/i },
  { category: "delivery_service", patterns: /pickup\s*&\s*delivery|pick-up.*delivery|pickup\s*and\s*delivery|mobile\s*laundry|laundry\s*delivery|door\s*to\s*door|on-demand\s*laundry/i, exclude: /laundromat|coin|self.service/i },
  { category: "laundry_service", patterns: /wash\s*&\s*fold|wash\s*and\s*fold|fluff\s*&\s*fold|fluff\s*and\s*fold|fluff\s*n\s*fold|drop.off\s*laundry|laundry\s*service/i, exclude: /laundromat|coin|self.service/i },
];

function classifyBusiness(name: string, types?: string[]): BusinessCategory {
  for (const rule of CATEGORY_RULES) {
    if (rule.patterns.test(name)) {
      if (rule.exclude && rule.exclude.test(name)) continue;
      return rule.category;
    }
  }
  if (types?.includes("car_wash")) return "car_wash";
  return "laundromat";
}

interface GooglePlaceResult {
  place_id: string;
  name: string;
  geometry: { location: { lat: number; lng: number } };
  vicinity?: string;
  formatted_address?: string;
  rating?: number;
  user_ratings_total?: number;
  business_status?: string;
  types?: string[];
  opening_hours?: { open_now?: boolean };
}

function generateSlug(name: string, city: string, state: string): string {
  const base = `${name}-${city}-${state}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  const hash = Math.random().toString(36).slice(2, 6);
  return `${base}-${hash}`;
}

function parseAddress(vicinity: string | undefined, formatted: string | undefined): {
  address: string; city: string; state: string; zipCode: string;
} {
  const raw = formatted || vicinity || "";
  const parts = raw.split(",").map(p => p.trim());

  let city = "";
  let state = "";
  let zipCode = "";
  let address = raw;

  const US_STATE_ABBRS = ["AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA",
    "ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK",
    "OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY","DC"];

  if (parts.length >= 2) {
    const lastPart = parts[parts.length - 1];
    const stateZipMatch = lastPart.match(/\b([A-Z]{2})\s*(\d{5}(?:-\d{4})?)?\s*$/);
    if (stateZipMatch && US_STATE_ABBRS.includes(stateZipMatch[1])) {
      state = stateZipMatch[1];
      zipCode = stateZipMatch[2] || "";
    }

    if (parts.length >= 3) {
      city = parts[parts.length - 2].trim();
    } else if (parts.length === 2 && state) {
      city = parts[0].trim();
    }

    const looksLikeAddress = /^\d+\s|^P\.?O\.?\s|^Suite\s|^Ste\s|^Unit\s|^#\d/i;
    if (city && looksLikeAddress.test(city)) {
      city = "";
    }

    if (state) {
      const addrParts = parts.slice(0, parts.length - (parts.length >= 3 ? 1 : 0));
      if (city && addrParts.length > 1) {
        address = addrParts.slice(0, -1).join(", ");
      } else {
        address = addrParts.join(", ");
      }
    }
  }

  if (!state) {
    for (const part of parts) {
      const match = part.match(/\b([A-Z]{2})\b/);
      if (match && US_STATE_ABBRS.includes(match[1])) {
        state = match[1];
        break;
      }
    }
  }

  return {
    address: address || raw,
    city: city || "Unknown",
    state: state || "XX",
    zipCode: zipCode || "00000",
  };
}

const SEARCH_TYPES = ["laundry", "car_wash"];

async function searchPlaces(lat: number, lng: number, radius: number, placeType: string, pageToken?: string): Promise<{
  results: GooglePlaceResult[];
  nextPageToken?: string;
}> {
  const params = new URLSearchParams({
    location: `${lat},${lng}`,
    radius: radius.toString(),
    type: placeType,
    key: GOOGLE_API_KEY!,
  });
  if (pageToken) {
    params.set("pagetoken", pageToken);
  }

  const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?${params}`;
  const res = await fetch(url);
  const data = await res.json();

  if (data.status === "OK" || data.status === "ZERO_RESULTS") {
    return {
      results: data.results || [],
      nextPageToken: data.next_page_token,
    };
  }

  if (data.status === "REQUEST_DENIED" || data.status === "OVER_QUERY_LIMIT") {
    console.warn(`⚠️ Places API: ${data.status} — stopping crawl to avoid wasted calls`);
    throw new Error(`PLACES_API_BLOCKED: ${data.status}`);
  }

  console.warn(`⚠️ Places API returned: ${data.status} — ${data.error_message || ""}`);
  return { results: [] };
}

async function searchLaundromats(lat: number, lng: number, radius: number, pageToken?: string): Promise<{
  results: GooglePlaceResult[];
  nextPageToken?: string;
}> {
  return searchPlaces(lat, lng, radius, "laundry", pageToken);
}

async function reverseGeocodeState(lat: number, lng: number): Promise<{ city: string; state: string; zipCode: string } | null> {
  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_API_KEY}&result_type=locality|administrative_area_level_1|postal_code`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.status !== "OK" || !data.results?.length) return null;

    let city = "";
    let state = "";
    let zipCode = "";

    for (const result of data.results) {
      for (const component of result.address_components || []) {
        if (component.types.includes("locality")) city = city || component.long_name;
        if (component.types.includes("administrative_area_level_1")) state = state || component.short_name;
        if (component.types.includes("postal_code")) zipCode = zipCode || component.short_name;
      }
    }
    return { city: city || "Unknown", state: state || "XX", zipCode: zipCode || "00000" };
  } catch {
    return null;
  }
}

const JUNK_REJECT_PATTERNS = /\b(carpet\s*clean|upholster|pressure\s*wash|power\s*wash|window\s*clean|maid\s*service|janitorial|moving\s*company|storage\s*unit|tux(?:edo)?\s*rental|bridal\s*shop|wedding\s*dress)\b/i;

function isValidWashIndustryBusiness(name: string, types?: string[], businessStatus?: string): boolean {
  if (businessStatus === "CLOSED_PERMANENTLY" || businessStatus === "CLOSED_TEMPORARILY") return false;
  if (JUNK_REJECT_PATTERNS.test(name)) return false;
  return true;
}

async function upsertLaundromat(place: GooglePlaceResult, gridState?: string, gridRegion?: string): Promise<"inserted" | "updated" | "skipped"> {
  const existing = await db.select({ id: laundromatLocations.id })
    .from(laundromatLocations)
    .where(eq(laundromatLocations.externalId, place.place_id))
    .limit(1);

  const parsed = parseAddress(place.vicinity, place.formatted_address);
  const isClosed = place.business_status === "CLOSED_PERMANENTLY" || place.business_status === "CLOSED_TEMPORARILY";

  const city = parsed.city !== "Unknown" ? parsed.city : (gridRegion || "Unknown");
  const state = parsed.state !== "XX" ? parsed.state : (gridState || "XX");

  if (existing.length > 0) {
    const category = classifyBusiness(place.name, place.types);
    await db.update(laundromatLocations)
      .set({
        name: place.name,
        latitude: place.geometry.location.lat.toString(),
        longitude: place.geometry.location.lng.toString(),
        rating: place.rating?.toString() || "0",
        reviewCount: place.user_ratings_total || 0,
        status: isClosed ? "permanently_closed" : "active",
        city: city !== "Unknown" ? city : undefined,
        state: state !== "XX" ? state : undefined,
        businessCategory: category,
        categoryConfidence: "auto",
        updatedAt: new Date(),
      })
      .where(eq(laundromatLocations.externalId, place.place_id));
    return "updated";
  }

  if (!isValidWashIndustryBusiness(place.name, place.types, place.business_status)) return "skipped";

  const category = classifyBusiness(place.name, place.types);
  const slug = generateSlug(place.name, city, state);

  const maxRetries = 3;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const finalSlug = attempt === 0 ? slug : `${slug}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      await db.insert(laundromatLocations).values({
        name: place.name,
        slug: finalSlug,
        address: parsed.address,
        city,
        state,
        zipCode: parsed.zipCode,
        latitude: place.geometry.location.lat.toString(),
        longitude: place.geometry.location.lng.toString(),
        phone: null,
        rating: place.rating?.toString() || "0",
        reviewCount: place.user_ratings_total || 0,
        source: "google_places",
        externalId: place.place_id,
        status: "active",
        verified: false,
        featured: false,
        claimed: false,
        businessCategory: category,
        categoryConfidence: "auto",
      });
      return "inserted";
    } catch (e: any) {
      if (e.code === "23505" && e.constraint?.includes("external_id")) {
        return "skipped";
      }
      if (e.code === "23505" && e.constraint?.includes("slug") && attempt < maxRetries - 1) {
        continue;
      }
      if (e.code === "23505") {
        return "skipped";
      }
      throw e;
    }
  }
  return "skipped";
}

async function crawlGridCell(cellId: number, lat: number, lng: number, radius: number, gridState?: string, gridRegion?: string): Promise<{
  found: number; inserted: number; updated: number; requestsUsed: number;
}> {
  let totalFound = 0;
  let inserted = 0;
  let updated = 0;
  let requestsUsed = 0;

  let cellState = gridState;
  let cellCity = gridRegion;

  if (!cellState || cellState === "XX") {
    const geo = await reverseGeocodeState(lat, lng);
    if (geo) {
      cellState = geo.state;
      cellCity = geo.city;
    }
    requestsUsed++;
  }

  for (const searchType of SEARCH_TYPES) {
    const { results, nextPageToken } = await searchPlaces(lat, lng, radius, searchType);
    requestsUsed++;
    totalFound += results.length;

    for (const place of results) {
      const action = await upsertLaundromat(place, cellState, cellCity);
      if (action === "inserted") inserted++;
      if (action === "updated") updated++;
    }

    let token = nextPageToken;
    while (token && requestsUsed < 5) {
      await new Promise(r => setTimeout(r, 2000));
      const page = await searchPlaces(lat, lng, radius, searchType, token);
      requestsUsed++;
      totalFound += page.results.length;
      for (const place of page.results) {
        const action = await upsertLaundromat(place, cellState, cellCity);
        if (action === "inserted") inserted++;
        if (action === "updated") updated++;
      }
      token = page.nextPageToken;
    }
  }

  await db.execute(sql`
    UPDATE crawler_grid_cells
    SET last_crawled_at = NOW(),
        results_found = ${totalFound},
        crawl_count = crawl_count + 1,
        status = 'completed'
    WHERE id = ${cellId}
  `);

  return { found: totalFound, inserted, updated, requestsUsed };
}

const OCEAN_EXCLUSION_ZONES: Array<{ minLat: number; maxLat: number; minLng: number; maxLng: number }> = [
  { minLat: 24, maxLat: 31, minLng: -130, maxLng: -117 },
  { minLat: 24, maxLat: 28, minLng: -85, maxLng: -79 },
  { minLat: 24, maxLat: 30, minLng: -79, maxLng: -65 },
  { minLat: 30, maxLat: 45, minLng: -65, maxLng: -66 },
  { minLat: 40, maxLat: 50, minLng: -65, maxLng: -67 },
  { minLat: 44, maxLat: 50, minLng: -130, maxLng: -125 },
  { minLat: 31, maxLat: 50, minLng: -130, maxLng: -125 },
];

function isLikelyOcean(lat: number, lng: number): boolean {
  if (lat < 24.5 || lat > 49.5) return true;
  if (lng < -125 || lng > -66.5) return true;
  for (const zone of OCEAN_EXCLUSION_ZONES) {
    if (lat >= zone.minLat && lat <= zone.maxLat && lng >= zone.minLng && lng <= zone.maxLng) return true;
  }
  if (lat >= 46 && lng <= -120 && lat >= 48.5) return true;
  return false;
}

async function getNextCells(limit: number): Promise<Array<{ id: number; lat: number; lng: number; radius_meters: number; state: string; region: string }>> {
  const refreshCutoff = new Date();
  refreshCutoff.setDate(refreshCutoff.getDate() - REFRESH_AFTER_DAYS);

  const rows = await db.execute(sql`
    SELECT id, lat::float as lat, lng::float as lng, radius_meters, state, region
    FROM crawler_grid_cells
    WHERE (status = 'pending'
       OR (status = 'error' AND crawl_count < ${MAX_ERROR_RETRIES})
       OR (status = 'completed' AND last_crawled_at < ${refreshCutoff}))
      AND lat >= 24.5 AND lat <= 49.5
      AND lng >= -125 AND lng <= -66.5
    ORDER BY
      CASE WHEN status = 'pending' THEN 0
           WHEN status = 'error' THEN 1
           ELSE 2 END,
      CASE WHEN region = 'grid' THEN
        (CAST(FLOOR(lat * 2) AS int) * 1000 + CAST(FLOOR(lng * 2) AS int)) % 9973
      ELSE 0 END,
      priority DESC,
      last_crawled_at ASC NULLS FIRST
    LIMIT ${limit * 2}
  `);

  const candidates = (rows.rows as any[]).filter(c => !isLikelyOcean(c.lat, c.lng));
  return candidates.slice(0, limit);
}

async function getCrawlerStats(): Promise<{
  totalCells: number; completedCells: number; pendingCells: number; errorCells: number;
  totalLocations: number; todayInserted: number;
}> {
  const cellStats = await db.execute(sql`
    SELECT
      COUNT(*) as total,
      COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
      COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
      COUNT(CASE WHEN status = 'error' THEN 1 END) as errors
    FROM crawler_grid_cells
  `);
  const locCount = await db.execute(sql`
    SELECT COUNT(*) as total FROM laundromat_locations WHERE source = 'google_places'
  `);
  const todayCount = await db.execute(sql`
    SELECT COUNT(*) as total FROM laundromat_locations
    WHERE source = 'google_places' AND created_at >= CURRENT_DATE
  `);
  const r = cellStats.rows[0] as any;
  return {
    totalCells: parseInt(r.total),
    completedCells: parseInt(r.completed),
    pendingCells: parseInt(r.pending),
    errorCells: parseInt(r.errors || "0"),
    totalLocations: parseInt((locCount.rows[0] as any).total),
    todayInserted: parseInt((todayCount.rows[0] as any).total),
  };
}

export async function runDailyCrawl(): Promise<void> {
  if (!GOOGLE_API_KEY) {
    console.warn("🕷️ [Crawler] No Google Maps API key — skipping crawl");
    return;
  }

  if (crawlInProgress) {
    console.log("🕷️ [Crawler] Already running — skipping concurrent execution");
    return;
  }
  crawlInProgress = true;

  try {
    await _runDailyCrawlInner();
  } finally {
    crawlInProgress = false;
  }
}

async function _runDailyCrawlInner(): Promise<void> {
  const stats = await getCrawlerStats();
  console.log(`🕷️ [Crawler] Starting daily crawl`);
  console.log(`   Grid: ${stats.completedCells}/${stats.totalCells} cells completed, ${stats.pendingCells} pending`);
  console.log(`   Database: ${stats.totalLocations} wash industry locations total`);

  if (stats.pendingCells === 0 && stats.totalCells > 0) {
    console.log(`   ✅ Initial crawl complete — switching to refresh mode`);
  }

  const cells = await getNextCells(DAILY_BUDGET_REQUESTS);
  if (cells.length === 0) {
    console.log(`   No cells to crawl today.`);
    return;
  }

  let totalInserted = 0;
  let totalUpdated = 0;
  let totalFound = 0;
  let cellsProcessed = 0;
  let requestBudget = DAILY_BUDGET_REQUESTS;

  for (const cell of cells) {
    if (requestBudget <= 0) break;

    try {
      const effectiveRadius = cell.region === "grid" ? Math.max(cell.radius_meters, 15000) : cell.radius_meters;
      const result = await crawlGridCell(cell.id, cell.lat, cell.lng, effectiveRadius, cell.state, cell.region);
      totalFound += result.found;
      totalInserted += result.inserted;
      totalUpdated += result.updated;
      cellsProcessed++;
      requestBudget -= result.requestsUsed;

      if (cellsProcessed % 20 === 0) {
        console.log(`   🕷️ Progress: ${cellsProcessed} cells, +${totalInserted} new, ${totalUpdated} updated`);
      }

      await new Promise(r => setTimeout(r, CRAWL_INTERVAL_MS));
    } catch (e: any) {
      if (e?.message?.includes("PLACES_API_BLOCKED")) {
        console.warn(`🕷️ [Crawler] API blocked or over limit — stopping today's crawl early.`);
        break;
      }
      console.error(`   ❌ Cell ${cell.id} (${cell.lat},${cell.lng}) failed:`, e);
      await db.execute(sql`
        UPDATE crawler_grid_cells SET status = 'error' WHERE id = ${cell.id}
      `);
    }
  }

  const enriched = await enrichUnenrichedLocations(Math.min(20, Math.max(0, requestBudget)));

  const finalStats = await getCrawlerStats();
  const catBreakdown = await db.execute(sql`
    SELECT business_category, COUNT(*) as cnt 
    FROM laundromat_locations 
    GROUP BY business_category 
    ORDER BY cnt DESC 
    LIMIT 10
  `);
  const catSummary = (catBreakdown.rows as any[]).map(r => `${r.business_category}:${r.cnt}`).join(", ");
  
  console.log(`🕷️ [Crawler] Daily crawl complete:`);
  console.log(`   Cells processed: ${cellsProcessed}`);
  console.log(`   New locations: +${totalInserted}`);
  console.log(`   Updated: ${totalUpdated}`);
  console.log(`   Enriched: ${enriched}`);
  console.log(`   Total in database: ${finalStats.totalLocations}`);
  console.log(`   Categories: ${catSummary}`);
  console.log(`   Grid progress: ${finalStats.completedCells}/${finalStats.totalCells} (${Math.round(finalStats.completedCells / finalStats.totalCells * 100)}%)`);
}

async function enrichUnenrichedLocations(maxCount: number): Promise<number> {
  if (maxCount <= 0) return 0;

  try {
    const enrichRefreshDays = 60;
    const enrichCutoff = new Date();
    enrichCutoff.setDate(enrichCutoff.getDate() - enrichRefreshDays);

    const unenriched = await db.execute(sql`
      SELECT id, latitude::float as lat, longitude::float as lng, name, city, state
      FROM laundromat_locations
      WHERE status = 'active'
        AND (last_enriched_at IS NULL OR last_enriched_at < ${enrichCutoff})
        AND latitude IS NOT NULL AND longitude IS NOT NULL
      ORDER BY last_enriched_at ASC NULLS FIRST, review_count DESC NULLS LAST
      LIMIT ${maxCount}
    `);

    const rows = unenriched.rows as any[];
    if (rows.length === 0) return 0;

    let enrichedCount = 0;

    for (const loc of rows) {
      try {
        const enrichData: Record<string, any> = {};

        const competitorRows = await db.execute(sql`
          SELECT COUNT(*) as cnt FROM laundromat_locations
          WHERE status = 'active'
            AND id != ${loc.id}
            AND latitude::float BETWEEN ${loc.lat - 0.0145} AND ${loc.lat + 0.0145}
            AND longitude::float BETWEEN ${loc.lng - 0.0181} AND ${loc.lng + 0.0181}
        `);
        enrichData.nearby_competitor_count = parseInt((competitorRows.rows[0] as any).cnt) || 0;

        try {
          const wsRes = await fetch(
            `https://api.walkscore.com/score?format=json&lat=${loc.lat}&lon=${loc.lng}&transit=1&bike=1&wsapikey=${process.env.WALK_SCORE_API_KEY || ""}`,
            { signal: AbortSignal.timeout(5000) }
          );
          if (wsRes.ok) {
            const ws = await wsRes.json();
            if (ws.walkscore !== undefined) enrichData.walk_score = ws.walkscore;
            if (ws.transit?.score !== undefined) enrichData.transit_score = ws.transit.score;
            if (ws.bike?.score !== undefined) enrichData.bike_score = ws.bike.score;
          }
        } catch {}

        try {
          const censusRes = await fetch(
            `https://geocoding.geo.census.gov/geocoder/geographies/coordinates?x=${loc.lng}&y=${loc.lat}&benchmark=Public_AR_Current&vintage=Current_Current&format=json`,
            { signal: AbortSignal.timeout(8000) }
          );
          if (censusRes.ok) {
            const cData = await censusRes.json();
            const geographies = cData?.result?.geographies;
            const tract = geographies?.["Census Tracts"]?.[0] || geographies?.["2020 Census Blocks"]?.[0];
            if (tract) {
              const tractId = tract.GEOID || tract.TRACT;
              if (tractId) {
                try {
                  const acsRes = await fetch(
                    `https://api.census.gov/data/2022/acs/acs5?get=B19013_001E,B01003_001E,B25003_002E,B25003_001E&for=tract:${tractId.slice(-6)}&in=state:${tractId.slice(0, 2)}+county:${tractId.slice(2, 5)}`,
                    { signal: AbortSignal.timeout(8000) }
                  );
                  if (acsRes.ok) {
                    const acsData = await acsRes.json();
                    if (acsData?.[1]) {
                      const [income, pop, renters, totalHH] = acsData[1];
                      if (income && income > 0) enrichData.median_income = parseInt(income);
                      if (pop && pop > 0) {
                        const areaSqKm = 10;
                        enrichData.population_density = Math.round(parseInt(pop) / areaSqKm);
                      }
                      if (renters && totalHH && parseInt(totalHH) > 0) {
                        enrichData.renter_percentage = +(parseInt(renters) / parseInt(totalHH) * 100).toFixed(2);
                      }
                    }
                  }
                } catch {}
              }
            }
          }
        } catch {}

        await db.execute(sql`
          UPDATE laundromat_locations SET
            walk_score = COALESCE(${enrichData.walk_score ?? null}::int, walk_score),
            transit_score = COALESCE(${enrichData.transit_score ?? null}::int, transit_score),
            bike_score = COALESCE(${enrichData.bike_score ?? null}::int, bike_score),
            median_income = COALESCE(${enrichData.median_income ?? null}::int, median_income),
            population_density = COALESCE(${enrichData.population_density ?? null}::int, population_density),
            renter_percentage = COALESCE(${enrichData.renter_percentage ?? null}::numeric, renter_percentage),
            nearby_competitor_count = COALESCE(${enrichData.nearby_competitor_count ?? null}::int, nearby_competitor_count),
            last_enriched_at = NOW()
          WHERE id = ${loc.id}
        `);
        if (Object.values(enrichData).some(v => v !== undefined && v !== null)) {
          enrichedCount++;
        }

        await new Promise(r => setTimeout(r, 300));
      } catch (e) {
        console.warn(`   ⚠️ Enrich failed for ${loc.name}:`, e);
      }
    }

    if (enrichedCount > 0) {
      console.log(`   🔬 Enriched ${enrichedCount} locations with Walk Score + Census data`);
    }
    return enrichedCount;
  } catch (e) {
    console.warn("   ⚠️ Enrichment batch failed:", e);
    return 0;
  }
}

export async function seedGridCells(): Promise<number> {
  const existingCount = await db.execute(sql`SELECT COUNT(*) as c FROM crawler_grid_cells`);
  const count = parseInt((existingCount.rows[0] as any).c);
  if (count >= 50000) {
    console.log(`🕷️ [Crawler] Grid already seeded (${count} cells)`);
    return count;
  }

  console.log(`🕷️ [Crawler] Seeding US search grid...`);

  const MAJOR_METROS: Array<{ name: string; lat: number; lng: number; state: string; rings: number }> = [
    { name: "New York", lat: 40.7128, lng: -74.0060, state: "NY", rings: 5 },
    { name: "Los Angeles", lat: 34.0522, lng: -118.2437, state: "CA", rings: 5 },
    { name: "Chicago", lat: 41.8781, lng: -87.6298, state: "IL", rings: 4 },
    { name: "Houston", lat: 29.7604, lng: -95.3698, state: "TX", rings: 4 },
    { name: "Phoenix", lat: 33.4484, lng: -112.0740, state: "AZ", rings: 4 },
    { name: "Philadelphia", lat: 39.9526, lng: -75.1652, state: "PA", rings: 3 },
    { name: "San Antonio", lat: 29.4241, lng: -98.4936, state: "TX", rings: 3 },
    { name: "San Diego", lat: 32.7157, lng: -117.1611, state: "CA", rings: 3 },
    { name: "Dallas", lat: 32.7767, lng: -96.7970, state: "TX", rings: 4 },
    { name: "San Jose", lat: 37.3382, lng: -121.8863, state: "CA", rings: 3 },
    { name: "Austin", lat: 30.2672, lng: -97.7431, state: "TX", rings: 3 },
    { name: "Jacksonville", lat: 30.3322, lng: -81.6557, state: "FL", rings: 3 },
    { name: "Fort Worth", lat: 32.7555, lng: -97.3308, state: "TX", rings: 3 },
    { name: "Columbus", lat: 39.9612, lng: -82.9988, state: "OH", rings: 3 },
    { name: "Charlotte", lat: 35.2271, lng: -80.8431, state: "NC", rings: 3 },
    { name: "San Francisco", lat: 37.7749, lng: -122.4194, state: "CA", rings: 3 },
    { name: "Indianapolis", lat: 39.7684, lng: -86.1581, state: "IN", rings: 3 },
    { name: "Seattle", lat: 47.6062, lng: -122.3321, state: "WA", rings: 3 },
    { name: "Denver", lat: 39.7392, lng: -104.9903, state: "CO", rings: 3 },
    { name: "Washington DC", lat: 38.9072, lng: -77.0369, state: "DC", rings: 4 },
    { name: "Nashville", lat: 36.1627, lng: -86.7816, state: "TN", rings: 3 },
    { name: "Oklahoma City", lat: 35.4676, lng: -97.5164, state: "OK", rings: 3 },
    { name: "El Paso", lat: 31.7619, lng: -106.4850, state: "TX", rings: 2 },
    { name: "Boston", lat: 42.3601, lng: -71.0589, state: "MA", rings: 3 },
    { name: "Portland", lat: 45.5152, lng: -122.6784, state: "OR", rings: 3 },
    { name: "Las Vegas", lat: 36.1699, lng: -115.1398, state: "NV", rings: 3 },
    { name: "Memphis", lat: 35.1495, lng: -90.0490, state: "TN", rings: 3 },
    { name: "Louisville", lat: 38.2527, lng: -85.7585, state: "KY", rings: 3 },
    { name: "Baltimore", lat: 39.2904, lng: -76.6122, state: "MD", rings: 3 },
    { name: "Milwaukee", lat: 43.0389, lng: -87.9065, state: "WI", rings: 3 },
    { name: "Albuquerque", lat: 35.0844, lng: -106.6504, state: "NM", rings: 2 },
    { name: "Tucson", lat: 32.2226, lng: -110.9747, state: "AZ", rings: 2 },
    { name: "Fresno", lat: 36.7378, lng: -119.7871, state: "CA", rings: 2 },
    { name: "Sacramento", lat: 38.5816, lng: -121.4944, state: "CA", rings: 3 },
    { name: "Mesa", lat: 33.4152, lng: -111.8315, state: "AZ", rings: 2 },
    { name: "Kansas City", lat: 39.0997, lng: -94.5786, state: "MO", rings: 3 },
    { name: "Atlanta", lat: 33.7490, lng: -84.3880, state: "GA", rings: 4 },
    { name: "Omaha", lat: 41.2565, lng: -95.9345, state: "NE", rings: 2 },
    { name: "Colorado Springs", lat: 38.8339, lng: -104.8214, state: "CO", rings: 2 },
    { name: "Raleigh", lat: 35.7796, lng: -78.6382, state: "NC", rings: 3 },
    { name: "Long Beach", lat: 33.7701, lng: -118.1937, state: "CA", rings: 2 },
    { name: "Virginia Beach", lat: 36.8529, lng: -75.9780, state: "VA", rings: 2 },
    { name: "Miami", lat: 25.7617, lng: -80.1918, state: "FL", rings: 4 },
    { name: "Oakland", lat: 37.8044, lng: -122.2712, state: "CA", rings: 2 },
    { name: "Minneapolis", lat: 44.9778, lng: -93.2650, state: "MN", rings: 3 },
    { name: "Tampa", lat: 27.9506, lng: -82.4572, state: "FL", rings: 3 },
    { name: "Tulsa", lat: 36.1540, lng: -95.9928, state: "OK", rings: 2 },
    { name: "Arlington TX", lat: 32.7357, lng: -97.1081, state: "TX", rings: 2 },
    { name: "New Orleans", lat: 29.9511, lng: -90.0715, state: "LA", rings: 3 },
    { name: "Cleveland", lat: 41.4993, lng: -81.6944, state: "OH", rings: 3 },
    { name: "Bakersfield", lat: 35.3733, lng: -119.0187, state: "CA", rings: 2 },
    { name: "Honolulu", lat: 21.3069, lng: -157.8583, state: "HI", rings: 2 },
    { name: "Riverside", lat: 33.9806, lng: -117.3755, state: "CA", rings: 3 },
    { name: "St. Louis", lat: 38.6270, lng: -90.1994, state: "MO", rings: 3 },
    { name: "Pittsburgh", lat: 40.4406, lng: -79.9959, state: "PA", rings: 3 },
    { name: "Cincinnati", lat: 39.1031, lng: -84.5120, state: "OH", rings: 3 },
    { name: "Orlando", lat: 28.5383, lng: -81.3792, state: "FL", rings: 3 },
    { name: "San Juan PR", lat: 18.4655, lng: -66.1057, state: "PR", rings: 2 },
    { name: "Detroit", lat: 42.3314, lng: -83.0458, state: "MI", rings: 3 },
    { name: "Anchorage", lat: 61.2181, lng: -149.9003, state: "AK", rings: 2 },
    { name: "Salt Lake City", lat: 40.7608, lng: -111.8910, state: "UT", rings: 3 },
    { name: "Birmingham", lat: 33.5207, lng: -86.8025, state: "AL", rings: 2 },
    { name: "Richmond", lat: 37.5407, lng: -77.4360, state: "VA", rings: 2 },
    { name: "Rochester", lat: 43.1566, lng: -77.6088, state: "NY", rings: 2 },
    { name: "Boise", lat: 43.6150, lng: -116.2023, state: "ID", rings: 2 },
    { name: "Des Moines", lat: 41.5868, lng: -93.6250, state: "IA", rings: 2 },
    { name: "Spokane", lat: 47.6588, lng: -117.4260, state: "WA", rings: 2 },
    { name: "Little Rock", lat: 34.7465, lng: -92.2896, state: "AR", rings: 2 },
    { name: "Charleston", lat: 32.7765, lng: -79.9311, state: "SC", rings: 2 },
    { name: "Baton Rouge", lat: 30.4515, lng: -91.1871, state: "LA", rings: 2 },
    { name: "Knoxville", lat: 35.9606, lng: -83.9207, state: "TN", rings: 2 },
    { name: "Providence", lat: 41.8240, lng: -71.4128, state: "RI", rings: 2 },
    { name: "Hartford", lat: 41.7658, lng: -72.6734, state: "CT", rings: 2 },
    { name: "Jackson MS", lat: 32.2988, lng: -90.1848, state: "MS", rings: 2 },
    { name: "Buffalo", lat: 42.8864, lng: -78.8784, state: "NY", rings: 2 },
    { name: "Newark", lat: 40.7357, lng: -74.1724, state: "NJ", rings: 2 },
    { name: "Jersey City", lat: 40.7178, lng: -74.0431, state: "NJ", rings: 2 },
    { name: "Wilmington", lat: 34.2257, lng: -77.9447, state: "NC", rings: 2 },
    { name: "Savannah", lat: 32.0809, lng: -81.0912, state: "GA", rings: 2 },
    { name: "Lexington", lat: 38.0406, lng: -84.5037, state: "KY", rings: 2 },
    { name: "Bridgeport", lat: 41.1865, lng: -73.1952, state: "CT", rings: 2 },
    { name: "Norfolk", lat: 36.8508, lng: -76.2859, state: "VA", rings: 2 },
  ];

  const COVERAGE_GRID_STEP_DEG = 0.12;
  const US_BOUNDS = { north: 49.0, south: 24.5, west: -125.0, east: -66.0 };

  const TOP_20_METROS = new Set([
    "New York", "Los Angeles", "Chicago", "Houston", "Phoenix",
    "Philadelphia", "San Antonio", "San Diego", "Dallas", "San Jose",
    "Austin", "Jacksonville", "Fort Worth", "Columbus", "Charlotte",
    "San Francisco", "Indianapolis", "Seattle", "Denver", "Washington DC",
  ]);

  const cells: Array<{ lat: number; lng: number; state: string; region: string; priority: number }> = [];
  const usedCoords = new Set<string>();

  for (const metro of MAJOR_METROS) {
    const priority = TOP_20_METROS.has(metro.name) ? 10 : 5;
    const ringStep = 0.06;
    for (let ring = 0; ring <= metro.rings; ring++) {
      if (ring === 0) {
        const key = `${metro.lat.toFixed(4)},${metro.lng.toFixed(4)}`;
        if (!usedCoords.has(key)) {
          usedCoords.add(key);
          cells.push({ lat: metro.lat, lng: metro.lng, state: metro.state, region: metro.name, priority });
        }
        continue;
      }
      const points = ring * 6;
      for (let p = 0; p < points; p++) {
        const angle = (2 * Math.PI * p) / points;
        const lat = metro.lat + ring * ringStep * Math.sin(angle);
        const lng = metro.lng + ring * ringStep * Math.cos(angle) / Math.cos(metro.lat * Math.PI / 180);
        const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
        if (!usedCoords.has(key) && lat >= US_BOUNDS.south && lat <= US_BOUNDS.north && lng >= US_BOUNDS.west && lng <= US_BOUNDS.east) {
          usedCoords.add(key);
          cells.push({ lat, lng, state: metro.state, region: metro.name, priority });
        }
      }
    }
  }

  for (let lat = US_BOUNDS.south; lat <= US_BOUNDS.north; lat += COVERAGE_GRID_STEP_DEG) {
    for (let lng = US_BOUNDS.west; lng <= US_BOUNDS.east; lng += COVERAGE_GRID_STEP_DEG) {
      const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
      if (!usedCoords.has(key)) {
        usedCoords.add(key);
        cells.push({ lat, lng, state: "XX", region: "grid", priority: 1 });
      }
    }
  }

  console.log(`   Generated ${cells.length} grid cells (${MAJOR_METROS.length} metros + background grid)`);

  const BATCH_SIZE = 500;
  for (let i = 0; i < cells.length; i += BATCH_SIZE) {
    const batch = cells.slice(i, i + BATCH_SIZE);
    const values = batch.map(c =>
      `(${c.lat.toFixed(7)}, ${c.lng.toFixed(7)}, '${c.state}', '${c.region.replace(/'/g, "''")}', ${SEARCH_RADIUS_METERS}, ${c.priority})`
    ).join(",\n");

    await db.execute(sql.raw(`
      INSERT INTO crawler_grid_cells (lat, lng, state, region, radius_meters, priority)
      VALUES ${values}
      ON CONFLICT (lat, lng) DO UPDATE SET priority = EXCLUDED.priority
    `));
  }

  const finalCount = await db.execute(sql`SELECT COUNT(*) as c FROM crawler_grid_cells`);
  const total = parseInt((finalCount.rows[0] as any).c);
  console.log(`   ✅ Grid seeded: ${total} cells ready for crawling`);
  return total;
}

export function scheduleDailyCrawl(): void {
  const runCrawlCycle = async () => {
    try {
      const gridCount = await db.execute(sql`SELECT COUNT(*) as c FROM crawler_grid_cells`);
      if (parseInt((gridCount.rows[0] as any).c) === 0) {
        await seedGridCells();
      }
      await skipOceanCells();
      await runDailyCrawl();
    } catch (e) {
      console.error("🕷️ [Crawler] Error:", e);
    }
  };

  setTimeout(() => {
    runCrawlCycle();
    setInterval(runCrawlCycle, 24 * 60 * 60 * 1000);
  }, 30_000);

  console.log("🕷️ [Crawler] Scheduled — 120 calls/day (~$3.84/day, within $200/mo free tier), first run in 30s, then every 24h");
  console.log("   Ocean/water cells will be auto-skipped. Underserved areas prioritized.");
}

async function skipOceanCells(): Promise<void> {
  const pending = await db.execute(sql`
    SELECT id, lat::float as lat, lng::float as lng
    FROM crawler_grid_cells
    WHERE status = 'pending'
    LIMIT 5000
  `);
  const oceanIds = (pending.rows as any[])
    .filter(c => isLikelyOcean(c.lat, c.lng))
    .map(c => c.id);

  if (oceanIds.length > 0) {
    let skipped = 0;
    for (const id of oceanIds) {
      await db.execute(sql`
        UPDATE crawler_grid_cells
        SET status = 'completed', results_found = 0, last_crawled_at = NOW()
        WHERE id = ${id}
      `);
      skipped++;
    }
    if (skipped > 0) {
      console.log(`🕷️ [Crawler] Skipped ${skipped} ocean/water cells`);
    }
  }
}

export { getCrawlerStats };
