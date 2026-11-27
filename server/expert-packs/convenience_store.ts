/**
 * ConvenienceStoreBI Expert Pack v1.0 — C-Store + Fuel
 *
 * Layered on SiteScore "convenience_store" horizontal config. 12 factors
 * covering single-store independents, small chains, and fuel-and-foodservice
 * concepts. Sourced from NACS (National Association of Convenience Stores)
 * State of the Industry Report 2025, NACS Magazine, CSP Top 202, Convenience
 * Store News data.
 */
import type { VerticalExpertPack, VerticalFactor } from "./types";
import { scoreByDirection } from "./coffee";

const FACTORS: VerticalFactor[] = [
  {
    id: "inside_gross_margin_pct",
    label: "Inside Gross Margin % (Non-Fuel)",
    weight: 0.08,
    direction: "linear",
    optimal: { min: 30, max: 37 },
    bounds: { min: 18, max: 50 },
    unit: "%",
    benchmark:
      "NACS 2024 industry avg ~32.5% inside margin. Best-in-class 35-40%. Below 28% = category mix problem (cigarettes/lottery dragging margin) or pricing weakness.",
    sources: ["NACS State of the Industry 2025", "CSP Top 202 Operator Data"],
  },
  {
    id: "monthly_inside_sales",
    label: "Monthly Inside Sales",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 100000, max: 250000 },
    bounds: { min: 25000, max: 800000 },
    unit: "$",
    benchmark:
      "NACS 2024 avg ~$140K/mo per store. Top-quartile $200K+. Below $80K = trade-area or merchandising issue. Major-chain stores often $250K-$400K+.",
    sources: ["NACS State of the Industry 2025"],
  },
  {
    id: "fuel_gallons_monthly",
    label: "Monthly Fuel Gallons Sold",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 100000, max: 220000 },
    bounds: { min: 20000, max: 600000 },
    unit: "gal",
    benchmark:
      "NACS avg ~110K gal/mo per fueling site. Above 200K = high-volume location. Below 60K = traffic or pricing competitiveness issue.",
    sources: ["NACS Fuel Volume Survey 2025", "OPIS Industry Data"],
  },
  {
    id: "inventory_turns_per_year",
    label: "Inventory Turns per Year (Inside)",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 18, max: 28 },
    bounds: { min: 6, max: 60 },
    unit: "turns/yr",
    benchmark:
      "NACS healthy 18-28 turns/yr. Below 12 = obsolescence + tied-up cash. Foodservice-heavy stores skew higher (40+ on perishables).",
    sources: ["NACS Inventory Benchmark 2025", "Convenience Store News Operations"],
  },
  {
    id: "labor_cost_pct",
    label: "Labor Cost % of Total Sales",
    weight: 0.05,
    direction: "inverse",
    optimal: { min: 7, max: 12 },
    bounds: { min: 4, max: 25 },
    unit: "%",
    benchmark:
      "NACS healthy 7-12% (lean by retail standards). Foodservice-heavy stores 12-18%. Above 14% in non-foodservice = staffing or shrink-related labor issue.",
    sources: ["NACS Cost Survey 2025", "BLS Convenience Store Wage Data"],
  },
  {
    id: "shrinkage_pct",
    label: "Shrinkage % of Sales",
    weight: 0.05,
    direction: "inverse",
    optimal: { min: 0, max: 1.5 },
    bounds: { min: 0, max: 8 },
    unit: "%",
    benchmark:
      "NACS healthy <2%. Above 3% = theft (employee or external), receiving, or POS process issue. Single biggest hidden margin lever in c-store.",
    sources: ["NACS Loss Prevention Report 2024", "NRF Retail Theft Survey"],
  },
  {
    id: "foodservice_revenue_pct",
    label: "Foodservice Revenue % of Inside Sales",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 22, max: 40 },
    bounds: { min: 0, max: 70 },
    unit: "%",
    benchmark:
      "NACS direction: foodservice is the growth + margin engine (45-55% gross margin vs 25% packaged). 22-40% mix = healthy. Best-in-class (Wawa, Sheetz) 50%+. Below 10% = unmonetized opportunity.",
    sources: ["NACS Foodservice Quarterly 2025", "Technomic C-Store Foodservice Reports"],
  },
  {
    id: "cigarette_lottery_pct",
    label: "Cigarette + Lottery % of Inside Sales",
    weight: 0.04,
    direction: "inverse",
    optimal: { min: 15, max: 35 },
    bounds: { min: 0, max: 75 },
    unit: "%",
    benchmark:
      "Lower is better — cigarettes ~16% margin, lottery ~5%. Above 45% = margin-mix problem; over-reliance on declining + low-margin categories.",
    sources: ["NACS Category Mix Reports 2025", "Altria Industry Volume Data"],
  },
  {
    id: "avg_basket_size",
    label: "Average Basket / Transaction $",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 6, max: 12 },
    bounds: { min: 2, max: 30 },
    unit: "$",
    benchmark:
      "NACS healthy $6-12 inside basket. Foodservice-driven stores $10-15. Below $5 = single-item / impulse-only behavior; below check threshold for credit-card profitability.",
    sources: ["NACS Transaction Data 2025"],
  },
  {
    id: "age_of_equipment_yrs",
    label: "Avg Age of Refrigeration / Foodservice Equipment (yrs)",
    weight: 0.04,
    direction: "inverse",
    optimal: { min: 0, max: 7 },
    bounds: { min: 0, max: 25 },
    unit: "yrs",
    benchmark:
      "Cold-vault and foodservice equipment <7 yrs healthy. Above 12 = energy + reliability issues. Major refresh capex window every 8-10 yrs.",
    sources: ["NACS Equipment Lifecycle Survey", "EnergyStar C-Store Equipment"],
  },
  {
    id: "ada_age_id_compliant",
    label: "ADA + Age-Verification Compliance",
    weight: 0.02,
    direction: "boolean",
    benchmark:
      "ADA-compliant access + electronic age-verification (FDA / state liquor authority). Non-compliance = lawsuit + license risk. Hard requirement.",
    sources: ["ADA Standards for Accessible Design", "FDA Age Verification Compliance Guidance"],
  },
  {
    id: "fuel_brand_franchise",
    label: "Major Fuel Brand Affiliation",
    weight: 0.02,
    direction: "boolean",
    benchmark:
      "Branded fuel (Shell, BP, Exxon, Chevron, Marathon) typically lifts gallons 8-15% via loyalty + GDS. Independent / unbranded sites compete on price only.",
    sources: ["NACS Fuel Brand Performance 2025", "OPIS Branded vs Unbranded Studies"],
  },
];

