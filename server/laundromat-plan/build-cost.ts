/**
 * Deterministic build-cost roll-up + 3-year projection for the New Build Plan.
 *
 * Mirrors the math the /laundromat-planner wizard already does on the
 * client (so the PDF and the on-screen total tie out exactly), centralized
 * here so the generator + PDF builder don't re-derive it.
 *
 * Pure function, no side effects, no AI.
 */

import type {
  PlanInput,
  BuildCostBreakdown,
  ProjectionRow,
} from "./types";

const CONTINGENCY_PCT = 0.15;

/** Industry blended turns-per-day (TPD) benchmarks. Source: Coin Laundry
 *  Association 2024 operator benchmark survey, blended washer + dryer. */
const BLENDED_WASHER_TPD = 5.0;
const BLENDED_DRYER_TPD = 4.0;
const OPERATING_DAYS_PER_YEAR = 360;

/** YoY revenue growth assumption used for the 3-year projection. Conservative
 *  industry default for a new-build ramp (Y1 partial → Y3 stabilized). */
const REVENUE_RAMP = { y1: 0.65, y2: 0.90, y3: 1.0 };

export function computeBuildCost(input: PlanInput): BuildCostBreakdown {
  const equipmentTotal = input.equipment.reduce(
    (sum, e) => sum + (e.costEach ?? 0) * e.quantity,
    0,
  );
  const buildOut = Math.round(input.sqFt * input.buildOutPerSqFt);
  const plumbingElectrical = input.plumbingElectrical;
  const permits = input.permits;
  const signage = input.signage;
  const securityDeposit = input.securityDeposit;
  const workingCapital = input.monthlyOpex * input.workingCapitalMonths;
  const realEstate = input.propertyType === "own" ? (input.purchasePrice ?? 0) : 0;

  const hardCosts = equipmentTotal + buildOut + plumbingElectrical;
  const softCosts = permits + signage + securityDeposit;
  const contingency = Math.round((hardCosts + softCosts) * CONTINGENCY_PCT);

  const totalInvestment =
    hardCosts + softCosts + workingCapital + contingency + realEstate;

  return {
    equipmentTotal,
    buildOut,
    plumbingElectrical,
    permits,
    signage,
    securityDeposit,
    workingCapital,
    contingency,
    realEstate,
    totalInvestment,
  };
}

/**
 * 3-year revenue + NOI projection. Revenue = washer cycles × avg vend price,
 * plus a dryer pricing assumption (vendPrice × 0.65 typical) plus optional
 * WDF (wash-dry-fold) line.
 *
 * Y1 ramps to 65% of stabilized, Y2 to 90%, Y3 stabilized. Conservative for
 * a new build with no existing customer base.
 */
export function computeProjection(
  input: PlanInput,
  washerCount: number,
  dryerCount: number,
): ProjectionRow[] {
  // Stabilized annual revenue
  const washerCycles = washerCount * BLENDED_WASHER_TPD * OPERATING_DAYS_PER_YEAR;
  const dryerCycles = dryerCount * BLENDED_DRYER_TPD * OPERATING_DAYS_PER_YEAR;
  const dryerAvgVend = input.avgVendPrice * 0.65; // dryers price ~65% of washers
  const selfServeRevenue = washerCycles * input.avgVendPrice + dryerCycles * dryerAvgVend;
  const wdfRevenue = input.includeWdf
    ? (input.wdfLbsPerDay ?? 0) * (input.wdfPricePerLb ?? 0) * OPERATING_DAYS_PER_YEAR
    : 0;
  const stabilizedRevenue = selfServeRevenue + wdfRevenue;
  // OPEX from the wizard input is monthly; annualize.
  const annualOpex = input.monthlyOpex * 12;

  const ramps = [REVENUE_RAMP.y1, REVENUE_RAMP.y2, REVENUE_RAMP.y3];
  let cumulativeCashFlow = 0;
  return ramps.map((ramp, idx) => {
    const revenue = Math.round(stabilizedRevenue * ramp);
    // OPEX scales with revenue but not 1:1 — fixed ~70%, variable ~30%.
    const opex = Math.round(annualOpex * (0.70 + 0.30 * ramp));
    const noi = revenue - opex;
    cumulativeCashFlow += noi;
    return { year: idx + 1, revenue, opex, noi, cumulativeCashFlow };
  });
}
