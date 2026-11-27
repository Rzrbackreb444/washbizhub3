import { useState } from "react";
import { Link, useLocation } from "wouter";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  MapPin, Wrench, FileCheck, TrendingUp, ArrowRight, CheckCircle2,
  Clock, Shield, Star, Download
} from "lucide-react";

type LandingConfig = {
  slug: string;
  title: string;
  description: string;
  badge: string;
  h1: string;
  intro: string;
  bullets: string[];
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  stats: { label: string; value: string }[];
  bodyHeadline: string;
  bodyParas: string[];
  faqs: { q: string; a: string }[];
  iconName: "MapPin" | "Wrench" | "FileCheck" | "TrendingUp";
  brandColor: string;
  inputPlaceholder?: string;
  inputCtaQueryKey?: string;
};

const CONFIGS: Record<string, LandingConfig> = {
  "laundromat-valuation-tool": {
    slug: "/laundromat-valuation-tool",
    title: "Laundromat Valuation Tool — Free Score in 30 Seconds | WashBizHub",
    description: "Free laundromat valuation tool. Enter any address and get a CLEANBI A/B/C location grade plus revenue projection in 30 seconds. 17-factor model. No signup.",
    badge: "Free Valuation Tool",
    h1: "Laundromat Valuation Tool — Score Any Address in 30 Seconds",
    intro: "Enter any US address and get a CLEANBI™ location grade and revenue projection range — built on 35,000+ mapped laundromats. Used by buyers, brokers, and SBA lenders.",
    bullets: [
      "17-factor weighted scoring (demographics, competition, traffic, income)",
      "A / B / C grade plus 12-month revenue projection range",
      "Free preview, full report 1 credit ($79)",
      "Side-by-side compare up to 4 candidate locations",
    ],
    primaryCtaLabel: "Score a Location Free",
    primaryCtaHref: "/cleanbi-explorer",
    secondaryCtaLabel: "Sample Report",
    secondaryCtaHref: "/cleanbi-reports",
    stats: [
      { label: "Locations Mapped", value: "35,000+" },
      { label: "Scoring Factors", value: "17" },
      { label: "Avg Score Time", value: "30 sec" },
      { label: "Free Preview", value: "Always" },
    ],
    bodyHeadline: "Why a 30-Second Address Score Beats a $500 Site Study",
    bodyParas: [
      "Most laundromat buyers either skip location analysis (and overpay for a weak site) or pay $500–$5,000 for a market study that arrives 3 weeks after they needed the answer. CLEANBI™ is the middle path: a structured 17-factor score on any US street address, returned in seconds, with the same data that professional brokers and SBA lenders use for diligence.",
      "The model weights renter percentage (12%), population density (10%), competitor distance (10%), median income (8%), competitor saturation (8%), apartment unit count (8%), foot traffic (6%), drive-thru visibility (5%), parking (5%), walkability (5%) — plus 7 additional factors. Weights are tuned against actual revenue data from operators in the WashBizHub database.",
      "Use it before you sign an LOI, before you put down earnest money, before you commit to a 10-year lease. A bad location can't be coached out of a laundromat — better to know in 30 seconds than 18 months in.",
    ],
    faqs: [
      { q: "How accurate is the laundromat valuation?", a: "CLEANBI scores are validated against actual revenue data from operators in the WashBizHub database. A-grade locations (85+) historically perform at the high end of regional benchmarks. Needs Work scores (under 55) flag locations with structural deficits. Combine the score with on-site verification for final go/no-go decisions." },
      { q: "Is the laundromat valuation tool free?", a: "Yes — the A/B/C location grade and revenue projection preview are free with no signup. Full reports including 17-factor breakdown, demographic deep-dive, and competitor map cost 1 credit ($79 for 1, $99 for 3, $199 for 10). Pro members ($149/month) get unlimited reports." },
      { q: "What does the valuation cover?", a: "Each report scores 17 factors: renter percentage, population density, household income, competitor distance, competitor saturation, apartment unit count, foot traffic, drive-thru visibility, parking spaces, walk score, median age, single-person households, education, crime index, employer proximity, transit access, and growth trajectory." },
      { q: "Can I value an existing laundromat business (not just location)?", a: "Yes — pair this tool with the Acquisition System ($297) for full valuation including SDE multiple, cap rate analysis, equipment depreciation, lease value, and a 47-point due diligence checklist. CLEANBI scores the location, the Acquisition System values the business." },
    ],
    iconName: "MapPin",
    brandColor: "#22C55E",
    inputPlaceholder: "Enter any US street address...",
    inputCtaQueryKey: "address",
  },
  "commercial-washer-appraiser": {
    slug: "/commercial-washer-appraiser",
    title: "Commercial Washer Appraiser — Free Equipment Value | WashBizHub",
    description: "Free commercial washer & dryer appraiser. 81 verified models, 15 brands. Snap a photo or paste serial — get fair-market value, depreciation, and dealer pricing.",
    badge: "Free Equipment Appraiser",
    h1: "Commercial Washer & Dryer Appraiser — Free Fair-Market Value",
    intro: "Snap a photo of any commercial machine nameplate, paste a serial number, or pick a model. Equipment Vault returns age, MSRP, current value range, depreciation, and dealer pricing.",
    bullets: [
      "81 verified models across 15 commercial brands",
      "OCR serial lookup, photo recognition, manual lookup",
      "Fair-market value range + depreciation curve",
      "PDF report for SBA loans, insurance, due diligence",
    ],
    primaryCtaLabel: "Appraise Equipment Free",
    primaryCtaHref: "/machine-scanner",
    secondaryCtaLabel: "Browse Used Equipment",
    secondaryCtaHref: "/equipment-marketplace",
    stats: [
      { label: "Machine Models", value: "81" },
      { label: "Brands Verified", value: "15" },
      { label: "Avg Appraisal", value: "Under 60 sec" },
      { label: "Pricing Sources", value: "AAdvantage + Dealers" },
    ],
    bodyHeadline: "Stop Guessing What That Speed Queen Is Actually Worth",
    bodyParas: [
      "Equipment is the single largest line item on a laundromat's balance sheet — and the easiest line item to get wrong on a purchase. Sellers routinely overstate equipment value 30–60%, and brokers price based on \"replacement cost new\" instead of actual used-market clearing prices. Equipment Vault gives you the dealer-verified number.",
      "Coverage spans Speed Queen, Dexter Laundry, Continental Girbau, Huebsch, Wascomat, Electrolux Professional, Maytag Commercial, Whirlpool Commercial, LG Commercial, ADC, IPSO, Primus, Unimac, Milnor, and Pellerin. Coin-op vended washers, stack dryers, soft-mount and hard-mount, 25-lb through 125-lb capacities — all priced from verified dealer feeds (AAdvantage Laundry Systems is the primary partner for Speed Queen, Dexter, Continental, and Huebsch).",
      "For machines manufactured between 2010–2025, valuations are within ±15% of actual sale prices observed in the WashBizHub Marketplace. Older machines widen to ±25% because parts availability becomes the dominant factor. Every report shows a range, not a single number — because that's how real used pricing works.",
    ],
    faqs: [
      { q: "How much is my commercial washer worth?", a: "A 5-year-old Speed Queen 40-lb soft-mount washer typically appraises at $3,800–$5,200 depending on cycle count and condition. A 10-year-old Dexter T-400 stacks around $2,400–$3,100. Equipment Vault gives the exact range for your specific model, year, and condition — free preview, 1 credit for the full PDF report." },
      { q: "Is the commercial washer appraiser free?", a: "Single appraisals are 1 credit. Credit packs start at $49 for 1, $99 for 3, or $199 for 10. Credits never expire. A typical due diligence run on a 30-machine laundromat takes 30 credits ($199 pack). Service Guy AI subscribers get appraisals included." },
      { q: "What information do I need to appraise a machine?", a: "Either: (1) a photo of the nameplate (OCR auto-extracts model + serial), (2) the serial number typed in, or (3) brand + model + estimated year picked from dropdowns. The more detail you provide on cycle count, cosmetic condition, and recent repairs, the tighter the valuation range." },
      { q: "Can I use this for an SBA loan or insurance claim?", a: "Yes — every appraisal exports as a PDF formatted for SBA loan applications, insurance claims, and acquisition due diligence packets. Reports include nameplate photo, valuation breakdown, depreciation curve, and verified dealer pricing references." },
    ],
    iconName: "Wrench",
    brandColor: "#C8A661",
  },
  "how-much-is-my-laundromat-worth": {
    slug: "/how-much-is-my-laundromat-worth",
    title: "How Much Is My Laundromat Worth? Free Valuation 2026 | WashBizHub",
    description: "How much is my laundromat worth in 2026? Free instant valuation using SDE multiples, cap rates, and CLEANBI location score. Used by buyers, sellers, and SBA lenders.",
    badge: "Free Business Valuation",
    h1: "How Much Is My Laundromat Worth? Free 2026 Valuation",
    intro: "Get an instant valuation range using the same methodology professional brokers and SBA lenders use: SDE multiples (2.5–4x), cap rates (15–30%), CLEANBI location adjustment, and equipment fair-market value.",
    bullets: [
      "SDE multiple, cap rate, and revenue-multiple methods (3 cross-checks)",
      "CLEANBI location adjustment based on demographics + competition",
      "Equipment value layer using verified dealer pricing",
      "Sell-side or buy-side report — formatted for brokers and lenders",
    ],
    primaryCtaLabel: "Get My Valuation Free",
    primaryCtaHref: "/valuation-calculator",
    secondaryCtaLabel: "Sell My Laundromat",
    secondaryCtaHref: "/sell-my-laundromat",
    stats: [
      { label: "SDE Multiple Range", value: "2.5–4x" },
      { label: "Cap Rate Range", value: "15–30%" },
      { label: "Avg Sale Price", value: "$100K–$1M+" },
      { label: "Cost", value: "Free" },
    ],
    bodyHeadline: "The 2026 Reality of Laundromat Valuation",
    bodyParas: [
      "Most laundromats sell for $100,000 to $1,000,000+ in 2026, but the price spread inside that range is enormous. The same $200K of revenue can support a $400K asking price in a Tier-1 location and only $250K in a saturated suburban market. Ignoring location-adjusted multiples is the #1 reason sellers list too high (and sit on the market 18 months) or buyers overpay (and underperform projections).",
      "The methodology is a 3-method cross-check: (1) SDE multiple — Seller's Discretionary Earnings × 2.5–4.0 depending on location quality, (2) Cap Rate method — Net Operating Income ÷ cap rate, where cap rates run 15–30% (lower for premium locations), (3) Revenue multiple — annual gross × 1.5–2.5. A real valuation triangulates between all three, then layers in equipment fair-market value and lease value.",
      "Pair this with a CLEANBI location score and an Equipment Vault appraisal of the machines, and you have a lender-ready valuation packet. Sell-side: helps you price correctly and sell within 90 days. Buy-side: protects you from overpaying and gives you negotiation leverage.",
    ],
    faqs: [
      { q: "How much is my laundromat worth in 2026?", a: "Most laundromats sell at 2.5–4x Seller's Discretionary Earnings (SDE) or 8–12% cap rate on Net Operating Income. A laundromat with $80K SDE typically sells for $200K–$320K depending on location quality, equipment age, and lease terms. Premium locations with new equipment hit the high end of the range." },
      { q: "What's the difference between SDE and EBITDA for laundromats?", a: "SDE adds back the owner's salary, owner-paid benefits, and any one-time expenses to EBITDA — because laundromats are typically owner-operated. Brokers and SBA lenders price small laundromats (under $1M) on SDE multiples; institutional buyers of multi-store portfolios use EBITDA." },
      { q: "How do I increase my laundromat's value before selling?", a: "Three highest-ROI moves: (1) clean up financials — switch to card/app payment to create verifiable revenue records, (2) lock in a 5+ year lease extension, (3) replace any machines older than 12 years with new Speed Queen or Dexter equipment. Each adds 15–30% to typical sale price." },
      { q: "Is the laundromat valuation calculator free?", a: "Yes — completely free, no signup required. Save scenarios, export PDF, and share with a lender by signing in with a free WashBizHub account. For full sell-side packaging including buyer marketing and broker network, see Sell My Laundromat." },
    ],
    iconName: "TrendingUp",
    brandColor: "#22C55E",
  },
  "laundromat-due-diligence-checklist-pdf": {
    slug: "/laundromat-due-diligence-checklist-pdf",
    title: "Laundromat Due Diligence Checklist (Free PDF) — 47 Points | WashBizHub",
    description: "Free 47-point laundromat due diligence checklist PDF. Financials, equipment, lease, location, utilities, permits. Catch deal-killers before you sign the LOI.",
    badge: "Free 47-Point PDF Checklist",
    h1: "Laundromat Due Diligence Checklist — 47 Points (Free PDF)",
    intro: "The same 47-point checklist used by buyers in the WashBizHub Acquisition System. Covers financials, equipment, lease, location, utilities, permits, and deal-killer red flags.",
    bullets: [
      "47 verification items across 7 diligence categories",
      "Equipment age + replacement cost worksheet",
      "Lease assignment + utility transfer checklist",
      "Red-flag list: 12 deal-killers to walk away from",
    ],
    primaryCtaLabel: "Get the $297 Acquisition Bundle",
    primaryCtaHref: "/laundromat-acquisition-system",
    secondaryCtaLabel: "Free Checklist Preview",
    secondaryCtaHref: "/laundromat-due-diligence",
    stats: [
      { label: "Verification Items", value: "47" },
      { label: "Diligence Categories", value: "7" },
      { label: "Deal-Killer Flags", value: "12" },
      { label: "Bundle Price", value: "$297" },
    ],
    bodyHeadline: "What 47-Point Diligence Catches That a Tour Won't",
    bodyParas: [
      "Most first-time laundromat buyers tour the store, see machines running and customers folding, and convince themselves the deal is solid. Then they take over and discover: utility bills 40% higher than the seller showed (because the seller used summer months only), equipment with 8 years of deferred maintenance, a lease that doesn't actually transfer without landlord consent, water heaters at end-of-life, sewer lateral problems the city is about to bill for. Any one of these can wipe out a year of NOI.",
      "The 47-point checklist forces you to verify each line: 12 financial items (P&L reconciliation, tax return cross-check, card processor statements, utility 24-month history), 9 equipment items (age verification, repair history, parts availability, water valve condition, drive belt condition), 8 lease items (assignment clause, escalators, CAM, exclusive use, signage rights), 7 location items (CLEANBI score, traffic verification, parking title, ADA compliance), 6 utility items, 5 permit items.",
      "The full Acquisition System ($297) includes the checklist as a fillable PDF, an AI-generated business plan tailored to the deal, a full CLEANBI report on the location, and the broker negotiation playbook. Used by 100+ first-time buyers — typically saves $5,000–$15,000 in attorney/CPA diligence fees on an average deal.",
    ],
    faqs: [
      { q: "What should be on a laundromat due diligence checklist?", a: "47 items across 7 categories: financials (P&L, tax returns, card processor statements, utility history), equipment (age, condition, repair history), lease (assignment, escalators, CAM, exclusive use), location (CLEANBI score, traffic, parking, ADA), utilities, permits, and 12 red-flag deal-killers like undisclosed sewer issues or pending lease non-renewal." },
      { q: "Is the laundromat due diligence checklist free?", a: "A free preview is available at /laundromat-due-diligence. The full 47-point fillable PDF, plus an AI-generated business plan, full CLEANBI location report, and broker negotiation playbook are bundled in the $297 Acquisition System — used by 100+ first-time buyers." },
      { q: "How long should laundromat due diligence take?", a: "Plan 2–4 weeks for a standard $250K–$500K acquisition: 5–7 days for financial reconciliation, 3–5 days for equipment inspection (with an Equipment Vault appraisal on every machine), 5–7 days for lease and landlord verification, 2–3 days for utility and permit verification. Faster timelines miss deal-killers." },
      { q: "What are the biggest deal-killers in a laundromat acquisition?", a: "Top 5: (1) lease that doesn't transfer without landlord consent and a rent reset, (2) equipment older than 15 years with parts availability problems, (3) water heaters or HVAC at end-of-life, (4) sewer lateral or grease trap problems pending city action, (5) seller P&L that doesn't reconcile to tax returns or card processor statements." },
    ],
    iconName: "FileCheck",
    brandColor: "#2BB5B2",
  },
};

