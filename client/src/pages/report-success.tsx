import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { SEO } from "@/components/SEO";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  FileText,
  Download,
  Mail,
  Crown,
  ArrowRight,
  Sparkles,
  BarChart3,
  MapPin,
  Users,
  DollarSign,
  Target,
  Search,
  Loader2,
  Share2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  ACQUISITION_MEMO_PRICE_DOLLARS,
  SBA_LENDER_PACK_PRICE_DOLLARS,
  BUYER_BUNDLE_PRICE_DOLLARS,
  BUYER_BUNDLE_SAVINGS_DOLLARS,
  TIERS,
  LITE_MEMO_PRICE_DOLLARS,
} from "@shared/subscription-tiers";
import { CLEANBI_OFFERS } from "@shared/cleanbi-offers";

const REPORT_INFO: Record<string, { name: string; icon: any; description: string; href: string }> = {
  demographics: {
    name: "Demographics Report",
    icon: Users,
    description: "Population, income, and customer segment analysis",
    href: "/demographic-clusterer"
  },
  location: {
    name: "Location Analysis",
    icon: MapPin,
    description: "Traffic, visibility, and accessibility scoring",
    href: "/smart-location-scout"
  },
  competition: {
    name: "Competition Intel",
    icon: Target,
    description: "Competitor analysis and market positioning",
    href: "/competitor-intelligence"
  },
  cleanbi: {
    name: CLEANBI_OFFERS.cleanbi_full_report.name,
    icon: BarChart3,
    description: CLEANBI_OFFERS.cleanbi_full_report.description,
    href: "/cleanbi-explorer"
  },
  cleanbi_quick_look: {
    name: CLEANBI_OFFERS.cleanbi_quick_look.name,
    icon: BarChart3,
    description: CLEANBI_OFFERS.cleanbi_quick_look.description,
    href: "/cleanbi-explorer"
  },
  valuation: {
    name: "Valuation Report",
    icon: DollarSign,
    description: "Professional business valuation estimate",
    href: "/valuation-analyzer"
  },
  acquisition_memo: {
    name: "Acquisition Memo",
    icon: FileText,
    description: "15-section investment-grade memo with verdict, max-offer cap, financial model, and 90-day plan",
    href: "/acquisition-memo"
  },
  lite_memo: {
    name: "Acquisition Memo Lite",
    icon: FileText,
    description: `3 decision-driving sections: BUY/PASS verdict, max-offer cap, and risk register. Upgradeable to the full $${ACQUISITION_MEMO_PRICE_DOLLARS} memo for $${ACQUISITION_MEMO_PRICE_DOLLARS - LITE_MEMO_PRICE_DOLLARS}.`,
    href: "/acquisition-memo"
  }
};

