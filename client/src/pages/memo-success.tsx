import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { SEO } from "@/components/SEO";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  CheckCircle,
  FileText,
  Sparkles,
  Loader2,
  Mail,
  ArrowRight,
  Crown,
  Search,
  Share2,
  MapPin,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { NextCTA } from "@/components/NextCTA";
import {
  ACQUISITION_MEMO_PRICE_DOLLARS,
  SBA_LENDER_PACK_PRICE_DOLLARS,
  BUYER_BUNDLE_PRICE_DOLLARS,
  BUYER_BUNDLE_SAVINGS_DOLLARS,
  TIERS,
} from "@shared/subscription-tiers";

interface MemoSuccessData {
  success: boolean;
  memoSlug?: string;
  memoStatus?: string;
  memoShareToken?: string;
  pdfUrl?: string;
  pdfStatus?: string;
  email?: string;
  reportContext?: {
    address?: string;
  };
  accessToken?: string;
  reportType?: string;
}

export default function MemoSuccessPage() {
  const { toast } = useToast();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [claimNonce, setClaimNonce] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSessionId(params.get("session_id"));
    // Full memo checkout uses claim_nonce
    setClaimNonce(params.get("claim_nonce"));
  }, []);

  const { data: verification, isLoading, error } = useQuery<MemoSuccessData>({
    queryKey: ["/api/report-checkout/verify", sessionId, claimNonce],
    queryFn: async () => {
      if (!sessionId) return null as any;
      const nonceParam = claimNonce ? `&claim_nonce=${encodeURIComponent(claimNonce)}` : "";
      const res = await fetch(`/api/report-checkout/verify?session_id=${sessionId}${nonceParam}`);
      if (!res.ok) throw new Error("Verification failed");
      return res.json();
    },
    enabled: !!sessionId,
    retry: 3,
    retryDelay: 1000,
    refetchInterval: (query) => {
      const data = query.state.data as MemoSuccessData | undefined;
      if (!data) return false;
      if (!data.memoSlug) return 4000;
      if (data.memoStatus === "ready" || data.memoStatus === "failed") return false;
      return 4000;
    },
    refetchIntervalInBackground: false,
  });

  const memoSlug = verification?.memoSlug ?? null;
  const memoStatus = verification?.memoStatus ?? null;
  const memoShareToken = verification?.memoShareToken ?? null;
  const memoGenerating = !memoSlug || memoStatus === "pending" || memoStatus === "generating";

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
  const liveMemoReady = !!memoSlug && liveMemoStatus === "ready";
  const liveMemoFailed = liveMemoStatus === "failed";

  const accessUrl = (() => {
    if (!memoSlug) return null;
    const tokenQs = memoShareToken ? `?t=${encodeURIComponent(memoShareToken)}` : "";
    return `/acquisition-memo/${memoSlug}${tokenQs}`;
  })();

  const handleShare = async () => {
    const url = window.location.origin + "/acquisition-memo";
    const text = "I just got an investment-grade Acquisition Memo from WashBizHub.";
    if (navigator.share) {
      try {
        await navigator.share({ title: "WashBizHub Acquisition Memo", text, url });
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(url);
        toast({ title: "Link copied", description: "Share with anyone scouting laundromat deals." });
      } catch {}
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Confirming your memo purchase...</p>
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
              <AlertTriangle className="w-8 h-8 text-red-600" />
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

  const address = verification?.reportContext?.address;

  return (
    <>
      <SEO
        title="Acquisition Memo — Order Confirmed | WashBizHub"
        description="Your investment-grade acquisition memo is being generated. Access it here or download the PDF."
      />
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-12">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-[#C8A661]/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-[#C8A661]" />
            </div>
            <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              Acquisition Memo Confirmed
            </h1>
            <p className="text-muted-foreground">
              Your 15-section investment-grade memo is being generated
            </p>
          </div>

          <Card className="mb-6 border-2 border-[#C8A661]/30">
            <CardContent className="py-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-[#C8A661]/10 rounded-lg">
                  <FileText className="w-6 h-6 text-[#C8A661]" />
                </div>
                <div>
                  <h3 className="font-bold text-base">Acquisition Memo</h3>
                  <p className="text-sm text-muted-foreground">15-section investment-grade memo</p>
                </div>
              </div>

              {address && (
                <div className="p-3 bg-muted/50 rounded-lg mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium" data-testid="text-memo-address">{address}</span>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                {accessUrl ? (
                  <Link href={accessUrl} className="flex-1">
                    <Button className="w-full gap-2" disabled={!liveMemoReady} data-testid="button-access-memo">
                      {liveMemoReady ? (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Open Your Memo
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
                          Building your memo...
                        </>
                      )}
                    </Button>
                  </Link>
                ) : (
                  <Button className="w-full gap-2" disabled data-testid="button-access-memo-loading">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Building your memo...
                  </Button>
                )}
              </div>

              {memoGenerating && !liveMemoReady && !liveMemoFailed && (
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  Memos take 60-120 seconds to generate. This page updates automatically and the PDF will arrive in your inbox.
                </p>
              )}
              {liveMemoFailed && (
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  Something went wrong building your memo. We have already emailed you and our team — reply to that email for an immediate refund or regeneration.
                </p>
              )}

              <div className="flex items-center gap-2 mt-4 text-sm text-muted-foreground">
                <Mail className="w-4 h-4" />
                <span>Confirmation sent to: {verification.email}</span>
              </div>
            </CardContent>
          </Card>

          {/* One-ask NextCTA */}
          <div data-testid="next-cta-memo-success">
            <NextCTA variant="banner" />
          </div>

          {/* SBA Lender Pack cross-sell — memo buyers need the next step */}
          <Card className="mt-6 border-2 border-[#C8A661]/40 bg-gradient-to-br from-[#C8A661]/10 via-background to-background">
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
                    you have already paid ${ACQUISITION_MEMO_PRICE_DOLLARS}, so this is the cheapest moment to add it.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link href={address ? `/sba-lender-pack?address=${encodeURIComponent(address)}` : "/sba-lender-pack"}>
                      <Button className="gap-2 bg-[#C8A661] hover:bg-[#C8A661] text-[#0A1628] font-bold" data-testid="button-add-sba-pack">
                        Add SBA Pack — ${SBA_LENDER_PACK_PRICE_DOLLARS}
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Link href={address ? `/buyer-bundle?address=${encodeURIComponent(address)}` : "/buyer-bundle"}>
                      <Button variant="outline" className="gap-2" data-testid="button-buyer-bundle">
                        Buyer Bundle — ${BUYER_BUNDLE_PRICE_DOLLARS} (save ${BUYER_BUNDLE_SAVINGS_DOLLARS})
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Flywheel — score another address */}
          <Card className="mt-6 border-2 border-[#C8A661]/40 bg-gradient-to-br from-[#C8A661]/10 via-background to-background">
            <CardContent className="py-5">
              <div className="flex items-start gap-4">
                <div className="p-2.5 bg-[#C8A661]/20 rounded-lg shrink-0">
                  <Search className="w-6 h-6 text-[#C8A661]" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-base mb-1">Considering another location?</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    Most buyers compare 3-5 addresses before signing a lease. Score another address now while the data is fresh.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link href="/cleanbi-explorer">
                      <Button className="gap-2" data-testid="button-score-another">
                        <Search className="w-4 h-4" />
                        Score Another Address
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Button variant="outline" className="gap-2" onClick={handleShare} data-testid="button-share-memo">
                      <Share2 className="w-4 h-4" />
                      Share
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pro upsell */}
          <Card className="mt-6 bg-gradient-to-r from-[#C8A661]/10 to-[#C8A661]/5 border-[#C8A661]/30">
            <CardContent className="py-6">
              <div className="flex items-start gap-4">
                <div className="p-2 bg-[#C8A661]/20 rounded-lg">
                  <Crown className="w-6 h-6 text-[#C8A661]" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold mb-1">Pro pays for itself in 2 reports — 30-day money-back guarantee.</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    You just paid ${ACQUISITION_MEMO_PRICE_DOLLARS} for one memo. Pro is $${TIERS.pro.monthlyPrice}/mo (or $${TIERS.pro.yearlyMonthlyEquiv}/mo billed annually) — 5 memos per month, plus the two outcomes you can not get from a single report:
                  </p>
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
                  <Link href="/pricing?utm_source=internal&utm_medium=memo_success&utm_campaign=pro_trial">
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
            <Link href="/my-reports">
              <Button variant="ghost" className="gap-2">
                <ArrowRight className="w-4 h-4" />
                View All Reports
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
