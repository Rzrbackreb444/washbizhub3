/**
 * ScenarioCompareCard — one of the 6 optimizer-output cards rendered after
 * the time-lapse completes. The "winner" gets a highlighted border + badge.
 */

import { motion } from "framer-motion";
import { Trophy } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { OptimizerScenario } from "@shared/simulator-types";

function formatUsd(n: number): string {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs >= 1000) return `${sign}$${Math.round(abs / 1000)}k`;
  return `${sign}$${Math.round(abs).toLocaleString()}`;
}

interface Props {
  scenario: OptimizerScenario;
  /** Index in the row, used to stagger the entrance animation. */
  index: number;
}

export default function ScenarioCompareCard({ scenario, index }: Props) {
  const isWinner = scenario.isWinner;
  const isPositiveLift = scenario.liftAnnual > 0;
  const isBaseline = scenario.id === "current";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.35 }}
      data-testid={`scenario-card-${scenario.id}`}
    >
      <Card
        className={`hover-elevate ${
          isWinner
            ? "border-2 border-[hsl(var(--gold,40_50%_58%))] shadow-md"
            : "ring-1 ring-border/60"
        }`}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="font-semibold text-sm" data-testid={`scenario-name-${scenario.id}`}>
              {scenario.name}
            </div>
            {isWinner && (
              <Badge className="bg-[hsl(var(--gold,40_50%_58%))] text-black gap-1 shrink-0">
                <Trophy className="w-3 h-3" />
                Winner
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mb-3">{scenario.description}</p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">
                NOI
              </div>
              <div
                className="text-xl font-bold tabular-nums"
                data-testid={`scenario-noi-${scenario.id}`}
              >
                {formatUsd(scenario.noi)}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">
                {isBaseline ? "Baseline" : "Lift / yr"}
              </div>
              <div
                className={`text-xl font-bold tabular-nums ${
                  isBaseline
                    ? "text-muted-foreground"
                    : isPositiveLift
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-destructive"
                }`}
                data-testid={`scenario-lift-${scenario.id}`}
              >
                {isBaseline
                  ? "—"
                  : `${isPositiveLift ? "+" : ""}${formatUsd(scenario.liftAnnual)}`}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
