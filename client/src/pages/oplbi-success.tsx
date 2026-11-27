/**
 * Stripe success-redirect landing. Polls the by-session endpoint until the
 * webhook has created the oplValuations row + intakeToken, then bounces the
 * buyer straight to the intake form.
 */
import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Helmet } from "react-helmet-async";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, ArrowRight } from "lucide-react";

export default function OplbiSuccess() {
  const [status, setStatus] = useState<"polling" | "ready" | "timeout">("polling");
  const [intakeUrl, setIntakeUrl] = useState<string | null>(null);
  const [, setLocation] = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    if (!sessionId) { setStatus("timeout"); return; }

    let attempts = 0;
    const maxAttempts = 30; // ~60s
    const tick = async () => {
      attempts++;
      try {
        const res = await fetch(`/api/opl-valuation/by-session/${encodeURIComponent(sessionId)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.intakeToken) {
            const u = `/oplbi-intake?token=${encodeURIComponent(data.intakeToken)}&slug=${encodeURIComponent(data.slug)}`;
            setIntakeUrl(u);
            setStatus("ready");
            setTimeout(() => setLocation(u), 1500);
            return;
          }
        }
      } catch {}
      if (attempts >= maxAttempts) { setStatus("timeout"); return; }
      setTimeout(tick, 2000);
    };
    tick();
  }, [setLocation]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Helmet><title>Payment received — WashBizHub OPL BI</title></Helmet>
      <Card className="max-w-xl w-full p-8 text-center" data-testid="card-oplbi-success">
        <CheckCircle2 className="h-16 w-16 text-[#C8A661] mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">Payment received</h1>
        {status === "polling" && (
          <>
            <p className="text-muted-foreground mb-6">Setting up your intake form…</p>
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#C8A661]" />
          </>
        )}
        {status === "ready" && intakeUrl && (
          <>
            <p className="text-muted-foreground mb-6">Redirecting you to the plant intake form…</p>
            <Link href={intakeUrl}>
              <Button className="bg-[#C8A661] text-[#0A1628] hover:bg-[#b59550]" data-testid="button-go-to-intake">
                Continue to Intake <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </>
        )}
        {status === "timeout" && (
          <>
            <p className="text-muted-foreground mb-6">
              Your intake form link is on its way to your inbox. Check your email — if it doesn't arrive within 5 minutes, reply to your Stripe receipt and we'll resend.
            </p>
            <Link href="/oplbi"><Button variant="outline" data-testid="button-back-to-oplbi">Back to OPL BI</Button></Link>
          </>
        )}
      </Card>
    </div>
  );
}
