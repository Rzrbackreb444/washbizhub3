/**
 * ContextualSection — renders after the CLEAN framework accordion:
 *   1. Contextual CTAs based on location type (existing / potential / opportunity)
 *   2. Listing Intelligence card (when a listing URL was imported)
 *   3. Strategic Verdict & Acquisition Advisor card
 *   4. Returning paid-customer PDF banner
 *   5. Acquisition Memo tease (for non-paying visitors)
 *   6. Post-purchase Pro upsell (for one-time $79 buyers)
 *   7. AskWashbizhubInline Q&A (for paid users)
 */
import { motion } from "framer-motion";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Store,
  Activity,
  Lightbulb,
  DollarSign,
  Zap,
  Award,
  Search,
  BarChart3,
  ExternalLink,
  Link2,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Download,
  Loader2,
  Crown,
} from "lucide-react";
import { AcquisitionMemoTease } from "@/components/AcquisitionMemoTease";
import { AskWashbizhubInline } from "@/components/AskWashbizhubInline";
import type { AnalysisResult, ListingData } from "@/features/cleanbi/types";

interface LocationIntelligence {
  locationType: "existing_laundromat" | "potential_site" | "market_opportunity" | "other_business";
  locationTypeSignals: string[];
  locationTypeConfidence: number;
}

interface StrategicInsight {
  icon: any;
  title: string;
  detail: string;
  type: "strength" | "opportunity" | "caution";
}

interface StrategicInsights {
  verdict: string;
  insights: StrategicInsight[];
}

interface ContextualSectionProps {
  locationIntelligence: LocationIntelligence | null;
  listingData: ListingData | null;
  formatListingCurrency: (v: number) => string;
  strategicInsights: StrategicInsights | null;
  hasAnalysisAccess: boolean;
  user: any;
  setShowUpgradeModal: (v: boolean) => void;
  purchasePdfStatus: "none" | "pending" | "generating" | "ready" | "failed";
  purchasePdfUrl: string | null;
  analysisResult: AnalysisResult;
  gradeColor: string;
  gradeBg: string;
}

const TYPE_COLORS = {
  strength: {
    bg: "rgba(34,197,94,0.08)",
    border: "rgba(34,197,94,0.15)",
    icon: "#22C55E",
  },
  opportunity: {
    bg: "rgba(200,166,97,0.08)",
    border: "rgba(200,166,97,0.15)",
    icon: "#C8A661",
  },
  caution: {
    bg: "rgba(251,191,36,0.08)",
    border: "rgba(251,191,36,0.15)",
    icon: "#FBBF24",
  },
} as const;

