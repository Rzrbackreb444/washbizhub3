/**
 * HotelBI Expert Pack v1.0 — Hotels, Motels, Lodging
 *
 * Layered on SiteScore "hotel" horizontal config. 12 factors covering
 * select-service, full-service, and limited-service segments. Sourced from
 * AHLA State of the Industry 2025, STR/CoStar Performance Data, HVS Hotel
 * Operations Reports, JLL Hotel Investor Sentiment, Smith Travel Research.
 */
import type { VerticalExpertPack, VerticalFactor } from "./types";
import { scoreByDirection } from "./coffee";

const FACTORS: VerticalFactor[] = [
  {
    id: "revpar",
    label: "RevPAR (Revenue per Available Room)",
    weight: 0.07,
    direction: "linear",
    optimal: { min: 90, max: 220 },
    bounds: { min: 30, max: 600 },
    unit: "$",
    benchmark:
      "STR US 2025 industry avg ~$98 RevPAR. Segment-specific: economy $40-65, midscale $65-110, upscale $110-200, luxury $250+. Compare to STR comp set, not absolute.",
    sources: ["STR/CoStar US Hotel Performance Data 2025", "AHLA State of the Industry 2025"],
  },
  {
    id: "occupancy_pct",
    label: "Occupancy %",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 65, max: 80 },
    bounds: { min: 30, max: 100 },
    unit: "%",
    benchmark:
      "STR 2025 US avg ~63%. Healthy 65-78% by segment. Above 82% sustained = pricing power untapped (raise ADR). Below 55% = demand or competitive set issue.",
    sources: ["STR 2025", "AHLA 2025"],
  },
  {
    id: "labor_cost_pct",
    label: "Labor Cost % of Revenue",
    weight: 0.06,
    direction: "inverse",
    optimal: { min: 25, max: 35 },
    bounds: { min: 18, max: 55 },
    unit: "%",
    benchmark:
      "Limited-service 25-30%, full-service 33-40%, luxury 40-48%. Above segment range = staffing model or wage problem.",
    sources: ["HVS Hotel Operations Report 2025", "AHLA Labor Survey 2025"],
  },
  {
    id: "guest_review_score",
    label: "Guest Review Score (Google + TripAdvisor + OTA)",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 4.3, max: 5.0 },
    bounds: { min: 2.5, max: 5.0 },
    unit: "stars",
    benchmark:
      "4.3+ keeps you in the OTA top-results bucket. Below 3.8 = visibility cliff (Booking.com / Expedia algorithms suppress). Direct reviews matter most.",
    sources: ["TrustYou Industry Review Data 2025", "STR Brand Performance Reports"],
  },
  {
    id: "adr",
    label: "ADR (Average Daily Rate)",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 110, max: 280 },
    bounds: { min: 45, max: 800 },
    unit: "$",
    benchmark:
      "STR US 2025 avg ~$157 ADR. Compare to STR comp set index (>1.0 = winning rate). Below comp index of 0.9 sustained = brand or product issue.",
    sources: ["STR 2025", "AHLA 2025"],
  },
  {
    id: "gop_par",
    label: "GOP PAR (Gross Operating Profit per Available Room)",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 25, max: 90 },
    bounds: { min: 5, max: 250 },
    unit: "$",
    benchmark:
      "HVS 2025: limited-service $30-55 GOP PAR healthy, full-service $55-90, luxury $100+. Below segment floor = expense management or revenue issue.",
    sources: ["HVS Hotel Operations Report 2025", "STR Profit & Loss Benchmark"],
  },
  {
    id: "opl_cost_per_lb",
    label: "Laundry Cost per Pound (in-house OPL or outsourced)",
    weight: 0.04,
    direction: "inverse",
    optimal: { min: 0.19, max: 0.35 },
    bounds: { min: 0.12, max: 0.80 },
    unit: "$/lb",
    benchmark:
      "Outsourced commercial laundry $0.28-0.45/lb typical. In-house OPL $0.19-0.32 with right scale. Above $0.50/lb = renegotiate or insource analysis (this is a KremerLabs OPL crossover signal).",
    sources: ["TRSA Hospitality Linen Report 2025", "AHLA Operating Cost Data"],
  },
  {
    id: "brand_franchise_strength",
    label: "Branded / Franchise-Affiliated",
    weight: 0.04,
    direction: "boolean",
    benchmark:
      "Marriott / Hilton / IHG / Hyatt / Choice flag adds ~15-25% RevPAR vs equivalent independent (loyalty + GDS distribution). Independent boutique can win in destination markets.",
    sources: ["STR Brand Performance 2025", "AHLA Franchise Industry Report"],
  },
  {
    id: "years_since_pip",
    label: "Years Since Last PIP / Major Renovation",
    weight: 0.04,
    direction: "inverse",
    optimal: { min: 0, max: 5 },
    bounds: { min: 0, max: 25 },
    unit: "years",
    benchmark:
      "Brands typically require Property Improvement Plan (PIP) every 6-8 years. Above 8 yrs without PIP = brand de-flag risk + guest review erosion + capex cliff coming.",
    sources: ["HVS PIP & Capex Reports 2025", "Marriott / Hilton Brand Standards"],
  },
  {
    id: "ancillary_revenue_pct",
    label: "Ancillary Revenue % of Total (F&B, Parking, etc.)",
    weight: 0.03,
    direction: "linear",
    optimal: { min: 15, max: 40 },
    bounds: { min: 0, max: 65 },
    unit: "%",
    benchmark:
      "Limited-service 5-15% (breakfast only). Full-service 25-45% (F&B + meetings + parking). Convention/resort 45%+. Below segment floor = unmonetized assets.",
    sources: ["AHLA Operating Cost Data 2025", "STR Profit & Loss Benchmark"],
  },
  {
    id: "utilities_pct_revenue",
    label: "Utilities % of Revenue",
    weight: 0.03,
    direction: "inverse",
    optimal: { min: 4, max: 7 },
    bounds: { min: 2, max: 14 },
    unit: "%",
    benchmark:
      "Industry avg 4-7%. Above 8% = HVAC, lighting retrofit, or hot water audit overdue. Energy Star Hotel program offers benchmarking.",
    sources: ["EnergyStar Hotel Energy Benchmarks", "AHLA Sustainability Report 2025"],
  },
  {
    id: "loyalty_member_capture_pct",
    label: "Loyalty Program Capture % (booked through brand loyalty)",
    weight: 0.02,
    direction: "linear",
    optimal: { min: 35, max: 65 },
    bounds: { min: 0, max: 95 },
    unit: "%",
    benchmark:
      "Branded hotels: 35-65% of bookings via loyalty members. Higher = lower OTA commission cost ($25-30/booking on Booking.com vs $0 direct).",
    sources: ["Marriott / Hilton Loyalty Penetration Data", "Phocuswright Direct Booking Survey"],
  },
];

