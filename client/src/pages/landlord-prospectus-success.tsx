import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, AlertTriangle, Mail, Home, Clock, PenTool, ArrowRight, Zap } from "lucide-react";
import { trackPurchase } from "@/lib/analytics";
import {
  LANDLORD_PROSPECTUS_PRICE_DOLLARS,
  LANDLORD_FOUNDER_PRICE_DOLLARS,
  LANDLORD_FOUNDER_TURNAROUND_DAYS,
} from "@shared/subscription-tiers";

const FOUNDER_PRODUCT_TYPE = "landlord_prospectus_founder";

interface VerifyResponse {
  ok: boolean;
  productType?: string;
  productName?: string;
  address?: string;
  turnaround?: string;
  error?: string;
}

export default function LandlordProspectusSuccessPage() {
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [data, setData] = useState<VerifyResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    if (!sessionId) {
      setStatus("error");
      setErrorMsg("No session ID found in URL.");
      return;
    }
    (async () => {
      try {
        const res = await fetch(`/api/document-orders/verify?session_id=${encodeURIComponent(sessionId)}`);
        const json: VerifyResponse = await res.json();
        if (res.ok && json.ok) {
          setData(json);
          setStatus("success");
          const isFounder = json.productType === FOUNDER_PRODUCT_TYPE;
          trackPurchase({
            transactionId: sessionId,
            valueUsd: isFounder ? LANDLORD_FOUNDER_PRICE_DOLLARS : LANDLORD_PROSPECTUS_PRICE_DOLLARS,
            productName: json.productName || "Landlord Prospectus",
            productId: json.productType || "landlord_prospectus",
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

  const isFounder = data?.productType === FOUNDER_PRODUCT_TYPE;

  return (
    <div className="min-h-screen bg-background py-12 px-4" data-testid="page-landlord-prospectus-success">
      <Helmet>
        <title>Order Received — Landlord Prospectus | WashBizHub</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <div className="max-w-2xl mx-auto">
        {status === "verifying" && (
          <Card><CardContent className="p-8 text-center">
            <Loader2 className="h-10 w-10 animate-spin mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2">Confirming your order…</h2>
          </CardContent></Card>
        )}
        {status === "error" && (
          <Card className="border-destructive/40"><CardContent className="p-8 text-center">
            <AlertTriangle className="h-10 w-10 mx-auto mb-4 text-destructive" />
            <h2 className="text-xl font-semibold mb-2">Could not verify your purchase</h2>
            <p className="text-sm text-muted-foreground mb-5">{errorMsg}</p>
            <p className="text-sm text-muted-foreground mb-6">
              If you were charged, email <a href="mailto:support@washbizhub.com" className="underline">support@washbizhub.com</a> with your order details.
            </p>
            <Link href="/landlord-prospectus"><Button variant="outline">Back to Landlord Prospectus</Button></Link>
          </CardContent></Card>
        )}
        {status === "success" && data && (
          <>
            <Card className="border-[#2BB5B2]/40 mb-6"><CardContent className="p-8 text-center">
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#2BB5B2]/15 flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8" style={{ color: "#2BB5B2" }} />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold mb-2" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
                {isFounder ? "Your Prospectus is being prepared" : "Your Prospectus is on its way"}
              </h1>
              {isFounder ? (
                <p className="text-muted-foreground mb-1">
                  We're generating your prospectus now, then Nick personally reviews and signs it before it ships. Expected delivery: <strong className="text-foreground">{data.turnaround || `~${LANDLORD_FOUNDER_TURNAROUND_DAYS} business days`}</strong>.
                </p>
              ) : (
                <p className="text-muted-foreground mb-1">
                  We're generating it right now and emailing it to you in <strong className="text-foreground">just a few minutes</strong> — no waiting in a queue.
                </p>
              )}
              <p className="text-sm text-muted-foreground flex items-center justify-center gap-1.5 mt-3">
                <Mail className="h-3.5 w-3.5" /> {isFounder
                  ? "Confirmation email sent. A second email with the download link follows once Nick signs off."
                  : "Confirmation email sent. The download link lands in your inbox the moment it's ready."}
              </p>
            </CardContent></Card>

            <Card className="mb-6"><CardContent className="p-6">
              <h3 className="font-semibold text-base mb-3 flex items-center gap-2">
                <PenTool className="h-4 w-4" style={{ color: "#C8A661" }} /> Order Details
              </h3>
              <div className="text-sm text-muted-foreground space-y-2">
                <div className="flex flex-wrap gap-1"><span className="font-medium text-foreground">Property:</span><span data-testid="text-lp-address">{data.address || "—"}</span></div>
                <div className="flex flex-wrap gap-1"><span className="font-medium text-foreground">Product:</span><span>{data.productName}</span></div>
              </div>
            </CardContent></Card>

            <Card className="bg-muted/30 border-border/60 mb-6"><CardContent className="p-6">
              <h3 className="font-semibold text-base mb-3 flex items-center gap-2">
                {isFounder ? <Clock className="h-4 w-4" style={{ color: "#C8A661" }} /> : <Zap className="h-4 w-4" style={{ color: "#C8A661" }} />} What happens next
              </h3>
              <ol className="space-y-3 text-sm text-muted-foreground">
                {isFounder ? (
                  <>
                    <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center text-xs font-semibold">1</span><span>We pull federal demographic data for your property and generate the full prospectus draft automatically.</span></li>
                    <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center text-xs font-semibold">2</span><span>Nick personally reviews every line, adjusts the framing, and signs the cover letter.</span></li>
                    <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center text-xs font-semibold">3</span><span>You receive a "ready to download" email in ~{LANDLORD_FOUNDER_TURNAROUND_DAYS} business days. Track status anytime in My Reports.</span></li>
                  </>
                ) : (
                  <>
                    <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center text-xs font-semibold">1</span><span>We pull federal demographic data for your property and build the anchor-tenant case automatically.</span></li>
                    <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center text-xs font-semibold">2</span><span>The founder-signed cover letter is merged into your branded PDF.</span></li>
                    <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center text-xs font-semibold">3</span><span>The download link arrives by email in minutes — and it's always available in My Reports.</span></li>
                  </>
                )}
              </ol>
            </CardContent></Card>

            <div className="flex flex-wrap gap-3 justify-center">
              <Link href="/my-reports"><Button size="lg" className="font-semibold" style={{ backgroundColor: "#C8A661", color: "#09152B" }} data-testid="button-my-reports">
                {isFounder ? "Track Order in My Reports" : "View in My Reports"} <ArrowRight className="h-4 w-4 ml-2" />
              </Button></Link>
              <Link href="/"><Button variant="outline" size="lg" data-testid="button-home"><Home className="h-4 w-4 mr-2" /> Back to Home</Button></Link>
            </div>

            <p className="text-xs text-muted-foreground text-center mt-6">
              Questions? Reply to your confirmation email or contact <a href="mailto:support@washbizhub.com" className="underline">support@washbizhub.com</a>.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
