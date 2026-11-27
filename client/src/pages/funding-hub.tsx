import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  DollarSign,
  Building2,
  Briefcase,
  CreditCard,
  TrendingUp,
  Clock,
  Shield,
  FileText,
  Sparkles,
  Landmark,
  Warehouse,
  Receipt,
  Users,
  Star,
  CheckCircle2
} from "lucide-react";
import { fundingTypes } from "@/data/fundingTypes";
import { Footer } from "@/components/Footer";
import { IndustrialHeader, COPPER, BRONZE, STEEL, RUST } from "@/components/industrial/IndustrialHeader";
import { ProCTA } from "@/components/industrial/ProCTA";

const LENDER_READINESS = [
  { signal: "Personal Credit Score", weak: "< 640", ready: "680+", strong: "720+", impact: "Gate-keeper for SBA 7(a)" },
  { signal: "Down Payment / Cash Injection", weak: "< 5%", ready: "10–15%", strong: "20%+", impact: "Drops rate by 0.75–1.5pts" },
  { signal: "DSCR (Debt Service Coverage)", weak: "< 1.15x", ready: "1.25x", strong: "1.50x+", impact: "Most common decline reason" },
  { signal: "Lease Term Remaining", weak: "< 5 yrs", ready: "10 yrs + options", strong: "15 yrs locked", impact: "Lender wants > loan term" },
  { signal: "Documented Trailing 12 (T12)", weak: "Receipts only", ready: "P&L + bank statements", strong: "Reviewed financials", impact: "Speeds underwriting 30+ days" },
  { signal: "Industry Experience", weak: "First-time, no plan", ready: "Operator coaching booked", strong: "Owned/managed before", impact: "SBA 'character' factor" },
];

const fundingIcons: Record<string, typeof DollarSign> = {
  "sba-loans": Landmark,
  "equipment-financing": Warehouse,
  "working-capital": DollarSign,
  "business-line-of-credit": CreditCard,
  "bridge-loans": TrendingUp,
  "commercial-real-estate": Building2,
  "startup-capital": Sparkles,
  "term-loans": FileText,
  "merchant-cash-advance": Receipt,
  "ar-financing": Briefcase,
  "franchise-financing": Building2,
  "small-business-loans": Briefcase
};

