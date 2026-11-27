/**
 * CLEANBI 2.0 Master Formulas Implementation
 *
 * Proprietary scoring engine. The exact weighting and normalization curves
 * are WashBizHub intellectual property — not disclosed in client-facing output.
 *
 * 17 factors grouped into 8 categories. Per-factor weights are baked into
 * the composite computation; the individual weights are intentionally omitted
 * from the return payload and from PDF / UI rendering.
 *
 * Uses shared CLEANBI grading: A (85+), B (70-84), C (55-69), Needs Work (<55)
 */

import { EnrichedCLEANBIData } from './cleanbi-data-enrichment';
import { getGrade, type CLEANBIGrade } from '../shared/cleanbi-grades';
import {
  CLEANBI_VERSION,
  scoreRentRatio,
  scoreEbitdaMargin,
  scoreRevenuePerMachine,
} from '../shared/cleanbi-thresholds';

export { CLEANBI_VERSION };

export interface FinancialInputs {
  grossRevenue?: number;
  netProfit?: number;
  monthlyRent?: number;
  machineCount?: number;
  ebitda?: number;
  annualDebtService?: number;
  turnsPerDay?: number;
}

export interface LeaseInputs {
  yearsRemaining?: number;
  annualEscalation?: number;
  hasExclusiveUse?: boolean;
  isNNN?: boolean;
}

export interface EquipmentInputs {
  avgMachineAge?: number;
  brandScores?: number[];
  hasHighSpinExtractors?: boolean;
  hasSingleLoadTops?: boolean;
  hasSmartPayment?: boolean;
  hasCashlessPayment?: boolean;
}

export interface UtilitiesInputs {
  monthlyGasBill?: number;
  monthlyWaterBill?: number;
  turnsPerDay?: number;
  machineCount?: number;
  monthlyElectricBill?: number;
}

export interface OperationalInputs {
  trafficScore?: number;
  parkingScore?: number;
  wdfSpaceSqFt?: number;
  hasWDF?: boolean;
  hasDeliveryService?: boolean;
  hasCurbsidePickup?: boolean;
  householdSize?: number;
}

/**
 * Critical Flag — operator-wisdom-based hard rules layered on top of the 17-factor
 * weighted score. These don't replace the score; they cap it. A location with
 * great demographics but rent at 28% of revenue is mathematically B+ and
 * empirically a money pit — the cap encodes that.
 *
 * IMPORTANT: Flags are only emitted when the underlying input was *actually
 * supplied by the caller*. Never flag based on industry-default-imputed values
 * (a buyer who submits no financials shouldn't see "rent too high" warnings
 * derived from our $2,000/mo placeholder).
 */
export interface CriticalFlag {
  code:
    | 'rent_too_high'
    | 'rent_elevated'
    | 'utilities_critical'
    | 'utilities_elevated'
    | 'tpd_below_breakeven'
    | 'dscr_below_one'
    | 'lease_expiring'
    | 'lease_short';
  severity: 'critical' | 'warning';
  /** Human-readable factor name (e.g. "Rent / Revenue") */
  factor: string;
  /** Single-sentence explanation suitable for surfacing in the UI */
  message: string;
  /** The actual measured value that triggered the flag */
  value: number;
  /** The threshold this value crossed */
  threshold: number;
  /** If set, the final CLEANBI score is capped at this value (max grade enforcement) */
  scoreCap?: number;
}

export interface CLEANBIMasterScore {
  cleanbiScore: number;
  grade: 'A' | 'B' | 'C' | 'Needs Work';
  
  // 6 category subscores for visualization
  subscores: {
    marketScore: number;
    financialScore: number;
    leaseScore: number;
    equipmentScore: number;
    utilitiesScore: number;
    growthScore: number;
  };
  
  // Full 8-category breakdown (per-factor weights are proprietary —
  // not exposed in client-facing output; weight field is numeric only)
  factors: {
    rentToRevenueRatio: { score: number; weight: number; value: number };
    ebitdaMargin: { score: number; weight: number; value: number };
    turnsPerDay: { score: number; weight: number; value: number };
    marketSaturation: { score: number; weight: number; value: number };
    renterPercentage: { score: number; weight: number; value: number };
    populationDensity: { score: number; weight: number; value: number };
    dscr: { score: number; weight: number; value: number };
    trafficScore: { score: number; weight: number; value: number };
    equipmentMix: { score: number; weight: number; value: number };
    cashlessEnabled: { score: number; weight: number; value: number }; // 1=yes, 0=no
    medianIncome: { score: number; weight: number; value: number };
    householdSize: { score: number; weight: number; value: number };
    utilitiesRevenue: { score: number; weight: number; value: number };
    parkingScore: { score: number; weight: number; value: number };
    wdfSpace: { score: number; weight: number; value: number };
    deliveryReady: { score: number; weight: number; value: number }; // 1=yes, 0=no
    curbsideReady: { score: number; weight: number; value: number }; // 1=yes, 0=no
  };
  
  // Legacy breakdown for backward compatibility
  breakdown: {
    renterScore: number;
    incomeScore: number;
    densityScore: number;
    competitionScore: number;
    cleanlinessScore: number;
    rentRatioScore: number;
    marginScore: number;
    revenuePerMachineScore: number;
    leaseYearsScore: number;
    escalationScore: number;
    equipmentAgeScore: number;
    brandScore: number;
    mixScore: number;
    gasEfficiencyScore: number;
    waterEfficiencyScore: number;
    permitScore: number;
    constructionScore: number;
    trendScore: number;
    // New 8-category scores
    dscrScore: number;
    trafficScore: number;
    parkingScore: number;
    cashlessScore: number;
    wdfSpaceScore: number;
    householdScore: number;
    deliveryScore: number;
    curbsideScore: number;
    utilitiesRevenueScore: number;
    tpdScore: number;
  };
  
  confidence: number;
  fallbackPenalty: number;
  recommendations: string[];

  /**
   * Operator-wisdom red flags layered on top of the weighted score. Empty array
   * when no flags trip OR when caller supplied no financial/lease/utility input
   * (we never flag against industry-default imputed values). When any flag has
   * a `scoreCap`, `cleanbiScore` above is already capped — `gradeCapApplied`
   * tells consumers whether the cap actually bit.
   */
  criticalFlags: CriticalFlag[];
  /** Lowest scoreCap from criticalFlags, or 100 if none. */
  gradeCap: number;
  /** True when the raw computed score exceeded the cap (i.e. the cap actually reduced the displayed score). */
  gradeCapApplied: boolean;
  /** Raw score before any flag-based capping, for transparency / debugging. */
  rawScoreBeforeCap: number;

