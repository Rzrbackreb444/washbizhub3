// ========================================
// SHARED CLEANBI METRICS SERVICE
// Eliminates duplication across calculators
// ========================================

// No database imports needed - all data is in-memory for now
// Future: Add regionalPricing table to schema for dynamic pricing

// ========================================
// REGIONAL BASELINES (220+ COUNTRIES)
// ========================================

interface RegionalBaseline {
  country: string;
  currency: string;
  // Population density (people per sq mi)
  popDensity: { min: number; max: number; target: number };
  // Median income (annual, local currency)
  medianIncome: { min: number; max: number; target: number };
  // Rent (per sqft/month, local currency)
  rentPerSqft: { min: number; max: number; target: number };
  // Competition (laundromats per 10k people)
  competitionRatio: { min: number; max: number; target: number };
  // PPP adjustment factor (relative to USD)
  pppFactor: number;
}

const REGIONAL_BASELINES: Record<string, RegionalBaseline> = {
  'US': {
    country: 'United States',
    currency: 'USD',
    popDensity: { min: 500, max: 30000, target: 8000 },
    medianIncome: { min: 20000, max: 120000, target: 55000 },
    rentPerSqft: { min: 0.5, max: 5.0, target: 1.8 },
    competitionRatio: { min: 0.1, max: 2.0, target: 0.5 },
    pppFactor: 1.0
  },
  'PH': {
    country: 'Philippines',
    currency: 'PHP',
    popDensity: { min: 2000, max: 50000, target: 15000 },
    medianIncome: { min: 120000, max: 600000, target: 250000 },
    rentPerSqft: { min: 20, max: 200, target: 80 },
    competitionRatio: { min: 0.2, max: 3.0, target: 1.0 },
    pppFactor: 0.42 // PHP has 42% purchasing power of USD
  },
  'JP': {
    country: 'Japan',
    currency: 'JPY',
    popDensity: { min: 1000, max: 60000, target: 20000 },
    medianIncome: { min: 2000000, max: 8000000, target: 4500000 },
    rentPerSqft: { min: 100, max: 800, target: 350 },
    competitionRatio: { min: 0.3, max: 2.5, target: 0.8 },
    pppFactor: 0.72
  },
  'AU': {
    country: 'Australia',
    currency: 'AUD',
    popDensity: { min: 200, max: 15000, target: 5000 },
    medianIncome: { min: 30000, max: 150000, target: 70000 },
    rentPerSqft: { min: 0.8, max: 6.0, target: 2.5 },
    competitionRatio: { min: 0.1, max: 1.5, target: 0.4 },
    pppFactor: 0.68
  },
  'GB': {
    country: 'United Kingdom',
    currency: 'GBP',
    popDensity: { min: 500, max: 25000, target: 10000 },
    medianIncome: { min: 15000, max: 80000, target: 35000 },
    rentPerSqft: { min: 0.6, max: 7.0, target: 2.8 },
    competitionRatio: { min: 0.2, max: 2.0, target: 0.6 },
    pppFactor: 0.78
  },
  'DEFAULT': {
    country: 'Global Default',
    currency: 'USD',
    popDensity: { min: 500, max: 30000, target: 8000 },
    medianIncome: { min: 10000, max: 100000, target: 35000 },
    rentPerSqft: { min: 0.3, max: 5.0, target: 1.5 },
    competitionRatio: { min: 0.1, max: 3.0, target: 0.8 },
    pppFactor: 0.5 // Conservative for emerging markets
  }
};

// ========================================
// NORMALIZATION FUNCTIONS
// ========================================

export function normalize(value: number, min: number, max: number): number {
  if (!isFinite(value)) return 0;
  if (value <= min) return 0;
  if (value >= max) return 100;
  return ((value - min) / (max - min)) * 100;
}

export function clamp(value: number, min: number = 0, max: number = 100): number {
  return Math.max(min, Math.min(max, value));
}

export function getRegionalBaseline(countryCode: string): RegionalBaseline {
  return REGIONAL_BASELINES[countryCode] || REGIONAL_BASELINES['DEFAULT'];
}

// ========================================
// SHARED METRIC CALCULATIONS
// ========================================

export interface MetricInputs {
  // Financial
  grossRevenue?: number;
  netProfit?: number;
  monthlyRent?: number;
  monthlyUtilities?: number;
  askingPrice?: number;
  
  // Equipment
  machineCount?: number;
  equipmentAge?: number;
  brandQuality?: number; // 0-100
  