const SUM = FACTORS.reduce((s, f) => s + f.weight, 0);
if (Math.abs(SUM - 0.55) > 0.001) {
  throw new Error(
    `ConvenienceStore pack factor weights sum to ${SUM.toFixed(3)}, expected 0.55. Fix server/expert-packs/convenience_store.ts.`
  );
}

export const CONVENIENCE_STORE_PACK: VerticalExpertPack = {
  vertical: "convenience_store",
  brandName: "CStoreBI",
  tagline: "Inside-margin scoring for convenience stores and fuel sites.",
  packVersion: "1.0.0",
  horizontalWeight: 0.45,
  factors: FACTORS,
  painPoints: [
    "Cigarette volume decline 6-8%/year — category margin pressure",
    "Foodservice differentiation gap vs Wawa/Sheetz/QuikTrip caliber",
    "Shrinkage from organized retail crime + employee theft",
    "EV adoption eroding fuel volume in 5-15 yr horizon",
    "Lottery margin compression",
    "Labor shortage forcing $14-18/hr starting wage",
    "Equipment refresh capex (cold vault + dispenser EMV)",
    "Tobacco regulation + age verification compliance burden",
  ],
  headlineKpis: [
    "Inside Gross Margin % (target 30-37%)",
    "Monthly Inside Sales $",
    "Foodservice Revenue %",
    "Shrinkage % (target <2%)",
  ],
  scoreFactor(factorId, value) {
    const f = FACTORS.find((x) => x.id === factorId);
    if (!f) return 50;
    if (value === null || value === undefined) return 50;
    return scoreByDirection(f, value);
  },
};
