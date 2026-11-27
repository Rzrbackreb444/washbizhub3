/**
 * DryCleanerBI Expert Pack v1.0
 *
 * Layered on SiteScore "dry_cleaner" horizontal config. 12 factors based on
 * DLI (Drycleaning & Laundry Institute) Benchmarks, NCA (National Cleaners
 * Association), Cleaner & Launderer industry data, CRDN reports.
 *
 * Distinct from CLEANBI (retail laundromat / wash-dry-fold) — drycleaning
 * has totally different unit economics (per-piece pricing, solvent cycle,
 * white-collar customer profile, alterations cross-sell).
 */
import type { VerticalExpertPack, VerticalFactor } from "./types";
import { scoreByDirection } from "./coffee";

const FACTORS: VerticalFactor[] = [
  {
    id: "pieces_per_labor_hour",
    label: "Pieces per Labor Hour (Plant)",
    weight: 0.07,
    direction: "linear",
    optimal: { min: 30, max: 55 },
    bounds: { min: 10, max: 100 },
    unit: "pieces/hr",
    benchmark:
      "DLI benchmark 30-55 pieces/labor hour. Best-in-class plants 60-80 with automation (auto-bagger, auto-sorter). Below 25 = layout or training issue.",
    sources: ["DLI Plant Productivity Standards 2025", "NCA Operations Survey 2024"],
  },
  {
    id: "avg_ticket",
    label: "Average Ticket / Order",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 20, max: 45 },
    bounds: { min: 8, max: 120 },
    unit: "$",
    benchmark:
      "Healthy $20-45 with shirts + dry-clean mix. Below $15 = shirts-heavy / low-mix; above $50 = couture/high-end concept (different ops model).",
    sources: ["DLI Industry Benchmark 2025", "Cleaner & Launderer Annual Survey"],
  },
  {
    id: "solvent_efficiency_pieces_per_gal",
    label: "Solvent Efficiency (pieces per gallon)",
    weight: 0.06,
    direction: "linear",
    optimal: { min: 1200, max: 2200 },
    bounds: { min: 400, max: 4000 },
    unit: "pieces/gal",
    benchmark:
      "Modern hydrocarbon/SolvonK4 machines 1500-2200 pieces/gal. PERC machines 1000-1500. Below 800 = machine maintenance or filtration cycle issue.",
    sources: ["DLI Solvent Efficiency Standards", "CINET / Cleaner & Launderer Tech Reports"],
  },
  {
    id: "labor_cost_pct",
    label: "Labor Cost % of Revenue",
    weight: 0.05,
    direction: "inverse",
    optimal: { min: 30, max: 40 },
    bounds: { min: 18, max: 60 },
    unit: "%",
    benchmark:
      "DLI healthy 30-40%. Above 45% = staffing model or productivity gap. Drop-store-heavy operations skew lower (less plant labor per ticket).",
    sources: ["DLI 2025 Cost-of-Doing-Business Survey", "BLS Drycleaning Wage Data"],
  },
  {
    id: "utility_cost_pct",
    label: "Utility Cost % of Revenue",
    weight: 0.05,
    direction: "inverse",
    optimal: { min: 4, max: 8 },
    bounds: { min: 2, max: 16 },
    unit: "%",
    benchmark:
      "DLI healthy 4-8%. Boiler-heavy ops higher. Above 10% = boiler efficiency, steam trap audit, or HVAC issue.",
    sources: ["DLI Cost-of-Doing-Business 2025", "EIA Commercial Energy Survey"],
  },
  {
    id: "customer_retention_pct",
    label: "Customer Retention % (12-mo)",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 70, max: 92 },
    bounds: { min: 30, max: 100 },
    unit: "%",
    benchmark:
      "DLI: 70%+ retention healthy, 80%+ best-in-class. Drycleaning is a habit business — loss = WFH shift, quality complaint, or location-change loss.",
    sources: ["DLI Customer Loyalty Study 2024", "NCA Industry Retention Data"],
  },
  {
    id: "wash_dry_fold_revenue_pct",
    label: "Wash-Dry-Fold Revenue % (Diversification)",
    weight: 0.05,
    direction: "linear",
    optimal: { min: 10, max: 30 },
    bounds: { min: 0, max: 60 },
    unit: "%",
    benchmark:
      "10-30% WDF mix = healthy diversification post-WFH. Below 5% = exposed to office-attire decline. Above 40% = essentially a hybrid laundromat.",
    sources: ["DLI Industry Diversification Report 2025", "NCA Post-Pandemic Trend Survey"],
  },
  {
    id: "delivery_route_density",
    label: "Delivery Route Density (pieces per route mile)",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 8, max: 25 },
    bounds: { min: 1, max: 80 },
    unit: "pieces/mi",
    benchmark:
      "Profitable route density 8-25 pieces/mile. Below 4 = route loses money (fuel + driver time). Best operators 30+ via dense urban concentration.",
    sources: ["DLI Route Operations Standards", "CRDN Industry Reports"],
  },
  {
    id: "repeat_visits_per_year",
    label: "Avg Visits per Customer per Year",
    weight: 0.04,
    direction: "linear",
    optimal: { min: 12, max: 24 },
    bounds: { min: 2, max: 60 },
    unit: "visits/yr",
    benchmark:
      "Active customers 12-24 visits/yr (1-2x/month). Below 8 = casual-only mix. Heavy users 30+/yr drive 60%+ of revenue.",
    sources: ["DLI Customer Frequency Study 2024", "Mindbody Beauty/Service Index"],
  },
  {
    id: "equipment_modernization",
    label: "Equipment Modernization (0-10)",
    weight: 0.03,
    direction: "linear",
    optimal: { min: 7, max: 10 },
    bounds: { min: 0, max: 10 },
    unit: "score",
    benchmark:
      "Modern hydrocarbon/SolvonK4 machine + auto-bagger + computerized assembly = 8-10. PERC + manual assembly = 3-5. Aging equipment caps both throughput and environmental compliance.",
    sources: ["DLI Equipment Lifecycle Standards", "Union Drycleaning Equipment Reports"],
  },
  {
    id: "retail_alterations_revenue_pct",
    label: "Alterations Revenue % of Total",
    weight: 0.03,
    direction: "linear",
    optimal: { min: 10, max: 25 },
    bounds: { min: 0, max: 50 },
    unit: "%",
    benchmark:
      "10-25% alterations mix = healthy attach. Best operators 20-30%. Below 5% = missing high-margin add-on. Requires skilled tailor (scarce labor).",
    sources: ["DLI Service Mix Analysis 2025", "NCA Tailoring Add-On Reports"],
  },
  {
    id: "plant_vs_dropstore",
    label: "Plant Location (true) or Drop Store (false)",
    weight: 0.02,
    direction: "boolean",
    benchmark:
      "Plant locations capture full margin (no wholesaler markup). Drop stores have lower capex but margin squeezed by per-piece wholesaler price. Mixed networks healthiest.",
    sources: ["DLI Network Operations Report 2025"],
  },
];

