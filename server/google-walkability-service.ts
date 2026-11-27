/**
 * GOOGLE WALKABILITY SERVICE
 *
 * Replaces the paid Walk Score API with a free Google Places-based proxy.
 * Counts amenities within walking / transit / biking distance using the same
 * GOOGLE_MAPS_API_KEY already used elsewhere on the platform.
 *
 * Returns the SAME shape as the old WalkScoreResult so callers don't change.
 *
 * Methodology:
 *  - Walk score:    count of grocery, restaurant, school, pharmacy, cafe within 0.5 mi
 *  - Transit score: count of transit_station, bus_station, subway_station within 0.5 mi
 *  - Bike score:    count of bicycle_store, park within 1 mi
 *
 * Each raw count is mapped to a 0-100 score with a saturation curve calibrated
 * to roughly mirror Walk Score's bands (Walker's Paradise ≥90, Very Walkable ≥70...).
 *
 * © 2025 WashBizHub. All Rights Reserved.
 */

import { cacheGet, cacheSet, generateCacheKey } from "./cleanbi-cache-layer";
import { fetchRealWalkScore } from "./lib/walkscore-client";

export interface WalkScoreResult {
  walkScore: number;
  walkDescription: string;
  transitScore: number | null;
  transitDescription: string | null;
  transitSummary: string | null;
  bikeScore: number | null;
  bikeDescription: string | null;
  logoUrl: string;
  moreInfoLink: string;
  status: "success" | "error" | "not_available";
  error?: string;
  /**
   * Provenance of the score:
   *  - "walkscore"     = real Walk Score Public API (authoritative, paid)
   *  - "google_places" = our Google Places amenity-count proxy (fallback)
   * Surfaced in the memo and CLEANBI report so users know which they're seeing.
   */
  source: "walkscore" | "google_places";
}

const CACHE_TTL = 7 * 24 * 60 * 60; // 7 days
const HALF_MILE_METERS = 805;
const ONE_MILE_METERS = 1609;

/**
 * Saturation curve: maps a raw amenity count to a 0-100 score.
 * Calibrated against typical urban / suburban / rural amenity densities so that
 * results land in the same bands users expect from Walk Score.
 */
function countToScore(count: number, saturationAt: number): number {
  if (count <= 0) return 0;
  // Logarithmic-ish curve: hits ~70 at half saturation, ~95 at saturation, caps 100.
  const ratio = Math.min(count / saturationAt, 1.5);
  const score = 100 * (1 - Math.exp(-2.2 * ratio));
  return Math.max(0, Math.min(100, Math.round(score)));
}

function describeWalk(score: number): string {
  if (score >= 90) return "Walker's Paradise";
  if (score >= 70) return "Very Walkable";
  if (score >= 50) return "Somewhat Walkable";
  if (score >= 25) return "Car-Dependent";
  return "Almost All Errands Require a Car";
}

function describeTransit(score: number): string {
  if (score >= 90) return "Rider's Paradise";
  if (score >= 70) return "Excellent Transit";
  if (score >= 50) return "Good Transit";
  if (score >= 25) return "Some Transit";
  return "Minimal Transit";
}

function describeBike(score: number): string {
  if (score >= 90) return "Biker's Paradise";
  if (score >= 70) return "Very Bikeable";
  if (score >= 50) return "Bikeable";
  if (score >= 25) return "Somewhat Bikeable";
  return "Car-Dependent";
}

interface PlaceSearchOptions {
  lat: number;
  lng: number;
  radiusMeters: number;
  type?: string;
  keyword?: string;
}

/**
 * Single Google Places nearbysearch call. Returns count of unique results.
 * Treats network/quota errors as 0 results (degrades gracefully).
 */