const SUM = FACTORS.reduce((s, f) => s + f.weight, 0);
if (Math.abs(SUM - 0.55) > 0.001) {
  throw new Error(
    `Hotel pack factor weights sum to ${SUM.toFixed(3)}, expected 0.55. Fix server/expert-packs/hotel.ts.`
  );
}

export const HOTEL_PACK: VerticalExpertPack = {
  vertical: "hotel",
  brandName: "HotelBI",
  tagline: "RevPAR-grade scoring for limited, select, and full-service hotels.",
  packVersion: "1.0.0",
  horizontalWeight: 0.45,
  factors: FACTORS,
  painPoints: [
    "OTA commission compression (15-25% per booking)",
    "PIP capex cliff every 6-8 years per brand standards",
    "Labor cost outpacing ADR growth in most markets",
    "Linen + housekeeping cost (where KremerLabs OPL crossover lives)",
    "Loyalty program participation gap vs major brands",
    "Energy + utilities pressure",
    "Group business slow to recover in some segments",
    "Ancillary revenue under-monetized at limited-service",
  ],
  headlineKpis: [
    "RevPAR vs Comp Set",
    "Occupancy %",
    "GOP PAR $",
    "Guest Review Score",
  ],
  scoreFactor(factorId, value) {
    const f = FACTORS.find((x) => x.id === factorId);
    if (!f) return 50;
    if (value === null || value === undefined) return 50;
    return scoreByDirection(f, value);
  },
};
