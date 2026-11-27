/**
 * KeyInfluencersCard — Power-BI-style "Key Influencers" panel for CLEANBI.
 *
 * Takes the 17-factor breakdown and surfaces the 5 highest-leverage
 * factors holding the score back. For each, we report the *additive*
 * lift in CLEANBI points if that factor moved to a perfect 100. This
 * is the "formula king flex" the founder asked for: instead of just
 * showing scores, we show *which knob moves the dial the most*.
 *
 * Math: lift = (weight / 100) * (100 - score). Weight is in % units
 * (e.g. 10 means 10% — matches the FactorBreakdown convention).
 *
 * Pure presentational — accepts the same Factor[] shape FactorBreakdown
 * uses, so it drops in anywhere we have the 17-factor data at hand.
 */
import { useMemo } from "react";
import { motion } from "framer-motion";
import { TrendingUp, ArrowUpRight, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface Factor {
  name: string;
  score: number;
  weight: number; // percent units (10 = 10%)
  category?: string;
}

interface KeyInfluencersCardProps {
  factors: Factor[];
  /** How many influencers to show. Default 5. */
  topN?: number;
  /** Optional caller-provided headline. */
  title?: string;
  className?: string;
}

interface Influencer extends Factor {
  liftPoints: number; // additive CLEANBI score lift if factor → 100
}

function rankInfluencers(factors: Factor[], topN: number): Influencer[] {
  // We only consider factors that *can* move (score < 100). Perfect
  // factors are already pulling their full weight — there's no upside
  // story to tell about them.
  const movable = factors
    .filter((f) => f.score < 100 && f.weight > 0)
    .map<Influencer>((f) => ({
      ...f,
      // weight is in percent units. e.g. weight=10, score=50 →
      // lift = 0.10 * 50 = 5 points if pushed to 100.
      liftPoints: (f.weight / 100) * (100 - f.score),
    }))
    .sort((a, b) => b.liftPoints - a.liftPoints);

  return movable.slice(0, topN);
}

function formatLift(points: number): string {
  if (points >= 1) return `+${points.toFixed(1)} pts`;
  if (points >= 0.1) return `+${points.toFixed(1)} pts`;
  return `+${points.toFixed(2)} pts`;
}

function liftColor(points: number): string {
  if (points >= 4) return "#C8A661"; // gold — biggest movers
  if (points >= 2) return "#22C55E";
  if (points >= 1) return "#3B82F6";
  return "#94A3B8";
}

export function KeyInfluencersCard({
  factors,
  topN = 5,
  title = "What's holding your score back",
  className,
}: KeyInfluencersCardProps) {
  const influencers = useMemo(() => rankInfluencers(factors, topN), [factors, topN]);
  const totalUpside = useMemo(
    () => influencers.reduce((sum, i) => sum + i.liftPoints, 0),
    [influencers],
  );

  if (influencers.length === 0) {
    return (
      <Card className={cn("overflow-hidden", className)} data-testid="key-influencers-card">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="w-5 h-5 text-[#C8A661]" />
            Perfect score
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Every factor in the 17-factor model is at 100. Nothing holding this score back —
            this is as good as the model gets.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("overflow-hidden", className)} data-testid="key-influencers-card">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 text-lg">
          <span className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#C8A661]" />
            {title}
          </span>
          <Badge
            variant="outline"
            className="text-xs font-semibold"
            style={{ borderColor: "#C8A661", color: "#C8A661" }}
            data-testid="badge-total-upside"
          >
            +{totalUpside.toFixed(1)} pts upside
          </Badge>
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Top {influencers.length} factors weighted by impact. Each row shows the additional CLEANBI
          points you'd gain if that factor reached optimal.
        </p>
      </CardHeader>

      <CardContent className="space-y-3">
        {influencers.map((inf, index) => {
          const color = liftColor(inf.liftPoints);
          return (
            <motion.div
              key={inf.name}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.06 }}
              className="rounded-lg border border-border/60 bg-muted/30 p-3"
              data-testid={`influencer-row-${index}`}
            >
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold flex-shrink-0"
                    style={{ backgroundColor: `${color}20`, color }}
                  >
                    {index + 1}
                  </div>
                  <span className="font-semibold text-sm truncate">{inf.name}</span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge
                    variant="outline"
                    className="text-xs"
                    style={{ borderColor: color, color }}
                    data-testid={`influencer-lift-${index}`}
                  >
                    <ArrowUpRight className="w-3 h-3 mr-0.5" />
                    {formatLift(inf.liftPoints)}
                  </Badge>
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>
                  Now <span className="font-semibold text-foreground">{inf.score}</span>/100
                </span>
                <span>·</span>
                <span>
                  Weight <span className="font-semibold text-foreground">{inf.weight}%</span>
                </span>
              </div>
              <Progress
                value={inf.score}
                className="h-1.5 mt-2"
                style={{ ["--progress-background" as string]: color }}
              />
            </motion.div>
          );
        })}

        <p className="text-xs text-muted-foreground pt-2 border-t border-border/40">
          Ranked by{" "}
          <code className="text-[10px] bg-muted px-1 py-0.5 rounded">weight × (100 − score)</code>{" "}
          — the same math the engine uses to compute your total. Closing the top gap moves the dial
          the most.
        </p>
      </CardContent>
    </Card>
  );
}

export default KeyInfluencersCard;
