import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GitCompareArrows, Trophy, MapPin, Bookmark, Crown, ArrowRight, ArrowLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { CompareItem } from "./CompareBar";
import { CORPUS_SIZE_LABEL, CORPUS_SIZE_SHORT, CORPUS_AVG_SCORE, CORPUS_TOP_BENCHMARK } from "./corpusStats";

interface InlineCompareToggleProps {
  score: number | undefined;
  grade: string;
  address: string;
  city?: string;
  savedDeals: CompareItem[];
  onOpenFullCompare?: () => void;
}

type CompareMode = "city" | "saved" | "top100";

const GRADE_COLOR: Record<string, string> = {
  "A": "#22C55E",
  "B": "#A3E635",
  "C": "#FBBF24",
  "Needs Work": "#C8A661",
};

function gradeFor(score: number): string {
  if (score >= 80) return "A";
  if (score >= 65) return "B";
  if (score >= 50) return "C";
  return "Needs Work";
}

export function InlineCompareToggle({
  score,
  grade,
  address,
  city,
  savedDeals,
  onOpenFullCompare,
}: InlineCompareToggleProps) {
  const [mode, setMode] = useState<CompareMode>("city");
  const myScore = score ?? 0;
  const myColor = GRADE_COLOR[grade] || GRADE_COLOR["Needs Work"];

  const benchmark = useMemo(() => {
    if (mode === "city") {
      // U.S. laundromat-corridor average from our scoring corpus
      return {
        label: city ? `Avg laundromat in ${city}` : "U.S. laundromat avg",
        sublabel: `Across ${CORPUS_SIZE_LABEL} locations we've scored`,
        score: CORPUS_AVG_SCORE,
        color: GRADE_COLOR[gradeFor(CORPUS_AVG_SCORE)],
        icon: MapPin,
      };
    }
    if (mode === "saved") {
      const others = savedDeals.filter(d => d.address !== address);
      if (others.length === 0) {
        return {
          label: "No saved deals yet",
          sublabel: "Add 2+ addresses to your compare set to benchmark",
          score: 0,
          color: "#94a3b8",
          icon: Bookmark,
          empty: true,
        };
      }
      const avg = Math.round(others.reduce((sum, d) => sum + d.score, 0) / others.length);
      return {
        label: `Your saved deal avg (${others.length})`,
        sublabel: others.map(d => d.businessName || d.address.split(",")[0]).slice(0, 3).join(" · "),
        score: avg,
        color: GRADE_COLOR[gradeFor(avg)],
        icon: Bookmark,
      };
    }
    // top100
    return {
      label: "Top 100 locations we've scored",
      sublabel: `The A-grade ceiling out of our ${CORPUS_SIZE_SHORT} corpus — what 'best in class' looks like`,
      score: CORPUS_TOP_BENCHMARK,
      color: GRADE_COLOR["A"],
      icon: Crown,
    };
  }, [mode, city, savedDeals, address]);

  const delta = myScore - benchmark.score;
  const winning = delta > 0;
  const isEmpty = (benchmark as any).empty === true;

  const tabs: { id: CompareMode; label: string; icon: typeof MapPin }[] = [
    { id: "city", label: city ? "City Avg" : "Market Avg", icon: MapPin },
    { id: "saved", label: "Saved Deals", icon: Bookmark },
    { id: "top100", label: "Top 100", icon: Crown },
  ];

  return (
    <Card
      className="overflow-hidden border-border/60"
      data-testid="card-inline-compare"
    >
      <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/10">
            <GitCompareArrows className="h-4 w-4 text-[#C8A661]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground leading-tight">How does this compare?</h3>
            <p className="text-[11px] text-muted-foreground leading-snug">Benchmark this address against the rest</p>
          </div>
        </div>
        {onOpenFullCompare && savedDeals.length > 1 && (
          <button
            onClick={onOpenFullCompare}
            className="text-[11px] font-semibold text-[#C8A661] hover:text-[#D4B574] inline-flex items-center gap-1"
            data-testid="button-open-full-compare"
          >
            Full compare view <ArrowRight className="h-3 w-3" />
          </button>
        )}
      </div>

      <div className="px-3 pt-3 flex gap-1.5 flex-wrap" role="tablist">
        {tabs.map((t) => {
          const TabIcon = t.icon;
          const active = mode === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setMode(t.id)}
              role="tab"
              aria-selected={active}
              className={`text-[11px] font-bold px-2.5 py-1.5 rounded-md inline-flex items-center gap-1.5 transition-colors ${
                active
                  ? "bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/35"
                  : "bg-muted/40 text-muted-foreground border border-transparent hover-elevate"
              }`}
              data-testid={`tab-compare-${t.id}`}
            >
              <TabIcon className="h-3 w-3" />
              {t.label}
            </button>
          );
        })}
      </div>

      <CardContent className="p-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25 }}
          >
            {isEmpty ? (
              <div className="text-center py-6">
                <Bookmark className="h-7 w-7 mx-auto mb-2 text-muted-foreground/50" />
                <p className="text-sm font-semibold text-foreground mb-1">{benchmark.label}</p>
                <p className="text-xs text-muted-foreground">{benchmark.sublabel}</p>
              </div>
            ) : (
              <>
                {/* head-to-head bars */}
                <div className="space-y-3">
                  <CompareRow
                    label="This address"
                    sublabel={address.split(",")[0]}
                    score={myScore}
                    color={myColor}
                    isYou
                  />
                  <CompareRow
                    label={benchmark.label}
                    sublabel={benchmark.sublabel}
                    score={benchmark.score}
                    color={benchmark.color}
                  />
                </div>

                {/* verdict */}
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-4 rounded-md px-3 py-2.5 flex items-center gap-2.5"
                  style={{
                    background: winning ? `${myColor}10` : `${benchmark.color}10`,
                    border: `1px solid ${winning ? myColor : benchmark.color}30`,
                  }}
                  data-testid="compare-verdict"
                >
                  {winning ? (
                    <Trophy className="h-4 w-4 shrink-0" style={{ color: myColor }} />
                  ) : (
                    <ArrowLeft className="h-4 w-4 shrink-0" style={{ color: benchmark.color }} />
                  )}
                  <p className="text-xs font-semibold leading-snug">
                    {winning ? (
                      <>
                        <span style={{ color: myColor }}>+{delta} points</span>
                        <span className="text-foreground/85"> better than {benchmark.label.toLowerCase()}</span>
                      </>
                    ) : delta === 0 ? (
                      <span className="text-foreground/85">Dead even with {benchmark.label.toLowerCase()}</span>
                    ) : (
                      <>
                        <span style={{ color: benchmark.color }}>{delta} points</span>
                        <span className="text-foreground/85"> below {benchmark.label.toLowerCase()} — {Math.abs(delta) >= 15 ? "material gap" : "close, but trailing"}</span>
                      </>
                    )}
                  </p>
                </motion.div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}

interface CompareRowProps {
  label: string;
  sublabel?: string;
  score: number;
  color: string;
  isYou?: boolean;
}

function CompareRow({ label, sublabel, score, color, isYou }: CompareRowProps) {
  return (
    <div data-testid={`compare-row-${isYou ? "you" : "benchmark"}`}>
      <div className="flex items-baseline justify-between gap-2 mb-1">
        <div className="min-w-0 flex items-center gap-1.5">
          {isYou && (
            <span className="text-[9px] font-black tracking-wider uppercase px-1 py-0.5 rounded bg-[#C8A661]/20 text-[#C8A661]">
              YOU
            </span>
          )}
          <span className="text-xs font-semibold text-foreground truncate">{label}</span>
        </div>
        <span className="text-sm font-black tabular-nums shrink-0" style={{ color }}>
          {score}
        </span>
      </div>
      {sublabel && (
        <p className="text-[10px] text-muted-foreground truncate mb-1.5">{sublabel}</p>
      )}
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, score))}%` }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export default InlineCompareToggle;
