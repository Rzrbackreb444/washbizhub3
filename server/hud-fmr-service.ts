/**
 * HUD Fair Market Rent Service
 *
 * Uses HUD_API_KEY (Bearer auth) to fetch official Fair Market Rents
 * by ZIP, county, or CBSA.
 *
 * Source: https://www.huduser.gov/portal/dataset/fmr-api.html
 *
 * Cached 30 days (HUD updates FMR annually).
 */

import { cacheGet, cacheSet, generateCacheKey } from "./cleanbi-cache-layer";

export interface HudFmrResult {
  status: "success" | "error" | "not_available";
  year: number;
  // Monthly Fair Market Rent in USD
  efficiency: number;
  oneBedroom: number;
  twoBedroom: number;
  threeBedroom: number;
  fourBedroom: number;
  // Convenience: average rent across bedroom counts (used as a market-rent benchmark)
  averageRent: number;
  source: "hud_fmr";
  zip?: string;
  state?: string;
  countyName?: string;
  metroName?: string;
  error?: string;
}

const CACHE_TTL = 30 * 24 * 60 * 60; // 30 days

/**
 * Get HUD Fair Market Rent for a ZIP code.
 *
 * @param zip 5-digit ZIP code
 * @param state 2-letter state abbreviation (used as fallback)
 */
export async function getFairMarketRent(zip: string, state?: string): Promise<HudFmrResult> {
  const apiKey = process.env.HUD_API_KEY;
  if (!apiKey) return emptyResult(zip, "HUD_API_KEY not configured");

  const cleanZip = zip.replace(/\D/g, "").slice(0, 5);
  if (!cleanZip || cleanZip.length !== 5) return emptyResult(zip, "Invalid ZIP");

  const cacheKey = generateCacheKey("hud_fmr", cleanZip);
  const cached = await cacheGet<HudFmrResult>(cacheKey);
  if (cached) return cached;

  try {
    // HUD ZIP-level FMR endpoint
    const year = currentFmrYear();
    const url = `https://www.huduser.gov/hudapi/public/fmr/data/${cleanZip}?year=${year}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      // Fall back to state-level lookup if ZIP not found
      if (res.status === 404 && state) {
        return await getStateFallback(state, cleanZip);
      }
      return emptyResult(cleanZip, `HTTP ${res.status}`);
    }

    const data = await res.json();
    const result = parseFmrPayload(data, cleanZip, year);
    await cacheSet(cacheKey, result, CACHE_TTL);
    return result;
  } catch (e: any) {
    console.error("[hud-fmr] Error:", e?.message || e);
    return emptyResult(cleanZip, e?.message || "fetch failed");
  }
}

function parseFmrPayload(data: any, zip: string, year: number): HudFmrResult {
  // HUD response structure: { data: { basicdata: {...} | [...], smallarea: {...} | [...] } }
  const basicData = data?.data?.basicdata;
  const node = Array.isArray(basicData) ? basicData[0] : basicData;
  if (!node) return emptyResult(zip, "Empty HUD response");

  const efficiency = Number(node["Efficiency"] ?? node.efficiency ?? 0);
  const oneBedroom = Number(node["One-Bedroom"] ?? node.one_bedroom ?? 0);
  const twoBedroom = Number(node["Two-Bedroom"] ?? node.two_bedroom ?? 0);
  const threeBedroom = Number(node["Three-Bedroom"] ?? node.three_bedroom ?? 0);
  const fourBedroom = Number(node["Four-Bedroom"] ?? node.four_bedroom ?? 0);

  const counts = [efficiency, oneBedroom, twoBedroom, threeBedroom, fourBedroom].filter((n) => n > 0);
  const averageRent = counts.length ? Math.round(counts.reduce((a, b) => a + b, 0) / counts.length) : 0;

  return {
    status: averageRent > 0 ? "success" : "not_available",
    year,
    efficiency,
    oneBedroom,
    twoBedroom,
    threeBedroom,
    fourBedroom,
    averageRent,
    source: "hud_fmr",
    zip,
    countyName: node.county_name || node.countyname,
    metroName: node.metro_name || node.metroname || node.area_name,
    state: node.state_name || node.state,
  };
}

async function getStateFallback(state: string, zip: string): Promise<HudFmrResult> {
  // Coarse state-level fallback if the ZIP wasn't covered
  return {
    status: "not_available",
    year: currentFmrYear(),
    efficiency: 0,
    oneBedroom: 0,
    twoBedroom: 0,
    threeBedroom: 0,
    fourBedroom: 0,
    averageRent: 0,
    source: "hud_fmr",
    zip,
    state,
  };
}

function currentFmrYear(): number {
  const now = new Date();
  // HUD publishes FY rents in October; if before Oct, use last fiscal year
  return now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
}

function emptyResult(zip: string, error: string): HudFmrResult {
  return {
    status: "error",
    year: currentFmrYear(),
    efficiency: 0,
    oneBedroom: 0,
    twoBedroom: 0,
    threeBedroom: 0,
    fourBedroom: 0,
    averageRent: 0,
    source: "hud_fmr",
    zip,
    error,
  };
}
