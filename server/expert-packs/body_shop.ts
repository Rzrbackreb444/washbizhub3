/**
 * BodyShopBI Expert Pack v1.0 — Auto Body / Collision Repair
 *
 * Distinct from auto_repair.ts: collision is a referral-driven, insurance-
 * adjudicated business with totally different economics (DRP relationships,
 * paint booth throughput, cycle time, supplement rate). 12 factors sourced
 * from CCC Crash Course Report 2025, SCRS Industry Data, I-CAR, NABC, Mitchell
 * International Industry Trends.
 */
import type { VerticalExpertPack, VerticalFactor } from "./types";
import { scoreByDirection } from "./coffee";

const FACTORS: VerticalFactor[] = [
  {
    id: "cycle_time_days",
    label: "Cycle Time (keys-to-keys, days)",
    weight: 0.08,
    direction: "inverse",
    optimal: { min: 5, max: 10 },
    bounds: { min: 2, max: 30 },
    unit: "days",
    benchmark:
      "CCC industry median ~12 days. Top quartile <10, best-in-class 5-7. Above 14 = DRP scorecard penalty + customer rentals burning insurer goodwill.",
    sources: ["CCC Crash Course Report 2025", "Mitchell International Industry Trends 2025"],
  },
  {
    id: "labor_gross_profit_pct",
    label: "Labor Gross Profit % (Body)",
    weight: 0.07,
    direction: "linear",
    optimal: { min: 50, max: 65 },
    bounds: { min: 25, max: 80 },
    unit: "%",
    benchmark:
      "Body labor GP target 50-65% (paint labor higher, frame lower). Below 45% = wage cost or labor rate problem with insurers.",
    sources: ["CCC 2025", "SCRS Industry Benchmark Survey"],
  },
  {
    id: "paint_materials_pct",
    label: "Paint Materials % of Paint Labor",
    weight: 0.06,
    direction: "inverse",
    optimal: { min: 28, max: 38 },
    bounds: { min: 18, max: 60 },
    unit: "%",
    benchmark:
      "Industry standard 28-38% of paint labor revenue. Above 42% indicates over-mix waste, color match issues, or supplier pricing audit overdue.",
    sources: ["SCRS Paint Materials Study 2024", "PPG/Sherwin-Williams Industry Reports"],
  },
  {
    id: "drp_relationships_count",
    label: "Active DRP (Direct Repair Program) Relationships",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 3, max: 8 },
    bounds: { min: 0, max: 15 },
    unit: "count",
    benchmark:
      "3-8 DRPs is the sweet spot — enough volume insulation, not over-dependent on any single insurer. 0-1 DRPs = referral cliff risk. 10+ may indicate margin compression.",
    sources: ["CCC DRP Industry Report 2025", "SCRS Insurer Relationship Survey"],
  },
  {
    id: "csi_score",
    label: "Customer Satisfaction Index (CSI / Reviews)",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 92, max: 100 },
    bounds: { min: 60, max: 100 },
    unit: "score",
    benchmark:
      "DRP scorecards weight CSI heavily. 92+ keeps you on insurer panels. Below 88 risks DRP removal. Equivalent to 4.5+ Google stars.",
    sources: ["CCC CSI Industry Data 2025", "Mitchell International Survey 2025"],
  },
  {
    id: "severity_avg",
    label: "Average Severity (Repair Cost)",
    weight: 0.04,
    direction: "bell",
    optimal: { min: 4500, max: 6500 },
    bounds: { min: 1500, max: 15000 },
    unit: "$",
    benchmark:
      "CCC 2025 industry avg severity ~$5,400. Above $7,500 may indicate over-scoping or salvage threshold drift. Below $3,500 = light-hits-only mix (low margin).",
    sources: ["CCC Crash Course 2025", "Mitchell International Severity Reports"],
  },
  {
    id: "supplement_rate_pct",
    label: "Supplement Rate (% of ROs needing supplements)",
    weight: 0.04,
    direction: "inverse",
    optimal: { min: 0, max: 30 },
    bounds: { min: 0, max: 90 },
    unit: "%",
    benchmark:
      "Industry avg ~40-50% of estimates require supplements. Top operators <30%. High supplement rate = blueprinting / disassembly process gap, drives cycle time.",
    sources: ["CCC Supplement Industry Report 2024", "SCRS Process Standards"],
  },
  {
    id: "paint_booth_throughput",
    label: "Paint Booth Throughput (cars/day per booth)",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 3, max: 5 },
    bounds: { min: 0.5, max: 10 },
    unit: "cars/day",
    benchmark:
      "Healthy 3-5 cars/day per booth. Below 2 = scheduling or prep bottleneck. Best operators with accelerated cure equipment hit 6-8.",
    sources: ["I-CAR Production Standards", "USI Italia / Global Finishing Industry Data"],
  },
  {
    id: "icar_gold_class",
    label: "I-CAR Gold Class Certified",
    weight: 0.04,
    direction: "boolean",
    benchmark:
      "I-CAR Gold Class is the industry training-credential gold standard. Required by most DRPs for OEM-certified work. Not optional for premium-vehicle programs (Tesla, BMW, Mercedes).",
    sources: ["I-CAR Industry Training Standards 2025", "OEM Certification Requirements (Tesla, BMW, Toyota)"],
  },
  {
    id: "parts_recycled_pct",
    label: "Recycled / Aftermarket Parts %",
    weight: 0.03,
    direction: "linear",
    optimal: { min: 12, max: 22 },
    bounds: { min: 0, max: 50 },
    unit: "%",
    benchmark:
      "Insurer-mandated mix 12-22% non-OEM. Drives margin via parts profit. Below 8% = leaving margin on table; above 30% may hurt CSI.",
    sources: ["CCC Parts Industry Report 2025", "ARA Recycled Parts Data"],
  },
  {
    id: "weekly_workload_pct",
    label: "Weekly Bay Utilization %",
    weight: 0.03,
    direction: "linear",
    optimal: { min: 75, max: 92 },
    bounds: { min: 30, max: 110 },
    unit: "%",
    benchmark:
      "75-92% utilization is healthy. Above 95% = cycle time will spiral; below 60% = marketing or DRP underperformance.",
    sources: ["SCRS Operations Benchmark 2025"],
  },
  {
    id: "equipment_aluminum_capable",
    label: "Aluminum / EV Repair Capable",
    weight: 0.02,
    direction: "boolean",
    benchmark:
      "F-150, Tesla, BMW i-series, Rivian require aluminum-segregated bay + welder + ADAS calibration. Without this you're locked out of 25%+ of new repairs by 2027.",
    sources: ["I-CAR EV/Aluminum Standards 2025", "OEM Certification Requirements"],
  },
];

