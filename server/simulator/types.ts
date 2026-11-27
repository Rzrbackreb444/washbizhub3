/**
 * Run-My-Laundromat Simulator — typed contract (v2 "deadly accurate").
 *
 * Architecture: TWO-ENGINE.
 *   - All v2 input fields are OPTIONAL with sane defaults.
 *   - A 1.8k coin-op with only avgVendPrice + monthlyOpex still runs cleanly.
 *   - Enterprise outputs (DCF IRR, OpCo/PropCo, BOD, DSO) populate only when
 *     the relevant inputs are present; client gates display accordingly.
 *
 * Stored as jsonb on `simulation_scenarios.input` / `.result`.
 */

export type Audience = "buyer" | "builder" | "operator";

export type OperatingMode = "self-serve" | "hybrid" | "full-service" | "opl";

export type Region =
  | "northeast"
  | "southeast"
  | "midwest"
  | "southwest"
  | "west"
  | "pacific";

export interface SimMachine {
  /** Stable id within the layout — "w1".."w24", "d1".."d28". */
  id: string;
  kind: "washer" | "dryer";
  /** Capacity in lbs (20/30/40/60/80). */
  capacityLb: number;
  /** Years in service. Drives breakdown probability. */
  ageYears: number;
  /** Grid coordinate for SVG floor render (cells, not px). */
  x: number;
  y: number;
  /** Optional brand/model — surfaced in tooltips, doesn't affect math. */
  brand?: string;
  model?: string;
  /**
   * Per-machine vend price override (USD/cycle for washers; USD/cycle for
   * dryers if you want a flat-price dryer instead of time-based).
   * If absent, washers fall back to input.avgVendPrice; dryers fall back to
   * input.dryerPricePerMin × input.avgDryCycleMin.
   */
  vendPrice?: number;
}

/** B2B / OPL commercial account. Only used when mode is hybrid/full-service/opl. */
export interface ContractAccount {
  id: string;
  name: string;
  /** Contract revenue in USD/month. */
  monthlyRevenue: number;
  /** Pounds processed per month — drives utility & supplies cost scaling. */
  monthlyLbs: number;
  /** Net AR terms (B2B pays in 30/45/60). Drives DSO & working-capital cost. */
  netTermsDays: number;
}

export interface SimulationInput {
  // ───────────────────────────── Identity ─────────────────────────────
  audience: Audience;
  addressLabel: string;
  lat?: number;
  lng?: number;
  sqFt: number;
  cleanbiScore: number;
  machines: SimMachine[];

  // ───────────────────────────── Pricing ─────────────────────────────
  /** Average self-serve washer vend price in USD. */
  avgVendPrice: number;
  /** Dryer USD per minute. Default 0.04 ($0.25 / 6min). */
  dryerPricePerMin?: number;
  /** Average dryer cycle minutes. Default 30. */
  avgDryCycleMin?: number;

  // ───────────────────────────── Mode & Region ─────────────────────────────
  /** Defaults to "self-serve" if absent. Drives labor scaling, supplies, contracts. */
  operatingMode?: OperatingMode;
  /** Defaults to "midwest" if absent. Drives utility cost adjusters. */
  region?: Region;

  // ───────────────────────────── OPEX (v1 OR v2) ─────────────────────────────
  /**
   * v1 fallback: monthly fixed opex (rent + utilities + labor + insurance).
   * If provided AND no breakdown fields present, engine treats this as the
   * full opex line. Preferred: provide the v2 breakdown below.
   */
  monthlyOpex?: number;

  // v2 OPEX breakdown
  /** $/sqft/yr (typical 18-32, NYC 50+, low-rent rural 8-14). */
  rentPerSqFtAnnual?: number;
  /** Full-time-equivalent staff. */
  ftes?: number;
  /** $/hr loaded labor cost. Default 16. */
  hourlyWage?: number;
  /** Annual insurance premium. */
  insuranceAnnual?: number;
  /** Card processing rate (e.g., 0.029 = 2.9%). Default 0.029. */
  cardProcessingPct?: number;
  /** Share of revenue paid by card. Default 0.45 self-serve, 0.85 commercial. */
  cardSharePct?: number;
  /** Licenses, software, marketing, admin. */
  otherOpexAnnual?: number;
  /** Effective tax rate for owner-take figures (default 0 — engine reports pretax). */
  effectiveTaxRatePct?: number;

  // ───────────────────────────── WDF (Wash-Dry-Fold) ─────────────────────────────
  /** Lbs processed per day. Only used in hybrid/full-service. */
  wdfLbsPerDay?: number;
  /** USD per lb (typical 1.50-2.50). Default 1.85. */
  wdfRevPerLb?: number;
  /** Operating days per year. Default 360. */
  wdfDaysPerYear?: number;

  // ───────────────────────────── Commercial / OPL ─────────────────────────────
  contracts?: ContractAccount[];

