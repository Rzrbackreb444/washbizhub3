/**
 * AutoRepairBI Expert Pack v1.0 — General Mechanical
 *
 * Scope: independent and small-chain general automotive repair, mechanical,
 * tire, quick-lube. NOT collision/body — that lives in body_shop.ts (very
 * different sales motion, DRP relationships, paint capex).
 *
 * Layered on SiteScore's "auto_repair" horizontal config. 12 factors based on
 * Mitchell 1 Repair Industry Insights, Cox Automotive Service Industry Update,
 * ASE Certification Data, RepairPal/Demandforce shop benchmarks, NACE.
 */
import type { VerticalExpertPack, VerticalFactor } from "./types";
import { scoreByDirection } from "./coffee";

const FACTORS: VerticalFactor[] = [
  {
    id: "labor_gross_profit_pct",
    label: "Labor Gross Profit %",
    weight: 0.08,
    direction: "linear",
    optimal: { min: 65, max: 75 },
    bounds: { min: 30, max: 85 },
    unit: "%",
    benchmark:
      "Target 65-75% (industry best 70%+). Below 60% indicates effective labor rate too low or wage cost too high. Below 50% = structural problem.",
    sources: ["Mitchell 1 Industry Insights 2025", "Cox Automotive Service Update 2025"],
  },
  {
    id: "parts_gross_profit_pct",
    label: "Parts Gross Profit %",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 45, max: 58 },
    bounds: { min: 25, max: 70 },
    unit: "%",
    benchmark:
      "Target 45-58% (matrix pricing healthy operators 50%+). Below 40% = leaving margin on table, often due to flat-rate retail pricing.",
    sources: ["Mitchell 1 2025", "RepairPal Shop Benchmarks"],
  },
  {
    id: "technician_productivity_pct",
    label: "Technician Productivity %",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 80, max: 95 },
    bounds: { min: 40, max: 110 },
    unit: "%",
    benchmark:
      "Billed hours / available hours. Target 80-95%; best-in-class 100%+. Below 70% = scheduling, comeback rate, or tech skill problem.",
    sources: ["Mitchell 1 Productivity Standards", "RepairPal Industry Data"],
  },
  {
    id: "avg_repair_order",
    label: "Average Repair Order (ARO) Value",
    weight: 0.05,
    direction: "bell",
    optimal: { min: 300, max: 650 },
    bounds: { min: 80, max: 2000 },
    unit: "$",
    benchmark:
      "General mechanical $300-650 healthy. Above $700 may indicate over-scoping or maintenance focus. Quick-lube and tire-only run lower ($60-180).",
    sources: ["Cox Automotive 2025", "Mitchell 1 ARO Benchmarks"],
  },
  {
    id: "daily_repair_orders",
    label: "Daily Repair Orders Completed",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 8, max: 15 },
    bounds: { min: 2, max: 80 },
    unit: "ROs/day",
    benchmark:
      "General mechanical 8-15/day per shop is healthy. Quick-lube concepts 40-80/day. Below 5 in mechanical = marketing or capacity problem.",
    sources: ["Cox Automotive Service Update 2025"],
  },
  {
    id: "effective_labor_rate",
    label: "Effective Labor Rate ($/hr billed)",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 115, max: 160 },
    bounds: { min: 60, max: 250 },
    unit: "$/hr",
    benchmark:
      "Independent shops $115-160/hr healthy in 2025. Below $100/hr = leaving money on table; door rate often higher than effective rate due to discounts.",
    sources: ["Mitchell 1 Industry Insights 2025", "ATD Shop Operations Survey"],
  },
  {
    id: "customer_pay_pct",
    label: "Customer-Pay % of Revenue",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 70, max: 95 },
    bounds: { min: 30, max: 100 },
    unit: "%",
    benchmark:
      "Target 70%+ customer-pay (vs warranty / fleet). High warranty mix indicates dealer-heavy work; high fleet = thin margin per RO.",
    sources: ["Mitchell 1 2025", "AutoLeap Shop Profile Data"],
  },
  {
    id: "parts_inventory_turns",
    label: "Parts Inventory Turns / Year",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 4, max: 8 },
    bounds: { min: 1, max: 14 },
    unit: "turns/yr",
    benchmark:
      "4-8 turns/year ideal. Below 3 = obsolescence risk + tied-up cash. Above 10 = potential stockouts and lost ROs.",
    sources: ["NAPA TRACS Operator Data", "Mitchell 1"],
  },
  {
    id: "customer_retention_pct",
    label: "Customer Retention % (12-mo)",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 70, max: 95 },
    bounds: { min: 30, max: 100 },
    unit: "%",
    benchmark:
      "70%+ healthy; 80%+ best-in-class (returning within 12 mo). Below 50% indicates trust, communication, or pricing transparency problem.",
    sources: ["Demandforce Customer Retention Data", "Mitchell 1 CRM Benchmarks"],
  },
  {
    id: "ase_certified_techs_pct",
    label: "ASE-Certified Technician %",
    weight: 0.03,
    direction: "linear",
    optimal: { min: 75, max: 100 },
    bounds: { min: 0, max: 100 },
    unit: "%",
    benchmark:
      "75%+ ASE-certified is signal of quality + insurance leverage. Master Technicians lift effective labor rate.",
    sources: ["ASE Certification Statistics 2025"],
  },
  {
    id: "review_sentiment",
    label: "Review Sentiment (Google)",
    weight: 0.03,
    direction: "linear",
    optimal: { min: 4.5, max: 5.0 },
    bounds: { min: 3.0, max: 5.0 },
    unit: "stars",
    benchmark:
      "Auto repair customers are skeptical — 4.5+ stars is the trust threshold. Below 4.2 = serious lead-conversion drag.",
    sources: ["Google Places industry research", "Demandforce Review Data"],
  },
  {
    id: "diagnostic_equipment_modernization",
    label: "Diagnostic Equipment Modernization (0-10)",
    weight: 0.02,
    direction: "linear",
    optimal: { min: 7, max: 10 },
    bounds: { min: 0, max: 10 },
    unit: "score",
    benchmark:
      "Modern OEM-level scan tools (Snap-on Zeus, Autel Ultra, Launch X-431), TPMS, ADAS calibration capability = 8-10. Critical post-2020 vehicles. Below 5 caps achievable RO mix.",
    sources: ["Snap-on Diagnostics Industry Data", "I-CAR Shop Equipment Standards"],
  },
];

