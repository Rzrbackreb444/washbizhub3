/**
 * AnonymousUnlockSection — content shown below the paywall for non-paying
 * visitors:
 *   1. Anonymous 5-email lead nurture (CleanbiLeadCapture)
 *   2. Feedback prompt (CleanbiFeedbackPrompt)
 *   3. Locked intelligence dark card with competitor preview + feature list
 *      + credit packs + unlock CTAs
 */
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ShieldCheck,
  Building2,
  Star,
  Lock,
  DollarSign,
  Users,
  Home,
  Map,
  TrendingUp,
  Zap,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { CleanbiLeadCapture } from "@/components/CleanbiLeadCapture";
import { CleanbiFeedbackPrompt } from "@/components/cleanbi/CleanbiFeedbackPrompt";
import type { AnalysisResult, Competitor } from "@/features/cleanbi/types";
import { getGrade } from "@shared/cleanbi-grades";

interface AnonymousUnlockSectionProps {
  user: any;
  analysisResult: AnalysisResult;
  hasAnalysisAccess: boolean;
  isCheckingAccess: boolean;
  competitors: Competitor[];
  handleBuyReport: () => void;
  isReportCheckingOut: boolean;
}

export function AnonymousUnlockSection({
  user,
  analysisResult,
  hasAnalysisAccess,
  isCheckingAccess,
  competitors,
  handleBuyReport,
  isReportCheckingOut,
}: AnonymousUnlockSectionProps) {
  const cityState = (() => {
    const parts = (analysisResult.address || "").split(",").map((s) => s.trim());
    if (parts.length >= 3) {
      const stateZip = parts[parts.length - 1].split(" ")[0];
      return `${parts[parts.length - 2]}, ${stateZip}`;
    }
    return null;
  })();

  return (
    <>
      {/* Anonymous lead capture */}
      {!user && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="no-print mt-6"
        >
          <CleanbiLeadCapture
            address={analysisResult.address}
            grade={analysisResult.grade}
            score={analysisResult.cleanbiScore}
          />
        </motion.div>
      )}

      {/* Feedback prompt */}
      <div className="mt-6">
        <CleanbiFeedbackPrompt
          cityState={cityState}
          gradeReceived={getGrade(analysisResult.cleanbiScore)}
        />
      </div>

      {/* Locked intelligence nurture card — non-paying visitors only */}
      {!hasAnalysisAccess && !isCheckingAccess && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          data-testid="section-locked-teasers"
        >
          <Card
            className="border-0 overflow-hidden shadow-xl"
            style={{
              background:
                "linear-gradient(135deg, #09152B 0%, #0f1d35 50%, #162544 100%)",
            }}
            data-testid="card-unlock-full-report"
          >
            <CardContent className="p-6 sm:p-8">
              <div className="flex items-center gap-2 mb-4">
                <ShieldCheck className="h-4 w-4 text-[#C8A661]" />
                <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#C8A661]">
                  Full Intelligence Report
                </span>
              </div>

              {/* Top-3 competitors preview */}
              {competitors.length > 0 && (
                <div className="mb-5">
                  <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 text-[#C8A661]" /> Nearby
                      Competitors
                    </h4>
                    <span className="text-xs text-white/40">
                      {competitors.length} found
                    </span>
                  </div>
                  <div className="space-y-1.5 mb-3">
                    {competitors.slice(0, 3).map((comp, idx) => (
                      <div
                        key={comp.id || idx}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-lg"
                        style={{
                          background: "rgba(255,255,255,0.04)",
                          border: "1px solid rgba(255,255,255,0.06)",
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-[#C8A661]/10 flex items-center justify-center shrink-0">
                            <Building2 className="h-3 w-3 text-[#C8A661]" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                              {comp.name}
                            </p>
                            <p className="text-xs text-white/40">
                              {comp.distance.toFixed(1)} mi
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Star className="h-3 w-3 text-[#C8A661]" />
                          <span className="text-xs font-bold text-white">
                            {comp.rating > 0 ? comp.rating.toFixed(1) : "N/A"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {competitors.length > 3 && (
                    <p className="text-xs text-white/30 flex items-center gap-1.5">
                      <Lock className="h-3 w-3" /> +{competitors.length - 3} more
                      competitors in full report
                    </p>
                  )}
                  <div className="border-t border-white/[0.06] mt-4" />
                </div>
              )}

              <h3 className="text-base font-bold text-white mb-1.5">
                Unlock the Full Report
              </h3>
              <p className="text-sm text-white/50 mb-5">
                Everything a $5,000 site consultant delivers — from 6 institutional
                data sources, in seconds.
              </p>

              {/* Feature grid */}
              <div className="grid grid-cols-2 gap-2 mb-5">
                {[
                  {
                    icon: Building2,
                    title: "Competition Map",
                    desc: `All ${competitors.length} competitors with ratings & threat levels`,
                  },
                  {
                    icon: DollarSign,
                    title: "Revenue Projections",
                    desc: "3 scenarios with seasonal trends",
                  },
                  {
                    icon: Users,
                    title: "Demographics",
                    desc: "Income, density, renter %, growth",
                  },
                  {
                    icon: Home,
                    title: "Property Data",
                    desc: "Value, sqft, zoning, year built",
                  },
                  {
                    icon: Map,
                    title: "Map Hub",
                    desc: "Street View, aerial, heatmaps",
                  },
                  {
                    icon: TrendingUp,
                    title: "Growth Signals",
                    desc: "Vacancy, demand index, trends",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex items-start gap-2 p-2.5 rounded-lg"
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.06)",
                    }}
                  >
                    <div
                      className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                      style={{ background: "rgba(200,166,97,0.12)" }}
                    >
                      <item.icon className="h-3 w-3 text-[#C8A661]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white leading-tight">
                        {item.title}
                      </p>
                      <p className="text-xs text-white/35 leading-snug">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Credit pack display */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                {[
                  { credits: 1, price: "$49", per: "$49/report", badge: null },
                  { credits: 3, price: "$99", per: "$33/report", badge: "Save $48" },
                  { credits: 10, price: "$199", per: "$19.90/grade", badge: "Best $ / Grade" },
                ].map((pack) => (
                  <div
                    key={pack.credits}
                    className="relative rounded-lg p-2.5 text-center"
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)",
                    }}
                  >
                    {pack.badge && (
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2">
                        <span
                          className="text-[7px] font-bold px-1.5 py-0.5 rounded-full"
                          style={{
                            background:
                              pack.credits === 10
                                ? "#C8A661"
                                : "rgba(34,197,94,0.2)",
                            color: pack.credits === 10 ? "#09152B" : "#22C55E",
                          }}
                        >
                          {pack.badge}
                        </span>
                      </div>
                    )}
                    <p className="text-[9px] text-white/40 font-semibold mt-1">
                      {pack.credits} Credit{pack.credits > 1 ? "s" : ""}
                    </p>
                    <p className="text-base font-black text-white">{pack.price}</p>
                    <p className="text-[8px] text-white/30">{pack.per}</p>
                  </div>
                ))}
              </div>

              {/* Unlock CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Button
                  size="lg"
                  className="font-bold text-base w-full sm:w-auto"
                  style={{ background: "#C8A661", color: "#09152B" }}
                  onClick={handleBuyReport}
                  disabled={isReportCheckingOut}
                  data-testid="button-buy-full-report-cta"
                >
                  {isReportCheckingOut ? (
                    "Redirecting to Stripe..."
                  ) : (
                    <>
                      Unlock Full Report <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
                <a href="/pricing" className="block w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="font-semibold w-full"
                    style={{
                      borderColor: "rgba(200,166,97,0.35)",
                      color: "#C8A661",
                    }}
                    data-testid="button-go-pro-cta"
                  >
                    Go Pro — Unlimited from $149/mo
                  </Button>
                </a>
              </div>

              {/* Trust / risk-reversal row */}
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                {[
                  {
                    icon: ShieldCheck,
                    color: "#22C55E",
                    bg: "rgba(34,197,94,0.08)",
                    border: "rgba(34,197,94,0.18)",
                    title: "30-day refund",
                    sub: "On unused credits",
                  },
                  {
                    icon: Zap,
                    color: "#C8A661",
                    bg: "rgba(200,166,97,0.08)",
                    border: "rgba(200,166,97,0.18)",
                    title: "Instant access",
                    sub: "PDF + email",
                  },
                  {
                    icon: Lock,
                    color: "#2BB5B2",
                    bg: "rgba(43,181,178,0.08)",
                    border: "rgba(43,181,178,0.18)",
                    title: "Secure checkout",
                    sub: "Stripe-protected",
                  },
                  {
                    icon: Sparkles,
                    color: "rgba(255,255,255,0.70)",
                    bg: "rgba(255,255,255,0.04)",
                    border: "rgba(255,255,255,0.08)",
                    title: "Credits never expire",
                    sub: "Use anytime",
                  },
                ].map((t) => (
                  <div
                    key={t.title}
                    className="rounded-md py-2 px-1.5"
                    style={{ background: t.bg, border: `1px solid ${t.border}` }}
                  >
                    <t.icon
                      className="h-3.5 w-3.5 mx-auto mb-1"
                      style={{ color: t.color }}
                    />
                    <p className="text-xs font-bold text-white leading-tight">
                      {t.title}
                    </p>
                    <p className="text-[9px] text-white/45 leading-tight">{t.sub}</p>
                  </div>
                ))}
              </div>

              <p
                className="text-xs text-center mt-3"
                style={{ color: "rgba(255,255,255,0.4)" }}
              >
                A bad location can cost $50K–$500K. One report costs $49.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </>
  );
}
