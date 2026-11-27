/**
 * PaywallSection — wraps AnalysisPaywall with its full-report child content:
 *   MapIntelligenceHub, RevenueProjection, LocationIntelPanel, RedFlagCinemaCard,
 *   InlineCompareToggle, Score Breakdown accordion (radar + factor bars),
 *   Key Metrics grid, CompetitorInsights.
 *
 *   Also renders the Quick Look competitor list (outside the paywall) and the
 *   CleanbiUpsellPanel add-ons cross-sell.
 */
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, BarChart3, Car, Footprints, Train, DollarSign, Building2, Lock } from "lucide-react";
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
import { AnalysisPaywall } from "@/components/AnalysisPaywall";
import { MapIntelligenceHub } from "@/components/cleanbi/MapIntelligenceHub";
import { RevenueProjection } from "@/components/cleanbi/RevenueProjection";
import { LocationIntelPanel } from "@/components/cleanbi/LocationIntelPanel";
import { RedFlagCinemaCard } from "@/components/cleanbi/RedFlagCinemaCard";
import { InlineCompareToggle } from "@/components/cleanbi/InlineCompareToggle";
import { CompetitorInsights } from "@/components/cleanbi/CompetitorInsights";
import { CleanbiUpsellPanel } from "@/components/CleanbiUpsellPanel";
import { DramatizedFactorBar } from "@/components/cleanbi/DramatizedFactorBar";
import { MetricCard } from "@/components/cleanbi/ScorePrimitives";
import { GRADE_COLORS, getGrade, type CLEANBIGrade } from "@shared/cleanbi-grades";
import { resolveCleanbiAccessLevel } from "@shared/cleanbi-access";
import type { AnalysisResult, Competitor } from "@/features/cleanbi/types";
import type { CompareItem } from "@/components/cleanbi/CompareBar";

interface PaywallSectionProps {
  analysisResult: AnalysisResult;
  hasAnalysisAccess: boolean;
  hasQuickLookAccess: boolean;
  isCheckingAccess: boolean;
  authLoading: boolean;
  categoryScores: Record<string, { score: number; label: string; icon: any }>;
  competitors: Competitor[];
  compareItems: CompareItem[];
  setAddress: (v: string) => void;
  analyzeLocation: (addr?: string) => void;
  scoreBreakdownOpen: boolean;
  setScoreBreakdownOpen: (v: boolean) => void;
  setAnalysisAccessLevel: (v: any) => void;
  setShowSampleModal: (v: boolean) => void;
  handleBuyReport: () => void;
}

