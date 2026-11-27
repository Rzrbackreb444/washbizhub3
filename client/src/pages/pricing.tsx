import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePricingExperiment } from "@/hooks/use-pricing-experiment";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { readUtmAttribution } from "@/lib/utm";
import heroBg from "@assets/AdobeStock_799929779_1765740738395.webp";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { CleanbiTrustStrip } from "@/components/CleanbiTrustStrip";
import { GuaranteeBadge } from "@/components/GuaranteeBadge";
import ConsultantComparison from "@/components/ConsultantComparison";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  TIERS,
  ACQUISITION_MEMO_PRICE_DOLLARS,
  ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH,
  SBA_LENDER_PACK_PRICE_DOLLARS,
  DOCTRINE_ACADEMY_PRICE_DOLLARS,
  BUYER_BUNDLE_PRICE_DOLLARS,
  MONEY_BACK_GUARANTEE_DAYS,
} from "@shared/subscription-tiers";
import { CLEANBI_OFFERS } from "@shared/cleanbi-offers";
import {
  Check, ChevronDown, Loader2, Sparkles, Shield, Clock, ArrowRight, Crown,
  X, BookOpen, Banknote, GraduationCap, Package, Building2,
} from "lucide-react";

const BUYER_BUNDLE_SAVINGS =
  ACQUISITION_MEMO_PRICE_DOLLARS + SBA_LENDER_PACK_PRICE_DOLLARS - BUYER_BUNDLE_PRICE_DOLLARS;

// Anonymized Pro retention stat — fetched from /api/_public/pro-stats.
function ProRetentionMetric() {
  const { data } = useQuery<{ avgAnalysesPerProPerMonth: number | null; showAvg: boolean; totalMemosGenerated: number }>({
    queryKey: ["/api/_public/pro-stats"],
    staleTime: 5 * 60_000,
    retry: false,
  });
  if (!data?.showAvg || !data.avgAnalysesPerProPerMonth || data.avgAnalysesPerProPerMonth < 1) return null;
  return (
    <p className="text-xs text-[#C8A661] mt-2 flex items-center gap-1.5" data-testid="text-pro-retention-metric">
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C8A661]" />
      Pro members run an average of {data.avgAnalysesPerProPerMonth} analyses/month.
    </p>
  );
}

// Address validation is free; custom buyer analysis is paid. Numbers match
// the server-authoritative CLEANBI offer catalog.
const ALWAYS_FREE = [
  "Validate any U.S. address and see whether CLEANBI can analyze it",
  "Fixed showcase report and methodology — see exactly what paid buyers get",
  "CLEANBI score-letter previews on eligible preview addresses",
  "Hood Report ZIP-level market intel — anonymous: 1 ZIP/week, signed-in free: 3 ZIPs/week",
  "Service Guy AI — 2 free error-code fixes / month per device",
  "Community Jobs Board — unlimited posts & browsing",
  "All blog posts, basic ROI / valuation / cap-rate / payback / loan / CAC / LTV / break-even calculators",
];

