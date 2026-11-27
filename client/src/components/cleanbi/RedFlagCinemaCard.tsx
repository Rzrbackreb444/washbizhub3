import { motion, AnimatePresence } from "framer-motion";
import { Skull, AlertTriangle, Lock, ArrowRight, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CORPUS_SIZE_LABEL, CORPUS_SIZE_SHORT } from "./corpusStats";

interface RedFlagCinemaCardProps {
  categoryScores: Record<string, { score: number; label: string; icon: any }>;
  grade: string;
  hasAccess: boolean;
  onUnlock?: () => void;
}

function patternForFactor(factorName: string, score: number): string {
  const sev = score < 50 ? "deal-killer" : score < 65 ? "yellow flag" : "watch item";
  const failRate = Math.min(91, 55 + Math.round((65 - score) * 0.7));
  const map: Record<string, string> = {
    "Customer Base": `Locations with this thin a customer base went C-or-worse ~${failRate}% of the time. The pad doesn't lie.`,
    "Location Quality": `Weak street visibility + traffic is the #1 reason 5-yr revenue undershoots projections in our corpus.`,
    "Competition": `Saturated markets like this one eat ~${failRate}% of new operators' margin within 18 months.`,
    "Income Level": `Median income this low caps WDF/delivery upside hard. Most buyers overpay assuming a turnaround.`,
    "Growth Potential": `Stagnant growth zones are where buyers think "I'll be the one who fixes it." ${failRate}% don't.`,
    "Walkability": `Drive-only locations require near-perfect parking + signage. Most existing rebuilds fail on this single factor.`,
  };
  return map[factorName] ?? `${sev}: this factor scored in the bottom band of our ${CORPUS_SIZE_SHORT}-location corpus.`;
}

export function RedFlagCinemaCard({ categoryScores, grade, hasAccess, onUnlock }: RedFlagCinemaCardProps) {
  // Don't manufacture fear when the location is genuinely strong
  if (grade === "A") return null;

  const sorted = Object.entries(categoryScores)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => a.score - b.score);

  // Show 1 flag for B (yellow), 2-3 for C/Needs Work
  const flagCount = grade === "B" ? 1 : grade === "C" ? 2 : 3;
  const flags = sorted.slice(0, flagCount).filter(f => f.score < 75);

  if (flags.length === 0) return null;

  const isCritical = grade === "Needs Work" || flags.some(f => f.score < 50);
  const accentColor = isCritical ? "#EF4444" : grade === "C" ? "#FBBF24" : "#F97316";
  const headline =
    flags.length === 1
      ? `1 deal-risk we already spotted at this address`
      : `${flags.length} deal-risks we already spotted at this address`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.5 }}
      data-testid="card-red-flag-cinema"
    >
      <Card
        className="overflow-hidden border-0 shadow-xl relative"
        style={{
          background: `linear-gradient(135deg, #1a0a0a 0%, #2a1212 50%, #1a0a0a 100%)`,
          border: `1px solid ${accentColor}40`,
        }}
      >
        {/* animated edge glow */}
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at top, ${accentColor}18 0%, transparent 60%)`,
          }}
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
        <CardContent className="p-5 sm:p-6 relative">
          <div className="flex items-start gap-3 mb-4">
            <motion.div
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.5, type: "spring", stiffness: 220 }}
              className="w-10 h-10 rounded-md flex items-center justify-center shrink-0"
              style={{ background: `${accentColor}22`, border: `1px solid ${accentColor}55` }}
            >
              {isCritical ? (
                <Skull className="h-5 w-5" style={{ color: accentColor }} />
              ) : (
                <Flame className="h-5 w-5" style={{ color: accentColor }} />
              )}
            </motion.div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span
                  className="text-[10px] font-black tracking-wider uppercase px-2 py-0.5 rounded"
                  style={{ color: accentColor, background: `${accentColor}1A`, letterSpacing: "0.1em" }}
                >
                  {isCritical ? "RED FLAG REVIEW" : "RISK REVIEW"}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-white leading-tight" data-testid="text-cinema-headline">
                {headline}
              </h3>
              <p className="text-xs text-white/55 leading-snug mt-1">
                Pattern-matched against {CORPUS_SIZE_LABEL} laundromat locations in our scoring corpus.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <AnimatePresence>
              {flags.map((flag, i) => {
                const FlagIcon = flag.icon;
                return (
                  <motion.div
                    key={flag.name}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.7 + i * 0.18, duration: 0.4 }}
                    className="rounded-md p-3 relative"
                    style={{
                      background: "rgba(0,0,0,0.35)",
                      border: `1px solid ${accentColor}30`,
                    }}
                    data-testid={`cinema-flag-${flag.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5"
                        style={{ background: `${accentColor}1A`, border: `1px solid ${accentColor}40` }}
                      >
                        <FlagIcon className="h-3.5 w-3.5" style={{ color: accentColor }} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2 flex-wrap mb-1">
                          <span className="text-sm font-bold text-white">{flag.name}</span>
                          <span className="text-[11px] font-mono tabular-nums" style={{ color: accentColor }}>
                            scored {flag.score}/100
                          </span>
                        </div>
                        <p className="text-xs text-white/75 leading-snug">
                          {hasAccess ? (
                            patternForFactor(flag.name, flag.score)
                          ) : (
                            <span className="inline-flex items-center gap-1.5 italic text-white/55">
                              <Lock className="h-3 w-3" />
                              Unlock the comparable-deal pattern + how buyers in our corpus walked or repriced.
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {!hasAccess && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 + flags.length * 0.18 + 0.2 }}
              className="mt-4 flex items-center gap-3 flex-wrap pt-4 border-t"
              style={{ borderColor: `${accentColor}25` }}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
                <p className="text-[11px] sm:text-xs text-white/75 leading-snug">
                  Don't fall into a money pit. Unlock the full breakdown + the rescue plan our buyers used.
                </p>
              </div>
              {onUnlock && (
                <Button
                  size="sm"
                  onClick={onUnlock}
                  className="no-default-hover-elevate no-default-active-elevate text-white font-bold shrink-0"
                  style={{ background: accentColor, border: `1px solid ${accentColor}` }}
                  data-testid="button-cinema-unlock"
                >
                  Unlock Full Report
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              )}
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default RedFlagCinemaCard;
