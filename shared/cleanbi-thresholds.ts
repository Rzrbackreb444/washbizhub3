/**
 * CLEANBI Scoring Thresholds — Single Source of Truth
 *
 * Versioned threshold table consumed by `server/cleanbi-master-formulas.ts`.
 * Editing a threshold here is the ONLY supported way to change scoring
 * behavior — the master-formulas file imports these constants so the spec
 * comment, the code, and the wire response can never drift apart again.
 *
 * Bump CLEANBI_VERSION (semver) on any threshold change. The version is
 * surfaced in API responses so customers can detect when their saved
 * scores were computed under a different model.
 */

export const CLEANBI_VERSION = "2.1.0";

export const CLEANBI_VERSION_NOTES: Record<string, string> = {
  "2.0.0": "Initial 17-factor master formula.",
  "2.1.0":
    "Reconciled rent-ratio and EBITDA-margin scorers with documented spec " +
    "(rent 10–18% optimal, EBITDA 20–35% optimal). Added inputCompleteness " +
    "trust signal. Added cleanbiVersion to score response.",
};

/**
 * Rent as % of revenue. Spec optimal: 10–18%.
 * Lower (within optimal) = better. Above 35% = financial stress.
 */
export const RENT_RATIO_THRESHOLDS = [
  { maxRatio: 0.18, score: 100 }, // Optimal
  { maxRatio: 0.22, score: 85 },
  { maxRatio: 0.28, score: 70 },
  { maxRatio: 0.35, score: 55 },
  { maxRatio: Infinity, score: 40 },
] as const;

/**
 * EBITDA margin %. Spec optimal: 20–35% inclusive.
 * Below 20% = thin margins; strictly above 35% = exceptional but rare (verify).
 *
 * NOTE: walked top-to-bottom by `scoreEbitdaMargin`, so order matters. The
 * first entry uses `> 35` semantics (not `>= 35`) so that 35.0 itself stays
 * inside the optimal band — earlier versions inadvertently kicked an exact
 * 35% margin out of the 100 bucket.
 */
export const EBITDA_MARGIN_THRESHOLDS = [
  { minPctExclusive: 35, score: 95 }, // Above optimal — verify
  { minPct: 20, score: 100 }, // Optimal band 20–35 inclusive
  { minPct: 15, score: 80 },
  { minPct: 10, score: 60 },
  { minPct: 5, score: 45 },
  { minPct: -Infinity, score: 30 },
] as const;

/**
 * Revenue per machine ($/mo). Industry benchmarks.
 */
export const REVENUE_PER_MACHINE_THRESHOLDS = [
  { min: 3500, score: 100 },
  { min: 2500, score: 85 },
  { min: 1500, score: 70 },
  { min: 1000, score: 55 },
  { min: 0, score: 40 },
] as const;

export function scoreRentRatio(ratio: number): number {
  for (const t of RENT_RATIO_THRESHOLDS) {
    if (ratio <= t.maxRatio) return t.score;
  }
  return 40;
}

export function scoreEbitdaMargin(marginPct: number): number {
  for (const t of EBITDA_MARGIN_THRESHOLDS) {
    const passes = 'minPctExclusive' in t
      ? marginPct > t.minPctExclusive
      : marginPct >= t.minPct;
    if (passes) return t.score;
  }
  return 30;
}

export function scoreRevenuePerMachine(rpm: number): number {
  for (const t of REVENUE_PER_MACHINE_THRESHOLDS) {
    if (rpm >= t.min) return t.score;
  }
  return 40;
}
