/**
 * Run-My-Laundromat Simulator — Engine v2 ("deadly accurate").
 *
 * Single export: runSimulation(input) → SimulationResult.
 *
 * Determinism: byte-identical re-runs given identical input. No wall-clock,
 * no Date.now(). PRNG seeded from input via Mulberry32.
 *
 * Two-engine model: v1 inputs (avgVendPrice + monthlyOpex only) still produce
 * a clean simple result. v2 inputs unlock per-machine pricing, broken-out
 * COGS/OPEX, WDF, B2B contracts, working capital, real estate, and DCF IRR.
 */

import type {
  CashFlowYear,
  CitedNumber,
  EquipmentSchedule,
  EquipmentScheduleMachine,
  EquipmentScheduleYear,
  MachineFootprint,
  OperatingMode,
  OptimizerScenario,
  Region,
  SimMachine,
  SimulationInput,
  SimulationResult,
  WeeklyFrame,
  YearTotals,
} from "./types";
import {
  findClosestByCapacity,
  lookupByBrandModel,
  MACRS_7YR_HALF_YEAR,
  resolveMachine,
  weeklyBreakdownProbability,
} from "./equipment-catalog";

// ─────────────────────────────────────────────────────────────────────────────
// PRNG — Mulberry32 (32-bit, fast, deterministic)
// ─────────────────────────────────────────────────────────────────────────────
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFromInput(input: SimulationInput): number {
  // FNV-1a 32-bit hash over a stable string projection of input.
  // Include enough fields that materially different scenarios diverge in random path.
  const str = JSON.stringify({
    a: input.addressLabel,
    s: input.sqFt,
    c: input.cleanbiScore,
    m: input.machines.map((x) => `${x.kind}-${x.capacityLb}-${x.ageYears}-${x.vendPrice ?? ""}`),
    v: input.avgVendPrice,
    mode: input.operatingMode ?? "",
    region: input.region ?? "",
    wdf: input.wdfLbsPerDay ?? 0,
    k: (input.contracts ?? []).map((c) => `${c.monthlyLbs}-${c.netTermsDays}`).join(","),
    re: input.realEstateValue ?? 0,
    ds: input.annualDebtService,
    inv: input.totalInvestment,
  });
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// ─────────────────────────────────────────────────────────────────────────────
// Regional cost adjusters — drive utility burn realism
// ─────────────────────────────────────────────────────────────────────────────
const REGION_ADJUSTERS: Record<
  Region,
  { water: number; gas: number; electric: number; sewerSurcharge: number }
> = {
  northeast: { water: 1.35, gas: 1.10, electric: 1.40, sewerSurcharge: 1.25 },
  southeast: { water: 0.85, gas: 0.85, electric: 0.95, sewerSurcharge: 0.85 },
  midwest:   { water: 0.95, gas: 0.95, electric: 1.00, sewerSurcharge: 1.00 },
  southwest: { water: 1.25, gas: 0.85, electric: 1.10, sewerSurcharge: 1.05 },
  west:      { water: 1.40, gas: 1.05, electric: 1.30, sewerSurcharge: 1.30 },
  pacific:   { water: 1.50, gas: 1.10, electric: 1.50, sewerSurcharge: 1.40 },
};

// Base utility prices (US national midpoints, 2025)
const WATER_USD_PER_GAL = 0.012; // includes sewer base
const GAS_USD_PER_THERM = 1.10;
const ELEC_USD_PER_KWH = 0.14;

function washerCycleUtilityCost(capLb: number, region: Region): number {
  const gallons = capLb * 1.05;          // ~1 gal/lb high-eff
  const therms = capLb * 0.012;          // hot-water heat for warm cycle
  const kwh = 0.18 + capLb * 0.005;      // motor + controls
  const r = REGION_ADJUSTERS[region];
  return (
    gallons * WATER_USD_PER_GAL * r.water * r.sewerSurcharge +
    therms * GAS_USD_PER_THERM * r.gas +
    kwh * ELEC_USD_PER_KWH * r.electric
  );
}

function dryerCycleUtilityCost(
  capLb: number,
  cycleMin: number,
  region: Region,
): number {
  // 28k BTU/hr nominal for a 30lb dryer; scale linearly with capacity & time
  const therms = (capLb / 30) * 0.30 * (cycleMin / 30);
  const kwh = 0.06 * (cycleMin / 30);
  const r = REGION_ADJUSTERS[region];
  return therms * GAS_USD_PER_THERM * r.gas + kwh * ELEC_USD_PER_KWH * r.electric;
}

// ─────────────────────────────────────────────────────────────────────────────
// Per-machine replacement value (for equipment basis fallback)
// ─────────────────────────────────────────────────────────────────────────────
function machineReplacementValue(m: SimMachine): number {
  // Rough new-equipment price by capacity
  if (m.kind === "washer") {
    if (m.capacityLb >= 80) return 18000;
    if (m.capacityLb >= 60) return 14000;
    if (m.capacityLb >= 40) return 10000;
    if (m.capacityLb >= 30) return 7500;
    return 5500;
  }
  // dryer (typically stack)
  if (m.capacityLb >= 75) return 12000;
  if (m.capacityLb >= 50) return 8500;
  if (m.capacityLb >= 30) return 6000;
  return 4500;
}

// ─────────────────────────────────────────────────────────────────────────────
// Demand model — CLEANBI-driven daily customers, capped by installed capacity
// ─────────────────────────────────────────────────────────────────────────────
function baseDailyCustomersForScore(score: number, sqFt: number): number {
  // CLEANBI 0-100 → curve. 50=median ~110/day for a 2k store; scales with sqft.
  const scoreFactor = 0.4 + (score / 100) * 1.2; // 0.4..1.6
  const sizeFactor = Math.sqrt(sqFt / 2000);     // diminishing returns w/ size
  return Math.max(20, 110 * scoreFactor * sizeFactor);
}

// Hourly demand curve (sums to 1.0)
const HOURLY_CURVE = [
  0.005, 0.003, 0.002, 0.002, 0.005, 0.015, // 0-5
  0.030, 0.055, 0.070, 0.075, 0.072, 0.068, // 6-11
  0.062, 0.055, 0.050, 0.048, 0.052, 0.060, // 12-17
  0.075, 0.080, 0.065, 0.040, 0.022, 0.012, // 18-23
];
const HOURLY_SUM = HOURLY_CURVE.reduce((a, b) => a + b, 0);
const HOURLY_NORM = HOURLY_CURVE.map((v) => v / HOURLY_SUM);

// ─────────────────────────────────────────────────────────────────────────────
// IRR (Newton-Raphson)
// ─────────────────────────────────────────────────────────────────────────────
function npv(rate: number, cashflows: number[]): number {
  let total = 0;
  for (let t = 0; t < cashflows.length; t++) {
    total += cashflows[t] / Math.pow(1 + rate, t);
  }
  return total;
}

function irr(cashflows: number[]): number {
  // Robust IRR via bisection — always converges if a root exists in [-99%, 500%].
  // Returns capped sentinel when no real root exists (deal makes no economic sense).
  if (cashflows.length < 2) return 0;
  const hasNeg = cashflows.some((c) => c < 0);
  const hasPos = cashflows.some((c) => c > 0);
  if (!hasNeg || !hasPos) return 0;

  const lo = -0.99;
  const hi = 5.0;
  const npvLo = npv(lo, cashflows);
  const npvHi = npv(hi, cashflows);

  // Same sign on both ends → no root in the searchable band.
  // Conventionally: cumulative sum < 0 → return floor (-0.99); else return ceiling.
  if (Math.sign(npvLo) === Math.sign(npvHi)) {
    const sum = cashflows.reduce((a, b) => a + b, 0);
    return sum < 0 ? -0.99 : hi;
  }

  // Bisection
  let a = lo;
  let b = hi;
  let fa = npvLo;
  for (let i = 0; i < 120; i++) {
    const m = (a + b) / 2;
    const fm = npv(m, cashflows);
    if (Math.abs(fm) < 1 || (b - a) < 1e-7) return m;
    if (Math.sign(fm) === Math.sign(fa)) {
      a = m;
      fa = fm;
    } else {
      b = m;
    }
  }
  return (a + b) / 2;
}

/** Clamp IRR display to a sensible band so UI never shows e.g. 500%. */
function clampIrrPct(p: number): number {
  if (!Number.isFinite(p)) return 0;
  if (p > 99.9) return 99.9;
  if (p < -99.9) return -99.9;
  return p;
}

// ─────────────────────────────────────────────────────────────────────────────
// Engine
// ─────────────────────────────────────────────────────────────────────────────
export function runSimulation(input: SimulationInput): SimulationResult {
  const seed = seedFromInput(input);
  const rand = mulberry32(seed);

  const mode: OperatingMode = input.operatingMode ?? "self-serve";
  const region: Region = input.region ?? "midwest";
  const dryerPricePerMin = input.dryerPricePerMin ?? 0.04;
  const avgDryCycleMin = input.avgDryCycleMin ?? 30;

  const washers = input.machines.filter((m) => m.kind === "washer");
  const dryers = input.machines.filter((m) => m.kind === "dryer");

  // ─── DEMAND: CLEANBI × capacity ceiling ─────────────────────────────────
  const cleanbiDaily = baseDailyCustomersForScore(input.cleanbiScore, input.sqFt);
  // Each washer can run ~7 cycles/day at full util, dryer ~8.
  // A "customer" averages ~1.4 wash cycles + 1.6 dry cycles.
  const washerDailyCapacity = washers.length * 7;
  const dryerDailyCapacity = dryers.length * 8;
  const utilCeiling =
    mode === "opl" ? 0.85 :
    mode === "full-service" ? 0.78 :
    mode === "hybrid" ? 0.72 : 0.65;
  const capacityDaily = Math.min(
    washerDailyCapacity / 1.4,
    dryerDailyCapacity / 1.6,
  ) * utilCeiling;
  const baseDailyCustomers = Math.max(
    15,
    Math.min(cleanbiDaily, capacityDaily),
  );

  // ─── REVENUE PER CUSTOMER ─────────────────────────────────
  const washerAvgVend = washers.length > 0
    ? washers.reduce((s, m) => s + (m.vendPrice ?? input.avgVendPrice), 0) / washers.length
    : input.avgVendPrice;
  const dryerAvgVend = dryers.length > 0
    ? dryers.reduce((s, m) => s + (m.vendPrice ?? dryerPricePerMin * avgDryCycleMin), 0) / dryers.length
    : dryerPricePerMin * avgDryCycleMin;
  // Customer mix: 1.4 washer cycles + 1.6 dryer cycles avg
  const revPerCustomer = washerAvgVend * 1.4 + dryerAvgVend * 1.6;

  // ─── 52-WEEK FRAME LOOP ─────────────────────────────────
  const frames: WeeklyFrame[] = [];
  let cumRevenue = 0;
  let totalCustomers = 0;
  let totalCycles = 0;
  let totalBreakdowns = 0;
  let totalDowntimeMin = 0;
  let totalRepairCost = 0;
  let totalUtilityCogs = 0;

  // Seasonality: small +/-12% sine over the year
  for (let week = 1; week <= 52; week++) {
    const seasonal = 1 + 0.12 * Math.sin(((week - 1) / 52) * Math.PI * 2 - Math.PI / 2);
    // Random week-on-week noise
    const noise = 0.9 + rand() * 0.2;
    const dailyCustomers = baseDailyCustomers * seasonal * noise;
    const weekCustomers = Math.round(dailyCustomers * 7);
    const weekCycles = Math.round(weekCustomers * 3.0);
    const weekRevenue = weekCustomers * revPerCustomer;

    // Utility COGS this week (cycle-driven, exact physics)
    const washerCyclesThisWeek = weekCustomers * 1.4;
    const dryerCyclesThisWeek = weekCustomers * 1.6;
    const avgWasherCap = washers.length > 0
      ? washers.reduce((s, m) => s + m.capacityLb, 0) / washers.length
      : 30;
    const avgDryerCap = dryers.length > 0
      ? dryers.reduce((s, m) => s + m.capacityLb, 0) / dryers.length
      : 30;
    const weekUtilityCogs =
      washerCyclesThisWeek * washerCycleUtilityCost(avgWasherCap, region) +
      dryerCyclesThisWeek * dryerCycleUtilityCost(avgDryerCap, avgDryCycleMin, region);
    totalUtilityCogs += weekUtilityCogs;

    // Breakdowns: probability scales with age relative to the machine's
    // catalog-derived useful life. A 10-yr Speed Queen SC30 (18-yr lifespan)
    // fails far less than a 10-yr generic 30lb (12-yr fallback lifespan).
    const machinesInRepair: string[] = [];
    let weekBreakdowns = 0;
    for (const m of input.machines) {
      const cat = resolveMachine(m.brand, m.model, m.kind, m.capacityLb);
      const lifespan = cat?.avgLifespanYears ?? 12;
      const p = weeklyBreakdownProbability(m.ageYears, lifespan);
      if (rand() < p) {
        weekBreakdowns++;
        machinesInRepair.push(m.id);
        // Repair cost scales with capacity AND with how late in life it is
        const lifeRatio = m.ageYears / Math.max(8, lifespan);
        const repair = 200 + m.capacityLb * 12 + rand() * 250 + lifeRatio * 150;
        totalRepairCost += repair;
        totalDowntimeMin += 60 + Math.round(rand() * 240);
      }
    }
    totalBreakdowns += weekBreakdowns;

    const machineActivity: Record<string, number> = {};
    for (const m of input.machines) {
      // Activity = base utilization with slight per-machine jitter; in repair = 0
      if (machinesInRepair.includes(m.id)) {
        machineActivity[m.id] = 0;
      } else {
        const baseUtil = utilCeiling * seasonal * (0.85 + rand() * 0.3);
        machineActivity[m.id] = Math.max(0, Math.min(1, baseUtil));
      }
    }

    cumRevenue += weekRevenue;
    totalCustomers += weekCustomers;
    totalCycles += weekCycles;

    frames.push({
      week,
      dayOfYear: week * 7,
      cumRevenue,
      weekRevenue,
      weekCustomers,
      weekBreakdowns,
      machineActivity,
      machinesInRepair,
    });
  }

  // ─── TOP-LINE ─────────────────────────────────
  const vendRevenue = cumRevenue;

  const wdfDaysPerYear = input.wdfDaysPerYear ?? 360;
  const wdfRevPerLb = input.wdfRevPerLb ?? 1.85;
  const wdfRevenue =
    (input.wdfLbsPerDay ?? 0) > 0
      ? (input.wdfLbsPerDay ?? 0) * wdfRevPerLb * wdfDaysPerYear
      : 0;

  const contractRevenue = (input.contracts ?? []).reduce(
    (s, c) => s + c.monthlyRevenue * 12,
    0,
  );
  const contractMonthlyLbs = (input.contracts ?? []).reduce(
    (s, c) => s + c.monthlyLbs,
    0,
  );

  const revenue = vendRevenue + wdfRevenue + contractRevenue;

  // ─── COGS BREAKDOWN ─────────────────────────────────
  // Commercial utility cost (WDF + contracts). Industrial OPL runs heavier
  // (continuous-batch tunnels + steam ironers) than soft-load WDF.
  // Benchmarks: WDF ~$0.025/lb; full-service ~$0.035/lb; OPL plants $0.045-0.06/lb.
  const commercialLbsAnnual = (input.wdfLbsPerDay ?? 0) * wdfDaysPerYear + contractMonthlyLbs * 12;
  const commercialUtilityRate =
    mode === "opl" ? 0.052 :
    mode === "full-service" ? 0.034 :
    mode === "hybrid" ? 0.026 : 0.022;
  const commercialUtilityCost = commercialLbsAnnual * commercialUtilityRate *
    ((REGION_ADJUSTERS[region].water + REGION_ADJUSTERS[region].gas) / 2);
  const utilitiesCost = totalUtilityCogs + commercialUtilityCost;

  // Supplies: detergent, softener, bags, hangers — % of revenue, mode-adjusted
  const suppliesRate =
    mode === "opl" ? 0.06 :
    mode === "full-service" ? 0.055 :
    mode === "hybrid" ? 0.04 : 0.025;
  const suppliesCost = revenue * suppliesRate;

  // BOD/TSS environmental surcharge — only on commercial pounds water cost
  const bodPct = input.environmentalBodSurchargePct ?? 0;
  const bodSurchargeCost = commercialLbsAnnual * commercialUtilityRate * bodPct;

  const cogs = utilitiesCost + suppliesCost + bodSurchargeCost;

  // ─── OPEX BREAKDOWN ─────────────────────────────────
  let rentCost: number;
  let laborCost: number;
  let insuranceCost: number;
  let cardProcessingCost: number;
  let otherOpexCost: number;
  let opex: number;

  const hasV2Opex =
    input.rentPerSqFtAnnual !== undefined ||
    input.ftes !== undefined ||
    input.hourlyWage !== undefined ||
    input.insuranceAnnual !== undefined ||
    input.cardProcessingPct !== undefined ||
    input.cardSharePct !== undefined ||
    input.otherOpexAnnual !== undefined;

  if (hasV2Opex) {
    rentCost = (input.rentPerSqFtAnnual ?? 18) * input.sqFt;
    const ftes = input.ftes ?? (
      mode === "opl" ? 4 :
      mode === "full-service" ? 2.5 :
      mode === "hybrid" ? 1.2 : 0.4
    );
    const wage = input.hourlyWage ?? 16;
    // Owner-operator mode: 1 FTE is the owner working in the store at $0
    // labor cost. The "donated" labor is tracked separately for SDE rollup.
    const fteCostable = input.ownerOperator && ftes >= 1 ? Math.max(0, ftes - 1) : ftes;
    laborCost = fteCostable * wage * 2080 * 1.18; // 18% loaded for taxes/benefits
    insuranceCost = input.insuranceAnnual ?? Math.max(2400, input.sqFt * 1.4);
    const cardPct = input.cardProcessingPct ?? 0.029;
    const cardShare = input.cardSharePct ?? (mode === "self-serve" ? 0.45 : 0.85);
    cardProcessingCost = revenue * cardShare * cardPct;
    otherOpexCost = input.otherOpexAnnual ?? Math.max(3600, input.sqFt * 0.6);
    opex = rentCost + laborCost + insuranceCost + cardProcessingCost + otherOpexCost;
  } else {
    // v1 fallback — single line item.
    opex = (input.monthlyOpex ?? 0) * 12;
    // Best-effort allocation for display (won't be totally accurate, but reasonable)
    rentCost = opex * 0.35;
    laborCost = opex * 0.30;
    insuranceCost = opex * 0.05;
    cardProcessingCost = revenue * 0.45 * 0.029;
    otherOpexCost = opex - rentCost - laborCost - insuranceCost - cardProcessingCost;
    if (otherOpexCost < 0) otherOpexCost = 0;
  }

  // Add repairs to opex
  opex += totalRepairCost;

  // ─── PROFITABILITY ─────────────────────────────────
  const ebitda = revenue - cogs - opex;
  const noi = ebitda; // engine treats EBITDA as NOI (pre-debt, pre-tax, pre-D&A)

  // ─── OWNER-OPERATOR ADD-BACK / SDE ─────────────────────────────────
  // SDE = NOI + the labor the owner is donating (1 FTE worth). Only meaningful
  // when input.ownerOperator is true; otherwise both fields stay undefined.
  let ownerLaborAddback: number | undefined;
  let sde: number | undefined;
  if (input.ownerOperator && hasV2Opex) {
    const ftesForAddback = input.ftes ?? (
      mode === "opl" ? 4 :
      mode === "full-service" ? 2.5 :
      mode === "hybrid" ? 1.2 : 0.4
    );
    const wageForAddback = input.hourlyWage ?? 16;
    // Cap add-back at 1 FTE — the owner can't donate more than one person's labor.
    const donatedFte = Math.min(1, ftesForAddback);
    ownerLaborAddback = Math.round(donatedFte * wageForAddback * 2080 * 1.18);
    sde = Math.round(noi + ownerLaborAddback);
  } else if (input.ownerOperator) {
    // v1 fallback (monthlyOpex only): no FTE info, estimate at 1 FTE × $16 loaded
    ownerLaborAddback = Math.round(1 * 16 * 2080 * 1.18);
    sde = Math.round(noi + ownerLaborAddback);
  }

  // ─── WORKING CAPITAL COST ─────────────────────────────────
  // DSO: prefer revenue-weighted average from per-contract netTermsDays; only fall
  // back to flat input.daysSalesOutstanding (or 35 if contracts exist with no terms).
  const contracts = input.contracts ?? [];
  let contractDso = 0;
  if (contracts.length > 0) {
    const totalContractRev = contracts.reduce((s, c) => s + c.monthlyRevenue, 0);
    if (totalContractRev > 0) {
      contractDso = contracts.reduce(
        (s, c) => s + c.netTermsDays * (c.monthlyRevenue / totalContractRev),
        0,
      );
    }
  }
  const dso = input.daysSalesOutstanding ?? (contractDso > 0 ? contractDso : 0);
  const wcApr = input.workingCapitalAprPct ?? 0.085;
  // Contract AR floats on weighted contract terms; vend is cash-immediate.
  // WDF: walk-in retail is cash on pickup (no float); only count it if user
  // explicitly set a non-zero DSO indicating they invoice WDF customers.
  const contractAr = contractRevenue * (contractDso / 365);
  const wdfAr = input.daysSalesOutstanding && input.daysSalesOutstanding > 0
    ? wdfRevenue * (input.daysSalesOutstanding / 365)
    : 0;
  const arBalance = contractAr + wdfAr;
  const workingCapitalCost = arBalance * wcApr;

  // ─── EQUIPMENT SCHEDULE (Vault-backed) ─────────────────────────────
  const equipmentSchedule = buildEquipmentSchedule(input.machines);

  // ─── DEPRECIATION ─────────────────────────────────
  // Prefer Vault-derived basis; fall back to manual override or per-capacity heuristic
  const equipmentBasis = input.equipmentBasis ??
    (equipmentSchedule.totalBasisNew > 0
      ? equipmentSchedule.totalBasisNew
      : input.machines.reduce((s, m) => s + machineReplacementValue(m), 0));
  const equipmentDepreciation = equipmentBasis / 7; // 7-yr MACRS straight-line proxy

  const realEstateValue = input.ownsRealEstate ? (input.realEstateValue ?? 0) : 0;
  const buildingValue = input.ownsRealEstate
    ? (input.buildingValue ?? realEstateValue * 0.8)
    : 0;
  const buildingDepreciation = buildingValue / 39; // 39-yr commercial straight-line
  const buildingAppreciation = realEstateValue * (input.buildingAppreciationPct ?? 0.03);

  // ─── DSCR / PAYBACK / CASH-ON-CASH ─────────────────────────────────
  const dscr = input.annualDebtService > 0 ? noi / input.annualDebtService : 0;
  const annualCashFlow = noi - input.annualDebtService - workingCapitalCost;
  const paybackYears = annualCashFlow > 0
    ? Math.round((input.totalInvestment / annualCashFlow) * 10) / 10
    : 0;
  const cashOnCashPct = input.totalInvestment > 0
    ? Math.round((annualCashFlow / input.totalInvestment) * 1000) / 10
    : 0;

  // ─── 10-YR DCF + IRR ─────────────────────────────────
  // Conservative growth: revenue +2%/yr, opex +3%/yr, supplies/utilities track revenue.
  // Real-estate appreciation is NON-CASH — it only realizes at exit, so it lives
  // in terminal value (NOT in annual FCF). Including it in both was double-counting.
  // Tax wiring: when the user supplies an effective rate, compute book tax
  // as max(0, (EBITDA − depreciation) × rate) per year and subtract from
  // free cash flow. Depreciation shield uses the same equipment basis that
  // feeds yearTotals.equipmentDepreciation. Default 0% keeps back-compat.
  // effectiveTaxRatePct is a FRACTION (0..0.55) per the zod schema in
  // server/routes/simulator.ts. Do NOT divide by 100 — a value of 0.25
  // means a 25% effective tax rate. Capped at 45% defensively.
  const taxRate = Math.max(0, Math.min(0.45, input.effectiveTaxRatePct ?? 0));
  const annualDepreciationShield = equipmentDepreciation + buildingDepreciation;
  const cashFlows: CashFlowYear[] = [];
  let yrRevenue = revenue;
  let yrOpex = opex - totalRepairCost; // strip repairs (we'll model breakdowns separately)
  let yrCogs = cogs;
  let yrEbitda = 0;
  for (let yr = 1; yr <= 10; yr++) {
    yrRevenue *= 1.02;
    yrOpex *= 1.03;
    yrCogs *= 1.025;
    const yrRepair = totalRepairCost * Math.pow(1.04, yr); // repairs grow w/ age
    const yrEbitdaIter = yrRevenue - yrCogs - yrOpex - yrRepair;
    yrEbitda = yrEbitdaIter;
    const yrTaxableIncome = Math.max(0, yrEbitdaIter - annualDepreciationShield);
    const yrTax = yrTaxableIncome * taxRate;
    const yrFcf = yrEbitdaIter - input.annualDebtService - workingCapitalCost - yrTax;
    cashFlows.push({
      year: yr,
      revenue: Math.round(yrRevenue),
      noi: Math.round(yrEbitdaIter),
      freeCashFlow: Math.round(yrFcf),
    });
  }
  // Year-1 income tax (for yearTotals display + UI taxExpense surfacing).
  const year1TaxableIncome = Math.max(0, ebitda - annualDepreciationShield);
  const year1TaxExpense = year1TaxableIncome * taxRate;
  // Terminal value: 5x trailing EBITDA + appreciated real estate (sale proceeds at exit).
  const terminalRealEstate = input.ownsRealEstate
    ? realEstateValue * Math.pow(1 + (input.buildingAppreciationPct ?? 0.03), 10)
    : 0;
  const terminalValue = Math.round(yrEbitda * 5 + terminalRealEstate);

  // DCF cash flow array: [-investment, fcf1, fcf2, ..., fcf10 + terminal]
  const dcfArr = [-input.totalInvestment];
  for (let i = 0; i < cashFlows.length; i++) {
    const cf = cashFlows[i].freeCashFlow + (i === cashFlows.length - 1 ? terminalValue : 0);
    dcfArr.push(cf);
  }
  const dcfIrrRaw = irr(dcfArr);
  const dcfIrrPct = clampIrrPct(Math.round(dcfIrrRaw * 1000) / 10);

  // ─── YEAR TOTALS ─────────────────────────────────
  const yearTotals: YearTotals = {
    revenue: Math.round(revenue),
    vendRevenue: Math.round(vendRevenue),
    wdfRevenue: Math.round(wdfRevenue),
    contractRevenue: Math.round(contractRevenue),
    cogs: Math.round(cogs),
    utilitiesCost: Math.round(utilitiesCost),
    suppliesCost: Math.round(suppliesCost),
    bodSurchargeCost: Math.round(bodSurchargeCost),
    opex: Math.round(opex),
    rentCost: Math.round(rentCost),
    laborCost: Math.round(laborCost),
    insuranceCost: Math.round(insuranceCost),
    cardProcessingCost: Math.round(cardProcessingCost),
    otherOpexCost: Math.round(otherOpexCost),
    ebitda: Math.round(ebitda),
    noi: Math.round(noi),
    workingCapitalCost: Math.round(workingCapitalCost),
    equipmentDepreciation: Math.round(equipmentDepreciation),
    buildingDepreciation: Math.round(buildingDepreciation),
    buildingAppreciation: Math.round(buildingAppreciation),
    customers: totalCustomers,
    cycles: totalCycles,
    breakdowns: totalBreakdowns,
    downtimeMinutes: totalDowntimeMin,
    repairCost: Math.round(totalRepairCost),
    dscr: Math.round(dscr * 100) / 100,
    paybackYears,
    cashOnCashPct,
    dcfIrrPct,
    irrPct: dcfIrrPct, // back-compat alias
    sde,
    ownerLaborAddback,
    taxExpense: Math.round(year1TaxExpense),
  };

  // ─── SBA UNDERWRITING VERDICT ─────────────────────────────────
  // Three-gate test mirroring SBA 7(a) lender checklists:
  //   1. Year-1 DSCR >= 1.25 (SOP 50-10-7 minimum is 1.20; lenders want a buffer)
  //   2. Debt yield >= 10% (NOI / loan balance — lender's break-even at default)
  //   3. No negative free cash year in the 10-yr projection
  // We approximate loan balance as 90% of total investment (typical 10% down).
  const loanBalanceApprox = input.totalInvestment * 0.9;
  const debtYieldYear1 = loanBalanceApprox > 0 ? noi / loanBalanceApprox : 0;
  const minDscrAllYears = input.annualDebtService > 0
    ? cashFlows.reduce(
        (min, cf) => Math.min(min, cf.noi / input.annualDebtService),
        dscr,
      )
    : dscr;
  const hasNegativeCashYear = cashFlows.some((cf) => cf.freeCashFlow < 0);
  const sbaVerdict = buildLenderVerdict({
    name: "SBA 7(a)",
    dscr,
    debtYield: debtYieldYear1,
    minDscrAllYears,
    hasNegativeCashYear,
    hasDebt: input.annualDebtService > 0,
    minDscrYear1: 1.25,
    minDebtYield: 0.10,
    minDscrFloor: 1.10,
  });
  // Conventional bank: DSCR floor 1.20, debt yield 8%, no negative cash year.
  // Banks tolerate slightly tighter coverage than SBA because they typically
  // require ≥25% equity (we can't verify that here, so flag it as a caveat).
  const conventionalVerdict = buildLenderVerdict({
    name: "Conventional",
    dscr,
    debtYield: debtYieldYear1,
    minDscrAllYears,
    hasNegativeCashYear,
    hasDebt: input.annualDebtService > 0,
    minDscrYear1: 1.20,
    minDebtYield: 0.08,
    minDscrFloor: 1.05,
    caveats: ["Most conventional lenders require ≥25% buyer equity. Confirm your down payment plan."],
  });
  // USDA B&I: looser year-1 DSCR (1.10) — designed for rural / underserved
  // markets — but the address MUST be in a USDA-eligible rural area.
  const usdaVerdict = buildLenderVerdict({
    name: "USDA B&I",
    dscr,
    debtYield: debtYieldYear1,
    minDscrAllYears,
    hasNegativeCashYear,
    hasDebt: input.annualDebtService > 0,
    minDscrYear1: 1.10,
    minDebtYield: 0.07,
    minDscrFloor: 1.00,
    caveats: ["USDA B&I requires the address to sit in a designated rural area (population < 50,000). Verify on the USDA eligibility map before applying."],
  });

  // ─── OPTIMIZER (scaled to store size) ─────────────────────────────────
  const optimizer = buildOptimizerScenarios(input, yearTotals, mode);

  // ─── HOURLY HEATMAP ─────────────────────────────────
  const hourlyHeatmap = HOURLY_NORM.map((v) => Math.round(v * 1000) / 1000);

  // ─── LAYOUT ─────────────────────────────────
  const layout: MachineFootprint[] = input.machines.map((m) => ({
    id: m.id,
    kind: m.kind,
    capacityLb: m.capacityLb,
    x: m.x,
    y: m.y,
  }));

  // ─── CITATIONS ─────────────────────────────────
  const citations = buildCitations(input, mode, region);

  return {
    meta: {
      addressLabel: input.addressLabel,
      audience: input.audience,
      cleanbiScore: input.cleanbiScore,
      sqFt: input.sqFt,
      washerCount: washers.length,
      dryerCount: dryers.length,
      runSeed: seed,
      operatingMode: mode,
      region,
      hasContracts: (input.contracts?.length ?? 0) > 0,
      ownsRealEstate: !!input.ownsRealEstate,
    },
    layout,
    frames,
    yearTotals,
    hourlyHeatmap,
    optimizer,
    cashFlows,
    terminalValue,
    sbaVerdict,
    conventionalVerdict,
    usdaVerdict,
    equipmentSchedule,
    citations,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Lender verdict helper — shared across SBA / Conventional / USDA gates.
// ─────────────────────────────────────────────────────────────────────────────
function buildLenderVerdict(args: {
  name: string;
  dscr: number;
  debtYield: number;
  minDscrAllYears: number;
  hasNegativeCashYear: boolean;
  hasDebt: boolean;
  minDscrYear1: number;
  minDebtYield: number;
  minDscrFloor: number;
  caveats?: string[];
}) {
  const { name, dscr, debtYield, minDscrAllYears, hasNegativeCashYear, hasDebt,
    minDscrYear1, minDebtYield, minDscrFloor, caveats } = args;
  const reasons: string[] = [];
  if (!hasDebt) {
    reasons.push(`No debt service modeled — ${name} verdict requires a loan.`);
  } else {
    if (dscr < minDscrYear1) reasons.push(`Year-1 DSCR ${dscr.toFixed(2)} below ${minDscrYear1.toFixed(2)} ${name} threshold.`);
    if (debtYield < minDebtYield) reasons.push(`Debt yield ${(debtYield * 100).toFixed(1)}% below ${(minDebtYield * 100).toFixed(0)}% lender minimum.`);
    if (hasNegativeCashYear) reasons.push("Projection shows at least one negative cash-flow year.");
    if (minDscrAllYears < minDscrFloor) reasons.push(`Worst-year DSCR ${minDscrAllYears.toFixed(2)} below ${minDscrFloor.toFixed(2)} covenant floor.`);
  }
  const eligible = hasDebt && reasons.length === 0;
  const status: "ready" | "marginal" | "rejected" = eligible
    ? "ready"
    : (dscr >= Math.max(minDscrFloor, 1.00) && !hasNegativeCashYear ? "marginal" : "rejected");
  return {
    name,
    eligible,
    status,
    reasons,
    dscrYear1: Math.round(dscr * 100) / 100,
    debtYieldYear1: Math.round(debtYield * 1000) / 1000,
    minDscrAllYears: Math.round(minDscrAllYears * 100) / 100,
    ...(caveats && caveats.length > 0 ? { caveats } : {}),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Monte Carlo — perturb the most-uncertain inputs (vend price, customer
// demand proxy via cleanbiScore, WDF lbs/day, rent) and re-run the engine N
// times. Reports P10/P50/P90 bands on Year-1 NOI + DSCR, plus % of runs that
// would pass SBA underwriting. Default 120 iterations ≈ 600ms server CPU.
// ─────────────────────────────────────────────────────────────────────────────
export function runMonteCarlo(
  input: SimulationInput,
  iterations = 120,
): { result: SimulationResult; bands: import("./types").MonteCarloBands } {
  const baseline = runSimulation(input);
  const rng = mulberry32((input.runSeed ?? 1) ^ 0xC0FFEE);
  const nois: number[] = [];
  const dscrs: number[] = [];
  let sbaReadyCount = 0;
  for (let i = 0; i < iterations; i++) {
    // Triangular-ish jitter centered on 0; ±10% for prices/lbs, ±3pts cleanbi, ±10% rent.
    const vendJitter = 1 + (rng() - 0.5) * 0.20;
    const lbsJitter  = 1 + (rng() - 0.5) * 0.30;
    const rentJitter = 1 + (rng() - 0.5) * 0.20;
    const cbiJitter  = Math.max(20, Math.min(100, input.cleanbiScore + (rng() - 0.5) * 6));
    const perturbed: SimulationInput = {
      ...input,
      cleanbiScore: cbiJitter,
      avgVendPrice: Math.max(2.50, (input.avgVendPrice ?? 5) * vendJitter),
      wdfLbsPerDay: input.wdfLbsPerDay != null
        ? Math.max(0, input.wdfLbsPerDay * lbsJitter)
        : input.wdfLbsPerDay,
      rentPerSqFtAnnual: input.rentPerSqFtAnnual != null
        ? Math.max(0, input.rentPerSqFtAnnual * rentJitter)
        : input.rentPerSqFtAnnual,
      // Re-seed each iteration so the engine PRNG path differs deterministically.
      runSeed: ((input.runSeed ?? 1) + i * 1009) >>> 0,
    };
    const r = runSimulation(perturbed);
    nois.push(r.yearTotals.noi);
    dscrs.push(r.yearTotals.dscr);
    if (r.sbaVerdict.status === "ready") sbaReadyCount++;
  }
  nois.sort((a, b) => a - b);
  dscrs.sort((a, b) => a - b);
  const pct = (arr: number[], p: number) => arr[Math.floor((arr.length - 1) * p)];
  const bands: import("./types").MonteCarloBands = {
    iterations,
    noi: { p10: Math.round(pct(nois, 0.10)), p50: Math.round(pct(nois, 0.50)), p90: Math.round(pct(nois, 0.90)) },
    dscr: {
      p10: Math.round(pct(dscrs, 0.10) * 100) / 100,
      p50: Math.round(pct(dscrs, 0.50) * 100) / 100,
      p90: Math.round(pct(dscrs, 0.90) * 100) / 100,
    },
    sbaReadyPct: Math.round((sbaReadyCount / iterations) * 1000) / 10,
  };
  return { result: { ...baseline, monteCarlo: bands }, bands };
}

// ─────────────────────────────────────────────────────────────────────────────
// Equipment schedule — fleet roll-up from the Equipment Vault catalog
// ─────────────────────────────────────────────────────────────────────────────
function buildEquipmentSchedule(machines: SimMachine[]): EquipmentSchedule {
  const rows: EquipmentScheduleMachine[] = [];
  let matchedExact = 0;
  let matchedFallback = 0;
  let notMatched = 0;

  for (const m of machines) {
    const exact = lookupByBrandModel(m.brand, m.model);
    const fallback = exact ? null : findClosestByCapacity(m.kind, m.capacityLb);
    const cat = exact ?? fallback;

    if (exact) matchedExact++;
    else if (fallback) matchedFallback++;
    else notMatched++;

    const basisNew = cat?.avgNewPrice ?? machineReplacementValue(m);
    const lifespan = cat?.avgLifespanYears ?? 12;
    // Book value now: MACRS 7-yr cumulative through current age
    const cumDepPctNow =
      MACRS_7YR_HALF_YEAR.slice(0, Math.min(8, Math.floor(m.ageYears))).reduce(
        (s, p) => s + p,
        0,
      );
    const salvage = basisNew * 0.10;
    const bookValueNow = Math.max(salvage, basisNew - basisNew * cumDepPctNow);

    rows.push({
      id: m.id,
      kind: m.kind,
      // Preserve user's original brand/model when present — only substitute
      // catalog labels when the input had no brand/model at all. This keeps
      // the lender PDF honest: a capacity-fallback row still shows the
      // operator's actual machine, not a silently relabeled cousin.
      brand: m.brand ?? cat?.brand ?? "Generic",
      model: m.model ?? cat?.model ?? `${m.capacityLb}lb ${m.kind}`,
      capacityLb: m.capacityLb,
      ageYears: m.ageYears,
      avgLifespanYears: lifespan,
      basisNew,
      bookValueNow: Math.round(bookValueNow),
      matchType: exact ? "exact" : fallback ? "capacity-fallback" : "no-catalog",
      pastUsefulLife: m.ageYears > lifespan,
    });
  }

  // 10-year forward fleet roll-up. Replacement triggered when any machine
  // crosses its avgLifespanYears mark — modeled at salvage value of the old
  // machine + full new-price of the replacement.
  const yearly: EquipmentScheduleYear[] = [];
  // Track per-machine state across the 10-yr horizon
  const machineStates = rows.map((r) => ({
    basisNew: r.basisNew,
    ageYears: r.ageYears,
    lifespan: r.avgLifespanYears,
    salvageFloor: r.basisNew * 0.10,
  }));

  for (let yr = 1; yr <= 10; yr++) {
    let yearReplacementCapEx = 0;
    let yearMachinesPastLife = 0;
    let yearTotalBookValue = 0;

    for (const s of machineStates) {
      s.ageYears += 1;
      // Replacement: one-shot when the machine first exceeds its lifespan.
      // After replacement, age resets to 1 (the new machine is also installed
      // mid-year and ages forward from there).
      if (s.ageYears > s.lifespan) {
        yearReplacementCapEx += s.basisNew;
        s.ageYears = 1;
      }
      // Past-life count = machines crossing the 80% lifespan threshold this
      // year and not yet replaced. Useful early-warning signal for lenders.
      if (s.ageYears > s.lifespan * 0.8 && s.ageYears <= s.lifespan) {
        yearMachinesPastLife++;
      }
      // Book value this year (post-replacement, post-aging)
      const cumPct = MACRS_7YR_HALF_YEAR.slice(0, Math.min(8, Math.floor(s.ageYears)))
        .reduce((sum, p) => sum + p, 0);
      yearTotalBookValue += Math.max(s.salvageFloor, s.basisNew - s.basisNew * cumPct);
    }

    yearly.push({
      year: yr,
      totalBookValue: Math.round(yearTotalBookValue),
      replacementCapEx: Math.round(yearReplacementCapEx),
      machinesPastLife: yearMachinesPastLife,
    });
  }

  const totalBasisNew = rows.reduce((s, r) => s + r.basisNew, 0);
  const totalBookValueNow = rows.reduce((s, r) => s + r.bookValueNow, 0);
  const totalReplacements = yearly.reduce((s, y) => s + y.replacementCapEx, 0);
  const recommendedAnnualReserve = Math.round(totalReplacements / 10);
  const pastLifeNow = rows.filter((r) => r.pastUsefulLife).length;

  return {
    totalBasisNew: Math.round(totalBasisNew),
    totalBookValueNow: Math.round(totalBookValueNow),
    recommendedAnnualReserve,
    machines: rows,
    yearly,
    coverage: {
      matchedExact,
      matchedFallback,
      notMatched,
      pastLifePctNow: rows.length > 0 ? Math.round((pastLifeNow / rows.length) * 100) : 0,
    },
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Optimizer — 6 scenarios scaled to store size, picks the best NOI lift
// ─────────────────────────────────────────────────────────────────────────────
function buildOptimizerScenarios(
  input: SimulationInput,
  base: YearTotals,
  mode: OperatingMode,
): OptimizerScenario[] {
  const sqFt = input.sqFt;
  const machineCount = input.machines.length;
  const dryerCount = input.machines.filter((m) => m.kind === "dryer").length;
  const oldDryers = input.machines.filter(
    (m) => m.kind === "dryer" && m.ageYears >= 8,
  ).length;

  // Lever 1: Raise vend price 25¢ → +5-9% revenue, with -2% volume elasticity
  const priceLiftPct = 0.06; // net of elasticity
  const lift1Revenue = base.vendRevenue * priceLiftPct;
  const lift1 = Math.round(lift1Revenue * 0.85); // most flows to NOI

  // Lever 2: Add WDF (only if not already maxed)
  const currentWdf = base.wdfRevenue;
  const targetWdfLbsPerDay = Math.min(800, sqFt * 0.05); // 5% of sqft as lbs/day cap
  const newWdfRevenue = targetWdfLbsPerDay * 1.85 * 360;
  const wdfDelta = Math.max(0, newWdfRevenue - currentWdf);
  const wdfLift = Math.round(wdfDelta * 0.42); // 42% margin on WDF after labor/utilities

  // Lever 3: Replace old dryers with high-eff (saves utilities, attracts customers)
  const replaceLift = oldDryers > 0
    ? Math.round(oldDryers * 1800 + base.vendRevenue * 0.015)
    : Math.round(machineCount * 350);

  // Lever 4: Loyalty / app-driven repeat visits → +4% customers
  const loyaltyLift = Math.round(base.vendRevenue * 0.04 * 0.78);

  // Lever 5: Add/expand B2B contracts (only meaningful if mode allows it)
  const contractLift =
    mode === "self-serve"
      ? Math.round(base.revenue * 0.005) // small — would need mode change
      : Math.round(Math.max(40000, sqFt * 4) * 0.30);

  const baseNoi = base.noi;
  const scenarios: OptimizerScenario[] = [
    {
      id: "current",
      name: "Current operations",
      description: "Baseline NOI from your inputs as-is.",
      noi: baseNoi,
      revenue: base.revenue,
      liftAnnual: 0,
      isWinner: false,
    },
    {
      id: "raise-vend",
      name: "Raise vend +25¢",
      description: "+6% revenue net of price elasticity, mostly drops to NOI.",
      noi: baseNoi + lift1,
      revenue: base.revenue + Math.round(lift1Revenue),
      liftAnnual: lift1,
      isWinner: false,
    },
    {
      id: "add-wdf",
      name: "Add / expand WDF",
      description: `Target ${Math.round(targetWdfLbsPerDay)} lbs/day at $1.85/lb, ~42% margin.`,
      noi: baseNoi + wdfLift,
      revenue: base.revenue + Math.round(wdfDelta),
      liftAnnual: wdfLift,
      isWinner: false,
    },
    {
      id: "replace-old-dryers",
      name: oldDryers > 0
        ? `Replace ${oldDryers} aging dryer${oldDryers > 1 ? "s" : ""}`
        : "Refresh equipment",
      description: "Cuts gas/electric burn, lifts customer-facing reliability.",
      noi: baseNoi + replaceLift,
      revenue: base.revenue + Math.round(base.vendRevenue * 0.015),
      liftAnnual: replaceLift,
      isWinner: false,
    },
    {
      id: "loyalty-app",
      name: "Loyalty + app",
      description: "App-driven repeat visits: +4% customers, ~78% drops to NOI.",
      noi: baseNoi + loyaltyLift,
      revenue: base.revenue + Math.round(base.vendRevenue * 0.04),
      liftAnnual: loyaltyLift,
      isWinner: false,
    },
    {
      id: "b2b-contracts",
      name: mode === "self-serve" ? "Add B2B / WDF route" : "Expand B2B contracts",
      description: mode === "self-serve"
        ? "Add a hospitality or hospital route — needs mode upgrade."
        : `Add ~${Math.round(Math.max(40, sqFt * 0.004))}k/yr in commercial accounts at 30% margin.`,
      noi: baseNoi + contractLift,
      revenue: base.revenue + (mode === "self-serve" ? 0 : Math.round(Math.max(40000, sqFt * 4))),
      liftAnnual: contractLift,
      isWinner: false,
    },
  ];

  // "All combined" with diminishing returns (15% haircut on stacked lifts)
  const stackedLift = Math.round(
    (lift1 + wdfLift + replaceLift + loyaltyLift + contractLift) * 0.85,
  );
  scenarios.push({
    id: "all-combined",
    name: "All combined (diminishing returns)",
    description: "Stack all four lifts with a 15% overlap haircut.",
    noi: baseNoi + stackedLift,
    revenue: base.revenue +
      Math.round(lift1Revenue) +
      Math.round(wdfDelta) +
      (mode === "self-serve" ? 0 : Math.round(Math.max(40000, sqFt * 4))),
    liftAnnual: stackedLift,
    isWinner: false,
    isCombined: true,
  });

  // Pick winner
  let winnerIdx = 0;
  let winnerNoi = -Infinity;
  for (let i = 0; i < scenarios.length; i++) {
    if (scenarios[i].noi > winnerNoi) {
      winnerNoi = scenarios[i].noi;
      winnerIdx = i;
    }
  }
  scenarios[winnerIdx].isWinner = true;
  return scenarios;
}

// ─────────────────────────────────────────────────────────────────────────────
// Citations — every visible number gets a "How is this calculated?" tooltip
// ─────────────────────────────────────────────────────────────────────────────
function buildCitations(
  input: SimulationInput,
  mode: OperatingMode,
  region: Region,
): Record<string, CitedNumber> {
  return {
    revenue: {
      id: "revenue",
      formula: `Vend revenue (customers × ($${input.avgVendPrice} × 1.4 washer + dryer-time × 1.6)) + WDF (lbs/day × $/lb × 360) + Commercial contracts (sum of monthly × 12).`,
      source: "Coin Laundry Association benchmarks (2024); WashBizHub operator panel.",
    },
    noi: {
      id: "noi",
      formula:
        "Revenue − COGS (utilities + supplies + BOD surcharge) − OPEX (rent + labor + insurance + card processing + other + repairs). Pre-debt, pre-tax, pre-D&A.",
      source: "Standard NOI per CCIM commercial real estate convention.",
    },
    dscr: {
      id: "dscr",
      formula: "NOI ÷ Annual Debt Service. SBA 7(a) lenders require ≥1.20.",
      source: "SBA SOP 50-10-7 underwriting criteria.",
    },
    paybackYears: {
      id: "paybackYears",
      formula:
        "Total investment ÷ (NOI − annual debt service − working-capital interest). Reflects true cash recovery.",
      source: "WashBizHub Acquisition Memo methodology.",
    },
    irrPct: {
      id: "irrPct",
      formula:
        `10-yr DCF IRR: yearly free cash flow with revenue +2%/yr, OPEX +3%/yr, plus terminal value at 5× trailing EBITDA${input.ownsRealEstate ? " + appreciated real estate" : ""}. Solved via Newton-Raphson.`,
      source: "CFA Institute DCF standard; private-company exit multiples (BVR 2024).",
    },
    utilitiesCost: {
      id: "utilitiesCost",
      formula: `Per-cycle physics: washer ≈ ${"capLb × 1.05"} gal water + ${"capLb × 0.012"} therms gas; dryer ≈ ${"(capLb/30) × 0.30 × (cycleMin/30)"} therms. Adjusted for region "${region}".`,
      source: "Energy Star CSL benchmarks; EIA average commercial rates 2025.",
    },
    laborCost: {
      id: "laborCost",
      formula: `FTEs × hourly wage × 2,080 hours × 1.18 (loaded for taxes/benefits). Mode "${mode}" defaults: ${mode === "opl" ? "4 FTE" : mode === "full-service" ? "2.5 FTE" : mode === "hybrid" ? "1.2 FTE" : "0.4 FTE attendant"}.`,
      source: "BLS Occupational Employment Statistics 2024 (laundry & dry-cleaning).",
    },
    rentCost: {
      id: "rentCost",
      formula: "$/sqft/yr × sqft. Triple-net assumption (tenant pays utilities + insurance + taxes separately).",
      source: "CoStar retail comps 2024-2025.",
    },
    workingCapitalCost: {
      id: "workingCapitalCost",
      formula:
        "(Commercial AR + WDF AR) × (DSO / 365) × annual interest rate. Reflects float on B2B receivables.",
      source: "RMA Annual Statement Studies; SBA line-of-credit pricing.",
    },
    cashOnCashPct: {
      id: "cashOnCashPct",
      formula: "(NOI − annual debt service − working-capital interest) ÷ total invested capital × 100. Year-1 only, no DCF.",
      source: "REITAcademy / CCIM cash-on-cash convention.",
    },
    dcfIrrPct: {
      id: "dcfIrrPct",
      formula:
        "10-yr discounted cash flow with terminal at 5× trailing EBITDA, solved via Newton-Raphson. Includes real estate appreciation when applicable.",
      source: "CFA Institute DCF standard.",
    },
  };
}