// Buyer deliverables — the only paid one-time products surfaced here.
// Physical merch, ad placements, and event tickets live on /shop, not /pricing.
const ADDONS = [
  {
    id: "cleanbi-quick-look",
    icon: ArrowRight,
    name: CLEANBI_OFFERS.cleanbi_quick_look.name,
    price: CLEANBI_OFFERS.cleanbi_quick_look.priceInCents / 100,
    suffix: "one-time",
    tagline: "Shortlist screening for one address",
    desc: "A focused buyer signal for deciding whether a location deserves more time. No PDF, no subscription, and no cross-sell maze.",
    bullets: [
      "Evidence-backed location signals",
      "17-factor score and key cautions",
      "Automatic refund if the location cannot be analyzed",
    ],
    cta: "Screen a location",
    href: "/cleanbi-explorer",
    testId: "cleanbi-quick-look",
  },
  {
    id: "cleanbi-full-report",
    icon: BookOpen,
    name: CLEANBI_OFFERS.cleanbi_full_report.name,
    price: CLEANBI_OFFERS.cleanbi_full_report.priceInCents / 100,
    suffix: "one-time",
    tagline: "Primary offer · web + downloadable PDF",
    desc: "The complete custom buyer report for one laundromat address — built to help you decide whether to pursue the deal before you sign an LOI.",
    bullets: [
      "Full 17-factor buyer analysis",
      "Demographics, competition, risks, and opportunities",
      "Automatic refund if the location cannot be analyzed",
    ],
    cta: "Get the buyer report",
    href: "/cleanbi-explorer",
    testId: "cleanbi-full-report",
    featured: true,
  },
  {
    id: "memo",
    icon: BookOpen,
    name: "Acquisition Memo",
    price: ACQUISITION_MEMO_PRICE_DOLLARS,
    suffix: "one-time",
    tagline: `Or 5/mo included with Pro`,
    desc: "15-section investment-grade deal memo — executive verdict, 17-factor scorecard, demographics, competition atlas, financial model, risk register, max-offer cap, negotiation playbook, 90-day plan. Brokers charge $1,500+ for this.",
    bullets: [
      "PDF emailed in 60–90 sec",
      "Shareable link to lender / partners",
      "Generated for any US address",
    ],
    cta: "Underwrite this deal",
    href: "/acquisition-memo",
    testId: "addon-acquisition-memo",
  },
  {
    id: "bundle",
    icon: Package,
    name: "Buyer Bundle",
    price: BUYER_BUNDLE_PRICE_DOLLARS,
    suffix: "one-time",
    tagline: `Memo + SBA pack — save $${BUYER_BUNDLE_SAVINGS}`,
    desc: `The full buyer toolkit for one address: the 15-section Acquisition Memo AND the bank-ready SBA Lender Pack. Buy separately and you'd pay $${ACQUISITION_MEMO_PRICE_DOLLARS + SBA_LENDER_PACK_PRICE_DOLLARS}. Bundle is $${BUYER_BUNDLE_PRICE_DOLLARS}.`,
    bullets: [
      "Acquisition Memo (15 sections, ~2 min)",
      "SBA Lender Pack (proforma + DSCR + cover memo)",
      `One checkout, one address, save $${BUYER_BUNDLE_SAVINGS}`,
    ],
    cta: "Get the full toolkit",
    href: "/buyer-bundle",
    testId: "addon-buyer-bundle",
    featured: true,
  },
  {
    id: "sba",
    icon: Banknote,
    name: "SBA Lender Pack",
    price: SBA_LENDER_PACK_PRICE_DOLLARS,
    suffix: "one-time",
    tagline: `Bank-ready loan packet`,
    desc: "Everything a lender needs to underwrite your laundromat acquisition: 5-year proforma, debt-service coverage ratio, sources & uses, sponsor bio template, SBA 7(a) eligibility checklist, and a banker cover memo.",
    bullets: [
      "5-year proforma + DSCR model",
      "SBA 7(a) eligibility checklist",
      "Cover memo + sponsor bio template",
    ],
    cta: "Get lender-ready",
    href: "/sba-lender-pack",
    testId: "addon-sba-lender-pack",
  },
  {
    id: "academy",
    icon: GraduationCap,
    name: "Doctrine Academy",
    price: DOCTRINE_ACADEMY_PRICE_DOLLARS,
    suffix: "one-time",
    tagline: `Includes 1 year of Pro ($1,490 value)`,
    desc: "The full operator playbook: 12-chapter doctrine, acquisition workshop, underwriting templates, and a year of WashBizHub Pro bundled in. Built for buyers and operators who want the entire system, not just the tools.",
    bullets: [
      "12-chapter doctrine (video + PDF)",
      "Underwriting templates + workshop",
      "1 year of Pro ($1,490) included",
    ],
    cta: "Enroll",
    href: "/academy",
    testId: "addon-doctrine-academy",
  },
] as const;

const FAQ = [
  { q: "What's the difference between the CLEANBI Score tiers?", a: "Free Score lets you preview the grade for any U.S. address at no cost. A $39 Quick Look adds the full 17-factor score and named competitors for shortlist decisions. A $79 Full Buyer Report adds demographics, risk analysis, and a downloadable PDF — everything you need before pursuing a deal. Pro ($149/mo) gives you unlimited reports, deal tracking, dashboards, and 5 Acquisition Memos/month." },
  { q: "How does the Acquisition Memo bundle with Pro?", a: `Pro includes ${ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH} Acquisition Memos every month at no extra cost ($645 value). Beyond ${ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH}/month, additional memos are $${ACQUISITION_MEMO_PRICE_DOLLARS} each. Need higher volume? Contact us for Enterprise.` },
  { q: "Do the underwriting add-ons require a subscription?", a: "No. Acquisition Memo, SBA Lender Pack, and Buyer Bundle are all one-time purchases. You only need Pro if you want unlimited CLEANBI reports, dashboards, Deal Alerts, or included memos every month." },
  { q: "Is there a free trial?", a: `No free trial — but you can start completely free with a score preview and only pay when a deal earns it. Every paid plan is backed by a ${MONEY_BACK_GUARANTEE_DAYS}-day no-questions-asked money-back guarantee. If it doesn't earn its keep, email support@washbizhub.com within ${MONEY_BACK_GUARANTEE_DAYS} days for a full refund. Cancel Pro anytime in one click — no email, no chat queue.` },
  { q: "Can I get a refund?", a: `Yes. ${MONEY_BACK_GUARANTEE_DAYS}-day no-questions-asked guarantee on every report and pack — if it doesn't help you make a smarter decision, we refund it. Email support@washbizhub.com, we refund same hour. Pro: cancel anytime in account, prorated refund on unused time within first 30 days. Full policy at /refund-policy.` },
  { q: "Do you have higher-volume options for brokers or chains?", a: "Yes — for franchise networks, lenders, and 50+ seat teams, contact us for Enterprise. We also offer a standalone REST API at /developer-portal with three monthly tiers ($99 / $299 / $499) and one-time credit packs that never expire." },
  { q: "Is there a CLEANBI API for developers?", a: "Yes. Standalone REST API at /developer-portal — separate from the Pro subscription. Three monthly tiers ($99 Basic / $299 Pro / $499 Enterprise) for 1K / 5K / 25K calls per month, or one-time credit packs ($49 / $199 / $799) that never expire. Built for lenders, brokers, multi-unit operators, and any tool that needs programmatic location intelligence." },
];