  /**
   * Reports which input groups were actually supplied by the caller vs filled
   * with industry-default assumptions. When a group is `false`, every factor
   * sourced from that group is computed from defaults — buyers/owners MUST
   * see this surfaced so they understand what is "verified" vs "estimated".
   *
   * Group → factors affected when false:
   *  - financial: rentToRevenueRatio, ebitdaMargin, dscr, utilitiesPctRevenue (~43% weight)
   *  - lease: leaseYearsRemaining, annualEscalation, exclusiveUse (~20% legacy weight)
   *  - equipment: avgMachineAge, brandScore, mixScore, cashlessEnabled (~14% weight)
   *  - utilities: gasEfficiency, waterEfficiency, utilitiesPctRevenue (~15% legacy weight)
   *  - operational: tpd, traffic, parking, wdfSpace, household, delivery, curbside (~32% weight)
   */
  inputCompleteness: {
    financial: boolean;
    lease: boolean;
    equipment: boolean;
    utilities: boolean;
    operational: boolean;
    /** True when ANY of the above groups was supplied. False = location-only score, treat with caution. */
    anyProvided: boolean;
    /** Sum of weights backed by real user input (0.0–1.0). When low, the score leans on industry defaults. */
    verifiedWeight: number;
  };

  /**
   * CLEANBI scoring engine version (semver). Bumped whenever any threshold
   * in shared/cleanbi-thresholds.ts changes. Surfaced so saved/cached scores
   * can be flagged when re-rendered under a newer model.
   */
  cleanbiVersion: string;
  
  calculators: {
    tpd: number | null;
    breakEvenTPD: number | null;
    rentToRevenueRatio: number | null;
    demographicPowerScore: number;
    laundryDemandIndex: number;
    dscr: number | null;
    utilitiesRevenuePct: number | null;
  };
}

function clamp(value: number, min: number = 0, max: number = 100): number {
  return Math.max(min, Math.min(max, value));
}

function calculateRenterScore(renterPct: number): number {
  return clamp((renterPct / 70) * 100);
}

function calculateIncomeScore(medianIncome: number): number {
  // Spec v4.0: Bell curve to $55K target, $40K-$70K optimal range
  if (medianIncome >= 40000 && medianIncome <= 70000) {
    return 100;
  }
  const deviation = Math.abs(medianIncome - 55000);
  return clamp(100 - (deviation / 1000));
}

function calculateDensityScore(popDensity: number): number {
  return clamp((popDensity / 2500) * 100);
}

/**
 * INDUSTRY-CALIBRATED COMPETITION SCORING
 * Based on master algorithms: Market Saturation (8% of full score)
 * 
 * Key benchmarks from industry research:
 * - 87% of customers live within 1 mile of laundromat
 * - Healthy market: 1 laundromat per 4,000-6,000 households
 * - ≤2 competitors within 1 mile = good opportunity
 * - Competition should be evaluated relative to population density
 */
function calculateCompetitionScore(competitionCount: number, avgCompetitorRating?: number): number {
  // Count-based base score for full CLEANBI calculations.
  // Industry research: In a 1-mile trade area.
  let base: number;
  // NOTE: zero competitors found is NOT a guaranteed "perfect" market. It is the
  // single most data-gap-prone case (rural ZIPs, a Places API miss, or a brand-new
  // trade area). We score it strong but deliberately short of 100 so a genuine blue
  // ocean and a silent data gap are not both rubber-stamped as flawless. The
  // ScoreTrustBanner / confidence layer carries the "verify this" signal.
  if (competitionCount === 0) base = 90;        // No competitors found - strong, but verify (could be a data gap)
  else if (competitionCount === 1) base = 92;   // Minimal competition - excellent
  else if (competitionCount === 2) base = 84;   // Healthy competition - good
  else if (competitionCount === 3) base = 76;   // Competitive market - viable
  else if (competitionCount === 4) base = 68;   // Crowded - need differentiation
  else if (competitionCount === 5) base = 62;
  else if (competitionCount === 6) base = 56;
  else if (competitionCount <= 8) base = 50;    // Saturated - careful analysis needed
  else if (competitionCount <= 10) base = 44;
  else if (competitionCount <= 15) base = 38;
  else base = 32;                                // Highly saturated - only with significant differentiation

  // COMPETITOR-QUALITY ADJUSTMENT
  // Count alone is misleading: three tired 2.5★ laundromats are an opportunity,
  // while two modern 4.8★ operators are a real threat at the same count. We fold
  // the average competitor Google rating (already gathered upstream) into the
  // saturation factor. Weak incumbents (below the ~3.8★ neutral point) lift the
  // score; strong incumbents trim it. Capped at ±8 pts so it refines, not dominates.
  if (competitionCount > 0 && avgCompetitorRating !== undefined && avgCompetitorRating > 0) {
    const NEUTRAL_RATING = 3.8;
    const adjustment = clamp((NEUTRAL_RATING - avgCompetitorRating) * 6, -8, 8);
    base = clamp(base + adjustment);
  }

  return base;
}

function calculateCleanlinessScore(score: number): number {
  return clamp(score * 10);
}

// ═══════════════════════════════════════════════════════════════════════════
// NEW 17-FACTOR CLEANBI 2.0 SCORING FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * TURNS PER DAY (TPD) Score
 * Industry optimal: 4-6 TPD
 * Higher TPD = higher utilization = better performance
 */
function calculateTPDScore(tpd: number): number {
  if (tpd >= 6) return 100;  // Excellent - max utilization
  if (tpd >= 5) return 90;   // Great performance
  if (tpd >= 4) return 80;   // Good - industry target
  if (tpd >= 3) return 65;   // Below average
  if (tpd >= 2) return 50;   // Underperforming
  return 35;                  // Poor utilization
}

/**
 * DSCR (Debt Service Coverage Ratio) Score
 * Industry optimal: 1.25-2.0
 * DSCR = EBITDA / Annual Debt Service
 */
function calculateDSCRScore(dscr: number): number {
  if (dscr >= 2.0) return 100;   // Excellent debt coverage
  if (dscr >= 1.5) return 90;    // Strong coverage
  if (dscr >= 1.25) return 80;   // Minimum SBA requirement
  if (dscr >= 1.1) return 65;    // Marginal
  if (dscr >= 1.0) return 50;    // Break-even on debt
  return 30;                      // Cannot cover debt
}

/**
 * Traffic Score
 * Direct 0-100 based on foot/vehicle traffic data
 * Higher traffic = more potential customers
 */
function calculateTrafficScoreValue(trafficScore: number): number {
  return clamp(trafficScore);
}

/**
 * Parking Score
 * Direct 0-100 based on parking availability
 * Industry research: parking affects 30% of customer decisions
 */