const SUM = FACTORS.reduce((s, f) => s + f.weight, 0);
if (Math.abs(SUM - 0.55) > 0.001) {
  throw new Error(
    `BodyShop pack factor weights sum to ${SUM.toFixed(3)}, expected 0.55. Fix server/expert-packs/body_shop.ts.`
  );
}

export const BODY_SHOP_PACK: VerticalExpertPack = {
  vertical: "body_shop",
  brandName: "BodyShopBI",
  tagline: "DRP-grade scoring for collision repair operators.",
  packVersion: "1.0.0",
  horizontalWeight: 0.45,
  factors: FACTORS,
  painPoints: [
    "Consolidator pressure — Caliber, Gerber, Service King, Crash Champions buying every market",
    "Aluminum + EV capex requirement to stay in OEM-certified work",
    "ADAS calibration adding $400-1,200 per RO (and ~30 mins added cycle time)",
    "Insurer rate suppression — labor rates lagging inflation",
    "Tech shortage worse than mechanical — collision techs require 5+ yrs training",
    "Cycle time pressure from DRP scorecards",
    "Parts ordering accuracy + supplement rate visibility",
    "Customer rental days driving insurer relationship erosion",
  ],
  headlineKpis: [
    "Cycle Time (target <10 days)",
    "DRP Count (target 3-8)",
    "CSI Score (target 92+)",
    "Supplement Rate (target <30%)",
  ],
  scoreFactor(factorId, value) {
    const f = FACTORS.find((x) => x.id === factorId);
    if (!f) return 50;
    if (value === null || value === undefined) return 50;
    return scoreByDirection(f, value);
  },
};