export default function FundingHub() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": "https://washbizhub.com/funding",
        "url": "https://washbizhub.com/funding",
        "name": "Laundromat Funding & Financing Options — WashBizHub",
        "description": "Explore all financing options for laundromat acquisition, equipment, working capital, and expansion. Compare SBA loans, equipment financing, lines of credit, and more.",
        "isPartOf": { "@id": "https://washbizhub.com/#website" }
      },
      {
        "@type": "ItemList",
        "itemListElement": fundingTypes.map((f, index) => ({
          "@type": "ListItem",
          "position": index + 1,
          "name": f.title,
          "url": `https://washbizhub.com/funding/${f.slug}`
        }))
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
          { "@type": "ListItem", "position": 2, "name": "Funding", "item": "https://washbizhub.com/funding" }
        ]
      }
    ]
  };

  return (
    <>
      <SEO
        title="Laundromat Funding — Get Matched to a Lender (Free)"
        description="SBA loans, equipment financing, and startup capital for laundromats. Answer 5 questions, get matched to pre-vetted lenders. Free — no obligation."
        canonicalUrl="/funding"
        ogType="website"
        keywords={["laundromat financing", "laundromat loan", "SBA loan laundromat", "laundromat equipment financing", "laundromat startup funding", "laundromat acquisition loan", "commercial laundry business loan", "laundromat mortgage"]}
        author={{ name: "Nick Kremers", expertise: "Founder & Funding Advisor", credentials: "Third-generation laundromat professional partnered with ATM Depot and vetted lenders for laundromat financing" }}
        faqs={[
          { question: "How do I finance a laundromat purchase?", answer: "Laundromats can be financed through SBA 7(a) loans (10-25 year terms, 10-20% down), equipment financing (same-day approval possible), working capital loans, or seller financing. WashBizHub partners with 7+ vetted lenders to match you with the best option." },
          { question: "What credit score do I need to buy a laundromat?", answer: "Most SBA laundromat loans require a minimum 680 credit score. Equipment financing may be available with scores as low as 600. Alternative lenders on WashBizHub's platform can work with various credit profiles." },
          { question: "How much down payment do I need for a laundromat?", answer: "SBA loans typically require 10-20% down payment. Equipment financing can offer 0-10% down. The total down payment depends on purchase price, loan type, and your financial profile. Use our funding wizard to get matched with lenders." }
        ]}
        breadcrumbs={[{ name: "Home", url: "/" }, { name: "Funding", url: "/funding" }]}
        structuredData={jsonLd}
      />

      <div className="min-h-screen" style={{ background: "#08090A" }} data-testid="page-funding-hub">
        {/* Industrial Hero + Lender Readiness */}
        <section className="relative py-8 sm:py-10" data-testid="section-hero">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
            <IndustrialHeader
              eyebrow="Capital Physics Directive"
              title={<>Capital Physics<br /><span style={{ color: BRONZE }}>For Laundromats</span></>}
              subtitle="SBA, equipment, working capital, bridge — the same six readiness signals decide every laundromat loan. Score yourself first; match to a lender second."
              badges={[
                { label: "7+ Vetted Lenders", tone: "copper" },
                { label: "$500M+ Funded", tone: "steel" },
                { label: "No Credit Pull", tone: "steel" },
              ]}
              rightSlot={
                <div className="flex flex-col gap-2">
                  <Link href="/funding-wizard">
                    <Button
                      size="lg"
                      className="h-12 px-6 font-bold text-sm rounded-sm border-0 uppercase tracking-widest w-full"
                      style={{
                        background: COPPER,
                        color: "#08090A",
                        boxShadow: `0 0 0 1px ${COPPER}66, 0 18px 40px -10px ${COPPER}88`,
                      }}
                      data-testid="button-funding-wizard"
                    >
                      <Sparkles className="mr-2 h-4 w-4" />
                      Match Me to a Lender
                    </Button>
                  </Link>
                  <Link href="/funding">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-white/20 text-white/80 hover:text-white w-full"
                      data-testid="button-apply-now"
                    >
                      Browse All Options
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              }
              testId="panel-funding-header"
            />

            {/* Lender Readiness SGE Table */}
            <div
              className="rounded-sm border overflow-hidden"
              style={{ borderColor: STEEL, background: "#0B0D10" }}
              data-testid="panel-lender-readiness"
            >
              <div className="px-5 py-4 border-b flex items-center justify-between flex-wrap gap-3" style={{ borderColor: STEEL }}>
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.3em] mb-1" style={{ color: COPPER }}>
                    Section 02 · Lender Readiness Signals
                  </div>
                  <h2 className="text-lg font-bold text-white" data-testid="heading-readiness">
                    Score Yourself Before You Apply
                  </h2>
                </div>
                <Shield className="w-5 h-5" style={{ color: BRONZE }} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm" data-testid="table-readiness">
                  <thead>
                    <tr
                      className="text-left font-mono uppercase tracking-widest text-[10px]"
                      style={{ background: "rgba(184,115,51,0.06)", color: BRONZE, borderBottom: `1px solid ${COPPER}` }}
                    >
                      <th className="px-4 py-3">Signal</th>
                      <th className="px-4 py-3">Weak</th>
                      <th className="px-4 py-3">Ready</th>
                      <th className="px-4 py-3">Strong</th>
                      <th className="px-4 py-3 hidden md:table-cell">Impact</th>
                    </tr>
                  </thead>
                  <tbody>
                    {LENDER_READINESS.map((row, idx) => (
                      <tr
                        key={row.signal}
                        className="border-b transition-colors hover:bg-white/[0.02]"
                        style={{ borderColor: STEEL }}
                        data-testid={`readiness-row-${idx}`}
                      >
                        <td className="px-4 py-3 font-semibold text-white">{row.signal}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-xs" style={{ color: RUST }}>{row.weak}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-xs text-white/65">{row.ready}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-xs font-bold" style={{ color: BRONZE }}>{row.strong}</td>
                        <td className="px-4 py-3 text-white/45 text-xs hidden md:table-cell">{row.impact}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3 border-t flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-white/40" style={{ borderColor: STEEL }}>
                <CheckCircle2 className="w-3 h-3" style={{ color: COPPER }} />
                Calibrated against 7+ active SBA lenders · Updated 2026
              </div>
            </div>
          </div>
        </section>

        {/* Featured: Funding Wizard */}
        <section className="py-12 bg-gradient-to-r from-[#C8A661]/10 to-[#0A1628]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Card className="bg-gradient-to-br from-[#C8A661]/20 to-[#0A1628] border-[#C8A661]/30">
              <CardContent className="p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-[#C8A661] flex items-center justify-center">
                    <Sparkles className="h-8 w-8 text-[#0A1628]" />
                  </div>
                  <div>
                    <Badge className="mb-2 bg-[#C8A661] text-[#0A1628]">Recommended</Badge>
                    <h2 className="text-2xl font-bold text-white">Funding Wizard</h2>
                    <p className="text-gray-300">2 quick steps to find your best lender match</p>
                  </div>
                </div>
                <Link href="/funding-wizard">
                  <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-semibold" data-testid="button-start-wizard">
                    Start Wizard
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* All Funding Options Grid */}
        <section className="py-16" data-testid="section-funding-options">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-4">
                All Financing Options
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Explore detailed guides for every type of laundromat financing available
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {fundingTypes.map((funding) => {
                const Icon = fundingIcons[funding.id] || DollarSign;
                return (
                  <Link key={funding.id} href={`/funding/${funding.slug}`}>
                    <Card className="h-full bg-white/5 border-white/10 hover-elevate cursor-pointer transition-all group" data-testid={`card-funding-${funding.id}`}>
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="w-12 h-12 rounded-lg bg-[#C8A661]/20 flex items-center justify-center">
                            <Icon className="h-6 w-6 text-[#C8A661]" />
                          </div>
                          <ArrowRight className="h-5 w-5 text-gray-500 group-hover:text-[#C8A661] transition-colors" />
                        </div>
                        <CardTitle className="text-lg text-white mt-4 group-hover:text-[#C8A661] transition-colors">
                          {funding.shortTitle}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                          {funding.tagline}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="outline" className="border-white/20 text-gray-400 text-xs">
                            {funding.fundingRange.min} - {funding.fundingRange.max}
                          </Badge>
                          <Badge variant="outline" className="border-white/20 text-gray-400 text-xs">
                            <Clock className="w-3 h-3 mr-1" />
                            {funding.timeline}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Quick Compare Section */}
        <section className="py-16 bg-[#0d1e35]" data-testid="section-compare">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-4">
                Quick Comparison
              </h2>
              <p className="text-gray-400">
                Compare key metrics across financing options
              </p>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="py-4 px-4 text-[#C8A661] font-semibold">Type</th>
                    <th className="py-4 px-4 text-[#C8A661] font-semibold">Amount</th>
                    <th className="py-4 px-4 text-[#C8A661] font-semibold">Timeline</th>
                    <th className="py-4 px-4 text-[#C8A661] font-semibold">Rates</th>
                    <th className="py-4 px-4 text-[#C8A661] font-semibold">Best For</th>
                  </tr>
                </thead>
                <tbody>
                  {fundingTypes.slice(0, 6).map((funding) => (
                    <tr key={funding.id} className="border-b border-white/5 hover-elevate">
                      <td className="py-4 px-4">
                        <Link href={`/funding/${funding.slug}`} className="text-white hover:text-[#C8A661]">
                          {funding.shortTitle}
                        </Link>
                      </td>
                      <td className="py-4 px-4 text-gray-300">{funding.fundingRange.max}</td>
                      <td className="py-4 px-4 text-gray-300">{funding.timeline}</td>
                      <td className="py-4 px-4 text-gray-300 text-sm">{funding.interestRates}</td>
                      <td className="py-4 px-4 text-gray-400 text-sm">{funding.useCases[0]?.title}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Trust Stats */}
        <section className="py-12 border-t" style={{ background: "#0A1628", borderColor: STEEL }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div className="flex flex-col items-center">
                <Users className="h-8 w-8 text-[#C8A661] mb-2" />
                <div className="text-2xl font-bold text-white">80,000+</div>
                <div className="text-xs text-gray-400">Community Members</div>
              </div>
              <div className="flex flex-col items-center">
                <DollarSign className="h-8 w-8 text-[#C8A661] mb-2" />
                <div className="text-2xl font-bold text-white">$500M+</div>
                <div className="text-xs text-gray-400">Funded</div>
              </div>
              <div className="flex flex-col items-center">
                <Building2 className="h-8 w-8 text-[#C8A661] mb-2" />
                <div className="text-2xl font-bold text-white">50+ Yrs</div>
                <div className="text-xs text-gray-400">Industry Experience</div>
              </div>
              <div className="flex flex-col items-center">
                <Star className="h-8 w-8 text-[#C8A661] mb-2" />
                <div className="text-2xl font-bold text-white">4.9/5</div>
                <div className="text-xs text-gray-400">Satisfaction</div>
              </div>
            </div>
          </div>
        </section>

        <ProCTA
          headline="Unlock the Full Capital Stack"
          subtext="Pro adds: pre-qualified lender intros, DSCR & SBA-eligibility calculator, lender-ready PDF packet, and the Buyer Bundle (Memo + SBA Pack)."
          ctaLabel="Get Pro"
          ctaHref="/pricing"
          secondaryLabel="Get the SBA Lender Pack"
          secondaryHref="/sba-lender-pack"
        />

        <Footer />
      </div>
    </>
  );
}
