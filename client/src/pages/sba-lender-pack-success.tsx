import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Download, FileText, Loader2, AlertTriangle, Mail, Home, MapPin, Wrench, ArrowRight, FileSearch } from "lucide-react";
import { trackPurchase } from "@/lib/analytics";
import { NextCTA } from "@/components/NextCTA";
import {
  ACQUISITION_MEMO_PRICE_DOLLARS,
  SBA_LENDER_PACK_PRICE_DOLLARS,
  BUYER_BUNDLE_PRICE_DOLLARS,
  BUYER_BUNDLE_SAVINGS_DOLLARS,
  TIERS,
} from "@shared/subscription-tiers";

const AADVANTAGE_URL = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

interface VerifyResponse {
  ok: boolean;
  accessToken?: string;
  address?: string;
  email?: string | null;
  error?: string;
}

export default function SbaLenderPackSuccessPage() {
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [data, setData] = useState<VerifyResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    const claimNonce = params.get("claim_nonce");
    if (!sessionId) {
      setStatus("error");
      setErrorMsg("No session ID found in URL.");
      return;
    }

    (async () => {
      try {
        const nonceParam = claimNonce ? `&claim_nonce=${encodeURIComponent(claimNonce)}` : "";
        const res = await fetch(`/api/sba-lender-pack/verify?session_id=${encodeURIComponent(sessionId)}${nonceParam}`);
        const json: VerifyResponse = await res.json();
        if (res.ok && json.ok) {
          setData(json);
          setStatus("success");
          trackPurchase({
            transactionId: sessionId,
            valueUsd: SBA_LENDER_PACK_PRICE_DOLLARS,
            productName: "SBA Lender Pack",
            productId: "sba_lender_pack",
          });
        } else {
          setErrorMsg(json.error || "Verification failed.");
          setStatus("error");
        }
      } catch (e: any) {
        setErrorMsg(e?.message || "Network error.");
        setStatus("error");
      }
    })();
  }, []);

  return (
    <div className="min-h-screen bg-background py-12 px-4" data-testid="page-sba-success">
      <Helmet>
        <title>Lender Pack — Order Confirmed | WashBizHub</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>

      <div className="max-w-2xl mx-auto">
        {status === "verifying" && (
          <Card>
            <CardContent className="p-8 text-center">
              <Loader2 className="h-10 w-10 animate-spin mx-auto mb-4 text-muted-foreground" />
              <h2 className="text-xl font-semibold mb-2">Confirming your purchase…</h2>
              <p className="text-sm text-muted-foreground">This takes just a moment.</p>
            </CardContent>
          </Card>
        )}

        {status === "error" && (
          <Card className="border-destructive/40">
            <CardContent className="p-8 text-center">
              <AlertTriangle className="h-10 w-10 mx-auto mb-4 text-destructive" />
              <h2 className="text-xl font-semibold mb-2">Could not verify your purchase</h2>
              <p className="text-sm text-muted-foreground mb-5">{errorMsg}</p>
              <p className="text-sm text-muted-foreground mb-6">
                If you were charged, please email <a href="mailto:support@washbizhub.com" className="underline">support@washbizhub.com</a> with your order details and we'll send your report immediately.
              </p>
              <Link href="/sba-lender-pack">
                <Button variant="outline" data-testid="button-back-to-pack">Back to SBA Lender Pack</Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {status === "success" && data && (
          <>
            <Card className="border-[#2BB5B2]/40 mb-6">
              <CardContent className="p-8 text-center">
                <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#2BB5B2]/15 flex items-center justify-center">
                  <CheckCircle2 className="h-8 w-8" style={{ color: "#2BB5B2" }} />
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold mb-2" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
                  Your Lender Pack is on the way
                </h1>
                <p className="text-muted-foreground mb-1">
                  Thank you for your purchase. Your underwriting report is being generated now.
                </p>
                {data.email && (
                  <p className="text-sm text-muted-foreground flex items-center justify-center gap-1.5 mt-3">
                    <Mail className="h-3.5 w-3.5" /> A copy will be emailed to <strong className="text-foreground">{data.email}</strong>
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="mb-6">
              <CardContent className="p-6">
                <h3 className="font-semibold text-base mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4" style={{ color: "#C8A661" }} />
                  Report Details
                </h3>
                <div className="text-sm text-muted-foreground space-y-2">
                  <div className="flex flex-wrap gap-1">
                    <span className="font-medium text-foreground">Property:</span>
                    <span data-testid="text-sba-address">{data.address || "—"}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <span className="font-medium text-foreground">Order ID:</span>
                    <span className="font-mono text-xs">{data.accessToken?.slice(0, 12)}…</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-muted/30 border-border/60 mb-6">
              <CardContent className="p-6">
                <h3 className="font-semibold text-base mb-3">What happens next</h3>
                <ol className="space-y-3 text-sm text-muted-foreground">
                  <li className="flex gap-3">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center text-xs font-semibold">1</span>
                    <span>We're pulling federal data: BLS quarterly employment, Census ACS demographics, market saturation, and DSCR projections for your property.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center text-xs font-semibold">2</span>
                    <span>Your PDF is formatted with cover letter, executive summary, citations, and methodology — ready to drop into your SBA file.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center text-xs font-semibold">3</span>
                    <span>Delivery within 60 seconds via email{data.email ? "" : " (please contact support if you didn't provide an email)"}.</span>
                  </li>
                </ol>
              </CardContent>
            </Card>

            <div className="flex flex-wrap gap-3 justify-center">
              <Button
                size="lg"
                className="font-semibold"
                style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                disabled
                data-testid="button-download-pending"
              >
                <Download className="h-4 w-4 mr-2" /> Report Generating…
              </Button>
              <Link href="/">
                <Button variant="outline" size="lg" data-testid="button-home">
                  <Home className="h-4 w-4 mr-2" /> Back to Home
                </Button>
              </Link>
            </div>

            {/* Memo cross-sell — SBA buyers often need the deal-proving memo too */}
            <Card className="mt-6 border-2 border-[#C8A661]/40 bg-gradient-to-br from-[#C8A661]/10 via-background to-background">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-md bg-[#C8A661]/15 flex items-center justify-center shrink-0">
                    <FileSearch className="h-5 w-5" style={{ color: "#C8A661" }} />
                  </div>
                  <div className="flex-1">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#C8A661] mb-1">
                      Step 3 — Prove the Deal Works
                    </div>
                    <h3 className="font-semibold text-base mb-1">
                      Need the Acquisition Memo too? Only ${ACQUISITION_MEMO_PRICE_DOLLARS - (BUYER_BUNDLE_PRICE_DOLLARS - SBA_LENDER_PACK_PRICE_DOLLARS)} more, save ${BUYER_BUNDLE_SAVINGS_DOLLARS}.
                    </h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      The SBA Pack gets it funded. The <strong>Acquisition Memo (${ACQUISITION_MEMO_PRICE_DOLLARS})</strong> proves it is worth funding:
                      15-section verdict, 17-factor scorecard, max-offer cap, negotiation playbook.
                      Bundle both for <strong>${BUYER_BUNDLE_PRICE_DOLLARS}</strong> instead of ${ACQUISITION_MEMO_PRICE_DOLLARS + SBA_LENDER_PACK_PRICE_DOLLARS} —
                      you have already paid ${SBA_LENDER_PACK_PRICE_DOLLARS}, so this is the cheapest moment to add it.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Link href={data.address ? `/acquisition-memo?address=${encodeURIComponent(data.address)}` : "/acquisition-memo"}>
                        <Button size="sm" style={{ backgroundColor: "#C8A661", color: "#09152B" }} className="font-semibold" data-testid="button-sba-add-memo">
                          Add Memo — ${ACQUISITION_MEMO_PRICE_DOLLARS} <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                        </Button>
                      </Link>
                      <Link href={data.address ? `/buyer-bundle?address=${encodeURIComponent(data.address)}` : "/buyer-bundle"}>
                        <Button size="sm" variant="outline" data-testid="button-sba-bundle">
                          Buyer Bundle — ${BUYER_BUNDLE_PRICE_DOLLARS} (save ${BUYER_BUNDLE_SAVINGS_DOLLARS})
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* One-ask NextCTA */}
            <div className="mt-6" data-testid="next-cta-sba-success">
              <NextCTA variant="card" />
            </div>

            {/* Cross-sell #1 — Pro upsell. SBA buyers usually evaluate multiple
                deals; Pro gives them unlimited scoring instead of one-off packs. */}
            <Card className="mt-8 border-[#C8A661]/40">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-md bg-[#C8A661]/15 flex items-center justify-center shrink-0">
                    <MapPin className="h-5 w-5" style={{ color: "#C8A661" }} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-base mb-1">Score every deal in your pipeline — $${TIERS.pro.monthlyPrice}/mo</h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      WashBizHub Pro gives you unlimited CLEANBI scores, every calculator, the My Laundromat dashboard, and Service Guy AI. Pays for itself the first deal you decide not to overpay for.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Link href="/pricing">
                        <Button size="sm" style={{ backgroundColor: "#C8A661", color: "#09152B" }} className="font-semibold" data-testid="button-sba-upsell-pro">
                          Compare Pro plans <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                        </Button>
                      </Link>
                      <Link href="/cleanbi-map">
                        <Button size="sm" variant="outline" data-testid="button-sba-cleanbi-map">
                          Open CLEANBI Map
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Cross-sell #2 — AAdvantage. Per platform policy every funding/
                equipment CTA routes through AAdvantage. SBA buyers actively
                shopping financing are the highest-intent audience for this. */}
            <Card className="mt-4 bg-[#0A1628] border-[#C8A661]/40 text-white">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-md bg-[#C8A661]/20 flex items-center justify-center shrink-0">
                    <Wrench className="h-5 w-5" style={{ color: "#C8A661" }} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-base mb-1 text-white">Need lender intros or equipment for this deal?</h3>
                    <p className="text-sm text-white/70 mb-3">
                      AAdvantage Laundry is the team we route every buyer to — SBA-friendly funding partners, Dexter & Continental equipment, and the 78K-member buyer community.
                    </p>
                    <a href={AADVANTAGE_URL} target="_blank" rel="noopener noreferrer">
                      <Button size="sm" style={{ backgroundColor: "#C8A661", color: "#09152B" }} className="font-semibold" data-testid="button-sba-aadvantage">
                        Visit AAdvantage Laundry <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                      </Button>
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>

            <p className="text-xs text-muted-foreground text-center mt-6">
              Questions? Email <a href="mailto:support@washbizhub.com" className="underline">support@washbizhub.com</a> with order ID {data.accessToken?.slice(0, 8)}…
            </p>
          </>
        )}
      </div>
    </div>
  );
}
