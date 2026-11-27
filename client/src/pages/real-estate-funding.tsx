import { Link } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2, DollarSign, ArrowRight, Shield,
  FileText, ChevronRight, Building2, Landmark, Home
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import heroBg from '@assets/AdobeStock_790549884_1767586475577.webp';

import { MYPARTNER_FINANCING_LINK } from '@/data/fundingTypes';
const AFFILIATE_LINK = MYPARTNER_FINANCING_LINK;

const LOAN_TYPES = [
  { name: "SBA 7(a) Real Estate Loan", desc: "Best rates & terms. 10% down. Up to $5M.", rate: "Prime + 2.75%", term: "25 years" },
  { name: "SBA 504 Loan", desc: "For larger commercial property purchases. Lower rates.", rate: "Fixed, below market", term: "20–25 years" },
  { name: "Conventional Commercial", desc: "Faster closing than SBA. Higher down payment.", rate: "6–10%", term: "15–25 years" },
  { name: "Bridge Loan", desc: "Short-term financing while permanent loan processes.", rate: "8–14%", term: "6–24 months" },
  { name: "DSCR Loan", desc: "Based on property income, not personal income.", rate: "7–12%", term: "15–30 years" },
];

const FAQS = [
  {
    q: "Should I buy the building my laundromat is in?",
    a: "Owning your building eliminates rent increases, builds equity, and dramatically increases business value upon sale. Most successful laundromat owners eventually own their real estate. The key question is whether the numbers work — ideally your mortgage payment should be similar to or less than market rent for that space."
  },
  {
    q: "What's the best loan for buying laundromat real estate?",
    a: "SBA 7(a) loans offer the best rates (Prime + 2.75%) and longest terms (up to 25 years) with just 10% down. For properties over $1.5M, SBA 504 offers even lower fixed rates on the real estate portion. ROK Financial can help connect you with the right financing for your situation."
  },
  {
    q: "How much do I need to put down for commercial real estate?",
    a: "SBA 7(a) and 504 loans require 10–15% down for owner-occupied commercial property. Conventional commercial loans typically require 20–30%. Strong operators with multiple locations may qualify for lower down payments through portfolio lenders."
  },
  {
    q: "Can I refinance my current laundromat property?",
    a: "Yes. Cash-out refinancing lets you pull equity from your property for renovations, expansion, or equipment upgrades. Rate-and-term refinancing can lower your monthly payments if rates have dropped. ROK Financial offers financing programs that can help with refinancing your laundromat property."
  },
  {
    q: "What documents are needed for commercial real estate financing?",
    a: "Typical requirements include: 2–3 years personal and business tax returns, 12 months bank statements, property financials (current rent roll if investment), purchase agreement or appraisal, business financials (P&L, balance sheet), and a business plan for SBA loans."
  }
];

