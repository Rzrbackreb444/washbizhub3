/**
 * SalonBI Expert Pack v1.0 — Hair, Nail, Beauty Studios
 *
 * Layered on SiteScore "salon" horizontal config. 12 factors covering
 * commission salons, booth-rental concepts, and chain studios. Sourced from
 * Professional Beauty Association (PBA) Industry Reports, Mindbody Wellness
 * Index 2025, Booksy State of Beauty Report 2025, Salon Today 200, Phorest
 * Salon Benchmarks.
 */
import type { VerticalExpertPack, VerticalFactor } from "./types";
import { scoreByDirection } from "./coffee";

const FACTORS: VerticalFactor[] = [
  {
    id: "service_provider_productivity_pct",
    label: "Service Provider Productivity %",
    weight: 0.07,
    direction: "linear",
    optimal: { min: 75, max: 90 },
    bounds: { min: 30, max: 110 },
    unit: "%",
    benchmark:
      "Booked hours / available hours. Healthy 75-90%, top 90%+. Below 60% = booking funnel or stylist tenure problem. Major lever in commission-based salons.",
    sources: ["PBA Industry Report 2025", "Mindbody Wellness Index 2025"],
  },
  {
    id: "avg_ticket_per_client",
    label: "Average Ticket per Client Visit",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 55, max: 110 },
    bounds: { min: 18, max: 350 },
    unit: "$",
    benchmark:
      "Hair salon $55-110 healthy. Color services + retail attach drive ticket. Below $40 = service mix or pricing issue. Boutique/luxury concepts $150+.",
    sources: ["PBA Salon Pricing Survey 2025", "Booksy State of Beauty 2025"],
  },
  {
    id: "retail_revenue_pct",
    label: "Retail Revenue % of Total",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 8, max: 15 },
    bounds: { min: 0, max: 35 },
    unit: "%",
    benchmark:
      "PBA benchmark 8-15% retail. Best operators 18-25% (high-margin product attach). Below 5% = leaving margin on table; staff retail commission program weak.",
    sources: ["PBA Retail Sales Benchmark 2025", "Salon Today 200 Reports"],
  },
  {
    id: "chair_utilization_pct",
    label: "Chair / Station Utilization %",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 70, max: 85 },
    bounds: { min: 30, max: 100 },
    unit: "%",
    benchmark:
      "Healthy 70-85% during operating hours. Below 55% = overcapacity for demand or scheduling gaps; above 90% = turn-aways and stress on stylists.",
    sources: ["PBA Capacity Benchmark", "Mindbody Salon Operations Data"],
  },
  {
    id: "client_retention_pct",
    label: "Client Retention % (12-mo)",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 65, max: 90 },
    bounds: { min: 20, max: 100 },
    unit: "%",
    benchmark:
      "PBA: 65%+ for new clients, 85%+ for established (rebook within 12 mo). Below 50% = service quality, communication, or stylist turnover issue.",
    sources: ["PBA Client Retention Study 2024", "Phorest Salon Benchmarks"],
  },
  {
    id: "rebook_rate_pct",
    label: "Pre-Book / Rebook Rate %",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 50, max: 80 },
    bounds: { min: 10, max: 100 },
    unit: "%",
    benchmark:
      "% of clients who book next appointment before leaving. 50%+ healthy, 70%+ best-in-class. Single biggest behavioral lever for retention.",
    sources: ["Phorest Industry Report 2025", "Booksy Rebook Behavior Study 2024"],
  },
  {
    id: "labor_cost_pct",
    label: "Labor / Commission Cost % of Revenue",
    weight: 0.05,
    direction: "inverse",
    optimal: { min: 40, max: 52 },
    bounds: { min: 25, max: 70 },
    unit: "%",
    benchmark:
      "Commission salons 45-55% (commission %s + assistant + manager). Booth-rental concepts much lower (rent collected, no labor). Above 58% = commission structure or productivity issue.",
    sources: ["PBA Cost Benchmark 2025", "Salon Today 200"],
  },
  {
    id: "no_show_rate_pct",
    label: "No-Show / Late-Cancel Rate %",
    weight: 0.04,
    direction: "inverse",
    optimal: { min: 0, max: 5 },
    bounds: { min: 0, max: 25 },
    unit: "%",
    benchmark:
      "<5% healthy. Above 10% = booking-deposit policy or reminder workflow gap. Each no-show kills 1-3 hours of provider productivity.",
    sources: ["Mindbody No-Show Study 2024", "Booksy Reminders & Deposits Report"],
  },
  {
    id: "review_sentiment",
    label: "Review Sentiment Score (Google + Yelp)",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 4.7, max: 5.0 },
    bounds: { min: 3.0, max: 5.0 },
    unit: "stars",
    benchmark:
      "Beauty industry has high review threshold — 4.7+ stars is the trust floor. Below 4.4 = serious new-client conversion drag.",
    sources: ["Google Places Beauty Industry Data", "Yelp Beauty & Spa Sector Report"],
  },
  {
    id: "avg_visits_per_client_year",
    label: "Avg Visits per Client per Year",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 6, max: 12 },
    bounds: { min: 1, max: 30 },
    unit: "visits/yr",
    benchmark:
      "6-12 visits/yr healthy (4-8 wk service cycle). Color clients 8-13/yr. Below 4 = drift / occasional-only mix.",
    sources: ["PBA Frequency Study 2024", "Mindbody Wellness Index"],
  },
  {
    id: "lease_pct_revenue",
    label: "Lease Cost % of Revenue",
    weight: 0.03,
    direction: "inverse",
    optimal: { min: 0, max: 12 },
    bounds: { min: 3, max: 28 },
    unit: "%",
    benchmark:
      "Healthy <12%. Above 18% = location overpaid or revenue gap. Boutique high-street locations 12-18% acceptable for traffic.",
    sources: ["PBA Real Estate Survey 2025", "JLL Beauty Retail Lease Data"],
  },
  {
    id: "licensed_stylists_compliant",
    label: "All Service Providers State-License Current",
    weight: 0.01,
    direction: "boolean",
    benchmark:
      "100% of service providers must hold current state cosmetology / barber / nail license. Non-compliance = state-board liability + insurance void. Hard requirement, not a benchmark.",
    sources: ["NIC State Cosmetology Board Standards", "PBA Compliance Resources"],
  },
];

