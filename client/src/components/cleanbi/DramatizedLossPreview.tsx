import { motion } from "framer-motion";
import { Link } from "wouter";
import { Lock, AlertTriangle, TrendingDown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GuaranteeBadge } from "@/components/GuaranteeBadge";
import {
  projectedFiveYearLoss,
  monthlyBleedFromLoss,
  formatUSD,
} from "./corpusStats";

interface DramatizedLossPreviewProps {
  score: number | undefined | null;
  grade: string;
  address: string | undefined;
  hasAccess: boolean;
  ctaHref?: string;
  onUnlock?: () => void;
}

// "Confidence Gap" closer. People pay to NOT become the cautionary tale much
// faster than they pay for "data". This block shows non-paying users on a
// real (non-A) address what their five-year cash trap looks like — headline
// number blurred until they unlock. Three rules:
//
//  1. Never render for A-grade or score >= 80 — those locations are upside,
//     not warnings; the verdict banner handles them.
//  2. Never render once user has access (`hasAccess === true`) — this is a
//     conversion surface, not a paid-feature surface.
//  3. The headline dollar amount is a deterministic, transparent function of
//     the CLEANBI score (see corpusStats.projectedFiveYearLoss). No fake
//     precision; rounded to clean thousands. The math is exposed in the
//     locked card so curious buyers can see the formula on unlock.
export function DramatizedLossPreview({
  score,
  grade,
  address,
  hasAccess,
  ctaHref = "/pricing",
  onUnlock,
}: DramatizedLossPreviewProps) {
  // Gate: only render for non-paying users on warning-zone locations.
  // Use canonical grade (from shared/cleanbi-grades.ts: A = 85+, B = 70-84).
  // We deliberately gate on `grade !== "A"` rather than a raw score threshold
  // so the 80-84 band — still B-grade buyers who very much need this warning —
  // isn't silently hidden. If grade is missing, fall back to score >= 85.
  const numericScore = typeof score === "number" ? score : null;
  if (hasAccess) return null;
  if (grade === "A") return null;
  if (!grade && numericScore !== null && numericScore >= 85) return null;

  const loss = projectedFiveYearLoss(numericScore ?? 50);
  const monthlyBleed = monthlyBleedFromLoss(loss);
  const lossLabel = loss > 0 ? formatUSD(loss) : null;

  // Build a blurred display string that visually preserves the digit count
  // of the real number — the user sees a $XXX,XXX-shaped redaction, which
  // reads as "concrete number being hidden" instead of generic Lorem ipsum.
  const blurredLossDisplay = lossLabel
    ? lossLabel.replace(/\d/g, "▓")
    : "$▓▓▓,▓▓▓";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.18, duration: 0.45 }}
      className="mt-5 w-full max-w-2xl"
      data-testid="dramatized-loss-preview"
    >
      <div
        className="relative rounded-xl overflow-hidden border"
        style={{
          background:
            "linear-gradient(135deg, rgba(220, 38, 38, 0.10) 0%, rgba(15, 23, 42, 0.65) 60%, rgba(15, 23, 42, 0.85) 100%)",
          borderColor: "rgba(220, 38, 38, 0.32)",
        }}
      >
        {/* Header strip */}
        <div
          className="flex items-center gap-2 px-4 py-2 border-b"
          style={{
            backgroundColor: "rgba(220, 38, 38, 0.16)",
            borderColor: "rgba(220, 38, 38, 0.28)",
          }}
        >
          <AlertTriangle className="h-3.5 w-3.5 text-red-300" />
          <span className="text-[11px] font-bold uppercase tracking-widest text-red-200">
            Money-Pit Risk Detected
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs text-white/55 uppercase tracking-wider font-semibold mb-2">
            Estimated 5-year cash trap if you buy this address at typical broker pricing
          </p>

          {/* The blurred dollar */}
          <div className="relative inline-block">
            <div
              className="text-4xl sm:text-5xl font-black text-red-300 select-none"
              style={{
                filter: "blur(10px)",
                WebkitFilter: "blur(10px)",
                letterSpacing: "0.02em",
                textShadow: "0 0 24px rgba(220, 38, 38, 0.5)",
              }}
              aria-hidden="true"
              data-testid="text-loss-blurred"
            >
              {blurredLossDisplay}
            </div>
            {/* Lock badge over the blurred number */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div
                className="rounded-full p-2 backdrop-blur-md"
                style={{
                  backgroundColor: "rgba(15, 23, 42, 0.7)",
                  border: "1px solid rgba(220, 38, 38, 0.5)",
                }}
              >
                <Lock className="h-4 w-4 text-red-300" />
              </div>
            </div>
          </div>

          {/* Sub-line: monthly bleed framing */}
          {monthlyBleed > 0 && (
            <p className="mt-3 text-sm text-white/70 leading-relaxed">
              That's roughly{" "}
              <span className="text-red-300 font-bold">
                {formatUSD(monthlyBleed)}
              </span>{" "}
              every single month you own it — money you'll keep paying out
              instead of taking home, for{" "}
              <span className="text-white font-semibold">5 straight years</span>.
            </p>
          )}

          {/* The math row — transparent, no smoke */}
          <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-md p-2.5 bg-white/5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wider text-white/45 font-semibold mb-1">
                CLEANBI score
              </div>
              <div className="text-lg font-black text-white">
                {numericScore ?? "—"}
                <span className="text-xs text-white/40 font-medium"> / 100</span>
              </div>
            </div>
            <div className="rounded-md p-2.5 bg-white/5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wider text-white/45 font-semibold mb-1">
                Performance gap
              </div>
              <div
                className="text-lg font-black"
                style={{ filter: "blur(5px)", WebkitFilter: "blur(5px)" }}
                aria-hidden="true"
              >
                ▓▓%
              </div>
            </div>
            <div className="rounded-md p-2.5 bg-white/5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wider text-white/45 font-semibold mb-1">
                Top fixable risk
              </div>
              <div
                className="text-sm font-bold text-white/90"
                style={{ filter: "blur(5px)", WebkitFilter: "blur(5px)" }}
                aria-hidden="true"
              >
                ▓▓▓▓▓▓ ▓▓▓▓▓
              </div>
            </div>
          </div>

          {/* Address quote — concrete, makes it real */}
          {address && (
            <p
              className="mt-4 text-xs text-white/50 italic truncate"
              data-testid="text-loss-address"
            >
              for: {address}
            </p>
          )}

          {/* CTA row */}
          <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
            {onUnlock ? (
              <Button
                onClick={onUnlock}
                className="bg-red-600 hover:bg-red-700 text-white border-0 font-bold flex-1"
                data-testid="button-unlock-truth"
              >
                <TrendingDown className="h-4 w-4 mr-2" />
                Unlock the Real Number
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Link href={ctaHref} className="flex-1">
                <Button
                  className="bg-red-600 hover:bg-red-700 text-white border-0 font-bold w-full"
                  data-testid="button-unlock-truth"
                >
                  <TrendingDown className="h-4 w-4 mr-2" />
                  Unlock the Real Number
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            )}
          </div>

          {/* 30-day no-questions-asked guarantee — removes purchase risk */}
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-emerald-300/90 font-medium" data-testid="text-loss-guarantee">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
            30-day no-questions-asked guarantee · we refund same hour
          </div>

          {/* Honest disclosure — no fake precision */}
          <p className="mt-3 text-[10px] text-white/40 leading-relaxed">
            Estimate based on your CLEANBI score vs. our 35,000-location corpus
            of independent laundromats. Real number depends on your specific
            financing, rent, and operating assumptions — full math shown after
            unlock.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
