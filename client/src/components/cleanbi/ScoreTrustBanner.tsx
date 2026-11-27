import { useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Info, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface InputCompleteness {
  financial: boolean;
  lease: boolean;
  equipment: boolean;
  utilities: boolean;
  operational: boolean;
  anyProvided: boolean;
  verifiedWeight: number;
}

interface ScoreTrustBannerProps {
  scoreType: "location_only" | "full_17_factor";
  inputCompleteness: InputCompleteness;
  onUnlockFull?: () => void;
  className?: string;
}

const FACTOR_LABELS: Array<{ key: keyof Omit<InputCompleteness, "anyProvided" | "verifiedWeight">; label: string }> = [
  { key: "financial", label: "Financials (revenue, EBITDA, debt)" },
  { key: "lease", label: "Lease terms (rent, escalator, term)" },
  { key: "equipment", label: "Equipment (age, condition, count)" },
  { key: "utilities", label: "Utilities (water, gas, electric)" },
  { key: "operational", label: "Operations (turns/day, attendant)" },
];

export function ScoreTrustBanner({
  scoreType,
  inputCompleteness,
  onUnlockFull,
  className,
}: ScoreTrustBannerProps) {
  const [expanded, setExpanded] = useState(false);
  const verifiedPct = Math.round((inputCompleteness.verifiedWeight || 0) * 100);
  const isFull = scoreType === "full_17_factor" && verifiedPct >= 95;

  const headlineColor = isFull ? "#22C55E" : "#C8A661";
  const bgClass = isFull ? "bg-green-500/5 border-green-500/30" : "bg-[#C8A661]/5 border-[#C8A661]/30";

  return (
    <Card className={cn("border", bgClass, className)} data-testid="score-trust-banner">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: headlineColor }} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm" data-testid="text-score-trust-headline">
                  {isFull
                    ? "Verified score — based on your real numbers"
                    : `Location score — ${verifiedPct}% verified`}
                </span>
                <Badge
                  variant="outline"
                  className="text-xs"
                  style={{ borderColor: headlineColor, color: headlineColor }}
                  data-testid="badge-score-type"
                >
                  {isFull ? "Full 17-factor" : "Location only"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {isFull
                  ? "All factors backed by data you provided. This grade reflects the actual deal."
                  : "Demographics + competition only. Financial, lease, equipment & operational factors are NOT measured in this score."}
              </p>
            </div>
          </div>
          {!isFull && onUnlockFull && (
            <Button
              size="sm"
              onClick={onUnlockFull}
              className="flex-shrink-0"
              data-testid="button-unlock-full-score"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Add financials for full grade
            </Button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover-elevate active-elevate-2 rounded px-2 py-1 -mx-2"
          data-testid="button-toggle-trust-details"
        >
          <Info className="w-3 h-3" />
          {expanded ? "Hide" : "Show"} what's measured vs not measured
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>

        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="space-y-2 pt-2 border-t border-border"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <div className="flex items-center gap-2 text-xs p-2 rounded bg-green-500/10">
                <span className="text-green-500">✓</span>
                <span>Demographics, density, income (Census)</span>
              </div>
              <div className="flex items-center gap-2 text-xs p-2 rounded bg-green-500/10">
                <span className="text-green-500">✓</span>
                <span>Competition + market saturation (Google Places)</span>
              </div>
              {FACTOR_LABELS.map(({ key, label }) => {
                const measured = inputCompleteness[key];
                return (
                  <div
                    key={key}
                    className={cn(
                      "flex items-center gap-2 text-xs p-2 rounded",
                      measured ? "bg-green-500/10" : "bg-muted/50",
                    )}
                    data-testid={`trust-factor-${key}`}
                  >
                    <span className={measured ? "text-green-500" : "text-muted-foreground"}>
                      {measured ? "✓" : "—"}
                    </span>
                    <span className={measured ? "" : "text-muted-foreground"}>{label}</span>
                  </div>
                );
              })}
            </div>
            {!isFull && (
              <p className="text-xs text-muted-foreground pt-1">
                Adding the missing inputs unlocks the full 17-factor model — the same one used by professional buyers
                during due diligence.
              </p>
            )}
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}

export default ScoreTrustBanner;
