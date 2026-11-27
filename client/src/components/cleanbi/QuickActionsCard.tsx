/**
 * QuickActionsCard — Save / Compare / Share toolbar + dropdown (Email, Print,
 * My Laundromat) + AnalysisReportGenerator + AnalysisSocialShare + review +
 * outcome widget + New Search button, followed by the collapsible CLEAN
 * Framework accordion.
 */
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Save,
  Loader2,
  BookmarkCheck,
  GitCompareArrows,
  Check,
  Share2,
  MoreHorizontal,
  Mail,
  Printer,
  Store,
  Search,
  ChevronDown,
  ChevronRight,
  Users,
  MapPin,
  Zap,
  TrendingUp,
  BarChart3,
} from "lucide-react";
import { AnalysisReportGenerator } from "@/components/cleanbi/AnalysisReportGenerator";
import { AnalysisSocialShare } from "@/components/cleanbi/AnalysisSocialShare";
import { PostAnalysisReview } from "@/components/PostAnalysisReview";
import { OutcomeWidget } from "@/components/cleanbi/OutcomeWidget";
import { Link } from "wouter";
import type { AnalysisResult } from "@/features/cleanbi/types";
import type { CompareItem } from "@/components/cleanbi/CompareBar";

interface CompareHook {
  items: CompareItem[];
  isInCompare: (addr: string) => boolean;
  addToCompare: (item: Omit<CompareItem, "timestamp">) => void;
  removeFromCompare: (addr: string) => void;
  clearCompare: () => void;
}

interface QuickActionsCardProps {
  analysisResult: AnalysisResult;
  isSaving: boolean;
  isSaved: boolean;
  handleSave: () => void;
  compare: CompareHook;
  businessName: string;
  setMyLaundromatName: (v: string) => void;
  setIsMyLaundromatDialogOpen: (v: boolean) => void;
  handleCreatePublicShare: () => void;
  setIsEmailDialogOpen: (v: boolean) => void;
  user: any;
  setShowUpgradeModal: (v: boolean) => void;
  setAnalysisResult: (v: any) => void;
  setCompetitors: (v: any[]) => void;
  setAddress: (v: string) => void;
  setBusinessName: (v: string) => void;
  setStickyCtaDismissed: (v: boolean) => void;
  cleanFrameworkOpen: boolean;
  setCleanFrameworkOpen: (v: boolean) => void;
  locationIntelligence: any;
  toast: (opts: { title: string; description?: string }) => void;
}