const SUM = FACTORS.reduce((s, f) => s + f.weight, 0);
if (Math.abs(SUM - 0.55) > 0.001) {
  throw new Error(
    `DryCleaner pack factor weights sum to ${SUM.toFixed(3)}, expected 0.55. Fix server/expert-packs/dry_cleaner.ts.`
  );
}

export const DRY_CLEANER_PACK: VerticalExpertPack = {
  vertical: "dry_cleaner",
  brandName: "DryCleanerBI",
  tagline: "Plant-and-route scoring for drycleaning operators.",
  packVersion: "1.0.0",
  horizontalWeight: 0.45,
  factors: FACTORS,
  painPoints: [
    "Post-WFH office-attire decline (industry volume down 25-40% from 2019 peak)",
    "PERC phaseout requiring solvent conversion capex ($150K-$400K)",
    "Tailoring labor shortage capping alterations revenue",
    "Route density vs delivery cost economics",
    "Younger demographics not adopting drycleaning habit",
    "Wholesale plant margin compression",
    "Insurance + environmental compliance cost rising",
    "Equipment modernization gap vs throughput pressure",
  ],
  headlineKpis: [
    "Pieces per Labor Hour (target 30-55)",
    "Customer Retention % (target 70%+)",
    "Avg Ticket $",
    "WDF Diversification %",
  ],
  scoreFactor(factorId, value) {
    const f = FACTORS.find((x) => x.id === factorId);
    if (!f) return 50;
    if (value === null || value === undefined) return 50;
    return scoreByDirection(f, value);
  },
};