const SUM = FACTORS.reduce((s, f) => s + f.weight, 0);
if (Math.abs(SUM - 0.55) > 0.001) {
  throw new Error(
    `Salon pack factor weights sum to ${SUM.toFixed(3)}, expected 0.55. Fix server/expert-packs/salon.ts.`
  );
}

export const SALON_PACK: VerticalExpertPack = {
  vertical: "salon",
  brandName: "SalonBI",
  tagline: "Chair-economics scoring for hair, nail, and beauty operators.",
  packVersion: "1.0.0",
  horizontalWeight: 0.45,
  factors: FACTORS,
  painPoints: [
    "Stylist turnover — average tenure 18 months, recruiting cost 1-3 months commission",
    "Booth-rental erosion of commission-salon model",
    "Retail attach gap vs revenue potential",
    "No-show / late-cancel rate eating productivity",
    "Pre-book / rebook discipline often the single biggest lever",
    "Color cost inflation + supply margin pressure",
    "App / online booking expectations + SMS reminder workflow",
    "Lease cost in prime retail corridors",
  ],
  headlineKpis: [
    "Service Provider Productivity %",
    "Client Retention % (12-mo)",
    "Avg Ticket $",
    "Rebook Rate %",
  ],
  scoreFactor(factorId, value) {
    const f = FACTORS.find((x) => x.id === factorId);
    if (!f) return 50;
    if (value === null || value === undefined) return 50;
    return scoreByDirection(f, value);
  },
};
