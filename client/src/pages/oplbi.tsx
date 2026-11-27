import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { GuaranteeBadge } from "@/components/GuaranteeBadge";
import {
  ArrowRight, CheckCircle2, AlertTriangle, Calculator, Lock,
  Building2, Stethoscope, Factory, Shield, TrendingUp, Users, FileCheck,
} from "lucide-react";

type Tier = "scoping" | "valuation" | "lender_pack";

const TIERS: Array<{
  id: Tier; name: string; price: number; tagline: string; turnaround: string;
  bullets: string[]; cta: string; highlight: boolean;
}> = [
  {
    id: "scoping", name: "Scoping Memo + Call", price: 499,
    tagline: "30-min call + 8-page memo", turnaround: "5 business days",
    bullets: [
      "30-minute call with a third-gen plant operator",
      "8-page memo: operator + market read",
      "Ballpark comp-multiple range for your segment",
      "Top three KPIs that will move your number",
      "Recommendation: stay scoping, go full valuation, or walk",
    ],
    cta: "Start Scoping", highlight: false,
  },
  {
    id: "valuation", name: "Full Plant Valuation", price: 2500,
    tagline: "Investment-grade · 25 pages", turnaround: "7-10 business days",
    bullets: [
      "OPL_PACK 12-factor score (TRSA + EnergyStar benchmarked)",
      "5-yr DCF + 9-cell sensitivity grid",
      "Comp multiples: BizBuySell + Pratt's + segment-specific",
      "HLAC / TRSA HC gap analysis — 7 gates, $ + weeks each",
      "Equipment ITV line-by-line against 100+ models / 33 brands (Milnor, Kannegiesser, Jensen, Lavatec, Lapauw, Braun, Miele Pro, Passat, Continental Girbau + more)",
      "Customer-concentration drag (we don't hide the haircut)",
      "Recommended max-offer cap + walk-away price",
      "Methodology footnoted to TRSA / HLAC / IRS Pub 946 / OEM literature — deposition- and lender-ready",
    ],
    cta: "Order Full Valuation", highlight: true,
  },
  {
    id: "lender_pack", name: "SBA Lender-Grade Pack", price: 5000,
    tagline: "Bank-ready 7(a) packet", turnaround: "10-14 business days",
    bullets: [
      "Everything in the Full Valuation",
      "SBA 7(a) packet in lender-formatted layout",
      "Signed equipment collateral schedule",
      "5-yr proforma + DSCR walk-through",
      "Sources & uses table, sponsor bio template",
      "Lender cover memo + 60-min Q&A call",
    ],
    cta: "Order Lender Pack", highlight: false,
  },
];

const SEGMENTS = [
  { icon: Building2, label: "Hospitality", note: "Hotels, resorts, casinos" },
  { icon: Stethoscope, label: "Healthcare", note: "Hospitals, surgery, LTC" },
  { icon: Factory, label: "Industrial", note: "Linen, uniform, F&B" },
  { icon: Shield, label: "Specialty", note: "Correctional, fire/EMS, military" },
];

