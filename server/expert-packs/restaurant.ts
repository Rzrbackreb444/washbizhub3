/**
 * RestaurantBI Expert Pack v1.0
 *
 * Layered on SiteScore's "restaurant" horizontal config. 12 factors spanning
 * full-service, casual, fast-casual, and QSR. Concept-aware where it matters
 * (avg check, labor %), but every threshold is sourced from real industry
 * data: NRA Restaurant Industry Operations Report 2025-2026, BLS Food Services
 * Wage Data, Toast 2025 Restaurant Trends, Restaurant365 Benchmark Reports.
 *
 * NOTE: A real implementation would split this into RESTAURANT_QSR_PACK,
 * RESTAURANT_FULL_SERVICE_PACK, etc. v1.0 takes the practical compromise of
 * one pack with concept-spanning ranges + clear benchmark notes per factor.
 */
import type { VerticalExpertPack, VerticalFactor } from "./types";
import { scoreByDirection } from "./coffee";

const FACTORS: VerticalFactor[] = [
  {
    id: "prime_cost_pct",
    label: "Prime Cost % (Food + Beverage + Labor / Sales)",
    weight: 0.08,
    direction: "inverse",
    optimal: { min: 50, max: 60 },
    bounds: { min: 40, max: 80 },
    unit: "%",
    benchmark:
      "QSR target 55-60%, casual/full-service 60-65%. Profitable operators stay under 65%. Above 68% = structural distress; auto red-flag.",
    sources: ["NRA Restaurant Industry Operations Report 2025", "Restaurant365 Benchmark 2025"],
  },
  {
    id: "labor_cost_pct",
    label: "Labor Cost % of Sales",
    weight: 0.07,
    direction: "inverse",
    optimal: { min: 25, max: 32 },
    bounds: { min: 18, max: 50 },
    unit: "%",
    benchmark:
      "QSR 25-32%, full-service 33-37% (median 36.5%). Profitable full-service operators ~34%. Above 40% in any concept is unsustainable.",
    sources: ["NRA Operations Report 2025", "BLS Food Services Wage Data 2025"],
  },
  {
    id: "food_beverage_cost_pct",
    label: "Food + Beverage Cost % of Sales",
    weight: 0.06,
    direction: "inverse",
    optimal: { min: 28, max: 32 },
    bounds: { min: 20, max: 45 },
    unit: "%",
    benchmark:
      "Target 28-32% (full-service avg ~32.4%). Above 36% signals menu pricing or vendor cost issue. Inflation has pushed 2026 medians up 200-300 bps.",
    sources: ["NRA 2025 Operations", "Toast 2025 Restaurant Trends"],
  },
  {
    id: "avg_check",
    label: "Average Check / Ticket",
    weight: 0.05,
    direction: "bell",
    optimal: { min: 12, max: 35 },
    bounds: { min: 5, max: 100 },
    unit: "$",
    benchmark:
      "Concept-specific: QSR $8-14, fast-casual $11-18, casual $18-35, fine dining $55+. Below concept floor = pricing power problem; above = mismatch with location demos.",
    sources: ["Toast Industry Data 2025", "Square Quarterly Restaurant Report 2025"],
  },
  {
    id: "table_turns_peak",
    label: "Table Turns at Peak Hour",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 1.8, max: 3.0 },
    bounds: { min: 0.5, max: 5.0 },
    unit: "turns/hr",
    benchmark:
      "Full-service peak target 1.8-2.5+. Casual 2.0-3.0. QSR effectively unlimited but speed-of-service driven. Below 1.5 = capacity untapped or service slow.",
    sources: ["NRA Operations Report 2025"],
  },
  {
    id: "sales_per_labor_hour",
    label: "Sales per Labor Hour",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 65, max: 90 },
    bounds: { min: 30, max: 200 },
    unit: "$/hr",
    benchmark:
      "Full-service healthy $65-90. Best-in-class $100+. Below $50 indicates overstaffing or low ticket. Casual concepts $55-75.",
    sources: ["Restaurant365 Benchmark 2025"],
  },
  {
    id: "waste_spoilage_pct",
    label: "Food Waste / Spoilage %",
    weight: 0.04,
    direction: "inverse",
    optimal: { min: 0, max: 4 },
    bounds: { min: 0, max: 15 },
    unit: "%",
    benchmark:
      "Target <5% of food cost. 8%+ indicates over-ordering, weak prep par-stocks, or rotation issues. ReFED industry baseline ~4-10%.",
    sources: ["NRA Food Waste Report 2024", "ReFED US Restaurant Waste Data"],
  },
  {
    id: "utilities_pct_revenue",
    label: "Utilities % of Revenue",
    weight: 0.04,
    direction: "inverse",
    optimal: { min: 4, max: 6 },
    bounds: { min: 2, max: 12 },
    unit: "%",
    benchmark:
      "Realistic 4-8% (kitchen + refrigeration heavy). Above 8% = equipment audit overdue (refrigeration, exhaust, hot-side energy).",
    sources: ["EIA Commercial Energy Survey 2024", "NRA Operations Report"],
  },
  {
    id: "occupancy_cost_pct",
    label: "Occupancy Cost % of Sales (Rent + CAM + Tax)",
    weight: 0.03,
    direction: "inverse",
    optimal: { min: 6, max: 8 },
    bounds: { min: 3, max: 18 },
    unit: "%",
    benchmark:
      "Full-service target <8%. Urban 8-12% acceptable. Above 12% squeezes margin; above 15% generally fatal.",
    sources: ["JLL Restaurant Real Estate Survey 2025", "NRA"],
  },
  {
    id: "review_sentiment",
    label: "Review Sentiment Score (Google + Yelp)",
    weight: 0.03,
    direction: "linear",
    optimal: { min: 4.3, max: 5.0 },
    bounds: { min: 3.0, max: 5.0 },
    unit: "stars",
    benchmark:
      "4.3+ stars correlates with repeat visits and positive operating leverage. Below 4.0 = ops intervention needed (cleanliness, speed, food quality).",
    sources: ["Bloom Intelligence Restaurant Review Study 2024", "Womply Local Business Data"],
  },
  {
    id: "delivery_takeout_ready",
    label: "Delivery + Takeout Infrastructure",
    weight: 0.03,
    direction: "boolean",
    benchmark:
      "Off-premise is 30-40%+ of casual sales post-pandemic. Integrated POS (DoorDash/UberEats/own app) + dedicated pickup zone = table stakes.",
    sources: ["Toast Off-Premise Report 2025", "NRA Off-Premise Survey 2024"],
  },
  {
    id: "equipment_modernization",
    label: "Kitchen Equipment Condition (0-10)",
    weight: 0.03,
    direction: "linear",
    optimal: { min: 7, max: 10 },
    bounds: { min: 0, max: 10 },
    unit: "score",
    benchmark:
      "Modern energy-efficient line, refrigeration <8 yrs, ventilation up to code = 8-10. Aged equipment drives both utility cost AND ticket-time variance.",
    sources: ["EnergyStar Restaurant Equipment Data", "NRA Operations Report"],
  },
];

