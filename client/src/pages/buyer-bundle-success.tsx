import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, Loader2, BookOpen, Banknote, ArrowRight, GraduationCap, Sparkles } from "lucide-react";
import { trackPurchase } from "@/lib/analytics";
import { NextCTA } from "@/components/NextCTA";
import { DOCTRINE_ACADEMY_PRICE_DOLLARS, TIERS } from "@shared/subscription-tiers";

interface VerifyResult {
  paid: boolean;
  address?: string;
  email?: string | null;
  priceDollars?: number;
}

export default function BuyerBundleSuccessPage() {
  const [state, setState] = useState<"verifying" | "paid" | "error">("verifying");
  const [data, setData] = useState<VerifyResult | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    if (!sessionId) {
      setState("error");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/buyer-bundle/verify?session_id=${encodeURIComponent(sessionId)}`);
        const json: VerifyResult = await res.json();
        if (cancelled) return;
        if (json.paid) {
          setData(json);
          setState("paid");
          trackPurchase({
            transactionId: sessionId,
            valueUsd: json.priceDollars ?? 249,
            productName: "Buyer Bundle (Memo + SBA Pack)",
            productId: "buyer_bundle",
          });
        } else {
          setState("error");
        }
      } catch {
        if (!cancelled) setState("error");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="min-h-screen bg-background" data-testid="page-buyer-bundle-success">
      <Helmet>
        <title>Buyer Bundle — Order Confirmed | WashBizHub</title>
      </Helmet>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        {state === "verifying" && (
          <Card>
            <CardContent className="p-10 text-center">
              <Loader2 className="h-10 w-10 mx-auto animate-spin text-[#C8A661] mb-4" />
              <p className="text-muted-foreground">Confirming your purchase…</p>
            </CardContent>
          </Card>
        )}

        {state === "error" && (
          <Card>
            <CardContent className="p-10 text-center">
              <p className="text-lg font-semibold mb-2">We couldn't confirm this session.</p>
              <p className="text-sm text-muted-foreground mb-5">
                If you completed checkout, your deliverables will still arrive — the webhook is the source of truth. Check your email or visit My Reports.
              </p>
              <Button asChild variant="outline">
                <Link href="/my-reports" data-testid="link-my-reports">Go to My Reports</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {state === "paid" && data && (
          <Card className="border-2 border-[#C8A661]/40">
            <CardContent className="p-8 sm:p-10">
              <div className="flex flex-col items-center text-center mb-8">
                <CheckCircle2 className="h-12 w-12 text-[#2BB5B2] mb-3" />
                <h1
                  className="text-3xl sm:text-4xl font-bold mb-2"
                  style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}
                >
                  Bundle confirmed
                </h1>
                <p className="text-muted-foreground">
                  Both deliverables for <strong className="text-foreground">{data.address || "your address"}</strong> are being prepared.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 mb-6">
                <div className="rounded-md border border-border/60 p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#C8A661]/15 text-[#C8A661] mb-3">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold mb-1">Acquisition Memo</h3>
                  <p className="text-sm text-muted-foreground">
                    Generating now — typically arrives in 2 minutes. Check your inbox at <strong className="text-foreground">{data.email || "the email on file"}</strong>.
                  </p>
                </div>

                <div className="rounded-md border border-border/60 p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#C8A661]/15 text-[#C8A661] mb-3">
                    <Banknote className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold mb-1">SBA Lender Pack</h3>
                  <p className="text-sm text-muted-foreground">
                    Ready immediately. The receipt email contains your access link — drop it straight into the lender's file.
                  </p>
                </div>
              </div>

              <div className="text-center">
                <Button asChild className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 font-bold">
                  <Link href="/my-reports" data-testid="link-success-my-reports">
                    View all deliverables in My Reports <ArrowRight className="h-4 w-4 ml-2" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* One-ask NextCTA — computed from server-side purchase state */}
        {state === "paid" && (
          <div className="mt-6" data-testid="next-cta-bundle-success">
            <NextCTA variant="banner" />
          </div>
        )}

        {/* Doctrine Academy upsell — only shown after a successful purchase. */}
        {state === "paid" && (
          <Card
            className="mt-8 border-2 border-[#C8A661]/60 bg-gradient-to-br from-[#0A1628] to-[#0d1e3a] text-white overflow-hidden"
            data-testid="card-academy-upsell"
          >
            <CardContent className="p-7 sm:p-9">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-4 w-4 text-[#C8A661]" />
                <p className="text-xs font-bold tracking-widest text-[#C8A661]">
                  YOU'RE BUYING ONE — WHY NOT MASTER THE WHOLE PROCESS?
                </p>
              </div>
              <div className="grid sm:grid-cols-[64px_1fr_auto] items-start gap-5">
                <div className="flex h-14 w-14 items-center justify-center rounded-md bg-[#C8A661] text-[#0A1628] shrink-0">
                  <GraduationCap className="h-7 w-7" />
                </div>
                <div>
                  <h3
                    className="text-2xl sm:text-3xl font-bold mb-2"
                    style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}
                  >
                    Doctrine Academy — $${DOCTRINE_ACADEMY_PRICE_DOLLARS}
                  </h3>
                  <p className="text-sm text-white/85 mb-3 leading-relaxed">
                    The full operator playbook: 12-chapter doctrine, acquisition workshop, underwriting templates, and
                    a <strong className="text-[#C8A661]">full year of WashBizHub Pro ($${TIERS.pro.yearlyPrice} value)</strong> bundled in.
                    Built for buyers who want the entire system, not just one deal's worth of tools.
                  </p>
                  <p className="text-xs text-white/55">
                    Net cost of the academy: $${DOCTRINE_ACADEMY_PRICE_DOLLARS} − $${TIERS.pro.yearlyPrice} Pro = effectively $${DOCTRINE_ACADEMY_PRICE_DOLLARS - TIERS.pro.yearlyPrice}. The course pays you to take it.
                  </p>
                </div>
                <Button
                  asChild
                  className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 font-bold shrink-0 sm:self-center"
                  data-testid="button-academy-upsell"
                >
                  <Link href="/academy">
                    Enroll <ArrowRight className="h-4 w-4 ml-1.5" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
