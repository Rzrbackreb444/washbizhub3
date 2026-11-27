/**
 * CoffeeBI — Vertical Expert Pack v1.0
 *
 * Layered on SiteScore's "coffee" horizontal config. Adds 11 coffee-specific
 * operational and financial factors based on real industry benchmarks from
 * the Specialty Coffee Association (SCA), IBISWorld 2024-2026 reports, NCA,
 * and BizBuySell SDE multiples for independent coffee shops.
 *
 * Tagline: "Formula King depth for specialty coffee retail."
 *
 * IMPORTANT: This is the v1.0 scoring pack. Monte Carlo, Equipment Valuator,
 * PDF generator, and the standalone calculator suite are NOT included in v1.0
 * — those are separate work items per the Universal Vertical Expert Pack
 * roadmap (Phase 2+).
 */
import type { VerticalExpertPack, VerticalFactor } from "./types";

const FACTORS: VerticalFactor[] = [
  {
    id: "prime_cost_pct",
    label: "Prime Cost % (COGS + Labor / Revenue)",
    weight: 0.10,
    direction: "inverse",
    optimal: { min: 50, max: 55 },
    bounds: { min: 40, max: 80 },
    unit: "%",
    benchmark:
      "Optimal 50-55%; under 60% is healthy. Above 65% indicates pricing or labor inefficiency.",
    sources: ["SCA Retail Benchmarks 2024-2025", "NRA Restaurant Industry Operations Report"],
  },
  {
    id: "avg_ticket",
    label: "Average Ticket Size",
    weight: 0.07,
    direction: "bell",
    optimal: { min: 6, max: 12 },
    bounds: { min: 3, max: 20 },
    unit: "$",
    benchmark:
      "Specialty independents: $6-12 ideal. Sub-$5 implies commodity pricing; $15+ implies food-heavy menu (different model).",
    sources: ["SCA 2025 Coffee Price Watch", "IBISWorld Coffee & Snack Shops US Report"],
  },
  {
    id: "transactions_per_day",
    label: "Daily Transactions",
    weight: 0.08,
    direction: "linear",
    optimal: { min: 200, max: 400 },
    bounds: { min: 50, max: 800 },
    unit: "tx/day",
    benchmark:
      "Profitable indies: 150-400+ daily. <100/day signals location or marketing problem.",
    sources: ["IBISWorld 2025", "NCA Coffee Retail Operator Survey"],
  },
  {
    id: "peak_throughput",
    label: "Peak Hour Throughput (table turns or queue clear)",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 2.0, max: 4.0 },
    bounds: { min: 0.5, max: 6.0 },
    unit: "turns/hr",
    benchmark:
      "Morning peak should clear 2.0+ turns/hour. Below 1.5 = queue abandonment risk.",
    sources: ["SCA Cafe Operations Best Practices"],
  },
  {
    id: "labor_pct",
    label: "Labor % of Revenue",
    weight: 0.05,
    direction: "inverse",
    optimal: { min: 25, max: 30 },
    bounds: { min: 20, max: 45 },
    unit: "%",
    benchmark:
      "Healthy: 25-30%. Over 35% in non-tipped markets is unsustainable; up to 40% in high-min-wage states.",
    sources: ["BLS Food Services Wage Data 2025", "NRA Operations Report"],
  },
  {
    id: "utilities_pct",
    label: "Utilities % of Revenue",
    weight: 0.04,
    direction: "inverse",
    optimal: { min: 2, max: 4 },
    bounds: { min: 1, max: 10 },
    unit: "%",
    benchmark:
      "Coffee is energy-intensive (espresso, refrigeration, ovens). 2-4% healthy; >6% means equipment audit overdue.",
    sources: ["EIA Commercial Energy 2024", "SCA Sustainability Report"],
  },
  {
    id: "sales_per_labor_hour",
    label: "Sales per Labor Hour",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 80, max: 150 },
    bounds: { min: 30, max: 250 },
    unit: "$/hr",
    benchmark:
      "Top performers $100+/labor-hour. Below $60 indicates overstaffing or low ticket.",
    sources: ["SCA Retail Benchmarks"],
  },
  {
    id: "waste_pct",
    label: "Waste / Spoilage %",
    weight: 0.03,
    direction: "inverse",
    optimal: { min: 0, max: 4 },
    bounds: { min: 0, max: 15 },
    unit: "%",
    benchmark:
      "<5% target for perishables. 8%+ indicates over-ordering or weak rotation.",
    sources: ["NRA Food Waste Report", "Specialty Coffee Retailer Survey 2024"],
  },
  {
    id: "drive_thru_ready",
    label: "Drive-Thru / Mobile-Order Ready",
    weight: 0.03,
    direction: "boolean",
    benchmark:
      "Drive-thru lifts ticket volume 30-50% in suburban markets. Mobile-order app integration is now table stakes.",
    sources: ["IBISWorld 2025 Coffee Retail Trends"],
  },
  {
    id: "review_sentiment",
    label: "Review Sentiment Score (Google reviews)",
    weight: 0.03,
    direction: "linear",
    optimal: { min: 4.4, max: 5.0 },
    bounds: { min: 3.0, max: 5.0 },
    unit: "stars",
    benchmark:
      "4.4+ stars correlates strongly with repeat customer base. Below 4.0 needs ops intervention.",
    sources: ["Google Places aggregate research", "SCA Customer Loyalty Study"],
  },
  {
    id: "seasonality_volatility",
    label: "Seasonality Volatility (peak/trough revenue ratio)",
    weight: 0.03,
    direction: "inverse",
    optimal: { min: 1.0, max: 1.4 },
    bounds: { min: 1.0, max: 3.0 },
    unit: "ratio",
    benchmark:
      "Year-round demand 1.0-1.4. Beach/college markets 2.0+ require cash buffer for slow months.",
    sources: ["NCA Seasonal Demand Study"],
  },
];

