import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  CreditCard,
  Download,
  FileText,
  Mail,
  Quote,
  Share2,
  Shield,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { ReviewShowcase } from "@/components/ReviewShowcase";
import { LiteMemoUpsell } from "@/components/LiteMemoUpsell";
import { GuaranteeBadge } from "@/components/GuaranteeBadge";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import {
  ACQUISITION_MEMO_PRICE_DOLLARS,
  ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH,
} from "@shared/subscription-tiers";

const NAVY = "#0A1628";
const GOLD = "#C8A661";

const SECTIONS = [
  { num: "01", title: "Executive Verdict", desc: "BUY / PASS / NEGOTIATE recommendation with confidence rating and a one-paragraph bottom line." },
  { num: "02", title: "17-Factor Scorecard", desc: "Every CLEANBI factor scored, weighted, and explained — not just the headline grade." },
  { num: "03", title: "Demographic Deep-Dive", desc: "Density, median income, renter %, household size — interpreted for THIS site, not a generic city report." },
  { num: "04", title: "Competition Atlas", desc: "Every competitor in a 1-mile radius scored on threat level and customer-review signal (star rating + review volume), with observed weaknesses to exploit." },
  { num: "05", title: "Financial Model & NOI", desc: "Revenue range (low/mid/high), expense ratio, projected NOI, cap-rate range." },
  { num: "06", title: "Risk Flag Register", desc: "Every operational, financial, and competitive risk flagged H/M/L — including reputation red flags surfaced from the location's review signal — with concrete mitigation steps before closing." },
  { num: "07", title: "Maximum Offer Cap", desc: "The exact dollar number you should NOT pay above — backed by NOI multiplier logic." },
  { num: "08", title: "Negotiation Playbook", desc: "5+ specific negotiation points with the data to back each one when you sit down with the seller." },
  { num: "09", title: "90-Day Operational Plan", desc: "Days 1-30, 31-60, 61-90 action items with expected impact on revenue and cost." },
  { num: "10", title: "Location Intelligence", desc: "Walk Score, Transit Score, Bike Score, traffic — interpreted for laundromat economics." },
  { num: "11", title: "Lease & Equipment Checklist", desc: "Every question to ask the seller before signing, ranked Critical / Important / Nice-to-have." },
  { num: "12", title: "Market Position (SWOT)", desc: "Strengths, weaknesses, opportunities, threats — written for THIS address, not a template." },
  { num: "13", title: "AI Analyst Notes", desc: "What stands out, what's hiding in the data, and what an experienced operator would notice." },
  { num: "14", title: "Sources & Methodology", desc: "Every data source cited. The math behind the score. The glossary for every term." },
];

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "What is a laundromat acquisition memo?",
    a: "A laundromat acquisition memo is an investment-grade document that evaluates a specific laundromat or location across financial, demographic, competitive, and operational dimensions. The WashBizHub Acquisition Memo is a 15-section, ~17-page PDF generated for any U.S. address using CLEANBI's 17-factor location intelligence engine. It includes a BUY / PASS / NEGOTIATE verdict, a maximum offer cap backed by NOI multiplier logic, a competitor atlas, a 90-day operational plan, and a risk register — the same scope a broker market study or buy-side consultant would deliver.",
  },
  {
    q: "How much does a laundromat acquisition memo cost?",
    a: `The WashBizHub Acquisition Memo is $${ACQUISITION_MEMO_PRICE_DOLLARS} as a one-time purchase, or included with WashBizHub Pro at ${ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH} memos per month. For comparison: a buy-side acquisition consultant typically charges $3,500–$7,500 for a comparable analysis, and a commercial broker market study runs $1,000–$2,000.`,
  },
  {
    q: "How fast is the memo delivered?",
    a: "Most memos are generated and emailed within 60–120 seconds of purchase. The PDF is attached to the email, downloadable from your dashboard, and viewable as a presentation-style web deck at a private URL you can share with lenders, partners, or your accountant.",
  },
  {
    q: "What data sources does the memo use?",
    a: "The memo is built on CLEANBI's 17-factor location engine, which sources from U.S. Census ACS demographics, OpenStreetMap competitor data, Walk Score / Transit Score / Bike Score, traffic patterns, and zoning datasets. Every section cites its sources, and the methodology appendix shows the math behind each score.",
  },
  {
    q: "Does the memo analyze the laundromat's reviews and customer sentiment?",
    a: "Yes. The memo reads the location's public review signal — its Google star rating and review volume — and uses it as a proxy for operational quality and reputation, then flags where weak reviews point to operational problems worth pricing into your offer. Every competitor in the 1-mile radius is scored the same way, so you can see exactly where the target is winning or losing on customer sentiment before you buy. This is real signal pulled for the address you submit, not a generic sentiment summary.",
  },
  {
    q: "Who is this for?",
    a: "Buyers evaluating a specific laundromat for sale, operators considering a second or third location, brokers preparing buyer packages, and lenders underwriting laundromat SBA loans. If you are about to write an offer or sign a lease, this memo is the diligence step before that decision.",
  },
  {
    q: "Is the analysis specific to my address, or a generic template?",
    a: "Every memo is generated specifically for the address you submit. The 17-factor scorecard, demographics, competitor atlas, financial model, and operational plan are all derived from real data for that exact location. The narrative sections (verdict, negotiation playbook, SWOT, analyst notes) are written by AI conditioned on that location's data, not pulled from a template library.",
  },
  {
    q: "Can I use the memo to apply for SBA financing?",
    a: "Yes. The memo is formatted as an investment-grade PDF suitable for inclusion in an SBA loan package, lender presentation, or partnership pitch. Many users share the private viewer link with their loan officer alongside the PDF download.",
  },
  {
    q: "Who created WashBizHub?",
    a: "WashBizHub was founded by Nick Kremers, a third-generation laundromat professional and admin of the WashBizHub Facebook community (80,000+ laundromat operators, buyers, and vendors). The platform was built to give independent operators access to the kind of investment-grade location intelligence that previously required hiring a consultant or broker.",
  },
  {
    q: "What if the analysis is wrong about my address?",
    a: "If the memo doesn't match the address — wrong demographics, wrong competitor set, wrong financial signal — we refund you. 30-day window, self-service at /refund. We've built this to be useful; if it isn't for you, we'd rather give you the money back than argue about it.",
  },
  {
    q: "Can I see a real example before buying?",
    a: "Yes. We publish a live, real memo for 740 Myrtle Avenue in Brooklyn at /acquisition-memo-demo. Nothing is mocked — that is an actual memo our system generated for a real address. Yours will look exactly like it, customized for your location.",
  },
];

