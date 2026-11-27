/**
 * Compact 3-up grid of lender verdicts (SBA / Conventional / USDA B&I).
 * Each chip shows the lender name, status pill, and the dominant failing
 * reason or caveat. Designed to sit directly under the SBA red stamp on
 * the Year-end results card so the buyer immediately sees all three
 * financing paths at once.
 */
import { CheckCircle2, AlertCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LenderVerdict } from "@shared/simulator-types";

interface Props {
  sba: LenderVerdict;
  conventional: LenderVerdict;
  usda: LenderVerdict;
}

const STATUS_STYLES: Record<LenderVerdict["status"], { bg: string; border: string; text: string; Icon: typeof CheckCircle2; label: string }> = {
  ready:     { bg: "bg-emerald-500/10 dark:bg-emerald-500/15", border: "border-emerald-500/30", text: "text-emerald-700 dark:text-emerald-300", Icon: CheckCircle2, label: "Ready" },
  marginal:  { bg: "bg-amber-500/10 dark:bg-amber-500/15",   border: "border-amber-500/30",   text: "text-amber-700 dark:text-amber-300",   Icon: AlertCircle,  label: "Marginal" },
  rejected:  { bg: "bg-rose-500/10 dark:bg-rose-500/15",     border: "border-rose-500/30",    text: "text-rose-700 dark:text-rose-300",     Icon: XCircle,      label: "Rejected" },
};

function VerdictChip({ v }: { v: LenderVerdict }) {
  const s = STATUS_STYLES[v.status];
  const headline = v.reasons[0] ?? v.caveats?.[0] ?? "Clears all underwriting gates.";
  return (
    <div
      className={cn("border rounded-md p-3 flex flex-col gap-1.5", s.bg, s.border)}
      data-testid={`chip-verdict-${v.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide">{v.name}</span>
        <span className={cn("inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider", s.text)}>
          <s.Icon className="w-3 h-3" />
          {s.label}
        </span>
      </div>
      <div className="text-[11px] text-muted-foreground leading-snug line-clamp-2">{headline}</div>
      <div className="text-[10px] text-muted-foreground/80 font-mono">
        DSCR {v.dscrYear1.toFixed(2)} · DY {(v.debtYieldYear1 * 100).toFixed(1)}%
      </div>
    </div>
  );
}

export default function LenderVerdictChips({ sba, conventional, usda }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" data-testid="grid-lender-verdicts">
      <VerdictChip v={sba} />
      <VerdictChip v={conventional} />
      <VerdictChip v={usda} />
    </div>
  );
}
