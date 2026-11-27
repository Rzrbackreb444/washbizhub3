/**
 * SearchHeroSection — hero header + address/listing-URL search card + empty
 * state (grade legend, hot markets, demo preview, testimonials, trust strip).
 *
 * Does NOT contain analysis results; those are owned by the page component.
 */
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Target,
  ShieldCheck,
  BarChart3,
  Database,
  ChevronRight,
  MapPin,
  Search,
  Loader2,
  CheckCircle2,
  Link2,
  Zap,
  Globe,
  Flame,
  Crown,
  Lock,
} from "lucide-react";
import { AnalysisLoadingSequence } from "@/components/cleanbi/AnalysisLoadingSequence";
import { AnalysisPaywall } from "@/components/AnalysisPaywall";
import { DemoPreview } from "@/components/cleanbi/DemoPreview";
import { CleanbiTestimonials } from "@/components/cleanbi/CleanbiTestimonials";
import { CleanbiTrustStrip } from "@/components/CleanbiTrustStrip";
import { CleanbiLeadCapture } from "@/components/CleanbiLeadCapture";
import { CleanbiLiveActivity } from "@/components/cleanbi/CleanbiLiveActivity";
import { RecentGradesStrip } from "@/components/cleanbi/RecentGradesStrip";
import { ReviewShowcase } from "@/components/ReviewShowcase";
import { HOT_MARKETS } from "@/features/cleanbi/utils/insights";
import type { AnalysisResult } from "@/features/cleanbi/types";

interface SearchHeroSectionProps {
  address: string;
  setAddress: (v: string) => void;
  businessName: string;
  setBusinessName: (v: string) => void;
  addressInputRef: React.RefObject<HTMLInputElement>;
  searchTab: string;
  setSearchTab: (v: string) => void;
  isAnalyzing: boolean;
  analysisResult: AnalysisResult | null;
  validatedAddress: string | null;
  setValidatedAddress: (v: string | null) => void;
  quota: { remaining?: number; isUnlimited?: boolean };
  user: any;
  isAdmin: boolean;
  setShowUpgradeModal: (v: boolean) => void;
  listingUrl: string;
  setListingUrl: (v: string) => void;
  listingMutation: { isPending: boolean; mutate: (url: string) => void };
  analyzeLocation: (addr?: string) => void;
  handleRecentSelect: (addr: string) => void;
  paywallRef: React.RefObject<HTMLDivElement>;
  setShowSampleModal: (v: boolean) => void;
  setLocation: (path: string) => void;
}

