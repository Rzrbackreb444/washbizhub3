/**
 * Run-My-Laundromat Simulator — sample scenarios.
 *
 * Five seed stores covering the size range from 1.8k coin-op to 20k industrial:
 *   buy-brooklyn-corner       1.8k  self-serve  (Buyer)
 *   build-atlanta-suburb      2.4k  hybrid      (Builder, ground-up)
 *   operate-phoenix-store     2.0k  hybrid      (Operator)
 *   pro-houston-fullservice  12.0k  full-service + WDF + 2 contracts
 *   enterprise-newjersey-plant 20.0k OPL — commercial-heavy, OpCo/PropCo, BOD surcharge
 *
 * Every machine carries a real brand/model from the Equipment Vault catalog,
 * which feeds the engine's brand-aware breakdown probability and the lender
 * PDF's equipment schedule page.
 */

import type { Audience, SimMachine, SimulationInput } from "./types";

export interface SampleScenario {
  id: string;
  audience: Audience;
  title: string;
  blurb: string;
  hook: string;
  input: SimulationInput;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function gridLayout(
  count: number,
  kind: "washer" | "dryer",
  capacities: number[],
  ageRange: [number, number],
  startX: number,
  startY: number,
  cols: number,
  prefix: string,
  vendPrice?: number | ((cap: number) => number),
  /**
   * Brand/model resolver. Receives capacity → returns {brand, model}.
   * Models must match an entry in server/data/machine-specs-catalog.ts.
   */
  brandFor?: (cap: number) => { brand: string; model: string },
): SimMachine[] {
  const out: SimMachine[] = [];
  for (let i = 0; i < count; i++) {
    const cap = capacities[i % capacities.length];
    const ageSpan = ageRange[1] - ageRange[0];
    const age = ageRange[0] + ((i * 7) % (ageSpan + 1));
    const col = i % cols;
    const row = Math.floor(i / cols);
    const vp = typeof vendPrice === "function" ? vendPrice(cap) : vendPrice;
    const bm = brandFor ? brandFor(cap) : undefined;
    out.push({
      id: `${prefix}${i + 1}`,
      kind,
      capacityLb: cap,
      ageYears: age,
      x: startX + col,
      y: startY + row,
      ...(vp !== undefined ? { vendPrice: vp } : {}),
      ...(bm ? { brand: bm.brand, model: bm.model } : {}),
    });
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1) Brooklyn corner — 1.8k coin-op, distressed buy. Tired Speed Queen + Huebsch fleet.
// ─────────────────────────────────────────────────────────────────────────────
const BROOKLYN: SampleScenario = {
  id: "buy-brooklyn-corner",
  audience: "buyer",
  title: "Buy: Brooklyn corner store",
  blurb: "1,800 sqft self-serve, asking $385k, 12-yr-old Speed Queen / Huebsch fleet.",
  hook: "Watch the breakdowns hit. See if the asking price actually pencils.",
  input: {
    audience: "buyer",
    addressLabel: "Atlantic Ave & 4th, Brooklyn NY",
    lat: 40.6809,
    lng: -73.9857,
    sqFt: 1800,
    cleanbiScore: 72,
    operatingMode: "self-serve",
    region: "northeast",
    machines: [
      ...gridLayout(14, "washer", [20, 30, 40], [10, 14], 2, 2, 7, "w",
        (cap) => cap === 20 ? 4.25 : cap === 30 ? 5.50 : 7.25,
        (cap) => cap === 20 ? { brand: "Speed Queen", model: "SC20" }
              : cap === 30 ? { brand: "Speed Queen", model: "SC30" }
              : { brand: "Huebsch", model: "HC40MD2" },
      ),
      ...gridLayout(18, "dryer", [30, 30, 50], [10, 14], 2, 5, 6, "d",
        undefined,
        (cap) => cap >= 50 ? { brand: "Huebsch", model: "HT050ED2" }
              : { brand: "Speed Queen", model: "ST030 Stack Dryer" },
      ),
    ],
    avgVendPrice: 5.50,
    dryerPricePerMin: 0.045,
    avgDryCycleMin: 30,
    rentPerSqFtAnnual: 32,
    ftes: 0.6,
    hourlyWage: 18,
    insuranceAnnual: 4800,
    cardProcessingPct: 0.029,
    cardSharePct: 0.40,
    otherOpexAnnual: 6800,
    annualDebtService: 38000,
    totalInvestment: 385000,
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 2) Atlanta suburb — 2.4k ground-up build with brand-new Dexter X-Series fleet
// ─────────────────────────────────────────────────────────────────────────────
const ATLANTA: SampleScenario = {
  id: "build-atlanta-suburb",
  audience: "builder",
  title: "Build: Atlanta suburb new construction",
  blurb: "2,400 sqft new build, brand-new Dexter X-Series fleet, light WDF.",
  hook: "See the fresh-build ramp. Year-1 NOI vs payback truth.",
  input: {
    audience: "builder",
    addressLabel: "Cobb Pkwy, Marietta GA",
    lat: 33.9526,
    lng: -84.5499,
    sqFt: 2400,
    cleanbiScore: 78,
    operatingMode: "hybrid",
    region: "southeast",
    machines: [
      ...gridLayout(16, "washer", [20, 30, 40, 60], [0, 1], 2, 2, 8, "w",
        (cap) => cap === 20 ? 3.75 : cap === 30 ? 5.00 : cap === 40 ? 6.50 : 8.75,
        (cap) => cap === 20 ? { brand: "Dexter", model: "T-300 X-Series" }
              : cap === 30 ? { brand: "Dexter", model: "T-450 Express" }
              : cap === 40 ? { brand: "Dexter", model: "T-650 Express" }
              : { brand: "Dexter", model: "T-950 Express" },
      ),
      ...gridLayout(20, "dryer", [30, 50], [0, 1], 2, 5, 8, "d",
        undefined,
        (cap) => cap >= 50 ? { brand: "Dexter", model: "T-50 Dryer" }
              : { brand: "Dexter", model: "DLC Stack Dryer 30lb" },
      ),
    ],
    avgVendPrice: 5.25,
    dryerPricePerMin: 0.035,
    avgDryCycleMin: 30,
    wdfLbsPerDay: 120,
    wdfRevPerLb: 1.75,
    rentPerSqFtAnnual: 19,
    ftes: 1.5,
    hourlyWage: 14,
    insuranceAnnual: 5400,
    cardProcessingPct: 0.029,
    cardSharePct: 0.55,
    otherOpexAnnual: 8800,
    annualDebtService: 62000,
    totalInvestment: 720000,
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 3) Phoenix store — 2.0k existing Wascomat + Huebsch, mid-life
// ─────────────────────────────────────────────────────────────────────────────
const PHOENIX: SampleScenario = {
  id: "operate-phoenix-store",
  audience: "operator",
  title: "Operate: Phoenix existing store",
  blurb: "2,000 sqft Wascomat / Huebsch fleet, owned 4 yrs, hunting +$40k NOI.",
  hook: "We ran 6 levers in parallel. One of them wins by 5 figures.",
  input: {
    audience: "operator",
    addressLabel: "W Indian School Rd, Phoenix AZ",
    lat: 33.4948,
    lng: -112.1378,
    sqFt: 2000,
    cleanbiScore: 68,
    operatingMode: "hybrid",
    region: "southwest",
    machines: [
      ...gridLayout(14, "washer", [30, 40, 60], [4, 8], 2, 2, 7, "w",
        (cap) => cap === 30 ? 4.50 : cap === 40 ? 6.00 : 8.00,
        (cap) => cap === 30 ? { brand: "Wascomat", model: "W630CC" }
              : cap === 40 ? { brand: "Huebsch", model: "HC40MD2" }
              : { brand: "Huebsch", model: "HC55MD2" },
      ),
      ...gridLayout(18, "dryer", [30, 30, 50], [4, 9], 2, 5, 6, "d",
        undefined,
        (cap) => cap >= 50 ? { brand: "Huebsch", model: "HT075ED2" }
              : { brand: "Huebsch", model: "HT030ED2" },
      ),
    ],
    avgVendPrice: 5.10,
    dryerPricePerMin: 0.035,
    avgDryCycleMin: 30,
    wdfLbsPerDay: 80,
    wdfRevPerLb: 1.65,
    rentPerSqFtAnnual: 21,
    ftes: 1.0,
    hourlyWage: 15,
    insuranceAnnual: 4200,
    cardProcessingPct: 0.029,
    cardSharePct: 0.50,
    otherOpexAnnual: 7200,
    annualDebtService: 0,
    totalInvestment: 320000,
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 4) Houston full-service — 12k Continental Girbau + Dexter mix
// ─────────────────────────────────────────────────────────────────────────────
const HOUSTON: SampleScenario = {
  id: "pro-houston-fullservice",
  audience: "operator",
  title: "Pro: Houston 12k full-service plant",
  blurb: "12,000 sqft, Continental Girbau soft-mounts + Dexter dryers, WDF + 2 contracts.",
  hook: "See where a real $1.5M-revenue store actually makes its money.",
  input: {
    audience: "operator",
    addressLabel: "Bissonnet St, Houston TX",
    lat: 29.7080,
    lng: -95.4598,
    sqFt: 12000,
    cleanbiScore: 81,
    operatingMode: "full-service",
    region: "southwest",
    machines: [
      ...gridLayout(28, "washer", [30, 40, 60, 80], [2, 7], 2, 2, 10, "w",
        (cap) => cap === 30 ? 4.75 : cap === 40 ? 6.25 : cap === 60 ? 9.00 : 12.50,
        (cap) => cap === 30 ? { brand: "Continental Girbau", model: "EH030" }
              : cap === 40 ? { brand: "Continental Girbau", model: "EH040" }
              : cap === 60 ? { brand: "Continental Girbau", model: "EH060" }
              : { brand: "Continental Girbau", model: "EH090" },
      ),
      ...gridLayout(36, "dryer", [30, 50, 75], [2, 7], 2, 6, 12, "d",
        undefined,
        (cap) => cap >= 75 ? { brand: "Dexter", model: "T-80 Dryer" }
              : cap >= 50 ? { brand: "Dexter", model: "T-50 Dryer" }
              : { brand: "Dexter", model: "DLC Stack Dryer 30lb" },
      ),
    ],
    avgVendPrice: 6.50,
    dryerPricePerMin: 0.035,
    avgDryCycleMin: 32,
    wdfLbsPerDay: 600,
    wdfRevPerLb: 1.95,
    wdfDaysPerYear: 360,
    contracts: [
      { id: "k1", name: "Bayou Bistro Group (4 restaurants, linens)", monthlyRevenue: 6800, monthlyLbs: 4200, netTermsDays: 30 },
      { id: "k2", name: "Sunrise Pediatrics (medical scrubs)", monthlyRevenue: 4200, monthlyLbs: 2400, netTermsDays: 45 },
    ],
    rentPerSqFtAnnual: 16,
    ftes: 5.5,
    hourlyWage: 15,
    insuranceAnnual: 18500,
    cardProcessingPct: 0.029,
    cardSharePct: 0.62,
    otherOpexAnnual: 32000,
    daysSalesOutstanding: 38,
    workingCapitalAprPct: 0.085,
    environmentalBodSurchargePct: 0.18,
    annualDebtService: 195000,
    totalInvestment: 1850000,
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 5) New Jersey plant — 20k industrial OPL: Milnor tunnels, Speed Queen retail
// ─────────────────────────────────────────────────────────────────────────────
const NEWJERSEY: SampleScenario = {
  id: "enterprise-newjersey-plant",
  audience: "buyer",
  title: "Enterprise: NJ 20k industrial plant",
  blurb: "20,000 sqft, Milnor industrial line + retail front, OpCo/PropCo with $4.2M real estate.",
  hook: "10-yr DCF, terminal value, working-capital float, BOD surcharge — the full institutional model.",
  input: {
    audience: "buyer",
    addressLabel: "Doremus Ave, Newark NJ",
    lat: 40.7095,
    lng: -74.1349,
    sqFt: 20000,
    cleanbiScore: 70,
    operatingMode: "opl",
    region: "northeast",
    machines: [
      // Big batch washers — Milnor industrial line
      ...gridLayout(8, "washer", [80, 80, 60], [3, 9], 2, 2, 4, "w",
        (cap) => cap === 80 ? 14.00 : 9.50,
        (cap) => cap >= 80 ? { brand: "Milnor", model: "42026V6J" }
              : { brand: "Milnor", model: "42026V6J" },
      ),
      // Industrial dryers
      ...gridLayout(12, "dryer", [75, 75, 50], [3, 9], 2, 5, 6, "d",
        undefined,
        (cap) => cap >= 75 ? { brand: "ADC", model: "AD-758" }
              : { brand: "ADC", model: "AD-50" },
      ),
      // Small retail front for walk-ins
      ...gridLayout(8, "washer", [30, 40], [4, 8], 8, 2, 4, "wr",
        (cap) => cap === 30 ? 5.25 : 7.00,
        (cap) => cap === 30 ? { brand: "Speed Queen", model: "SC30" }
              : { brand: "Speed Queen", model: "SC40" },
      ),
      ...gridLayout(10, "dryer", [30, 50], [4, 8], 8, 5, 5, "dr",
        undefined,
        (cap) => cap >= 50 ? { brand: "Speed Queen", model: "ST055 Dryer" }
              : { brand: "Speed Queen", model: "ST030 Stack Dryer" },
      ),
    ],
    avgVendPrice: 9.50,
    dryerPricePerMin: 0.045,
    avgDryCycleMin: 35,
    wdfLbsPerDay: 200,
    wdfRevPerLb: 2.10,
    contracts: [
      { id: "n1", name: "Hudson Hospitality (12 hotels, room linen)", monthlyRevenue: 78000, monthlyLbs: 52000, netTermsDays: 45 },
      { id: "n2", name: "MercyCare Network (3 hospitals, scrubs + sheets)", monthlyRevenue: 92000, monthlyLbs: 68000, netTermsDays: 60 },
      { id: "n3", name: "Garden State Restaurant Group (linens)", monthlyRevenue: 34000, monthlyLbs: 22000, netTermsDays: 30 },
    ],
    rentPerSqFtAnnual: 11,
    ftes: 14,
    hourlyWage: 22,
    insuranceAnnual: 68000,
    cardProcessingPct: 0.025,
    cardSharePct: 0.92,
    otherOpexAnnual: 95000,
    daysSalesOutstanding: 52,
    workingCapitalAprPct: 0.095,
    environmentalBodSurchargePct: 0.32,
    ownsRealEstate: true,
    realEstateValue: 4200000,
    buildingValue: 3100000,
    buildingAppreciationPct: 0.035,
    annualDebtService: 685000,
    totalInvestment: 8400000,
  },
};

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  BROOKLYN,
  ATLANTA,
  PHOENIX,
  HOUSTON,
  NEWJERSEY,
];

export function getSample(id: string): SampleScenario | undefined {
  return SAMPLE_SCENARIOS.find((s) => s.id === id);
}
