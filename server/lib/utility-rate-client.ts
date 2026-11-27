/**
 * OpenEI Utility Rate Database (URDB) client — real local utility rates.
 *
 * Why this exists: utility costs are 15–22% of laundromat OpEx (electric
 * + gas). A memo financial model that hand-waves "62% expense ratio"
 * without grounding it in the actual utility serving the parcel is not
 * lender-grade. This client returns the local commercial electric rate
 * so the memo can quote a real $/kWh anchor and a defensible annual
 * electric-cost projection.
 *
 * Strategy:
 *  1. Hit URDB filtered to Commercial sector + approved=true + by address.
 *  2. Across the returned rate schedules, extract first-tier $/kWh from
 *     each `energyratestructure[0][0].rate`.
 *  3. Median of those rates is our "typical commercial $/kWh" anchor —
 *     the median is robust to weird high-tier schedules a small mom-and-
 *     pop laundromat would never qualify for.
 *
 * Caching: 30-day cache keyed by lowercased address. Utility-rate
 * structures change quarterly at the fastest; 30 days is conservative
 * and aggressive enough to keep the OpenEI key under any soft quota.
 *
 * Failure model: returns null on any non-success path. Memo generator
 * skips the utility section when null. Never throws.
 *
 * Docs: https://openei.org/services/doc/rest/util_rates/?version=latest
 */

export interface UtilityRateProfile {
  utilityName: string | null;
  /** Median first-tier commercial $/kWh across returned schedules. */
  electricRateCommercialUsd: number | null;
  /** Number of approved commercial rate schedules used for the median. */
  scheduleSampleSize: number;
  /** Optional fixed monthly meter charge (median across schedules). */
  fixedMonthlyChargeUsd: number | null;
  /** Min and max first-tier rates seen, for context. */
  rateMinUsd: number | null;
  rateMaxUsd: number | null;
  source: "openei_urdb";
  fetchedAt: string;
}

const URDB_BASE = "https://api.openei.org/utility_rates";
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;
const MAX_SCHEDULES = 10;

const cache = new Map<string, { data: UtilityRateProfile | null; expires: number }>();

function median(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function num(v: any): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Extract the first-tier (lowest consumption) energy rate in $/kWh
 * from a URDB rate schedule. Returns null when the schedule is purely
 * demand-charge or has no flat energy rate (e.g. time-of-use only).
 */
function extractFirstTierRate(schedule: any): number | null {
  const ers = schedule?.energyratestructure;
  if (!Array.isArray(ers) || ers.length === 0) return null;
  const period0 = ers[0];
  if (!Array.isArray(period0) || period0.length === 0) return null;
  // First tier = lowest consumption block. Some schedules return the
  // rate in $/kWh, others in cents — URDB normalizes to $/kWh per docs.
  const rate = num(period0[0]?.rate);
  // Sanity check: commercial $/kWh anywhere from $0.04 to $0.45 is
  // plausible across the U.S. Anything outside is data junk.
  if (rate === null) return null;
  if (rate < 0.02 || rate > 0.6) return null;
  return rate;
}

export async function fetchUtilityProfile(
  address: string,
): Promise<UtilityRateProfile | null> {
  const apiKey = process.env.UTILITY_RATE_API_KEY;
  if (!apiKey) return null;

  const cleaned = String(address || "").trim();
  if (!cleaned) return null;

  const cacheKey = cleaned.toLowerCase().replace(/\s+/g, " ");
  const hit = cache.get(cacheKey);
  if (hit && hit.expires > Date.now()) return hit.data;

  const url =
    `${URDB_BASE}?version=latest&format=json&api_key=${encodeURIComponent(apiKey)}` +
    `&address=${encodeURIComponent(cleaned)}` +
    `&sector=Commercial&approved=true&detail=full&getpage=0&limit=${MAX_SCHEDULES}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, { headers: { Accept: "application/json" }, signal: controller.signal });
    if (!res.ok) {
      const negTtl = res.status === 404 ? 24 * 60 * 60 * 1000 : 60 * 60 * 1000;
      cache.set(cacheKey, { data: null, expires: Date.now() + negTtl });
      console.warn(`[utility-rate] HTTP ${res.status} for ${cleaned}`);
      return null;
    }
    const json: any = await res.json();
    const items: any[] = Array.isArray(json?.items) ? json.items : [];
    if (items.length === 0) {
      cache.set(cacheKey, { data: null, expires: Date.now() + 24 * 60 * 60 * 1000 });
      return null;
    }

    const rates: number[] = [];
    const fixedCharges: number[] = [];
    const utilityNames = new Map<string, number>();

    for (const item of items) {
      const r = extractFirstTierRate(item);
      if (r !== null) rates.push(r);
      const fixed = num(item?.fixedchargefirstmeter);
      if (fixed !== null && fixed >= 0 && fixed < 1000) fixedCharges.push(fixed);
      const u = String(item?.utility || "").trim();
      if (u) utilityNames.set(u, (utilityNames.get(u) || 0) + 1);
    }

    if (rates.length === 0) {
      cache.set(cacheKey, { data: null, expires: Date.now() + 24 * 60 * 60 * 1000 });
      return null;
    }

    const utilityName = utilityNames.size > 0
      ? [...utilityNames.entries()].sort((a, b) => b[1] - a[1])[0][0]
      : null;

    const profile: UtilityRateProfile = {
      utilityName,
      electricRateCommercialUsd: median(rates),
      scheduleSampleSize: rates.length,
      fixedMonthlyChargeUsd: median(fixedCharges),
      rateMinUsd: rates.length ? Math.min(...rates) : null,
      rateMaxUsd: rates.length ? Math.max(...rates) : null,
      source: "openei_urdb",
      fetchedAt: new Date().toISOString(),
    };

    cache.set(cacheKey, { data: profile, expires: Date.now() + CACHE_TTL_MS });
    console.log(
      `⚡ Utility profile: ${cleaned.slice(0, 60)} → ${utilityName ?? "?"} ` +
      `@ $${profile.electricRateCommercialUsd?.toFixed(4)}/kWh ` +
      `(median of ${profile.scheduleSampleSize} commercial schedules)`,
    );
    return profile;
  } catch (err: any) {
    if (err?.name === "AbortError") {
      console.warn(`[utility-rate] timeout for ${cleaned}`);
    } else {
      console.warn(`[utility-rate] error:`, err?.message || err);
    }
    cache.set(cacheKey, { data: null, expires: Date.now() + 60 * 60 * 1000 });
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Estimate annual electric cost for a typical self-service laundromat.
 * Uses a 95,000 kWh/year baseline (mid-point for a 15-machine store
 * per Coin Laundry Association operator surveys) and the median local
 * commercial $/kWh from URDB.
 *
 * Returned ranges (low/mid/high) reflect 70K – 130K kWh/year span
 * across small-to-mid laundromats so the memo can present a realistic
 * envelope rather than a single false-precision number.
 */
export function projectAnnualElectricCost(
  ratePerKwh: number,
): { low: number; mid: number; high: number } {
  return {
    low: Math.round(ratePerKwh * 70_000),
    mid: Math.round(ratePerKwh * 95_000),
    high: Math.round(ratePerKwh * 130_000),
  };
}