export function SearchHeroSection({
  address,
  setAddress,
  businessName,
  setBusinessName,
  addressInputRef,
  searchTab,
  setSearchTab,
  isAnalyzing,
  analysisResult,
  validatedAddress,
  setValidatedAddress,
  quota,
  user,
  isAdmin,
  setShowUpgradeModal,
  listingUrl,
  setListingUrl,
  listingMutation,
  analyzeLocation,
  handleRecentSelect,
  paywallRef,
  setShowSampleModal,
  setLocation,
}: SearchHeroSectionProps) {
  return (
    <>
      {/* Hero header */}
      <div
        className="relative overflow-hidden no-print"
        style={{ background: "linear-gradient(135deg, #EFF5FA 0%, #FAFCFE 50%, #F0F7FF 100%)" }}
      >
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center">
          <div className="inline-flex items-center gap-1.5 text-[#2BB5B2] text-sm font-semibold tracking-widest uppercase mb-4">
            <Target className="h-4 w-4" />
            CLEANBI™ Location Intelligence
          </div>
          <h1
            className="text-3xl sm:text-4xl md:text-5xl font-black text-[#1D3461] tracking-tight mb-4"
            data-testid="heading-cleanbi"
            style={{ fontFamily: "Bebas Neue, Impact, sans-serif" }}
          >
            Score Any Address in 30 Seconds
          </h1>
          <p className="text-[#1D3461]/75 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Drop in any US address — an empty lot you're scouting, a laundromat you're thinking
            of buying, or the one you already own. We score it on 17 demographic, traffic, and
            competition factors and give you a grade.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4 text-xs" data-testid="text-use-cases">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1D3461]/5 border border-[#1D3461]/10 text-[#1D3461]/80" data-testid="badge-use-case-new">
              <Target className="h-3 w-3 text-[#2BB5B2]" /> New location scouting
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1D3461]/5 border border-[#1D3461]/10 text-[#1D3461]/80" data-testid="badge-use-case-buy">
              <ShieldCheck className="h-3 w-3 text-[#2BB5B2]" /> Pre-purchase due diligence
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1D3461]/5 border border-[#1D3461]/10 text-[#1D3461]/80" data-testid="badge-use-case-existing">
              <BarChart3 className="h-3 w-3 text-[#2BB5B2]" /> Score your current mat
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 mt-5 text-[#1D3461]/55 text-xs" data-testid="text-trust-badge">
            <span className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-[#2BB5B2]" />
              <span><span className="text-[#1D3461] font-semibold">35,000+</span> U.S. laundromats analyzed</span>
            </span>
            <span className="hidden sm:inline text-[#1D3461]/25">·</span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2BB5B2]" />
              <span>Powered by <span className="text-[#1D3461] font-semibold">U.S. Census + BLS + Google</span></span>
            </span>
            <span className="hidden sm:inline text-[#1D3461]/25">·</span>
            <span className="flex items-center gap-1.5">
              <BarChart3 className="h-3.5 w-3.5 text-[#2BB5B2]" />
              <span><span className="text-[#1D3461] font-semibold">17-factor</span> weighted scoring</span>
            </span>
          </div>
          <Link href="/methodology#clean">
            <div
              className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
              style={{ background: "rgba(43,181,178,0.08)", border: "1px solid rgba(43,181,178,0.2)", color: "#2BB5B2" }}
              data-testid="link-clean-framework"
            >
              Part of the C.L.E.A.N. Framework <ChevronRight className="h-3 w-3" />
            </div>
          </Link>
        </div>
      </div>

      {/* Search card */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-6 relative z-10 no-print">
        <Card className="shadow-lg border-border/60">
          <CardContent className="p-4 sm:p-6">
            {/* Verified address banner */}
            {validatedAddress && !analysisResult && (
              <div
                className="mb-4 flex items-center gap-3 rounded-lg px-4 py-3"
                style={{ background: "rgba(43,181,178,0.08)", border: "1px solid rgba(43,181,178,0.28)" }}
                data-testid="banner-address-verified"
              >
                <CheckCircle2 className="h-4 w-4 text-[#2BB5B2] shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">Address confirmed</p>
                  <p className="text-xs text-muted-foreground truncate">{validatedAddress}</p>
                </div>
                <button
                  onClick={() => setValidatedAddress(null)}
                  className="text-xs text-[#2BB5B2] hover:underline shrink-0 font-medium"
                  data-testid="button-change-address"
                >
                  Change
                </button>
              </div>
            )}

            <Tabs value={searchTab} onValueChange={setSearchTab}>
              <TabsList className="w-full mb-4">
                <TabsTrigger value="address" className="flex-1 gap-1.5" data-testid="tab-address-search">
                  <MapPin className="h-3.5 w-3.5" /> Address
                </TabsTrigger>
                <TabsTrigger value="listing" className="flex-1 gap-1.5" data-testid="tab-listing-import">
                  <Link2 className="h-3.5 w-3.5" /> Paste Listing URL
                </TabsTrigger>
              </TabsList>

              <TabsContent value="address" className="mt-0">
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1 relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
                      <Input
                        ref={addressInputRef}
                        placeholder="Street address, city, state, or zip code..."
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && analyzeLocation()}
                        className="pl-10"
                        data-testid="input-cleanbi-address"
                        aria-label="Enter address to analyze location"
                      />
                    </div>
                    <Button
                      onClick={() => analyzeLocation()}
                      disabled={isAnalyzing || !address.trim()}
                      className="font-semibold shrink-0"
                      style={{ backgroundColor: "#2BB5B2", color: "#ffffff" }}
                      data-testid="button-analyze"
                    >
                      {isAnalyzing ? (
                        <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Analyzing...</>
                      ) : (
                        <><Search className="h-4 w-4 mr-2" /> Grade This Location</>
                      )}
                    </Button>
                  </div>

                  {!analysisResult && !validatedAddress && (
                    <div className="flex items-start gap-2 px-1 mt-1" data-testid="text-credit-value">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E] shrink-0 mt-0.5" />
                      <p className="text-xs text-muted-foreground leading-snug">
                        <span className="font-semibold text-foreground">
                          Each grade pulls from 6+ federal &amp; commercial sources
                        </span>{" "}
                        — Census tract demographics, BLS employment, mapped competitors, property
                        data, and a 17-factor weighted score. ~30 seconds vs 8–14 hours of manual
                        research.
                      </p>
                    </div>
                  )}

                  {/* Canadian address detection */}
                  {!analysisResult &&
                    (() => {
                      const a = address.trim();
                      if (a.length < 3) return null;
                      const caPostal = /\b[ABCEGHJ-NPRSTVXY]\d[A-Z][ -]?\d[A-Z]\d\b/i.test(a);
                      const caProv =
                        /,\s*(ON|QC|BC|AB|MB|SK|NS|NB|NL|PE|NT|YT|NU)\b/i.test(a) ||
                        /\b(ontario|quebec|québec|british columbia|alberta|manitoba|saskatchewan|nova scotia|new brunswick|newfoundland|prince edward|northwest territories|yukon|nunavut)\b/i.test(a);
                      if (!caPostal && !caProv) return null;
                      return (
                        <div
                          className="flex items-start gap-2 px-1 mt-1 rounded-md bg-red-500/[0.06] border border-red-500/20 p-2"
                          data-testid="banner-canadian-address"
                        >
                          <MapPin className="h-3.5 w-3.5 text-red-400 shrink-0 mt-0.5" />
                          <p className="text-xs text-muted-foreground leading-snug">
                            <span className="font-semibold text-foreground">Looks like a Canadian address.</span>{" "}
                            The full 17-factor engine is US-only — but we just shipped{" "}
                            <Link
                              href="/cleanbi-canada"
                              className="font-semibold text-[#C8A661] hover:underline"
                              data-testid="link-canada-lite"
                            >
                              CLEANBI Canada (Lite)
                            </Link>
                            : free 4-factor grade with real StatsCan demographics + Google Places competitor scan.
                          </p>
                        </div>
                      );
                    })()}

                  {/* Business name input */}
                  <div className="relative">
                    <svg
                      className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                    <Input
                      placeholder="Business name (optional) — e.g. Suds &amp; Spin Laundromat"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && analyzeLocation()}
                      className="pl-10"
                      data-testid="input-cleanbi-business-name"
                    />
                  </div>

                  {/* Example address chips */}
                  {!address.trim() && !analysisResult && (
                    <div
                      className="flex flex-wrap gap-1.5"
                      role="group"
                      aria-label="Example addresses"
                      data-testid="example-address-chips"
                    >
                      <span className="text-xs text-muted-foreground mr-1 self-center">Try:</span>
                      {[
                        "4521 Westheimer Rd, Houston, TX",
                        "123 Main St, Austin, TX",
                        "8500 Beverly Blvd, Los Angeles, CA",
                      ].map((example) => (
                        <Button
                          key={example}
                          variant="outline"
                          size="sm"
                          onClick={() => setAddress(example)}
                          className="text-xs h-7"
                          data-testid={`chip-example-${example.split(",")[1]?.trim().toLowerCase().replace(/\s+/g, "-") || "addr"}`}
                        >
                          <MapPin className="w-3 h-3 mr-1" />
                          {example.split(",")[0]}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="listing" className="mt-0">
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">
                    Paste a BizBuySell, LoopNet, or BusinessBroker.net URL to extract listing data
                    and auto-run CLEANBI analysis.
                  </p>
                  <div className="flex gap-3">
                    <div className="flex-1 relative">
                      <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="https://www.bizbuysell.com/Business-Opportunity/..."
                        value={listingUrl}
                        onChange={(e) => setListingUrl(e.target.value)}
                        onKeyDown={(e) =>
                          e.key === "Enter" && listingUrl.trim() && listingMutation.mutate(listingUrl.trim())
                        }
                        className="pl-10"
                        disabled={listingMutation.isPending || isAnalyzing}
                        data-testid="input-listing-url"
                      />
                    </div>
                    <Button
                      onClick={() => listingMutation.mutate(listingUrl.trim())}
                      disabled={listingMutation.isPending || !listingUrl.trim() || isAnalyzing}
                      className="font-semibold shrink-0"
                      style={{ backgroundColor: "#2BB5B2", color: "#ffffff" }}
                      data-testid="button-import-listing"
                    >
                      {listingMutation.isPending ? (
                        <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Importing...</>
                      ) : (
                        <><Zap className="h-4 w-4 mr-2" /> Import &amp; Score</>
                      )}
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["BizBuySell", "LoopNet", "BusinessBroker.net"].map((src) => (
                      <Badge key={src} className="no-default-hover-elevate no-default-active-elevate text-xs bg-muted text-muted-foreground border-0">
                        {src}
                      </Badge>
                    ))}
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            {/* Quota + upgrade nudges */}
            {!(validatedAddress && !analysisResult) &&
              !isAdmin &&
              quota.remaining !== undefined &&
              !quota.isUnlimited &&
              quota.remaining >= 0 && (
                <div className="mt-3" data-testid="text-quota">
                  {quota.remaining === 0 ? (
                    <>
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30">
                        <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                          Custom analysis requires a paid report —{" "}
                          <button onClick={() => setShowUpgradeModal(true)} className="underline hover:no-underline">
                            $79 per address
                          </button>{" "}
                          or{" "}
                          <button onClick={() => setShowUpgradeModal(true)} className="underline hover:no-underline">
                            Pro $149/mo unlimited
                          </button>
                          .
                        </span>
                      </div>
                      {!user && (
                        <div className="mt-3">
                          <CleanbiLeadCapture
                            variant="quota-exhausted"
                            address={analysisResult?.address}
                            grade={analysisResult?.grade}
                            score={analysisResult?.cleanbiScore}
                            source="cleanbi_lead_gate_quota"
                          />
                        </div>
                      )}
                      {/* Locked factors preview */}
                      <div
                        className="mt-3 rounded-md border border-[#C8A661]/25 bg-[#C8A661]/5 p-3"
                        data-testid="locked-factors-preview"
                      >
                        <p className="text-xs font-bold uppercase tracking-wider text-[#C8A661] mb-2">
                          Locked in the full PDF — 17 weighted factors
                        </p>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                          {[
                            "Rent % of Revenue", "EBITDA Margin", "Turns Per Day",
                            "Market Saturation", "DSCR", "Renter Percentage",
                            "Population Density", "Traffic Score", "Equipment Mix",
                            "Median Income", "Utilities % Revenue", "Parking Score",
                            "Cashless Enabled", "WDF Space (sq ft)", "Household Size",
                            "Delivery Ready", "Curbside Ready",
                          ].map((label) => (
                            <div key={label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Lock className="h-2.5 w-2.5 text-[#C8A661] shrink-0" />
                              <span className="truncate">{label}</span>
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground mt-2 italic leading-snug">
                          Each factor is weighted, normalized, and benchmarked against optimal
                          ranges for laundromat performance. Get the full breakdown in the $79 PDF
                          — or unlimited with Pro.
                        </p>
                      </div>

                      {/* Logged-in free-tier upgrade pitch */}
                      {user && (!user.subscriptionTier || user.subscriptionTier === "free") && (
                        <div
                          className="mt-3 p-4 rounded-lg border-2 border-[#C8A661]/40 bg-gradient-to-br from-[#C8A661]/10 via-background to-[#0A1628]/20"
                          data-testid="cta-loggedin-quota-exhausted"
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <Crown className="h-4 w-4 text-[#C8A661]" />
                            <span className="text-sm font-bold text-foreground">
                              Unlock your full analysis.
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                            Real-estate consultants charge{" "}
                            <strong className="text-foreground">$500–$2,000</strong> for the same
                            analysis. Pro gets you unlimited grades, Hood Reports, and a saved deal
                            dashboard for $149/mo — pays for itself in 2 reports.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              onClick={() =>
                                setLocation(
                                  "/pricing?utm_source=washbizhub&utm_medium=cleanbi_explorer&utm_campaign=loggedin_quota_exhausted",
                                )
                              }
                              className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90"
                              data-testid="button-loggedin-go-pro"
                            >
                              Go Pro — $149/mo
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setShowUpgradeModal(true)}
                              data-testid="button-loggedin-buy-single"
                            >
                              Buy this report — $79
                            </Button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : null}
                </div>
              )}

            {/* Social proof strip */}
            <div className="mt-3">
              <CleanbiLiveActivity />
            </div>
            <RecentGradesStrip onSelect={handleRecentSelect} />
          </CardContent>
        </Card>
      </div>

      {/* Results container */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        {isAnalyzing && <AnalysisLoadingSequence />}

        {!isAnalyzing && validatedAddress && !analysisResult && (
          <div className="space-y-6" data-testid="cleanbi-paid-gate" ref={paywallRef}>
            <AnalysisPaywall
              analysisAddress={validatedAddress}
              hasAccess={false}
              isCheckingAccess={false}
              onShowSample={() => setShowSampleModal(true)}
              noBlur
            >
              <></>
            </AnalysisPaywall>
          </div>
        )}

        {!isAnalyzing && !analysisResult && !validatedAddress && (
          <div className="space-y-8" data-testid="status-empty">
            <div className="text-center pt-6">
              <h3 className="text-lg font-semibold text-foreground mb-1">
                Type in any address to see if it's a good laundromat location
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                We score it on 17 weighted factors — demographics, competition density,
                traffic patterns, walkability, income levels, and more — then give you a grade.
              </p>
              <div className="flex flex-wrap justify-center gap-3 mt-3">
                {[
                  { label: "A: 85+", color: "#22C55E" },
                  { label: "B: 70–84", color: "#A3E635" },
                  { label: "C: 55–69", color: "#FBBF24" },
                  { label: "Needs Work: <55", color: "#C8A661" },
                ].map((g) => (
                  <div key={g.label} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                    {g.label}
                  </div>
                ))}
              </div>
            </div>

            <Card className="border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2.5 text-base">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/10">
                    <Flame className="h-4 w-4 text-[#C8A661]" />
                  </div>
                  Hot Markets to Explore
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {HOT_MARKETS.map((market) => (
                    <button
                      key={market.city}
                      onClick={() => {
                        setAddress(market.address);
                        analyzeLocation(market.address);
                      }}
                      className="flex flex-col items-start gap-1.5 p-3 rounded-lg border border-border bg-card hover-elevate text-left"
                      data-testid={`button-hot-market-${market.city.toLowerCase().replace(/[^a-z]/g, "-")}`}
                    >
                      <div className="flex items-center gap-1.5 w-full">
                        <Globe className="h-3 w-3 text-[#C8A661] shrink-0" />
                        <span className="text-xs font-semibold text-foreground truncate">{market.city}</span>
                      </div>
                      <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-[#C8A661]/10 text-[#C8A661]">
                        {market.tag}
                      </Badge>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="border-t border-border pt-8">
              <DemoPreview
                onTryAddress={(addr) => {
                  setAddress(addr);
                  analyzeLocation(addr);
                }}
              />
            </div>

            <CleanbiTestimonials />
            <ReviewShowcase
              targetType="cleanbi_report"
              title="What operators say after their grade"
              subtitle="Real ratings from people who just analyzed a location."
              limit={6}
            />
            <CleanbiTrustStrip />

            <div className="text-center text-xs text-muted-foreground/60 pt-2 pb-4">
              Data sources: US Census Bureau, American Community Survey, Google Places API,
              Walk Score, BLS, proprietary databases
            </div>
          </div>
        )}
      </div>
    </>
  );
}