  // Operations
  turnsPerDay?: number;
  hoursPerWeek?: number;
  hasAttendant?: boolean;
  hasWDF?: boolean; // Wash-Dry-Fold service
  
  // Location/Demographics
  population?: number;
  popDensity?: number;
  medianIncome?: number;
  renterPct?: number;
  competitionCount?: number;
  
  // Property
  sqft?: number;
  parkingSpaces?: number;
  visibilityScore?: number; // 0-10
  cleanlinessScore?: number; // 0-10
  
  // Market
  countryCode?: string;
  growthSignals?: { permits?: number; newUnits?: number };
}

// ========================================
// REVENUE METRICS
// ========================================

export function calculateAnnualRevenue(inputs: MetricInputs): number {
  // Strict pick: a measured `grossRevenue === 0` is legitimate (closed /
  // pre-revenue store) and must not be overwritten by the estimator path.
  if (inputs.grossRevenue !== undefined && inputs.grossRevenue !== null && isFinite(inputs.grossRevenue)) {
    return inputs.grossRevenue;
  }

  // Estimator path requires BOTH turnsPerDay and machineCount as real
  // measurements. Strict undefined/null/finite checks (legitimate 0 turns
  // or 0 machines correctly yield 0 revenue rather than triggering a
  // baseline guess). When either is missing we return 0 — an explicit
  // "unknown" sentinel — instead of synthesizing revenue from baselines.
  const turns = inputs.turnsPerDay;
  const machines = inputs.machineCount;
  const turnsValid = turns !== undefined && turns !== null && isFinite(turns);
  const machinesValid = machines !== undefined && machines !== null && isFinite(machines);
  if (!turnsValid || !machinesValid) return 0;

  const avgVendPrice = 3.50; // USD baseline, adjust by region
  const operatingDays = 365;
  const baseline = getRegionalBaseline(inputs.countryCode || 'DEFAULT');
  const adjustedPrice = avgVendPrice * baseline.pppFactor;

  return turns * machines * adjustedPrice * operatingDays;
}

export function calculateProfitMargin(inputs: MetricInputs): number {
  const revenue = calculateAnnualRevenue(inputs);
  if (!revenue || !inputs.netProfit) return 0;
  return (inputs.netProfit / revenue) * 100;
}

export function calculateNOI(inputs: MetricInputs): number {
  const revenue = calculateAnnualRevenue(inputs);
  const annualRent = (inputs.monthlyRent || 0) * 12;
  const annualUtilities = (inputs.monthlyUtilities || 0) * 12;
  const maintenanceCost = revenue * 0.08; // 8% of revenue baseline
  const laborCost = inputs.hasAttendant ? 35000 : 0; // Baseline salary
  
  return revenue - annualRent - annualUtilities - maintenanceCost - laborCost;
}

// ========================================
// EFFICIENCY METRICS
// ========================================

export function calculateTurnsPerDay(inputs: MetricInputs, countryCode?: string): number {
  // Strict pick: measured turnsPerDay wins. Legitimate 0 (store closed)
  // is preserved instead of falling through to the estimator and producing
  // a fake "0.5 minimum" turns figure.
  if (inputs.turnsPerDay !== undefined && inputs.turnsPerDay !== null && isFinite(inputs.turnsPerDay)) {
    return inputs.turnsPerDay;
  }

  // Estimator path. Previously: `inputs.population || baseline.popDensity.target * 0.5`
  // and `inputs.machineCount || 20` — both phantom substitutions that
  // produced a real-looking turns-per-day estimate from baseline guesses.
  // Now require BOTH population and machineCount as real inputs; otherwise
  // return 0 (explicit "unknown") rather than fabricating a number that
  // downstream revenue/ROI math will treat as measured.
  const pop = inputs.population;
  const machines = inputs.machineCount;
  const popValid = pop !== undefined && pop !== null && isFinite(pop) && pop > 0;
  const machinesValid = machines !== undefined && machines !== null && isFinite(machines) && machines > 0;
  if (!popValid || !machinesValid) return 0;

  const baseline = getRegionalBaseline(countryCode || 'DEFAULT');
  // Daily laundry visits per 1000 people (varies by region)
  const visitsPer1000 = baseline.competitionRatio.target < 0.5 ? 1.2 : 0.8;
  const dailyVisits = (pop / 1000) * visitsPer1000;
  const storeCapture = 0.3; // 30% market share assumption
  const storeVisits = dailyVisits * storeCapture;
  const turnsPerMachine = storeVisits / machines;

  return clamp(turnsPerMachine, 0.5, 10);
}