const ICON_MAP = { MapPin, Wrench, FileCheck, TrendingUp };

function LandingPageBody({ config }: { config: LandingConfig }) {
  const [, setLocation] = useLocation();
  const [inputValue, setInputValue] = useState("");
  const Icon = ICON_MAP[config.iconName];

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    const target = config.inputCtaQueryKey
      ? `${config.primaryCtaHref}?${config.inputCtaQueryKey}=${encodeURIComponent(inputValue.trim())}`
      : config.primaryCtaHref;
    setLocation(target);
  };

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: config.h1,
        url: `https://washbizhub.com${config.slug}`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        author: { "@type": "Organization", name: "WashBizHub" },
      },
      {
        "@type": "FAQPage",
        mainEntity: config.faqs.map(f => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#0A1628]">
      <SEO
        title={config.title}
        description={config.description}
        canonicalUrl={`https://washbizhub.com${config.slug}`}
        ogType="website"
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />

      {/* Hero */}
      <section className="relative pt-24 pb-16 px-4">
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-transparent" />
        <div className="container max-w-5xl mx-auto relative">
          <Badge className="mb-6" style={{ backgroundColor: `${config.brandColor}20`, color: config.brandColor, border: `1px solid ${config.brandColor}40` }}>
            <Icon className="w-3 h-3 mr-1" />
            {config.badge}
          </Badge>
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight" data-testid="text-landing-h1">
            {config.h1}
          </h1>
          <p className="text-lg md:text-xl text-white/70 mb-8 max-w-3xl leading-relaxed">
            {config.intro}
          </p>

          {config.inputPlaceholder ? (
            <form onSubmit={handleInputSubmit} className="flex flex-col sm:flex-row gap-3 mb-8 max-w-2xl">
              <input
                type="text"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder={config.inputPlaceholder}
                className="flex-1 h-12 px-4 rounded-md bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:border-white/40"
                data-testid="input-landing-address"
              />
              <Button type="submit" size="lg" style={{ backgroundColor: config.brandColor, color: "#0A1628" }} data-testid="button-landing-submit">
                {config.primaryCtaLabel}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </form>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <Link href={config.primaryCtaHref}>
                <Button size="lg" style={{ backgroundColor: config.brandColor, color: "#0A1628" }} data-testid="button-landing-primary">
                  {config.primaryCtaLabel}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              {config.secondaryCtaLabel && config.secondaryCtaHref && (
                <Link href={config.secondaryCtaHref}>
                  <Button size="lg" variant="outline" className="border-white/20 text-white hover:bg-white/10" data-testid="button-landing-secondary">
                    {config.secondaryCtaLabel}
                  </Button>
                </Link>
              )}
            </div>
          )}

          <ul className="space-y-2 max-w-2xl">
            {config.bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-2 text-white/80">
                <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: config.brandColor }} />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 px-4 border-y border-white/10 bg-white/5">
        <div className="container max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {config.stats.map((s, i) => (
            <div key={i} className="text-center">
              <div className="text-3xl font-bold mb-1" style={{ color: config.brandColor }}>{s.value}</div>
              <div className="text-sm text-white/60">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Body content */}
      <section className="py-16 px-4">
        <div className="container max-w-3xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-8" data-testid="text-landing-body-headline">
            {config.bodyHeadline}
          </h2>
          {config.bodyParas.map((p, i) => (
            <p key={i} className="text-white/80 leading-relaxed mb-6 text-lg">{p}</p>
          ))}

          <Card className="mt-10 bg-white/5 border-white/10">
            <CardContent className="p-6 flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${config.brandColor}20` }}>
                <Icon className="w-6 h-6" style={{ color: config.brandColor }} />
              </div>
              <div className="flex-1">
                <p className="text-white font-semibold mb-2">Ready to use it?</p>
                <p className="text-white/60 text-sm mb-4">Free preview, no signup required. Full reports use the universal credit system.</p>
                <Link href={config.primaryCtaHref}>
                  <Button style={{ backgroundColor: config.brandColor, color: "#0A1628" }} data-testid="button-landing-mid-cta">
                    {config.primaryCtaLabel}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 px-4 bg-white/5">
        <div className="container max-w-3xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-8">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {config.faqs.map((f, i) => (
              <Card key={i} className="bg-white/5 border-white/10">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-white mb-2" data-testid={`text-faq-question-${i}`}>{f.q}</h3>
                  <p className="text-white/70 leading-relaxed" data-testid={`text-faq-answer-${i}`}>{f.a}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 px-4">
        <div className="container max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">{config.primaryCtaLabel}</h2>
          <p className="text-white/70 mb-8 text-lg">Free to start. No credit card. No signup wall.</p>
          <Link href={config.primaryCtaHref}>
            <Button size="lg" style={{ backgroundColor: config.brandColor, color: "#0A1628" }} data-testid="button-landing-final-cta">
              {config.primaryCtaLabel}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

export function LaundromatValuationToolPage() {
  return <LandingPageBody config={CONFIGS["laundromat-valuation-tool"]} />;
}

export function CommercialWasherAppraiserPage() {
  return <LandingPageBody config={CONFIGS["commercial-washer-appraiser"]} />;
}

export function HowMuchIsMyLaundromatWorthPage() {
  return <LandingPageBody config={CONFIGS["how-much-is-my-laundromat-worth"]} />;
}

export function LaundromatDueDiligenceChecklistPdfPage() {
  return <LandingPageBody config={CONFIGS["laundromat-due-diligence-checklist-pdf"]} />;
}

export default LaundromatValuationToolPage;
