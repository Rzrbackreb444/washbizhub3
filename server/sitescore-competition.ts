/**
 * SiteScore Competition Sweep — Smart, Vertical-Aware
 *
 * Improvements over v1:
 *   1. Multi-strategy queries: place-type + each keyword, paginated up to 60 results each
 *   2. Smart relevance filtering — uses each use-case's `relevance` rules so a
 *      "coffee" sweep no longer returns "Austin Visitor Center" or museums
 *   3. Filters out CLOSED_PERMANENTLY businesses
 *   4. rankby=distance for inner ring (catches small operators near center)
 *      AND rankby=prominence for whole radius (catches well-known competitors)
 *   5. Anchor tenant detection — separate sweeps for the use case's anchorTenants
 *      list within 0.5 mi, returned for engine to lift score
 *   6. Helper: nearbyOfTypes() — generic nearby search used by hard-rule
 *      checks like the cannabis school/park buffer
 */

import type { UseCaseConfig } from "./sitescore-use-cases";

interface PlaceResult {
  place_id: string;
  name: string;
  formatted_address?: string;
  vicinity?: string;
  geometry?: { location: { lat: number; lng: number } };
  rating?: number;
  user_ratings_total?: number;
  price_level?: number;
  types?: string[];
  business_status?: string;
  permanently_closed?: boolean;
}

export interface CompetitorRow {
  name: string;
  address?: string;
  distance: number;
  lat: number;
  lng: number;
  rating?: number;
  reviewCount?: number;
  priceLevel?: number;
  types?: string[];
}

export interface AnchorTenantHit {
  name: string;
  query: string; // which anchor name matched
  distance: number;
  lat: number;
  lng: number;
}

export interface CompetitionSweep {
  competitors: CompetitorRow[];
  within1Mi: number;
  within3Mi: number;
  within5Mi: number;
  avgRating: number;
  highRatedCount: number;
  lowRatedCount: number;
  totalCandidatesScanned: number; // raw Places hits before relevance filter
  filteredOutCount: number; // how many Places hits were filtered as irrelevant
  anchorTenants: AnchorTenantHit[];
}

const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

// ============================================================================
// PUBLIC API
// ============================================================================

export async function findCompetitorsForUseCase(
  lat: number,
  lng: number,
  useCase: UseCaseConfig,
  radiusMiles: number = 5
): Promise<CompetitionSweep> {
  if (!GOOGLE_MAPS_API_KEY) return emptySweep();
  if (!useCase.competitionKeywords?.length && !useCase.competitionPlaceType) {
    return emptySweep();
  }

  const radiusMeters = Math.round(radiusMiles * 1609.34);
  const seen = new Set<string>();
  const rawCandidates: PlaceResult[] = [];

  // Strategy 1: place-type sweep (most authoritative when defined), paginated
  if (useCase.competitionPlaceType) {
    const typed = await runPaginatedNearby({
      lat,
      lng,
      radiusMeters,
      type: useCase.competitionPlaceType,
    });
    for (const p of typed) {
      if (p.place_id && !seen.has(p.place_id)) {
        seen.add(p.place_id);
        rawCandidates.push(p);
      }
    }
  }

  // Strategy 2: each keyword paginated
  for (const kw of useCase.competitionKeywords) {
    const kwHits = await runPaginatedNearby({
      lat,
      lng,
      radiusMeters,
      keyword: kw,
    });
    for (const p of kwHits) {
      if (p.place_id && !seen.has(p.place_id)) {
        seen.add(p.place_id);
        rawCandidates.push(p);
      }
    }
  }

  // Strategy 3: rankby=distance for the closest 20 (catches tiny local operators
  // that don't rank prominently in a wide-radius search)
  const firstKw = useCase.competitionKeywords[0] || useCase.competitionPlaceType;
  if (firstKw) {
    const closeOnes = await runNearbyByDistance({
      lat,
      lng,
      keyword: useCase.competitionKeywords[0],
      type: useCase.competitionPlaceType,
    });
    for (const p of closeOnes) {
      if (p.place_id && !seen.has(p.place_id)) {
        seen.add(p.place_id);
        rawCandidates.push(p);
      }
    }
  }

  // Filter: business open + within radius + smart relevance
  const competitors: CompetitorRow[] = [];
  let filteredOut = 0;
  for (const place of rawCandidates) {
    if (place.business_status === "CLOSED_PERMANENTLY" || place.permanently_closed) {
      filteredOut++;
      continue;
    }
    const loc = place.geometry?.location;
    if (!loc) {
      filteredOut++;
      continue;
    }
    const dist = haversineMiles(lat, lng, loc.lat, loc.lng);
    if (dist > radiusMiles) {
      filteredOut++;
      continue;
    }
    if (!isRelevant(place, useCase)) {
      filteredOut++;
      continue;
    }
    competitors.push({
      name: place.name,
      address: place.formatted_address || place.vicinity,
      distance: Math.round(dist * 100) / 100,
      lat: loc.lat,
      lng: loc.lng,
      rating: place.rating,
      reviewCount: place.user_ratings_total,
      priceLevel: place.price_level,
      types: place.types,
    });
  }

  competitors.sort((a, b) => a.distance - b.distance);

  const within1Mi = competitors.filter((c) => c.distance <= 1).length;
  const within3Mi = competitors.filter((c) => c.distance <= 3).length;
  const within5Mi = competitors.filter((c) => c.distance <= 5).length;

  const rated = competitors.filter((c) => typeof c.rating === "number");
  const avgRating = rated.length ? rated.reduce((s, c) => s + (c.rating || 0), 0) / rated.length : 0;
  const highRatedCount = rated.filter((c) => (c.rating || 0) >= 4.4).length;
  const lowRatedCount = rated.filter((c) => (c.rating || 0) < 3.5).length;

  // Anchor tenant detection — small parallel sweep, 0.5 mi radius
  const anchorTenants = await findAnchorTenants(lat, lng, useCase.anchorTenants);

  return {
    competitors,
    within1Mi,
    within3Mi,
    within5Mi,
    avgRating: Math.round(avgRating * 10) / 10,
    highRatedCount,
    lowRatedCount,
    totalCandidatesScanned: rawCandidates.length,
    filteredOutCount: filteredOut,
    anchorTenants,
  };
}

