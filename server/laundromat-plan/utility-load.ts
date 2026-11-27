/**
 * Utility-load engineering calculator for the New Build Plan.
 *
 * Given the equipment mix from the wizard, computes the totals a real MEP
 * engineer would put on the first page of a utility load letter to the
 * city / utility / lender:
 *
 *   - Peak natural gas demand (BTU/hr)  — sizes the gas service & meter
 *   - Peak electrical demand   (amps)   — sizes the panel & service drop
 *   - Peak water flow          (GPM)    — sizes the supply line + meter
 *   - Drainage Fixture Units   (DFU)    — sizes the sanitary sewer lateral
 *   - Daily hot-water demand   (gallons)— sizes the water heater
 *   - Annual utility OPEX      ($)      — feeds the financial pro forma
 *
 * Sources (all cited to the user in the PDF appendix):
 *   - ENERGY STAR Commercial Clothes Washers spec (gal/lb/cycle)
 *   - DOE Federal Energy Management Program (FEMP) commercial laundry equipment data
 *   - ASHRAE 90.1 commercial water heating standards
 *   - International Plumbing Code Table 709.2 (DFU values)
 *   - Manufacturer published data: Speed Queen, Dexter, Continental Girbau, Huebsch
 *
 * Diversity factors are conservative on purpose — over-sizing a service is
 * cheap to fix at design time and catastrophic to fix after the slab pour.
 */

import type {
  PlanEquipmentItem,
  UtilityLoad,
} from "./types";

// ---------- Coefficient tables (cite the source in code so it's auditable) ----------

/** Connected electrical load (kW) by washer capacity in pounds.
 *  Source: Speed Queen / Dexter / Continental Girbau commercial spec sheets.
 *  Single-phase 240V; 80lb+ is typically 3-phase but kW load equivalent. */
const WASHER_KW_BY_LB: Array<[number, number]> = [
  [20, 3.6],
  [30, 4.8],
  [40, 7.2],
  [60, 9.6],
  [80, 12.0],
  [100, 15.0],
];

/** Gas burner BTU/hr (nameplate, per pocket) by dryer capacity in pounds.
 *  Source: Speed Queen / Huebsch / Dexter commercial dryer spec sheets. */
const GAS_DRYER_BTU_BY_LB: Array<[number, number]> = [
  [30, 75_000],
  [45, 110_000],
  [55, 150_000],
  [75, 200_000],
  [120, 280_000],
];

/** Electric dryer connected load (kW per pocket) by capacity in pounds.
 *  Less common — most commercial laundromats run gas. */
const ELEC_DRYER_KW_BY_LB: Array<[number, number]> = [
  [30, 8.0],
  [45, 12.0],
  [55, 15.0],
  [75, 20.0],
];

/** Water consumption per cycle (gallons per pound of capacity).
 *  Source: ENERGY STAR Commercial Clothes Washers — high-efficiency
 *  front-load average. Top-loaders run ~5 gal/lb but are virtually
 *  extinct in commercial new-build today. */
const WATER_GAL_PER_LB_PER_CYCLE = 2.5;

/** Hot-water portion of total cycle water (fraction). */
const HOT_WATER_FRACTION = 0.30;

/** Washer fill rate during fill phase (GPM, single machine).
 *  Real machines vary 8-12 GPM at the supply line. */
const WASHER_FILL_GPM = 10.0;

/** Drainage Fixture Units per machine. Source: IPC Table 709.2. */
const DFU_PER_WASHER = 6;
const DFU_PER_DRYER = 0;   // dryers don't drain

/** Gas dryer electrical (ignition + blower) — kW per pocket. */
const GAS_DRYER_AUX_KW = 0.5;

// ---------- Operating / financial assumptions ----------

export const DEFAULT_ASSUMPTIONS = {
  /** Operating days per year (account for ~5 closure days) */
  operatingDaysPerYear: 360,
  /** Average turns-per-day per washer (industry blended TPD) */
  washerCyclesPerDayPerMachine: 5.0,
  /** Hours of dryer operation per pocket per day */
  dryerHoursPerDay: 6.0,
  /** Diversity factor — fraction of nameplate load assumed at peak */
  diversityFactor: {
    gas: 0.70,        // not all dryers fire simultaneously
    electric: 0.60,   // washer motor diversity
    water: 0.25,      // washer fills are short bursts, not all start at once
  },
  /** US national average commercial utility rates, 2026 */
  gasRatePerTherm: 1.20,            // $/therm (1 therm = 100,000 BTU)
  electricRatePerKwh: 0.13,         // $/kWh commercial
  waterSewerRatePerGallon: 0.012,   // $/gal combined water + sewer (varies $0.005-$0.025)
} as const;