export default function ReportSuccess() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [reportType, setReportType] = useState<string>("demographics");
  // One-time claim nonce from the success URL — only used to verify the purchase.
  // The durable accessToken for report access is returned in verification?.accessToken.
  const [claimNonce, setClaimNonce] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSessionId(params.get("session_id"));
    setReportType(params.get("type") || "demographics");
    setClaimNonce(params.get("claim_nonce"));
  }, []);

  const { data: verification, isLoading, error } = useQuery<any>({
    queryKey: ["/api/report-checkout/verify", sessionId, claimNonce],
    queryFn: async () => {
      if (!sessionId) return null;
      const nonceParam = claimNonce ? `&claim_nonce=${encodeURIComponent(claimNonce)}` : "";
      const res = await fetch(`/api/report-checkout/verify?session_id=${sessionId}${nonceParam}`);
      if (!res.ok) throw new Error("Verification failed");
      return res.json();
    },
    enabled: !!sessionId,
    retry: 3,
    retryDelay: 1000,
    refetchInterval: (query) => {
      const data = query.state.data as any;
      if (!data) return false;
      // Memo flow (full + lite): keep re-verifying until the memo row appears
      // (webhook race) OR until the memo finishes generating. Stop on
      // ready/failed.
      if (data.reportType === "acquisition_memo" || data.reportType === "lite_memo") {
        if (!data.memoSlug) return 4000;
        if (data.memoStatus === "ready" || data.memoStatus === "failed") return false;
        return 4000;
      }
      // Quick Look is web-only — no PDF is ever generated, so never poll for one.
      if (data.reportType === "cleanbi_quick_look" || data.pdfStatus === "none") return false;
      // CLEANBI/legacy: poll until PDF is ready (or failed) — every 4s
      if (data.pdfStatus === "ready" || data.pdfStatus === "failed") return false;
      return 4000;
    },
    refetchIntervalInBackground: false,
  });

  const reportInfo = REPORT_INFO[reportType] || REPORT_INFO.demographics;
  const ReportIcon = reportInfo.icon;
  // Quick Look is intentionally web-only: no PDF pipeline runs for it, so we
  // never render the PDF button or "Preparing PDF…" state for those buyers.
  const isQuickLook =
    reportType === "cleanbi_quick_look" ||
    verification?.reportType === "cleanbi_quick_look" ||
    verification?.pdfStatus === "none";
  const pdfUrl: string | null = verification?.pdfUrl ?? null;
  const pdfStatus: string = verification?.pdfStatus ?? "pending";
  const pdfReady = pdfStatus === "ready" && !!pdfUrl;
  const pdfFailed = pdfStatus === "failed";

  const handleDownloadPdf = () => {
    if (!pdfUrl) return;
    window.open(pdfUrl, "_blank", "noopener,noreferrer");
  };

  const handleShare = async () => {
    const url = window.location.origin + "/cleanbi-explorer";
    const text = "I just scored my laundromat location with CLEANBI on WashBizHub.";
    if (navigator.share) {
      try {
        await navigator.share({ title: "WashBizHub CLEANBI", text, url });
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(url);
        toast({ title: "Link copied", description: "Share with anyone scouting laundromat locations." });
      } catch {}
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Confirming your purchase...</p>
        </div>
      </div>
    );
  }

  if (error || !verification?.success) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="py-8 text-center">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-xl font-bold mb-2">Verification Issue</h2>
            <p className="text-muted-foreground mb-6">
              We couldn't verify your purchase. If you completed payment, please check your email for confirmation.
            </p>
            <div className="space-y-2">
              <Link href="/analysis-hub">
                <Button className="w-full">Go to Analysis Hub</Button>
              </Link>
              <Link href="mailto:info@washbizhub.com">
                <Button variant="outline" className="w-full">Contact Support</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isMemo = reportType === "acquisition_memo" || reportType === "lite_memo";
  const memoSlug: string | null = verification?.memoSlug ?? null;
  const memoStatus: string | null = verification?.memoStatus ?? null;
  const memoShareToken: string | null = verification?.memoShareToken ?? null;
  const memoGenerating = isMemo && (!memoSlug || memoStatus === "pending" || memoStatus === "generating");

  // Auto-poll the memo row until it's ready (memo build is async, ~60-120s).
  // Pass the share token so anonymous Stripe buyers can read it without auth.
  const { data: memoPoll } = useQuery<any>({
    queryKey: ["/api/acquisition-memo", memoSlug, memoShareToken],
    queryFn: async () => {
      if (!memoSlug) return null;
      const tokenQs = memoShareToken ? `?t=${encodeURIComponent(memoShareToken)}` : "";
      const res = await fetch(`/api/acquisition-memo/${memoSlug}${tokenQs}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!memoSlug && memoStatus !== "ready" && memoStatus !== "failed",
    refetchInterval: (query) => {
      const data = query.state.data as any;
      if (!data) return 5000;
      if (data.status === "ready" || data.status === "failed") return false;
      return 5000;
    },
  });
  const liveMemoStatus = memoPoll?.status ?? memoStatus;
  const liveMemoReady = isMemo && !!memoSlug && liveMemoStatus === "ready";
  const liveMemoFailed = isMemo && liveMemoStatus === "failed";

  const accessUrl = (() => {
    if (isMemo && memoSlug) {
      const tokenQs = memoShareToken ? `?t=${encodeURIComponent(memoShareToken)}` : "";
      return `/acquisition-memo/${memoSlug}${tokenQs}`;
    }
    const base = reportInfo.href;
    const params = new URLSearchParams();
    // Use only the durable accessToken from the server response — never the one-time claimNonce
    const finalToken = verification?.accessToken;
    if (finalToken) params.set("accessToken", finalToken);
    if (verification?.reportContext?.address) params.set("address", verification.reportContext.address);
    // Tell the explorer this is the web-only Quick Look so it never starts PDF polling
    if (isQuickLook) params.set("offerId", "cleanbi_quick_look");
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  })();

  return (
    <>
      <SEO
        title="Purchase Complete — WashBizHub"
        description="Your report purchase is complete. Access your professional analysis report."
      />
      
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-12">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="text-3xl font-bold mb-2">Purchase Complete</h1>
            <p className="text-muted-foreground">
              Your {reportInfo.name} is ready
            </p>
          </div>

          <Card className="mb-6 border-2 border-green-500/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-[#C8A661]/10 rounded-lg">
                  <ReportIcon className="w-6 h-6 text-[#C8A661]" />
                </div>
                {reportInfo.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">{reportInfo.description}</p>
              
              {verification.reportContext?.address && (
                <div className="p-3 bg-muted/50 rounded-lg mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium" data-testid="text-success-address">{verification.reportContext.address}</span>
                  </div>
                </div>
              )}

              {isMemo ? (
                <>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Link href={accessUrl} className="flex-1">
                      <Button
                        className="w-full gap-2"
                        disabled={!liveMemoReady}
                        data-testid="button-access-memo"
                      >
                        {liveMemoReady ? (
                          <>
                            <Sparkles className="w-4 h-4" />
                            Open Your Acquisition Memo
                            <ArrowRight className="w-4 h-4" />
                          </>
                        ) : liveMemoFailed ? (
                          <>
                            <FileText className="w-4 h-4" />
                            Generation issue — check email
                          </>
                        ) : (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Building your memo…
                          </>
                        )}
                      </Button>
                    </Link>
                  </div>
                  {memoGenerating && !liveMemoReady && !liveMemoFailed && (
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                      Memos take 60–120 seconds to generate. This page updates automatically and the PDF will arrive in your inbox.
                    </p>
                  )}
                  {liveMemoFailed && (
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                      Something went wrong building your memo. We've already emailed you and our team — reply to that email for an immediate refund or regeneration.
                    </p>
                  )}
                </>
              ) : isQuickLook ? (
                <>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Link href={accessUrl} className="flex-1">
                      <Button className="w-full gap-2" data-testid="button-access-report">
                        <Sparkles className="w-4 h-4" />
                        View Your Quick Look
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 text-center" data-testid="text-quick-look-web-only">
                    Quick Look is delivered instantly as an interactive web result — there's no PDF to wait for. Bookmark the link in your confirmation email to return anytime.
                  </p>
                </>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Link href={accessUrl} className="flex-1">
                      <Button className="w-full gap-2" data-testid="button-access-report">
                        <Sparkles className="w-4 h-4" />
                        Access Your Report
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      className="flex-1 gap-2"
                      onClick={handleDownloadPdf}
                      disabled={!pdfReady}
                      data-testid="button-download-pdf"
                    >
                      {pdfReady ? (
                        <>
                          <Download className="w-4 h-4" />
                          Download PDF
                        </>
                      ) : pdfFailed ? (
                        <>
                          <FileText className="w-4 h-4" />
                          PDF unavailable
                        </>
                      ) : (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Preparing PDF…
                        </>
                      )}
                    </Button>
                  </div>
                  {!pdfReady && !pdfFailed && (
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                      PDF typically ready in 1–2 minutes. This page updates automatically.
                    </p>
                  )}
                  {pdfFailed && (
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                      Your interactive report is fully available above. Email <a href="mailto:info@washbizhub.com" className="underline">info@washbizhub.com</a> if you need a PDF copy.
                    </p>
                  )}
                </>
              )}

              <div className="flex items-center gap-2 mt-4 text-sm text-muted-foreground">
                <Mail className="w-4 h-4" />
                <span>Confirmation sent to: {verification.email}</span>
              </div>
            </CardContent>
          </Card>

          {/* FLYWHEEL: Score Another Address — single biggest post-purchase conversion lever */}
          <Card className="mb-6 border-2 border-[#C8A661]/40 bg-gradient-to-br from-[#C8A661]/10 via-background to-background">
            <CardContent className="py-5">
              <div className="flex items-start gap-4">
                <div className="p-2.5 bg-[#C8A661]/20 rounded-lg shrink-0">
                  <Search className="w-6 h-6 text-[#C8A661]" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-base mb-1">Considering another location?</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    Most buyers compare 3–5 addresses before signing a lease. Score another address now while the data is fresh.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link href="/cleanbi-explorer">
                      <Button className="gap-2" data-testid="button-score-another">
                        <Search className="w-4 h-4" />
                        Score Another Address
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      className="gap-2"
                      onClick={handleShare}
                      data-testid="button-share-cleanbi"
                    >
                      <Share2 className="w-4 h-4" />
                      Share CLEANBI
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* STEP 4 HANDOFF — SBA Lender Pack cross-sell. Memo-only. Frames the
              Buyer Bundle math front-and-center so the marginal cost feels like
              found money ($50 more = both deliverables, save $59 vs separate). */}
          {isMemo && (
            <Card className="mb-6 border-2 border-[#C8A661]/40 bg-gradient-to-br from-[#C8A661]/10 via-background to-background">
              <CardContent className="py-5">
                <div className="flex items-start gap-4">
                  <div className="p-2.5 bg-[#C8A661]/20 rounded-lg shrink-0">
                    <FileText className="w-6 h-6 text-[#C8A661]" />
                  </div>
                  <div className="flex-1">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#C8A661] mb-1">
                      Step 4 — Bank-Ready Loan Packet
                    </div>
                    <h3 className="font-bold text-base mb-1">
                      Going SBA? Add the Lender Pack — only ${SBA_LENDER_PACK_PRICE_DOLLARS - (BUYER_BUNDLE_PRICE_DOLLARS - ACQUISITION_MEMO_PRICE_DOLLARS)} more, save ${BUYER_BUNDLE_SAVINGS_DOLLARS}.
                    </h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      The Memo proves the deal works. The <strong>SBA Lender Pack (${SBA_LENDER_PACK_PRICE_DOLLARS})</strong> gets it funded:
                      5-year proforma, full DSCR build, SBA 7(a) eligibility, cover memo your BDO can submit.
                      Bundle both for <strong>${BUYER_BUNDLE_PRICE_DOLLARS}</strong> instead of ${ACQUISITION_MEMO_PRICE_DOLLARS + SBA_LENDER_PACK_PRICE_DOLLARS} —
                      you've already paid ${ACQUISITION_MEMO_PRICE_DOLLARS}, so this is the cheapest moment to add it.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Link href={verification?.reportContext?.address ? `/sba-lender-pack?address=${encodeURIComponent(verification.reportContext.address)}` : "/sba-lender-pack"}>
                        <Button className="gap-2 bg-[#C8A661] hover:bg-[#C8A661] text-[#0A1628] font-bold" data-testid="button-add-sba-pack">
                          Add SBA Pack — ${SBA_LENDER_PACK_PRICE_DOLLARS}
                          <ArrowRight className="w-4 h-4" />
                        </Button>
                      </Link>
                      <Link href={verification?.reportContext?.address ? `/buyer-bundle?address=${encodeURIComponent(verification.reportContext.address)}` : "/buyer-bundle"}>
                        <Button variant="outline" className="gap-2" data-testid="button-buyer-bundle">
                          Buyer Bundle — ${BUYER_BUNDLE_PRICE_DOLLARS} (save ${BUYER_BUNDLE_SAVINGS_DOLLARS})
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="bg-gradient-to-r from-[#C8A661]/10 to-[#C8A661]/5 border-[#C8A661]/30">
            <CardContent className="py-6">
              <div className="flex items-start gap-4">
                <div className="p-2 bg-[#C8A661]/20 rounded-lg">
                  <Crown className="w-6 h-6 text-[#C8A661]" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold mb-1">Pro pays for itself in 2 reports — 30-day money-back guarantee.</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    {isMemo
                      ? `You just paid $${ACQUISITION_MEMO_PRICE_DOLLARS} for one memo. Pro is $${TIERS.pro.monthlyPrice}/mo (or $${TIERS.pro.yearlyMonthlyEquiv}/mo billed annually) — 5 memos per month, plus the two outcomes you can't get from a single report:`
                      : `You just paid $79 for one report. Pro is $${TIERS.pro.monthlyPrice}/mo (or $${TIERS.pro.yearlyMonthlyEquiv}/mo billed annually) — the same wedge unlimited, plus the two outcomes you can't get from a single report:`}
                  </p>
                  {/* Canonical S4 Pro outcome triplet — mirrored on pricing.tsx, credit-success.tsx, UpgradeModal.tsx */}
                  <ul className="space-y-2 mb-4 text-sm">
                    <li className="flex items-start gap-2">
                      <span className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded bg-[#C8A661]/15 text-[#C8A661] text-xs font-bold mt-0.5">1</span>
                      <span><span className="font-semibold">Avoid the $200K mistake.</span> <span className="text-muted-foreground">Score every deal before you offer — unlimited CLEANBI + competitor maps.</span></span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded bg-[#C8A661]/15 text-[#C8A661] text-xs font-bold mt-0.5">2</span>
                      <span><span className="font-semibold">Be first on good deals.</span> <span className="text-muted-foreground">Deal Alerts email you the moment new listings match your buy box.</span></span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded bg-[#C8A661]/15 text-[#C8A661] text-xs font-bold mt-0.5">3</span>
                      <span><span className="font-semibold">Underwrite with confidence.</span> <span className="text-muted-foreground">Full PDFs, Hood Reports, My Laundromat dashboard.</span></span>
                    </li>
                  </ul>
                  <Link href="/pricing?utm_source=internal&utm_medium=report_success&utm_campaign=pro_trial">
                    <Button variant="outline" className="gap-2" data-testid="button-upgrade-pro">
                      <Crown className="w-4 h-4" />
                      Get Pro
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="mt-8 text-center">
            <Link href="/analysis-hub">
              <Button variant="ghost" className="gap-2">
                <ArrowRight className="w-4 h-4" />
                Explore More Analysis Tools
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
