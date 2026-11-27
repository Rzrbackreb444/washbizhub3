/**
 * Laundromat Expert Pack (CLEANBI)
 *
 * v1.0 LIGHT WRAPPER. The full 17-factor canonical CLEANBI master formula
 * lives in server/cleanbi-master-formulas.ts and remains untouched — it
 * powers /cleanbi-explorer, the $49 PDF flow, valuation, etc.
 *
 * This wrapper exposes a SUBSET of the 17 factors via the unified
 * VerticalExpertPack interface so that the new /vertical-explorer surface
 * can score laundromats alongside coffee/gym/etc. with one code path.
 *
 * Phase-3 refactor (per replit.md roadmap) will collapse this wrapper and
 * cleanbi-master-formulas.ts into a single canonical implementation. Until
 * then, do NOT call this from CLEANBI's existing report/PDF/valuation flows.
 */
import type { VerticalExpertPack, VerticalFactor } from "./types";
import { scoreByDirection } from "./coffee";

const FACTORS: VerticalFactor[] = [
  {
    id: "rent_to_revenue_pct",
    label: "Rent % of Revenue",
    weight: 0.10,
    direction: "inverse",
    optimal: { min: 10, max: 18 },
    bounds: { min: 5, max: 35 },
    unit: "%",
    benchmark: "Optimal 10-18%. Above 22% squeezes margin; above 28% is unsustainable.",
    sources: ["CLA Laundromat Industry Benchmarks", "PlanetLaundry Operator Surveys"],
  },
  {
    id: "ebitda_margin_pct",
    label: "EBITDA Margin %",
    weight: 0.10,
    direction: "linear",
    optimal: { min: 25, max: 40 },
    bounds: { min: 5, max: 50 },
    unit: "%",
    benchmark: "Healthy 25-40%. Top operators 35%+. Below 15% indicates revenue or cost issue.",
    sources: ["CLA Benchmarks", "Coin Laundry Association"],
  },
  {
    id: "turns_per_day",
    label: "Turns Per Day",
    weight: 0.08,
    direction: "linear",
    optimal: { min: 4, max: 6 },
    bounds: { min: 1, max: 10 },
    unit: "TPD",
    benchmark: "4-6 TPD healthy; 6+ excellent. Below 3 TPD signals saturation or equipment issue.",
    sources: ["Speed Queen Operator Data", "Continental Girbau Benchmarks"],
  },
  {
    id: "utilities_pct",
    label: "Utilities % of Revenue",
    weight: 0.06,
    direction: "inverse",
    optimal: { min: 8, max: 12 },
    bounds: { min: 5, max: 25 },
    unit: "%",
    benchmark: "8-12% healthy. >18% indicates inefficient equipment or high local rates.",
    sources: ["EIA Commercial Energy", "CLA Utility Benchmarks"],
  },
  {
    id: "wdf_revenue_pct",
    label: "WDF (Wash-Dry-Fold) Revenue Mix %",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 25, max: 50 },
    bounds: { min: 0, max: 70 },
    unit: "%",
    benchmark: "WDF lifts margin substantially. 25-50% mix is operator sweet spot.",
    sources: ["AAdvantage Operator Network", "CLA WDF Margin Studies"],
  },
  {
    id: "cashless_enabled",
    label: "Cashless / Card Payment Enabled",
    weight: 0.04,
    direction: "boolean",
    benchmark: "Cashless lifts ticket size 15-25% and reduces theft. Now table stakes.",
    sources: ["PayRange Operator Reports", "ESD Card Systems Data"],
  },
  {
    id: "delivery_ready",
    label: "Delivery / Pickup Service Ready",
    weight: 0.04,
    direction: "boolean",
    benchmark: "Delivery WDF adds 20-40% revenue per active customer.",
    sources: ["AAdvantage Operator Network"],
  },
  {
    id: "avg_machine_age_yrs",
    label: "Average Machine Age (years)",
    weight: 0.07,
    direction: "inverse",
    optimal: { min: 0, max: 7 },
    bounds: { min: 0, max: 25 },
    unit: "yrs",
    benchmark: "0-7 yrs ideal. 15+ yrs signals impending capex and downtime.",
    sources: ["CLA Equipment Lifecycle Studies", "Speed Queen Service Data"],
  },
];

const SUM = FACTORS.reduce((s, f) => s + f.weight, 0);
if (Math.abs(SUM - 0.55) > 0.001) {
  throw new Error(
    `Laundromat pack factor weights sum to ${SUM.toFixed(3)}, expected 0.55. Fix server/expert-packs/laundromat.ts.`
  );
}

export const LAUNDROMAT_PACK: VerticalExpertPack = {
  vertical: "laundromat",
  brandName: "CLEANBI",
  tagline: "Formula King for laundromats — 17 factors, 35K+ benchmarks.",
  packVersion: "1.0.0-wrapper", // wrapper version; canonical engine = cleanbi-master-formulas.ts
  horizontalWeight: 0.45,
  factors: FACTORS,
  painPoints: [
    "Utility cost spikes (water + gas)",
    "Equipment failure and parts lead time",
    "Cashless conversion cost vs theft reduction",
    "WDF labor and pricing optimization",
    "Lease renewal and rent escalation",
    "Competition from new builds in same trade area",
    "Card processing fee creep",
    "Insurance premium hikes after flood/fire claims",
  ],
  headlineKpis: [
    "Turns Per Day",
    "Rent % of Revenue",
    "EBITDA Margin %",
    "Utilities % of Revenue",
  ],
  scoreFactor(factorId, value) {
    const f = FACTORS.find((x) => x.id === factorId);
    if (!f) return 50;
    if (value === null || value === undefined) return 50;
    return scoreByDirection(f, value);
  },
};
