import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { readUtmAttribution } from "@/lib/utm";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { GuaranteeBadge } from "@/components/GuaranteeBadge";
import {
  SBA_LENDER_PACK_PRICE_DOLLARS,
  ACQUISITION_MEMO_PRICE_DOLLARS,
  BUYER_BUNDLE_PRICE_DOLLARS,
  BUYER_BUNDLE_SAVINGS_DOLLARS,
} from "@shared/subscription-tiers";
import {
  ShieldCheck,
  Sparkles,
  ArrowRight,
  FileCheck,
  TrendingUp,
  Users,
  Building2,
  Briefcase,
  Loader2,
  CheckCircle2,
  Clock,
  Lock,
  BarChart3,
} from "lucide-react";

const INCLUDED = [
  {
    icon: TrendingUp,
    title: "DSCR & Cash-Flow Underwriting Snapshot",
    body: "Pre-calculated debt service coverage projections at common SBA 7(a) and 504 terms (10/25 yr amortization, current prime + 2.75%) with break-even and stress-test scenarios.",
  },
  {
    icon: Users,
    title: "Verified BLS Employment Data",
    body: "Quarterly Census of Employment and Wages (QCEW) data for the property's county — laundromat sector employment counts, average wages, establishment density.",
  },
  {
    icon: Building2,
    title: "Census Demographics & Housing",
    body: "American Community Survey 5-year estimates: population, median household income, renter share, housing units within 1/3/5 mile radii — the demand fundamentals.",
  },
  {
    icon: BarChart3,
    title: "Market Saturation Index",
    body: "Competitor density mapped against population — calculates whether the market is underserved, balanced, or saturated relative to national benchmarks.",
  },
  {
    icon: FileCheck,
    title: "CLEANBI Grade Card",
    body: "The same 17-factor weighted score that 35,000+ U.S. laundromats are graded against — included as a one-page summary for the lender's file.",
  },
  {
    icon: Briefcase,
    title: "SBA-Ready PDF Format",
    body: "Cover letter, executive summary, source citations, and methodology appendix. Drop directly into the loan officer's file or borrower's package.",
  },
];

const FAQ = [
  {
    q: "Who is this for?",
    a: "Commercial lenders, SBA loan officers, business brokers, and buyers who need third-party validated underwriting data on a specific laundromat acquisition target. The data backs your credit memo with citations to federal sources.",
  },
  {
    q: "What's the data source — is this trustworthy?",
    a: "Every figure cites its source: BLS Quarterly Census of Employment and Wages, U.S. Census ACS 5-year estimates, Google Places density counts, and county property records. No proprietary 'AI estimates' — just federal data and methodology disclosed in the appendix.",
  },
  {
    q: "How fast is delivery?",
    a: "The report is generated in under 60 seconds after purchase. You'll get a PDF download link on the success page and via email.",
  },
  {
    q: "Can I get multiple reports for portfolio review?",
    a: `Yes — for high-volume lenders or brokers underwriting 5+ laundromats per month, see WashBizHub Broker / Elite at $399/mo for unlimited reports plus the full platform. This $${SBA_LENDER_PACK_PRICE_DOLLARS} pack is for one-off underwriting needs.`,
  },
];