// Sanity check: vertical weights must sum to 0.55 (since horizontalWeight = 0.45)
const SUM = FACTORS.reduce((s, f) => s + f.weight, 0);
if (Math.abs(SUM - 0.55) > 0.001) {
  // Throw at module load — fail loud rather than ship a broken weighting
  throw new Error(
    `CoffeeBI factor weights sum to ${SUM.toFixed(3)}, expected 0.55. Fix factor weights in server/expert-packs/coffee.ts.`
  );
}

export const COFFEE_PACK: VerticalExpertPack = {
  vertical: "coffee",
  brandName: "CoffeeBI",
  tagline: "Formula King depth for specialty coffee retail.",
  packVersion: "1.0.0",
  horizontalWeight: 0.45,
  factors: FACTORS,
  painPoints: [
    "Prime cost creep (specialty bean prices up 40%+ since 2023)",
    "Labor shortage and rising minimum wages",
    "Chain competition (Starbucks, Dunkin) capping ticket size",
    "Energy cost spikes (refrigeration + espresso are big draws)",
    "Mobile-order infrastructure cost vs. customer expectation",
    "Equipment maintenance (espresso machines need quarterly service)",
    "Seasonality in non-urban markets",
    "Bean supply chain volatility (climate + tariffs)",
  ],
  headlineKpis: [
    "Prime Cost % (target <60%)",
    "Daily Transactions",
    "Avg Ticket $",
    "Peak Throughput",
  ],
  scoreFactor(factorId, value) {
    const f = FACTORS.find((x) => x.id === factorId);
    if (!f) return 50;
    if (value === null || value === undefined) return 50; // neutral when missing
    return scoreByDirection(f, value);
  },
};

/** Generic factor-scoring helper used by all packs. Exported for laundromat pack reuse. */
export function scoreByDirection(
  f: VerticalFactor,
  value: number | boolean
): number {
  if (f.direction === "boolean") {
    return value ? 100 : 40;
  }
  const v = typeof value === "boolean" ? (value ? 1 : 0) : value;
  const opt = f.optimal;
  const bnd = f.bounds;
  if (!opt || !bnd) return 50;

  if (f.direction === "linear") {
    if (v >= opt.max) return 100;
    if (v <= bnd.min) return 0;
    if (v >= opt.min) return 100;
    return Math.round(((v - bnd.min) / (opt.min - bnd.min)) * 100);
  }
  if (f.direction === "inverse") {
    if (v <= opt.min) return 100;
    if (v >= bnd.max) return 0;
    if (v <= opt.max) return 100;
    return Math.round(((bnd.max - v) / (bnd.max - opt.max)) * 100);
  }
  if (f.direction === "bell") {
    if (v >= opt.min && v <= opt.max) return 100;
    if (v < bnd.min || v > bnd.max) return 0;
    if (v < opt.min) {
      return Math.round(((v - bnd.min) / (opt.min - bnd.min)) * 100);
    }
    return Math.round(((bnd.max - v) / (bnd.max - opt.max)) * 100);
  }
  return 50;
}
