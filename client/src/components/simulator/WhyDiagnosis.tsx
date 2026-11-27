/**
 * WhyDiagnosis — reads the actual SimulationResult and surfaces 2–5 plain-
 * English root causes for why the deal works (or doesn't).
 *
 * Renders right under the year-end results card. Computes its findings from
 * real ratios (DSCR, cash-on-cash, IRR, utility drag, labor drag, payback,
 * PPOH if OPL). Each finding is tagged BAD / WARN / GOOD with a plain-English
 * explanation. Top of card carries Nick's overall verdict: BUY / RENEGOTIATE
 * / PASS — derived deterministically from DSCR + IRR + cash-on-cash.
 */

import { CheckCircle2, AlertTriangle, XCircle, BadgeCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { SimulationResult } from "@shared/simulator-types";

type Tone = "good" | "warn" | "bad";

interface Finding {
  tone: Tone;
  headline: string;
  detail: string;
}

interface Verdict {
  label: "BUY" | "RENEGOTIATE" | "PASS";
  color: string;
  oneLiner: string;
}

function deriveVerdict(r: SimulationResult): Verdict {
  const { dscr, cashOnCashPct, dcfIrrPct, irrPct } = r.yearTotals;
  // Prefer DCF IRR; fall back to Y1 IRR only if DCF wasn't computed.
  // Use Number.isFinite + explicit nullish so a real 0% IRR doesn't silently
  // fall back to irrPct.
  const irr = Number.isFinite(dcfIrrPct) && dcfIrrPct !== 0 ? dcfIrrPct : irrPct;

  // PASS: cannot service debt
  if (dscr > 0 && dscr < 1.0) {
    return {
      label: "PASS",
      color: "bg-destructive text-white",
      oneLiner: "The store cannot pay its own loan. Walk away or re-price hard.",
    };
  }
  // PASS: zero or negative IRR — capital destruction
  if (irr <= 0) {
    return {
      label: "PASS",
      color: "bg-destructive text-white",
      oneLiner: "10-year IRR is zero or negative. You'd lose money on every dollar deployed.",
    };
  }
  // RENEGOTIATE: marginal DSCR, mediocre IRR, or actually-negative cash-on-cash.
  // Note: thin (0–5%) Y1 cash-on-cash alone doesn't trip this — many healthy
  // deals have lean year-one CoC due to ramp/CapEx.
  if ((dscr > 0 && dscr < 1.25) || cashOnCashPct < 0 || irr < 10) {
    return {
      label: "RENEGOTIATE",
      color: "bg-amber-500 text-black",
      oneLiner: "The numbers are thin. Cut the price 10–20% or improve operations before you close.",
    };
  }
  // BUY: clears all hurdles
  return {
    label: "BUY",
    color: "bg-emerald-600 text-white",
    oneLiner: "DSCR, cash-on-cash and IRR all clear institutional hurdles. This one pencils.",
  };
}

function buildFindings(r: SimulationResult): Finding[] {
  const findings: Finding[] = [];
  const yt = r.yearTotals;
  const rev = yt.revenue || 1;
  const utilitiesCost = yt.utilitiesCost ?? 0;
  const laborCost = yt.laborCost ?? 0;
  const bodSurchargeCost = yt.bodSurchargeCost ?? 0;

  // 1. DSCR
  if (yt.dscr > 0) {
    if (yt.dscr < 1.0) {
      findings.push({
        tone: "bad",
        headline: `DSCR ${yt.dscr.toFixed(2)} — store can't pay its loan`,
        detail:
          "NOI doesn't cover annual debt service. SBA underwriting requires 1.25. At this price the deal is structurally broken.",
      });
    } else if (yt.dscr < 1.25) {
      findings.push({
        tone: "warn",
        headline: `DSCR ${yt.dscr.toFixed(2)} — below SBA floor`,
        detail:
          "SBA wants 1.25 minimum. Lender will require larger down payment or seller carry to close. Negotiate price down.",
      });
    } else {
      findings.push({
        tone: "good",
        headline: `DSCR ${yt.dscr.toFixed(2)} — clears SBA underwriting`,
        detail:
          "Comfortable cushion above the 1.25 floor. Lenders will compete for this deal.",
      });
    }
  }

  // 2. Cash-on-cash
  if (yt.cashOnCashPct < 0) {
    findings.push({
      tone: "bad",
      headline: `Cash-on-cash ${yt.cashOnCashPct}% — you'd subsidize the store`,
      detail:
        "Year one, the store loses cash after debt service. You'd write personal checks to keep it open.",
    });
  } else if (yt.cashOnCashPct < 5) {
    findings.push({
      tone: "warn",
      headline: `Cash-on-cash ${yt.cashOnCashPct}% — thin yield on your down payment`,
      detail:
        "Below 5% you're earning less on your equity than a Treasury bill, with infinitely more headache.",
    });
  } else if (yt.cashOnCashPct >= 10) {
    findings.push({
      tone: "good",
      headline: `Cash-on-cash ${yt.cashOnCashPct}% — strong year-one yield`,
      detail:
        "Double-digit yield on invested capital from day one. This pays your bills while equity builds.",
    });
  }

  // 3. IRR (prefer DCF if present)
  const irr = yt.dcfIrrPct || yt.irrPct;
  if (irr < 0) {
    findings.push({
      tone: "bad",
      headline: `10-year IRR ${irr}% — destroys capital`,
      detail:
        "Including terminal value, you finish the holding period with less than you put in. The math says no.",
    });
  } else if (irr < 8) {
    findings.push({
      tone: "warn",
      headline: `IRR ${irr}% — below your hurdle rate`,
      detail:
        "Single-digit IRR doesn't compensate for operating risk. Index funds clear this without weekend repair calls.",
    });
  } else if (irr >= 15) {
    findings.push({
      tone: "good",
      headline: `IRR ${irr}% — institutional-grade return`,
      detail:
        "Beats most private-equity hurdle rates. This is the kind of deal funds outbid you for.",
    });
  }

  // 4. Utility drag
  const utilPct = (utilitiesCost / rev) * 100;
  if (utilPct >= 30) {
    findings.push({
      tone: "bad",
      headline: `Utilities ${utilPct.toFixed(0)}% of revenue — equipment mismatched to tariff`,
      detail:
        "Anything over 30% means the floor is wrong for the local water/gas rates. Either re-quote utilities or re-spec the equipment before close.",
    });
  } else if (utilPct >= 22) {
    findings.push({
      tone: "warn",
      headline: `Utilities ${utilPct.toFixed(0)}% of revenue — aging equipment`,
      detail:
        "Modern soft-mount washers + high-efficiency dryers usually run 18–22%. Budget a CapEx refresh.",
    });
  }

  // 5. Labor drag — thresholds scale by operating mode.
  // Coin-op self-serve runs lean (8-12%); hybrid adds attendant + WDF folder
  // (16-22%); full-service is labor-heavy by design (25-32%); OPL plants are
  // production lines where labor is the largest cost (30-38%).
  if (laborCost > 0) {
    const laborPct = (laborCost / rev) * 100;
    // Legacy results in DB may lack meta.operatingMode — default to self-serve.
    const mode = r.meta.operatingMode ?? "self-serve";
    const bands: Record<typeof mode, { bad: number; warn: number; healthy: string }> = {
      "self-serve": { bad: 12, warn: 8, healthy: "5–8%" },
      hybrid: { bad: 22, warn: 16, healthy: "12–18%" },
      "full-service": { bad: 32, warn: 25, healthy: "20–28%" },
      opl: { bad: 38, warn: 30, healthy: "26–34%" },
    };
    const band = bands[mode];
    if (laborPct >= band.bad) {
      findings.push({
        tone: "bad",
        headline: `Labor ${laborPct.toFixed(0)}% of revenue — bloated for a ${mode} store`,
        detail: `A healthy ${mode} store runs ${band.healthy}. At this ratio the store works for the staff, not the owner. Cut hours, automate intake, or re-spec the labor model.`,
      });
    } else if (laborPct >= band.warn) {
      findings.push({
        tone: "warn",
        headline: `Labor ${laborPct.toFixed(0)}% of revenue — at the ceiling for a ${mode} store`,
        detail: `Best-in-class ${mode} stores run ${band.healthy}. You're at the edge — track weekly hours and watch payroll creep.`,
      });
    }
  }

  // 6. Payback
  if (yt.paybackYears > 0) {
    if (yt.paybackYears > 10) {
      findings.push({
        tone: "bad",
        headline: `Payback ${yt.paybackYears} years — longer than equipment life`,
        detail:
          "You'd be re-investing in new washers before you've recovered the original purchase price. Compounding loss.",
      });
    } else if (yt.paybackYears <= 5 && yt.paybackYears > 0) {
      findings.push({
        tone: "good",
        headline: `Payback ${yt.paybackYears} years — fast capital recovery`,
        detail:
          "Get your principal back inside half the equipment lifecycle. Everything after that is gravy.",
      });
    }
  }

  // 7. BOD surcharge (commercial only)
  if (bodSurchargeCost > 0) {
    const pct = (bodSurchargeCost / rev) * 100;
    if (pct >= 3) {
      findings.push({
        tone: "warn",
        headline: `Sewer/BOD surcharge ${formatUsd(bodSurchargeCost)}/yr — usually missed`,
        detail:
          "Commercial wash water exceeds municipal BOD/TSS limits. Check the seller's pro forma — this line is missing on 90% of commercial deals.",
      });
    }
  }

  // Cap at top 5 findings, ordered worst-first
  const order: Record<Tone, number> = { bad: 0, warn: 1, good: 2 };
  return findings.sort((a, b) => order[a.tone] - order[b.tone]).slice(0, 5);
}

function formatUsd(n: number): string {
  if (Math.abs(n) >= 1000) return `$${Math.round(n / 1000)}k`;
  return `$${Math.round(n).toLocaleString()}`;
}

const TONE_ICON = {
  good: <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />,
  warn: <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />,
  bad: <XCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />,
};

interface Props {
  result: SimulationResult;
}

export default function WhyDiagnosis({ result }: Props) {
  const verdict = deriveVerdict(result);
  const findings = buildFindings(result);

  return (
    <Card data-testid="why-diagnosis" className="ring-1 ring-[hsl(var(--gold,40_50%_58%))]/15 shadow-sm">
      <CardContent className="p-5 md:p-6">
        <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[hsl(var(--gold,40_50%_58%))] font-semibold mb-1">
              <BadgeCheck className="w-3.5 h-3.5" />
              Nick's verdict
            </div>
            <h3 className="text-lg font-semibold" data-testid="text-verdict-oneliner">
              {verdict.oneLiner}
            </h3>
          </div>
          <Badge
            className={`${verdict.color} text-sm px-3 py-1 font-bold tracking-wider`}
            data-testid="badge-verdict"
          >
            {verdict.label}
          </Badge>
        </div>

        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
          Why
        </div>
        <ul className="space-y-3">
          {findings.map((f, i) => (
            <li
              key={i}
              className="flex items-start gap-2 text-sm"
              data-testid={`finding-${i}`}
            >
              {TONE_ICON[f.tone]}
              <div>
                <div className="font-medium leading-snug">{f.headline}</div>
                <div className="text-muted-foreground text-xs mt-0.5 leading-relaxed">
                  {f.detail}
                </div>
              </div>
            </li>
          ))}
          {findings.length === 0 && (
            <li className="text-sm text-muted-foreground italic">
              All metrics are mid-range — no red flags, no standout strengths.
            </li>
          )}
        </ul>
      </CardContent>
    </Card>
  );
}