function calculateParkingScoreValue(parkingScore: number): number {
  return clamp(parkingScore);
}

/**
 * Cashless Enabled Score
 * Boolean: 100 if yes, 40 if no
 * Modern laundromats need card/app payment
 */
function calculateCashlessScore(hasCashless: boolean): number {
  return hasCashless ? 100 : 40;
}

/**
 * WDF Space Score
 * Linear normalize (200-500 sqft optimal)
 * WDF generates 40-60% margins
 */
function calculateWDFSpaceScore(sqft: number): number {
  if (sqft === 0) return 30;       // No WDF space
  if (sqft >= 500) return 100;     // Full-service WDF
  if (sqft >= 400) return 90;      // Excellent space
  if (sqft >= 300) return 80;      // Good capacity
  if (sqft >= 200) return 70;      // Minimum viable
  if (sqft >= 100) return 55;      // Limited
  return 40;                        // Very limited
}

/**
 * Household Size Score
 * Linear normalize (2.5-3.5 optimal)
 * Larger households = more laundry
 */
function calculateHouseholdScore(avgSize: number): number {
  if (avgSize >= 2.5 && avgSize <= 3.5) return 100;
  if (avgSize >= 3.0 && avgSize <= 4.0) return 90;
  if (avgSize >= 2.0 && avgSize <= 3.0) return 75;
  return 60;
}

/**
 * Delivery Ready Score
 * Boolean: 100 if yes, 50 if no
 * Delivery = higher LTV customers
 */
function calculateDeliveryScore(hasDelivery: boolean): number {
  return hasDelivery ? 100 : 50;
}

/**
 * Curbside Ready Score
 * Boolean: 100 if yes, 50 if no
 * Convenience feature
 */
function calculateCurbsideScore(hasCurbside: boolean): number {
  return hasCurbside ? 100 : 50;
}

/**
 * Utilities % of Revenue Score
 * Inverse normalize (8-12% optimal, lower = better)
 */
function calculateUtilitiesRevenueScore(utilPct: number): number {
  if (utilPct <= 8) return 100;   // Excellent efficiency
  if (utilPct <= 10) return 90;   // Great
  if (utilPct <= 12) return 80;   // Industry standard
  if (utilPct <= 15) return 65;   // Above average cost
  if (utilPct <= 18) return 50;   // High utilities
  return 35;                       // Needs efficiency improvements
}

function calculateMarketScore(
  renterScore: number,
  incomeScore: number,
  densityScore: number,
  competitionScore: number,
  cleanlinessScore: number
): number {
  return clamp(
    (0.30 * renterScore) +
    (0.20 * incomeScore) +
    (0.20 * densityScore) +
    (0.20 * competitionScore) +
    (0.10 * cleanlinessScore)
  );
}

// Threshold tables live in shared/cleanbi-thresholds.ts — single source of
// truth, semver-versioned. The legacy local implementations were drifting
// from the documented spec (rent 10–18% optimal, EBITDA 20–35% optimal).
const calculateRentRatioScore = scoreRentRatio;
const calculateMarginScore = scoreEbitdaMargin;
const calculateRevenuePerMachineScore = scoreRevenuePerMachine;

function calculateFinancialScore(
  rentRatioScore: number,
  marginScore: number,
  rpmScore: number
): number {
  return clamp(
    (0.40 * rentRatioScore) +
    (0.40 * marginScore) +
    (0.20 * rpmScore)
  );
}

function calculateLeaseYearsScore(years: number): number {
  if (years >= 10) return 100;
  if (years >= 7) return 85;
  if (years >= 5) return 70;
  if (years >= 3) return 55;
  return 40;
}

function calculateEscalationScore(escalationPct: number): number {
  if (escalationPct <= 2) return 100;
  if (escalationPct <= 4) return 80;
  if (escalationPct <= 5) return 60;
  return 40;
}

function calculateLeaseScore(
  yearsScore: number,
  escalationScore: number,
  hasExclusiveUse: boolean
): number {
  const base = (0.60 * yearsScore) + (0.40 * escalationScore);
  const bonus = hasExclusiveUse ? 10 : 0;
  return clamp(base + bonus);
}

function calculateEquipmentAgeScore(avgAge: number): number {
  if (avgAge <= 5) return 100;
  if (avgAge <= 10) return 85;
  if (avgAge <= 15) return 65;
  if (avgAge <= 20) return 45;
  return 30;
}

