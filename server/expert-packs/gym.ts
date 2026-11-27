/**
 * GymBI Expert Pack v1.0 — Health Clubs, Boutique Fitness, Studios
 *
 * Layered on SiteScore "gym" horizontal config. 12 factors spanning traditional
 * gym, boutique studios (Orangetheory, F45, SoulCycle), and 24-hr value
 * concepts (Planet Fitness). Sourced from HFA (Health & Fitness Association,
 * formerly IHRSA) Global Report 2025, ClubIntel Member Insights, MXM Fitness
 * Insights, IHRSA Industry Data Survey.
 */
import type { VerticalExpertPack, VerticalFactor } from "./types";
import { scoreByDirection } from "./coffee";

const FACTORS: VerticalFactor[] = [
  {
    id: "monthly_churn_pct",
    label: "Monthly Member Churn %",
    weight: 0.07,
    direction: "inverse",
    optimal: { min: 0, max: 5 },
    bounds: { min: 0, max: 30 },
    unit: "%",
    benchmark:
      "Traditional gym <5% monthly (HFA 2025). Boutique 7-12%. Above 8% traditional = onboarding or programming problem; LTV collapses fast.",
    sources: ["HFA Global Report 2025 (formerly IHRSA)", "ClubIntel Member Insights 2025"],
  },
  {
    id: "revenue_per_member",
    label: "Average Revenue Per Member (ARM, monthly)",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 30, max: 100 },
    bounds: { min: 10, max: 350 },
    unit: "$",
    benchmark:
      "Concept-specific: high-volume / low-price (Planet Fitness) $20-30, traditional $40-65, boutique studios $120-250, luxury $300+. Below concept floor = pricing or PT attach issue.",
    sources: ["HFA 2025", "ClubIntel ARM Benchmarks 2025"],
  },
  {
    id: "peak_hour_utilization_pct",
    label: "Peak Hour Floor Utilization %",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 60, max: 80 },
    bounds: { min: 20, max: 110 },
    unit: "%",
    benchmark:
      "60-80% peak utilization = healthy demand without crowding-driven churn. Above 90% = crowding cancellations. Below 45% = membership volume gap.",
    sources: ["MXM Fitness Insights 2024", "ClubIntel Capacity Studies"],
  },
  {
    id: "ancillary_revenue_pct",
    label: "Ancillary Revenue % (PT, Retail, Smoothie, Class Add-ons)",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 20, max: 35 },
    bounds: { min: 0, max: 60 },
    unit: "%",
    benchmark:
      "20-35% of revenue from non-dues (PT is largest driver). Below 12% = PT program weak. Boutique concepts often 10-15% (model is class-focused).",
    sources: ["HFA Industry Profitability Report 2025", "AFS Personal Training Survey"],
  },
  {
    id: "cost_per_acquisition_months",
    label: "Cost Per Acquisition (months of dues to break even)",
    weight: 0.05,
    direction: "inverse",
    optimal: { min: 0, max: 2 },
    bounds: { min: 0, max: 12 },
    unit: "months",
    benchmark:
      "Healthy CPA <2 months of ARM. 3+ months = marketing efficiency or conversion-funnel issue. Long CPA + high churn = death spiral.",
    sources: ["MXM Fitness 2024", "HFA Marketing Benchmark Study"],
  },
  {
    id: "labor_cost_pct",
    label: "Labor Cost % of Revenue",
    weight: 0.05,
    direction: "inverse",
    optimal: { min: 25, max: 38 },
    bounds: { min: 15, max: 55 },
    unit: "%",
    benchmark:
      "Traditional 25-35%. Boutique 35-45% (instructor-heavy). Above segment range = staffing or schedule density issue. Below = service-quality risk.",
    sources: ["HFA 2025 P&L Benchmarks", "BLS Fitness & Recreation Wages"],
  },
  {
    id: "ebitdarl_margin_pct",
    label: "EBITDARL Margin %",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 25, max: 38 },
    bounds: { min: 5, max: 55 },
    unit: "%",
    benchmark:
      "EBITDA-pre-rent-and-leasehold-amortization. Industry healthy 25-38%. Below 18% = fundamental unit-economics issue. Boutique often 30-40%.",
    sources: ["HFA Profitability Index 2025", "Macquarie Health Club Analysis"],
  },
  {
    id: "class_attendance_pct",
    label: "Group Class Attendance % of Capacity",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 70, max: 90 },
    bounds: { min: 20, max: 110 },
    unit: "%",
    benchmark:
      "Best classes 80-95% capacity. Programming health metric — below 60% = schedule, instructor, or format mix issue. Boutique requires 75%+ to break even.",
    sources: ["ClubIntel Class Attendance Studies", "Mindbody Industry Reports 2025"],
  },
  {
    id: "equipment_age_avg_yrs",
    label: "Average Equipment Age (years)",
    weight: 0.04,
    direction: "inverse",
    optimal: { min: 0, max: 5 },
    bounds: { min: 0, max: 20 },
    unit: "yrs",
    benchmark:
      "<5 yrs = competitive baseline. 7+ yrs = visible wear, member complaints, churn driver. Cardio fleet ages faster than strength.",
    sources: ["IHRSA Equipment Lifecycle Survey", "Life Fitness / Precor Industry Data"],
  },
  {
    id: "nps_score",
    label: "Net Promoter Score (NPS)",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 50, max: 100 },
    bounds: { min: -100, max: 100 },
    unit: "NPS",
    benchmark:
      "Industry avg ~37. Healthy 50+. Above 65 = best-in-class. Below 25 = referral pipeline broken; growth must be paid acquisition only.",
    sources: ["MXM NPS Industry Study 2025", "ClubIntel Member Loyalty Reports"],
  },
  {
    id: "members_per_sqft",
    label: "Members per Sq Ft (active)",
    weight: 0.02,
    direction: "bell",
    optimal: { min: 0.4, max: 0.9 },
    bounds: { min: 0.1, max: 2.5 },
    unit: "members/sqft",
    benchmark:
      "Traditional clubs 0.4-0.9. Boutique higher (smaller footprint). Above 1.0 in traditional = crowding; below 0.3 = under-membered for footprint.",
    sources: ["HFA Density Benchmarks 2025"],
  },
  {
    id: "lease_pct_revenue",
    label: "Lease Cost % of Revenue",
    weight: 0.02,
    direction: "inverse",
    optimal: { min: 0, max: 15 },
    bounds: { min: 3, max: 35 },
    unit: "%",
    benchmark:
      "Healthy <15%. Above 20% = location overpaid or membership shortfall. Boutique frequently 15-22% (smaller footprint, prime locations).",
    sources: ["HFA Real Estate Cost Survey 2025", "JLL Fitness Real Estate"],
  },
];

