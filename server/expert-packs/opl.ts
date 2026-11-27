/**
 * OPL Expert Pack v1.0 — On-Premise / Industrial / Healthcare Laundry
 *
 * Layered on SiteScore's "opl" horizontal config. Adds 12 OPL-specific
 * operational + financial + compliance factors. Built to CLEANBI quality bar:
 * every threshold is sourced from a real industry body — TRSA (Textile Rental
 * Services Association), HLAC (Healthcare Laundry Accreditation Council),
 * ARTA (American Reusable Textile Association), CDC Healthcare Laundry
 * Guidelines, ASHE PD-7, AHE, EnergyStar Commercial Laundry Benchmarks.
 *
 * Differs from CLEANBI (retail laundromat) in three big ways:
 *   - Plant economics (lbs/operator-hour, $/lb), not store economics (TPD, vend)
 *   - B2B contract risk (customer concentration is a valuation killer)
 *   - Healthcare compliance is a pass/fail credentialing question (HLAC/TRSA HC)
 *
 * Phase-1 scope: scoring + grade + benchmarks only. Equipment Vault tunnel-washer
 * catalog, Monte Carlo, PDF generator, and standalone calculators are Phase 2+.
 */
import type { VerticalExpertPack, VerticalFactor } from "./types";
import { scoreByDirection } from "./coffee";

const FACTORS: VerticalFactor[] = [
  {
    id: "labor_cost_per_lb",
    label: "Labor Cost per Pound Processed",
    weight: 0.07,
    direction: "inverse",
    optimal: { min: 0.19, max: 0.28 },
    bounds: { min: 0.15, max: 0.45 },
    unit: "$/lb",
    benchmark:
      "Best-in-class $0.19-0.22/lb. Healthy through $0.28. Above $0.35/lb = structural staffing or productivity problem; auto red-flag caps grade.",
    sources: [
      "TRSA Industry Productivity Report 2025",
      "ARTA Operator Cost Benchmarks",
      "BLS Laundry & Dry-Cleaning Wage Data 2025",
    ],
  },
  {
    id: "ppoh_pounds_per_op_hour",
    label: "Pounds Per Operator Hour (PPOH)",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 115, max: 160 },
    bounds: { min: 60, max: 220 },
    unit: "lbs/op-hr",
    benchmark:
      "TRSA target 115-160+ PPOH. Tunnel-washer plants reach 180-220. Below 90 PPOH = layout, equipment, or training problem.",
    sources: ["TRSA Productivity Standards 2025", "Pellerin Milnor Plant Engineering Data"],
  },
  {
    id: "daily_throughput_lbs_per_unit",
    label: "Daily Throughput (lbs per room or per bed)",
    weight: 0.06,
    direction: "bell",
    optimal: { min: 8, max: 25 },
    bounds: { min: 3, max: 40 },
    unit: "lbs/unit/day",
    benchmark:
      "Hotels: 8-15 lbs/room/day (full-service higher). Hospitals: 12-25 lbs/bed/day. Below 6 = idle capacity; above 30 = capacity strain or undercounted units.",
    sources: ["AHLA Hotel Operating Statistics 2025", "ASHE PD-7 Healthcare Laundry Design"],
  },
  {
    id: "water_gal_per_lb",
    label: "Water Usage (gallons per pound)",
    weight: 0.05,
    direction: "inverse",
    optimal: { min: 1.3, max: 2.0 },
    bounds: { min: 0.8, max: 4.5 },
    unit: "gal/lb",
    benchmark:
      "With reclaim 1.3-2.0 gal/lb is best practice (EnergyStar). Without reclaim 2.5-3.5 typical. Above 3.5 gal/lb without reclaim auto red-flags grade at C.",
    sources: ["EnergyStar Commercial Laundry Benchmarks", "TRSA Water Conservation Report 2024"],
  },
  {
    id: "water_reclaim_pct",
    label: "Water Reclaim / Reuse %",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 60, max: 85 },
    bounds: { min: 0, max: 95 },
    unit: "%",
    benchmark:
      "Reclaim systems hit 60-85% reuse. Above 80% is best-in-class and typically pays back in 2-4 yrs at current water rates.",
    sources: ["EnergyStar 2024", "TRSA Sustainability Report 2025"],
  },
  {
    id: "chemical_cost_per_lb",
    label: "Chemical Cost per Pound",
    weight: 0.05,
    direction: "inverse",
    optimal: { min: 0.04, max: 0.08 },
    bounds: { min: 0.02, max: 0.20 },
    unit: "$/lb",
    benchmark:
      "Industry standard $0.04-0.08/lb. Above $0.10/lb signals chem-program audit overdue (rebates, dosing, soil-sort). Often biggest hidden margin lever.",
    sources: ["TRSA Operator Survey", "Ecolab / Diversey Industry Data 2025"],
  },
  {
    id: "customer_concentration_pct",
    label: "Top Customer % of Revenue",
    weight: 0.05,
    direction: "inverse",
    optimal: { min: 0, max: 25 },
    bounds: { min: 0, max: 90 },
    unit: "%",
    benchmark:
      "Top customer should be <25-30% of revenue. Above 50% is a valuation killer — buyers and lenders will heavily discount or walk. The single biggest exit-multiple drag in OPL.",
    sources: ["BizBuySell OPL/Linen Service Multiples", "TRSA M&A Advisor Reports"],
  },
  {
    id: "hlac_or_trsa_hc_accredited",
    label: "HLAC or TRSA Hygienically Clean Healthcare Accredited",
    weight: 0.05,
    direction: "boolean",
    benchmark:
      "For any plant serving healthcare: HLAC accreditation OR TRSA Hygienically Clean Healthcare is the credential hospitals require for new RFPs. Not optional — gates contract eligibility.",
    sources: [
      "HLAC Accreditation Standards 2025",
      "TRSA Hygienically Clean Healthcare Program",
      "CDC Guidelines for Laundry in Healthcare Facilities",
    ],
  },
  {
    id: "reject_rewash_rate_pct",
    label: "Reject / Rewash Rate %",
    weight: 0.04,
    direction: "inverse",
    optimal: { min: 0, max: 2 },
    bounds: { min: 0, max: 12 },
    unit: "%",
    benchmark:
      "Industry target <2% reject/rewash. Above 4-5% silently destroys margin (double labor + chemicals + utility). Often the cleanest single KPI to fix.",
    sources: ["TRSA Quality Operations Standard", "ARTA Operator Benchmarks"],
  },
  {
    id: "energy_pct_revenue",
    label: "Energy + Utilities % of Revenue",
    weight: 0.03,
    direction: "inverse",
    optimal: { min: 8, max: 15 },
    bounds: { min: 5, max: 30 },
    unit: "%",
    benchmark:
      "OPL plants 8-15% utilities/revenue is healthy. Above 18% indicates boiler efficiency, steam-trap, or heat-recovery audit overdue.",
    sources: ["EIA Commercial Energy Survey", "TRSA Energy Benchmarks 2025"],
  },
  {
    id: "equipment_modernization_score",
    label: "Equipment Modernization (0-10)",
    weight: 0.02,
    direction: "linear",
    optimal: { min: 7, max: 10 },
    bounds: { min: 0, max: 10 },
    unit: "score",
    benchmark:
      "Tunnel washers + auto-feeds + ironer automation = 8-10. Pure batch washer-extractor + manual = 3-5. Modernization drives PPOH and margin.",
    sources: ["Pellerin Milnor / Kannegiesser / JENSEN Plant Engineering Data"],
  },
  {
    id: "steam_capacity_adequate",
    label: "Steam Capacity Adequate for Peak Load",
    weight: 0.02,
    direction: "boolean",
    benchmark:
      "Boiler capacity should cover peak demand + 15% buffer (peak = max daily lbs × soil factor / op hours). Inadequate steam caps grade at C and forces overtime / rework.",
    sources: ["ASHE PD-7 Healthcare Laundry Design", "Cleaver-Brooks Boiler Sizing Guide"],
  },
];

