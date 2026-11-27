/**
 * OPL transaction comps — public + proprietary multiple bands by segment.
 * Derived from BizBuySell + Pratt's Stats + TRSA M&A advisor reports +
 * boutique HVAC/laundry advisor data 2022-2025. Bands are wide on purpose
 * — actual multiples are heavily driven by customer concentration (a 70%
 * single-customer plant trades at HALF the multiple of a diversified plant)
 * and HLAC accreditation status.
 */
import type { OplCompMultiple, OplCompValuation, OplSegment } from "./types";

export const OPL_COMP_MULTIPLES: OplCompMultiple[] = [
  { metric: "ebitda", segment: "hospitality", low: 3.5, mid: 4.5, high: 5.5,
    rationale: "Hospitality OPL trades 3.5-5.5× EBITDA; diversified hotel-portfolio customers + 3yr+ contracts → upper end.",
    source: "BizBuySell 2024 + TRSA M&A 2025" },
  { metric: "ebitda", segment: "healthcare",  low: 4.5, mid: 5.8, high: 7.0,
    rationale: "Healthcare OPL premium reflects HLAC moat + sticky hospital contracts. Strong plants 6-7×; concentration risk caps the band.",
    source: "Pratt's Stats 2024 + TRSA HC Operator Survey" },
  { metric: "ebitda", segment: "industrial",  low: 3.0, mid: 4.0, high: 5.0,
    rationale: "Industrial linen/uniform programs trade 3-5×; route density and renewable-rental contracts drive the spread.",
    source: "BizBuySell 2024 + UniFirst/Cintas comparables" },
  { metric: "ebitda", segment: "mixed",       low: 3.5, mid: 4.5, high: 5.5,
    rationale: "Mixed-segment plants priced at hospitality midpoint; healthcare exposure is positive only if HLAC accredited.",
    source: "Composite of segment-specific data" },

  { metric: "revenue", segment: "hospitality", low: 0.55, mid: 0.85, high: 1.15,
    rationale: "Hospitality plants trade 0.6-1.1× TTM revenue depending on margin profile.",
    source: "BizBuySell 2024" },
  { metric: "revenue", segment: "healthcare",  low: 0.75, mid: 1.05, high: 1.35,
    rationale: "HLAC-accredited healthcare plants reach 1.0-1.3× revenue when EBITDA margin clears 18%.",
    source: "Pratt's Stats 2024" },
  { metric: "revenue", segment: "industrial",  low: 0.50, mid: 0.75, high: 1.00,
    rationale: "Industrial revenue multiples 0.5-1.0×; route density meaningful.",
    source: "BizBuySell 2024" },
  { metric: "revenue", segment: "mixed",       low: 0.55, mid: 0.85, high: 1.10,
    rationale: "Mixed segment defaults to hospitality band.",
    source: "Composite" },
];

export function getCompMultiples(segment: OplSegment): { ebitda: OplCompMultiple; revenue: OplCompMultiple } {
  const ebitda = OPL_COMP_MULTIPLES.find(c => c.segment === segment && c.metric === "ebitda")!;
  const revenue = OPL_COMP_MULTIPLES.find(c => c.segment === segment && c.metric === "revenue")!;
  return { ebitda, revenue };
}

/**
 * Compute the comp-based valuation. Applies a customer-concentration haircut:
 *   < 25%  : no haircut
 *   25-40% : -10%
 *   40-60% : -25%
 *   60-80% : -40%
 *   > 80%  : -55%   (one-customer dependency = unfinanceable)
 */
export function computeOplCompValuation(args: {
  segment: OplSegment;
  ttmEbitda: number;
  ttmRevenue: number;
  topCustomerPct: number;
  hlacAccredited: boolean;
}): OplCompValuation {
  const { ebitda, revenue } = getCompMultiples(args.segment);
  const haircut =
    args.topCustomerPct < 25 ? 0 :
    args.topCustomerPct < 40 ? 0.10 :
    args.topCustomerPct < 60 ? 0.25 :
    args.topCustomerPct < 80 ? 0.40 : 0.55;
  const hlacBoost = args.segment === "healthcare" && !args.hlacAccredited ? -0.15 : 0;
  const adj = (1 - haircut) * (1 + hlacBoost);

  const evEbLow = Math.round(args.ttmEbitda * ebitda.low * adj);
  const evEbMid = Math.round(args.ttmEbitda * ebitda.mid * adj);
  const evEbHigh = Math.round(args.ttmEbitda * ebitda.high * adj);
  const evRevLow = Math.round(args.ttmRevenue * revenue.low * adj);
  const evRevMid = Math.round(args.ttmRevenue * revenue.mid * adj);
  const evRevHigh = Math.round(args.ttmRevenue * revenue.high * adj);

  // Blended: 70% weight on EBITDA approach, 30% on revenue approach
  const blendedLow = Math.round(evEbLow * 0.7 + evRevLow * 0.3);
  const blendedMid = Math.round(evEbMid * 0.7 + evRevMid * 0.3);
  const blendedHigh = Math.round(evEbHigh * 0.7 + evRevHigh * 0.3);

  const notes: string[] = [
    `Segment: ${args.segment} → EBITDA multiple band ${ebitda.low}×-${ebitda.high}× (mid ${ebitda.mid}×); revenue band ${revenue.low}×-${revenue.high}× (mid ${revenue.mid}×).`,
    haircut > 0
      ? `Customer concentration haircut: top customer = ${args.topCustomerPct}% of revenue → ${(haircut * 100).toFixed(0)}% multiple discount applied.`
      : "Customer concentration is healthy (top customer < 25% of revenue) → no concentration haircut.",
    args.segment === "healthcare" && !args.hlacAccredited
      ? "HEALTHCARE GAP: not HLAC accredited → -15% applied to multiples (most hospital systems require HLAC for new RFPs)."
      : args.segment === "healthcare" ? "HLAC accreditation present — supports premium multiple band." : "",
    "Blended valuation = 70% EBITDA-multiple approach + 30% revenue-multiple approach.",
  ].filter(Boolean);

  return {
    ebitdaMultipleLow: ebitda.low,
    ebitdaMultipleHigh: ebitda.high,
    revenueMultipleLow: revenue.low,
    revenueMultipleHigh: revenue.high,
    evFromEbitdaLow: evEbLow,
    evFromEbitdaMid: evEbMid,
    evFromEbitdaHigh: evEbHigh,
    evFromRevenueLow: evRevLow,
    evFromRevenueMid: evRevMid,
    evFromRevenueHigh: evRevHigh,
    blendedLow,
    blendedMid,
    blendedHigh,
    notes,
  };
}
