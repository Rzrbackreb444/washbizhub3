/**
 * 5-Year DCF model for OPL plant valuation. Inputs from buyer intake; output
 * is enterprise value with sensitivity table (discount rate × terminal multiple).
 *
 * Methodology:
 *   - Year 1 = TTM EBITDA grown by `growthRate`
 *   - Years 2-5 = compounding growthRate, with margin floor at 8% (industry low)
 *   - Free cash flow ≈ EBITDA × (1 - taxRate) - maintCapex (assume 4% of revenue)
 *   - Terminal value = Year 5 EBITDA × exitMultiple
 *   - All cash flows discounted at WACC proxy (default 12% for small private OPL)
 *
 * Discount rate defaults reflect small-business OPL acquisition WACC (10-14%
 * range per BizBuySell + Pratt's Stats data). Exit multiple defaults reflect
 * mid-market OPL transaction comps (3.5-5.5× EBITDA range).
 */
import type { OplDcfResult, OplDcfYear } from "./types";

export interface DcfInputs {
  ttmRevenue: number;
  ttmEbitda: number;
  growthRate?: number;       // default 3.5%
  discountRate?: number;     // default 12%
  exitMultiple?: number;     // default 4.5×
  taxRate?: number;          // default 25%
  maintCapexPctRevenue?: number; // default 4%
}

export function runOplDcf(input: DcfInputs): OplDcfResult {
  const ttmRev = Math.max(0, input.ttmRevenue);
  const ttmEb = Math.max(0, input.ttmEbitda);
  const growth = input.growthRate ?? 0.035;
  const wacc = input.discountRate ?? 0.12;
  const exitMult = input.exitMultiple ?? 4.5;
  const tax = input.taxRate ?? 0.25;
  const capexPct = input.maintCapexPctRevenue ?? 0.04;

  const baseMargin = ttmRev > 0 ? Math.max(0.08, ttmEb / ttmRev) : 0.12;
  const years: OplDcfYear[] = [];

  for (let i = 1; i <= 5; i++) {
    const revenue = ttmRev * Math.pow(1 + growth, i);
    const margin = Math.max(0.08, baseMargin - i * 0.002); // slight margin compression
    const ebitda = revenue * margin;
    const taxesOnEbitda = ebitda * tax;
    const maintCapex = revenue * capexPct;
    const fcf = ebitda - taxesOnEbitda - maintCapex;
    const discountFactor = Math.pow(1 + wacc, i);
    const dcf = fcf / discountFactor;
    years.push({
      year: i,
      revenue: Math.round(revenue),
      ebitda: Math.round(ebitda),
      ebitdaMargin: Math.round(margin * 1000) / 10,
      freeCashFlow: Math.round(fcf),
      discountedFcf: Math.round(dcf),
    });
  }

  const yr5Ebitda = years[4].ebitda;
  const terminalValue = yr5Ebitda * exitMult;
  const discountedTerminal = Math.round(terminalValue / Math.pow(1 + wacc, 5));
  const sumDiscountedFcf = years.reduce((s, y) => s + y.discountedFcf, 0);
  const enterpriseValue = sumDiscountedFcf + discountedTerminal;

  // Sensitivities — 9-cell grid varying WACC ±2 and exit multiple ±1
  const sensitivities: Array<{ scenario: string; ev: number; delta: number }> = [];
  for (const dWacc of [-0.02, 0, 0.02]) {
    for (const dMult of [-1, 0, 1]) {
      if (dWacc === 0 && dMult === 0) continue;
      const w = wacc + dWacc;
      const m = exitMult + dMult;
      const sumD = years.reduce((s, y, idx) => s + (y.freeCashFlow / Math.pow(1 + w, idx + 1)), 0);
      const tv = (yr5Ebitda * m) / Math.pow(1 + w, 5);
      const ev = Math.round(sumD + tv);
      sensitivities.push({
        scenario: `WACC ${(w * 100).toFixed(0)}% × Exit ${m.toFixed(1)}×`,
        ev,
        delta: ev - enterpriseValue,
      });
    }
  }

  return {
    years,
    terminalValue: Math.round(terminalValue),
    discountedTerminal,
    enterpriseValue: Math.round(enterpriseValue),
    discountRate: wacc,
    growthRate: growth,
    exitMultiple: exitMult,
    sensitivities,
  };
}