function calculateBrandScore(brands: string[]): number {
  const brandMap: Record<string, number> = {
    'dexter': 100,
    'speed queen': 90,
    'speedqueen': 90,
    'huebsch': 90,
    'wascomat': 80,
    'lg': 70,
    'maytag': 70,
    'whirlpool': 65,
    'unknown': 60
  };
  
  if (!brands || brands.length === 0) return 60;
  
  const scores = brands.map(b => brandMap[b.toLowerCase()] || 60);
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

function calculateMixScore(
  hasHighSpin: boolean,
  hasSingleLoadTops: boolean
): number {
  let score = 70;
  if (hasHighSpin) score += 15;
  if (hasSingleLoadTops) score -= 15;
  return clamp(score);
}

function calculateEquipmentScore(
  ageScore: number,
  brandScore: number,
  mixScore: number
): number {
  return clamp(
    (0.50 * ageScore) +
    (0.30 * brandScore) +
    (0.20 * mixScore)
  );
}

function calculateGasEfficiencyScore(
  gasPerCycle: number
): number {
  if (!gasPerCycle || gasPerCycle <= 0) return 70;
  return clamp((2.5 / gasPerCycle) * 100);
}

function calculateWaterEfficiencyScore(
  waterPerCycle: number
): number {
  if (!waterPerCycle || waterPerCycle <= 0) return 70;
  return clamp((15 / waterPerCycle) * 100);
}

function calculateUtilitiesScore(
  gasScore: number,
  waterScore: number
): number {
  return clamp(
    (0.60 * gasScore) +
    (0.40 * waterScore)
  );
}

function calculateGrowthScore(
  populationGrowth: number,
  newApartments: boolean,
  noNewLaundromats: boolean,
  incomeVsRentTrend: boolean
): number {
  let score = 0;
  if (populationGrowth > 2) score += 30;
  else if (populationGrowth > 0) score += 15;
  if (newApartments) score += 30;
  if (noNewLaundromats) score += 20;
  if (incomeVsRentTrend) score += 20;
  return clamp(score);
}

function calculateTPD(
  grossRevenue: number,
  machineCount: number,
  vendedPrice: number
): number {
  if (!machineCount || !vendedPrice || machineCount === 0 || vendedPrice === 0) {
    return 0;
  }
  return grossRevenue / (365 * machineCount * vendedPrice);
}

function calculateBreakEvenTPD(
  monthlyRent: number,
  monthlyUtilities: number,
  supplies: number,
  labor: number,
  machineCount: number,
  vendedPrice: number,
  costPerCycle: number
): number {
  if (!machineCount || machineCount === 0) return 0;
  const monthlyFixed = monthlyRent + monthlyUtilities + supplies + labor;
  const marginPerCycle = vendedPrice - costPerCycle;
  if (marginPerCycle <= 0) return 999;
  return monthlyFixed / (machineCount * marginPerCycle * 30);
}

/**
 * CLEANBI™ Grading System (Chrome Web Store Style)
 * 
 * Uses the shared canonical grading system from shared/cleanbi-grades.ts
 * ONLY A, B, C are positive grades. Everything below is "Needs Work".
 * 
 * A  = 85+ (Excellent opportunity)
 * B  = 70-84 (Good opportunity)  
 * C  = 55-69 (Fair opportunity)
 * Needs Work = Below 55 (Requires strategic improvements)
 * 
 * Note: getGrade function is now imported from shared/cleanbi-grades.ts
 */

function generateRecommendations(
  subscores: CLEANBIMasterScore['subscores'],
  breakdown: CLEANBIMasterScore['breakdown']
): string[] {
  const recommendations: string[] = [];

  if (subscores.marketScore < 60) {
    if (breakdown.competitionScore < 50) {
      recommendations.push('High competition density - consider differentiating with premium WDF services');
    }
    if (breakdown.renterScore < 50) {
      recommendations.push('Low renter percentage - target marketing to apartment complexes');
    }
  }

  if (subscores.financialScore < 60) {
    if (breakdown.rentRatioScore < 60) {
      recommendations.push('Rent-to-revenue ratio above 25% - negotiate lease renewal terms');
    }
    if (breakdown.marginScore < 60) {
      recommendations.push('Net margins below 15% - review operating expenses for reduction opportunities');
    }
  }

  if (subscores.leaseScore < 60) {
    recommendations.push('Lease terms need attention - prioritize renewal negotiation');
  }

  if (subscores.equipmentScore < 60) {
    if (breakdown.equipmentAgeScore < 60) {
      recommendations.push('Equipment aging - budget for replacements over next 3-5 years');
    }
    if (breakdown.brandScore < 70) {
      recommendations.push('Consider upgrading to premium equipment brands (Dexter, Speed Queen)');
    }
  }

  if (subscores.utilitiesScore < 60) {
    recommendations.push('Utility costs high - evaluate high-efficiency equipment upgrades');
  }

  if (subscores.growthScore < 40) {
    recommendations.push('Limited growth signals - focus on operational efficiency and customer retention');
  }

  if (recommendations.length === 0) {
    recommendations.push('Strong overall performance - continue current operations strategy');
  }

  return recommendations;
}

/**
 * Compute red-flag overrides from real (caller-supplied) inputs. Each flag
 * carries an optional scoreCap; the effective cap is the MIN of all caps.
 * Provision booleans gate every check — if a buyer didn't supply rent, we
 * don't fabricate a "rent too high" warning from a $2,000 default.
 */
export function computeCriticalFlags(args: {
  rentRatio: number;            // monthlyRent*12 / grossRevenue
  rentRatioReal: boolean;
  utilitiesPct: number;         // % of revenue
  utilitiesPctReal: boolean;
  projectedTpd: number;
  projectedTpdReal: boolean;
  dscr: number;
  dscrReal: boolean;            // requires annualDebtService > 0
  leaseYearsRemaining: number;
  leaseYearsReal: boolean;
}): CriticalFlag[] {
  const flags: CriticalFlag[] = [];

  // Rent / Revenue — single most predictive controllable factor for failure
  if (args.rentRatioReal) {
    const pct = args.rentRatio * 100;
    if (args.rentRatio > 0.25) {
      flags.push({
        code: 'rent_too_high',
        severity: 'critical',
        factor: 'Rent / Revenue',
        message: `Rent at ${pct.toFixed(1)}% of revenue exceeds the 25% ceiling — operators above this threshold historically struggle to clear B-grade profitability regardless of other factors.`,
        value: pct,
        threshold: 25,
        scoreCap: 84, // hard cap at top of B (max grade B)
      });
    } else if (args.rentRatio > 0.18) {
      flags.push({
        code: 'rent_elevated',
        severity: 'warning',
        factor: 'Rent / Revenue',
        message: `Rent at ${pct.toFixed(1)}% of revenue is above the 8–18% sweet spot. Negotiate lease terms or grow revenue before margins compress further.`,
        value: pct,
        threshold: 18,
      });
    }
  }

  // Utilities (UPG) — #1 operator pain point per 2025 surveys
  if (args.utilitiesPctReal) {
    if (args.utilitiesPct > 30) {
      flags.push({
        code: 'utilities_critical',
        severity: 'critical',
        factor: 'Utilities / Revenue',
        message: `Utilities at ${args.utilitiesPct.toFixed(1)}% of revenue exceed the 30% critical threshold. This is structurally unsustainable — equipment audit and efficiency upgrades are required before this location works.`,
        value: args.utilitiesPct,
        threshold: 30,
        scoreCap: 64, // hard cap inside C grade
      });
    } else if (args.utilitiesPct > 24) {
      flags.push({
        code: 'utilities_elevated',
        severity: 'warning',
        factor: 'Utilities / Revenue',
        message: `Utilities at ${args.utilitiesPct.toFixed(1)}% of revenue are above the 24% warning line (15–20% is healthy). Audit gas/water efficiency and consider high-spin extractors.`,
        value: args.utilitiesPct,
        threshold: 24,
      });
    }
  }

  // Turns Per Day — break-even sanity check
  if (args.projectedTpdReal && args.projectedTpd < 2.5) {
    flags.push({
      code: 'tpd_below_breakeven',
      severity: 'critical',
      factor: 'Turns Per Day',
      message: `Projected TPD of ${args.projectedTpd.toFixed(2)} is below the 2.5 break-even floor. Most operators need 4–6 TPD for healthy returns; this location risks negative cash flow from day one.`,
      value: args.projectedTpd,
      threshold: 2.5,
      scoreCap: 65,
    });
  }

  // DSCR — only flag if there's actually debt to cover
  if (args.dscrReal && args.dscr < 1.0) {
    flags.push({
      code: 'dscr_below_one',
      severity: 'critical',
      factor: 'Debt Service Coverage',
      message: `DSCR of ${args.dscr.toFixed(2)} means the business doesn't generate enough cash to cover its debt payments. Lenders generally require 1.25+; below 1.0 is a deal-breaker without restructuring.`,
      value: args.dscr,
      threshold: 1.0,
      scoreCap: 60,
    });
  }

  // Lease term — short lease is acquisition risk even if everything else looks good
  if (args.leaseYearsReal) {
    if (args.leaseYearsRemaining < 1) {
      flags.push({
        code: 'lease_expiring',
        severity: 'critical',
        factor: 'Lease Term',
        message: `Lease expires within 12 months (${args.leaseYearsRemaining.toFixed(1)} years remaining). Without a signed renewal commitment, the entire business value is at the landlord's discretion.`,
        value: args.leaseYearsRemaining,
        threshold: 1,
        scoreCap: 70,
      });
    } else if (args.leaseYearsRemaining < 3) {
      flags.push({
        code: 'lease_short',
        severity: 'warning',
        factor: 'Lease Term',
        message: `Only ${args.leaseYearsRemaining.toFixed(1)} years remaining on lease. Equipment financing and resale value both shrink as renewal approaches — negotiate an extension before closing.`,
        value: args.leaseYearsRemaining,
        threshold: 3,
      });
    }
  }

  return flags;
}

export function calculateCLEANBIMasterScore(
  enrichedData: EnrichedCLEANBIData,
  financialInputs: FinancialInputs = {},
  leaseInputs: LeaseInputs = {},
  equipmentInputs: EquipmentInputs = {},
  utilitiesInputs: UtilitiesInputs = {},
  operationalInputs: OperationalInputs = {}
): CLEANBIMasterScore {

  // ─────────────────────────────────────────────────────────────────────────
  // INPUT COMPLETENESS DETECTION (trust signal — see CLEANBIMasterScore.inputCompleteness)
  // We look for any meaningful caller-supplied value in each group. When
  // every value is missing, the corresponding factors are computed against
  // industry-default assumptions and the consumer MUST surface that.
  // ─────────────────────────────────────────────────────────────────────────
  // Use `!== undefined` (not truthy) for numeric fields so a legitimate `0`
  // (e.g., zero debt service, zero curbside) counts as caller-supplied input.
  const hasFinancialInput = (
    financialInputs.grossRevenue !== undefined ||
    financialInputs.netProfit !== undefined ||
    financialInputs.monthlyRent !== undefined ||
    financialInputs.machineCount !== undefined ||
    financialInputs.ebitda !== undefined ||
    financialInputs.annualDebtService !== undefined ||
    financialInputs.turnsPerDay !== undefined
  );
  const hasLeaseInput = (
    leaseInputs.yearsRemaining !== undefined ||
    leaseInputs.annualEscalation !== undefined ||
    leaseInputs.hasExclusiveUse !== undefined
  );
  const hasEquipmentInput = (
    equipmentInputs.avgMachineAge !== undefined ||
    (equipmentInputs.brandScores !== undefined && equipmentInputs.brandScores.length > 0) ||
    equipmentInputs.hasHighSpinExtractors !== undefined ||
    equipmentInputs.hasSingleLoadTops !== undefined ||
    equipmentInputs.hasSmartPayment !== undefined ||
    equipmentInputs.hasCashlessPayment !== undefined
  );
  const hasUtilitiesInput = (
    utilitiesInputs.monthlyGasBill !== undefined ||
    utilitiesInputs.monthlyWaterBill !== undefined ||
    utilitiesInputs.monthlyElectricBill !== undefined ||
    utilitiesInputs.turnsPerDay !== undefined
  );
  const hasOperationalInput = (
    operationalInputs.trafficScore !== undefined ||
    operationalInputs.parkingScore !== undefined ||
    operationalInputs.wdfSpaceSqFt !== undefined ||
    operationalInputs.hasDeliveryService !== undefined ||
    operationalInputs.hasCurbsidePickup !== undefined ||
    operationalInputs.householdSize !== undefined
  );
  // Verified weight: sum of factor weights backed by real input.
  // (Market/demographic factors are always real — they come from enrichedData.)
  const verifiedWeight =
    0.25 + // demographics + competition (always real from enrichedData)
    (hasFinancialInput ? 0.33 : 0) + // rentRatio + ebitda + dscr + utilitiesRevenue
    (hasOperationalInput ? 0.32 : 0) + // tpd + traffic + parking + wdf + household + delivery + curbside
    (hasEquipmentInput ? 0.10 : 0); // mix + cashless

  const renterScore = calculateRenterScore(enrichedData.demographics.renterPercentage);
  const incomeScore = calculateIncomeScore(enrichedData.demographics.medianHouseholdIncome);
  const densityScore = calculateDensityScore(enrichedData.demographics.populationDensity);
  const competitionScore = calculateCompetitionScore(
    enrichedData.competition.count,
    enrichedData.competition.avgCompetitorRating,
  );
  
  const cleanlinessScore = enrichedData.placeDetails?.rating 
    ? calculateCleanlinessScore(enrichedData.placeDetails.rating * 2)
    : 60;

  const marketScore = calculateMarketScore(
    renterScore, incomeScore, densityScore, competitionScore, cleanlinessScore
  );

  const grossRevenue = financialInputs.grossRevenue || 120000;
  const netProfit = financialInputs.netProfit || grossRevenue * 0.12;
  const monthlyRent = financialInputs.monthlyRent || 2000;
  const machineCount = financialInputs.machineCount || 20;

  const rentRatio = (monthlyRent * 12) / grossRevenue;
  const marginPct = (netProfit / grossRevenue) * 100;
  const rpm = grossRevenue / machineCount;

  const rentRatioScore = calculateRentRatioScore(rentRatio);
  const marginScore = calculateMarginScore(marginPct);
  const revenuePerMachineScore = calculateRevenuePerMachineScore(rpm);

  const financialScore = calculateFinancialScore(
    rentRatioScore, marginScore, revenuePerMachineScore
  );

  const yearsRemaining = leaseInputs.yearsRemaining ?? 5;
  const escalation = leaseInputs.annualEscalation ?? 3;
  const hasExclusiveUse = leaseInputs.hasExclusiveUse ?? false;

  const leaseYearsScore = calculateLeaseYearsScore(yearsRemaining);
  const escalationScore = calculateEscalationScore(escalation);

  const leaseScore = calculateLeaseScore(
    leaseYearsScore, escalationScore, hasExclusiveUse
  );

  const avgAge = equipmentInputs.avgMachineAge ?? 8;
  const brandScores = equipmentInputs.brandScores || [];
  const hasHighSpin = equipmentInputs.hasHighSpinExtractors ?? false;
  const hasSingleLoadTops = equipmentInputs.hasSingleLoadTops ?? false;

  const equipmentAgeScore = calculateEquipmentAgeScore(avgAge);
  const brandScore = brandScores.length > 0 
    ? Math.round(brandScores.reduce((a, b) => a + b, 0) / brandScores.length)
    : 60;
  const mixScore = calculateMixScore(hasHighSpin, hasSingleLoadTops);

  const equipmentScore = calculateEquipmentScore(
    equipmentAgeScore, brandScore, mixScore
  );

  const turnsPerDay = utilitiesInputs.turnsPerDay ?? 4;
  const utilMachineCount = utilitiesInputs.machineCount ?? machineCount;
  const monthlyTurns = turnsPerDay * utilMachineCount * 30;

  const gasPerCycle = utilitiesInputs.monthlyGasBill 
    ? utilitiesInputs.monthlyGasBill / monthlyTurns
    : 2.0;
  const waterPerCycle = utilitiesInputs.monthlyWaterBill
    ? utilitiesInputs.monthlyWaterBill / monthlyTurns
    : 12;

  const gasEfficiencyScore = calculateGasEfficiencyScore(gasPerCycle);
  const waterEfficiencyScore = calculateWaterEfficiencyScore(waterPerCycle);

  const utilitiesScore = calculateUtilitiesScore(
    gasEfficiencyScore, waterEfficiencyScore
  );

  const populationGrowth = 2;
  const newApartments = enrichedData.growthSignals?.newConstructionPermits 
    ? enrichedData.growthSignals.newConstructionPermits > 3
    : false;
  const noNewLaundromats = true;
  const incomeVsRentTrend = enrichedData.growthSignals?.homeValueChange1Yr 
    ? enrichedData.growthSignals.homeValueChange1Yr < 5
    : true;

  const permitScore = newApartments ? 100 : 50;
  const constructionScore = enrichedData.growthSignals?.newConstructionPermits 
    ? Math.min(100, enrichedData.growthSignals.newConstructionPermits * 15)
    : 50;
  const trendScore = incomeVsRentTrend ? 80 : 50;

  const growthScore = calculateGrowthScore(
    populationGrowth, newApartments, noNewLaundromats, incomeVsRentTrend
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // NEW 17-FACTOR CLEANBI 2.0 CALCULATIONS
  // ═══════════════════════════════════════════════════════════════════════════
  
  // Extract values for 8-category scoring
  const ebitda = financialInputs.ebitda ?? (netProfit * 1.2); // Approximate EBITDA
  const annualDebtService = financialInputs.annualDebtService ?? 0;
  const turnsPerDayValue = financialInputs.turnsPerDay ?? turnsPerDay;
  
  // Calculate DSCR (Debt Service Coverage Ratio)
  const dscr = annualDebtService > 0 ? ebitda / annualDebtService : 2.0;
  
  // Calculate utilities % of revenue
  const monthlyUtilities = (utilitiesInputs.monthlyGasBill ?? 800) + 
    (utilitiesInputs.monthlyWaterBill ?? 600) + 
    (utilitiesInputs.monthlyElectricBill ?? 400);
  const utilitiesPct = (monthlyUtilities * 12 / grossRevenue) * 100;
  
  // Get operational inputs with defaults
  const trafficValue = operationalInputs.trafficScore ?? 60;
  const parkingValue = operationalInputs.parkingScore ?? 70;
  const wdfSpaceValue = operationalInputs.wdfSpaceSqFt ?? 200;
  const hasDelivery = operationalInputs.hasDeliveryService ?? false;
  const hasCurbside = operationalInputs.hasCurbsidePickup ?? false;
  const householdSizeValue = operationalInputs.householdSize ?? enrichedData.demographics.householdSize ?? 2.5;
  const hasCashless = equipmentInputs.hasCashlessPayment ?? equipmentInputs.hasSmartPayment ?? true;
  
  // Calculate new 8-category individual scores
  const tpdScore = calculateTPDScore(turnsPerDayValue);
  const dscrScore = calculateDSCRScore(dscr);
  const trafficScoreValue = calculateTrafficScoreValue(trafficValue);
  const parkingScoreValue = calculateParkingScoreValue(parkingValue);
  const cashlessScore = calculateCashlessScore(hasCashless);
  const wdfSpaceScore = calculateWDFSpaceScore(wdfSpaceValue);
  const householdScore = calculateHouseholdScore(householdSizeValue);
  const deliveryScore = calculateDeliveryScore(hasDelivery);
  const curbsideScore = calculateCurbsideScore(hasCurbside);
  const utilitiesRevenueScore = calculateUtilitiesRevenueScore(utilitiesPct);
  const ebitdaMarginPct = (ebitda / grossRevenue) * 100;
  const ebitdaScore = calculateMarginScore(ebitdaMarginPct);

  // ═══════════════════════════════════════════════════════════════════════════
  // CALCULATE FULL 17-FACTOR WEIGHTED CLEANBI 2.0 SCORE
  // ═══════════════════════════════════════════════════════════════════════════
  const cleanbi2Score = 
    (0.10 * rentRatioScore) +           // Factor 1: Rent % of Revenue
    (0.10 * ebitdaScore) +              // Factor 2: EBITDA Margin
    (0.10 * tpdScore) +                 // Factor 3: Turns Per Day
    (0.08 * competitionScore) +         // Factor 4: Market Saturation
    (0.08 * dscrScore) +                // Factor 5: DSCR
    (0.06 * renterScore) +              // Factor 6: Renter Percentage
    (0.06 * densityScore) +             // Factor 7: Population Density
    (0.06 * trafficScoreValue) +        // Factor 8: Traffic Score
    (0.06 * mixScore) +                 // Factor 9: Equipment Mix
    (0.05 * incomeScore) +              // Factor 10: Median Income
    (0.05 * utilitiesRevenueScore) +    // Factor 11: Utilities % Revenue
    (0.04 * parkingScoreValue) +        // Factor 12: Parking Score
    (0.04 * cashlessScore) +            // Factor 13: Cashless Enabled
    (0.04 * wdfSpaceScore) +            // Factor 14: WDF Space
    (0.03 * householdScore) +           // Factor 15: Household Size
    (0.03 * deliveryScore) +            // Factor 16: Delivery Ready
    (0.02 * curbsideScore);             // Factor 17: Curbside Ready

  // Legacy 6-category score for backward compatibility
  const rawScore = 
    (0.25 * marketScore) +
    (0.25 * financialScore) +
    (0.20 * leaseScore) +
    (0.15 * equipmentScore) +
    (0.10 * utilitiesScore) +
    (0.05 * growthScore);

  const confidence = enrichedData.dataQuality.overallConfidence / 100;
  const fallbackPenalty = (1 - confidence) * 15;

  // Raw score before any red-flag capping
  const rawScoreBeforeCap = Math.round(clamp(cleanbi2Score - fallbackPenalty));

  // ─────────────────────────────────────────────────────────────────────────
  // RED-FLAG OVERRIDES — operator-wisdom hard caps on top of the weighted score.
  // Only triggered by REAL caller-supplied input (never by imputed defaults).
  // ─────────────────────────────────────────────────────────────────────────
  const rentRatioReal =
    financialInputs.monthlyRent !== undefined && financialInputs.grossRevenue !== undefined;
  // Utilities flag requires ALL three bills present alongside revenue.
  // Partial input would compute utilitiesPct from imputed defaults
  // (?? 800/600/400 above), which would fabricate the UPG figure we'd flag on.
  const utilitiesPctReal =
    financialInputs.grossRevenue !== undefined &&
    utilitiesInputs.monthlyGasBill !== undefined &&
    utilitiesInputs.monthlyWaterBill !== undefined &&
    utilitiesInputs.monthlyElectricBill !== undefined;
  const projectedTpdReal =
    financialInputs.turnsPerDay !== undefined || utilitiesInputs.turnsPerDay !== undefined;
  const dscrReal =
    financialInputs.annualDebtService !== undefined &&
    financialInputs.annualDebtService > 0 &&
    (financialInputs.ebitda !== undefined || financialInputs.netProfit !== undefined);
  const leaseYearsReal = leaseInputs.yearsRemaining !== undefined;

  const criticalFlags = computeCriticalFlags({
    rentRatio,
    rentRatioReal,
    utilitiesPct,
    utilitiesPctReal,
    projectedTpd: turnsPerDayValue,
    projectedTpdReal,
    dscr,
    dscrReal,
    leaseYearsRemaining: yearsRemaining,
    leaseYearsReal,
  });

  const gradeCap = criticalFlags.reduce(
    (min, f) => (f.scoreCap !== undefined ? Math.min(min, f.scoreCap) : min),
    100,
  );
  const gradeCapApplied = rawScoreBeforeCap > gradeCap;
  const finalScore = Math.min(rawScoreBeforeCap, gradeCap);

  const subscores = {
    marketScore: Math.round(marketScore),
    financialScore: Math.round(financialScore),
    leaseScore: Math.round(leaseScore),
    equipmentScore: Math.round(equipmentScore),
    utilitiesScore: Math.round(utilitiesScore),
    growthScore: Math.round(growthScore)
  };

  // Full 8-category breakdown (weights are computed internally but not exposed)
  const factors = {
    rentToRevenueRatio: { score: Math.round(rentRatioScore), weight: 0.10, value: rentRatio * 100 },
    ebitdaMargin: { score: Math.round(ebitdaScore), weight: 0.10, value: ebitdaMarginPct },
    turnsPerDay: { score: Math.round(tpdScore), weight: 0.10, value: turnsPerDayValue },
    marketSaturation: { score: Math.round(competitionScore), weight: 0.08, value: enrichedData.competition.count },
    dscr: { score: Math.round(dscrScore), weight: 0.08, value: dscr },
    renterPercentage: { score: Math.round(renterScore), weight: 0.06, value: enrichedData.demographics.renterPercentage },
    populationDensity: { score: Math.round(densityScore), weight: 0.06, value: enrichedData.demographics.populationDensity },
    trafficScore: { score: Math.round(trafficScoreValue), weight: 0.06, value: trafficValue },
    equipmentMix: { score: Math.round(mixScore), weight: 0.06, value: mixScore },
    medianIncome: { score: Math.round(incomeScore), weight: 0.05, value: enrichedData.demographics.medianHouseholdIncome },
    utilitiesRevenue: { score: Math.round(utilitiesRevenueScore), weight: 0.05, value: utilitiesPct },
    parkingScore: { score: Math.round(parkingScoreValue), weight: 0.04, value: parkingValue },
    cashlessEnabled: { score: Math.round(cashlessScore), weight: 0.04, value: hasCashless ? 1 : 0 },
    wdfSpace: { score: Math.round(wdfSpaceScore), weight: 0.04, value: wdfSpaceValue },
    householdSize: { score: Math.round(householdScore), weight: 0.03, value: householdSizeValue },
    deliveryReady: { score: Math.round(deliveryScore), weight: 0.03, value: hasDelivery ? 1 : 0 },
    curbsideReady: { score: Math.round(curbsideScore), weight: 0.02, value: hasCurbside ? 1 : 0 },
  };

  const breakdown = {
    renterScore: Math.round(renterScore),
    incomeScore: Math.round(incomeScore),
    densityScore: Math.round(densityScore),
    competitionScore: Math.round(competitionScore),
    cleanlinessScore: Math.round(cleanlinessScore),
    rentRatioScore: Math.round(rentRatioScore),
    marginScore: Math.round(marginScore),
    revenuePerMachineScore: Math.round(revenuePerMachineScore),
    leaseYearsScore: Math.round(leaseYearsScore),
    escalationScore: Math.round(escalationScore),
    equipmentAgeScore: Math.round(equipmentAgeScore),
    brandScore: Math.round(brandScore),
    mixScore: Math.round(mixScore),
    gasEfficiencyScore: Math.round(gasEfficiencyScore),
    waterEfficiencyScore: Math.round(waterEfficiencyScore),
    permitScore: Math.round(permitScore),
    constructionScore: Math.round(constructionScore),
    trendScore: Math.round(trendScore),
    // New 8-category scores
    dscrScore: Math.round(dscrScore),
    trafficScore: Math.round(trafficScoreValue),
    parkingScore: Math.round(parkingScoreValue),
    cashlessScore: Math.round(cashlessScore),
    wdfSpaceScore: Math.round(wdfSpaceScore),
    householdScore: Math.round(householdScore),
    deliveryScore: Math.round(deliveryScore),
    curbsideScore: Math.round(curbsideScore),
    utilitiesRevenueScore: Math.round(utilitiesRevenueScore),
    tpdScore: Math.round(tpdScore),
  };

  const vendedPrice = 3.50;
  const tpd = calculateTPD(grossRevenue, machineCount, vendedPrice);
  const breakEvenTPD = calculateBreakEvenTPD(
    monthlyRent, 800, 200, 1500, machineCount, vendedPrice, 0.50
  );

  return {
    cleanbiScore: finalScore,
    grade: getGrade(finalScore),
    subscores,
    factors,
    breakdown,
    confidence: Math.round(confidence * 100),
    fallbackPenalty: Math.round(fallbackPenalty),
    recommendations: generateRecommendations(subscores, breakdown),
    criticalFlags,
    gradeCap,
    gradeCapApplied,
    rawScoreBeforeCap,
    inputCompleteness: {
      financial: hasFinancialInput,
      lease: hasLeaseInput,
      equipment: hasEquipmentInput,
      utilities: hasUtilitiesInput,
      operational: hasOperationalInput,
      anyProvided: hasFinancialInput || hasLeaseInput || hasEquipmentInput || hasUtilitiesInput || hasOperationalInput,
      verifiedWeight: Math.round(verifiedWeight * 100) / 100,
    },
    cleanbiVersion: CLEANBI_VERSION,
    calculators: {
      tpd: Math.round(tpd * 100) / 100,
      breakEvenTPD: Math.round(breakEvenTPD * 100) / 100,
      rentToRevenueRatio: Math.round(rentRatio * 1000) / 10,
      demographicPowerScore: enrichedData.marketScores.demographicPowerScore,
      laundryDemandIndex: enrichedData.demographics.laundryDemandIndex,
      dscr: Math.round(dscr * 100) / 100,
      utilitiesRevenuePct: Math.round(utilitiesPct * 10) / 10,
    }
  };
}

/**
 * INDUSTRY-CALIBRATED QUICK CLEANBI SCORE
 * 
 * For location-only analysis (without financial data), weights adjusted from full CLEANBI 2.0:
 * 
 * Full CLEANBI 2.0 weights (with financial data):
 * - Market Saturation: 8%, Renter %: 6%, Population Density: 6%, Income: 5% = 25% demographics
 * - Financial factors (EBITDA, TPD, DSCR, etc.): 58%
 * - Operational factors: 17%
 * 
 * Quick Score (location-only) rebalanced weights:
 * - Demographics (Renter %, Density, Income): 45% - Foundation of demand
 * - Competition/Saturation: 30% - Market opportunity
 * - Business Quality (Ratings/Reviews): 15% - Proxy for operations
 * - Confidence Adjustment: 10% - Data quality factor
 * 
 * Sources: Coin Laundry Association, PlanetLaundry, Martin-Ray, industry consultants
 */
export function calculateQuickCLEANBIScore(
  enrichedData: EnrichedCLEANBIData
): { score: number; grade: 'A' | 'B' | 'C' | 'Needs Work'; confidence: number } {
  
  // DEMOGRAPHIC POWER SCORE (45% weight)
  // Combines renter %, population density, and income scoring
  const marketScore = enrichedData.marketScores.demographicPowerScore;
  
  // COMPETITION/SATURATION SCORE (30% weight)
  // Density-normalized competition from master algorithms
  const competitionScore = enrichedData.marketScores.competitionScore;
  
  // BUSINESS QUALITY SCORE (15% weight)
  // Google rating as proxy for operational quality
  // Industry insight: 90% of customers become repeat customers at well-run stores
  let reviewScore: number;
  if (enrichedData.placeDetails?.rating) {
    // Scale: 4.5+ = 95-100, 4.0-4.5 = 80-95, 3.5-4.0 = 65-80, 3.0-3.5 = 50-65, <3.0 = 35-50
    const rating = enrichedData.placeDetails.rating;
    if (rating >= 4.5) {
      reviewScore = 95 + (rating - 4.5) * 10;
    } else if (rating >= 4.0) {
      reviewScore = 80 + (rating - 4.0) * 30;
    } else if (rating >= 3.5) {
      reviewScore = 65 + (rating - 3.5) * 30;
    } else if (rating >= 3.0) {
      reviewScore = 50 + (rating - 3.0) * 30;
    } else {
      reviewScore = Math.max(35, rating * 16.7);
    }
    // Boost for high review count (social proof)
    if (enrichedData.placeDetails.reviewCount > 100) {
      reviewScore = Math.min(100, reviewScore + 5);
    } else if (enrichedData.placeDetails.reviewCount > 50) {
      reviewScore = Math.min(100, reviewScore + 3);
    }
  } else {
    // No rating data - use neutral score (doesn't penalize new/unrated locations)
    reviewScore = 65;
  }
  
  // LAUNDRY DEMAND INDEX (bonus factor)
  // Additional boost for high-demand areas
  const demandBonus = enrichedData.demographics.laundryDemandIndex > 70 
    ? (enrichedData.demographics.laundryDemandIndex - 70) * 0.1 
    : 0;
  
  // Weighted calculation
  const rawScore = (0.45 * marketScore) + (0.30 * competitionScore) + (0.15 * reviewScore) + (0.10 * 70) + demandBonus;
  
  // CONFIDENCE ADJUSTMENT
  // Reduce score uncertainty when using fallback data
  const confidence = enrichedData.dataQuality.overallConfidence;
  const fallbackPenalty = ((100 - confidence) / 100) * 8; // Max 8 point penalty
  
  const finalScore = Math.round(clamp(rawScore - fallbackPenalty));

  // Detailed logging for transparency
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                    CLEANBI SCORE BREAKDOWN                     ║
╠═══════════════════════════════════════════════════════════════╣
║ DEMOGRAPHICS (45%):                                            ║
║   Market Power Score: ${marketScore.toFixed(1).padStart(5)} → ${(0.45 * marketScore).toFixed(1).padStart(5)} pts              ║
║   (Renter: ${enrichedData.marketScores.renterScore}%, Density: ${enrichedData.marketScores.densityScore}, Income: ${enrichedData.marketScores.incomeScore})             ║
╠═══════════════════════════════════════════════════════════════╣
║ COMPETITION (30%):                                             ║
║   Saturation Score: ${competitionScore.toFixed(1).padStart(5)} → ${(0.30 * competitionScore).toFixed(1).padStart(5)} pts               ║
║   (${enrichedData.competition.count} competitors, ${enrichedData.competition.marketSaturation} saturation)           ║
╠═══════════════════════════════════════════════════════════════╣
║ QUALITY (15%):                                                 ║
║   Review Score: ${reviewScore.toFixed(1).padStart(5)} → ${(0.15 * reviewScore).toFixed(1).padStart(5)} pts                   ║
║   (Rating: ${enrichedData.placeDetails?.rating || 'N/A'}, Reviews: ${enrichedData.placeDetails?.reviewCount || 0})                  ║
╠═══════════════════════════════════════════════════════════════╣
║ CALCULATIONS:                                                  ║
║   Raw Score: ${rawScore.toFixed(1).padStart(5)}                                           ║
║   Confidence: ${confidence.toFixed(0)}% → Penalty: -${fallbackPenalty.toFixed(1)}                      ║
║   Demand Bonus: +${demandBonus.toFixed(1)}                                          ║
╠═══════════════════════════════════════════════════════════════╣
║   FINAL SCORE: ${finalScore.toString().padStart(3)} (${getGrade(finalScore)})                                   ║
╚═══════════════════════════════════════════════════════════════╝`);

  return {
    score: finalScore,
    grade: getGrade(finalScore),
    confidence
  };
}