export function ContextualSection({
  locationIntelligence,
  listingData,
  formatListingCurrency,
  strategicInsights,
  hasAnalysisAccess,
  user,
  setShowUpgradeModal,
  purchasePdfStatus,
  purchasePdfUrl,
  analysisResult,
  gradeColor,
  gradeBg,
}: ContextualSectionProps) {
  const isPaidView =
    (!!user?.subscriptionTier && user.subscriptionTier !== "free") ||
    hasAnalysisAccess;

  return (
    <>
      {/* Contextual CTAs based on location type */}
      {locationIntelligence && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16 }}
          className="no-print"
          data-testid="card-contextual-ctas"
        >
          <Card className="border-border/60">
            <CardContent className="p-4">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                {locationIntelligence.locationType === "existing_laundromat"
                  ? "Optimize Your Operation"
                  : locationIntelligence.locationType === "potential_site"
                    ? "Start Building Your Laundromat"
                    : "Explore This Opportunity"}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {locationIntelligence.locationType === "existing_laundromat" ? (
                  <>
                    <Link href="/my-laundromat">
                      <Button variant="outline" size="sm" className="w-full justify-start" data-testid="cta-my-laundromat">
                        <Store className="h-3.5 w-3.5 mr-1.5" /> My Laundromat Dashboard
                      </Button>
                    </Link>
                    <Link href="/equipment-appraiser">
                      <Button variant="outline" size="sm" className="w-full justify-start" data-testid="cta-equipment-appraiser">
                        <Activity className="h-3.5 w-3.5 mr-1.5" /> Equipment Appraisal
                      </Button>
                    </Link>
                    <Link href="/service-guy-ai">
                      <Button variant="outline" size="sm" className="w-full justify-start" data-testid="cta-service-guy">
                        <Lightbulb className="h-3.5 w-3.5 mr-1.5" /> Service Guy AI
                      </Button>
                    </Link>
                  </>
                ) : locationIntelligence.locationType === "potential_site" ? (
                  <>
                    <Link href="/startup-funding">
                      <Button variant="outline" size="sm" className="w-full justify-start" data-testid="cta-startup-funding">
                        <DollarSign className="h-3.5 w-3.5 mr-1.5" /> Get Startup Funding
                      </Button>
                    </Link>
                    <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm" className="w-full justify-start" data-testid="cta-equipment-quote">
                        <Zap className="h-3.5 w-3.5 mr-1.5" /> Equipment from AAdvantage
                      </Button>
                    </a>
                    <Link href="/doctrine">
                      <Button variant="outline" size="sm" className="w-full justify-start" data-testid="cta-doctrine-academy">
                        <Award className="h-3.5 w-3.5 mr-1.5" /> Doctrine Academy
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/laundromat-listings">
                      <Button variant="outline" size="sm" className="w-full justify-start" data-testid="cta-browse-listings">
                        <Search className="h-3.5 w-3.5 mr-1.5" /> Browse Listings
                      </Button>
                    </Link>
                    <Link href="/startup-funding">
                      <Button variant="outline" size="sm" className="w-full justify-start" data-testid="cta-funding">
                        <DollarSign className="h-3.5 w-3.5 mr-1.5" /> Explore Funding
                      </Button>
                    </Link>
                    <Link href="/calculators">
                      <Button variant="outline" size="sm" className="w-full justify-start" data-testid="cta-calculators">
                        <BarChart3 className="h-3.5 w-3.5 mr-1.5" /> Financial Calculators
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Listing Import Data */}
      {listingData && (listingData.askingPrice || listingData.annualRevenue) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card
            className="border-0 overflow-hidden shadow-xl"
            style={{
              background: "linear-gradient(135deg, #09152B 0%, #0f1d35 50%, #162544 100%)",
            }}
            data-testid="card-listing-data"
          >
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[#C8A661]/15 border border-[#C8A661]/20">
                  <Link2 className="h-3.5 w-3.5 text-[#C8A661]" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-white">Listing Intelligence</h3>
                  <p className="text-xs text-white/40">{listingData.source}</p>
                </div>
                <a href={listingData.url} target="_blank" rel="noopener noreferrer" className="text-xs text-[#C8A661] flex items-center gap-1">
                  <ExternalLink className="h-3 w-3" /> View listing
                </a>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {listingData.askingPrice && (
                  <div className="bg-white/[0.06] rounded-lg p-3 text-center border border-white/[0.06]">
                    <p className="text-xs text-white/50 mb-1">Asking Price</p>
                    <p className="text-lg font-black text-white" data-testid="text-listing-asking">
                      {formatListingCurrency(listingData.askingPrice)}
                    </p>
                  </div>
                )}
                {listingData.annualRevenue && (
                  <div className="bg-white/[0.06] rounded-lg p-3 text-center border border-white/[0.06]">
                    <p className="text-xs text-white/50 mb-1">Revenue</p>
                    <p className="text-lg font-black text-white" data-testid="text-listing-rev">
                      {formatListingCurrency(listingData.annualRevenue)}/yr
                    </p>
                  </div>
                )}
                {listingData.cashFlow && (
                  <div className="bg-white/[0.06] rounded-lg p-3 text-center border border-white/[0.06]">
                    <p className="text-xs text-white/50 mb-1">Cash Flow</p>
                    <p className="text-lg font-black text-[#22C55E]" data-testid="text-listing-cf">
                      {formatListingCurrency(listingData.cashFlow)}/yr
                    </p>
                  </div>
                )}
              </div>
              {listingData.verdict && (
                <div
                  className="rounded-lg p-3.5 border"
                  style={{
                    backgroundColor: (listingData.verdictColor || "#C8A661") + "15",
                    borderColor: (listingData.verdictColor || "#C8A661") + "40",
                  }}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    {listingData.verdict === "great_deal" && (
                      <CheckCircle2 className="h-4 w-4" style={{ color: listingData.verdictColor }} />
                    )}
                    {listingData.verdict === "overpriced" && (
                      <AlertTriangle className="h-4 w-4" style={{ color: listingData.verdictColor }} />
                    )}
                    <span className="font-bold text-sm" style={{ color: listingData.verdictColor }}>
                      {listingData.verdictLabel}
                    </span>
                    {listingData.priceToRevenueMultiple && (
                      <Badge
                        className="no-default-hover-elevate no-default-active-elevate text-xs border-0 ml-auto"
                        style={{
                          backgroundColor: (listingData.verdictColor || "#C8A661") + "20",
                          color: listingData.verdictColor,
                        }}
                      >
                        {listingData.priceToRevenueMultiple}x Revenue
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-white/70">{listingData.analysis}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Strategic Verdict & Acquisition Advisor */}
      {strategicInsights && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
        >
          <Card data-testid="card-strategic-insights">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <CardTitle className="flex items-center gap-2.5 text-base">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/10">
                    <Lightbulb className="h-4 w-4 text-[#C8A661]" />
                  </div>
                  Acquisition Advisor
                </CardTitle>
                <Badge className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] font-bold bg-[#C8A661]/10 text-[#C8A661]">
                  AI Insights
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              <div
                className="rounded-lg p-4"
                style={{ backgroundColor: gradeBg, border: `1px solid ${gradeColor}25` }}
              >
                <p className="text-sm text-foreground leading-relaxed" data-testid="text-verdict">
                  {strategicInsights.verdict}
                </p>
              </div>
              <div className="space-y-3">
                {(() => {
                  const visible = isPaidView
                    ? strategicInsights.insights
                    : strategicInsights.insights.slice(0, 2);
                  const hidden = strategicInsights.insights.length - visible.length;
                  return (
                    <>
                      {visible.map((insight, idx) => {
                        const colors = TYPE_COLORS[insight.type];
                        return (
                          <motion.div
                            key={idx}
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.2 + idx * 0.06 }}
                            className="flex items-start gap-3 p-3.5 rounded-lg"
                            style={{
                              backgroundColor: colors.bg,
                              border: `1px solid ${colors.border}`,
                            }}
                            data-testid={`insight-${idx}`}
                          >
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                              style={{ backgroundColor: colors.icon + "15" }}
                            >
                              <insight.icon className="h-4 w-4" style={{ color: colors.icon }} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground mb-0.5">
                                {insight.title}
                              </p>
                              <p className="text-xs text-muted-foreground leading-relaxed">
                                {insight.detail}
                              </p>
                            </div>
                          </motion.div>
                        );
                      })}
                      {!isPaidView && hidden > 0 && (
                        <button
                          onClick={() => setShowUpgradeModal(true)}
                          className="w-full text-left p-3.5 rounded-lg border border-dashed border-[#C8A661]/40 bg-[#C8A661]/5 hover-elevate"
                          data-testid="button-unlock-more-insights"
                        >
                          <p className="text-sm font-semibold text-[#C8A661] mb-0.5">
                            +{hidden} more strategic insight{hidden === 1 ? "" : "s"} in the full report
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Unlock with $79 one-time or Pro $149/mo unlimited.
                          </p>
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Returning paid-customer PDF banner */}
      {purchasePdfStatus !== "none" && (
        <div
          className="mb-4 rounded-lg border-2 border-[#C8A661]/40 bg-gradient-to-br from-[#C8A661]/15 via-background to-background p-4 flex items-center gap-3 flex-wrap"
          data-testid="banner-purchase-pdf"
        >
          <div className="p-2 rounded-md bg-[#C8A661]/20 shrink-0">
            <FileText className="h-5 w-5 text-[#C8A661]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold">Your purchased CLEANBI report</p>
            <p className="text-xs text-muted-foreground">
              {purchasePdfStatus === "ready"
                ? "PDF ready to download."
                : purchasePdfStatus === "failed"
                  ? "Interactive report below is fully unlocked. Email info@washbizhub.com if you need a PDF copy."
                  : "PDF is being generated (1–2 min). This banner updates automatically."}
            </p>
          </div>
          <Button
            onClick={() =>
              purchasePdfUrl &&
              window.open(purchasePdfUrl, "_blank", "noopener,noreferrer")
            }
            disabled={purchasePdfStatus !== "ready" || !purchasePdfUrl}
            style={purchasePdfStatus === "ready" ? { background: "#C8A661", color: "#09152B" } : undefined}
            className="font-bold"
            data-testid="button-download-purchase-pdf"
          >
            {purchasePdfStatus === "ready" ? (
              <><Download className="h-4 w-4 mr-2" /> Download PDF</>
            ) : purchasePdfStatus === "failed" ? (
              <>PDF unavailable</>
            ) : (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Preparing PDF…</>
            )}
          </Button>
        </div>
      )}

      {/* Acquisition Memo tease for non-paying visitors */}
      {!hasAnalysisAccess && (
        <div className="mt-4">
          <AcquisitionMemoTease
            address={analysisResult.address}
            score={analysisResult.cleanbiScore}
            grade={analysisResult.grade}
            email={user?.email || undefined}
          />
        </div>
      )}

      {/* Post-purchase Pro upsell for non-Pro buyers */}
      {(purchasePdfStatus !== "none" || hasAnalysisAccess) &&
        (!user?.subscriptionTier || user.subscriptionTier === "free") && (
          <a
            href="/pricing?utm_source=washbizhub&utm_medium=cleanbi_explorer&utm_campaign=post_purchase_pro_upsell"
            className="block mb-4 rounded-lg border border-[#C8A661]/30 bg-gradient-to-r from-[#C8A661]/8 via-background to-[#C8A661]/8 p-3 hover-elevate"
            data-testid="link-post-purchase-pro-upsell"
          >
            <div className="flex items-center gap-3 flex-wrap">
              <div className="p-1.5 rounded-md bg-[#C8A661]/20 shrink-0">
                <Crown className="h-4 w-4 text-[#C8A661]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  Scoring more locations? Go Pro — $149/mo, unlimited CLEANBI reports.
                </p>
                <p className="text-xs text-muted-foreground">
                  Pays for itself in 2 reports · Hood Reports + saved location dashboard included
                </p>
              </div>
              <span className="text-xs font-bold text-[#C8A661] shrink-0">View plans →</span>
            </div>
          </a>
        )}

      {/* AskWashbizhubInline Q&A for paid users */}
      {(purchasePdfStatus !== "none" || hasAnalysisAccess) && (
        <div className="mt-4">
          <AskWashbizhubInline
            reportContext={analysisResult}
            reportAddress={analysisResult.address}
          />
        </div>
      )}
    </>
  );
}