export function calculateUtilityEfficiency(inputs: MetricInputs): number {
  const revenue = calculateAnnualRevenue(inputs);
  if (!revenue) return 50; // Default mid-range
  
  const annualUtilities = (inputs.monthlyUtilities || 0) * 12;
  const utilityRatio = annualUtilities / revenue;
  
  // Lower ratio = better efficiency
  // Target: 6-8% utilities/revenue
  return clamp(normalize(1 - utilityRatio, 0.02, 0.15) * 100, 0, 100);
}

export function calculateRentEfficiency(inputs: MetricInputs): number {
  const revenue = calculateAnnualRevenue(inputs);
  if (!revenue) return 50;
  
  const annualRent = (inputs.monthlyRent || 0) * 12;
  const rentRatio = annualRent / revenue;
  
  // Lower ratio = better efficiency
  // Target: 8-12% rent/revenue
  return clamp(normalize(1 - rentRatio, 0.05, 0.20) * 100, 0, 100);
}

// ========================================
// LOCATION METRICS
// ========================================

/**
 * Per-component weights used by `calculateLocationScoreDetailed`. Exported so
 * callers can reason about how much of a score is backed by real input.
 *
 * NOTE on `visibilityScore`: this is street/frontage visibility (0-10), a
 * site-survey input that no automated pipeline currently provides. To avoid
 * the "always-imputed" trap (where a default 5/10 silently drives 15% of the
 * score for every address), the detailed scorer DROPS visibilityScore from
 * the weighted sum when not supplied and renormalizes the remaining weights
 * to 1.0 — same component is only included when the caller actually has a
 * site survey on hand.
 */
export const LOCATION_SCORE_WEIGHTS = {
  popDensity: 0.25,
  medianIncome: 0.20,
  renterPct: 0.25,
  competitionCount: 0.15,
  visibilityScore: 0.15,
} as const;

export interface LocationScoreResult {
  score: number;
  /** Field names whose values fell back to baseline targets (phantom data). */
  imputedFields: string[];
  /** Field names backed by caller-supplied values. */
  verifiedFields: string[];
  /**
   * Sum of LOCATION_SCORE_WEIGHTS for verified fields (0..1). When low, the
   * score is leaning on regional baselines and consumers should disclose it.
   */
  verifiedRatio: number;
}

/**
 * Detailed location score with provenance. Replaces the silent fallback
 * pattern (`inputs.popDensity || baseline.target`) — every missing field is
 * recorded in `imputedFields` so downstream code can drop confidence and
 * surface the gap to the user instead of pretending the baseline value was
 * the caller's input. Uses `?? null` semantics so a legitimate `0` (e.g.,
 * "no competitors within radius") counts as caller-supplied input.
 */
export function calculateLocationScoreDetailed(
  inputs: MetricInputs,
  countryCode?: string
): LocationScoreResult {
  const baseline = getRegionalBaseline(countryCode || 'DEFAULT');
  const imputed: string[] = [];
  const verified: string[] = [];

  function isReal(value: number | undefined | null): value is number {
    return value !== undefined && value !== null && isFinite(value);
  }

  function pick(value: number | undefined | null, fallback: number, name: string): number {
    if (!isReal(value)) {
      imputed.push(name);
      return fallback;
    }
    verified.push(name);
    return value;
  }

  // Components that always contribute to the subscore (with baseline fallback
  // recorded as imputed when missing).
  const components: Array<{ name: keyof typeof LOCATION_SCORE_WEIGHTS; score: number }> = [
    {
      name: 'popDensity',
      score: normalize(
        pick(inputs.popDensity, baseline.popDensity.target, 'popDensity'),
        baseline.popDensity.min,
        baseline.popDensity.max
      ),
    },
    {
      name: 'medianIncome',
      score: normalize(
        pick(inputs.medianIncome, baseline.medianIncome.target, 'medianIncome'),
        baseline.medianIncome.min,
        baseline.medianIncome.max
      ),
    },
    {
      name: 'renterPct',
      score: normalize(pick(inputs.renterPct, 50, 'renterPct'), 10, 90),
    },
    {
      name: 'competitionCount',
      score: normalize(
        10 - pick(inputs.competitionCount, baseline.competitionRatio.target * 10, 'competitionCount'),
        0,
        10
      ),
    },
  ];

  // Site-survey-only component: include ONLY when the caller actually
  // supplied a value. No silent default.
  if (isReal(inputs.visibilityScore)) {
    verified.push('visibilityScore');
    components.push({
      name: 'visibilityScore',
      score: normalize(inputs.visibilityScore, 0, 10),
    });
  }

  // Renormalize weights across the components that ended up included so the
  // final score is still on a 0-100 scale even when visibilityScore is absent.
  const totalWeight = components.reduce((sum, c) => sum + LOCATION_SCORE_WEIGHTS[c.name], 0);
  const score = clamp(
    components.reduce((sum, c) => sum + c.score * (LOCATION_SCORE_WEIGHTS[c.name] / totalWeight), 0) *
      // Result of the inner sum is already on 0-100 because component scores
      // are 0-100 and weight ratios sum to 1, so multiplier here is 1.
      1
  );

  // verifiedRatio uses the (renormalized) effective weights so the trust
  // signal stays meaningful even when visibilityScore is dropped.
  const verifiedRatio = verified.reduce(
    (sum, f) =>
      sum +
      ((LOCATION_SCORE_WEIGHTS[f as keyof typeof LOCATION_SCORE_WEIGHTS] ?? 0) / totalWeight),
    0
  );

  return { score, imputedFields: imputed, verifiedFields: verified, verifiedRatio };
}

