export const CORPUS_SIZE = 35000;
export const CORPUS_SIZE_LABEL = "35,000";
export const CORPUS_SIZE_SHORT = "35K";
export const CORPUS_AVG_SCORE = 64;
export const CORPUS_TOP_BENCHMARK = 91;

// ----- Dramatized loss math -----
//
// "5-yr cash trap" projection used in DramatizedLossPreview to show buyers
// what they'd actually lose by buying a sub-A address at typical broker pricing.
// Calibrated against our corpus: average independent laundromat does ~$200k
// gross / yr; buyers typically pay 3.5x SDE (~$280k) plus ~$50k turnaround
// capex, so the at-risk capital floor is ~$330k. A B-grade location performs
// ~85% of pro-forma, C ~65%, D/Needs Work ~45% — the gap × 5 years is the
// cash trap.
//
// Formula is intentionally simple, monotonic, and rounded to clean thousands so
// the dollar number reads as confident estimate, not pseudo-precise. Score 85+
// returns 0 (we don't fear-monger A-grade locations — A boundary is 85 per
// shared/cleanbi-grades.ts canonical thresholds).
export function projectedFiveYearLoss(score: number | undefined | null): number {
  const s = typeof score === "number" ? score : 0;
  if (s >= 85) return 0;
  // ~$9,500 of 5-yr underperformance per missing CLEANBI point under 85
  const raw = (85 - s) * 9500;
  // round to nearest $1,000 for clean display
  return Math.max(0, Math.round(raw / 1000) * 1000);
}

// Companion: rough monthly cash bleed (loss / 60 months) — used in the
// "that's $X,XXX every single month you own it" sub-line.
export function monthlyBleedFromLoss(lossUSD: number): number {
  if (lossUSD <= 0) return 0;
  return Math.round(lossUSD / 60 / 100) * 100;
}

export function formatUSD(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}
