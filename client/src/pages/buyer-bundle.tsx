import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { readUtmAttribution } from "@/lib/utm";
import { GuaranteeBadge } from "@/components/GuaranteeBadge";
import {
  ACQUISITION_MEMO_PRICE_DOLLARS,
  SBA_LENDER_PACK_PRICE_DOLLARS,
  BUYER_BUNDLE_PRICE_DOLLARS,
} from "@shared/subscription-tiers";
import {
  ArrowRight, BookOpen, Banknote, Check, Loader2, Lock, Sparkles, Shield, Clock,
} from "lucide-react";

const SEPARATE_TOTAL = ACQUISITION_MEMO_PRICE_DOLLARS + SBA_LENDER_PACK_PRICE_DOLLARS;
const SAVINGS = SEPARATE_TOTAL - BUYER_BUNDLE_PRICE_DOLLARS;

export default function BuyerBundlePage() {
  const { toast } = useToast();
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Pre-fill address from cart-abandon recovery email link.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const a = params.get("address");
    if (a) setAddress(a);
    if (params.get("canceled") === "true") {
      toast({
        title: "Checkout canceled",
        description: "No charge was made — your details are still here. Finish whenever you're ready.",
      });
    }
  }, [toast]);

  const handleCheckout = async () => {
    if (address.trim().length < 5) {
      toast({ title: "Address required", description: "Enter the property you're underwriting.", variant: "destructive" });
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      toast({ title: "Email required", description: "We send the deliverables to your inbox.", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const { trackEvent } = await import("@/hooks/useTrackEvent");
      trackEvent("checkout_clicked", { product: "buyer_bundle", priceCents: 24900 });
      const res = await apiRequest("POST", "/api/buyer-bundle/checkout", {
        address: address.trim(),
        email: email.trim(),
        ...readUtmAttribution(),
      });
      const data = await res.json();
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        throw new Error(data.error || "Checkout failed");
      }
    } catch (err: any) {
      toast({ title: "Checkout error", description: err?.message || "Could not start checkout.", variant: "destructive" });
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background" data-testid="page-buyer-bundle">
      <Helmet>
        <title>{`Buyer Bundle — Acquisition Memo + SBA Lender Pack $${BUYER_BUNDLE_PRICE_DOLLARS} | WashBizHub`}</title>
        <meta
          name="description"
          content={`Get both the 15-section Acquisition Memo and the bank-ready SBA Lender Pack for $${BUYER_BUNDLE_PRICE_DOLLARS} — save $${SAVINGS} vs buying separately. Underwriting + lender packet for any U.S. laundromat in one purchase.`}
        />
        <meta property="og:title" content={`Buyer Bundle — Memo + SBA Lender Pack $${BUYER_BUNDLE_PRICE_DOLLARS}`} />
        <meta property="og:description" content={`Save $${SAVINGS}. Underwriting + lender packet for any U.S. laundromat.`} />
      </Helmet>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0A1628] text-white">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 30% 20%, #C8A661 0%, transparent 40%), radial-gradient(circle at 70% 80%, #2BB5B2 0%, transparent 40%)",
          }}
        />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#C8A661]/15 border border-[#C8A661]/30 text-[#C8A661] text-xs font-semibold tracking-wide mb-5">
            <Sparkles className="h-3.5 w-3.5" />
            BEST VALUE — SAVE ${SAVINGS}
          </div>
          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-5"
            style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}
          >
            The Buyer Bundle
          </h1>
          <p className="text-xl sm:text-2xl text-white/85 max-w-3xl mb-3 font-light">
            Underwrite the deal AND walk into your lender meeting fully packaged — both deliverables for one address, one checkout.
          </p>
          <p className="text-base text-white/65 max-w-3xl mb-8">
            Buying separately: ${ACQUISITION_MEMO_PRICE_DOLLARS} (Memo) + ${SBA_LENDER_PACK_PRICE_DOLLARS} (SBA) = ${SEPARATE_TOTAL}. Bundle: <strong className="text-[#C8A661]">${BUYER_BUNDLE_PRICE_DOLLARS}</strong>.
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/70 mb-8">
            <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-[#2BB5B2]" /> Memo in ~2 min, SBA pack instant</span>
            <span className="flex items-center gap-2"><Shield className="h-4 w-4 text-[#2BB5B2]" /> Same address, one checkout</span>
            <span className="flex items-center gap-2"><Lock className="h-4 w-4 text-[#2BB5B2]" /> One-time — no subscription</span>
          </div>

          {/* Inline checkout card */}
          <Card className="max-w-2xl bg-white/5 backdrop-blur border-white/15">
            <CardContent className="p-6 space-y-4">
              <div>
                <Label htmlFor="bundle-address" className="text-white text-sm">
                  Property address you're underwriting
                </Label>
                <Input
                  id="bundle-address"
                  data-testid="input-bundle-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="123 Main St, Brooklyn, NY 11221"
                  className="mt-1.5 bg-white/10 border-white/20 text-white placeholder:text-white/40"
                />
              </div>
              <div>
                <Label htmlFor="bundle-email" className="text-white text-sm">
                  Email (deliverables sent here)
                </Label>
                <Input
                  id="bundle-email"
                  data-testid="input-bundle-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 bg-white/10 border-white/20 text-white placeholder:text-white/40"
                />
              </div>
              <Button
                onClick={handleCheckout}
                disabled={submitting}
                className="w-full bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 font-bold"
                data-testid="button-bundle-checkout"
              >
                {submitting ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Starting checkout…</>
                ) : (
                  <>Buy Bundle — ${BUYER_BUNDLE_PRICE_DOLLARS} <ArrowRight className="h-4 w-4 ml-2" /></>
                )}
              </Button>
              <p className="text-xs text-white/55 text-center">
                Secure checkout via Stripe. PDF deliverables emailed immediately after payment.
              </p>
              <div className="pt-2">
                <GuaranteeBadge variant="card" productLabel="the Buyer Bundle" />
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* What's included */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center mb-10">
          <Badge variant="secondary" className="mb-3">What's in the bundle</Badge>
          <h2 className="text-3xl sm:text-4xl font-bold mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
            Two deliverables. One address. One checkout.
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          <Card className="border-border/60" data-testid="card-bundle-memo">
            <CardContent className="p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#C8A661]/15 text-[#C8A661] mb-4">
                <BookOpen className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold mb-1">Acquisition Memo</h3>
              <p className="text-sm text-muted-foreground mb-4">
                15 sections. Executive verdict, 17-factor scorecard, demographics, competition atlas, financial model, risk register, max-offer cap, negotiation playbook, 90-day plan. PDF emailed in ~2 minutes.
              </p>
              <p className="text-xs text-[#C8A661] font-semibold">Standalone price: ${ACQUISITION_MEMO_PRICE_DOLLARS}</p>
            </CardContent>
          </Card>

          <Card className="border-border/60" data-testid="card-bundle-sba">
            <CardContent className="p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#C8A661]/15 text-[#C8A661] mb-4">
                <Banknote className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold mb-1">SBA Lender Pack</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Bank-ready loan packet. 5-year proforma + DSCR, sources & uses, BLS employment + Census demographics with citations, SBA 7(a) eligibility checklist, banker cover memo. Drop straight into the lender's file.
              </p>
              <p className="text-xs text-[#C8A661] font-semibold">Standalone price: ${SBA_LENDER_PACK_PRICE_DOLLARS}</p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-10 max-w-3xl mx-auto text-center">
          <Card className="border-2 border-[#C8A661]/60 bg-[#C8A661]/5">
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground mb-1">Buy separately</p>
              <p className="text-xl font-bold mb-3 text-muted-foreground line-through">
                ${SEPARATE_TOTAL}
              </p>
              <p className="text-sm text-[#C8A661] font-semibold mb-1">Bundle price</p>
              <p className="text-4xl font-bold text-foreground mb-1">${BUYER_BUNDLE_PRICE_DOLLARS}</p>
              <p className="text-sm text-[#C8A661] font-semibold">You save ${SAVINGS}</p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Why this matters */}
      <section className="bg-muted/30 py-16 sm:py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold mb-6 text-center" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
            Why buyers grab both
          </h2>
          <div className="space-y-4 text-base leading-relaxed text-muted-foreground">
            <p className="flex items-start gap-3">
              <Check className="h-5 w-5 mt-0.5 shrink-0 text-[#2BB5B2]" />
              <span><strong className="text-foreground">The memo decides if you should buy it.</strong> The SBA pack decides if a bank will fund it. Smart buyers want both answers before they sign an LOI.</span>
            </p>
            <p className="flex items-start gap-3">
              <Check className="h-5 w-5 mt-0.5 shrink-0 text-[#2BB5B2]" />
              <span><strong className="text-foreground">Lender meetings move faster.</strong> Walking in with a pre-built proforma + DSCR analysis cuts 2-3 weeks off the underwriting cycle.</span>
            </p>
            <p className="flex items-start gap-3">
              <Check className="h-5 w-5 mt-0.5 shrink-0 text-[#2BB5B2]" />
              <span><strong className="text-foreground">$59 cheaper than buying separately.</strong> Same data engines, same delivery speed — just bundled.</span>
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12 text-center">
        <p className="text-sm text-muted-foreground mb-3">
          Need just one deliverable?
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="outline" data-testid="button-memo-only">
            <Link href="/acquisition-memo">Memo only — ${ACQUISITION_MEMO_PRICE_DOLLARS}</Link>
          </Button>
          <Button asChild variant="outline" data-testid="button-sba-only">
            <Link href="/sba-lender-pack">SBA pack only — ${SBA_LENDER_PACK_PRICE_DOLLARS}</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