const SUM = FACTORS.reduce((s, f) => s + f.weight, 0);
if (Math.abs(SUM - 0.55) > 0.001) {
  throw new Error(
    `Restaurant pack factor weights sum to ${SUM.toFixed(3)}, expected 0.55. Fix server/expert-packs/restaurant.ts.`
  );
}

export const RESTAURANT_PACK: VerticalExpertPack = {
  vertical: "restaurant",
  brandName: "RestaurantBI",
  tagline: "Operator-grade scoring for full-service, casual, fast-casual, and QSR.",
  packVersion: "1.0.0",
  horizontalWeight: 0.45,
  factors: FACTORS,
  painPoints: [
    "Prime cost creep (food inflation + wage pressure compounded)",
    "Labor shortage — 73% annual turnover (NRA 2025)",
    "Off-premise mix shift — 30-40% of sales now delivery/takeout",
    "Third-party delivery fees (15-30% of order) crushing margin",
    "Lease cost vs sales potential (post-pandemic urban repricing)",
    "Energy + refrigeration cost spikes",
    "Concept fatigue + Yelp/Google sentiment volatility",
    "Tech-stack fragmentation (POS, KDS, online, loyalty, inventory)",
  ],
  headlineKpis: [
    "Prime Cost % (target <65%)",
    "Labor Cost %",
    "Avg Check $",
    "Table Turns / Throughput",
  ],
  scoreFactor(factorId, value) {
    const f = FACTORS.find((x) => x.id === factorId);
    if (!f) return 50;
    if (value === null || value === undefined) return 50;
    return scoreByDirection(f, value);
  },
};
