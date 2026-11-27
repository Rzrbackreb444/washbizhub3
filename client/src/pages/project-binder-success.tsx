import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, AlertTriangle, Mail, Home, Clock, PenTool, Phone, ArrowRight } from "lucide-react";
import { trackPurchase } from "@/lib/analytics";
import { PROJECT_BINDER_PRICE_DOLLARS, PROJECT_BINDER_TURNAROUND_DAYS } from "@shared/subscription-tiers";

interface VerifyResponse {
  ok: boolean;
  productType?: string;
  productName?: string;
  address?: string;
  turnaround?: string;
  error?: string;
}

export default function ProjectBinderSuccessPage() {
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
          trackPurchase({
            transactionId: sessionId,
            valueUsd: PROJECT_BINDER_PRICE_DOLLARS,
            productName: "Project Binder",
            productId: "project_binder",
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
    <div className="min-h-screen bg-background py-12 px-4" data-testid="page-project-binder-success">
      <Helmet>
        <title>Reservation Confirmed — Project Binder | WashBizHub</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <div className="max-w-2xl mx-auto">
        {status === "verifying" && (
          <Card><CardContent className="p-8 text-center">
            <Loader2 className="h-10 w-10 animate-spin mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2">Confirming your reservation…</h2>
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
            <Link href="/project-binder"><Button variant="outline">Back to Project Binder</Button></Link>
          </CardContent></Card>
        )}
        {status === "success" && data && (
          <>
            <Card className="border-[#2BB5B2]/40 mb-6"><CardContent className="p-8 text-center">
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#2BB5B2]/15 flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8" style={{ color: "#2BB5B2" }} />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold mb-2" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
                Your Binder is reserved
              </h1>
              <p className="text-muted-foreground mb-1">
                Nick will reach out within 24 hours to schedule your intake call. Full delivery: <strong className="text-foreground">{data.turnaround || `${PROJECT_BINDER_TURNAROUND_DAYS} business days`}</strong> from the intake.
              </p>
              <p className="text-sm text-muted-foreground flex items-center justify-center gap-1.5 mt-3">
                <Mail className="h-3.5 w-3.5" /> Confirmation email sent.
              </p>
            </CardContent></Card>

            <Card className="mb-6"><CardContent className="p-6">
              <h3 className="font-semibold text-base mb-3 flex items-center gap-2">
                <PenTool className="h-4 w-4" style={{ color: "#C8A661" }} /> Project Details
              </h3>
              <div className="text-sm text-muted-foreground space-y-2">
                <div className="flex flex-wrap gap-1"><span className="font-medium text-foreground">Property:</span><span data-testid="text-pb-address">{data.address || "—"}</span></div>
                <div className="flex flex-wrap gap-1"><span className="font-medium text-foreground">Product:</span><span>{data.productName}</span></div>
              </div>
            </CardContent></Card>

            <Card className="bg-muted/30 border-border/60 mb-6"><CardContent className="p-6">
              <h3 className="font-semibold text-base mb-3 flex items-center gap-2">
                <Clock className="h-4 w-4" style={{ color: "#C8A661" }} /> What happens next
              </h3>
              <ol className="space-y-3 text-sm text-muted-foreground">
                <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center text-xs font-semibold">1</span><span className="flex items-start gap-2"><Phone className="h-3.5 w-3.5 mt-0.5 text-[#2BB5B2] shrink-0" /> Intake call scheduled within 24 hours — your deal, your buy box, your funding plan.</span></li>
                <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center text-xs font-semibold">2</span><span>Nick co-authors your binder: Acquisition Memo, SBA Pack, and a custom doctrine chapter built around the call. {PROJECT_BINDER_TURNAROUND_DAYS} business days.</span></li>
                <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center text-xs font-semibold">3</span><span>Delivery email with download link + editable Google Doc copy. Then a 60-minute revision call + one revision round.</span></li>
              </ol>
            </CardContent></Card>

            <div className="flex flex-wrap gap-3 justify-center">
              <Link href="/my-reports"><Button size="lg" className="font-semibold" style={{ backgroundColor: "#C8A661", color: "#09152B" }} data-testid="button-my-reports">
                Track Project in My Reports <ArrowRight className="h-4 w-4 ml-2" />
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