/**
 * Legacy number-returning wrapper. Prefer `calculateLocationScoreDetailed`
 * when the caller can surface provenance to the user — this thin wrapper
 * exists only so older call sites keep compiling.
 */
export function calculateLocationScore(inputs: MetricInputs, countryCode?: string): number {
  return calculateLocationScoreDetailed(inputs, countryCode).score;
}

export function calculateMarketFit(inputs: MetricInputs, countryCode?: string): number {
  // Strict nullish/finite checks (not truthy `||`) so legitimate 0 values
  // count as caller-supplied input rather than triggering baseline fallbacks
  // — same phantom-data class the location subscore was already hardened
  // against in Phase I.
  const baseline = getRegionalBaseline(countryCode || 'DEFAULT');

  const renterPct =
    inputs.renterPct !== undefined && inputs.renterPct !== null && isFinite(inputs.renterPct)
      ? inputs.renterPct
      : 50;
  const popDensity =
    inputs.popDensity !== undefined && inputs.popDensity !== null && isFinite(inputs.popDensity)
      ? inputs.popDensity
      : baseline.popDensity.target;

  const renterScore = normalize(renterPct, 20, 80);
  const densityScore = normalize(popDensity, baseline.popDensity.min, baseline.popDensity.max);

  // Higher renter % + higher density = better market fit
  return clamp((renterScore + densityScore) / 2);
}

// ========================================
// EQUIPMENT METRICS
// ========================================

export function calculateEquipmentScore(inputs: MetricInputs): number {
  // Strict nullish/finite checks — same Phase-I phantom-data class. A brand-
  // new install has `equipmentAge === 0`, which the previous truthy fallback
  // silently overwrote with 8, knocking 40 points off the age subscore for
  // the BEST possible equipment. A `brandQuality === 0` (e.g. unknown / off-
  // brand explicitly noted) was likewise overwritten by 60.
  const age =
    inputs.equipmentAge !== undefined && inputs.equipmentAge !== null && isFinite(inputs.equipmentAge)
      ? inputs.equipmentAge
      : 8;
  const ageScore = clamp(normalize(20 - age, 0, 20) * 100, 0, 100);

  const brandScore =
    inputs.brandQuality !== undefined && inputs.brandQuality !== null && isFinite(inputs.brandQuality)
      ? inputs.brandQuality
      : 60;

  // Weighted average
  return clamp((ageScore * 0.6) + (brandScore * 0.4));
}

// ========================================
// GROWTH POTENTIAL
// ========================================

export function calculateGrowthPotential(inputs: MetricInputs): number {
  const permits = inputs.growthSignals?.permits || 0;
  const newUnits = inputs.growthSignals?.newUnits || 0;
  
  // More permits/units = higher growth
  const growthIndex = (permits * 2) + (newUnits * 1);
  
  return clamp(normalize(growthIndex, 0, 100));
}

// ========================================
// CONFIDENCE SCORING (v2 - IMPROVED)
// ========================================

