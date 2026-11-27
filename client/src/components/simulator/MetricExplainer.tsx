/**
 * MetricExplainer — "Nick's Logic" tooltip system for simulator metrics.
 *
 * Wraps a label (e.g. "DSCR", "IRR", "PPOH") with a hoverable info icon.
 * On hover/tap shows: plain-English definition, threshold bands, and a
 * one-line "Nick's take" — branded with a small "Built by Nick Kremers"
 * footer so the explainer feels authored, not auto-generated.
 *
 * The library lives at the bottom of this file (METRIC_LIBRARY) so adding
 * a new metric is a one-line config change.
 */

import { HelpCircle, BadgeCheck } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type MetricKey =
  | "revenue"
  | "noi"
  | "dscr"
  | "irr"
  | "dcfIrr"
  | "cashOnCash"
  | "payback"
  | "workingCapital"
  | "bodSurcharge"
  | "ppoh"
  | "utilitiesPctRev"
  | "laborPctRev"
  | "buildingDepr"
  | "equipmentDepr";

interface MetricSpec {
  /** What the number actually is, in one sentence. */
  definition: string;
  /** Good / warn / bad threshold prose, ordered worst-to-best. */
  bands: { label: string; tone: "good" | "warn" | "bad" }[];
  /** Nick's plain-English take. Should sound like him talking to a buyer. */
  nicksTake: string;
}

const METRIC_LIBRARY: Record<MetricKey, MetricSpec> = {
  revenue: {
    definition:
      "Total cash collected from washers, dryers, wash-dry-fold and any commercial contracts in a year.",
    bands: [],
    nicksTake:
      "Brokers love to quote revenue because it's the biggest number. It's also the most useless one. NOI is what you actually take home.",
  },
  noi: {
    definition:
      "Net Operating Income — what's left after every cost of running the store except your loan payment and your taxes.",
    bands: [
      { label: "Healthy: 25–35% of revenue", tone: "good" },
      { label: "Marginal: 15–25%", tone: "warn" },
      { label: "Broken: under 15%", tone: "bad" },
    ],
    nicksTake:
      "NOI is the deal. If it can't service the debt with room to spare, you're buying yourself a job that doesn't pay.",
  },
  dscr: {
    definition:
      "Debt Service Coverage Ratio — NOI divided by your annual loan payment. How many times over the store can pay its own loan.",
    bands: [
      { label: "SBA-fundable: 1.25 or higher", tone: "good" },
      { label: "Marginal: 1.0–1.25 (lenders push back)", tone: "warn" },
      { label: "Cannot service debt: below 1.0", tone: "bad" },
    ],
    nicksTake:
      "Below 1.25 the SBA underwriter says no. Below 1.0 the math says no. This is the single number that kills the most deals.",
  },
  irr: {
    definition:
      "Internal Rate of Return — the annualized yield on every dollar you put into the deal across the holding period.",
    bands: [
      { label: "Strong: 15%+", tone: "good" },
      { label: "Acceptable: 8–15%", tone: "warn" },
      { label: "Negative or single digit: pass", tone: "bad" },
    ],
    nicksTake:
      "If the IRR doesn't beat the S&P 500, you're working a 60-hour week to underperform a checking account.",
  },
  dcfIrr: {
    definition:
      "10-year discounted cash flow IRR with terminal value at 5× trailing EBITDA. The institutional way to value a holding.",
    bands: [
      { label: "Institutional buy: 18%+", tone: "good" },
      { label: "Owner-operator OK: 10–18%", tone: "warn" },
      { label: "Below your hurdle rate: pass", tone: "bad" },
    ],
    nicksTake:
      "This is what a private-equity LP would underwrite to. If your deal can't clear 15% on this metric, a fund won't touch it — and you shouldn't either.",
  },
  cashOnCash: {
    definition:
      "Year-1 cash you keep, divided by the cash you put in at close. The yield on your down payment.",
    bands: [
      { label: "Healthy: 10%+", tone: "good" },
      { label: "Thin: 5–10%", tone: "warn" },
      { label: "Negative — store loses cash: pass", tone: "bad" },
    ],
    nicksTake:
      "Negative cash-on-cash means the store can't even feed itself in year one. You'll be writing checks to your own business.",
  },
  payback: {
    definition:
      "Years until cumulative NOI equals your invested capital. How long before the store has paid you back.",
    bands: [
      { label: "Fast: under 5 years", tone: "good" },
      { label: "Normal: 5–7 years", tone: "warn" },
      { label: "Trap: over 7 years", tone: "bad" },
    ],
    nicksTake:
      "Equipment lifecycles are 12–15 years. If payback is longer than half the equipment life, you'll re-invest before you've broken even.",
  },
  workingCapital: {
    definition:
      "The carrying cost of float on B2B receivables (Days Sales Outstanding × your revolver APR).",
    bands: [],
    nicksTake:
      "Hotels and hospitals pay net-60 or net-90. That float costs you real interest. Most owners forget to price it in.",
  },
  bodSurcharge: {
    definition:
      "Sewer surcharge for high BOD/TSS effluent. Commercial wash water exceeds municipal limits and they bill you for it.",
    bands: [],
    nicksTake:
      "Skipped on 90% of commercial pro formas I see. In some cities it's a 10–20% bump on your sewer bill. Real money.",
  },
  ppoh: {
    definition:
      "Pounds Per Operator Hour — the productivity metric for OPL/industrial plants. TRSA benchmark band is 115–160.",
    bands: [
      { label: "Elite: 160+ (top decile)", tone: "good" },
      { label: "At benchmark: 115–160", tone: "good" },
      { label: "Below benchmark: under 115 (fix layout/automation)", tone: "warn" },
    ],
    nicksTake:
      "Sellers love quoting PPOH from memory. Make them prove it with a time-and-motion study. Off-by-15% on PPOH equals six figures of phantom EBITDA.",
  },
  utilitiesPctRev: {
    definition:
      "Water, gas and electric as a percentage of total revenue.",
    bands: [
      { label: "Modern store: 18–22%", tone: "good" },
      { label: "Aging equipment: 22–30%", tone: "warn" },
      { label: "Equipment mismatched to tariff: 30%+", tone: "bad" },
    ],
    nicksTake:
      "Anything over 30% means the equipment mix is wrong for your utility tariff. Either re-quote utilities or re-spec the floor — don't buy the deal as-is.",
  },
  laborPctRev: {
    definition: "Loaded labor cost (wages + payroll tax + benefits) as a percentage of revenue.",
    bands: [
      { label: "Self-serve: under 8%", tone: "good" },
      { label: "Hybrid/WDF: 12–18%", tone: "warn" },
      { label: "Bloated: 25%+", tone: "bad" },
    ],
    nicksTake:
      "Labor creeps. The day you sign, it's 15%. Six months in, it's 22%. Underwrite to the higher number from day one.",
  },
  buildingDepr: {
    definition:
      "IRS straight-line depreciation on commercial real estate, 39-year life. Non-cash but lowers your tax bill.",
    bands: [],
    nicksTake:
      "If you own the dirt, this is a paper expense that puts real cash in your pocket every April. OpCo/PropCo structure exists for this reason.",
  },
  equipmentDepr: {
    definition:
      "IRS straight-line depreciation on commercial laundry equipment, 7-year life. Non-cash tax shield.",
    bands: [],
    nicksTake:
      "Section 179 + bonus depreciation can let you write off most equipment year one. Talk to a CPA before you close, not after.",
  },
};

