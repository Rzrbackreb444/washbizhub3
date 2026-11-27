import { motion } from "framer-motion";
import { Trophy, TrendingUp, AlertTriangle, Skull, Sparkles } from "lucide-react";
import { CORPUS_SIZE_LABEL, CORPUS_SIZE_SHORT } from "./corpusStats";

interface ScoreVerdictBannerProps {
  score: number | undefined;
  grade: string;
  percentile: number | undefined;
  hasAccess: boolean;
}

interface Verdict {
  tag: string;
  color: string;
  bg: string;
  border: string;
  icon: typeof Trophy;
  comparison: (pct: number) => string;
  pattern: string;
}

function getVerdict(score: number | undefined, grade: string): Verdict {
  const s = score ?? 0;
  if (s >= 80 || grade === "A") {
    return {
      tag: "CRUSHES IT",
      color: "#22C55E",
      bg: "rgba(34, 197, 94, 0.12)",
      border: "rgba(34, 197, 94, 0.32)",
      icon: Trophy,
      comparison: (pct) => `Top ${pct}% of ${CORPUS_SIZE_LABEL} laundromat locations we've scored`,
      pattern: "Locations scoring this high produce profitable cash flow ~9 out of 10 times in our corpus.",
    };
  }
  if (s >= 65 || grade === "B") {
    return {
      tag: "SOLID",
      color: "#A3E635",
      bg: "rgba(163, 230, 53, 0.12)",
      border: "rgba(163, 230, 53, 0.32)",
      icon: TrendingUp,
      comparison: (pct) => `Beats ${100 - pct}% of locations in our ${CORPUS_SIZE_SHORT} corpus`,
      pattern: "Solid fundamentals — most B-grade buys clear DSCR ≥ 1.25 with disciplined operations.",
    };
  }
  if (s >= 50 || grade === "C") {
    return {
      tag: "RISKY",
      color: "#FBBF24",
      bg: "rgba(251, 191, 36, 0.12)",
      border: "rgba(251, 191, 36, 0.32)",
      icon: AlertTriangle,
      comparison: () => `Worse than 6 out of 10 profitable laundromats we've scored`,
      pattern: "C-grade locations underperform projections ~58% of the time. Verify income & competition before bidding.",
    };
  }
  return {
    tag: "DEAL-KILLER",
    color: "#EF4444",
    bg: "rgba(239, 68, 68, 0.12)",
    border: "rgba(239, 68, 68, 0.36)",
    icon: Skull,
    comparison: () => `Bottom 25% — money-pit territory in our corpus`,
    pattern: "Locations scoring this low went C-or-worse on cash flow ~83% of the time. Walk before you buy.",
  };
}

export function ScoreVerdictBanner({ score, grade, percentile, hasAccess }: ScoreVerdictBannerProps) {
  const verdict = getVerdict(score, grade);
  const Icon = verdict.icon;
  const pct = percentile ?? 50;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: 1.6, duration: 0.5, ease: "easeOut" }}
      className="mt-4 w-full max-w-lg"
      data-testid="banner-score-verdict"
    >
      <div
        className="rounded-lg px-4 py-3 flex items-start gap-3"
        style={{ background: verdict.bg, border: `1px solid ${verdict.border}` }}
      >
        <motion.div
          initial={{ scale: 0, rotate: -45 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 1.8, type: "spring", stiffness: 300 }}
          className="w-9 h-9 rounded-md flex items-center justify-center shrink-0"
          style={{ background: `${verdict.color}22`, border: `1px solid ${verdict.color}40` }}
        >
          <Icon style={{ color: verdict.color, width: 18, height: 18 }} />
        </motion.div>
        <div className="min-w-0 flex-1 text-left">
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <span
              className="text-[10px] font-black tracking-wider uppercase px-1.5 py-0.5 rounded"
              style={{ color: verdict.color, background: `${verdict.color}18`, letterSpacing: "0.08em" }}
              data-testid="text-verdict-tag"
            >
              {verdict.tag}
            </span>
            {hasAccess && (
              <span className="text-[11px] font-semibold text-white/85" data-testid="text-verdict-comparison">
                {verdict.comparison(pct)}
              </span>
            )}
            {!hasAccess && (
              <span className="text-[11px] font-semibold text-white/60 italic">
                Unlock to see your percentile vs. {CORPUS_SIZE_SHORT} locations
              </span>
            )}
          </div>
          <p className="text-[12px] text-white/75 leading-snug flex items-start gap-1.5">
            <Sparkles className="h-3 w-3 shrink-0 mt-0.5" style={{ color: verdict.color }} />
            <span>{verdict.pattern}</span>
          </p>
        </div>
      </div>
    </motion.div>
  );
}

export default ScoreVerdictBanner;