/**
 * Generic helper used by hard-rule checks (e.g. dispensary 1000ft school/park buffer).
 * Returns nearby places of the given Google Places types within the radius.
 */
export async function nearbyOfTypes(
  lat: number,
  lng: number,
  types: string[],
  radiusMeters: number
): Promise<Array<{ name: string; type: string; distanceMeters: number; lat: number; lng: number }>> {
  if (!GOOGLE_MAPS_API_KEY) return [];
  const seen = new Set<string>();
  const hits: Array<{ name: string; type: string; distanceMeters: number; lat: number; lng: number }> = [];

  await Promise.all(
    types.map(async (type) => {
      const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radiusMeters}&type=${encodeURIComponent(type)}&key=${GOOGLE_MAPS_API_KEY}`;
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
        const data = await res.json();
        if (!data?.results) return;
        for (const place of data.results as PlaceResult[]) {
          if (!place.place_id || seen.has(place.place_id)) continue;
          seen.add(place.place_id);
          const loc = place.geometry?.location;
          if (!loc) continue;
          const distMi = haversineMiles(lat, lng, loc.lat, loc.lng);
          const distM = distMi * 1609.34;
          if (distM <= radiusMeters) {
            hits.push({
              name: place.name,
              type,
              distanceMeters: Math.round(distM),
              lat: loc.lat,
              lng: loc.lng,
            });
          }
        }
      } catch {
        /* swallow per-type errors */
      }
    })
  );

  hits.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return hits;
}

// ============================================================================
// SMART RELEVANCE FILTER
// ============================================================================

function isRelevant(place: PlaceResult, useCase: UseCaseConfig): boolean {
  const rel = useCase.relevance;
  // No filter defined → accept (use case is "general" or open by design)
  if (!rel || (!rel.requiredAnyType && !rel.requireNameRegex && !rel.excludeAnyType && !rel.excludeNameRegex)) {
    return true;
  }

  const placeTypes = place.types || [];
  const name = place.name || "";

  // Negative filters first — exclude wins
  if (rel.excludeAnyType?.length) {
    if (placeTypes.some((t) => rel.excludeAnyType!.includes(t))) return false;
  }
  if (rel.excludeNameRegex && rel.excludeNameRegex.test(name)) return false;

  // Positive: must satisfy AT LEAST ONE of (requiredAnyType match) OR (requireNameRegex match)
  // If neither is defined, we already returned true above.
  const hasReqType = !!rel.requiredAnyType?.length;
  const hasReqName = !!rel.requireNameRegex;

  const typeMatch = hasReqType && placeTypes.some((t) => rel.requiredAnyType!.includes(t));
  const nameMatch = hasReqName && rel.requireNameRegex!.test(name);

  if (hasReqType && hasReqName) return typeMatch || nameMatch;
  if (hasReqType) return typeMatch;
  if (hasReqName) return nameMatch;
  return true;
}

// ============================================================================
// GOOGLE PLACES PAGINATION
// ============================================================================

async function runPaginatedNearby(opts: {
  lat: number;
  lng: number;
  radiusMeters: number;
  type?: string;
  keyword?: string;
}): Promise<PlaceResult[]> {
  const params = new URLSearchParams({
    location: `${opts.lat},${opts.lng}`,
    radius: String(opts.radiusMeters),
    key: GOOGLE_MAPS_API_KEY!,
  });
  if (opts.type) params.set("type", opts.type);
  if (opts.keyword) params.set("keyword", opts.keyword);

  const out: PlaceResult[] = [];
  let url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?${params.toString()}`;
  let pages = 0;

  while (url && pages < 3) {
    pages++;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      const data = await res.json();
      if (Array.isArray(data?.results)) out.push(...data.results);
      const next = data?.next_page_token;
      if (!next) break;
      // Google requires a brief pause before next_page_token becomes valid
      await new Promise((r) => setTimeout(r, 2100));
      url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?pagetoken=${encodeURIComponent(
        next
      )}&key=${GOOGLE_MAPS_API_KEY}`;
    } catch {
      break;
    }
  }
  return out;
}

async function runNearbyByDistance(opts: {
  lat: number;
  lng: number;
  type?: string;
  keyword?: string;
}): Promise<PlaceResult[]> {
  // rankby=distance requires at least one of keyword|name|type and forbids radius
  const params = new URLSearchParams({
    location: `${opts.lat},${opts.lng}`,
    rankby: "distance",
    key: GOOGLE_MAPS_API_KEY!,
  });
  if (opts.type) params.set("type", opts.type);
  if (opts.keyword) params.set("keyword", opts.keyword);
  const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?${params.toString()}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const data = await res.json();
    return Array.isArray(data?.results) ? data.results : [];
  } catch {
    return [];
  }
}

// ============================================================================
// ANCHOR TENANT DETECTION
// ============================================================================

async function findAnchorTenants(
  lat: number,
  lng: number,
  anchorNames: string[]
): Promise<AnchorTenantHit[]> {
  if (!GOOGLE_MAPS_API_KEY || !anchorNames?.length) return [];
  const radiusMeters = Math.round(0.5 * 1609.34); // 0.5 mile
  const hits: AnchorTenantHit[] = [];
  const seen = new Set<string>();

  await Promise.all(
    anchorNames.map(async (anchor) => {
      const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radiusMeters}&keyword=${encodeURIComponent(
        anchor
      )}&key=${GOOGLE_MAPS_API_KEY}`;
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
        const data = await res.json();
        if (!Array.isArray(data?.results)) return;
        for (const place of data.results as PlaceResult[]) {
          if (!place.place_id || seen.has(place.place_id)) continue;
          // Confirm the name actually contains the anchor (Google sometimes returns loose matches)
          if (!place.name?.toLowerCase().includes(anchor.toLowerCase().split(" ")[0])) continue;
          seen.add(place.place_id);
          const loc = place.geometry?.location;
          if (!loc) continue;
          const dist = haversineMiles(lat, lng, loc.lat, loc.lng);
          if (dist > 0.5) continue;
          hits.push({
            name: place.name,
            query: anchor,
            distance: Math.round(dist * 100) / 100,
            lat: loc.lat,
            lng: loc.lng,
          });
        }
      } catch {
        /* swallow per-anchor errors */
      }
    })
  );

  hits.sort((a, b) => a.distance - b.distance);
  return hits;
}

// ============================================================================
// HELPERS
// ============================================================================

function emptySweep(): CompetitionSweep {
  return {
    competitors: [],
    within1Mi: 0,
    within3Mi: 0,
    within5Mi: 0,
    avgRating: 0,
    highRatedCount: 0,
    lowRatedCount: 0,
    totalCandidatesScanned: 0,
    filteredOutCount: 0,
    anchorTenants: [],
  };
}

function haversineMiles(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