export interface DataSources {
  posData?: boolean;
  leaseDoc?: boolean;
  utilitiesBills?: boolean;
  equipmentManifest?: boolean;
  censusData?: boolean;
  mapboxData?: boolean;
  attomData?: boolean;
  propertyData?: boolean;
}

export function calculateConfidence(sources: DataSources, imputationCount: number): number {
  const weights = {
    posData: 0.30,           // Most reliable: actual transaction data
    leaseDoc: 0.20,          // Legal document: rent terms
    utilitiesBills: 0.15,    // Actual costs
    equipmentManifest: 0.10, // Equipment details
    censusData: 0.12,        // Public demographic + housing data (expanded with home values, rent)
    mapboxData: 0.08,        // Location intelligence
    attomData: 0.05,         // Legacy key (kept for backward compat)
    propertyData: 0.05       // Census-derived property estimates
  };
  
  // Calculate base confidence from present sources
  let baseConfidence = 0;
  for (const [key, weight] of Object.entries(weights)) {
    if (sources[key as keyof DataSources]) {
      baseConfidence += weight;
    }
  }
  
  // Penalize heavy imputation (each fallback reduces confidence)
  // Formula: confidence = base * (0.95 ^ imputationCount)
  // 0 imputations: 100% of base
  // 5 imputations: ~77% of base
  // 10 imputations: ~60% of base
  const imputationPenalty = Math.pow(0.95, imputationCount);
  
  const finalConfidence = baseConfidence * imputationPenalty;
  
  return clamp(finalConfidence * 100, 0, 100);
}

// ========================================
// ROI CALCULATIONS
// ========================================

export function calculateROI(inputs: MetricInputs): number {
  const noi = calculateNOI(inputs);
  // Previously substituted `noi * 4` when askingPrice was missing — that
  // fabricates a "25% ROI" for every listing without a price tag, which
  // looks like a real measurement to customers. Strict pick: ROI requires
  // a real askingPrice; otherwise return 0 (explicit "unknown").
  const askingPrice = inputs.askingPrice;
  const askingValid = askingPrice !== undefined && askingPrice !== null && isFinite(askingPrice) && askingPrice > 0;
  if (!askingValid) return 0;
  return (noi / askingPrice) * 100;
}

export function calculateDSCR(inputs: MetricInputs, loanAmount?: number, interestRate?: number, years?: number): number {
  const noi = calculateNOI(inputs);
  
  if (!loanAmount || !interestRate || !years) return 0;
  
  // Calculate monthly payment
  const r = interestRate / 100 / 12;
  const n = years * 12;
  const monthlyPayment = (r * loanAmount) / (1 - Math.pow(1 + r, -n));
  const annualDebtService = monthlyPayment * 12;
  
  if (!annualDebtService) return 0;
  return noi / annualDebtService;
}

export function calculateCashOnCash(inputs: MetricInputs, downPayment: number, loanAmount?: number, interestRate?: number, years?: number): number {
  const noi = calculateNOI(inputs);
  
  if (!loanAmount || !interestRate || !years) {
    // No loan - all cash deal
    return (noi / downPayment) * 100;
  }
  
  // Calculate annual debt service
  const r = interestRate / 100 / 12;
  const n = years * 12;
  const monthlyPayment = (r * loanAmount) / (1 - Math.pow(1 + r, -n));
  const annualDebtService = monthlyPayment * 12;
  
  const cashFlow = noi - annualDebtService;
  
  return (cashFlow / downPayment) * 100;
}

// ========================================
// VALUATION
// ========================================

export function calculateValuation(inputs: MetricInputs): { 
  low: number; 
  mid: number; 
  high: number;
  multiplier: number;
} {
  const noi = calculateNOI(inputs);
  
  // Base multiplier: 3-5x NOI
  let baseMultiplier = 4.0;
  
  // Adjustments based on quality factors
  const equipScore = calculateEquipmentScore(inputs);
  const locationScore = calculateLocationScore(inputs, inputs.countryCode);
  
  if (equipScore > 75) baseMultiplier += 0.5;
  if (locationScore > 75) baseMultiplier += 0.5;
  if (inputs.hasWDF) baseMultiplier += 0.3;
  if (inputs.hasAttendant) baseMultiplier += 0.2;
  
  return {
    low: noi * (baseMultiplier - 1.0),
    mid: noi * baseMultiplier,
    high: noi * (baseMultiplier + 1.0),
    multiplier: baseMultiplier
  };
}