export function PaywallSection({
  analysisResult,
  hasAnalysisAccess,
  hasQuickLookAccess,
  isCheckingAccess,
  authLoading,
  categoryScores,
  competitors,
  compareItems,
  setAddress,
  analyzeLocation,
  scoreBreakdownOpen,
  setScoreBreakdownOpen,
  setAnalysisAccessLevel,
  setShowSampleModal,
  handleBuyReport,
}: PaywallSectionProps) {
  return (
    <>
      {/* Full-report paywall gate */}
      <AnalysisPaywall
        analysisAddress={analysisResult.address}
        hasAccess={hasAnalysisAccess}
        isCheckingAccess={isCheckingAccess || authLoading}
        onPurchaseComplete={() => {
          // SECURITY: never optimistically grant full access — re-check the server.
          (async () => {
            try {
              const params = new URLSearchParams({ address: analysisResult.address });
              const urlToken = new URLSearchParams(window.location.search).get("accessToken");
              if (urlToken) params.set("accessToken", urlToken);
              const res = await fetch(`/api/report-access/cleanbi?${params}`, {
                credentials: "include",
              });
              const data = await res.json();
              setAnalysisAccessLevel(resolveCleanbiAccessLevel(data));
            } catch {
              // keep current level; user can refresh
            }
          })();
        }}
        onShowSample={() => setShowSampleModal(true)}
      >
        {/* Map Intelligence Hub */}
        <MapIntelligenceHub
          address={analysisResult.address}
          lat={analysisResult.lat}
          lng={analysisResult.lng}
          competitors={competitors}
          cleanbiScore={analysisResult.cleanbiScore}
          grade={analysisResult.grade}
          onAnalyzeAddress={(addr) => {
            setAddress(addr);
            analyzeLocation(addr);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />

        {/* Revenue Projection */}
        <RevenueProjection
          cleanbiScore={analysisResult.cleanbiScore}
          grade={analysisResult.grade}
          populationDensity={analysisResult.populationDensity}
          medianIncome={analysisResult.medianIncome}
          competitorCount={analysisResult.competitorCount}
          walkScore={analysisResult.walkScore}
        />

        {/* Location Intelligence */}
        <LocationIntelPanel
          address={analysisResult.address}
          lat={analysisResult.lat}
          lng={analysisResult.lng}
          populationDensity={analysisResult.populationDensity}
          medianIncome={analysisResult.medianIncome}
          walkScore={analysisResult.walkScore}
          walkDescription={analysisResult.walkDescription}
          transitScore={analysisResult.transitScore}
          transitDescription={analysisResult.transitDescription}
          bikeScore={analysisResult.bikeScore}
        />

        {/* Red Flag Cinema */}
        <RedFlagCinemaCard
          categoryScores={categoryScores}
          grade={analysisResult.grade}
          hasAccess={hasAnalysisAccess}
          onUnlock={!hasAnalysisAccess ? handleBuyReport : undefined}
        />

        {/* Inline Compare Toggle */}
        <InlineCompareToggle
          score={analysisResult.cleanbiScore}
          grade={analysisResult.grade}
          address={analysisResult.address}
          city={(analysisResult.address.split(",")[1] || "").trim() || undefined}
          savedDeals={compareItems}
        />

        {/* Score Breakdown accordion */}
        <Card data-testid="card-category-scores" className="overflow-hidden">
          <button
            onClick={() => setScoreBreakdownOpen(!scoreBreakdownOpen)}
            className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover-elevate"
            data-testid="button-toggle-score-breakdown"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/10">
                <BarChart3 className="h-4 w-4 text-[#C8A661]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">
                  17-Factor Score Breakdown
                </h3>
                <p className="text-xs text-[#A3B8CC]">
                  Radar chart + category-by-category analysis
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] font-bold bg-muted text-muted-foreground">
                6 Categories
              </Badge>
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${scoreBreakdownOpen ? "rotate-180" : ""}`}
              />
            </div>
          </button>
          <AnimatePresence>
            {scoreBreakdownOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <CardContent className="space-y-5 pt-0 pb-5">
                  {/* Radar chart */}
                  {(() => {
                    const gradeColor =
                      GRADE_COLORS[analysisResult.grade as CLEANBIGrade] ||
                      GRADE_COLORS["Needs Work"];
                    const radarData = Object.entries(categoryScores).map(
                      ([name, data]) => ({
                        category: name,
                        score: data.score,
                        fullMark: 100,
                      }),
                    );
                    return (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                        className="mb-2"
                        data-testid="radar-chart-breakdown"
                      >
                        <ResponsiveContainer width="100%" height={280}>
                          <RadarChart
                            cx="50%"
                            cy="50%"
                            outerRadius="75%"
                            data={radarData}
                          >
                            <PolarGrid stroke="hsl(var(--border))" strokeOpacity={0.5} />
                            <PolarAngleAxis
                              dataKey="category"
                              tick={{
                                fill: "hsl(var(--muted-foreground))",
                                fontSize: 11,
                                fontWeight: 600,
                              }}
                              tickLine={false}
                            />
                            <PolarRadiusAxis
                              angle={90}
                              domain={[0, 100]}
                              tick={false}
                              axisLine={false}
                            />
                            <defs>
                              <linearGradient
                                id="radarBreakdownGradient"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop offset="0%" stopColor={gradeColor} stopOpacity={0.35} />
                                <stop offset="100%" stopColor={gradeColor} stopOpacity={0.08} />
                              </linearGradient>
                            </defs>
                            <Radar
                              name="Score"
                              dataKey="score"
                              stroke={gradeColor}
                              strokeWidth={2.5}
                              fill="url(#radarBreakdownGradient)"
                              dot={{ r: 4, fill: gradeColor, strokeWidth: 0 }}
                              isAnimationActive={true}
                              animationDuration={1200}
                              animationEasing="ease-out"
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      </motion.div>
                    );
                  })()}

                  {/* Factor bars */}
                  {Object.entries(categoryScores).map(([name, data], i) => (
                    <DramatizedFactorBar
                      key={name}
                      label={name}
                      score={data.score}
                      icon={data.icon}
                      description={data.label}
                      index={i}
                    />
                  ))}
                </CardContent>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>

        {/* Key Metrics grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" data-testid="grid-metrics">
          <MetricCard
            label="Traffic Score"
            value={analysisResult.trafficScore}
            sub="out of 100"
            icon={Car}
            color={GRADE_COLORS[getGrade(analysisResult.trafficScore)]}
            gaugeScore={analysisResult.trafficScore}
          />
          <MetricCard
            label="Walk Score"
            value={analysisResult.walkScore ?? "N/A"}
            sub={analysisResult.walkDescription}
            icon={Footprints}
            color={GRADE_COLORS[getGrade(analysisResult.walkScore ?? 0)]}
            gaugeScore={analysisResult.walkScore ?? undefined}
          />
          <MetricCard
            label="Transit Score"
            value={analysisResult.transitScore ?? "N/A"}
            sub={analysisResult.transitDescription ?? undefined}
            icon={Train}
            color={GRADE_COLORS[getGrade(analysisResult.transitScore ?? 0)]}
            gaugeScore={analysisResult.transitScore ?? undefined}
          />
          <MetricCard
            label="Median Income"
            value={`$${Math.round(analysisResult.medianIncome / 1000)}k`}
            sub="household/yr"
            icon={DollarSign}
            color={GRADE_COLORS[getGrade(Math.min(100, analysisResult.medianIncome / 800))]}
            gaugeScore={Math.round(Math.min(100, analysisResult.medianIncome / 800))}
          />
        </div>

        {/* Competitor Insights */}
        <CompetitorInsights
          competitors={competitors}
          address={analysisResult.address}
          cleanbiScore={analysisResult.cleanbiScore}
        />
      </AnalysisPaywall>

      {/* Quick Look trimmed competitor list */}
      {hasQuickLookAccess && competitors.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-6"
          data-testid="section-quick-look-competitors"
        >
          <Card>
            <div className="p-4 pb-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/10">
                  <Building2 className="h-4 w-4 text-[#C8A661]" />
                </div>
                <span className="text-base font-bold">Nearby Competitors</span>
                <Badge className="no-default-hover-elevate no-default-active-elevate ml-auto text-[9px] bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20">
                  {competitors.length} found
                </Badge>
              </div>
            </div>
            <CardContent className="space-y-2">
              {competitors.map((comp, i) => (
                <div
                  key={`${comp.name}-${i}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/50 bg-muted/30 px-3 py-2.5"
                  data-testid={`quick-look-competitor-${i}`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {comp.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {comp.rating > 0 ? `${comp.rating.toFixed(1)} ★` : "No rating"}
                      {comp.reviewCount > 0 ? ` · ${comp.reviewCount} reviews` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-[#C8A661]">
                    {comp.distance.toFixed(1)} mi
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Diligence Add-Ons cross-sell */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        data-testid="section-cleanbi-upsell-panel"
        className="mt-6"
      >
        <CleanbiUpsellPanel
          address={analysisResult.address}
          offerId={analysisResult.paidOfferId}
        />
      </motion.div>
    </>
  );
}