const SUM = FACTORS.reduce((s, f) => s + f.weight, 0);
if (Math.abs(SUM - 0.55) > 0.001) {
  throw new Error(
    `OPL pack factor weights sum to ${SUM.toFixed(3)}, expected 0.55. Fix server/expert-packs/opl.ts.`
  );
}

export const OPL_PACK: VerticalExpertPack = {
  vertical: "opl",
  brandName: "OPL BI",
  tagline: "Plant-grade scoring for hospitality, healthcare, and industrial laundry.",
  packVersion: "1.0.0",
  horizontalWeight: 0.45,
  factors: FACTORS,
  painPoints: [
    "Severe labor shortage and 70%+ turnover at plant-floor level",
    "Rising water + gas rates eating margin (utilities now 12-18% of revenue in many markets)",
    "Healthcare contract requirements (HLAC / TRSA HC) — costly to attain, gating to win",
    "Customer concentration risk (one hospital can be 60%+ of revenue)",
    "Linen lifespan / replacement cost as cotton + microfiber prices rise",
    "Peak-load steam capacity for occupancy spikes",
    "Route efficiency for commercial linen service",
    "Aging equipment — tunnel washer rebuilds run $250K-$1M",
  ],
  headlineKpis: [
    "Labor $/lb (target $0.19-0.28)",
    "PPOH (target 115-160+)",
    "Water gal/lb (target 1.3-2.0 with reclaim)",
    "Customer Concentration (target <25%)",
  ],
  scoreFactor(factorId, value) {
    const f = FACTORS.find((x) => x.id === factorId);
    if (!f) return 50;
    if (value === null || value === undefined) return 50;
    return scoreByDirection(f, value);
  },
};