interface Props {
  /** Which metric to explain. */
  metric: MetricKey;
  /** Visible label text. Tooltip is the same regardless. */
  label: string;
  /** Optional extra className on the wrapping span. */
  className?: string;
}

const TONE_CLS: Record<"good" | "warn" | "bad", string> = {
  good: "text-emerald-600 dark:text-emerald-400",
  warn: "text-amber-600 dark:text-amber-400",
  bad: "text-destructive",
};

export default function MetricExplainer({ metric, label, className = "" }: Props) {
  const spec = METRIC_LIBRARY[metric];
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={`inline-flex items-center gap-1 cursor-help ${className}`}
          data-testid={`explainer-${metric}`}
        >
          {label}
          <HelpCircle className="w-3 h-3 opacity-60" aria-hidden="true" />
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-sm space-y-2 p-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </div>
        <p className="text-xs leading-relaxed">{spec.definition}</p>
        {spec.bands.length > 0 && (
          <ul className="space-y-0.5 text-xs">
            {spec.bands.map((b) => (
              <li key={b.label} className={TONE_CLS[b.tone]}>
                • {b.label}
              </li>
            ))}
          </ul>
        )}
        <div className="border-t pt-2 mt-2">
          <div className="flex items-center gap-1 text-xs uppercase tracking-wider text-[hsl(var(--gold,40_50%_58%))] font-semibold mb-1">
            <BadgeCheck className="w-3 h-3" />
            Nick's Logic
          </div>
          <p className="text-xs italic leading-relaxed">{spec.nicksTake}</p>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