export default function SbaLenderPackPage() {
  const { toast } = useToast();
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Prefill address from query string for cross-sell email links
  // (e.g. memo-receipt → /sba-lender-pack?address=...). Mirrors the
  // pattern in /buyer-bundle so cross-sell traffic lands ready-to-checkout.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const a = params.get("address");
    if (a && a.trim().length >= 5) setAddress(a.trim());
  }, []);

  const handleCheckout = async () => {
    if (!address.trim() || address.trim().length < 5) {
      toast({
        title: "Address required",
        description: "Enter the property address you're underwriting.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiRequest("POST", "/api/sba-lender-pack/checkout", {
        address: address.trim(),
        email: email.trim() || undefined,
        ...readUtmAttribution(),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error(data.error || "Checkout failed");
      }
    } catch (err: any) {
      toast({
        title: "Checkout error",
        description: err?.message || "Could not start checkout. Please try again.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background" data-testid="page-sba-lender-pack">
      <Helmet>
        <title>SBA Lender Pack — Verified Laundromat Underwriting Report | WashBizHub</title>
        <meta
          name="description"
          content={`$${SBA_LENDER_PACK_PRICE_DOLLARS} lender-ready underwriting report for any U.S. laundromat. Federal BLS employment data, Census demographics, DSCR analysis, and CLEANBI grade in one SBA-formatted PDF.`}
        />
        <meta property="og:title" content="SBA Lender Pack — Verified Laundromat Underwriting Report" />
        <meta property="og:description" content={`$${SBA_LENDER_PACK_PRICE_DOLLARS} federally-sourced underwriting report for SBA laundromat loans. Delivered in 60 seconds.`} />
      </Helmet>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0A1628] text-white">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: "radial-gradient(circle at 30% 20%, #C8A661 0%, transparent 40%), radial-gradient(circle at 70% 80%, #2BB5B2 0%, transparent 40%)"
        }} />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#C8A661]/15 border border-[#C8A661]/30 text-[#C8A661] text-xs font-semibold tracking-wide mb-5">
              <ShieldCheck className="h-3.5 w-3.5" />
              FOR LENDERS, BROKERS & SBA LOAN OFFICERS
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-5" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              SBA Lender Pack
            </h1>
            <p className="text-xl sm:text-2xl text-white/85 max-w-3xl mb-3 font-light">
              Approve laundromat loans faster with one report that already has the federal data your file needs.
            </p>
            <p className="text-base text-white/65 max-w-3xl mb-8">
              BLS employment, Census demographics, DSCR projections, market saturation, and a CLEANBI grade — citations included, formatted for SBA submission. Delivered in 60 seconds.
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/70 mb-8">
              <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-[#2BB5B2]" /> 60-second delivery</span>
              <span className="flex items-center gap-2"><FileCheck className="h-4 w-4 text-[#2BB5B2]" /> Cite-able federal sources</span>
              <span className="flex items-center gap-2"><Lock className="h-4 w-4 text-[#2BB5B2]" /> One-time ${SBA_LENDER_PACK_PRICE_DOLLARS} — no subscription</span>
            </div>

            {/* Inline checkout card */}
            <Card className="max-w-2xl bg-white/5 backdrop-blur border-white/15">
              <CardContent className="p-5 sm:p-6 space-y-4">
                <div>
                  <Label htmlFor="sba-address" className="text-white text-sm font-semibold mb-1.5 block">
                    Property address you're underwriting
                  </Label>
                  <Input
                    id="sba-address"
                    type="text"
                    placeholder="123 Main St, Springfield, IL 62701"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
                    data-testid="input-sba-address"
                  />
                </div>
                <div>
                  <Label htmlFor="sba-email" className="text-white text-sm font-semibold mb-1.5 block">
                    Email for report delivery <span className="text-white/50 font-normal">(optional)</span>
                  </Label>
                  <Input
                    id="sba-email"
                    type="email"
                    placeholder="loan.officer@yourbank.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
                    data-testid="input-sba-email"
                  />
                </div>
                <Button
                  onClick={handleCheckout}
                  disabled={isSubmitting}
                  size="lg"
                  className="w-full font-semibold text-base"
                  style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                  data-testid="button-sba-checkout"
                >
                  {isSubmitting ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Loading checkout…</>
                  ) : (
                    <>Get the Lender Pack — ${SBA_LENDER_PACK_PRICE_DOLLARS}</>
                  )}
                </Button>
                <p className="text-xs text-white/50 text-center">
                  Secure checkout via Stripe. PDF report delivered immediately after payment.
                </p>
                <div className="pt-2">
                  <GuaranteeBadge variant="card" productLabel="the SBA Lender Pack" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Buyer Bundle — DEFAULT recommended option. Shown immediately under the hero so it's the
          first thing a buyer sees: bigger, "MOST POPULAR" badge, address pass-through, primary CTA.
          The standalone $179 SBA-only checkout is still available in the hero form above. */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 -mt-2">
        <Card className="border-2 border-[#C8A661] bg-gradient-to-br from-[#C8A661]/15 via-[#C8A661]/8 to-transparent relative overflow-visible" data-testid="card-bundle-promo">
          <div className="absolute -top-3 left-6 bg-[#C8A661] text-[#0A1628] text-xs font-bold tracking-widest px-3 py-1 rounded-md shadow-md">
            MOST POPULAR · SAVE ${BUYER_BUNDLE_SAVINGS_DOLLARS}
          </div>
          <CardContent className="p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-7">
            <div className="flex h-14 w-14 items-center justify-center rounded-md bg-[#C8A661] text-[#0A1628] shrink-0">
              <Sparkles className="h-7 w-7" />
            </div>
            <div className="flex-1">
              <h3 className="text-xl sm:text-2xl font-bold mb-1.5">
                Buyer Bundle — Memo + SBA Pack for <span className="text-[#C8A661]">${BUYER_BUNDLE_PRICE_DOLLARS}</span>
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Most buyers grab both. The 15-section Acquisition Memo (${ACQUISITION_MEMO_PRICE_DOLLARS}) tells you
                whether the deal works; the SBA Lender Pack (${SBA_LENDER_PACK_PRICE_DOLLARS}) gets it funded.
                Together: <strong className="text-foreground">${BUYER_BUNDLE_PRICE_DOLLARS}</strong> instead of
                ${ACQUISITION_MEMO_PRICE_DOLLARS + SBA_LENDER_PACK_PRICE_DOLLARS} — save ${BUYER_BUNDLE_SAVINGS_DOLLARS},
                one checkout, one address.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 shrink-0 font-bold"
              data-testid="button-bundle-cta"
            >
              <Link href={address ? `/buyer-bundle?address=${encodeURIComponent(address)}` : "/buyer-bundle"}>
                Get the Bundle — ${BUYER_BUNDLE_PRICE_DOLLARS} <ArrowRight className="h-4 w-4 ml-1.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* What's included */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
            What's in the Pack
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Six sections, every figure cited to a federal data source. Built to slot into your SBA file or credit memo.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {INCLUDED.map((item, i) => (
            <Card key={i} className="border-border/60" data-testid={`card-included-${i}`}>
              <CardContent className="p-5">
                <div className="w-10 h-10 rounded-md bg-[#C8A661]/15 flex items-center justify-center mb-3">
                  <item.icon className="h-5 w-5" style={{ color: "#C8A661" }} />
                </div>
                <h3 className="font-semibold text-base mb-1.5">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Why this matters */}
      <section className="bg-muted/30 py-16 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl font-bold mb-6 text-center" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
            Why Lenders Use This
          </h2>
          <div className="space-y-5 text-base leading-relaxed text-muted-foreground">
            <p>
              <strong className="text-foreground">Laundromats look like cash businesses but live or die on demographics.</strong> Two locations a mile apart can have wildly different population density, renter share, and median income — the three variables that decide whether the rent is sustainable.
            </p>
            <p>
              <strong className="text-foreground">Most loan packages don't show this data.</strong> Brokers send P&Ls and a story. SBA underwriters want third-party verification of the area fundamentals. The Lender Pack gives you BLS quarterly employment data and Census ACS demographics with citations — the same sources federal underwriters trust.
            </p>
            <p>
              <strong className="text-foreground">Faster decisions, fewer back-and-forths.</strong> The DSCR snapshot pre-runs the deal at standard SBA terms so you can decline obvious losers in 5 minutes and dig deeper on the ones worth your time.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <h2 className="text-3xl font-bold mb-8 text-center" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
          Common Questions
        </h2>
        <div className="space-y-5">
          {FAQ.map((item, i) => (
            <Card key={i} className="border-border/60" data-testid={`card-faq-${i}`}>
              <CardContent className="p-5">
                <h3 className="font-semibold text-base mb-2 flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0" style={{ color: "#2BB5B2" }} />
                  {item.q}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed pl-6">{item.a}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-[#0A1628] text-white py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
            Ready to underwrite faster?
          </h2>
          <p className="text-white/70 mb-6">Scroll up to enter the property address and get your Lender Pack in under a minute.</p>
          <Button
            size="lg"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-semibold"
            style={{ backgroundColor: "#C8A661", color: "#09152B" }}
            data-testid="button-scroll-to-checkout"
          >
            Get Started — ${SBA_LENDER_PACK_PRICE_DOLLARS}
          </Button>
        </div>
      </section>
    </div>
  );
}
