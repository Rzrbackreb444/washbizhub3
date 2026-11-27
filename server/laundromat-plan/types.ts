/**
 * Shared types for the New Build Plan ($499 / 3-per-mo Pro) deliverable.
 *
 * Mirrors the Acquisition Memo split:
 *   PlanInput     → snapshot of what the user submitted from the wizard
 *   PlanComputed  → deterministic engineering math (no AI involved)
 *   PlanSections  → AI-generated narrative sections
 *
 * Stored as jsonb on `laundromat_plans` (input/computed/sections columns).
 */

// ---------- INPUT (from /laundromat-planner wizard) ----------

export type MachineCategory = "washer" | "dryer" | "combo";
export type DryerHeat = "gas" | "electric";
export type PropertyType = "lease" | "own";
export type MarketTier = "budget" | "value" | "standard" | "premium" | "luxury";

/**
 * One row in the user's equipment list. Capacity strings ("20lb", "30lb",
 * etc.) match the wizard's CAPACITIES enum and are parsed numerically by
 * the utility-load calculator.
 */
export interface PlanEquipmentItem {
  type: string;          // e.g. "front_load_washer", "stack_dryer", "stack_washer_dryer"
  category: MachineCategory;
  capacity: string;      // "20lb" | "30lb" | "40lb" | "60lb" | "80lb" | etc.
  capacityLb: number;    // parsed numeric capacity for math
  quantity: number;
  brand?: string;
  costEach?: number;
  /** dryer fuel — only meaningful for category="dryer" or "combo" */
  heat?: DryerHeat;
}

export interface PlanInput {
  address: string;
  lat?: number | null;
  lng?: number | null;
  state?: string | null;       // 2-letter postal code, drives permit checklist
  sqFt: number;
  propertyType: PropertyType;
  purchasePrice?: number;      // only when propertyType === "own"
  marketTier: MarketTier;
  avgVendPrice: number;        // dollars
  equipment: PlanEquipmentItem[];
  // Build cost inputs already collected by the wizard
  buildOutPerSqFt: number;
  permits: number;
  signage: number;
  securityDeposit: number;
  plumbingElectrical: number;
  monthlyOpex: number;
  workingCapitalMonths: number;
  includeWdf?: boolean;
  wdfLbsPerDay?: number;
  wdfPricePerLb?: number;
}

// ---------- COMPUTED (deterministic engineering math) ----------

/**
 * Engineering load totals — what a real MEP engineer would put on the
 * first page of a utility load letter. Sources cited in utility-load.ts.
 */
export interface UtilityLoad {
  /** Peak natural-gas demand for sizing the gas service (BTU/hr) */
  peakGasBtuPerHour: number;
  /** Peak electrical demand for sizing the panel (amps @ 240V single-phase equivalent) */
  peakElectricalAmps: number;
  /** Peak water flow at start-of-cycle fill (GPM) */
  peakWaterGpm: number;
  /** Drainage Fixture Units (IPC Table 709.2) */
  sewerDfu: number;
  /** Estimated daily hot-water demand (gallons) — drives water-heater sizing */
  dailyHotWaterGallons: number;
  /** Estimated daily total water consumption (gallons) */
  dailyWaterGallons: number;
  /** Estimated annual utility OPEX in dollars (gas + electric + water+sewer) */
  estAnnualUtilityCost: number;
  /** Per-utility annual breakdown */
  breakdown: {
    annualGasCost: number;
    annualElectricCost: number;
    annualWaterSewerCost: number;
    annualGasTherms: number;
    annualKwh: number;
    annualWaterGallons: number;
  };
  /** Assumptions used (operating hours, rates, cycles/day, diversity factor) */
  assumptions: {
    operatingDaysPerYear: number;
    washerCyclesPerDayPerMachine: number;
    dryerHoursPerDay: number;
    diversityFactor: number;          // simultaneous-operation fraction at peak
    gasRatePerTherm: number;
    electricRatePerKwh: number;
    waterSewerRatePerGallon: number;
  };
  /** Plain-language sources block used in the PDF appendix */
  sources: string[];
}

export interface BuildCostBreakdown {
  equipmentTotal: number;
  buildOut: number;
  plumbingElectrical: number;
  permits: number;
  signage: number;
  securityDeposit: number;
  workingCapital: number;
  contingency: number;          // 15% of hard costs + soft costs
  realEstate: number;           // purchasePrice when propertyType==="own", else 0
  totalInvestment: number;
}

export interface ProjectionRow {
  year: number;
  revenue: number;
  opex: number;
  noi: number;
  cumulativeCashFlow: number;
}

export interface PlanComputed {
  utilityLoad: UtilityLoad;
  buildCost: BuildCostBreakdown;
  projection: ProjectionRow[];   // 3 years (Y1, Y2, Y3)
  totalWasherCount: number;
  totalDryerCount: number;
  totalEquipmentCount: number;
}

// ---------- SECTIONS (AI-generated narrative) ----------

export interface PermitChecklistItem {
  /** Issuing authority (e.g. "City Building Dept", "State Dept of Health") */
  authority: string;
  /** Permit/approval name (e.g. "Tenant Improvement Permit", "Backflow Prevention") */
  permit: string;
  /** Why this is needed in plain language */
  why: string;
  /** Typical timeline ("2-4 weeks") and rough cost ("$500-$1,500") */
  timeline: string;
  estCost: string;
}

export interface RiskItem {
  level: "high" | "medium" | "low";
  category: string;     // "Utility", "Permitting", "Site", "Financial", "Equipment"
  risk: string;         // 1-line risk
  mitigation: string;   // 1-line how-to-de-risk
}

export interface MepNarrativeBlock {
  heading: string;       // e.g. "Gas Service Sizing", "Electrical Panel & Service"
  body: string;          // 2-4 sentence paragraph referencing the computed numbers
}

export interface PlanSections {
  /** Executive summary — 3-4 sentences a banker reads first */
  executiveSummary: string;
  /** MEP narrative — 4-6 paragraphs interpreting the utility load numbers */
  mepNarrative: MepNarrativeBlock[];
  /** State-specific permit checklist (8-15 items) */
  permitChecklist: PermitChecklistItem[];
  /** Risk register (5-8 items) */
  riskRegister: RiskItem[];
  /** Banker-facing summary — used as cover letter content */
  bankerSummary: string;
  /** Equipment quote handoff CTA copy */
  equipmentQuoteCta: string;
}