const SUM = FACTORS.reduce((s, f) => s + f.weight, 0);
if (Math.abs(SUM - 0.55) > 0.001) {
  throw new Error(
    `Gym pack factor weights sum to ${SUM.toFixed(3)}, expected 0.55. Fix server/expert-packs/gym.ts.`
  );
}

export const GYM_PACK: VerticalExpertPack = {
  vertical: "gym",
  brandName: "GymBI",
  tagline: "Member-economics scoring for traditional gyms, boutique studios, and HV/LP concepts.",
  packVersion: "1.0.0",
  horizontalWeight: 0.45,
  factors: FACTORS,
  painPoints: [
    "Member churn — single biggest profit lever in the industry",
    "PT attach rate gap vs revenue potential",
    "Boutique format saturation in major metros",
    "Crowding-driven cancellations at peak hours",
    "Equipment refresh capex every 5-7 years",
    "Lease cost inflation in prime retail corridors",
    "Class instructor turnover hurting member retention",
    "Wearable + at-home fitness eroding traditional membership",
  ],
  headlineKpis: [
    "Monthly Churn %",
    "ARM (Avg Revenue/Member) $",
    "EBITDARL Margin %",
    "Peak Utilization %",
  ],
  scoreFactor(factorId, value) {
    const f = FACTORS.find((x) => x.id === factorId);
    if (!f) return 50;
    if (value === null || value === undefined) return 50;
    return scoreByDirection(f, value);
  },
};