async function countNearby(
  apiKey: string,
  opts: PlaceSearchOptions,
): Promise<number> {
  const params = new URLSearchParams({
    location: `${opts.lat},${opts.lng}`,
    radius: String(opts.radiusMeters),
    key: apiKey,
  });
  if (opts.type) params.set("type", opts.type);
  if (opts.keyword) params.set("keyword", opts.keyword);

  const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?${params.toString()}`;

  try {
    const response = await fetch(url);
    if (!response.ok) return 0;
    const data = await response.json();
    if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
      console.warn(`[Walkability] Google Places status: ${data.status}`);
      return 0;
    }
    const results = Array.isArray(data.results) ? data.results : [];
    // De-dupe by place_id in case keyword/type overlap returns repeats.
    const seen = new Set<string>();
    for (const r of results) if (r.place_id) seen.add(r.place_id);
    return seen.size;
  } catch (err) {
    console.warn(`[Walkability] Google Places fetch failed:`, (err as Error).message);
    return 0;
  }
}

/**
 * Get Google-based walkability scores for a location.
 * Drop-in replacement for the old getWalkScore() function.
 */
export async function getWalkabilityScores(
  lat: number,
  lng: number,
  address: string,
): Promise<WalkScoreResult> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    console.warn("⚠️ GOOGLE_MAPS_API_KEY not configured — walkability disabled");
    return {
      walkScore: 0,
      walkDescription: "Not Available",
      transitScore: null,
      transitDescription: null,
      transitSummary: null,
      bikeScore: null,
      bikeDescription: null,
      logoUrl: "",
      moreInfoLink: "",
      status: "error",
      source: "google_places",
      error: "Google Maps API key not configured",
    };
  }

  // Cache by 4-decimal lat/lng (~11m precision) — tight enough to be
  // location-specific but loose enough that nearby geocoder jitter still hits
  // the same cache entry instead of triggering 11 fresh Google Places calls.
  // v2 cache key — invalidates the v1 entries that were keyed before the
  // real-Walk-Score-first tier was introduced (otherwise old proxy results
  // would shadow the better authoritative numbers for 7 days).
  const cacheKey = generateCacheKey(
    "walkability_v2",
    `${lat.toFixed(4)},${lng.toFixed(4)}`,
  );
  const cached = await cacheGet<WalkScoreResult>(cacheKey);
  if (cached) {
    console.log(`✅ Walkability cache hit (${cached.source}): walk=${cached.walkScore}`);
    return cached;
  }

  // Tier 1: real Walk Score API (when WALK_SCORE_API_KEY is configured).
  // Fail-soft — any error returns null and we fall through to the proxy.
  const real = await fetchRealWalkScore(lat, lng, address);
  if (real) {
    const result: WalkScoreResult = {
      ...real,
      status: "success",
      source: "walkscore",
    };
    await cacheSet(cacheKey, result, CACHE_TTL);
    console.log(
      `✅ Walkability (Walk Score API): walk=${real.walkScore} ` +
        `transit=${real.transitScore ?? "n/a"} bike=${real.bikeScore ?? "n/a"}`,
    );
    return result;
  }

  try {
    // Walk amenities: 5 categories within half a mile.
    const [grocery, restaurant, school, pharmacy, cafe] = await Promise.all([
      countNearby(apiKey, { lat, lng, radiusMeters: HALF_MILE_METERS, type: "supermarket" }),
      countNearby(apiKey, { lat, lng, radiusMeters: HALF_MILE_METERS, type: "restaurant" }),
      countNearby(apiKey, { lat, lng, radiusMeters: HALF_MILE_METERS, type: "school" }),
      countNearby(apiKey, { lat, lng, radiusMeters: HALF_MILE_METERS, type: "pharmacy" }),
      countNearby(apiKey, { lat, lng, radiusMeters: HALF_MILE_METERS, type: "cafe" }),
    ]);

    // Transit: stations within half a mile.
    const [transitStation, busStation, subwayStation] = await Promise.all([
      countNearby(apiKey, { lat, lng, radiusMeters: HALF_MILE_METERS, type: "transit_station" }),
      countNearby(apiKey, { lat, lng, radiusMeters: HALF_MILE_METERS, type: "bus_station" }),
      countNearby(apiKey, { lat, lng, radiusMeters: HALF_MILE_METERS, type: "subway_station" }),
    ]);

    // Bike: parks + bike infrastructure within a mile.
    const [park, bikeStore] = await Promise.all([
      countNearby(apiKey, { lat, lng, radiusMeters: ONE_MILE_METERS, type: "park" }),
      countNearby(apiKey, { lat, lng, radiusMeters: ONE_MILE_METERS, type: "bicycle_store" }),
    ]);

    // Compose each score from weighted category counts.
    // Saturation thresholds tuned against urban benchmarks (NYC, SF, Chicago).
    const walkRaw = grocery * 4 + restaurant * 1 + school * 3 + pharmacy * 3 + cafe * 1.5;
    const walkScore = countToScore(walkRaw, 60);

    const transitRaw = transitStation * 3 + subwayStation * 4 + busStation * 1;
    const transitScore = countToScore(transitRaw, 25);

    const bikeRaw = park * 4 + bikeStore * 6;
    const bikeScore = countToScore(bikeRaw, 18);

    const result: WalkScoreResult = {
      walkScore,
      walkDescription: describeWalk(walkScore),
      transitScore,
      transitDescription: describeTransit(transitScore),
      transitSummary:
        transitStation + busStation + subwayStation > 0
          ? `${transitStation + busStation + subwayStation} transit stops within 0.5 mi`
          : null,
      bikeScore,
      bikeDescription: describeBike(bikeScore),
      logoUrl: "",
      moreInfoLink: "",
      status: "success",
      source: "google_places",
    };

    await cacheSet(cacheKey, result, CACHE_TTL);
    console.log(
      `✅ Walkability (Google): walk=${walkScore} transit=${transitScore} bike=${bikeScore} ` +
        `[grocery=${grocery} restaurant=${restaurant} school=${school} pharmacy=${pharmacy} ` +
        `transit=${transitStation + busStation + subwayStation} park=${park}]`,
    );
    return result;
  } catch (error) {
    const msg = (error as Error).message;
    console.error("❌ Walkability error:", msg);
    return {
      walkScore: 0,
      walkDescription: "Error",
      transitScore: null,
      transitDescription: null,
      transitSummary: null,
      bikeScore: null,
      bikeDescription: null,
      logoUrl: "",
      moreInfoLink: "",
      status: "error",
      source: "google_places",
      error: msg,
    };
  }
}

/**
 * Re-export the old name so existing imports continue to work during the
 * deprecation period. New code should import getWalkabilityScores directly.
 *
 * @deprecated Use getWalkabilityScores instead.
 */
export const getWalkScore = getWalkabilityScores;

/**
 * Display color for a walkability score. Matches CLEANBI grading palette.
 */
export function getWalkScoreColor(score: number): string {
  if (score >= 90) return "#22C55E";
  if (score >= 70) return "#A3E635";
  if (score >= 50) return "#FBBF24";
  if (score >= 25) return "#C8A661";
  return "#94A3B8";
}

/**
 * Walkability bonus added to the overall CLEANBI score.
 * Identical curve to the previous implementation.
 */
export function calculateWalkabilityBonus(walkScore: number): number {
  if (walkScore >= 90) return 10;
  if (walkScore >= 70) return 7;
  if (walkScore >= 50) return 4;
  if (walkScore >= 25) return 1;
  return 0;
}