// What every other valuation gets wrong — written from real plant-floor experience.
const FAILURE_MODES = [
  {
    wrong: "Applying a 3.5× retail laundromat multiple to an OPL plant.",
    right: "OPL multiples are segment-specific. Healthcare with HLAC trades 4.5-6.0× EBITDA. Industrial linen trades 3.5-5.0×. Hospitality contract laundry trades 3.0-4.5×. We use real comp transactions, not a generic blended number.",
  },
  {
    wrong: 'Treating "the hospital" as one diversified customer.',
    right: "If the top customer is 38% of revenue, the multiple gets a -0.5× to -1.2× haircut whether the seller likes it or not. SBA underwriters want assignability and three-plus years remaining on the master service agreement, in writing. We document it.",
  },
  {
    wrong: "Ignoring HLAC / TRSA Hygienically Clean Healthcare status.",
    right: "Without accreditation a plant can't even bid most healthcare RFPs. We grade against the seven HLAC gates (soiled/clean separation, microbial sampling, wash validation, PPE, cart sanitization, QMS, steam) and price the remediation in dollars and weeks.",
  },
  {
    wrong: 'Trusting the seller\'s "PPOH" number with no time-and-motion check.',
    right: "TRSA target is 115-160+ pounds per operator hour. Most sellers quote what their best week looked like in 2022. We calculate from total payroll hours ÷ total processed pounds, then sanity-check against staffing schedules and washer cycle times.",
  },
  {
    wrong: 'Using "replacement-new" equipment value as the floor.',
    right: "Equipment in-place value is straight-line depreciated against published OEM useful-life standards (Milnor 12 yr, Kannegiesser tunnels 15 yr, ironers 15 yr, dryers 12 yr). Rebuilt machines reset 60%. We line-item every washer-extractor, tunnel module, dryer pass, ironer roll, folder lane.",
  },
  {
    wrong: "Treating reject/rewash as a maintenance issue.",
    right: "Every point above 2% silently doubles labor + chemistry + utilities on the affected loads. A plant running 4% reject rate is leaking $40-80K per million pounds processed. That comes off EBITDA before any multiple is applied.",
  },
];

const TRUST_BAND = [
  { label: "TRSA-aligned", note: "Productivity benchmarks from TRSA Industry Productivity Report 2025" },
  { label: "HLAC + CDC", note: "Healthcare gap gates per HLAC + CDC laundry guidelines" },
  { label: "EnergyStar", note: "Water + energy benchmarks from EnergyStar 2024 commercial laundry data" },
  { label: "BizBuySell + Pratt's", note: "Comparable transaction multiples from real M&A databases" },
];