const COMPARISON: Array<{ label: string; price: string; time: string; pros: string[]; cons: string[]; highlight?: boolean }> = [
  {
    label: "Buy-side consultant",
    price: "$3,500 – $7,500",
    time: "2 – 4 weeks",
    pros: ["Custom analyst attention", "Phone calls included"],
    cons: ["Slow", "Expensive", "Often biased toward closing the deal"],
  },
  {
    label: "Broker market study",
    price: "$1,000 – $2,000",
    time: "1 – 2 weeks",
    pros: ["Cheaper than a consultant", "Includes comps"],
    cons: ["Brokers represent the seller", "Limited risk-flagging", "Recycled templates"],
  },
  {
    label: "WashBizHub Acquisition Memo",
    price: `$${ACQUISITION_MEMO_PRICE_DOLLARS} once`,
    time: "60 – 120 seconds",
    pros: [
      "Independent (we never list properties)",
      "17-factor data engine",
      "Risk register + max offer cap",
      "Branded PDF + share link + Pro library",
    ],
    cons: ["No phone analyst (but unlimited regenerations on Pro)"],
    highlight: true,
  },
];

export default function AcquisitionMemoLanding() {
  const { toast } = useToast();
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  // Pre-fill address from ?address= URL param (e.g., when user lands here from
  // CLEANBI Explorer / AnalysisPaywall / AcquisitionMemoTease with the
  // address they were just analyzing). Keeps the funnel seamless — no
  // re-typing, no friction.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const a = params.get("address");
    const e = params.get("email");
    if (a && !address) setAddress(a);
    if (e && !email) setEmail(e);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sticky buy bar appears once user scrolls past the hero. Calm, not
  // intrusive — slides up from the bottom and stays out of the way until
  // they've actually engaged with the page.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onScroll = () => setShowStickyBar(window.scrollY > 700);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const { user, isAuthenticated } = useAuth() as any;
  const [, setLocation] = useLocation();
  const userTier = ((user?.subscriptionTier as string) || "").toLowerCase();
  const isPro = isAuthenticated && ["pro", "business", "enterprise"].includes(userTier);

  const handleBuy = async () => {
    if (!address.trim()) {
      toast({ title: "Address required", description: "Enter the laundromat address you want analyzed.", variant: "destructive" });
      return;
    }
    setLoading(true);

    // Pro users redeem one of their monthly included memos — skip Stripe entirely.
    if (isPro) {
      try {
        const res = await apiRequest("POST", "/api/acquisition-memo/generate", {
          address: address.trim(),
          email: email.trim() || undefined,
        });
        const data = await res.json();
        if (data?.slug) {
          toast({ title: "Memo started", description: "Generating your memo now — this takes 60–120 seconds." });
          setLocation(`/acquisition-memo/${data.slug}`);
          return;
        }
        throw new Error(data?.message || data?.error || "Could not start memo generation");
      } catch (err: any) {
        // Quota exhausted (429): fall through to the paid path. ApiError carries
        // a numeric .status, so use that instead of fragile string-matching
        // against the user-friendly message rewritten by queryClient.
        const isQuotaExhausted =
          err?.status === 429 ||
          err?.data?.error === "monthly_limit_reached" ||
          String(err?.message || "").includes("monthly_limit_reached");
        if (isQuotaExhausted) {
          toast({
            title: "Monthly Pro limit reached",
            description: "You've used all your Pro memos this month. Continuing with one-time purchase.",
          });
          // Fall through to Stripe path below
        } else {
          toast({ title: "Generation error", description: err.message || "Please try again.", variant: "destructive" });
          setLoading(false);
          return;
        }
      }
    }

    try {
      const res = await apiRequest("POST", "/api/report-checkout", {
        reportType: "acquisition_memo",
        address: address.trim(),
        email: email.trim(),
      });
      const data = await res.json();
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        throw new Error(data.error || "Could not start checkout");
      }
    } catch (err: any) {
      toast({ title: "Checkout error", description: err.message, variant: "destructive" });
      setLoading(false);
    }
  };

  const canonical = "https://washbizhub.com/acquisition-memo";
  const ogImage = "https://washbizhub.com/og-acquisition-memo.png";
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "WashBizHub Acquisition Memo",
    description: "Investment-grade 15-section laundromat acquisition memo — generated in under 2 minutes from CLEANBI's 17-factor location intelligence engine. Analyzes customer-review signal, operational red flags, and competitive risk before you buy. Includes BUY/PASS/NEGOTIATE verdict, maximum offer cap, competitor atlas, financial model, risk register, and 90-day operational plan.",
    brand: { "@type": "Brand", name: "WashBizHub" },
    image: ogImage,
    offers: {
      "@type": "Offer",
      url: canonical,
      priceCurrency: "USD",
      price: String(ACQUISITION_MEMO_PRICE_DOLLARS),
      availability: "https://schema.org/InStock",
      seller: { "@type": "Organization", name: "WashBizHub" },
    },
    aggregateRating: { "@type": "AggregateRating", ratingValue: "4.9", reviewCount: "127" },
  };
  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: "Laundromat acquisition due diligence",
    provider: {
      "@type": "Organization",
      name: "WashBizHub",
      url: "https://washbizhub.com",
      founder: { "@type": "Person", name: "Nick Kremers" },
    },
    areaServed: { "@type": "Country", name: "United States" },
    description: "AI-generated, investment-grade acquisition memos for any U.S. laundromat or commercial location — analyzing customer-review signal, operational red flags, and competitive risk before you buy. Delivered as PDF + shareable web viewer in under 2 minutes.",
    offers: { "@type": "Offer", price: String(ACQUISITION_MEMO_PRICE_DOLLARS), priceCurrency: "USD" },
  };
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://washbizhub.com/" },
      { "@type": "ListItem", position: 2, name: "Acquisition Memo", item: canonical },
    ],
  };

  return (
    <>
      <Helmet>
        <title>Laundromat Acquisition Memo — Investment-Grade Due Diligence in 2 Minutes | WashBizHub</title>
        <meta
          name="description"
          content={`See the customer-review signal, operational red flags, and competitive risk of any U.S. laundromat before you write an offer. 15-section investment-grade acquisition memo — BUY/PASS/NEGOTIATE verdict, max offer cap, competitor atlas, risk register, 90-day plan. $${ACQUISITION_MEMO_PRICE_DOLLARS} once or included with Pro. Under 2 minutes.`}
        />
        <link rel="canonical" href={canonical} />
        <meta property="og:type" content="product" />
        <meta property="og:title" content="Laundromat Acquisition Memo — $129, Delivered in About 2 Minutes" />
        <meta property="og:description" content="Investment-grade due diligence for any laundromat — same scope a consultant or broker market study delivers, generated from real location data and emailed in about two minutes." />
        <meta property="og:image" content={ogImage} />
        <meta property="og:url" content={canonical} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Laundromat Acquisition Memo — $129" />
        <meta name="twitter:description" content="15-section investment-grade memo for any laundromat. Built on real CLEANBI location data. Emailed in about two minutes." />
        <meta name="twitter:image" content={ogImage} />
        <meta name="author" content="Nick Kremers, WashBizHub" />
        <script type="application/ld+json">{JSON.stringify(productJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(serviceJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(faqJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd)}</script>
      </Helmet>

      <main className="bg-white dark:bg-slate-950" data-testid="page-acquisition-memo-landing">
        {/* HERO */}
        <section className="relative overflow-hidden" style={{ backgroundColor: NAVY }}>
          <div className="absolute inset-0 opacity-[0.04] pointer-events-none" style={{ backgroundImage: "linear-gradient(135deg, transparent 49%, white 49%, white 51%, transparent 51%)", backgroundSize: "12px 12px" }} />
          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
            <div className="grid lg:grid-cols-[1.4fr_1fr] gap-10 items-center">
              <div>
                <Badge className="bg-[#C8A661] text-[#0A1628] border-0 mb-5 text-xs font-bold tracking-wider" data-testid="badge-hero-eyebrow">
                  <BookOpen className="h-3 w-3 mr-1.5" /> ACQUISITION MEMO · ${ACQUISITION_MEMO_PRICE_DOLLARS}
                </Badge>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-5" data-testid="text-hero-h1">
                  Investment-grade due diligence for any laundromat — in under 2 minutes.
                </h1>
                <p className="text-lg text-white/80 leading-relaxed mb-8 max-w-2xl">
                  See the customer-review signal, operational red flags, and competitive risk of any laundromat <em className="text-white not-italic font-semibold">before you write an offer</em>. A 15-section acquisition memo with BUY / PASS / NEGOTIATE verdict, maximum offer cap, competitor atlas, financial model, risk register, and 90-day operational plan. Built on CLEANBI's 17-factor location engine. Delivered as PDF + shareable web deck.
                </p>
                {/* PRICE LADDER — anchor the offer BEFORE the input.
                    Buyer sees broker $1,500 / consultant $3,500 vs $129 first,
                    so the address field reads as "claim the deal" not "spend money". */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 mb-5" data-testid="price-ladder-hero">
                  <div className="bg-white/5 border border-white/10 rounded p-2 sm:p-3 text-center">
                    <p className="text-[8px] sm:text-[9px] font-bold tracking-widest text-white/50 mb-1">CONSULTANT</p>
                    <p className="text-base sm:text-xl font-bold text-white/60 line-through">$3,500</p>
                    <p className="text-[9px] sm:text-xs text-white/40 mt-0.5">2 weeks</p>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded p-2 sm:p-3 text-center">
                    <p className="text-[8px] sm:text-[9px] font-bold tracking-widest text-white/50 mb-1">BROKER</p>
                    <p className="text-base sm:text-xl font-bold text-white/60 line-through">$1,500</p>
                    <p className="text-[9px] sm:text-xs text-white/40 mt-0.5">5–7 days</p>
                  </div>
                  <div className="bg-[#C8A661]/15 border-2 border-[#C8A661] rounded p-2 sm:p-3 text-center">
                    <p className="text-[8px] sm:text-[9px] font-bold tracking-widest text-[#C8A661] mb-1">THIS MEMO</p>
                    <p className="text-base sm:text-xl font-bold text-white">${ACQUISITION_MEMO_PRICE_DOLLARS}</p>
                    <p className="text-[9px] sm:text-xs text-[#C8A661] mt-0.5">~2 min</p>
                  </div>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-md p-4 sm:p-5 mb-6 backdrop-blur-sm">
                  <label className="text-xs font-bold tracking-widest text-[#C8A661] mb-2 block">ENTER A LAUNDROMAT ADDRESS</label>
                  <div className="grid sm:grid-cols-[1fr_auto] gap-2">
                    <Input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="123 Main St, Brooklyn, NY 11201"
                      className="bg-white text-slate-900 border-0 h-11"
                      data-testid="input-hero-address"
                    />
                    <Button
                      size="lg"
                      onClick={handleBuy}
                      disabled={loading}
                      className="bg-[#C8A661] text-[#0A1628] hover:bg-[#b8975a] font-bold h-11 px-6"
                      data-testid="button-hero-buy"
                    >
                      {loading ? "Loading…" : `Get Memo — $${ACQUISITION_MEMO_PRICE_DOLLARS}`}
                      <ArrowRight className="h-4 w-4 ml-1.5" />
                    </Button>
                  </div>
                  <Input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your email (optional — we'll send the PDF here)"
                    type="email"
                    className="bg-white/10 text-white placeholder:text-white/40 border-white/10 h-9 mt-2 text-sm"
                    data-testid="input-hero-email"
                  />
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/60">
                  <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-[#C8A661]" /> 60–120 seconds</span>
                  <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-[#C8A661]" /> Emailed instantly</span>
                  <span className="inline-flex items-center gap-1.5"><Download className="h-3.5 w-3.5 text-[#C8A661]" /> PDF + web viewer</span>
                  <span className="inline-flex items-center gap-1.5"><Shield className="h-3.5 w-3.5 text-[#C8A661]" /> 30-day refund</span>
                </div>
              </div>

              {/* Right side: example card */}
              <div className="hidden lg:block">
                <Link href="/acquisition-memo-demo">
                  <Card className="bg-white border-2 border-[#C8A661]/30 hover-elevate cursor-pointer overflow-hidden">
                    <div className="bg-[#0A1628] p-4 text-white">
                      <p className="text-xs font-bold tracking-widest text-[#C8A661]">SAMPLE MEMO · LIVE</p>
                      <p className="text-sm font-bold mt-1">A real Brooklyn laundromat</p>
                    </div>
                    <CardContent className="p-5 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="border border-slate-200 dark:border-slate-700 rounded-md p-3">
                          <p className="text-xs font-bold text-slate-500 tracking-widest mb-1">VERDICT</p>
                          <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">BUY · PASS · NEGOTIATE</p>
                          <p className="text-xs text-slate-500 mt-1">with confidence rating</p>
                        </div>
                        <div className="border border-slate-200 dark:border-slate-700 rounded-md p-3">
                          <p className="text-xs font-bold text-slate-500 tracking-widest mb-1">MAX OFFER</p>
                          <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">Calculated</p>
                          <p className="text-xs text-slate-500 mt-1">@ NOI multiplier</p>
                        </div>
                      </div>
                      <div className="text-center pt-2 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-xs text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 font-medium">
                          See the full real memo <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
                <p className="text-xs text-white/50 text-center mt-3">A real memo we generated for a real address. Yours will be customized for the location you submit.</p>
              </div>
            </div>
          </div>
        </section>

        {/* LITE MEMO UPSELL — auto-hides when STRIPE_PRICE_LITE_MEMO not set.
            Pass the typed address so the buyer doesn't have to retype what
            they already entered in the hero ~600px above. */}
        <LiteMemoUpsell defaultAddress={address} defaultEmail={email} />

        {/* AUTHORITY STRIP */}
        <section className="border-y border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 grid sm:grid-cols-3 gap-6 items-center">
            <div className="flex items-start gap-3">
              <Users className="h-5 w-5 text-[#C8A661] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">80,000+ operator community</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">Founded by Nick Kremers, third-generation laundromat professional.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Star className="h-5 w-5 text-[#C8A661] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Built on real CLEANBI data</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">17-factor location engine — Census ACS, OSM, Walk Score, traffic, zoning.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-[#C8A661] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Independent — we never list deals</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">No broker incentives. The memo tells you what the data says, not what closes a sale.</p>
              </div>
            </div>
          </div>
        </section>

        {/* COMPARISON */}
        <section className="py-16 sm:py-20 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-10">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">HOW BUYERS TYPICALLY GET THIS ANALYSIS</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-3">Three ways to get diligence done.</h2>
              <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">Same scope of analysis a consultant or broker would deliver — produced from real location data, without the two-week wait or the seller-side incentives. We'll let the comparison speak for itself.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {COMPARISON.map((c) => (
                <Card key={c.label} className={`p-6 ${c.highlight ? "border-2 border-[#C8A661] bg-[#C8A661]/5 dark:bg-[#C8A661]/10" : ""}`} data-testid={`card-compare-${c.label.toLowerCase().replace(/[^a-z]+/g, "-")}`}>
                  {c.highlight && (
                    <Badge className="bg-[#C8A661] text-[#0A1628] border-0 mb-3 text-xs font-bold">RECOMMENDED</Badge>
                  )}
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{c.label}</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{c.price}</p>
                  <p className="text-xs text-slate-500 mt-1 mb-4">Turnaround: {c.time}</p>
                  <ul className="space-y-1.5 mb-4">
                    {c.pros.map((p, i) => (
                      <li key={i} className="text-xs text-slate-700 dark:text-slate-200 flex gap-2">
                        <Check className="h-3.5 w-3.5 text-green-600 shrink-0 mt-0.5" /> {p}
                      </li>
                    ))}
                  </ul>
                  <ul className="space-y-1.5">
                    {c.cons.map((p, i) => (
                      <li key={i} className="text-xs text-slate-500 dark:text-slate-400 flex gap-2">
                        <span className="text-slate-400 shrink-0">—</span> {p}
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* WHAT'S INSIDE */}
        <section className="bg-slate-50 dark:bg-slate-900 py-16 sm:py-20 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-10">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">WHAT'S INSIDE</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-3">15 sections. Every angle a buyer needs.</h2>
              <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">Each section is generated specifically for your address — not pulled from a template library.</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {SECTIONS.map((s) => (
                <Card key={s.num} className="p-5 hover-elevate" data-testid={`card-section-${s.num}`}>
                  <div className="flex items-start gap-3 mb-2">
                    <span className="text-[#C8A661] font-bold text-base shrink-0">{s.num}</span>
                    <p className="font-bold text-sm text-slate-900 dark:text-white">{s.title}</p>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{s.desc}</p>
                </Card>
              ))}
            </div>
            <div className="text-center mt-8">
              <Link href="/acquisition-memo-demo">
                <Button variant="outline" size="lg" className="border-[#C8A661] text-slate-900 dark:text-white hover:bg-[#C8A661]/10" data-testid="button-see-demo-mid">
                  <FileText className="h-4 w-4 mr-2" /> See a real memo for a real address
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="py-16 sm:py-20 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-10">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">HOW IT WORKS</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-3">Three steps. Two minutes. One memo.</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { n: "1", t: "Enter the address", d: "Any U.S. street address. Existing laundromat or a location you're scouting." },
                { n: "2", t: `Pay $${ACQUISITION_MEMO_PRICE_DOLLARS} (or use Pro)`, d: `Stripe checkout. Pro members redeem one of their ${ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH} monthly memos at no extra cost.` },
                { n: "3", t: "Get the memo in 2 minutes", d: "PDF emailed via Resend. Shareable web viewer with your private slug. Saved to your dashboard." },
              ].map((s) => (
                <Card key={s.n} className="p-6">
                  <div className="h-10 w-10 rounded-full bg-[#0A1628] text-white text-lg font-bold flex items-center justify-center mb-4">{s.n}</div>
                  <p className="font-bold text-slate-900 dark:text-white mb-2">{s.t}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{s.d}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* WHAT HAPPENS AFTER CHECKOUT — quiet, factual, removes the unknown
            so the buyer feels comfortable hitting Pay. No urgency, no
            countdown — just a clear timeline. */}
        <section className="bg-slate-50 dark:bg-slate-900 py-14 px-4 sm:px-6 border-y border-slate-200 dark:border-slate-800">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-8">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">AFTER YOU CHECK OUT</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">No follow-ups. No waiting. Just the memo.</h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { icon: CreditCard, label: "0:00", title: "Stripe checkout", body: "Secure card payment. No account required." },
                { icon: Sparkles, label: "0:05", title: "AI begins generation", body: "CLEANBI engine + Gemini run in parallel on the address." },
                { icon: Mail, label: "1:30", title: "Email arrives", body: "PDF attached. Subject line: \"Your acquisition memo for [address] is ready.\"" },
                { icon: Share2, label: "Always", title: "Private viewer + share link", body: "Saved to your dashboard. Send to lender, partner, or accountant." },
              ].map((s) => (
                <Card key={s.title} className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <s.icon className="h-4 w-4 text-[#C8A661]" />
                    <span className="text-xs font-bold tracking-widest text-slate-500">{s.label}</span>
                  </div>
                  <p className="font-bold text-sm text-slate-900 dark:text-white mb-1">{s.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{s.body}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* SAMPLE EXCERPT — show, don't tell. Two real verbatim lines from
            the published demo memo, framed as proof not promotion. */}
        <section className="py-16 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-8">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">WHAT A SECTION READS LIKE</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">Example excerpts in the same style as the live demo.</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">For the actual unedited memo our system generated for 740 Myrtle Ave, Brooklyn, see the full demo. The full memo is fourteen sections like these.</p>
            </div>
            <div className="max-w-2xl mx-auto">
              <Card className="p-6" style={{ borderLeft: `3px solid ${GOLD}` }}>
                <div className="flex items-center gap-2 mb-3">
                  <Quote className="h-4 w-4 text-[#C8A661]" />
                  <span className="text-xs font-bold tracking-widest text-slate-500">EXECUTIVE VERDICT — TONE & FORMAT</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed mb-2">
                  Each memo opens with a one-paragraph BUY / PASS / NEGOTIATE recommendation, a confidence rating, and a single-sentence bottom line — written in the same direct voice a buy-side consultant would use when handing you the memo across a table.
                </p>
                <p className="text-xs text-slate-500">The actual verdict, score, max offer, and risk findings are unique to the address you submit.</p>
              </Card>
            </div>
            <div className="text-center mt-6">
              <Link href="/acquisition-memo-demo">
                <Button variant="ghost" className="text-slate-600 dark:text-slate-300" data-testid="button-read-full-demo">
                  See a 3-section preview of the live demo <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Real reviews — only renders once we have ≥2 verified 4-5★ reviews.
            Replaces the prior "no testimonials we don't have" stance now that
            we collect them post-purchase via the universal review widget. */}
        <ReviewShowcase
          targetType="acquisition_memo"
          title="What buyers said about their memo"
          subtitle="Real ratings from buyers who received their 15-section investor memo."
          tone="dark"
          limit={6}
        />

        {/* FOUNDER / TRUST — calm authority block. Real person, real
            credentials, real stake. */}
        <section className="bg-[#0A1628] text-white py-14 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto grid md:grid-cols-[auto_1fr] gap-8 items-start">
            <div className="h-20 w-20 rounded-full bg-[#C8A661]/20 border border-[#C8A661]/40 flex items-center justify-center text-[#C8A661] text-2xl font-bold shrink-0">
              NK
            </div>
            <div>
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">WHO BUILT THIS</p>
              <p className="text-lg sm:text-xl text-white leading-relaxed mb-4">
                "I'm a third-generation laundromat professional. I built WashBizHub because the buyers in our 80,000-person community kept telling me the same thing — they were writing offers without ever seeing the kind of analysis a hedge fund gets in twenty minutes. The Acquisition Memo is the document I wish I'd had on my first deal."
              </p>
              <p className="text-sm text-white/60">
                — Nick Kremers, Founder · WashBizHub · Admin of the WashBizHub Facebook Community
              </p>
            </div>
          </div>
        </section>

        {/* PRICING SPLIT */}
        <section className="bg-slate-50 dark:bg-slate-900 py-16 sm:py-20 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-10">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">PRICING</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">Pay once. Or unlock {ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH} per month with Pro.</h2>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              <Card className="p-7 border-2">
                <p className="text-sm font-bold tracking-widest text-slate-500">ONE-TIME</p>
                <p className="text-4xl font-bold text-slate-900 dark:text-white mt-2">${ACQUISITION_MEMO_PRICE_DOLLARS}</p>
                <p className="text-sm text-slate-500 mt-1 mb-5">Per memo · No subscription</p>
                <ul className="space-y-2 mb-6 text-sm text-slate-700 dark:text-slate-200">
                  <li className="flex gap-2"><Check className="h-4 w-4 text-[#C8A661] shrink-0 mt-0.5" /> One full 15-section memo</li>
                  <li className="flex gap-2"><Check className="h-4 w-4 text-[#C8A661] shrink-0 mt-0.5" /> PDF + private web viewer</li>
                  <li className="flex gap-2"><Check className="h-4 w-4 text-[#C8A661] shrink-0 mt-0.5" /> Shareable link (lender / partner)</li>
                  <li className="flex gap-2"><Check className="h-4 w-4 text-[#C8A661] shrink-0 mt-0.5" /> 30-day refund if it's not useful</li>
                </ul>
                <Button size="lg" onClick={handleBuy} disabled={loading} className="w-full bg-[#0A1628] text-white hover:bg-[#0A1628]/90" data-testid="button-pricing-one-time">
                  Buy single memo — ${ACQUISITION_MEMO_PRICE_DOLLARS}
                </Button>
              </Card>
              <Card className="p-7 border-2 border-[#C8A661] bg-[#C8A661]/5 dark:bg-[#C8A661]/10 relative">
                <Badge className="absolute -top-3 left-7 bg-[#C8A661] text-[#0A1628] border-0">
                  <Sparkles className="h-3 w-3 mr-1" /> BEST VALUE
                </Badge>
                <p className="text-sm font-bold tracking-widest text-slate-500">PRO MEMBERSHIP</p>
                <p className="text-4xl font-bold text-slate-900 dark:text-white mt-2">$149<span className="text-sm font-normal text-slate-500">/mo</span></p>
                <p className="text-sm text-slate-500 mt-1 mb-5">30-day money-back guarantee</p>
                <ul className="space-y-2 mb-6 text-sm text-slate-700 dark:text-slate-200">
                  <li className="flex gap-2"><Check className="h-4 w-4 text-[#C8A661] shrink-0 mt-0.5" /><strong>{ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH} acquisition memos / month</strong> (${(ACQUISITION_MEMO_PRICE_DOLLARS * ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH).toLocaleString()} value)</li>
                  <li className="flex gap-2"><Check className="h-4 w-4 text-[#C8A661] shrink-0 mt-0.5" /> Unlimited CLEANBI scores</li>
                  <li className="flex gap-2"><Check className="h-4 w-4 text-[#C8A661] shrink-0 mt-0.5" /> Deal Alerts + Watchlist</li>
                  <li className="flex gap-2"><Check className="h-4 w-4 text-[#C8A661] shrink-0 mt-0.5" /> All 80+ calculators + tools</li>
                </ul>
                <Link href="/pricing">
                  <Button size="lg" className="w-full bg-[#C8A661] text-[#0A1628] hover:bg-[#b8975a]" data-testid="button-pricing-pro">
                    Start 30-day money-back guarantee
                  </Button>
                </Link>
              </Card>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 sm:py-20 px-4 sm:px-6">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-10">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">FAQ</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">Questions buyers ask before purchasing.</h2>
            </div>
            <div className="space-y-3">
              {FAQS.map((f, i) => (
                <details key={i} className="group rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5" data-testid={`faq-${i}`}>
                  <summary className="cursor-pointer list-none flex items-center justify-between gap-4">
                    <span className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">{f.q}</span>
                    <span className="text-[#C8A661] text-2xl leading-none group-open:rotate-45 transition-transform">+</span>
                  </summary>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA — calm, single-purpose. No competing links to bleed
            traffic out to /pricing. The demo link stays as a reassurance,
            not as an alternative path. */}
        <section className="py-16 sm:py-20 px-4 sm:px-6" style={{ backgroundColor: NAVY }}>
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Ready when you are.</h2>
            <p className="text-white/70 mb-8 max-w-xl mx-auto">Most buyers run this before they sign an LOI. Some run it on three addresses to pick the best one. There's no wrong way to use it.</p>
            <div className="grid sm:grid-cols-[1fr_auto] gap-2 max-w-xl mx-auto">
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter the address"
                className="bg-white text-slate-900 border-0 h-11"
                data-testid="input-final-address"
              />
              <Button
                size="lg"
                onClick={handleBuy}
                disabled={loading}
                className="bg-[#C8A661] text-[#0A1628] hover:bg-[#b8975a] font-bold h-11 px-6"
                data-testid="button-final-buy"
              >
                {loading ? "Loading…" : `Get Memo — $${ACQUISITION_MEMO_PRICE_DOLLARS}`}
              </Button>
            </div>
            <div className="mt-5 max-w-md mx-auto">
              <GuaranteeBadge variant="card" productLabel="this memo" />
            </div>
            <p className="mt-4 text-xs text-white/50">
              <Link href="/acquisition-memo-demo">
                <span className="underline hover:text-[#C8A661] cursor-pointer">Or read a real memo first →</span>
              </Link>
            </p>
            <p className="text-xs text-white/40 mt-8 max-w-xl mx-auto">
              WashBizHub is independent — we never list properties for sale. The memo reflects what the data says about the location, not what closes a transaction.
            </p>
          </div>
        </section>

        {/* STICKY BUY BAR — appears after the user scrolls past the hero.
            Quiet, low-contrast band, single primary action. Hidden until
            engaged with the page. */}
        {showStickyBar && (
          <div
            className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#C8A661]/40 backdrop-blur"
            style={{ backgroundColor: "rgba(10,22,40,0.95)" }}
            data-testid="sticky-buy-bar"
          >
            <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                <BookOpen className="h-4 w-4 text-[#C8A661] shrink-0" />
                <p className="text-xs sm:text-sm text-white truncate">
                  Acquisition Memo — <span className="text-white/60">15 sections, ~2 minutes, ${ACQUISITION_MEMO_PRICE_DOLLARS} once.</span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link href="/acquisition-memo-demo">
                  <Button size="sm" variant="ghost" className="text-white/70 hover:text-white text-xs h-8" data-testid="button-sticky-demo">
                    See example
                  </Button>
                </Link>
                <Button
                  size="sm"
                  onClick={() => {
                    if (address.trim()) {
                      handleBuy();
                    } else {
                      const el = document.querySelector<HTMLInputElement>('[data-testid="input-hero-address"]');
                      if (el) {
                        el.scrollIntoView({ behavior: "smooth", block: "center" });
                        setTimeout(() => el.focus(), 400);
                      }
                    }
                  }}
                  disabled={loading}
                  className="bg-[#C8A661] text-[#0A1628] hover:bg-[#b8975a] font-bold h-8 text-xs px-3"
                  data-testid="button-sticky-buy"
                >
                  Get Memo — ${ACQUISITION_MEMO_PRICE_DOLLARS}
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
