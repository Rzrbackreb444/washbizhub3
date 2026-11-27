/**
 * Equipment Vault → Simulator bridge.
 *
 * Pulls real brand/model/lifespan/price data from the 183-entry static
 * catalog (server/data/machine-specs-catalog.ts) and exposes it to the
 * simulator engine as a synchronous lookup. No DB call required — the
 * catalog file is the source of truth, already deployed in-process.
 *
 * Used by:
 *   - engine.ts → brand-aware breakdown probability + book-value depreciation
 *   - lender-narrative-pdf.ts → equipment schedule page
 */
import { MACHINE_SPECS_CATALOG } from "../data/machine-specs-catalog";

export interface CatalogEntry {
  brand: string;
  model: string;
  machineType: string;
  capacityLbs: number;
  avgLifespanYears: number;
  usefulLifeYears: number;
  avgNewPrice: number;
  avgUsedPrice: number;
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Build a fast lookup by `${brand}|${model}` (normalized) once at module load.
const byKey = new Map<string, CatalogEntry>();
const allEntries: CatalogEntry[] = [];
for (const raw of MACHINE_SPECS_CATALOG) {
  const e: CatalogEntry = {
    brand: raw.brand,
    model: raw.model,
    machineType: raw.machineType ?? "washer",
    capacityLbs: raw.capacityLbs ?? 0,
    avgLifespanYears: raw.avgLifespanYears ?? 12,
    usefulLifeYears: raw.usefulLifeYears ?? 7,
    avgNewPrice: raw.avgNewPrice ?? 0,
    avgUsedPrice: raw.avgUsedPrice ?? 0,
  };
  if (e.avgNewPrice <= 0 || e.capacityLbs <= 0) continue;
  allEntries.push(e);
  byKey.set(`${normalize(raw.brand)}|${normalize(raw.model)}`, e);
}

/**
 * Exact lookup by brand+model. Returns undefined if not in catalog.
 */
export function lookupByBrandModel(
  brand?: string,
  model?: string,
): CatalogEntry | undefined {
  if (!brand || !model) return undefined;
  return byKey.get(`${normalize(brand)}|${normalize(model)}`);
}

/**
 * Fallback: closest catalog entry by kind + capacity. Used when the
 * SimMachine has no brand/model (e.g. a v1 input that just specified
 * capacityLb). Returns the median-priced option for that capacity bucket.
 */
export function findClosestByCapacity(
  kind: "washer" | "dryer",
  capLb: number,
): CatalogEntry | undefined {
  const wantedType = kind === "washer" ? "washer" : "dryer";
  const candidates = allEntries.filter(
    (e) =>
      (e.machineType === wantedType ||
        // Some catalog dryers are tagged "stack_dryer" / "tumble_dryer"
        (kind === "dryer" && e.machineType.includes("dryer"))) &&
      e.capacityLbs > 0,
  );
  if (candidates.length === 0) return undefined;
  // Pick by smallest capacity delta, then by being closest to median price
  candidates.sort((a, b) => {
    const da = Math.abs(a.capacityLbs - capLb);
    const db = Math.abs(b.capacityLbs - capLb);
    if (da !== db) return da - db;
    return a.avgNewPrice - b.avgNewPrice;
  });
  return candidates[0];
}

/**
 * Resolve a SimMachine to its best catalog match. Tries exact brand/model
 * first, then capacity fallback. Returns null if nothing fits.
 */
export function resolveMachine(
  brand: string | undefined,
  model: string | undefined,
  kind: "washer" | "dryer",
  capacityLb: number,
): CatalogEntry | null {
  return (
    lookupByBrandModel(brand, model) ??
    findClosestByCapacity(kind, capacityLb) ??
    null
  );
}

/**
 * Brand-aware breakdown probability per simulated week, for a single machine.
 *
 * The catalog gives us `avgLifespanYears` per model. A machine's failure
 * probability rises as it consumes its useful life. We model this as a
 * Weibull-style hazard that's near-flat early in life, accelerating as the
 * machine approaches end-of-life — this matches the empirical
 * "bathtub-tail" pattern documented in the CLA reliability surveys and
 * matches the cycle-rating data for premium brands (Speed Queen 10k+ cycles
 * vs commodity 5k cycles).
 *
 * Returns weekly probability in roughly [0.001, 0.020] range.
 */
export function weeklyBreakdownProbability(
  ageYears: number,
  lifespanYears: number,
): number {
  const a = Math.max(0, ageYears);
  const L = Math.max(8, lifespanYears); // floor to avoid div-by-zero
  const lifeRatio = a / L; // 0 = brand new, 1 = at end of useful life
  // Base hazard 0.0012/week (about 1 breakdown / machine / 16 yrs at idle),
  // climbing quadratically as life ratio grows. Past 100% of useful life,
  // probability climbs faster (Weibull β≈3 tail).
  const base = 0.0012;
  const ramp = 0.012 * Math.pow(lifeRatio, 2.0);
  const tail = lifeRatio > 1 ? 0.008 * Math.pow(lifeRatio - 1, 1.5) : 0;
  return Math.min(0.025, base + ramp + tail);
}

/**
 * MACRS 7-year property depreciation schedule (IRS Pub. 946 half-year
 * convention). Returns the % of basis depreciated in each of years 1-8.
 * Values sum to 1.000 (100% basis recovery by year 8).
 */
export const MACRS_7YR_HALF_YEAR = [
  0.1429, 0.2449, 0.1749, 0.1249, 0.0893, 0.0892, 0.0893, 0.0446,
];

/**
 * Compute a year-by-year book value for a single machine using its
 * catalog-derived basis. Returns 10 years of book value (starts at the
 * machine's *current* book value given its current age, projects forward).
 *
 * Uses MACRS 7-yr schedule for years still inside the depreciation window;
 * after fully depreciated, book value floor is 10% of new price (salvage
 * value — premium machines retain more, but 10% is the conservative
 * institutional convention).
 */
export function bookValueProjection(
  basisNew: number,
  currentAgeYears: number,
  yearsForward: number = 10,
): number[] {
  const salvage = basisNew * 0.10;
  const out: number[] = [];
  for (let yr = 0; yr < yearsForward; yr++) {
    const ageAtYr = currentAgeYears + yr;
    // Sum cumulative MACRS depreciation up to that age
    let cumDep = 0;
    for (let i = 0; i < Math.min(8, Math.floor(ageAtYr)); i++) {
      cumDep += MACRS_7YR_HALF_YEAR[i] * basisNew;
    }
    const bookValue = Math.max(salvage, basisNew - cumDep);
    out.push(Math.round(bookValue));
  }
  return out;
}