export function QuickActionsCard({
  analysisResult,
  isSaving,
  isSaved,
  handleSave,
  compare,
  businessName,
  setMyLaundromatName,
  setIsMyLaundromatDialogOpen,
  handleCreatePublicShare,
  setIsEmailDialogOpen,
  user,
  setShowUpgradeModal,
  setAnalysisResult,
  setCompetitors,
  setAddress,
  setBusinessName,
  setStickyCtaDismissed,
  cleanFrameworkOpen,
  setCleanFrameworkOpen,
  locationIntelligence,
  toast,
}: QuickActionsCardProps) {
  const isSubscriber =
    !!user?.subscriptionTier && user.subscriptionTier !== "free";

  return (
    <>
      {/* Quick Actions toolbar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12 }}
        className="no-print"
      >
        <Card className="border-border/60">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Save */}
              <Button
                size="sm"
                className="font-semibold"
                style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                onClick={handleSave}
                disabled={isSaving || isSaved}
                data-testid="button-save-analysis"
              >
                {isSaved ? (
                  <><BookmarkCheck className="h-3.5 w-3.5 mr-1.5" /> Saved</>
                ) : isSaving ? (
                  <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving...</>
                ) : (
                  <><Save className="h-3.5 w-3.5 mr-1.5" /> Save</>
                )}
              </Button>

              {/* Compare */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (compare.isInCompare(analysisResult.address)) {
                    compare.removeFromCompare(analysisResult.address);
                  } else {
                    compare.addToCompare({
                      address: analysisResult.address,
                      businessName: businessName.trim() || undefined,
                      grade: analysisResult.grade,
                      score: analysisResult.cleanbiScore,
                      populationDensity: analysisResult.populationDensity,
                      medianIncome: analysisResult.medianIncome,
                      competitorCount: analysisResult.competitorCount,
                      trafficScore: analysisResult.trafficScore,
                      walkScore: analysisResult.walkScore,
                      transitScore: analysisResult.transitScore,
                      bikeScore: analysisResult.bikeScore,
                      opportunityLevel: analysisResult.opportunityLevel,
                      locationType: locationIntelligence?.locationType,
                    });
                    toast({
                      title: "Added to Compare",
                      description: `${compare.items.length === 0 ? "Score another address" : `${compare.items.length + 1} locations ready`} — compare side-by-side.`,
                    });
                  }
                }}
                className={
                  compare.isInCompare(analysisResult.address)
                    ? "border-[#C8A661]/40 text-[#C8A661]"
                    : ""
                }
                data-testid="button-add-compare"
              >
                {compare.isInCompare(analysisResult.address) ? (
                  <><Check className="h-3.5 w-3.5 mr-1.5" /> Comparing</>
                ) : (
                  <><GitCompareArrows className="h-3.5 w-3.5 mr-1.5" /> Compare</>
                )}
              </Button>

              {/* Share */}
              <Button
                size="sm"
                onClick={handleCreatePublicShare}
                className="font-semibold"
                style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                data-testid="button-share-link-prominent"
              >
                <Share2 className="h-3.5 w-3.5 mr-1.5" /> Share Grade
              </Button>

              {/* More dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" data-testid="button-more-actions">
                    <MoreHorizontal className="h-3.5 w-3.5 mr-1.5" /> More
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem
                    onClick={() => setIsEmailDialogOpen(true)}
                    data-testid="menu-email-report"
                  >
                    <Mail className="h-3.5 w-3.5 mr-2" /> Email Report
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => window.print()}
                    data-testid="menu-print"
                  >
                    <Printer className="h-3.5 w-3.5 mr-2" /> Print
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={handleCreatePublicShare}
                    data-testid="menu-public-share"
                  >
                    <Share2 className="h-3.5 w-3.5 mr-2" /> Get Shareable Link
                  </DropdownMenuItem>
                  {user && (
                    <DropdownMenuItem
                      onClick={() => {
                        setMyLaundromatName(businessName.trim());
                        setIsMyLaundromatDialogOpen(true);
                      }}
                      data-testid="menu-my-laundromat"
                    >
                      <Store className="h-3.5 w-3.5 mr-2" /> Add to My Laundromat
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              <AnalysisReportGenerator
                analysis={analysisResult as any}
                isSubscriber={isSubscriber}
                onUpgradeClick={() => setShowUpgradeModal(true)}
              />
              <AnalysisSocialShare analysis={analysisResult} />

              <div className="mt-3 flex justify-center">
                <PostAnalysisReview
                  targetType="cleanbi_report"
                  targetId={analysisResult.address}
                  label="Was this CLEANBI grade helpful?"
                />
              </div>

              <div className="w-full mt-3">
                <OutcomeWidget
                  analysisId={analysisResult.id}
                  address={analysisResult.address}
                  score={analysisResult.cleanbiScore}
                  grade={analysisResult.grade}
                  userEmail={user?.email ?? undefined}
                />
              </div>

              <div className="flex-1" />

              {/* New Search */}
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => {
                  setAnalysisResult(null);
                  setCompetitors([]);
                  setAddress("");
                  setBusinessName("");
                  setStickyCtaDismissed(false);
                }}
                data-testid="button-new-analysis"
              >
                <Search className="h-3.5 w-3.5 mr-1.5" /> New Search
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* CLEAN Framework accordion */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14 }}
        className="no-print"
        data-testid="card-clean-methodology"
      >
        <Card className="border-border/60 overflow-hidden">
          <button
            onClick={() => setCleanFrameworkOpen(!cleanFrameworkOpen)}
            className="w-full px-4 sm:px-5 py-3 flex items-center justify-between gap-2 text-left transition-colors hover-elevate"
            style={{
              background: "linear-gradient(135deg, rgba(200,166,97,0.06) 0%, transparent 100%)",
            }}
            data-testid="button-toggle-clean-framework"
          >
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <div className="flex items-center gap-1.5">
                {(["C", "L", "E", "A", "N"] as const).map((letter, i) => {
                  const colors = ["#C8A661", "#3B82F6", "#8B5CF6", "#22C55E", "#F59E0B"];
                  return (
                    <span key={letter} className="text-xs font-black" style={{ color: colors[i] }}>
                      {letter}
                    </span>
                  );
                })}
              </div>
              <span className="text-sm font-bold text-foreground">Framework</span>
              <Badge
                className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] font-bold"
                style={{ backgroundColor: "rgba(200,166,97,0.12)", color: "#C8A661" }}
              >
                Kremers Doctrine
              </Badge>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-muted-foreground transition-transform duration-200 shrink-0 ${cleanFrameworkOpen ? "rotate-180" : ""}`}
            />
          </button>
          <AnimatePresence>
            {cleanFrameworkOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <CardContent className="p-0">
                  <div className="divide-y divide-border/40">
                    {[
                      {
                        letter: "C", word: "Community", icon: Users, color: "#C8A661",
                        insight: `Pop: ${Math.round(analysisResult.populationDensity).toLocaleString()}/mi² · Income: $${Math.round(analysisResult.medianIncome / 1000)}k`,
                        detail: "High-density renter markets with $35K–$65K incomes are the sweet spot",
                      },
                      {
                        letter: "L", word: "Lease Logic", icon: MapPin, color: "#3B82F6",
                        insight: `Walk: ${analysisResult.walkScore ?? "N/A"}${analysisResult.transitScore ? ` · Transit: ${analysisResult.transitScore}` : ""} · Traffic: ${analysisResult.trafficScore}/100`,
                        detail: "Rent above 25% of projected gross revenue is a red flag",
                      },
                      {
                        letter: "E", word: "Equipment", icon: Zap, color: "#8B5CF6",
                        insight: `${analysisResult.competitorCount} competitor${analysisResult.competitorCount !== 1 ? "s" : ""} within 3 miles`,
                        detail: "Modern front-loaders cut utility costs 20–40%",
                      },
                      {
                        letter: "A", word: "Accessibility", icon: TrendingUp, color: "#22C55E",
                        insight: `Opportunity: ${analysisResult.opportunityLevel.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}`,
                        detail: "The best location fails if customers can't find it",
                      },
                      {
                        letter: "N", word: "Numbers", icon: BarChart3, color: "#F59E0B",
                        insight: `Score: ${analysisResult.cleanbiScore}/100 · Grade: ${analysisResult.grade}`,
                        detail: "Revenue potential, operating costs, ROI, debt service",
                      },
                    ].map((step) => (
                      <div
                        key={step.letter}
                        className="flex items-start gap-3 px-4 sm:px-5 py-3"
                        data-testid={`clean-pillar-${step.letter}`}
                      >
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 text-xs font-black"
                          style={{ backgroundColor: `${step.color}15`, color: step.color }}
                        >
                          {step.letter}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                            <span className="text-xs font-bold text-foreground">{step.word}</span>
                            <step.icon className="h-3 w-3 text-muted-foreground/50" />
                          </div>
                          <p className="text-xs text-foreground/80 font-medium">{step.insight}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{step.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div
                    className="px-4 sm:px-5 py-3 flex items-center justify-between gap-2 flex-wrap"
                    style={{
                      background: "rgba(200,166,97,0.04)",
                      borderTop: "1px solid rgba(200,166,97,0.1)",
                    }}
                  >
                    <p className="text-xs text-muted-foreground">
                      From{" "}
                      <span className="font-semibold text-foreground">The Laundromat Doctrine</span>{" "}
                      by Nick Kremers &amp; Larry Larsen
                    </p>
                    <Link href="/methodology">
                      <Button variant="ghost" size="sm" className="text-xs" data-testid="link-full-methodology">
                        Full Methodology <ChevronRight className="h-3 w-3 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </motion.div>
    </>
  );
}
