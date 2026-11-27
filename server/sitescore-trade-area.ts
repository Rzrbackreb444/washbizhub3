/**
 * SiteScore Trade Area Aggregator
 *
 * The home census tract alone gives a misleading "population" number — a
 * downtown tract might be ~3,500 residents but the 1-mile trade area is
 * 30,000+. This module samples points around the address, resolves each
 * to its census tract, dedupes, and sums populations to give a true
 * trade-area population for the 1mi and 3mi rings.
 *
 * Same demographics (income, renter %, age) are still pulled from the
 * home tract via census-data-service — those vary much less inside a
 * 1mi radius than population does.
 */

import { getTractFromCoords } from "./census-data-service";

const CENSUS_API_KEY = process.env.CENSUS_API_KEY || ""; // optional
const CACHE = new Map<string, { population: number; tractsHit: number; expiresAt: number }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 1 day

export interface TradeAreaResult {
  population1Mi: number;
  population3Mi: number;
  tractsHit1Mi: number;
  tractsHit3Mi: number;
  source: "census_acs_aggregated" | "fallback";
}

export async function getTradeAreaPopulation(
  lat: number,
  lng: number,
  homeTractPopulation?: number
): Promise<TradeAreaResult> {
  const ring1 = await aggregateRing(lat, lng, 0.7, 6); // 6 sample points at 0.7mi catches 1mi-ish ring
  const ring3 = await aggregateRing(lat, lng, 2.0, 8); // 8 sample points at 2mi catches 3mi-ish ring

  // Always include home tract (in case sampling missed it)
  const homePop = homeTractPopulation || 0;
  const pop1 = Math.max(ring1.population, homePop);
  const pop3 = Math.max(ring3.population, pop1);

  return {
    population1Mi: pop1,
    population3Mi: pop3,
    tractsHit1Mi: ring1.tractsHit,
    tractsHit3Mi: ring3.tractsHit,
    source: ring1.tractsHit > 0 || ring3.tractsHit > 0 ? "census_acs_aggregated" : "fallback",
  };
}

async function aggregateRing(
  centerLat: number,
  centerLng: number,
  radiusMiles: number,
  sampleCount: number
): Promise<{ population: number; tractsHit: number }> {
  const cacheKey = `${centerLat.toFixed(3)},${centerLng.toFixed(3)},${radiusMiles}`;
  const cached = CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { population: cached.population, tractsHit: cached.tractsHit };
  }

  // Generate sample points evenly around the circle
  const samples: Array<{ lat: number; lng: number }> = [];
  for (let i = 0; i < sampleCount; i++) {
    const angle = (2 * Math.PI * i) / sampleCount;
    const dLat = (radiusMiles / 69) * Math.cos(angle);
    const dLng = (radiusMiles / (69 * Math.cos((centerLat * Math.PI) / 180))) * Math.sin(angle);
    samples.push({ lat: centerLat + dLat, lng: centerLng + dLng });
  }

  // Resolve each sample to a tract (parallel)
  const tractKeys = await Promise.all(
    samples.map(async (s) => {
      try {
        const t = await getTractFromCoords(s.lat, s.lng);
        return t ? `${t.state}-${t.county}-${t.tract}` : null;
      } catch {
        return null;
      }
    })
  );

  const uniqueTracts = new Map<string, { state: string; county: string; tract: string }>();
  for (let i = 0; i < tractKeys.length; i++) {
    const key = tractKeys[i];
    if (!key || uniqueTracts.has(key)) continue;
    const [state, county, tract] = key.split("-");
    uniqueTracts.set(key, { state, county, tract });
  }

  if (uniqueTracts.size === 0) {
    CACHE.set(cacheKey, { population: 0, tractsHit: 0, expiresAt: Date.now() + CACHE_TTL_MS });
    return { population: 0, tractsHit: 0 };
  }

  // Fetch populations in parallel from Census ACS B01003
  const populations = await Promise.all(
    Array.from(uniqueTracts.values()).map((t) => fetchTractPopulation(t.state, t.county, t.tract))
  );

  const totalPopulation = populations.reduce((s, p) => s + p, 0);
  const result = { population: totalPopulation, tractsHit: uniqueTracts.size };
  CACHE.set(cacheKey, { ...result, expiresAt: Date.now() + CACHE_TTL_MS });
  return result;
}

async function fetchTractPopulation(stateFips: string, countyFips: string, tractFips: string): Promise<number> {
  try {
    const url = `https://api.census.gov/data/2022/acs/acs5?get=B01003_001E&for=tract:${tractFips}&in=state:${stateFips}+county:${countyFips}${
      CENSUS_API_KEY ? `&key=${CENSUS_API_KEY}` : ""
    }`;
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) return 0;
    const data = await res.json();
    if (!Array.isArray(data) || data.length < 2) return 0;
    return Number(data[1][0]) || 0;
  } catch {
    return 0;
  }
}
