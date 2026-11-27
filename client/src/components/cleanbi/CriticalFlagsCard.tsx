import { AlertTriangle, AlertOctagon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface CriticalFlag {
  code: string;
  severity: "critical" | "warning";
  factor: string;
  message: string;
  value: number;
  threshold: number;
  scoreCap?: number;
}

interface Props {
  flags: CriticalFlag[];
  gradeCapApplied?: boolean;
  rawScoreBeforeCap?: number;
  finalScore?: number;
}

export function CriticalFlagsCard({ flags, gradeCapApplied, rawScoreBeforeCap, finalScore }: Props) {
  if (!flags || flags.length === 0) return null;

  const critical = flags.filter((f) => f.severity === "critical");
  const warnings = flags.filter((f) => f.severity === "warning");
  const hasCritical = critical.length > 0;

  return (
    <Card
      className="border-2"
      style={{
        borderColor: hasCritical ? "rgba(239,68,68,0.4)" : "rgba(251,191,36,0.4)",
        background: hasCritical
          ? "linear-gradient(135deg, rgba(239,68,68,0.04) 0%, transparent 100%)"
          : "linear-gradient(135deg, rgba(251,191,36,0.04) 0%, transparent 100%)",
      }}
      data-testid="card-critical-flags"
    >
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          {hasCritical ? (
            <AlertOctagon className="h-5 w-5 text-red-500" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          )}
          <span>
            {hasCritical
              ? `${critical.length} Critical Risk Flag${critical.length > 1 ? "s" : ""}`
              : `${warnings.length} Risk Warning${warnings.length > 1 ? "s" : ""}`}
          </span>
          {gradeCapApplied && rawScoreBeforeCap !== undefined && finalScore !== undefined && (
            <Badge
              variant="outline"
              className="ml-auto text-xs font-bold border-red-400/40 text-red-600 dark:text-red-400"
              data-testid="badge-grade-capped"
            >
              Grade capped: {rawScoreBeforeCap} → {finalScore}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {gradeCapApplied && rawScoreBeforeCap !== undefined && finalScore !== undefined && (
          <p className="text-xs leading-relaxed text-foreground/75" data-testid="text-cap-explanation">
            This location scored <span className="font-bold text-foreground">{rawScoreBeforeCap}</span> on demographics
            and fundamentals, but an operator hard-rule below caps it at{" "}
            <span className="font-bold text-foreground">{finalScore}</span> regardless — these are deal-killers we've
            learned the expensive way, so the engine won't let a strong neighborhood mask them.
          </p>
        )}
        {flags.map((flag) => (
          <div
            key={flag.code}
            className="flex items-start gap-3 p-3 rounded-md"
            style={{
              background: flag.severity === "critical" ? "rgba(239,68,68,0.06)" : "rgba(251,191,36,0.06)",
            }}
            data-testid={`flag-${flag.code}`}
          >
            <div
              className="w-1 self-stretch rounded-sm shrink-0"
              style={{ background: flag.severity === "critical" ? "#ef4444" : "#fbbf24" }}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="text-xs font-bold text-foreground">{flag.factor}</span>
                <Badge
                  variant="outline"
                  className="text-[9px] font-bold uppercase border-0"
                  style={{
                    backgroundColor:
                      flag.severity === "critical" ? "rgba(239,68,68,0.15)" : "rgba(251,191,36,0.15)",
                    color: flag.severity === "critical" ? "#dc2626" : "#d97706",
                  }}
                >
                  {flag.severity}
                </Badge>
                {flag.scoreCap !== undefined && (
                  <Badge
                    variant="outline"
                    className="text-[9px] font-bold border-0"
                    style={{ backgroundColor: "rgba(0,0,0,0.06)", color: "var(--foreground)" }}
                  >
                    Caps score at {flag.scoreCap}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-foreground/85 leading-relaxed">{flag.message}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