// ---------- Helpers ----------

/** Look up the closest coefficient by capacity, interpolating linearly
 *  for values that fall between table rows. Returns the table value at
 *  the smaller bracket if the input is below the smallest row, and at
 *  the largest if above. */
function interpolateByLb(
  table: Array<[number, number]>,
  capacityLb: number,
): number {
  if (capacityLb <= table[0][0]) return table[0][1];
  if (capacityLb >= table[table.length - 1][0]) return table[table.length - 1][1];
  for (let i = 0; i < table.length - 1; i++) {
    const [lb1, v1] = table[i];
    const [lb2, v2] = table[i + 1];
    if (capacityLb >= lb1 && capacityLb <= lb2) {
      const t = (capacityLb - lb1) / (lb2 - lb1);
      return v1 + (v2 - v1) * t;
    }
  }
  return table[table.length - 1][1];
}

// ---------- Public API ----------

/**
 * Compute the engineering utility load for a given equipment mix.
 *
 * Treats `combo` (stack washer/dryer) as 1 washer + 1 gas dryer per unit
 * (the most common stack config). Pure function — no side effects, fully
 * deterministic, safe to call from the wizard or the generator.
 */
export function computeUtilityLoad(
  equipment: PlanEquipmentItem[],
  assumptionOverrides: Partial<typeof DEFAULT_ASSUMPTIONS> = {},
): UtilityLoad {
  const a = { ...DEFAULT_ASSUMPTIONS, ...assumptionOverrides };

  // Expand combos into 1 washer + 1 gas dryer per unit so the math below
  // can treat each pocket independently.
  const expanded: Array<{ category: "washer" | "dryer"; capacityLb: number; heat: "gas" | "electric"; quantity: number }> = [];
  for (const item of equipment) {
    if (!item.quantity || item.quantity <= 0) continue;
    if (item.category === "combo") {
      expanded.push({ category: "washer", capacityLb: item.capacityLb, heat: "gas", quantity: item.quantity });
      expanded.push({ category: "dryer",  capacityLb: item.capacityLb, heat: item.heat ?? "gas", quantity: item.quantity });
    } else {
      expanded.push({
        category: item.category,
        capacityLb: item.capacityLb,
        heat: item.heat ?? "gas",
        quantity: item.quantity,
      });
    }
  }

  // ----- Nameplate totals (sum of all connected loads, no diversity) -----
  let washerNameplateKw = 0;
  let washerCount = 0;
  let totalWasherCapacityLb = 0;
  let dryerGasNameplateBtuPerHour = 0;
  let dryerGasAuxNameplateKw = 0;
  let dryerElecNameplateKw = 0;
  let totalDryerPockets = 0;
  let totalDryerCapacityLb = 0;
  let dryerGasPockets = 0;

  for (const m of expanded) {
    if (m.category === "washer") {
      const kwEach = interpolateByLb(WASHER_KW_BY_LB, m.capacityLb);
      washerNameplateKw += kwEach * m.quantity;
      washerCount += m.quantity;
      totalWasherCapacityLb += m.capacityLb * m.quantity;
    } else {
      // dryer
      totalDryerPockets += m.quantity;
      totalDryerCapacityLb += m.capacityLb * m.quantity;
      if (m.heat === "gas") {
        const btuEach = interpolateByLb(GAS_DRYER_BTU_BY_LB, m.capacityLb);
        dryerGasNameplateBtuPerHour += btuEach * m.quantity;
        dryerGasAuxNameplateKw += GAS_DRYER_AUX_KW * m.quantity;
        dryerGasPockets += m.quantity;
      } else {
        const kwEach = interpolateByLb(ELEC_DRYER_KW_BY_LB, m.capacityLb);
        dryerElecNameplateKw += kwEach * m.quantity;
      }
    }
  }

  // ----- Peak demand (apply diversity factors) -----
  const peakGasBtuPerHour = Math.round(dryerGasNameplateBtuPerHour * a.diversityFactor.gas);
  const peakElecKw =
    (washerNameplateKw + dryerGasAuxNameplateKw + dryerElecNameplateKw) *
    a.diversityFactor.electric;
  // Convert kW → amps at 240V single-phase equivalent for rough panel sizing.
  // Real 3-phase service would divide by sqrt(3)*voltage; we present 240V
  // single-phase amp equivalent because that's what most laundromat
  // service drops are sized in.
  const peakElectricalAmps = Math.round((peakElecKw * 1000) / 240);
  const peakWaterGpm = Math.round(washerCount * WASHER_FILL_GPM * a.diversityFactor.water);
  const sewerDfu = washerCount * DFU_PER_WASHER + totalDryerPockets * DFU_PER_DRYER;

  // ----- Daily totals (drives water heater + financial pro forma) -----
  const dailyWaterGallons = Math.round(
    totalWasherCapacityLb * WATER_GAL_PER_LB_PER_CYCLE * a.washerCyclesPerDayPerMachine
  );
  const dailyHotWaterGallons = Math.round(dailyWaterGallons * HOT_WATER_FRACTION);

  // ----- Annual energy & cost -----
  // Gas: pockets × hours/day × steady-state firing rate × days × $/therm
  // Steady-state firing is ~50% of nameplate (cycling on/off during run).
  const annualGasBtu = dryerGasNameplateBtuPerHour * 0.50 * a.dryerHoursPerDay * a.operatingDaysPerYear;
  const annualGasTherms = annualGasBtu / 100_000;
  const annualGasCost = Math.round(annualGasTherms * a.gasRatePerTherm);

  // Electric: washer kWh per cycle (~0.1 kWh per kW connected) +
  // dryer aux + electric dryers running steady-state at 70% load.
  const washerAnnualKwh =
    washerNameplateKw * 0.30 * a.washerCyclesPerDayPerMachine * a.operatingDaysPerYear * 0.5; // 30 min avg cycle
  const dryerAuxAnnualKwh =
    dryerGasAuxNameplateKw * a.dryerHoursPerDay * a.operatingDaysPerYear;
  const dryerElecAnnualKwh =
    dryerElecNameplateKw * 0.70 * a.dryerHoursPerDay * a.operatingDaysPerYear;
  const annualKwh = Math.round(washerAnnualKwh + dryerAuxAnnualKwh + dryerElecAnnualKwh);
  const annualElectricCost = Math.round(annualKwh * a.electricRatePerKwh);

  // Water + sewer
  const annualWaterGallons = dailyWaterGallons * a.operatingDaysPerYear;
  const annualWaterSewerCost = Math.round(annualWaterGallons * a.waterSewerRatePerGallon);

  const estAnnualUtilityCost = annualGasCost + annualElectricCost + annualWaterSewerCost;

  return {
    peakGasBtuPerHour,
    peakElectricalAmps,
    peakWaterGpm,
    sewerDfu,
    dailyHotWaterGallons,
    dailyWaterGallons,
    estAnnualUtilityCost,
    breakdown: {
      annualGasCost,
      annualElectricCost,
      annualWaterSewerCost,
      annualGasTherms: Math.round(annualGasTherms),
      annualKwh,
      annualWaterGallons,
    },
    assumptions: {
      operatingDaysPerYear: a.operatingDaysPerYear,
      washerCyclesPerDayPerMachine: a.washerCyclesPerDayPerMachine,
      dryerHoursPerDay: a.dryerHoursPerDay,
      diversityFactor: a.diversityFactor.electric, // surface the electric one as the headline
      gasRatePerTherm: a.gasRatePerTherm,
      electricRatePerKwh: a.electricRatePerKwh,
      waterSewerRatePerGallon: a.waterSewerRatePerGallon,
    },
    sources: [
      "ENERGY STAR Commercial Clothes Washers — water consumption (gal/lb/cycle)",
      "DOE Federal Energy Management Program (FEMP) — commercial laundry equipment baseline data",
      "ASHRAE 90.1 — commercial water-heating sizing standards",
      "International Plumbing Code (IPC) Table 709.2 — Drainage Fixture Units",
      "Manufacturer spec sheets: Speed Queen, Dexter, Continental Girbau, Huebsch (2025 commercial product line)",
      "Diversity factors per ASHRAE Handbook — HVAC Applications (commercial laundry occupancy schedules)",
    ],
  };
}