export default function RealEstateFunding() {
  return (
    <>
      <SEO
        title="Own Your Laundromat Building — Commercial RE Loans"
        description="Finance the purchase of your laundromat building. SBA loans, commercial mortgages, and sale-leaseback options. Build equity instead of paying rent."
        canonicalUrl="/real-estate-funding"
        keywords={[
          'laundromat commercial real estate loan',
          'buy laundromat building SBA',
          'laundromat property financing',
          'commercial real estate laundromat',
          'laundromat refinancing',
          'SBA 504 laundromat real estate',
          'laundromat building purchase loan',
          'own laundromat property'
        ]}
        faqs={FAQS.map(f => ({ question: f.q, answer: f.a }))}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Funding", url: "/funding" },
          { name: "Commercial Real Estate", url: "/real-estate-funding" }
        ]}
      />

      <div className="min-h-screen bg-background">

        {/* Hero */}
        <section className="relative min-h-[480px] flex items-center overflow-hidden">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${heroBg})` }} />
          <div className="absolute inset-0 bg-[#09152B]/90" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09152B] via-transparent to-[#09152B]/60" />
          <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8 py-20 w-full">
            <div className="max-w-2xl">
              <Badge className="mb-6 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/40">
                <Building2 className="w-3 h-3 mr-1.5" />
                ROK Financial
              </Badge>
              <h1 className="text-5xl md:text-6xl font-black text-white mb-4 leading-tight tracking-tight uppercase" style={{ fontFamily: 'Bebas Neue, Impact, sans-serif' }}>
                Stop Renting.<br />
                <span className="text-[#C8A661]">Own Your Building.</span>
              </h1>
              <p className="text-xl text-gray-200 mb-8 max-w-xl">
                SBA 7(a) real estate loans at Prime + 2.75% with 25-year terms. As little as 10% down. Finance your laundromat property purchase, refinance, or expansion through ROK Financial.
              </p>
              <div className="flex flex-wrap gap-3 mb-8">
                {["10% Down (SBA)", "25-Year Terms", "$50K–$15M Range"].map(t => (
                  <div key={t} className="flex items-center gap-2 text-white text-sm bg-white/10 backdrop-blur-sm rounded-md px-3 py-2">
                    <CheckCircle2 className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                    {t}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-4">
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer" data-testid="button-hero-apply">
                  <Button size="lg" className="bg-[#C8A661] hover:bg-[#b8965a] text-[#09152B] font-bold text-base px-8">
                    Get Pre-Qualified
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </a>
                <Link href="/funding">
                  <Button size="lg" variant="outline" className="border-white/50 text-white hover:bg-white/10">
                    All Funding Types
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Stats */}
        <div className="bg-[#09152B] border-b border-[#C8A661]/20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8 py-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { value: "Prime + 2.75%", label: "SBA Rate" },
                { value: "25 Years", label: "Maximum Term" },
                { value: "10–15%", label: "Minimum Down (SBA)" },
                { value: "$15M", label: "Maximum Loan" }
              ].map((s, i) => (
                <div key={i} className="text-center py-2">
                  <div className="text-xl font-bold text-[#C8A661]">{s.value}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Loan Types */}
        <section className="py-14 bg-muted/30">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold mb-2">Loan Programs Available</h2>
              <p className="text-muted-foreground">Multiple structures to fit your situation and timeline</p>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {LOAN_TYPES.map((loan, i) => (
                <Card key={i} className="bg-card">
                  <CardContent className="p-5">
                    <h3 className="font-bold text-foreground mb-1">{loan.name}</h3>
                    <p className="text-muted-foreground text-sm mb-3">{loan.desc}</p>
                    <div className="flex gap-3">
                      <div className="bg-muted/50 rounded px-2 py-1 text-xs">
                        <span className="text-muted-foreground">Rate: </span>
                        <span className="font-semibold text-[#C8A661]">{loan.rate}</span>
                      </div>
                      <div className="bg-muted/50 rounded px-2 py-1 text-xs">
                        <span className="text-muted-foreground">Term: </span>
                        <span className="font-semibold">{loan.term}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Lender Card */}
        <section className="py-16 md:py-20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 text-[#C8A661] border-[#C8A661]/40">Exclusive Funding Partner</Badge>
              <h2 className="text-3xl font-bold mb-3">Your Laundromat Financing Partner</h2>
            </div>
            <div className="space-y-6">
              <Card className="overflow-hidden border-2 border-[#C8A661]/60">
                <div className="h-1 bg-[#C8A661]" />
                <CardContent className="p-6 md:p-8">
                  <div className="flex flex-col md:flex-row md:items-start gap-6">
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-2 mb-3">
                        <Badge className="bg-[#C8A661] text-[#09152B] font-bold">Preferred Partner</Badge>
                        <Badge variant="outline">75+ Lender Network</Badge>
                        <Badge variant="outline">SBA + Conventional + Bridge</Badge>
                      </div>
                      <h3 className="text-2xl font-bold mb-1">ROK Financial</h3>
                      <p className="text-muted-foreground text-sm mb-4">ROK Financial provides a complete laundromat financing solution — from DSCR loans to SBA-backed real estate programs. Get expert guidance on SBA loans, conventional financing, and bridge loans tailored specifically for laundromat owners.</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        {[
                          { label: "Loan Amount", value: "$50K–$5M+" },
                          { label: "Terms", value: "5–25 years" },
                          { label: "SBA Rate", value: "Prime + 2.75%" },
                          { label: "Down Payment", value: "As low as 10%" }
                        ].map((d, i) => (
                          <div key={i} className="bg-muted/40 rounded-lg p-3 text-center">
                            <div className="text-sm font-bold text-[#C8A661]">{d.value}</div>
                            <div className="text-xs text-muted-foreground mt-0.5">{d.label}</div>
                          </div>
                        ))}
                      </div>
                      <div className="grid md:grid-cols-2 gap-1.5">
                        {["Laundromat-specific expertise", "Dexter equipment bundling available", "SBA 7(a) and 504 loan programs", "Conventional and bridge options", "Equipment + real estate packages", "Dedicated laundry industry support"].map((r, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                            <span>{r}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="md:w-52 flex-shrink-0">
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer" data-testid="button-apply-rok">
                        <Button className="w-full bg-[#C8A661] text-[#09152B] font-bold mb-3" size="lg">
                          Get Started with ROK Financial
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </a>
                      <p className="text-xs text-muted-foreground text-center">75+ lender network</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section className="py-16 bg-muted/30">
          <div className="max-w-4xl mx-auto px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-center mb-10">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {FAQS.map((faq, i) => (
                <Card key={i} className="bg-card" data-testid={`card-faq-${i}`}>
                  <CardContent className="p-6">
                    <h3 className="font-bold text-foreground mb-2 flex items-start gap-2">
                      <ChevronRight className="w-4 h-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                      {faq.q}
                    </h3>
                    <p className="text-muted-foreground text-sm pl-6">{faq.a}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 bg-[#09152B]">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Ready to Own Your Building?</h2>
            <p className="text-gray-300 text-lg mb-8 max-w-2xl mx-auto">
              ROK Financial offers complete laundromat financing solutions — from equipment to real estate. Get expert guidance tailored to your needs.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer" data-testid="button-bottom-apply">
                <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-bold px-10">
                  Get Pre-Qualified — ROK Financial
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </a>
            </div>
            <p className="text-gray-500 text-xs mt-6">WashBizHub earns a referral fee from our funding partner. All lending decisions made by the lender. Not a guarantee of approval.</p>
          </div>
        </section>

        <section className="py-12 border-t">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <p className="text-center text-muted-foreground text-sm mb-6 font-medium uppercase tracking-wider">Other Funding Types</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Startup Funding", href: "/startup-funding" },
                { label: "Acquisitions & SBA", href: "/acquisitions-funding" },
                { label: "Equipment Financing", href: "/equipment-funding" },
                { label: "Fast Cash / Working Capital", href: "/fast-cash-funding" },
              ].map((item, i) => (
                <Link key={i} href={item.href}>
                  <Button variant="outline" className="w-full justify-between" data-testid={`link-type-${i}`}>
                    {item.label}
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
