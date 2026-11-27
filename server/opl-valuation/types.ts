/**
 * OPL Valuation — shared TypeScript types for intake + computed sections.
 * Imported by generator, pdf-builder, routes, and the intake form on the
 * client (re-exported via shared/opl-types.ts if/when client needs them).
 */

export type OplTier = "scoping" | "valuation" | "lender_pack";
export type OplSegment = "hospitality" | "healthcare" | "industrial" | "mixed";

export interface OplIntakeEquipmentItem {
  brand: string;
  model: string;
  capacityLb: number;
  yearInstalled: number;
  qty: number;
  type: "washer_extractor" | "tunnel_washer" | "dryer" | "ironer" | "folder" | "press" | "other";
}

export interface OplIntake {
  plantName: string;
  plantAddress: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  preparedFor: string;
  segment: OplSegment;
  // Volume + revenue
  annualPoundsProcessed: number;
  annualRevenue: number;
  ttmEbitda: number;
  // Customer concentration
  topCustomerPctRevenue: number;
  numActiveAccounts: number;
  averageContractYearsRemaining: number;
  // Operations
  ppoh: number;                    // pounds per operator hour
  laborCostPerLb: number;          // $/lb
  chemicalCostPerLb: number;       // $/lb
  waterGalPerLb: number;           // gal/lb
  waterReclaimPct: number;         // 0-100
  energyPctRevenue: number;        // 0-100
  rejectRewashPct: number;         // 0-100
  // Compliance
  hlacAccredited: boolean;
  trsaHygienicallyCleanHC: boolean;
  steamCapacityAdequate: boolean;
  // Equipment
  equipmentList: OplIntakeEquipmentItem[];
  equipmentModernizationScore: number; // 0-10
  // Real estate
  ownsBuilding: boolean;
  monthlyRent: number;
  leaseYearsRemaining: number;
  // Notes
  additionalNotes: string;
}

export interface OplFactorScore {
  id: string;
  label: string;
  score: number;
  weight: number;
  value: number | boolean | null;
  unit: string;
  benchmark: string;
  commentary: string;
}

export interface OplDcfYear {
  year: number;
  revenue: number;
  ebitda: number;
  ebitdaMargin: number;
  freeCashFlow: number;
  discountedFcf: number;
}

export interface OplDcfResult {
  years: OplDcfYear[];
  terminalValue: number;
  discountedTerminal: number;
  enterpriseValue: number;
  discountRate: number;
  growthRate: number;
  exitMultiple: number;
  sensitivities: Array<{ scenario: string; ev: number; delta: number }>;
}

export interface OplCompMultiple {
  metric: "ebitda" | "revenue";
  segment: OplSegment;
  low: number;
  mid: number;
  high: number;
  rationale: string;
  source: string;
}

export interface OplCompValuation {
  ebitdaMultipleLow: number;
  ebitdaMultipleHigh: number;
  revenueMultipleLow: number;
  revenueMultipleHigh: number;
  evFromEbitdaLow: number;
  evFromEbitdaMid: number;
  evFromEbitdaHigh: number;
  evFromRevenueLow: number;
  evFromRevenueMid: number;
  evFromRevenueHigh: number;
  blendedLow: number;
  blendedMid: number;
  blendedHigh: number;
  notes: string[];
}

export interface OplHlacGap {
  area: string;
  required: string;
  status: "PASS" | "GAP" | "UNKNOWN";
  remediationCost: number;
  remediationWeeks: number;
  guidance: string;
}

export interface OplHlacAssessment {
  hlacReady: boolean;
  trsaHcReady: boolean;
  totalGapCost: number;
  totalGapWeeks: number;
  gaps: OplHlacGap[];
  summary: string;
}

export interface OplEquipmentInPlaceValue {
  totalNew: number;
  totalDepreciated: number;
  weightedAvgAgeYears: number;
  lineItems: Array<{
    brand: string;
    model: string;
    qty: number;
    yearInstalled: number;
    ageYears: number;
    capacityLb: number;
    estimatedNew: number;
    estimatedDepreciated: number;
    methodology: string;
  }>;
  notes: string[];
}

export interface OplReportSections {
  cover: {
    plantName: string;
    plantAddress: string;
    segment: OplSegment;
    tier: OplTier;
    preparedFor: string;
    generatedAt: string;
    score: number;
    grade: string;
    valueLow: number;
    valueMid: number;
    valueHigh: number;
  };
  executiveSummary: {
    headline: string;
    bullets: string[];
    bottomLine: string;
  };
  scoreBreakdown: OplFactorScore[];
  benchmarks: {
    laborCostPerLb: { yours: number; bestInClass: string; verdict: string };
    ppoh: { yours: number; bestInClass: string; verdict: string };
    waterGalPerLb: { yours: number; bestInClass: string; verdict: string };
    energyPctRevenue: { yours: number; bestInClass: string; verdict: string };
    rejectRewashPct: { yours: number; bestInClass: string; verdict: string };
  };
  customerConcentration: {
    topCustomerPct: number;
    riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    valuationDrag: number; // expected EV haircut as a multiple of EBITDA
    commentary: string;
  };
  hlac: OplHlacAssessment;
  equipmentValue: OplEquipmentInPlaceValue;
  dcf: OplDcfResult;
  comps: OplCompValuation;
  riskRegister: Array<{
    category: string;
    severity: "H" | "M" | "L";
    description: string;
    mitigation: string;
  }>;
  recommendation: {
    valueLow: number;
    valueMid: number;
    valueHigh: number;
    rationale: string;
    walkAwayPrice: number;
    nextSteps: string[];
  };
  sourcesAppendix: {
    sources: string[];
    methodology: string;
  };
}