  // ───────────────────────────── Working Capital & Environmental ─────────────────────────────
  /** Days Sales Outstanding (B2B AR aging). Default 0 retail, 35 commercial. */
  daysSalesOutstanding?: number;
  /** Annual % rate on working-capital float. Default 0.085. */
  workingCapitalAprPct?: number;
  /**
   * BOD/TSS environmental surcharge applied to commercial pounds water cost
   * (high-organics commercial loads — restaurant linens, healthcare).
   * Typical 0.15-0.40. Default 0.
   */
  environmentalBodSurchargePct?: number;

  // ───────────────────────────── Real Estate (OpCo/PropCo) ─────────────────────────────
  ownsRealEstate?: boolean;
  /** Total real-estate value (land + building). */
  realEstateValue?: number;
  /** Building portion (depreciable 39yr). Defaults to 80% of realEstateValue. */
  buildingValue?: number;
  /** Annual building appreciation rate. Default 0.03 (3%). */
  buildingAppreciationPct?: number;

  // ───────────────────────────── Equipment Basis ─────────────────────────────
  /**
   * For 7-yr equipment depreciation. Defaults to a sensible per-machine estimate
   * if omitted. Use the actual capex if known.
   */
  equipmentBasis?: number;

  // ───────────────────────────── Capital Stack ─────────────────────────────
  /** Annual debt service in USD. 0 for cash deals. Drives DSCR. */
  annualDebtService: number;
  /** Total invested capital (purchase or build). Drives payback + DCF. */
  totalInvestment: number;

  // ───────────────────────────── Owner-Operator Mode ─────────────────────────────
  /**
   * When true, treat ONE FTE as the owner working in the store at $0 labor cost.
   * Remaining staff are still expensed. Unlocks SDE reporting (NOI + owner-labor
   * add-back), which is the metric most sub-$500k acquisition buyers underwrite on.
   * Default: false (NOI-only, used by larger deals and absentee underwriting).
   */
  ownerOperator?: boolean;
}

export interface MachineFootprint {
  id: string;
  kind: "washer" | "dryer";
  capacityLb: number;
  x: number;
  y: number;
}

export interface WeeklyFrame {
  week: number;
  dayOfYear: number;
  cumRevenue: number;
  weekRevenue: number;
  weekCustomers: number;
  weekBreakdowns: number;
  machineActivity: Record<string, number>;
  machinesInRepair: string[];
}

export interface YearTotals {
  // ───── Top-line ─────
  revenue: number;
  vendRevenue: number;
  wdfRevenue: number;
  contractRevenue: number;

  // ───── COGS breakdown ─────
  cogs: number;
  utilitiesCost: number;
  suppliesCost: number;
  bodSurchargeCost: number;

  // ───── OPEX breakdown ─────
  opex: number;
  rentCost: number;
  laborCost: number;
  insuranceCost: number;
  cardProcessingCost: number;
  otherOpexCost: number;

  // ───── Profitability ─────
  ebitda: number;
  noi: number;
  workingCapitalCost: number;
  /**
   * Seller's Discretionary Earnings — populated only when input.ownerOperator
   * is true. Equals NOI + ownerLaborAddback. Standard metric for owner-op
   * acquisitions; banks and brokers underwrite small laundromat deals on SDE,
   * not NOI.
   */
  sde?: number;
  /** Labor cost the owner-operator is donating (1 FTE-equivalent). 0 when not OO mode. */
  ownerLaborAddback?: number;
  /**
   * Year-1 income tax expense. Equals max(0, ebitda × effectiveTaxRatePct).
   * Subtracted from after-debt cash flow in the DCF. 0 when the user didn't
   * supply a tax rate (back-compat: engine reports pretax by default).
   */
  taxExpense?: number;

  // ───── Real estate / depreciation ─────
  equipmentDepreciation: number;
  buildingDepreciation: number;
  buildingAppreciation: number;

  // ───── Operations ─────
  customers: number;
  cycles: number;
  breakdowns: number;
  downtimeMinutes: number;
  repairCost: number;

  // ───── Returns ─────
  dscr: number;
  paybackYears: number;
  /** True cash-on-cash %: NOI / totalInvestment × 100. */
  cashOnCashPct: number;
  /** Real DCF IRR over 10-yr projection + terminal value. */
  dcfIrrPct: number;
  /**
   * Backward-compat alias — equals dcfIrrPct (replacing the v1 mislabeled
   * cash-on-cash). Existing client renders this as "IRR".
   */
  irrPct: number;
}

export interface CashFlowYear {
  year: number;
  revenue: number;
  noi: number;
  freeCashFlow: number;
}

export interface OptimizerScenario {
  id: string;
  name: string;
  description: string;
  noi: number;
  revenue: number;
  liftAnnual: number;
  isWinner: boolean;
  isCombined?: boolean;
}

export interface CitedNumber {
  id: string;
  formula: string;
  source: string;
}

/**
 * Per-machine equipment row, resolved against the Equipment Vault catalog.
 * Rolls up at fleet level into EquipmentSchedule.
 */
