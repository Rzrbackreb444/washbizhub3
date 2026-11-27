/**
 * ExecutiveSummaryCard — Analysis Summary card: headline, sentiment bullets,
 * bottom line, and map link.
 */
import { motion } from "framer-motion";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FileText,
  CheckCircle2,
  Activity,
  AlertTriangle,
  Map,
} from "lucide-react";
import type { AnalysisResult } from "@/features/cleanbi/types";

interface ExecutiveSummaryCardProps {
  executiveSummary: {
    headline: string;
    bullets: Array<{ label: string; detail: string; sentiment: "positive" | "neutral" | "caution" }>;
    bottomLine: string;
  };
  analysisResult: AnalysisResult;
  gradeColor: string;
}

const SENTIMENT_CONFIG = {
  positive: { color: "#22C55E", icon: CheckCircle2 },
  neutral: { color: "#C8A661", icon: Activity },
  caution: { color: "#FBBF24", icon: AlertTriangle },
} as const;

export function ExecutiveSummaryCard({
  executiveSummary,
  analysisResult,
  gradeColor,
}: ExecutiveSummaryCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 }}
      data-testid="card-executive-summary"
    >
      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="flex items-start gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/10 shrink-0 mt-0.5">
              <FileText className="h-4 w-4 text-[#C8A661]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h3 className="text-sm font-bold text-foreground">
                  Analysis Summary
                </h3>
                <Badge
                  className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] font-bold"
                  style={{
                    backgroundColor: `${gradeColor}15`,
                    color: gradeColor,
                  }}
                >
                  {analysisResult.grade === "Needs Work"
                    ? "Needs Work"
                    : `Grade ${analysisResult.grade}`}
                </Badge>
              </div>
              <p
                className="text-sm text-muted-foreground leading-relaxed"
                data-testid="text-executive-headline"
              >
                {executiveSummary.headline}
              </p>
            </div>
          </div>

          <div className="space-y-2 mb-3">
            {executiveSummary.bullets.map((bullet, i) => {
              const cfg = SENTIMENT_CONFIG[bullet.sentiment];
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.12 + i * 0.06 }}
                  className="flex items-start gap-2.5 rounded-lg p-2.5"
                  style={{
                    backgroundColor: `${cfg.color}08`,
                    border: `1px solid ${cfg.color}12`,
                  }}
                  data-testid={`summary-bullet-${i}`}
                >
                  <cfg.icon
                    className="h-3.5 w-3.5 shrink-0 mt-0.5"
                    style={{ color: cfg.color }}
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-foreground">
                      {bullet.label}
                    </span>
                    <span className="text-xs text-muted-foreground ml-1">
                      — {bullet.detail}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div
            className="rounded-lg p-3"
            style={{
              backgroundColor: `${gradeColor}08`,
              border: `1px solid ${gradeColor}15`,
            }}
          >
            <p
              className="text-xs text-muted-foreground leading-relaxed"
              data-testid="text-bottom-line"
            >
              <span className="font-semibold text-foreground">Bottom line:</span>{" "}
              {executiveSummary.bottomLine}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-border/50">
            <Link
              href={`/cleanbi-map?lat=${analysisResult.lat}&lng=${analysisResult.lng}&zoom=14`}
            >
              <Button
                variant="outline"
                size="sm"
                data-testid="button-view-on-map"
              >
                <Map className="h-3.5 w-3.5 mr-1.5" /> View on Locator Map
              </Button>
            </Link>
            <span className="text-xs text-muted-foreground">
              Explore competitors and nearby locations interactively
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