export default function Pricing() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [trialLoading, setTrialLoading] = useState<{ tier: "pro" | "business"; interval: "month" | "year" } | null>(null);

  const startTrial = async (tierId: "pro" | "business", interval: "month" | "year") => {
    setTrialLoading({ tier: tierId, interval });
    try {
      const { trackEvent } = await import("@/hooks/useTrackEvent");
      trackEvent("checkout_clicked", { product: `subscription_${tierId}_${interval}`, tier: tierId, interval });
      const res = await apiRequest("POST", "/api/create-subscription", {
        tierId,
        interval,
        userId: (user as any)?.id,
        skipTrial: false,
        ...readUtmAttribution(),
      });
      const data = await res.json();
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        throw new Error(data.error || "Could not start checkout");
      }
    } catch (err: any) {
      toast({ title: "Couldn't start checkout", description: err.message || "Please try again.", variant: "destructive" });
    } finally {
      setTrialLoading(null);
    }
  };

  // Pricing experiment hook — returns base TIERS prices when no active
  // experiment / no override exists, so this is a pure display swap.
  // SEO/hero copy below intentionally uses the canonical TIERS prices: SSR
  // has no cookie context, and we don't want indexed pages to flicker
  // between cohorts.
  const pricingExp = usePricingExperiment();
  useEffect(() => {
    if (pricingExp.experimentId) pricingExp.recordExposure("pricing_page");
  }, [pricingExp.experimentId, pricingExp.recordExposure]);

  const proPrice = TIERS.pro.monthlyPrice;
  const proYearlyEquiv = TIERS.pro.yearlyMonthlyEquiv;
  const proYearlySavings = TIERS.pro.monthlyPrice * 12 - TIERS.pro.yearlyPrice;

  return (
    <>
      <SEO
        title={`CLEANBI Score Pricing — Free, $39, $79, or Pro $${proPrice}/mo | WashBizHub`}
        description={`Score any U.S. laundromat with CLEANBI. Free score preview, $39 Quick Look, $79 full buyer report, or unlimited with Pro at $${proPrice}/mo. Add Acquisition Memos and SBA packs when the deal earns it.`}
        canonicalUrl="/pricing"
        structuredData={{
          "@context": "https://schema.org",
          "@type": "Product",
          "name": "CLEANBI Location Score",
          "description": "17-factor laundromat location intelligence tool for buyers, operators, and investors. Instantly grades any U.S. address for laundromat investment potential.",
          "brand": { "@type": "Brand", "name": "WashBizHub" },
          "url": "https://washbizhub.com/cleanbi-explorer",
          "aggregateRating": {
            "@type": "AggregateRating",
            "ratingValue": "4.9",
            "reviewCount": "127",
            "bestRating": "5",
            "worstRating": "1"
          },
          "offers": [
            {
              "@type": "Offer",
              "name": "Free Score Preview",
              "price": "0",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
              "description": "Free letter grade + top 3 factors for any U.S. address"
            },
            {
              "@type": "Offer",
              "name": "CLEANBI Quick Look",
              "price": "39",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
              "description": "Full 17-factor breakdown for a shortlist decision"
            },
            {
              "@type": "Offer",
              "name": "CLEANBI Full Buyer Report",
              "price": "79",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
              "description": "Complete buyer-focused analysis with PDF report for deal decisions"
            },
            {
              "@type": "Offer",
              "name": "WashBizHub Pro",
              "price": String(proPrice),
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
              "description": "Unlimited CLEANBI analyses plus all Pro tools — monthly subscription"
            }
          ]
        }}
        faqs={[
          { question: "Is the CLEANBI score really free?", answer: "Yes. The letter grade (A, B, or C) and top 3 factors are always free for any U.S. address — no signup or credit card required. The $39 Quick Look unlocks the full 17-factor breakdown, and the $79 Full Buyer Report adds a PDF, competitor map, and deal-decision write-up." },
          { question: "What is the difference between the Quick Look and the Full Buyer Report?", answer: "The $39 Quick Look gives you the complete 17-factor CLEANBI breakdown to decide whether to pursue a location. The $79 Full Buyer Report adds a PDF report, interactive competitor map, revenue projections, and a buyer-focused narrative suitable for sharing with lenders and partners." },
          { question: "Can I cancel WashBizHub Pro anytime?", answer: "Yes. WashBizHub Pro is a month-to-month membership with no contracts. Cancel anytime from your account settings and you will not be charged again." },
          { question: "Is there a money-back guarantee?", answer: `Yes. Every paid CLEANBI report and Pro membership comes with a ${MONEY_BACK_GUARANTEE_DAYS}-day money-back guarantee. If you're not satisfied, contact support for a full refund — no questions asked.` },
          { question: "What does CLEANBI analyze?", answer: "CLEANBI evaluates 17 factors across 6 categories: Demographics (population density, median income, renter percentage), Competition (nearby laundromats, market saturation), Traffic patterns, Accessibility (parking, transit), Economic indicators, and Location quality. Each factor is weighted based on its historical correlation with laundromat success." }
        ]}
      />

      <main className="min-h-screen bg-background">
        {/* Hero */}
        <section className="relative overflow-hidden" style={{ background: "linear-gradient(135deg, #EFF5FA 0%, #FAFCFE 50%, #F0F7FF 100%)" }}>
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
            <Badge className="bg-[#2BB5B2]/10 text-[#2BB5B2] border border-[#2BB5B2]/25 mb-4">
              <Crown className="h-3.5 w-3.5 mr-1.5" /> Start free — score any U.S. laundromat
            </Badge>
            <h1 className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl font-bold text-[#1D3461] mb-4 leading-tight">
              CLEANBI Score
              <span className="block text-[#2BB5B2] mt-1">Know before you offer.</span>
            </h1>
            <p className="text-base sm:text-lg text-[#1D3461]/75 max-w-2xl mx-auto mb-3">
              The 17-factor buyer score consultants charge $2,500 to produce. Start free, go deep when the deal earns it.
            </p>
            <p className="text-sm sm:text-base text-[#1D3461]/55 max-w-2xl mx-auto mb-6">
              Free score preview → <span className="text-[#C8A661] font-semibold">$39 Quick Look</span> → <span className="text-[#C8A661] font-semibold">$79 full buyer report</span> — or unlock unlimited analysis at <span className="text-[#1D3461] font-semibold">$149/mo with Pro</span>.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm text-[#1D3461]/60">
              <span className="inline-flex items-center gap-1.5"><Shield className="h-3.5 w-3.5 text-[#2BB5B2]" /> {MONEY_BACK_GUARANTEE_DAYS}-day money-back guarantee</span>
              <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-[#2BB5B2]" /> Cancel anytime</span>
              <span className="inline-flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-[#2BB5B2]" /> Reports in 60–90 sec</span>
            </div>
          </div>
        </section>

        {/* Trust strip */}
        <section className="py-10 sm:py-12 px-4 sm:px-6 border-y border-[#E2E8F0]" style={{ background: "#F1F5F9" }} data-testid="section-pricing-trust">
          <div className="max-w-5xl mx-auto">
            <p className="text-center text-sm text-[#1D3461]/55 uppercase tracking-wider mb-6 font-semibold">
              Built on the largest open laundromat dataset in the industry
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-4">
              <div className="text-center" data-testid="stat-locations">
                <div className="text-3xl sm:text-4xl font-bold text-[#C8A661] font-bebas tracking-wider">35,000+</div>
                <div className="text-xs sm:text-sm text-[#1D3461]/55 mt-1">Laundromats indexed</div>
              </div>
              <div className="text-center" data-testid="stat-zips">
                <div className="text-3xl sm:text-4xl font-bold text-[#C8A661] font-bebas tracking-wider">28,000+</div>
                <div className="text-xs sm:text-sm text-[#1D3461]/55 mt-1">ZIP-level market reports</div>
              </div>
              <div className="text-center" data-testid="stat-factors">
                <div className="text-3xl sm:text-4xl font-bold text-[#C8A661] font-bebas tracking-wider">17</div>
                <div className="text-xs sm:text-sm text-[#1D3461]/55 mt-1">CLEANBI grading factors</div>
              </div>
              <div className="text-center" data-testid="stat-trial">
                <div className="text-3xl sm:text-4xl font-bold text-[#C8A661] font-bebas tracking-wider">{MONEY_BACK_GUARANTEE_DAYS}-day</div>
                <div className="text-xs sm:text-sm text-[#1D3461]/55 mt-1">Money-back guarantee — refund any time, no questions</div>
              </div>
            </div>
          </div>
        </section>

        {/* THREE-TIER MATRIX — Free Score / CLEANBI Score ($39/$79) / Pro $149/mo.
            CLEANBI Score is the entry product; Pro is the unlimited subscription. */}
        <section className="py-12 sm:py-16 px-4 sm:px-6" style={{ background: "white" }} data-testid="section-tier-matrix">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-10">
              <Badge className="bg-[#2BB5B2]/10 text-[#2BB5B2] border border-[#2BB5B2]/25 mb-3">
                Simple pricing
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1D3461] mb-2">
                Start free. Go deep when the deal earns it.
              </h2>
              <p className="text-sm text-[#1D3461]/55 max-w-2xl mx-auto">
                Free score preview for any U.S. address. Pay per report when you're serious. Go unlimited with Pro.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4 sm:gap-5 items-stretch">

              {/* Tier 1 — Free Score */}
              <Card
                className="relative overflow-visible flex flex-col border border-[#E2E8F0] bg-white"
                data-testid="card-tier-free"
              >
                <CardContent className="pt-7 pb-6 px-5 sm:px-6 flex flex-col h-full">
                  <div className="mb-4">
                    <p className="text-xs font-bold uppercase tracking-wider mb-1 text-[#1D3461]/50">Free Score</p>
                    <p className="text-3xl sm:text-4xl font-bold text-[#1D3461]" data-testid="text-price-free">Free forever</p>
                    <p className="text-sm text-[#1D3461]/60 mt-3 leading-relaxed">
                      Validate any U.S. address, preview the CLEANBI score-letter, and browse ZIP-level market data — no card required.
                    </p>
                  </div>
                  <ul className="space-y-2 mb-5 flex-1">
                    {[
                      "CLEANBI score-letter preview on eligible addresses",
                      "Address validation for any U.S. laundromat",
                      "Hood Report — ZIP-level market intel (3 ZIPs/week signed in)",
                      "All calculators: ROI, cap-rate, loan, LTV, break-even",
                      "Service Guy AI — 2 free error-code fixes/month",
                      "Community Jobs Board — unlimited posts & browsing",
                    ].map((h) => (
                      <li key={h} className="flex items-start gap-2 text-sm text-[#1D3461]/80">
                        <Check className="h-4 w-4 mt-0.5 shrink-0 text-[#2BB5B2]" />
                        <span>{h}</span>
                      </li>
                    ))}
                    <li className="flex items-start gap-2 text-sm text-[#1D3461]/35">
                      <X className="h-4 w-4 mt-0.5 shrink-0 text-[#1D3461]/25" />
                      <span>Full buyer analysis or PDF</span>
                    </li>
                  </ul>
                  <Button asChild variant="outline" className="w-full border-[#1D3461]/25 text-[#1D3461] hover:bg-[#1D3461]/5">
                    <Link href="/cleanbi-explorer" data-testid="button-tier-free-cta">
                      Score a location free
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Tier 2 — CLEANBI Score (most popular, gold-anchored) */}
              <Card
                className="relative overflow-visible flex flex-col border-2 border-[#C8A661]/70 bg-white md:scale-[1.04] shadow-2xl shadow-[#C8A661]/10"
                data-testid="card-tier-score"
              >
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-[#C8A661] text-[#1D3461] border-0 px-3 shadow-md font-bold">
                    <Sparkles className="h-3 w-3 mr-1" /> Most Popular
                  </Badge>
                </div>
                <CardContent className="pt-7 pb-6 px-5 sm:px-6 flex flex-col h-full">
                  <div className="mb-4">
                    <p className="text-xs font-bold uppercase tracking-wider mb-1 text-[#C8A661]">CLEANBI Score</p>
                    <p className="text-3xl sm:text-4xl font-bold text-[#1D3461]" data-testid="text-price-score">
                      $39 <span className="text-lg font-normal text-[#1D3461]/40">or</span> $79
                    </p>
                    <p className="text-xs text-[#1D3461]/40 mt-0.5">one-time per address</p>
                    <p className="text-sm text-[#1D3461]/60 mt-3 leading-relaxed">
                      The full 17-factor CLEANBI analysis for one address — buy as you need it, no subscription required.
                    </p>
                  </div>
                  <div className="rounded-md p-3 mb-4 border bg-[#C8A661]/8 border-[#C8A661]/25">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-[#1D3461]/55 font-semibold">Quick Look</span>
                      <span className="text-base font-bold text-[#C8A661]" data-testid="text-price-quick-look">$39</span>
                    </div>
                    <p className="text-xs text-[#1D3461]/40 mt-0.5">17-factor score + key cautions, no PDF</p>
                    <div className="flex items-center justify-between mt-2.5">
                      <span className="text-xs uppercase tracking-wide text-[#1D3461]/55 font-semibold">Full Buyer Report</span>
                      <span className="text-base font-bold text-[#C8A661]" data-testid="text-price-full-report">$79</span>
                    </div>
                    <p className="text-xs text-[#1D3461]/40 mt-0.5">Complete analysis + downloadable PDF</p>
                  </div>
                  <ul className="space-y-2 mb-5 flex-1">
                    {[
                      "17-factor CLEANBI score with evidence",
                      "Demographics, competition, risks & opportunities",
                      "Full Buyer Report: web + downloadable PDF",
                      "Automatic refund if location can't be analyzed",
                    ].map((h) => (
                      <li key={h} className="flex items-start gap-2 text-sm text-[#1D3461]/80">
                        <Check className="h-4 w-4 mt-0.5 shrink-0 text-[#C8A661]" />
                        <span>{h}</span>
                      </li>
                    ))}
                    <li className="flex items-start gap-2 text-sm text-[#1D3461]/35">
                      <X className="h-4 w-4 mt-0.5 shrink-0 text-[#1D3461]/25" />
                      <span>Unlimited reports or deal tracking</span>
                    </li>
                  </ul>
                  <Button asChild className="w-full font-bold" style={{ background: "#C8A661", color: "#1D3461" }}>
                    <Link href="/cleanbi-explorer" data-testid="button-tier-score-cta">
                      Score your first deal
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Tier 3 — Pro $149/mo */}
              <Card
                className="relative overflow-visible flex flex-col border border-[#E2E8F0] bg-white"
                data-testid="card-tier-pro"
              >
                <CardContent className="pt-7 pb-6 px-5 sm:px-6 flex flex-col h-full">
                  <div className="mb-4">
                    <p className="text-xs font-bold uppercase tracking-wider mb-1 text-[#1D3461]/50">Pro</p>
                    <p className="text-3xl sm:text-4xl font-bold text-[#1D3461]" data-testid="text-price-pro">
                      ${proPrice}<span className="text-lg font-normal text-[#1D3461]/40">/mo</span>
                    </p>
                    <p className="text-xs text-[#1D3461]/40 mt-0.5">or ${proYearlyEquiv}/mo billed annually — save ${proYearlySavings}/yr</p>
                    <p className="text-sm text-[#1D3461]/60 mt-3 leading-relaxed">
                      Unlimited CLEANBI reports, deal tracking, dashboards, and {ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH} Acquisition Memos/month — for serious buyers and operators.
                    </p>
                  </div>
                  <div className="rounded-md p-3 mb-4 border bg-[#F8FAFC] border-[#E2E8F0]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-[#1D3461]/50 font-semibold">CLEANBI Reports</span>
                      <span className="text-base font-bold text-[#1D3461]" data-testid="text-cleanbi-quota-pro">Unlimited</span>
                    </div>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs uppercase tracking-wide text-[#1D3461]/50 font-semibold">Acquisition Memos</span>
                      <span className="text-sm font-semibold text-[#2BB5B2]">{ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH}/mo included</span>
                    </div>
                  </div>
                  <ul className="space-y-2 mb-5 flex-1">
                    {TIERS.pro.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2 text-sm text-[#1D3461]/80">
                        <Check className="h-4 w-4 mt-0.5 shrink-0 text-[#2BB5B2]" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                  {/* ANNUAL-FIRST DEFAULT — primary CTA is annual because it raises
                      annual mix and adds ~$300 LTV per converted sub. */}
                  <div className="space-y-2">
                    <Button
                      className="w-full font-bold min-h-11 h-auto py-2 px-3 whitespace-normal text-center leading-tight"
                      style={{ background: "#C8A661", color: "#1D3461" }}
                      onClick={() => startTrial("pro", "year")}
                      disabled={trialLoading !== null}
                      data-testid="button-tier-pro-annual"
                    >
                      {trialLoading?.tier === "pro" && trialLoading.interval === "year"
                        ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Starting…</>
                        : <span>Annual — ${proYearlyEquiv}/mo<span className="block text-xs font-medium opacity-80">save ${proYearlySavings}/yr</span></span>
                      }
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full border-[#C8A661]/40 text-[#C8A661] hover:bg-[#C8A661]/10 text-xs min-h-9 h-auto py-1.5 px-3 whitespace-normal text-center leading-tight"
                      onClick={() => startTrial("pro", "month")}
                      disabled={trialLoading !== null}
                      data-testid="button-tier-pro-cta"
                    >
                      {trialLoading?.tier === "pro" && trialLoading.interval === "month"
                        ? <><Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" /> Starting…</>
                        : <>Monthly — ${proPrice}/mo</>
                      }
                    </Button>
                  </div>
                  <ProRetentionMetric />
                </CardContent>
              </Card>

            </div>

            <p className="text-center text-xs text-[#1D3461]/40 mt-6">
              All paid plans are backed by a {MONEY_BACK_GUARANTEE_DAYS}-day money-back guarantee. Cancel anytime in one click.
            </p>

            <div className="max-w-2xl mx-auto mt-8">
              <GuaranteeBadge variant="promise" />
            </div>
            <div className="text-center mt-8">
              <p className="text-sm text-[#1D3461]/55 mb-2">Need a custom plan for a chain, lender, or franchise network?</p>
              <Link href="/contact?subject=enterprise" className="text-[#2BB5B2] text-sm font-semibold hover:underline" data-testid="link-enterprise-contact">
                Talk to Enterprise →
              </Link>
            </div>
          </div>
        </section>

        {/* ── FEATURE COMPARISON TABLE ─────────────────────────────────── */}
        <section className="py-10 sm:py-14 px-4 sm:px-6 border-t border-[#E2E8F0]" style={{ background: "#F8FAFC" }} data-testid="section-feature-comparison">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-xl sm:text-2xl font-bold text-[#1D3461] mb-1">What you get at each level</h2>
              <p className="text-sm text-[#1D3461]/50">All paid plans include a {MONEY_BACK_GUARANTEE_DAYS}-day money-back guarantee. Cancel anytime.</p>
            </div>
            <div className="rounded-xl overflow-hidden border border-[#E2E8F0]">
              {/* Header */}
              <div className="grid grid-cols-5 text-[11px] font-bold uppercase tracking-wider px-4 py-3 gap-2" style={{ background: "#1D3461" }}>
                <span className="col-span-2 text-white/40">Feature</span>
                <span className="text-center text-white/70">Free</span>
                <span className="text-center" style={{ color: "#C8A661" }}>$39 / $79</span>
                <span className="text-center" style={{ color: "#2BB5B2" }}>Pro</span>
              </div>
              {[
                { feature: "CLEANBI score letter (A–C preview)", free: "✓", score: "✓", pro: "✓" },
                { feature: "Full 17-factor breakdown", free: "—", score: "✓", pro: "Unlimited" },
                { feature: "Competitor map & density", free: "—", score: "✓", pro: "Unlimited" },
                { feature: "Demographics detail", free: "—", score: "✓", pro: "Unlimited" },
                { feature: "Downloadable PDF report", free: "—", score: "$79 tier", pro: "✓" },
                { feature: "Deal tracker & saved searches", free: "—", score: "—", pro: "✓" },
                { feature: "Deal Alerts on your buy box", free: "—", score: "—", pro: "✓" },
                { feature: "Acquisition Memos / month", free: "—", score: "—", pro: `${ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH} included` },
                { feature: "Hood Reports (ZIP market pulse)", free: "3/week", score: "3/week", pro: "Unlimited" },
                { feature: "All calculators (ROI, cap rate, LTV…)", free: "✓", score: "✓", pro: "✓" },
                { feature: "Service Guy AI (equipment diagnostics)", free: "2/mo", score: "2/mo", pro: "Unlimited" },
                { feature: "Cancel anytime, no contracts", free: "—", score: "✓", pro: "✓" },
              ].map((row, i) => (
                <div
                  key={row.feature}
                  className="grid grid-cols-5 items-center px-4 py-3 gap-2 text-sm"
                  style={{ background: i % 2 === 0 ? "white" : "#F8FAFC", borderBottom: "1px solid #E2E8F0" }}
                >
                  <span className="col-span-2 text-[#1D3461]/70 text-xs">{row.feature}</span>
                  <span className="text-center text-xs font-medium" style={{ color: row.free === "✓" ? "#2BB5B2" : row.free === "—" ? "#CBD5E1" : "#1D3461" }}>{row.free}</span>
                  <span className="text-center text-xs font-medium" style={{ color: row.score === "—" ? "#CBD5E1" : "#C8A661" }}>{row.score}</span>
                  <span className="text-center text-xs font-semibold" style={{ color: row.pro === "—" ? "#CBD5E1" : "#2BB5B2" }}>{row.pro}</span>
                </div>
              ))}
            </div>
            <p className="text-center text-xs text-[#1D3461]/40 mt-4">
              Need bulk scoring, API access, or team seats?{" "}
              <Link href="/contact?subject=enterprise" className="text-[#2BB5B2] hover:underline">Talk to Enterprise →</Link>
            </p>
          </div>
        </section>

        {/* Broker / Elite callout — below the three-tier matrix so it doesn't
            compete with the CLEANBI Score primary CTA. */}
        <section className="py-8 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0]" data-testid="section-broker-callout">
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 rounded-xl border border-[#E2E8F0] bg-white px-6 py-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#C8A661]/10 text-[#C8A661]">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-[#1D3461] mb-1">For brokers &amp; lenders</p>
                <p className="text-sm text-[#1D3461]/60 leading-relaxed">
                  Need unlimited API access, ownership data, team seats, and motivated-seller scoring across a portfolio?
                  The <span className="text-[#1D3461]/80 font-medium">Broker/Elite</span> tier is built for franchise networks,
                  acquisition teams, and lenders running volume.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full sm:w-auto">
                <Button asChild size="sm" className="font-bold whitespace-nowrap" style={{ background: "#C8A661", color: "#1D3461" }} data-testid="button-broker-contact">
                  <Link href="/contact?subject=enterprise">
                    Talk to us <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline" className="border-[#E2E8F0] text-[#1D3461]/70 hover:bg-[#F1F5F9] whitespace-nowrap" data-testid="button-broker-api">
                  <Link href="/developer-portal">
                    See the API
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Consultant comparison + objection killers + founder story */}
        <ConsultantComparison />

        {/* Underwriting add-ons — Acquisition Memo, SBA Pack, Bundle only. */}
        <section className="py-14 sm:py-20 px-4 sm:px-6" data-testid="section-addons">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-10">
              <Badge variant="secondary" className="mb-3">
                <Sparkles className="h-3 w-3 mr-1" /> Underwriting Add-Ons
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold mb-2">
                Ready to underwrite the deal?
              </h2>
              <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
                One-time purchases — add them when the address earns it. No subscription required.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              {ADDONS.filter((a) => ["memo", "sba", "bundle"].includes(a.id)).map((addon) => (
                <Card
                  key={addon.id}
                  className={`flex flex-col hover-elevate relative ${
                    (addon as any).featured
                      ? "border-2 border-[#C8A661]/70 shadow-2xl"
                      : ""
                  }`}
                  data-testid={`card-${addon.testId}`}
                >
                  {(addon as any).featured && (
                    <Badge className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661] font-bold whitespace-nowrap">
                      Best Value
                    </Badge>
                  )}
                  <CardContent className="p-6 flex flex-col h-full">
                    <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#C8A661]/15 text-[#C8A661] mb-4">
                      <addon.icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-bold text-foreground mb-1">{addon.name}</h3>
                    <p className="text-3xl font-bold text-foreground mb-1">
                      ${addon.price}
                      <span className="text-sm font-normal text-muted-foreground ml-1.5">{addon.suffix}</span>
                    </p>
                    <p className="text-xs text-[#C8A661] font-semibold mb-3">{addon.tagline}</p>
                    <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{addon.desc}</p>
                    <ul className="space-y-1.5 mb-5 flex-1">
                      {addon.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2 text-sm text-foreground/85">
                          <Check className="h-4 w-4 mt-0.5 shrink-0 text-[#2BB5B2]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                    <Button asChild className="w-full bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 font-bold">
                      <Link href={addon.href} data-testid={`button-${addon.testId}-cta`}>
                        {addon.cta} <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Always free */}
        <section className="py-12 sm:py-16 px-4 sm:px-6 bg-muted/30 border-y">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-6">
              <Badge variant="secondary" className="mb-3">
                <Sparkles className="h-3 w-3 mr-1" /> Always free
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold mb-2">No card needed for any of this</h2>
              <p className="text-sm text-muted-foreground">A lot of WashBizHub is free, no signup required.</p>
            </div>
            <Card>
              <CardContent className="p-6">
                <ul className="space-y-3">
                  {ALWAYS_FREE.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm">
                      <Check className="h-4 w-4 text-[#2BB5B2] mt-0.5 shrink-0" />
                      <span className="text-foreground">{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Trust strip */}
        <section className="py-8 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <CleanbiTrustStrip />
          </div>
        </section>

        {/* FAQ */}
        <section className="py-12 sm:py-16 px-4 sm:px-6">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-center mb-8">Common questions</h2>
            <div className="space-y-2">
              {FAQ.map((item, i) => (
                <Card key={i} className="overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full flex items-center justify-between gap-3 p-4 text-left hover-elevate"
                    aria-expanded={openFaq === i}
                    data-testid={`button-faq-${i}`}
                  >
                    <span className="text-sm sm:text-base font-medium text-foreground">{item.q}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${openFaq === i ? "rotate-180" : ""}`} />
                  </button>
                  {openFaq === i && (
                    <div className="px-4 pb-4 text-sm text-muted-foreground" data-testid={`text-faq-answer-${i}`}>
                      {item.a}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-12 sm:py-16 px-4 sm:px-6" style={{ background: "#F1F5F9" }}>
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1D3461] mb-3">Know before you offer.</h2>
            <p className="text-[#1D3461]/60 mb-6">Score your first address free, or go unlimited with Pro — backed by a {MONEY_BACK_GUARANTEE_DAYS}-day money-back guarantee.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" className="font-bold whitespace-normal h-auto min-h-11 py-2 px-4 leading-tight max-w-full" style={{ background: "#C8A661", color: "#1D3461" }}>
                <Link href="/cleanbi-explorer" data-testid="button-cta-final-score">
                  <Sparkles className="h-4 w-4 mr-2 shrink-0" />
                  Score a location — starts free
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-[#1D3461]/25 text-[#1D3461] hover:bg-[#1D3461]/5 whitespace-normal h-auto min-h-11 py-2 px-4 leading-tight max-w-full"
                onClick={() => startTrial("pro", "month")}
                disabled={trialLoading !== null}
                data-testid="button-cta-final-pro"
              >
                {trialLoading?.tier === "pro" && trialLoading.interval === "month"
                  ? <><Loader2 className="h-4 w-4 mr-2 animate-spin shrink-0" /> Starting…</>
                  : <><Crown className="h-4 w-4 mr-2 shrink-0" /> Unlimited with Pro — ${proPrice}/mo</>
                }
              </Button>
            </div>
            <p className="mt-4 text-xs text-[#1D3461]/40">
              Backed by a{" "}
              <Link href="/refund-policy" className="text-[#1D3461]/55 underline decoration-dotted underline-offset-2 hover:text-[#1D3461]/75" data-testid="link-pricing-guarantee">
                30-day refund
              </Link>
              .
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
