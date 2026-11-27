/**
 * ScoreHeroCard — the dark grade hero card. Contains:
 *   - CLEANBIGradeBadge (animated)
 *   - Business name / address copy button
 *   - Grade label + timestamp badge
 *   - ScoreVerdictBanner
 *   - CleanbiScoreGauge (paid only)
 *   - DramatizedLossPreview
 *   - AI insight (full/blurred)
 *   - Location type badge
 *   - CLEANMethodologyStrip (compact)
 *   - Headline metrics grid (paid) OR grade-locked teaser (free)
 *   - "Next Step For This Address" action bar
 *   - AAdvantage equipment cross-sell (A/B grades)
 */
import { motion } from "framer-motion";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Info,
  MapPin,
  Copy,
  Clock,
  Sparkles,
  Lock,
  Building2,
  Store,
  Users,
  DollarSign,
  Award,
  TrendingUp,
  Briefcase,
  FileText,
  GitCompareArrows,
  ExternalLink,
  Wrench,
} from "lucide-react";
import {
  CLEANBIGradeBadge,
} from "@/components/cleanbi/CLEANBIGradeBadge";
import { ScoreVerdictBanner } from "@/components/cleanbi/ScoreVerdictBanner";
import { CleanbiScoreGauge } from "@/components/cleanbi/CleanbiScoreGauge";
import { DramatizedLossPreview } from "@/components/cleanbi/DramatizedLossPreview";
import { CLEANMethodologyStrip } from "@/components/cleanbi/CLEANMethodologyStrip";
import {
  GRADE_LABELS,
  GRADE_COLORS,
  GRADE_BG,
  OPPORTUNITY_LEVELS as OPPORTUNITY_LABELS,
  GRADE_EBITDA_RANGE as EBITDA_RANGE,
  type CLEANBIGrade,
} from "@shared/cleanbi-grades";
import type { AnalysisResult } from "@/features/cleanbi/types";

interface LocationIntelligence {
  locationType: "existing_laundromat" | "potential_site" | "market_opportunity" | "other_business";
  locationTypeSignals: string[];
  locationTypeConfidence: number;
}

interface ScoreHeroCardProps {
  analysisResult: AnalysisResult;
  hasAnalysisAccess: boolean;
  hasQuickLookAccess: boolean;
  businessName: string;
  gradeColor: string;
  gradeBg: string;
  percentile: number;
  analysisTimestamp: Date | null;
  aiInsight: string | null;
  locationIntelligence: LocationIntelligence | null;
  setShowUpgradeModal: (v: boolean) => void;
  setShowSampleModal: (v: boolean) => void;
  handleBuyReport: () => void;
  isReportCheckingOut: boolean;
  toast: (opts: { title: string; description?: string; variant?: "destructive" }) => void;
  trackEvent: (name: string, category: string, label?: string, value?: number) => void;
}