export default function OplbiLanding() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [preparedFor, setPreparedFor] = useState("");
  const [busyTier, setBusyTier] = useState<Tier | null>(null);

  const checkoutMut = useMutation({
    mutationFn: async (tier: Tier) => {
      if (!email || !email.includes("@")) {
        throw new Error("Enter a valid email above the pricing cards first.");
      }
      const res = await apiRequest("POST", "/api/opl-valuation/checkout", {
        tier, email, preparedFor: preparedFor || undefined,
      });
      return res.json() as Promise<{ url: string }>;
    },
    onSuccess: (data) => { if (data?.url) window.location.href = data.url; },
    onError: (err: any) => {
      toast({ title: "Could not start checkout", description: err?.message || "Please try again", variant: "destructive" });
      setBusyTier(null);
    },
  });

  const startCheckout = (tier: Tier) => {
    setBusyTier(tier);
    checkoutMut.mutate(tier);
  };

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>OPL BI — Commercial Laundry Plant Valuation, $499 to $5,000 | WashBizHub</title>
        <meta name="description" content="Investment-grade valuations for commercial / OPL / healthcare / hospitality / industrial laundry plants. $499 scoping memo, $2,500 full valuation with HLAC gap analysis + DCF + comps + equipment ITV, $5,000 SBA lender-grade pack. Real benchmarks. No retail multiples slapped on a plant." />
        <meta property="og:title" content="OPL BI — Commercial Laundry Plant Valuation" />
        <meta property="og:description" content="Three-tier valuation ladder for hospitality, healthcare, and industrial OPL plants. OPL_PACK 12-factor + DCF + HLAC + equipment ITV. Built by a third-gen operator." />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://washbizhub.com/oplbi" />
        <script type="application/ld+json">{JSON.stringify({
          "@context":"https://schema.org","@type":"Service",
          "serviceType":"On-Premise Laundry Business Valuation",
          "provider":{"@type":"Organization","name":"WashBizHub OPL BI","url":"https://washbizhub.com/oplbi"},
          "areaServed":"United States",
          "offers":[
            {"@type":"Offer","name":"OPL Scoping Memo + Call","price":"499","priceCurrency":"USD"},
            {"@type":"Offer","name":"Full OPL Plant Valuation","price":"2500","priceCurrency":"USD"},
            {"@type":"Offer","name":"OPL SBA Lender-Grade Pack","price":"5000","priceCurrency":"USD"},
          ],
        })}</script>
      </Helmet>

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#0A1628] text-white">
        <div className="absolute inset-0 opacity-20" style={{backgroundImage:"radial-gradient(circle at 20% 30%, #C8A661 0%, transparent 40%), radial-gradient(circle at 80% 70%, #C8A661 0%, transparent 30%)"}} />
        <div className="container mx-auto max-w-6xl px-4 py-20 relative">
          <Badge className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661] mb-4" data-testid="badge-oplbi-tagline">OPL BI · COMMERCIAL LAUNDRY INTELLIGENCE</Badge>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 leading-tight" data-testid="text-oplbi-hero-headline">
            Commercial &amp; OPL plant<br/>
            <span className="text-[#C8A661]">valuations that survive a lender Q&amp;A.</span>
          </h1>
          <p className="text-lg md:text-xl text-white/80 max-w-3xl mb-3" data-testid="text-oplbi-hero-sub">
            Built by a third-generation laundromat family that has stood next to Milnor CBW tunnels, Kannegiesser PowerTrans aisles, and Chicago Edge ironers — not by a generalist business broker who has never run a soil-sort line.
          </p>
          <p className="text-base text-white/70 max-w-3xl mb-8">
            $2,500 anchor for an investment-grade plant valuation. No retainer, no $25K boutique invoice, no retail laundromat multiples slapped on a hospital linen plant.
          </p>
          <div className="flex flex-wrap gap-3 mb-8">
            <a href="#pricing" className="inline-flex"><Button size="lg" className="bg-[#C8A661] text-[#0A1628] hover:bg-[#b59550]" data-testid="button-oplbi-hero-pricing">See Pricing<ArrowRight className="ml-2 h-4 w-4" /></Button></a>
            <Link href="/oplbi-calculator"><Button size="lg" variant="outline" className="border-white/30 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20" data-testid="button-oplbi-hero-calculator"><Calculator className="mr-2 h-4 w-4" />Free PPOH Calculator</Button></Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {SEGMENTS.map(s => (
              <div key={s.label} className="rounded-md border border-white/15 bg-white/5 p-3 backdrop-blur-sm" data-testid={`segment-${s.label.toLowerCase()}`}>
                <s.icon className="h-5 w-5 text-[#C8A661] mb-2" />
                <p className="text-sm font-semibold">{s.label}</p>
                <p className="text-xs text-white/60 mt-1">{s.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TRUST BAND */}
      <section className="border-y bg-muted/30">
        <div className="container mx-auto max-w-6xl px-4 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {TRUST_BAND.map(t => (
              <div key={t.label}>
                <p className="text-sm font-semibold text-foreground">{t.label}</p>
                <p className="text-xs text-muted-foreground mt-1">{t.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* USE CASES — incl. litigation / expert witness */}
      <section className="container mx-auto max-w-6xl px-4 py-16">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold mb-3">Built for what's actually on your desk</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">Five real situations our valuations are written to survive — including the one nobody else writes for: a deposition.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: FileCheck,
              title: "Buy / Sell Negotiation",
              body: "Anchor the LOI on a defensible number, not a seller's pro-forma. Customer-concentration drag, HLAC remediation cost, and equipment ITV are computed and shown — not buried.",
            },
            {
              icon: Shield,
              title: "Litigation · Expert Witness · Court Battle",
              body: "Partner / shareholder dispute, divorce, breach of contract, insurance loss, eminent domain. Every number is footnoted to TRSA, HLAC, IRS Pub 946, OEM literature, or a named comp transaction. Methodology is built to survive cross-examination — and we'll sit for the deposition (separate retainer).",
            },
            {
              icon: TrendingUp,
              title: "SBA 7(a) / Conventional Financing",
              body: "Lender-formatted packet with 5-yr proforma, DSCR walk-through, signed equipment collateral schedule, sources & uses. Built so an SBA underwriter doesn't need to email you twice.",
            },
            {
              icon: Building2,
              title: "Estate Planning · Gift / Step-Up",
              body: "Defensible fair-market-value opinion for §2031 / §1014 purposes — equipment depreciated to IRS Pub 946 useful life, intangibles separated, marketability + minority discounts documented.",
            },
            {
              icon: Calculator,
              title: "Re-cap / Equity Raise",
              body: "Investor-grade enterprise value with a 9-cell sensitivity grid (WACC ±2, exit multiple ±1) so your board can stress-test without rebuilding the model.",
            },
            {
              icon: Stethoscope,
              title: "Insurance Claim · BI Loss",
              body: "Reconstructs lost revenue + EBITDA against pre-loss baseline using actual TRSA productivity benchmarks. Stands up to carrier counsel, not just an adjuster.",
            },
          ].map(uc => (
            <Card key={uc.title} className="p-5" data-testid={`usecase-${uc.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
              <uc.icon className="h-6 w-6 text-[#C8A661] mb-3" />
              <h3 className="font-semibold mb-2">{uc.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{uc.body}</p>
            </Card>
          ))}
        </div>
        <div className="mt-8 rounded-md border border-[#C8A661]/30 bg-[#C8A661]/5 p-5 text-center">
          <p className="text-sm">
            <strong className="text-foreground">Litigation / dispute / loss-claim work:</strong> the $2,500 valuation is the foundation. Expert-witness time, deposition prep, and trial testimony are billed separately on a per-engagement retainer. <a href="mailto:nick@washbizhub.com?subject=OPL%20Litigation%20Support" className="text-[#C8A661] font-semibold underline" data-testid="link-oplbi-litigation-email">Email Nick directly</a> with the case posture and we'll quote within one business day.
          </p>
        </div>
      </section>

      {/* WHAT EVERY OTHER VALUATION GETS WRONG */}
      <section className="container mx-auto max-w-5xl px-4 py-16">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold mb-3">What every other plant valuation gets wrong</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">Six failure modes we see on almost every OPL deal that reaches us after a generalist broker has already touched it.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-5">
          {FAILURE_MODES.map((f, i) => (
            <Card key={i} className="p-5" data-testid={`failure-mode-${i}`}>
              <div className="flex items-start gap-2 mb-2">
                <AlertTriangle className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
                <p className="font-semibold text-sm leading-snug">{f.wrong}</p>
              </div>
              <div className="flex items-start gap-2 pl-7">
                <p className="text-sm text-muted-foreground leading-relaxed">{f.right}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="bg-muted/30 py-16">
        <div className="container mx-auto max-w-6xl px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold mb-3">Three tiers. No subscription. No retainer.</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Boutique M&amp;A advisors charge $15K-$40K. Anchor at $2,500 for the investment-grade plant valuation so smaller buyers, owners, and brokers can underwrite without paying tier-one rates.</p>
          </div>

          <Card className="max-w-2xl mx-auto mb-8 p-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="oplbi-email">Your email *</Label>
                <Input id="oplbi-email" type="email" placeholder="you@plant.com" value={email} onChange={e => setEmail(e.target.value)} data-testid="input-oplbi-email" />
              </div>
              <div>
                <Label htmlFor="oplbi-prepared-for">Prepared for (optional)</Label>
                <Input id="oplbi-prepared-for" placeholder="Buyer / lender / seller name" value={preparedFor} onChange={e => setPreparedFor(e.target.value)} data-testid="input-oplbi-prepared-for" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1.5"><Lock className="h-3 w-3" />Confidential. We never share intake data.</p>
          </Card>

          <div className="grid md:grid-cols-3 gap-6">
            {TIERS.map(t => (
              <Card key={t.id} className={`p-6 flex flex-col relative ${t.highlight ? "border-[#C8A661] border-2 shadow-lg" : ""}`} data-testid={`card-tier-${t.id}`}>
                {t.highlight && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]">MOST ORDERED</Badge>
                )}
                <p className="text-xs uppercase tracking-wider text-[#C8A661] font-bold mb-1">{t.tagline}</p>
                <h3 className="text-xl font-bold mb-1" data-testid={`text-tier-name-${t.id}`}>{t.name}</h3>
                <div className="flex items-baseline gap-1 mb-1">
                  <span className="text-4xl font-bold" data-testid={`text-tier-price-${t.id}`}>${t.price.toLocaleString()}</span>
                  <span className="text-sm text-muted-foreground">one-time</span>
                </div>
                <p className="text-xs text-muted-foreground mb-4">Turnaround: {t.turnaround}</p>
                <ul className="space-y-2 mb-6 flex-1">
                  {t.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  onClick={() => startCheckout(t.id)}
                  disabled={busyTier === t.id || checkoutMut.isPending}
                  className={t.highlight ? "bg-[#C8A661] text-[#0A1628] hover:bg-[#b59550]" : ""}
                  variant={t.highlight ? "default" : "outline"}
                  data-testid={`button-checkout-${t.id}`}
                >
                  {busyTier === t.id ? "Starting checkout…" : t.cta}
                  {busyTier !== t.id && <ArrowRight className="ml-2 h-4 w-4" />}
                </Button>
              </Card>
            ))}
          </div>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Every engagement opens with a 30-min scoping call. We'll confirm fit before you wire anything — and tell you straight if the $499 scoping memo is the better starting point.
          </p>
          <div className="max-w-2xl mx-auto mt-6">
            <GuaranteeBadge variant="card" productLabel="this engagement" />
          </div>
        </div>
      </section>

      {/* WHAT'S INSIDE */}
      <section className="container mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-3">Inside the Full Valuation</h2>
        <p className="text-center text-muted-foreground max-w-2xl mx-auto mb-10">Twenty-five pages. Every number tied to a methodology footnote and a published source.</p>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            { icon: TrendingUp, title: "OPL_PACK 12-Factor Score", body: "Labor $/lb · PPOH · water gal/lb · reclaim % · chemistry $/lb · customer concentration · HLAC status · reject/rewash % · energy % · equipment modernization · steam adequacy. Weighted, scored, benchmarked against TRSA + EnergyStar." },
            { icon: Calculator, title: "5-Yr DCF + Sensitivity Grid", body: "Year-by-year revenue · EBITDA · free cash flow at 12% WACC, 4.5× terminal exit. Nine-cell sensitivity grid varying WACC ±2 and exit multiple ±1." },
            { icon: Users, title: "Customer Concentration Drag", body: "Top-customer % drives multiple haircuts on the spreadsheet, not in a footnote: <25% no haircut, 25-40% -10%, 40-60% -25%, 60-80% -40%, >80% -55%. Documented and applied." },
            { icon: Shield, title: "HLAC / TRSA HC Gap Analysis", body: "Seven hygienic-process gates with status, remediation cost, and remediation weeks per gate. Plus the four-to-six-month HLAC audit cycle that nobody talks about until day 60 of LOI." },
            { icon: Building2, title: "Equipment In-Place Value", body: "Line-by-line ITV against the WashBizHub commercial OPL catalog: Milnor 30022/42026 + 76032 CBW Pulse Flow tunnel, Kannegiesser PowerTrans, Jensen Senking, Lavatec LX, Pellerin Continental, Braun, Tolkar, Chicago Edge ironers + King Edge folders." },
            { icon: FileCheck, title: "Recommended Range + Walk-Away", body: "60% comp-multiple weight + 40% DCF weight, floored by equipment ITV × 1.1. Includes recommended max-offer cap, walk-away price, next-step checklist, and SBA-readiness flag." },
          ].map(f => (
            <Card key={f.title} className="p-5 hover-elevate">
              <f.icon className="h-7 w-7 text-[#C8A661] mb-3" />
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-muted/30 py-16">
        <div className="container mx-auto max-w-6xl px-4">
          <h2 className="text-3xl font-bold text-center mb-10">How it works</h2>
          <div className="grid md:grid-cols-4 gap-5">
            {[
              { n: "1", t: "Pay", b: "One-time Stripe checkout. No subscription, no retainer." },
              { n: "2", t: "Intake", b: "10-min plant intake: volume, customer mix, equipment list, financials." },
              { n: "3", t: "We build", b: "5-14 business days depending on tier. Engineered, not templated." },
              { n: "4", t: "Delivery", b: "PDF emailed + viewable online with a private share link. Lender Pack adds a 60-min Q&A call." },
            ].map(s => (
              <div key={s.n} className="text-center">
                <div className="w-12 h-12 rounded-full bg-[#C8A661] text-[#0A1628] font-bold text-lg flex items-center justify-center mx-auto mb-3">{s.n}</div>
                <h3 className="font-semibold mb-1">{s.t}</h3>
                <p className="text-sm text-muted-foreground">{s.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container mx-auto max-w-3xl px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-8">Straight answers</h2>
        <div className="space-y-4">
          {[
            { q: "Who is this actually for?", a: "Owners considering selling. Buyers underwriting an acquisition. Brokers who need a defensible number their lender won't tear apart. Lenders evaluating an SBA 7(a) on a commercial laundry. Operators benchmarking against industry before a refi." },
            { q: "Why not pay a boutique M&A advisor $25K?", a: "If your enterprise value is over $15M, hire the boutique. Below that the math is the same — TRSA benchmarks, HLAC gates, comparable transaction multiples, DCF, equipment ITV. The methodology is repeatable and the data is real, so the price doesn't need to be $25K." },
            { q: "Is this a USPAP appraisal?", a: "No. This is a valuation analysis grounded in industry-standard methodology with disclosed assumptions, for informational use. For a USPAP-compliant appraisal you need a licensed appraiser — and our pack hands them most of the work pre-done." },
            { q: "What if I don't have all the intake data?", a: "Submit what you have. Anything missing we flag in the report and follow up by email. Best-effort numbers (e.g. PPOH estimated from total payroll ÷ total operator hours) are acceptable. We won't fabricate." },
            { q: "How does the SBA Lender Pack help my loan?", a: "Lenders need a 5-yr proforma, DSCR walk, sources & uses, equipment collateral schedule, and a sponsor bio. We produce all of it in the format SBA 7(a) underwriters expect, plus a 60-min Q&A call so you walk into the lender meeting prepared instead of cornered." },
            { q: "Do you also operate or sell equipment?", a: "Yes — disclosed openly. The Kremers family has been in commercial laundry equipment for three generations. That's why the equipment catalog is real and the depreciation curves are honest. We don't get a commission on your deal." },
          ].map((f, i) => (
            <Card key={i} className="p-5">
              <h3 className="font-semibold mb-2 text-foreground">{f.q}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.a}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="bg-[#0A1628] text-white py-14">
        <div className="container mx-auto max-w-4xl px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-3">Ready to value your plant?</h2>
          <p className="text-white/70 mb-6 max-w-xl mx-auto">Start with a $499 scoping memo. Or order the $2,500 full valuation and have a defensible number on your desk in two weeks.</p>
          <div className="flex flex-wrap gap-3 justify-center">
            <a href="#pricing"><Button size="lg" className="bg-[#C8A661] text-[#0A1628] hover:bg-[#b59550]" data-testid="button-oplbi-final-cta">See Pricing<ArrowRight className="ml-2 h-4 w-4" /></Button></a>
          </div>
        </div>
      </section>
    </div>
  );
}
