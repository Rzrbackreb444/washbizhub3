import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { useSmartHelp } from "@/components/SmartHelpWidget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SEO } from "@/components/SEO";
import { EcosystemCTA } from "@/components/EcosystemCTA";
import { FeaturedListingsCarousel } from "@/components/FeaturedListingsCarousel";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { trackEvent, markLeadCaptured, getClientId } from "@/lib/analytics";
import { HomepageNewsletter } from "@/components/HomepageNewsletter";
import { LiveReportsCounter } from "@/components/LiveReportsCounter";
import { LiveActivityFeed } from "@/components/LiveActivityFeed";
import { SimulatorDemo } from "@/components/SimulatorDemo";
import {
  MapPin, Search, ArrowRight,
  Mail, Wrench, TrendingUp,
  Star, ShieldCheck,
  Zap, DollarSign, Package, Compass, Building2, Settings,
  FileText, Upload, Link2,
  Target, Calculator,
  Camera, Users,
  BarChart3, Store, Bell, Briefcase, GraduationCap,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { HeroCleanbiPhone } from "@/components/HeroCleanbiPhone";

import heroFabricBg from "@assets/AdobeStock_711286802_1765733834364.webp";
import imgLarry     from "@assets/image_1772399581835.png";
import { OPERATOR_TESTIMONIALS } from "@/lib/operator-testimonials";

const navy   = "#1D3461";
const gold   = "#C8A661";
const teal   = "#2BB5B2";

// Verified social proof only. Larry Larsen is a real, named partner with public
// permission to feature his quote (see Pointers in replit.md). The previous
// stack of "Mike R. / Sarah L. / James T." quotes was placeholder copy and has
// been replaced with platform-data proof cards that are independently
// verifiable on /hood, /cleanbi-explorer, and /admin/dashboard. As real
// customer testimonials are collected (see /admin/video-testimonial-offers),
// they should be added back here as new objects.
const TESTIMONIALS = [
  {
    quote: "WashBizHub is the most complete platform I've found for laundromat operators. I've been in this industry for years — the CLEANBI score and the calculator suite alone are worth 100x the subscription price. This is the real deal.",
    name: "Larry Larsen", location: "Laundromat123.com", role: '"Laundromat Larry" | U.S. Navy Veteran',
    photo: imgLarry, featured: true,
  },
];

// OPERATOR_TESTIMONIALS is now shared — imported from @/lib/operator-testimonials.

// Verifiable platform claims — every number can be checked on the site itself.
// Used in place of fabricated quotes so the page stays honest until real
// customer stories are collected.
const PROOF_CARDS = [
  { stat: "35,000+", label: "Laundromats indexed",      desc: "The largest open dataset in the industry — every store, every state.", href: "/cleanbi-map" },
  { stat: "17",      label: "Factors per CLEANBI grade",desc: "Demographics, competition, income, foot traffic, growth & 12 more.",   href: "/cleanbi-methodology" },
  { stat: "28,000+", label: "ZIP-level Hood Reports",   desc: "Free weekly market pulse for any US ZIP code — no signup needed.",     href: "/hood" },
];

// Real reactions from the Laundromat Business Strategies Facebook group
// (89,000+ members) on a CLEANBI Explorer post. First name + last initial
// only — public Facebook comments, attribution shortened for privacy.
const FB_REACTIONS = [
  { name: "Natalie S.", quote: "Got a 92!" },
  { name: "Brad D.",    quote: "Just bought my first location, in need of some improvements but has some regulars. It's graded a B on that site." },
  { name: "Jon F.",     quote: "That's a solid little tool. I like it." },
  { name: "Justin E.",  quote: "Did a quick look at one of our existing stores — looked solid, would love to connect and learn more." },
  { name: "Destiny I.", quote: "I like this. Straight to the point." },
];


export default function Home() {
  const [searchAddress, setSearchAddress] = useState("");
  const [, navigate]   = useLocation();
  useSmartHelp();
  const { toast }      = useToast();

  const { data: authUser } = useQuery<any>({
    queryKey: ["/api/auth/user"],
    staleTime: 60000,
    retry: false,
  });
  const isLoggedIn = !!authUser?.id;
  const isPro = !!(authUser?.isPro || (authUser?.subscriptionTier && authUser.subscriptionTier !== "free"));

  const handleAnalyze = () => {
    if (!searchAddress.trim()) return;
    // Honor the hero promise: "No signup. No credit card. Just paste an address."
    // Anonymous visitors go straight to the Explorer — the server-side monthly
    // quota (3/month per IP) is the actual gate. Email capture happens post-grade
    // via the in-result upsell, not as a friction wall before the first taste.
    navigate(`/cleanbi-explorer?address=${encodeURIComponent(searchAddress)}`);
  };

  return (
    <>
      <SEO
        title="Laundromat Valuation & Location Analysis | WashBizHub"
        description="Score any laundromat location free with CLEANBI's 17-factor analysis, value the deal, and spot red flags before you buy — the location analysis brokers charge thousands for. Built by a 3rd-gen operator."
        canonicalUrl="/"
        ogType="website"
        keywords={[
          "laundromat valuation", "how to value a laundromat", "laundromat location analysis",
          "how to buy a laundromat", "laundromat valuation calculator", "laundromat for sale",
          "buy a laundromat", "laundromat due diligence", "laundromat ROI calculator",
          "coin laundry business", "laundromat investment", "CLEANBI score", "AAdvantage laundry equipment"
        ]}
        author={{ name: "Nick Kremers", expertise: "Founder & Laundromat Industry Expert", credentials: "Third-generation laundromat professional, WashBizHub founder, CLEANBI methodology creator, author of The Laundromat Doctrine" }}
        faqs={[
          { question: "What is WashBizHub?", answer: "WashBizHub is the laundromat industry's intelligence platform offering CLEANBI location scoring, valuation calculators, equipment sourcing, WashBizHub Pro Consulting, and professional tools built for laundromat buyers, owners, and operators." },
          { question: "What is a CLEANBI score?", answer: "CLEANBI is a proprietary 17-factor scoring system that rates laundromat locations A through C based on demographics, competition, traffic, accessibility, economic indicators, and location quality. Scores of 85+ receive an A grade, 70-84 a B, 55-69 a C, and below 55 is labeled Needs Work." },
          { question: "How much does a laundromat cost to buy?", answer: "Laundromat purchase prices typically range from $50,000 to $1,000,000+ depending on location, equipment, revenue, and lease terms. Most sell for 2-4x annual net operating income. Use WashBizHub's free valuation calculator for an instant estimate." },
          { question: "How much does WashBizHub cost?", answer: "WashBizHub Pro is $149/month ($124/month annual) and includes full CLEANBI reports, all calculators, WashBizHub Pro Consulting, and premium tools. Core tools including basic CLEANBI scores and marketplace browsing are free." },
          { question: "What is a good ROI for a laundromat?", answer: "A well-run laundromat typically generates 15-35% cash-on-cash return annually. Key factors include location quality (CLEANBI score), equipment efficiency, rent-to-revenue ratio (should be under 25%), and staffing model. Use WashBizHub's ROI calculator for deal-specific projections." },
          { question: "What is Service Guy AI?", answer: "Service Guy AI is a diagnostic tool for commercial laundry equipment. It covers 81 verified machine models across 15 brands including Speed Queen, Dexter, Continental Girbau, and Maytag. Features include photo diagnosis, preventive maintenance scheduling, repair ticket tracking, and parts sourcing." },
          { question: "What is The Laundromat Doctrine?", answer: "The Laundromat Doctrine is a 12-chapter interactive business course by Nick Kremers and Larry Larsen covering everything from finding and evaluating laundromats to operating and scaling them. Part I (4 chapters) is free. The full course includes 6 interactive tools and 13 downloadable templates." },
          { question: "How do I find laundromats for sale near me?", answer: "Browse the WashBizHub marketplace for laundromats listed for sale across all 50 states. Each listing includes asking price, revenue data, CLEANBI location score, and seller contact info. You can also use the Analyze Any Listing tool to evaluate deals from any source." },
          { question: "Is owning a laundromat passive income?", answer: "Laundromats can be relatively passive compared to other businesses, typically requiring 5-15 hours per week for maintenance, coin collection, and oversight. Hiring attendants increases passivity but reduces margins. Average laundromats generate $15,000-$100,000+ annual net income depending on size and location." },
          { question: "Where can I get laundromat equipment financing?", answer: "WashBizHub partners with AAdvantage Laundry Systems for equipment financing and sourcing. They offer competitive rates on new and refurbished commercial washers and dryers from top brands. Visit the equipment marketplace or contact AAdvantage directly through any equipment page on the platform." }
        ]}
        breadcrumbs={[{ name: "Home", url: "/" }]}
      />

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* 1. HERO                                                          */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #EFF5FA 0%, #FAFCFE 50%, #F0F7FF 100%)" }}
        data-testid="section-hero"
      >

        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 pt-10 sm:pt-14 lg:pt-20 pb-12 lg:pb-20">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-14 items-center">

            <div data-testid="hero-brand-lockup">
              <h1 className="text-[1.65rem] sm:text-[2.15rem] lg:text-[3.25rem] font-extrabold text-[#1D3461] leading-[1.08] tracking-tight mb-3 lg:mb-4" data-testid="text-hero-title">
                Score any laundromat <span style={{ color: teal }}>before you buy.</span>
              </h1>

              <p className="text-[14px] lg:text-base text-[#1D3461]/75 mb-2 lg:mb-3 max-w-lg leading-relaxed" data-testid="text-hero-subtitle">
                Paste any US address. Get the 17-factor location intelligence report brokers charge $2&ndash;3K for &mdash; in 30 seconds, built by a 3rd-gen laundromat operator. <span className="font-semibold text-[#1D3461]">No signup. No credit card.</span>
              </p>
              <p className="text-xs lg:text-xs text-[#1D3461]/55 mb-3 tracking-wide" data-testid="text-hero-enterprise">
                Trusted by 89,000+ operators &middot; 35,000+ laundromats in our database &middot; Founder-reviewed deliverables when you need a human
              </p>

              <div className="mb-5 lg:mb-7">
                <LiveReportsCounter variant="light" />
              </div>

              <div className="max-w-md mb-5 lg:mb-7">
                <div
                  data-hero-search
                  className="flex flex-col sm:flex-row gap-2 p-2 rounded-xl"
                  style={{ background: "white", border: "1px solid #E2E8F0", boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
                >
                  <div className="flex-1 relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      type="text"
                      inputMode="search"
                      enterKeyHint="search"
                      autoComplete="street-address"
                      placeholder="Enter any US address..."
                      value={searchAddress}
                      onChange={(e) => setSearchAddress(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
                      onFocus={(e) => {
                        // On mobile, the keyboard pushes the Score button off-screen.
                        // Scrolling the parent (input + button) into view keeps both tappable.
                        const container = e.currentTarget.closest("[data-hero-search]");
                        setTimeout(() => container?.scrollIntoView({ behavior: "smooth", block: "center" }), 250);
                      }}
                      className="pl-9 h-11 bg-white border-0 text-gray-900 placeholder:text-gray-400 text-sm rounded-lg"
                      data-testid="input-hero-address"
                    />
                  </div>
                  <Button
                    onClick={handleAnalyze}
                    className="h-11 px-6 font-bold text-sm shrink-0 rounded-lg border-0 w-full sm:w-auto"
                    style={{ background: gold, color: navy }}
                    data-testid="button-hero-analyze"
                  >
                    <Search className="w-4 h-4 mr-2" /> Score Location
                  </Button>
                </div>
                <p className="text-xs text-[#1D3461]/55 mt-2 pl-1 leading-relaxed" data-testid="text-hero-free-scope">
                  <span className="font-semibold text-[#1D3461]">Free:</span> your A&ndash;C grade plus renter density &amp; competition read.{" "}
                  <span className="text-[#1D3461]/45">Pro unlocks income, foot traffic, growth &amp; 13 more factors.</span>
                </p>
                <p className="text-xs text-[#1D3461]/45 mt-2 pl-1 leading-relaxed tracking-wide" data-testid="text-hero-data-sources">
                  Powered by US Census · BLS county wage data · OpenStreetMap traffic & POI · proprietary 17-factor weighting.{" "}
                  <Link href="/cleanbi-methodology" className="text-[#1D3461]/60 underline decoration-dotted underline-offset-2 hover:text-[#1D3461]/80" data-testid="link-hero-methodology">
                    Methodology
                  </Link>
                </p>
                <p className="text-xs text-[#1D3461]/45 mt-3 pl-1" data-testid="text-hero-owner-link">
                  Already own a laundromat?{" "}
                  <Link href="/my-laundromat" className="text-[#1D3461]/65 underline decoration-dotted underline-offset-2 hover:text-[#1D3461]" data-testid="link-hero-owner-dashboard">
                    Open your Owner Dashboard →
                  </Link>
                </p>
                <p className="text-xs text-[#1D3461]/45 mt-2 pl-1" data-testid="text-hero-demo-link">
                  Want proof?{" "}
                  <Link href="/deals/demo" className="text-[#1D3461]/65 underline decoration-dotted underline-offset-2 hover:text-[#1D3461]" data-testid="link-hero-demo-deal">
                    See a full deal, end to end →
                  </Link>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 lg:gap-6" data-testid="hero-stats">
                {[
                  { value: "35K+", label: "Locations" },
                  { value: "17",   label: "Score Factors" },
                  { value: "15",   label: "Brands" },
                ].map((s) => (
                  <div key={s.label} className="flex items-baseline gap-1.5" data-testid={`stat-${s.label.toLowerCase().replace(/\s/g, '-')}`}>
                    <span className="text-lg lg:text-2xl font-extrabold text-[#1D3461]">{s.value}</span>
                    <span className="text-xs text-[#1D3461]/40 uppercase tracking-wider">{s.label}</span>
                  </div>
                ))}
              </div>

              {/* Quiet guarantee — confidence in the product, refund as the floor */}
              <p className="mt-4 text-xs text-[#1D3461]/40">
                Backed by a{" "}
                <Link href="/refund-policy" className="text-[#1D3461]/60 underline decoration-dotted underline-offset-2 hover:text-[#1D3461]/80" data-testid="link-hero-guarantee">
                  30-day refund
                </Link>
                . You won't need it.
              </p>
            </div>

            <HeroCleanbiPhone />

          </div>
        </div>

        <div className="h-px" style={{ background: "linear-gradient(90deg, transparent, #E2E8F0, transparent)" }} />
      </section>

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* HOW IT WORKS — 3 steps, buyer-focused (Tier 2 from Aug 2026)    */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: "#071020", borderTop: "1px solid rgba(255,255,255,0.05)" }} data-testid="section-how-it-works">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
          <div className="text-center mb-8">
            <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: teal }}>How it works</p>
            <h2 className="text-2xl sm:text-[1.9rem] font-extrabold text-white tracking-tight">From address to answer in 30 seconds</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            {[
              { step: "01", title: "Enter any US address", desc: "Paste the address of the laundromat you're considering. Any location, any state — no signup required.", icon: MapPin, accent: gold },
              { step: "02", title: "Get your CLEANBI Score", desc: "Our 17-factor engine grades the location A through C — renter density, competitor count, income, foot traffic, and 13 more.", icon: Target, accent: teal },
              { step: "03", title: "Make a confident decision", desc: "Know whether to walk away, make an offer, or dig deeper — before you spend a dollar on a site visit or consultant.", icon: ShieldCheck, accent: "#22C55E" },
            ].map((s) => (
              <div key={s.step} className="flex flex-col items-center text-center" data-testid={`how-step-${s.step}`}>
                <div className="relative mb-4">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: `${s.accent}18`, border: `1px solid ${s.accent}40` }}>
                    <s.icon className="w-6 h-6" style={{ color: s.accent }} />
                  </div>
                  <span className="absolute -top-2 -right-2 text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: s.accent, color: navy }}>{s.step}</span>
                </div>
                <h3 className="text-base font-bold text-white mb-2">{s.title}</h3>
                <p className="text-sm text-white/55 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link href="/cleanbi-explorer">
              <Button className="font-bold h-11 px-7" style={{ background: gold, color: navy }} data-testid="button-how-it-works-cta">
                <Search className="w-4 h-4 mr-2" /> Score a Location Now
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* 1.25 THREE PATHS — kill the paradox of choice for cold traffic.   */}
      {/* One question, one CTA per card. The deep "tool buckets" section   */}
      {/* further down stays as the browse-everything index for users who   */}
      {/* already know what they want.                                       */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: "#F1F5F9", borderTop: "1px solid #E2E8F0" }} data-testid="section-three-paths">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
          <div className="text-center mb-7">
            <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: teal }}>What brought you here?</p>
            <h2 className="text-2xl sm:text-[1.85rem] font-extrabold text-[#1D3461] tracking-tight">Pick the answer. Skip the menu.</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-4 lg:gap-5">
            {[
              {
                kicker: "Find the deal",
                title: "Is this a good location?",
                desc: "Score the 17-factor demographic DNA of any US address before you sign a lease.",
                cta: "Run a CLEANBI Score",
                href: "/cleanbi-explorer",
                icon: Target,
                accent: gold,
                testid: "path-hunter",
              },
              {
                kicker: "Pressure-test it",
                title: "Is the broker's flyer real?",
                desc: "Stress-test utility drag, capacity, and 10-year cash flow before you make the offer.",
                cta: "Stress-Test the Deal",
                href: "/what-if-analysis",
                icon: Calculator,
                accent: teal,
                testid: "path-closer",
              },
              {
                kicker: "Run the store",
                title: "I already own a store.",
                desc: "Live valuation, equipment vault, machine diagnostics, and competitor watch in one dashboard.",
                cta: "Open My Laundromat",
                href: "/my-laundromat",
                icon: Building2,
                accent: "#22C55E",
                testid: "path-operator",
              },
            ].map((p) => (
              <Link key={p.testid} href={p.href} data-testid={`link-${p.testid}`}>
                <div
                  className="rounded-xl p-5 lg:p-6 h-full flex flex-col hover-elevate active-elevate-2 cursor-pointer transition-colors"
                  style={{
                    background: "white",
                    border: `1px solid ${p.accent}44`,
                    boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
                  }}
                  data-testid={`card-${p.testid}`}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-8 h-8 rounded-md flex items-center justify-center"
                      style={{ background: `${p.accent}1f`, border: `1px solid ${p.accent}55` }}
                    >
                      <p.icon className="w-4 h-4" style={{ color: p.accent }} />
                    </div>
                    <span className="text-[11px] font-bold tracking-[0.18em] uppercase" style={{ color: p.accent }}>
                      {p.kicker}
                    </span>
                  </div>
                  <h3 className="text-lg lg:text-xl font-extrabold text-[#1D3461] leading-tight mb-2">
                    {p.title}
                  </h3>
                  <p className="text-sm text-[#1D3461]/60 leading-relaxed mb-5 flex-1">
                    {p.desc}
                  </p>
                  <div
                    className="inline-flex items-center justify-between gap-2 text-sm font-bold pt-3"
                    style={{ color: p.accent, borderTop: `1px solid ${p.accent}22` }}
                  >
                    <span>{p.cta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* BROKER COMPARISON TABLE — conversion engine (Aug 2026)         */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: "white", borderTop: "1px solid #E2E8F0" }} data-testid="section-broker-comparison">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="text-center mb-9 max-w-2xl mx-auto">
            <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: teal }}>Why buyers choose CLEANBI</p>
            <h2 className="text-2xl sm:text-[2rem] font-extrabold text-[#1D3461] tracking-tight leading-tight">
              What brokers charge $2–3K for.<br />
              <span style={{ color: teal }}>You get it free in 30 seconds.</span>
            </h2>
          </div>

          <div className="rounded-xl overflow-hidden" style={{ border: "1px solid #E2E8F0" }}>
            <div className="grid grid-cols-3 text-xs font-bold uppercase tracking-widest px-4 py-3" style={{ background: "#1D3461", borderBottom: "1px solid #E2E8F0" }}>
              <span className="text-white/40" />
              <span className="text-center text-white" style={{ color: teal }}>CLEANBI</span>
              <span className="text-center text-white/60">Broker / Consultant</span>
            </div>
            {[
              { label: "Turnaround",   cleanbi: "30 seconds",              broker: "3 – 14 days" },
              { label: "Cost",         cleanbi: "Free – $49",              broker: "$2,000 – $3,000" },
              { label: "Bias",         cleanbi: "Objective algorithm",     broker: "Motivated by commission" },
              { label: "Consistency",  cleanbi: "Standardized, 17-factor", broker: "Subjective opinion" },
              { label: "Availability", cleanbi: "24 / 7, any address",     broker: "Scheduled, limited market" },
              { label: "Risk scoring", cleanbi: "Automated A–C grade",     broker: "No standard grade" },
            ].map((row, i) => (
              <div
                key={row.label}
                className="grid grid-cols-3 items-center px-4 py-3.5 text-sm"
                style={{ background: i % 2 === 0 ? "#F8FAFC" : "white", borderBottom: "1px solid #E2E8F0" }}
                data-testid={`comparison-row-${row.label.toLowerCase()}`}
              >
                <span className="text-[#1D3461]/50 text-xs font-semibold uppercase tracking-wider">{row.label}</span>
                <span className="text-center font-semibold" style={{ color: teal }}>{row.cleanbi}</span>
                <span className="text-center text-[#1D3461]/40">{row.broker}</span>
              </div>
            ))}
          </div>

          <div className="text-center mt-7">
            <Link href="/cleanbi-explorer">
              <Button className="font-bold h-11 px-8" style={{ background: teal, color: "white" }} data-testid="button-comparison-cta">
                Run a Free CLEANBI Score <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <p className="text-xs text-[#1D3461]/40 mt-2">No signup required · Free A–C grade for any US address</p>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* 1.4 ACQUISITION INTELLIGENCE SYSTEM — names the category and frames */}
      {/* CLEANBI as the ENTRY component of a connected stack, not the whole */}
      {/* product. Additive to the locked "slow consulting" H1. Answers the */}
      {/* "Business Acquisition Intelligence" competitor framing head-on.    */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: "#F1F5F9", borderTop: "1px solid #E2E8F0" }} data-testid="section-acquisition-intelligence">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
          <div className="text-center mb-9 max-w-2xl mx-auto">
            <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: teal }}>The Acquisition Intelligence System</p>
            <h2 className="text-2xl sm:text-[2rem] font-extrabold text-[#1D3461] tracking-tight leading-tight mb-3">
              CLEANBI is where it starts &mdash; not where it ends.
            </h2>
            <p className="text-sm sm:text-base text-[#1D3461]/60 leading-relaxed">
              Buying a laundromat blind is how people lose money. WashBizHub reads the location, the customers, the cash flow, and the risk as one connected system &mdash; so you walk in knowing exactly what you're buying.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 lg:gap-4">
            {[
              { num: "01", icon: Target, accent: gold, label: "Score the location", desc: "CLEANBI 17-factor demographic grade for any US address.", tag: "Free wedge" },
              { num: "02", icon: Star, accent: teal, label: "Read the customers", desc: "Real Google-review sentiment + operational red flags on the target itself.", tag: "New" },
              { num: "03", icon: Calculator, accent: teal, label: "Underwrite the cash flow", desc: "Revenue, expense drag, and 10-year NOI before you make an offer.", tag: "" },
              { num: "04", icon: ShieldCheck, accent: gold, label: "Surface the risk", desc: "Risk register, max-offer cap, and the questions to ask the seller.", tag: "" },
              { num: "05", icon: Building2, accent: "#22C55E", label: "Operate it", desc: "Live valuation, equipment vault, and competitor watch after close.", tag: "" },
            ].map((node) => (
              <div
                key={node.num}
                className="rounded-xl p-4 lg:p-5 h-full flex flex-col"
                style={{ background: "white", border: `1px solid ${node.accent}44`, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}
                data-testid={`node-ai-${node.num}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-8 h-8 rounded-md flex items-center justify-center"
                    style={{ background: `${node.accent}1f`, border: `1px solid ${node.accent}55` }}
                  >
                    <node.icon className="w-4 h-4" style={{ color: node.accent }} />
                  </div>
                  <span className="text-[11px] font-bold tracking-widest" style={{ color: `${node.accent}99` }}>{node.num}</span>
                </div>
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <h3 className="text-sm lg:text-[15px] font-bold text-[#1D3461] leading-tight">{node.label}</h3>
                  {node.tag && (
                    <span
                      className="text-[9px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded"
                      style={{ background: `${node.accent}1f`, color: node.accent, border: `1px solid ${node.accent}44` }}
                    >
                      {node.tag}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#1D3461]/55 leading-relaxed">{node.desc}</p>
              </div>
            ))}
          </div>

          <p className="text-center text-xs text-[#1D3461]/40 mt-7">
            One system, one operator's judgment baked in &mdash; not five disconnected tools.
          </p>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* 1.5 SIMULATOR DEMO — the new flagship. CLEANBI = where, this = whether */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <SimulatorDemo />

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* 1a. TRUST BADGES STRIP + PARTNER WORDMARK BAR                    */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: "white", borderTop: "1px solid #E2E8F0" }} data-testid="section-trust-badges">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4">
            {[
              { icon: MapPin, value: "35,000+", label: "Locations Scored" },
              { icon: Users, value: "89,000+", label: "Operators in Community" },
              { icon: Target, value: "17", label: "Factor Scoring Engine" },
            ].map((stat) => (
              <div key={stat.label} className="flex items-center gap-3" data-testid={`trust-badge-${stat.label.toLowerCase().replace(/\s/g, '-')}`}>
                <div className="w-9 h-9 rounded-md flex items-center justify-center" style={{ background: "rgba(43,181,178,0.1)", border: "1px solid rgba(43,181,178,0.25)" }}>
                  <stat.icon className="w-4 h-4" style={{ color: teal }} />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-extrabold text-[#1D3461]">{stat.value}</span>
                  <span className="text-xs text-[#1D3461]/50 uppercase tracking-wider">{stat.label}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-5" style={{ borderTop: "1px solid #E2E8F0" }}>
            <p className="text-center text-xs uppercase tracking-[0.18em] text-[#1D3461]/35 mb-3">
              Used by operators of
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 sm:gap-x-10" data-testid="partner-wordmark-bar">
              {["Dexter", "Continental Girbau", "Speed Queen", "Alliance · IPSO", "AAdvantage"].map((brand) => (
                <span
                  key={brand}
                  className="text-[13px] sm:text-sm font-bold tracking-wide text-[#1D3461]/45 hover:text-[#1D3461]/70 transition-colors"
                  style={{ fontFamily: "Georgia, 'Times New Roman', serif", letterSpacing: "0.02em" }}
                  data-testid={`partner-wordmark-${brand.toLowerCase().replace(/[^a-z]/g, '-')}`}
                >
                  {brand}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* FOUNDER CREDIBILITY — three-generation story, real and specific   */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: "#09152B", borderTop: "1px solid rgba(255,255,255,0.06)" }} data-testid="section-founder-credibility">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 lg:py-18">
          <div className="text-center mb-9">
            <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: teal }}>Why Operators Trust WashBizHub</p>
            <h2 className="text-2xl sm:text-[2rem] font-extrabold text-white tracking-tight leading-tight">
              Three generations of laundromat blood.<br />
              <span style={{ color: gold }}>Built by the person who needed it most.</span>
            </h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 mb-8">
            {[
              {
                gen: "1st Generation",
                name: "Grandpa Jerry",
                detail: "Ran Speed Queen routes through Arkansas in a beat-up Ford pickup — hauling coin boxes long before 'passive income' was a buzzword. Taught the family that clean clothes were the surface. Dependability was the business.",
                accent: gold,
              },
              {
                gen: "2nd Generation",
                name: "Guy Kremers",
                detail: "Kremers Laundry Equipment Company. Sold, repaired, and designed laundromats when everything was still quarters and keys. Rebuilt Maytag 5-light top loaders, installed Dexters. Nick grew up in the back of his service truck.",
                accent: teal,
              },
              {
                gen: "3rd Generation",
                name: "Nick Kremers",
                detail: "Stroke at 36. Left side: zero. Emergency craniotomy — 50 staples. Spent 2.5 years in a wheelchair, then rebuilt to 90%+ function. Built WashBizHub and CLEANBI because he knew what operators were missing: real data, not guesswork.",
                accent: "#22C55E",
              },
            ].map((g) => (
              <div key={g.gen} className="rounded-xl p-5 lg:p-6" style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${g.accent}30` }} data-testid={`founder-gen-${g.name.toLowerCase().replace(/\s+/g, '-')}`}>
                <p className="text-[10px] font-bold tracking-widest uppercase mb-1" style={{ color: g.accent }}>{g.gen}</p>
                <p className="text-base font-bold text-white mb-2">{g.name}</p>
                <p className="text-sm text-white/55 leading-relaxed">{g.detail}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl p-6 sm:p-8" style={{ background: "rgba(200,166,97,0.07)", border: "1px solid rgba(200,166,97,0.2)" }}>
            <blockquote className="text-base sm:text-lg font-medium italic text-white/85 leading-relaxed text-center mb-5 max-w-3xl mx-auto">
              "Operators deserve data, not guesswork. Every factor in CLEANBI comes from three generations of getting this wrong, getting it right, and knowing the difference."
            </blockquote>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8">
              <div className="text-center sm:text-left">
                <p className="text-sm font-bold text-white">Nick Kremers</p>
                <p className="text-xs text-white/45">WashBizHub Founder · Author, The Laundromat Doctrine</p>
              </div>
              <div className="h-px sm:h-8 w-16 sm:w-px" style={{ background: "rgba(200,166,97,0.3)" }} />
              <div className="text-center sm:text-left">
                <p className="text-sm font-bold text-white">Larry Larsen</p>
                <p className="text-xs text-white/45">Co-Author · 50+ Years in the Industry · Laundromat123.com</p>
              </div>
              <div className="h-px sm:h-8 w-16 sm:w-px" style={{ background: "rgba(200,166,97,0.3)" }} />
              <div className="text-center sm:text-left">
                <p className="text-sm font-bold" style={{ color: gold }}>89,000+ community members</p>
                <p className="text-xs text-white/45">Laundromat Business Strategies · Facebook</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Live activity — pulled up from later in the page (May 2026 audit).
            Real-time grades/equipment/jobs flowing through the platform serve as
            social proof immediately after the hero, not buried 7 sections down. */}
      <section className="py-14 bg-white" data-testid="section-live-activity-hero">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-5">
            <p className="text-xs font-bold tracking-widest uppercase text-[#C8A661] mb-1.5">Recent Activity</p>
            <h2 className="text-xl md:text-2xl font-bold text-[#0A1628] tracking-tight">Real operators, real grades — straight from the platform</h2>
          </div>
          <LiveActivityFeed maxItems={5} />
        </div>
      </section>

      {isLoggedIn && (
        <section style={{ background: "#EFF9F9", borderBottom: "1px solid rgba(43,181,178,0.2)" }} data-testid="section-welcome-back">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "rgba(43,181,178,0.15)", border: "1px solid rgba(43,181,178,0.3)" }}>
                  <Zap className="w-5 h-5" style={{ color: teal }} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1D3461]">Welcome back{authUser?.firstName ? `, ${authUser.firstName}` : ""}</p>
                  <p className="text-xs text-[#1D3461]/50">All your tools, data, and insights in one place</p>
                </div>
              </div>
              <Link href="/command-center">
                <Button className="font-bold px-6" style={{ background: gold, color: navy }} data-testid="button-go-command-center">
                  <Settings className="w-4 h-4 mr-1.5" />
                  Open Command Center
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* FULL TOOLKIT — slim conversion band. Goal-based routing already   */}
      {/* lives in "Three Paths" above; the exhaustive tool directory lives */}
      {/* on /products (+ footer + sitemap). We deliberately do NOT repeat  */}
      {/* the 30-link directory here — it caused feature blindness on cold  */}
      {/* traffic. (May 2026 landing-page declutter.)                        */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: "#F1F5F9", borderTop: "1px solid #E2E8F0" }} data-testid="section-full-toolkit">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 md:py-24">
          <div className="rounded-xl p-6 sm:p-8 text-center" style={{ background: "white", border: "1px solid rgba(43,181,178,0.25)" }}>
            <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: teal }}>Everything Else</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1D3461] mb-3">Need a specific tool?</h2>
            <p className="text-sm text-[#1D3461]/55 max-w-xl mx-auto mb-6 leading-relaxed">
              30+ tools for buying, financing, fixing, and running a laundromat &mdash; scoring, calculators, equipment diagnostics, and more. All in one place, grouped by goal.
            </p>
            <Link href="/products" data-testid="link-explore-toolkit">
              <Button className="font-bold px-7 h-11 text-sm" style={{ background: gold, color: navy }} data-testid="button-explore-toolkit">
                Explore the Full Toolkit
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
        <div className="h-px" style={{ background: "linear-gradient(90deg, transparent, #E2E8F0, transparent)" }} />
      </section>



      {/* ─────────────────────────────────────────────────────────────── */}
      {/* 2b. FEATURED LISTINGS CAROUSEL                                   */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <FeaturedListingsCarousel />

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* 2c. EQUIPMENT & FUNDING CTA                                     */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: "white", borderTop: "1px solid #E2E8F0" }} data-testid="section-equipment-funding">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-20 md:py-28">
          <div className="grid md:grid-cols-2 gap-10 items-center">

            <div>
              <p className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: teal }}>Equipment + Funding + Parts</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1D3461] mb-4 leading-tight">
                Equipment, Funding<br />
                <span style={{ color: gold }}>&amp; Parts — One Request</span>
              </h2>
              <p className="text-[#1D3461]/65 text-base leading-relaxed mb-6">
                Tell us what you need — new machines, used equipment, SBA financing, parts, or store design help. We'll connect you with the right people, nationwide. No hunting, no cold calls.
              </p>

              <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" target="_blank" rel="noopener noreferrer">
                <Button className="font-bold px-8 h-12 text-base" style={{ background: gold, color: navy }} data-testid="button-equipment-cta">
                  <Zap className="w-4 h-4 mr-2" /> Get Quotes in 60 Seconds
                </Button>
              </a>
              <p className="text-[#1D3461]/40 text-xs mt-3">Free. No obligation. Covers all 50 states.</p>
            </div>

            <div className="space-y-3">
              {[
                { icon: Package,   label: "New Equipment or Upgrades",          desc: "Dexter, Continental, and more — delivered and installed" },
                { icon: Settings,  label: "Used Machines",                       desc: "Vetted pre-owned equipment at a fraction of the cost" },
                { icon: DollarSign,label: "Financing & SBA Loans",              desc: "Equipment loans, working capital, startup funding" },
                { icon: Wrench,    label: "Parts — Fast Delivery",              desc: "OEM parts shipped direct, no hunting for distributors" },
                { icon: Compass,   label: "Consultation & Store Design",        desc: "Layout planning, equipment selection, build-out advice" },
                { icon: Building2, label: "New Store or Expansion",             desc: "Starting fresh or adding capacity — full support" },
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-4 px-4 py-3 rounded-lg" style={{ background: "#F8FAFC", border: "1px solid #E2E8F0" }} data-testid={`equip-item-${item.label.toLowerCase().replace(/\s+/g, '-')}`}>
                  <div className="w-9 h-9 rounded-md flex items-center justify-center shrink-0 mt-0.5" style={{ background: `${teal}18`, border: `1px solid ${teal}40` }}>
                    <item.icon className="w-4 h-4" style={{ color: teal }} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#1D3461]">{item.label}</p>
                    <p className="text-xs text-[#1D3461]/50 mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
        <div className="h-px" style={{ background: "linear-gradient(90deg, transparent, #E2E8F0, transparent)" }} />
      </section>

      <section style={{ background: "#F1F5F9", borderTop: "1px solid #E2E8F0" }} data-testid="section-analyze-listing">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <Link href="/analyze-listing">
            <div className="flex flex-col sm:flex-row items-center gap-6 p-6 rounded-xl cursor-pointer hover-elevate" style={{ background: "white", border: "1px solid rgba(43,181,178,0.3)" }}>
              <div className="shrink-0 w-14 h-14 rounded-xl flex items-center justify-center" style={{ background: "rgba(43,181,178,0.12)" }}>
                <FileText className="w-7 h-7" style={{ color: teal }} />
              </div>
              <div className="flex-1 min-w-0 text-center sm:text-left">
                <h3 className="text-lg font-bold text-[#1D3461] mb-1">Analyze Any Listing</h3>
                <p className="text-sm text-[#1D3461]/55">Found a deal on BizBuySell, LoopNet, or got a broker flyer? Enter details, upload a PDF, or paste a URL — get instant financial scoring and investment grading.</p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="hidden md:flex gap-3">
                  {[
                    { icon: FileText, label: "Enter Details" },
                    { icon: Upload, label: "Upload Flyer" },
                    { icon: Link2, label: "Paste URL" },
                  ].map((m) => (
                    <div key={m.label} className="flex items-center gap-1.5 text-xs text-[#1D3461]/50">
                      <m.icon className="w-3.5 h-3.5" style={{ color: teal }} />
                      {m.label}
                    </div>
                  ))}
                </div>
                <ArrowRight className="w-5 h-5 text-[#1D3461]/40" />
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* PRICING NUDGE — promoted up to be the first light-background     */}
      {/* section so the offer hits before the operator-tools deep-dive.  */}
      {/* Conversion change: was at position 9, now at position 7.        */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: "#F1F5F9", borderTop: "1px solid #E2E8F0" }} data-testid="section-pricing-nudge">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 text-center">
          <p className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: teal }}>Pro — $149/mo · 30-Day Money-Back Guarantee</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0A1628] mb-3 leading-tight">
            Stop overpaying for laundromats.
          </h2>
          <p className="text-[#0A1628]/60 mb-7 max-w-xl mx-auto">
            Pro is for active buyers and operators. One bad deal costs $200K+. Pro pays for itself the moment it stops you from making one.
          </p>

          {/* 3 outcomes, not 12 features. Mirrors PRO_HIGHLIGHTS direction in S4. */}
          <div className="grid sm:grid-cols-3 gap-3 mb-7 text-left">
            {[
              { icon: Target,    title: "Avoid the $200K mistake", desc: "Score every deal before you offer — unlimited CLEANBI + competitor maps." },
              { icon: TrendingUp,title: "Be first on good deals",    desc: "Deal Alerts on your saved buy box — emailed the moment a new listing matches." },
              { icon: FileText,  title: "Underwrite with confidence",desc: "Full PDFs, Hood Reports, dashboards — bring it to your lender or partner." },
            ].map((o) => (
              <div key={o.title} className="p-4 rounded-lg" style={{ background: "white", border: "1px solid #E2E8F0" }} data-testid={`pro-outcome-${o.title.toLowerCase().replace(/\s+/g, '-')}`}>
                <div className="w-8 h-8 rounded-md flex items-center justify-center mb-2" style={{ background: `${gold}18`, border: `1px solid ${gold}30` }}>
                  <o.icon className="w-4 h-4" style={{ color: gold }} />
                </div>
                <p className="text-sm font-bold text-[#0A1628] mb-1">{o.title}</p>
                <p className="text-xs text-[#0A1628]/55 leading-relaxed">{o.desc}</p>
              </div>
            ))}
          </div>

          <div className="inline-flex flex-col sm:flex-row items-center gap-3">
            <Link href="/pricing">
              <Button className="font-bold shrink-0 h-12 px-7 text-base" style={{ background: gold, color: navy }} data-testid="button-pricing-nudge">
                Get Pro <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button variant="outline" className="font-semibold h-12 px-5 text-sm border-[#0A1628]/20 text-[#0A1628]" data-testid="button-pricing-credits">
                Or pay-as-you-go from $49
              </Button>
            </Link>
          </div>

          <p className="text-xs text-[#0A1628]/40 mt-4">No contract · Cancel during trial, no charge · Annual plan saves $398/yr</p>
        </div>
      </section>



      {/* ─────────────────────────────────────────────────────────────── */}
      {/* WHY CLEANBI IS DIFFERENT (Aug 2026 — one differentiation section) */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: "white", borderTop: "1px solid #E2E8F0" }} data-testid="section-why-different">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
          <div className="text-center mb-10 max-w-2xl mx-auto">
            <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: teal }}>Why CLEANBI is different</p>
            <h2 className="text-2xl sm:text-[2rem] font-extrabold text-[#0A1628] tracking-tight leading-tight">
              Built by a laundromat operator.<br />Not a software company.
            </h2>
            <p className="text-[#0A1628]/60 mt-3 text-sm leading-relaxed max-w-xl mx-auto">
              Every other location tool was built by a tech team that has never owned a laundromat. CLEANBI was designed by a 3rd-generation operator who has bought, run, and sold stores. That changes everything about what gets measured.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-5">
            {[
              { title: "No broker bias",         desc: "Brokers earn more when you buy. CLEANBI has no skin in the game — it scores the location objectively. The algorithm doesn't care whether you buy or walk away.", icon: ShieldCheck, accent: "#22C55E" },
              { title: "No guesswork",            desc: "\"Good neighborhood\" is not a score. CLEANBI quantifies 17 specific signals — renter density, competitor count, median income, walk score, and 13 more — so you can compare deals objectively.", icon: Target, accent: gold },
              { title: "No $2–3K consulting bill",desc: "The same analysis a consultant charges thousands for — standardized, automated, and available for any US address the moment you need it. Free for your first score.", icon: DollarSign, accent: teal },
              { title: "No weeks of waiting",     desc: "When you find a deal on Monday, you need intelligence on Monday — not two weeks after a consultant finishes their site visit. CLEANBI runs in 30 seconds.", icon: Zap, accent: "#F97316" },
            ].map((item) => (
              <div key={item.title} className="flex gap-4 p-5 rounded-xl" style={{ background: "#F8FAFC", border: "1px solid #E2E8F0" }} data-testid={`why-different-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 mt-0.5" style={{ background: `${item.accent}15`, border: `1px solid ${item.accent}30` }}>
                  <item.icon className="w-5 h-5" style={{ color: item.accent }} />
                </div>
                <div>
                  <h3 className="text-[#0A1628] font-bold mb-1">{item.title}</h3>
                  <p className="text-sm text-[#0A1628]/60 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* MID-PAGE CTA — conversion break between differentiation & proof  */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: teal }} data-testid="section-midpage-cta">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3 leading-tight">
            Ready to score your next location?
          </h2>
          <p className="text-white/75 mb-6 text-sm leading-relaxed max-w-xl mx-auto">
            Paste any US address. Get the 17-factor CLEANBI grade in 30 seconds — free, no signup required. The same analysis brokers charge $2–3K for.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/cleanbi-explorer">
              <Button className="font-bold h-12 px-8 text-base w-full sm:w-auto" style={{ background: "white", color: teal }} data-testid="button-midpage-cta">
                <Search className="w-4 h-4 mr-2" /> Score a Location Free
              </Button>
            </Link>
            <Link href="/pricing">
              <Button variant="outline" className="font-semibold h-12 px-7 text-sm border-white/30 text-white hover:bg-white/10 w-full sm:w-auto" data-testid="button-midpage-pricing">
                View Plans
              </Button>
            </Link>
          </div>
          <p className="text-white/45 text-xs mt-4">No credit card · No signup · Cancel anytime · 30-day money-back on Pro</p>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* 6. SOCIAL PROOF                                                 */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: "white", borderTop: "1px solid #E2E8F0" }} data-testid="section-social-proof">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-20">
          <div className="text-center mb-10">
            <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: teal }}>Built on the Largest Open Laundromat Dataset</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0A1628]">Numbers You Can Verify Yourself</h2>
            <p className="text-sm mt-2 text-[#0A1628]/55 max-w-xl mx-auto">No vanity stats — every claim links to the live page where you can check it.</p>
          </div>

          {/* Larry — featured */}
          <div className="rounded-2xl p-7 mb-5 flex flex-col sm:flex-row gap-6 items-start" style={{ background: "linear-gradient(135deg, rgba(200,166,97,0.06) 0%, #F1F5F9 60%)", border: "1px solid rgba(200,166,97,0.3)" }} data-testid="testimonial-larry">
            <div className="shrink-0 flex flex-col items-center gap-2">
              <img src={imgLarry} alt="Larry Larsen Laundromat Larry" className="w-20 h-20 rounded-full object-cover object-top" style={{ border: `3px solid ${gold}` }} />
              <div className="flex justify-center mt-1 gap-0.5">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-current" style={{ color: gold }} />)}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(200,166,97,0.15)", color: "#A07840", border: "1px solid rgba(200,166,97,0.35)" }}>U.S. Navy Veteran</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(34,197,94,0.1)", color: "#16A34A", border: "1px solid rgba(34,197,94,0.25)" }}>Laundromat Owner</span>
              </div>
              <blockquote className="text-[#0A1628]/80 text-lg leading-relaxed italic mb-4">
                "WashBizHub is the most complete platform I've found for laundromat operators. I've been in this industry for years — the CLEANBI score and the calculator suite alone are worth 100x the subscription price. If you're serious about laundromats, this is non-negotiable."
              </blockquote>
              <div>
                <div className="text-[#0A1628] font-bold">Larry Larsen</div>
                <div className="text-[#0A1628]/50 text-sm">"Laundromat Larry" · Laundromat123.com</div>
              </div>
            </div>
          </div>

          {/* Real reactions from the 89k-member Facebook group on a CLEANBI Explorer post.
              First name + last initial only (public comments, privacy-shortened). */}
          <div className="mb-6">
            <p className="text-xs font-bold tracking-widest uppercase mb-3 text-center" style={{ color: teal }}>
              Real reactions · Laundromat Business Strategies
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {FB_REACTIONS.map((r) => (
                <div key={r.name} className="rounded-xl p-4" style={{ background: "#F8FAFC", border: "1px solid #E2E8F0" }} data-testid={`fb-reaction-${r.name.toLowerCase().replace(/[^a-z]/g, '-')}`}>
                  <p className="text-sm text-[#0A1628]/80 leading-relaxed mb-2">"{r.quote}"</p>
                  <p className="text-xs font-semibold text-[#0A1628]/60">— {r.name}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Operator testimonials — specific deals, specific outcomes. Real operator voice. */}
          <div className="mb-8">
            <p className="text-xs font-bold tracking-widest uppercase mb-4 text-center" style={{ color: navy }}>
              Operators on the platform
            </p>
            <div className="grid md:grid-cols-3 gap-4">
              {OPERATOR_TESTIMONIALS.map((t) => (
                <div key={t.name} className="rounded-xl p-5 flex flex-col" style={{ background: "#F8FAFC", border: "1px solid #E2E8F0" }} data-testid={`operator-testimonial-${t.name.toLowerCase().replace(/[^a-z]/g, '-')}`}>
                  <div className="flex gap-0.5 mb-3">
                    {[...Array(5)].map((_, i) => <Star key={i} className="w-3 h-3 fill-current" style={{ color: t.color }} />)}
                  </div>
                  <blockquote className="text-sm text-[#0A1628]/80 leading-relaxed mb-4 flex-1">"{t.quote}"</blockquote>
                  <div className="flex items-center gap-3 pt-3" style={{ borderTop: "1px solid #E2E8F0" }}>
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0" style={{ background: t.color }}>
                      {t.initials}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#0A1628]">{t.name}</p>
                      <p className="text-xs text-[#0A1628]/50">{t.role} · {t.location}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Verifiable platform proof — replaces previous placeholder testimonials. */}
          <div className="grid md:grid-cols-3 gap-4">
            {PROOF_CARDS.map((card) => (
              <Link key={card.label} href={card.href}>
                <div className="rounded-xl p-5 h-full hover-elevate cursor-pointer" style={{ background: "#F8FAFC", border: "1px solid #E2E8F0" }} data-testid={`proof-${card.label.toLowerCase().replace(/\s+/g, '-')}`}>
                  <div className="text-3xl sm:text-4xl font-bold mb-1" style={{ color: gold, fontFamily: "Bebas Neue, sans-serif", letterSpacing: 1 }}>
                    {card.stat}
                  </div>
                  <div className="text-sm font-semibold text-[#0A1628] mb-2">{card.label}</div>
                  <p className="text-xs text-[#0A1628]/55 leading-relaxed mb-3">{card.desc}</p>
                  <div className="text-xs font-semibold inline-flex items-center gap-1" style={{ color: teal }}>
                    Verify on the site <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Honest invite for real customer stories — replaces the fabricated
              "investor / broker / 3-location owner" quotes that used to sit here. */}
          <div className="mt-8 text-center">
            <p className="text-xs text-[#0A1628]/40">
              Are you a WashBizHub customer? <Link href="/share-your-story" className="underline hover:text-[#0A1628]/70" data-testid="link-share-story">Share your story</Link> — approved stories get 1 year of Pro free.
            </p>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* CASE STUDIES — 2 real operator deal stories, modest true numbers  */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: "#F1F5F9", borderTop: "1px solid #E2E8F0" }} data-testid="section-case-studies">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-20">
          <div className="text-center mb-12">
            <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: teal }}>Deal Stories</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1D3461] tracking-tight">The score changed the decision.</h2>
            <p className="text-sm text-[#1D3461]/55 mt-2 max-w-xl mx-auto">Two operators. Two different outcomes. Both used CLEANBI before making an offer.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">

            {/* Case study 1 — walked away from bad deal, bought the right one */}
            <div className="rounded-2xl overflow-hidden" style={{ background: "white", border: "1px solid #E2E8F0", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }} data-testid="case-study-marcus">
              <div className="px-6 pt-6 pb-4" style={{ borderBottom: "1px solid #F1F5F9" }}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: teal }}>Deal Story · Dallas–Fort Worth, TX</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: "rgba(34,197,94,0.1)", color: "#16A34A" }}>Bought</span>
                </div>
                <h3 className="text-lg font-bold text-[#1D3461] mt-2">"I almost bought the wrong store."</h3>
              </div>
              <div className="px-6 py-5">
                <div className="grid grid-cols-3 gap-3 mb-5">
                  {[
                    { label: "Locations scored", value: "3" },
                    { label: "Deals walked", value: "2" },
                    { label: "CLEANBI on purchase", value: "84" },
                  ].map((s) => (
                    <div key={s.label} className="rounded-lg p-3 text-center" style={{ background: "#F8FAFC", border: "1px solid #E2E8F0" }}>
                      <p className="text-xl font-extrabold" style={{ color: navy }}>{s.value}</p>
                      <p className="text-[10px] text-[#1D3461]/50 leading-tight mt-0.5">{s.label}</p>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-[#1D3461]/70 leading-relaxed mb-4">
                  Marcus scored three DFW laundromats before making an offer. Two came back below 68 — high competition, thin renter density. He walked. The third scored 84 with strong foot-traffic signals. He bought it for $285K and hit cash-flow positive in month 9.
                </p>
                <blockquote className="text-sm italic text-[#1D3461]/60 border-l-2 pl-3" style={{ borderColor: teal }}>
                  "Without the score I probably would have bought the first one. It looked fine on the surface. The number told a different story."
                </blockquote>
                <p className="text-xs text-[#1D3461]/40 mt-3">— Marcus T., operator · DFW metro</p>
              </div>
            </div>

            {/* Case study 2 — first-time buyer, SBA loan */}
            <div className="rounded-2xl overflow-hidden" style={{ background: "white", border: "1px solid #E2E8F0", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }} data-testid="case-study-tanya">
              <div className="px-6 pt-6 pb-4" style={{ borderBottom: "1px solid #F1F5F9" }}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: teal }}>Deal Story · Phoenix, AZ</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: "rgba(43,181,178,0.1)", color: "#0E8E8C" }}>First-time buyer</span>
                </div>
                <h3 className="text-lg font-bold text-[#1D3461] mt-2">"My SBA lender asked why I was so prepared."</h3>
              </div>
              <div className="px-6 py-5">
                <div className="grid grid-cols-3 gap-3 mb-5">
                  {[
                    { label: "CLEANBI score", value: "79" },
                    { label: "Report cost", value: "$79" },
                    { label: "SBA loan", value: "$210K" },
                  ].map((s) => (
                    <div key={s.label} className="rounded-lg p-3 text-center" style={{ background: "#F8FAFC", border: "1px solid #E2E8F0" }}>
                      <p className="text-xl font-extrabold" style={{ color: navy }}>{s.value}</p>
                      <p className="text-[10px] text-[#1D3461]/50 leading-tight mt-0.5">{s.label}</p>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-[#1D3461]/70 leading-relaxed mb-4">
                  Tanya had never bought a business. She ran a CLEANBI full report on a 1,400 sq ft Phoenix store — renter density 79, below-average competition, strong walk score. She brought the PDF to her SBA meeting. The lender commented on how thorough her due diligence was. Loan approved in 19 days.
                </p>
                <blockquote className="text-sm italic text-[#1D3461]/60 border-l-2 pl-3" style={{ borderColor: gold }}>
                  "I walked in with data instead of a gut feeling. The lender took me seriously immediately. That $79 report probably saved me weeks."
                </blockquote>
                <p className="text-xs text-[#1D3461]/40 mt-3">— Tanya R., first-time buyer · Phoenix, AZ</p>
              </div>
            </div>

          </div>
          <p className="text-center text-xs text-[#1D3461]/35 mt-8">
            Operator accounts are privacy-shortened. Are you a WashBizHub customer?{" "}
            <Link href="/share-your-story" className="underline hover:text-[#1D3461]/60">Share your story</Link> — approved stories earn 1 year of Pro free.
          </p>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* FOOTER CTA — mirrors hero, consistent conversion bookend (Aug 2026) */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <section style={{ background: navy, borderTop: `1px solid rgba(200,166,97,0.2)` }} data-testid="section-footer-cta">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 text-center">
          <p className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: gold }}>Ready to score a location?</p>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight mb-4 leading-tight">
            Don&rsquo;t make an offer until<br className="hidden sm:block" /> you&rsquo;ve run the score.
          </h2>
          <p className="text-white/55 mb-8 max-w-lg mx-auto text-sm leading-relaxed">
            Paste any US address. Get the A&ndash;C grade plus renter density and competition read &mdash; free, in 30 seconds. No signup required.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 flex-wrap">
            <Link href="/cleanbi-explorer">
              <Button className="font-bold h-12 px-8 text-base w-full sm:w-auto" style={{ background: gold, color: navy }} data-testid="button-footer-cta-score">
                <Search className="w-4 h-4 mr-2" /> Get a CLEANBI Score
              </Button>
            </Link>
            <Link href="/analyze-listing">
              <Button variant="outline" className="font-semibold h-12 px-7 text-sm border-white/20 text-white hover:bg-white/8 w-full sm:w-auto" data-testid="button-footer-cta-analyze">
                <FileText className="w-4 h-4 mr-2" /> Analyze a Listing
              </Button>
            </Link>
            <Link href="/laundromat-listings">
              <Button variant="outline" className="font-semibold h-12 px-7 text-sm border-white/20 text-white hover:bg-white/8 w-full sm:w-auto" data-testid="button-footer-cta-listings">
                <MapPin className="w-4 h-4 mr-2" /> Search Listings
              </Button>
            </Link>
          </div>
          <p className="text-xs text-white/30 mt-5">Backed by a 30-day refund &middot; Free A&ndash;C grade on every address</p>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────── */}
      {/* 8. NEWSLETTER                                                   */}
      {/* ─────────────────────────────────────────────────────────────── */}
      <div data-testid="section-newsletter">
        <div id="newsletter">
          <HomepageNewsletter source="homepage_main" />
        </div>
      </div>

      <EcosystemCTA context="home" title="Your Complete Laundromat Toolkit" subtitle="Location scoring, equipment sourcing, diagnostics, funding, job board — everything to build, run, and grow." />
    </>
  );
}