export function ScoreHeroCard({
  analysisResult,
  hasAnalysisAccess,
  hasQuickLookAccess,
  businessName,
  gradeColor,
  gradeBg,
  percentile,
  analysisTimestamp,
  aiInsight,
  locationIntelligence,
  setShowUpgradeModal,
  setShowSampleModal,
  handleBuyReport,
  isReportCheckingOut,
  toast,
  trackEvent,
}: ScoreHeroCardProps) {
  const rawGrade = (analysisResult.grade || "").trim();
  const isNeedsWork = /needs\s*work/i.test(rawGrade);
  const g = rawGrade.toUpperCase().charAt(0);
  const consultCopy = isNeedsWork
    ? "Get a 2nd Opinion — $399"
    : g === "A" || g === "B"
      ? "Lock In the Winner — $399"
      : "Get a Pro Consultation — $399";
  const consultUrl = `/washbizhub-consulting?address=${encodeURIComponent(analysisResult.address)}&grade=${encodeURIComponent(analysisResult.grade || "")}&score=${encodeURIComponent(String(analysisResult.cleanbiScore ?? ""))}&utm_source=washbizhub&utm_medium=cleanbi_explorer&utm_campaign=consult_warm_handoff`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Card
        className="overflow-hidden border-0 shadow-xl"
        style={{
          background:
            "linear-gradient(145deg, #09152B 0%, #0E2044 50%, #091830 100%)",
        }}
        data-testid="card-grade-hero"
      >
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col items-center text-center mb-6">
            {/* Grade badge */}
            <div className="mb-5">
              <CLEANBIGradeBadge
                score={
                  hasAnalysisAccess || hasQuickLookAccess
                    ? analysisResult.cleanbiScore
                    : undefined
                }
                grade={analysisResult.grade}
                size="xl"
                percentile={
                  hasAnalysisAccess || hasQuickLookAccess ? percentile : undefined
                }
                showPercentile={hasAnalysisAccess || hasQuickLookAccess}
                animated={true}
              />
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  className="flex items-center gap-1.5 text-white/35 hover:text-white/65 transition-colors text-xs mb-3 cursor-pointer"
                  data-testid="button-methodology-info"
                >
                  <Info className="h-3 w-3" />
                  <span>17-factor methodology — operator-built</span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-[300px] text-xs leading-relaxed">
                Calculated using 17-factor industry physics: Google Places data,
                Census demographics, BLS wage benchmarks, ATTOM property records,
                and OpenEI utility rates. Built by a 3rd-gen operator, not a
                generic AI model. Weights set by industry experience — calibrating
                against real deal outcomes is our ongoing R&D.
              </TooltipContent>
            </Tooltip>

            {/* Business name / address */}
            {businessName.trim() ? (
              <div className="mb-3">
                <h2
                  className="text-2xl sm:text-3xl font-black text-white leading-tight mb-2"
                  data-testid="display-business-name"
                  style={{ fontFamily: "Bebas Neue, Impact, sans-serif", letterSpacing: "0.03em" }}
                >
                  {businessName.trim()}
                </h2>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(analysisResult.address).then(
                      () => toast({ title: "Address copied", description: analysisResult.address }),
                      () => toast({ title: "Couldn't copy", description: "Please copy the address manually.", variant: "destructive" }),
                    );
                  }}
                  className="group flex items-center justify-center gap-1.5 cursor-pointer"
                  data-testid="button-copy-address"
                >
                  <MapPin className="h-3 w-3 text-white/45 shrink-0" />
                  <p className="text-sm text-white/60 group-hover:text-white transition-colors" data-testid="display-address">
                    {analysisResult.address}
                  </p>
                  <Copy className="h-3 w-3 text-white/25 group-hover:text-white/60 transition-colors shrink-0" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  navigator.clipboard.writeText(analysisResult.address).then(
                    () => toast({ title: "Address copied", description: analysisResult.address }),
                    () => toast({ title: "Couldn't copy", description: "Please copy the address manually.", variant: "destructive" }),
                  );
                }}
                className="group flex items-center justify-center gap-2 mb-3 cursor-pointer"
                data-testid="button-copy-address"
              >
                <h2 className="text-lg sm:text-xl font-bold text-white leading-tight" data-testid="display-address">
                  {analysisResult.address}
                </h2>
                <Copy className="h-3.5 w-3.5 text-white/25 group-hover:text-white/60 transition-colors shrink-0" />
              </button>
            )}

            {/* Grade label + timestamp */}
            <div className="flex items-center gap-3 mb-1 flex-wrap">
              <Badge
                className="no-default-hover-elevate no-default-active-elevate text-white border-0 font-semibold text-xs px-3 py-1"
                style={{ backgroundColor: gradeColor }}
              >
                {GRADE_LABELS[analysisResult.grade as CLEANBIGrade]}
              </Badge>
              {analysisTimestamp && (
                <span className="flex items-center gap-1 text-xs text-white/40" data-testid="text-analysis-timestamp">
                  <Clock className="h-2.5 w-2.5" />
                  Analyzed{" "}
                  {analysisTimestamp.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}{" "}
                  at{" "}
                  {analysisTimestamp.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                </span>
              )}
            </div>

            <ScoreVerdictBanner
              score={hasAnalysisAccess || hasQuickLookAccess ? analysisResult.cleanbiScore : undefined}
              grade={analysisResult.grade}
              percentile={hasAnalysisAccess || hasQuickLookAccess ? percentile : undefined}
              hasAccess={hasAnalysisAccess || hasQuickLookAccess}
            />

            {hasAnalysisAccess && (
              <div className="w-full mt-4 mb-2">
                <CleanbiScoreGauge score={analysisResult.cleanbiScore} percentile={percentile} />
              </div>
            )}

            <DramatizedLossPreview
              score={analysisResult.cleanbiScore}
              grade={analysisResult.grade}
              address={analysisResult.address}
              hasAccess={hasAnalysisAccess}
              onUnlock={() => setShowUpgradeModal(true)}
            />

            {/* AI insight */}
            {aiInsight && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mt-4 w-full max-w-lg"
                data-testid="card-ai-insight"
              >
                <div
                  className="rounded-lg px-4 py-3 flex items-start gap-3"
                  style={{
                    background: `linear-gradient(135deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.04) 100%)`,
                    border: `1px solid ${gradeColor}40`,
                  }}
                >
                  <div
                    className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5"
                    style={{ backgroundColor: `${gradeColor}25` }}
                  >
                    {hasAnalysisAccess ? (
                      <Sparkles className="h-3.5 w-3.5" style={{ color: gradeColor }} />
                    ) : (
                      <Lock className="h-3.5 w-3.5" style={{ color: gradeColor }} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: gradeColor }}>
                      CLEANBI Says
                    </p>
                    {hasAnalysisAccess ? (
                      <p className="text-sm text-white/85 leading-relaxed" data-testid="text-ai-insight-full">
                        {aiInsight}
                      </p>
                    ) : (
                      <>
                        <p
                          className="text-sm text-white/85 leading-relaxed select-none pointer-events-none"
                          style={{ filter: "blur(5px)", WebkitFilter: "blur(5px)" }}
                          aria-hidden="true"
                          data-testid="text-ai-insight-blurred"
                        >
                          {aiInsight}
                        </p>
                        <p className="text-[11px] text-white/55 italic mt-2">
                          Address-specific read locked — included with any unlock.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Location type badge */}
            {locationIntelligence && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="mt-3 w-full max-w-md"
                data-testid="banner-location-type"
              >
                <div
                  className="rounded-lg px-3 py-2 flex items-center gap-2.5"
                  style={{
                    backgroundColor:
                      locationIntelligence.locationType === "existing_laundromat"
                        ? "rgba(34, 197, 94, 0.18)"
                        : locationIntelligence.locationType === "potential_site"
                          ? "rgba(200, 166, 97, 0.18)"
                          : "rgba(43, 181, 178, 0.18)",
                    border: `1px solid ${
                      locationIntelligence.locationType === "existing_laundromat"
                        ? "rgba(34, 197, 94, 0.45)"
                        : locationIntelligence.locationType === "potential_site"
                          ? "rgba(200, 166, 97, 0.45)"
                          : "rgba(43, 181, 178, 0.45)"
                    }`,
                  }}
                >
                  {locationIntelligence.locationType === "existing_laundromat" ? (
                    <Building2 className="h-4 w-4 shrink-0" style={{ color: "#22C55E" }} />
                  ) : locationIntelligence.locationType === "potential_site" ? (
                    <MapPin className="h-4 w-4 shrink-0" style={{ color: "#C8A661" }} />
                  ) : (
                    <Store className="h-4 w-4 shrink-0" style={{ color: "#2BB5B2" }} />
                  )}
                  <div className="text-left min-w-0">
                    <p className="text-xs font-semibold text-white">
                      {locationIntelligence.locationType === "existing_laundromat"
                        ? "Existing Laundromat Analysis"
                        : locationIntelligence.locationType === "potential_site"
                          ? "New Location Opportunity Assessment"
                          : "Market Opportunity Analysis"}
                    </p>
                    <p className="text-xs text-white/50 leading-snug mt-0.5">
                      {hasAnalysisAccess
                        ? locationIntelligence.locationTypeSignals[0] ||
                          (locationIntelligence.locationType === "existing_laundromat"
                            ? "Optimizing your current operation"
                            : "Evaluating laundromat viability at this location")
                        : locationIntelligence.locationType === "existing_laundromat"
                          ? "Matched an operating laundromat at this address — unlock for details"
                          : locationIntelligence.locationType === "potential_site"
                            ? "Evaluated as a viable new-build site — unlock for details"
                            : "Market analysis available — unlock for details"}
                    </p>
                  </div>
                  <Badge
                    className="no-default-hover-elevate no-default-active-elevate ml-auto shrink-0 border-0 text-[9px]"
                    style={{
                      backgroundColor:
                        locationIntelligence.locationType === "existing_laundromat"
                          ? "rgba(34, 197, 94, 0.15)"
                          : locationIntelligence.locationType === "potential_site"
                            ? "rgba(200, 166, 97, 0.15)"
                            : "rgba(43, 181, 178, 0.15)",
                      color:
                        locationIntelligence.locationType === "existing_laundromat"
                          ? "#22C55E"
                          : locationIntelligence.locationType === "potential_site"
                            ? "#C8A661"
                            : "#2BB5B2",
                    }}
                  >
                    {locationIntelligence.locationTypeConfidence}% match
                  </Badge>
                </div>
              </motion.div>
            )}

            <div className="mt-4">
              <CLEANMethodologyStrip variant="compact" />
            </div>
          </div>

          {hasAnalysisAccess || hasQuickLookAccess ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="space-y-4"
            >
              {/* Headline metrics grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { icon: Users, label: "Population", value: `${Math.round(analysisResult.populationDensity).toLocaleString()}`, unit: "/mi²" },
                  { icon: DollarSign, label: "Median Income", value: `$${Math.round(analysisResult.medianIncome / 1000)}k`, unit: "/yr" },
                  { icon: Building2, label: "Competitors", value: `${analysisResult.competitorCount}`, unit: "nearby" },
                  { icon: Award, label: "Percentile", value: `Top ${percentile}%`, unit: "nationally" },
                ].map((stat) => (
                  <div key={stat.label} className="bg-white/[0.06] rounded-lg p-3.5 border border-white/[0.06]">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-7 h-7 rounded-md flex items-center justify-center bg-[#C8A661]/15">
                        <stat.icon className="h-3.5 w-3.5 text-[#C8A661]" />
                      </div>
                      <p className="text-xs font-medium text-[#A3B8CC] uppercase tracking-wider">
                        {stat.label}
                      </p>
                    </div>
                    <p className="text-lg font-black text-white tabular-nums leading-none">
                      {stat.value}
                      <span className="text-xs font-medium text-[#A3B8CC]/60 ml-1">{stat.unit}</span>
                    </p>
                  </div>
                ))}
              </div>

              {/* Typical valuation range */}
              <div
                className="flex items-center justify-between px-4 py-4 rounded-lg"
                style={{ backgroundColor: gradeBg, border: `1px solid ${gradeColor}25` }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${gradeColor}20` }}>
                    <TrendingUp className="h-4 w-4" style={{ color: gradeColor }} />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#A3B8CC]/70 uppercase tracking-wider mb-0.5">
                      Typical Valuation Range
                    </p>
                    <p style={{ color: gradeColor }} className="font-black text-base leading-none">
                      {EBITDA_RANGE[analysisResult.grade as CLEANBIGrade]}
                    </p>
                  </div>
                </div>
                <Badge
                  className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] font-bold"
                  style={{ backgroundColor: `${gradeColor}15`, color: gradeColor }}
                >
                  Grade {analysisResult.grade === "Needs Work" ? "NW" : analysisResult.grade}
                </Badge>
              </div>
            </motion.div>
          ) : (
            // Grade-locked teaser for non-paying visitors
            <div className="mt-2 space-y-3" data-testid="teaser-grade-locked">
              {/* Blurred demographic tiles */}
              <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="absolute -top-2 right-0 z-10">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0A1628]/80 border border-[#C8A661]/40">
                    <Lock className="h-2.5 w-2.5 text-[#C8A661]" />
                    <span className="text-[9px] font-bold text-[#C8A661] uppercase tracking-wider">Locked</span>
                  </span>
                </div>
                {[
                  { val: `${Math.round(analysisResult.populationDensity).toLocaleString()}/mi²`, label: "Population" },
                  { val: `$${Math.round(analysisResult.medianIncome / 1000)}k`, label: "Median Income" },
                  { val: `${analysisResult.competitorCount} nearby`, label: "Competitors" },
                  { val: `Top ${percentile}%`, label: "Percentile" },
                ].map((tile) => (
                  <div key={tile.label} className="bg-white/[0.06] rounded-lg p-2.5 text-center">
                    <p
                      className="text-sm font-bold text-white select-none pointer-events-none"
                      style={{ filter: "blur(6px)", WebkitFilter: "blur(6px)" }}
                      aria-hidden="true"
                    >
                      {tile.val}
                    </p>
                    <p className="text-[9px] text-white/50 mt-0.5">{tile.label}</p>
                  </div>
                ))}
              </div>

              {/* Locked premium content rows */}
              <div
                className="relative rounded-lg overflow-hidden border border-[#C8A661]/30"
                style={{ background: "linear-gradient(180deg, rgba(200,166,97,0.06), rgba(200,166,97,0.01))" }}
              >
                <div className="absolute top-2.5 right-3">
                  <Lock className="h-3.5 w-3.5 text-[#C8A661]" />
                </div>
                <div className="px-4 py-3.5 space-y-2.5">
                  {[
                    { label: "Typical Valuation Range", val: EBITDA_RANGE[analysisResult.grade as CLEANBIGrade] },
                    { label: "5 Nearest Competitors (mapped)", val: "names · ratings · distance" },
                    { label: "17-Factor Score Breakdown", val: "full table" },
                    { label: "Downloadable PDF Report", val: "shareable link" },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-3">
                      <span className="text-xs text-white/85">{row.label}</span>
                      <span
                        className="text-xs text-white/60 select-none pointer-events-none font-black"
                        style={{ filter: "blur(6px)", color: gradeColor }}
                      >
                        {row.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Unlock CTAs */}
              <div className="flex flex-col gap-2 pt-1">
                <Button
                  className="font-bold w-full h-11"
                  style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                  onClick={handleBuyReport}
                  disabled={isReportCheckingOut}
                  data-testid="button-unlock-details"
                >
                  {isReportCheckingOut ? "Redirecting..." : "Unlock the full 17-factor report — $79"}
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  className="w-full h-9 text-[#C8A661] hover:bg-[#C8A661]/10 font-semibold text-xs"
                  data-testid="button-unlock-pro-trial"
                >
                  <Link href="/pricing">
                    <Sparkles className="h-3 w-3 mr-1" /> Or try Pro Free 7 Days for unlimited
                  </Link>
                </Button>
              </div>

              <p className="text-center text-xs text-white/45 leading-relaxed">
                Joining 35,000+ buyers and operators ·{" "}
                <button
                  type="button"
                  onClick={() => setShowSampleModal(true)}
                  className="underline hover:text-white/70"
                  data-testid="button-locked-see-sample"
                >
                  see a real sample report first
                </button>
              </p>
            </div>
          )}

          {/* "Next Step For This Address" action bar */}
          <div className="mt-6 pt-5 border-t border-white/10" data-testid="bar-grade-actions">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/55 text-center mb-3">
              Next Step For This Address
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button
                asChild
                className="font-semibold w-full"
                style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                data-testid="button-grade-action-consult"
                onClick={() =>
                  trackEvent(
                    "consult_warm_handoff_click",
                    "conversion",
                    `grade_${(analysisResult.grade || "unknown").toLowerCase()}`,
                    Number(analysisResult.cleanbiScore) || undefined,
                  )
                }
              >
                <Link href={consultUrl}>
                  <Sparkles className="h-4 w-4 mr-2" />
                  {consultCopy}
                </Link>
              </Button>
              <Button
                asChild
                className="font-semibold w-full"
                style={{ backgroundColor: "#2BB5B2", color: "#09152B" }}
                data-testid="button-grade-action-funding"
              >
                <Link href={`/funding-matcher?address=${encodeURIComponent(analysisResult.address)}`}>
                  <Briefcase className="h-4 w-4 mr-2" />
                  Get Funding — Free Match
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="font-semibold w-full bg-white/5 text-white border-white/25"
                data-testid="button-grade-action-sba"
              >
                <Link href={`/sba-lender-pack?address=${encodeURIComponent(analysisResult.address)}`}>
                  <FileText className="h-4 w-4 mr-2" />
                  SBA Lender Pack — $179
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="font-semibold w-full bg-white/5 text-white border-white/25"
                data-testid="button-grade-action-compare"
              >
                <Link href="/compare-listings">
                  <GitCompareArrows className="h-4 w-4 mr-2" />
                  Compare Locations
                </Link>
              </Button>
            </div>
            <p className="text-xs text-white/45 text-center mt-3">
              Pro Consultation $399 · SBA Pack $179 · Funding via AAdvantage
            </p>
          </div>

          {/* AAdvantage cross-sell — A/B grades only */}
          {(analysisResult.grade === "A" || analysisResult.grade === "B") && (
            <a
              href={`https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry?utm_source=washbizhub&utm_medium=cleanbi_explorer&utm_campaign=aadvantage_post_grade&utm_content=grade_${analysisResult.grade.toLowerCase()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block mt-5 rounded-lg border-2 border-[#C8A661]/40 bg-gradient-to-br from-[#184788]/30 to-[#09152B] p-4 hover:border-[#C8A661]/70 transition-colors"
              data-testid="link-cleanbi-aadvantage-crosssell"
              onClick={() =>
                trackEvent(
                  "aadvantage_crosssell_click",
                  "outbound",
                  `grade_${analysisResult.grade.toLowerCase()}`,
                  Number(analysisResult.cleanbiScore) || undefined,
                )
              }
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-[#C8A661] flex items-center justify-center shrink-0">
                  <Wrench className="w-5 h-5 text-[#09152B]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#C8A661] mb-1">
                    This location grades {analysisResult.grade} · Now equip it right
                  </p>
                  <p className="text-sm font-semibold text-white leading-snug mb-1">
                    Factory-direct Dexter equipment through AAdvantage — community-negotiated pricing
                  </p>
                  <p className="text-xs text-white/60 leading-relaxed">
                    Save 8–15% vs. retail dealers on a typical $150K build-out. Free quote, no commitment.
                  </p>
                </div>
                <ExternalLink className="w-4 h-4 text-[#C8A661] shrink-0 mt-1" />
              </div>
            </a>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