const SUM = FACTORS.reduce((s, f) => s + f.weight, 0);
if (Math.abs(SUM - 0.55) > 0.001) {
  throw new Error(
    `AutoRepair pack factor weights sum to ${SUM.toFixed(3)}, expected 0.55. Fix server/expert-packs/auto_repair.ts.`
  );
}

export const AUTO_REPAIR_PACK: VerticalExpertPack = {
  vertical: "auto_repair",
  brandName: "AutoRepairBI",
  tagline: "Bay-level scoring for independent and small-chain general repair shops.",
  packVersion: "1.0.0",
  horizontalWeight: 0.45,
  factors: FACTORS,
  painPoints: [
    "Tech shortage — average tech age 39+, 76K-tech gap projected by 2027",
    "Effective labor rate stuck below door rate (discount creep)",
    "OEM tooling cost for late-model vehicles ($30K-$100K to stay current)",
    "ADAS calibration becoming required on most repairs",
    "EV mix forcing $50K-$200K capex for high-voltage capability",
    "Comeback rate destroying productivity",
    "Customer trust deficit — review-driven discovery",
    "Parts margin compression from online competition",
  ],
  headlineKpis: [
    "Labor GP % (target 65-75%)",
    "Avg Repair Order $",
    "Effective Labor Rate $/hr",
    "Customer Retention %",
  ],
  scoreFactor(factorId, value) {
    const f = FACTORS.find((x) => x.id === factorId);
    if (!f) return 50;
    if (value === null || value === undefined) return 50;
    return scoreByDirection(f, value);
  },
};