export interface EquipmentScheduleMachine {
  id: string;
  kind: "washer" | "dryer";
  brand: string;
  model: string;
  capacityLb: number;
  ageYears: number;
  avgLifespanYears: number;
  /** New replacement cost from catalog (or capacity-based fallback). */
  basisNew: number;
  /** Current book value (MACRS 7-yr, half-year convention). */
  bookValueNow: number;
  /** Whether this row was matched by exact brand/model vs capacity fallback. */
  matchType: "exact" | "capacity-fallback" | "no-catalog";
  /** True if past its catalog useful-life threshold. */
  pastUsefulLife: boolean;
}

/**
 * Year-by-year fleet roll-up: total book value, replacement reserve needed,
 * and how many machines hit end-of-life that year. Drives the lender PDF
 * equipment schedule page.
 */
export interface EquipmentScheduleYear {
  year: number;
  totalBookValue: number;
  /** New machines + replacements required to keep fleet operational. */
  replacementCapEx: number;
  machinesPastLife: number;
}

export interface EquipmentSchedule {
  /** Sum of basisNew across the fleet. */
  totalBasisNew: number;
  /** Sum of bookValueNow across the fleet. */
  totalBookValueNow: number;
  /** Recommended annual CapEx reserve (sum of yearly replacements ÷ years). */
  recommendedAnnualReserve: number;
  /** Per-machine detail rows. */
  machines: EquipmentScheduleMachine[];
  /** 10-year fleet roll-up. */
  yearly: EquipmentScheduleYear[];
  /** Coverage stats for transparency in the PDF methodology. */
  coverage: {
    matchedExact: number;
    matchedFallback: number;
    notMatched: number;
    /** % of machines past end-of-useful-life today. */
    pastLifePctNow: number;
  };
}

/**
 * Generic lender underwriting verdict. The same shape is produced by SBA,
 * conventional bank, and USDA B&I gates so the UI can render any of them
 * with the same chip / stamp component.
 */
export interface LenderVerdict {
  /** Display name (e.g. "SBA 7(a)", "Conventional", "USDA B&I"). */
  name: string;
  eligible: boolean;
  status: "ready" | "marginal" | "rejected";
  reasons: string[];
  dscrYear1: number;
  debtYieldYear1: number;
  minDscrAllYears: number;
  /** Free-form caveats (e.g. "rural address eligibility must be verified"). */
  caveats?: string[];
}

export interface MonteCarloBands {
  iterations: number;
  noi: { p10: number; p50: number; p90: number };
  dscr: { p10: number; p50: number; p90: number };
  /** % of iterations that passed SBA underwriting (status === "ready"). */
  sbaReadyPct: number;
}

export interface SimulationResult {
  meta: {
    addressLabel: string;
    audience: Audience;
    cleanbiScore: number;
    sqFt: number;
    washerCount: number;
    dryerCount: number;
    runSeed: number;
    /** Echoed for client UI to gate enterprise panels. */
    operatingMode: OperatingMode;
    region: Region;
    hasContracts: boolean;
    ownsRealEstate: boolean;
  };
  layout: MachineFootprint[];
  frames: WeeklyFrame[];
  yearTotals: YearTotals;
  hourlyHeatmap: number[];
  optimizer: OptimizerScenario[];
  /** 10-yr DCF projection. Empty if input lacks enterprise context. */
  cashFlows: CashFlowYear[];
  /** Terminal value used in DCF (5x trailing EBITDA). */
  terminalValue: number;
  /**
   * SBA underwriting verdict — computed from year-1 DSCR, debt yield, and the
   * 10-yr cash-flow projection. Surfaces in the UI as a banker's "red stamp"
   * (rejected) or "approved" badge, with specific failing reasons so the user
   * understands WHY a lender would or wouldn't fund this deal.
   */
  sbaVerdict: LenderVerdict;
  /**
   * Conventional bank verdict — DSCR ≥ 1.20, debt yield ≥ 8%, no negative
   * cash year. Most laundromat acquisitions over $1M route through banks
   * rather than SBA when the buyer has cash for ≥25% equity.
   */
  conventionalVerdict: LenderVerdict;
  /**
   * USDA B&I verdict — rural laundromats only. Looser year-1 DSCR (1.10)
   * but requires confirmation that the address sits in a USDA-eligible
   * rural area (population < 50k). Always carries a caveat that the
   * eligibility must be verified manually against USDA's mapping tool.
   */
  usdaVerdict: LenderVerdict;
  /**
   * Optional Monte Carlo confidence bands. Populated only when the caller
   * requested it via POST /api/simulator/run-monte-carlo.
   */
  monteCarlo?: MonteCarloBands;
  /**
   * Equipment Vault-derived schedule: per-machine book value, fleet
   * depreciation, replacement CapEx reserve. Always populated, even for
   * machines without explicit brand/model (uses capacity-based fallback).
   */
  equipmentSchedule: EquipmentSchedule;
  citations: Record<string, CitedNumber>;
}
