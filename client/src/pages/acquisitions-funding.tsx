import { Link } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2, DollarSign, ArrowRight, Clock, Shield,
  FileText, ChevronRight, Briefcase, Landmark, Users, Phone
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import heroBg from '@assets/big_dexter_laundromat_edited_1765730805723.jpg';

import { MYPARTNER_FINANCING_LINK } from '@/data/fundingTypes';
const AFFILIATE_LINK = MYPARTNER_FINANCING_LINK;

const ACQUISITION_STEPS = [
  { step: "01", title: "Get Pre-Qualified", desc: "Know your budget before you start shopping. Takes 10–15 minutes with ROK Financial." },
  { step: "02", title: "Find & Analyze the Deal", desc: "Review P&L, tax returns, utility bills, and equipment condition. Use WashBizHub's valuation tools." },
  { step: "03", title: "Submit Full Application", desc: "Provide seller's 2–3 years financials, your returns, bank statements, and purchase agreement." },
  { step: "04", title: "Close & Take Ownership", desc: "SBA loans close in 45–90 days. Conventional and specialty acquisition loans can close in 30–60 days." },
];

const FAQS = [
  {
    q: "What is the best loan for buying an existing laundromat?",
    a: "SBA 7(a) loans offer the best combination of rates (Prime + 2.75%) and terms (10–25 years) with only 10% down. ROK Financial can connect you with preferred SBA lenders and help structure financing that covers the acquisition price, working capital, and even equipment upgrades."
  },
  {
    q: "How much do I need to put down to buy a laundromat?",
    a: "SBA 7(a) loans require 10–20% down. Conventional commercial loans typically require 20–25%. Seller financing can sometimes reduce the required down payment, and some operators layer SBA with seller carry-back to minimize cash out of pocket."
  },
  {
    q: "Do I need laundromat experience to get acquisition financing?",
    a: "Not necessarily. ROK Financial works with lenders that use story-based underwriting, evaluating the business's historical cash flow more than your industry experience. Having relevant business experience or bringing on a manager with laundromat background strengthens your application."
  },
  {
    q: "Can I buy a laundromat with an SBA loan?",
    a: "Yes — SBA 7(a) loans are the most common financing vehicle for laundromat acquisitions. They cover the purchase price, working capital, and even equipment upgrades. ROK Financial partners with preferred SBA lenders who offer competitive terms for laundromat acquisitions."
  },
  {
    q: "How long does acquisition financing take to close?",
    a: "SBA 7(a) loans typically close in 45–90 days. Conventional acquisition loans close in 30–60 days. Having all documentation ready (3 years of seller financials, your tax returns, purchase agreement) can significantly speed up the process."
  }
];

export default function AcquisitionsFunding() {
  return (
    <>
      <SEO
        title="Laundromat Acquisition Financing — SBA Loans & More"
        description="Finance your laundromat purchase with SBA 7(a) loans, seller financing, or equipment-backed lending. Get pre-qualified through ROK Financial in minutes."
        canonicalUrl="/acquisitions-funding"
        keywords={[
          'laundromat acquisition financing',
          'buy existing laundromat loan',
          'SBA 7a laundromat loan',
          'laundromat acquisition SBA',
          'buying laundromat financing',
          'laundromat business acquisition loan',
          'multi-unit laundromat financing',
          'laundromat purchase financing'
        ]}
        faqs={FAQS.map(f => ({ question: f.q, answer: f.a }))}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Funding", url: "/funding" },
          { name: "Acquisitions & SBA", url: "/acquisitions-funding" }
        ]}
      />

      <div className="min-h-screen bg-background">

        <section className="relative min-h-[500px] flex items-center overflow-hidden">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${heroBg})` }} />
          <div className="absolute inset-0 bg-[#09152B]/90" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09152B] via-transparent to-[#09152B]/60" />
          <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8 py-20 w-full">
            <div className="max-w-2xl">
              <Badge className="mb-6 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/40">
                <Landmark className="w-3 h-3 mr-1.5" />
                ROK Financial — 75+ Lender Network
              </Badge>
              <h1 className="text-5xl md:text-6xl font-black text-white mb-4 leading-tight tracking-tight uppercase" style={{ fontFamily: 'Bebas Neue, Impact, sans-serif' }}>
                Buy a Laundromat<br />
                <span className="text-[#C8A661]">With as Little as 10% Down</span>
              </h1>
              <p className="text-xl text-gray-200 mb-8 max-w-xl">
                SBA 7(a) loans at Prime + 2.75% with 10–25 year terms. Expert advisors for single stores to multi-unit portfolios. One partner for equipment, financing, and store design.
              </p>
              <div className="flex flex-wrap gap-3 mb-8">
                {["10% Down (SBA)", "Nationwide Coverage", "10–25 Year Terms"].map(t => (
                  <div key={t} className="flex items-center gap-2 text-white text-sm bg-white/10 backdrop-blur-sm rounded-md px-3 py-2">
                    <CheckCircle2 className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                    {t}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-4">
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                  <Button size="lg" className="bg-[#C8A661] hover:bg-[#b8965a] text-[#09152B] font-bold text-base px-8" data-testid="button-hero-apply">
                    Get Pre-Qualified Now
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </a>
                <Link href="/funding">
                  <Button size="lg" variant="outline" className="border-white/50 text-white hover:bg-white/10 backdrop-blur-sm">
                    All Funding Types
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className="bg-[#09152B] border-b border-[#C8A661]/20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8 py-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { value: "Prime + 2.75%", label: "SBA 7(a) Rate" },
                { value: "10–25 Years", label: "Loan Terms" },
                { value: "$1K–$15M", label: "Loan Range" },
                { value: "Nationwide", label: "Coverage" }
              ].map((s, i) => (
                <div key={i} className="text-center py-2">
                  <div className="text-xl font-bold text-[#C8A661]">{s.value}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <section className="py-16 md:py-20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 text-[#C8A661] border-[#C8A661]/40">Your Acquisition Partner</Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-3">Why Finance Through ROK Financial</h2>
              <p className="text-muted-foreground text-lg">One partner for equipment, financing, store design, and ongoing support.</p>
            </div>
            <div className="space-y-6">
              <Card className="overflow-hidden border-2 border-[#C8A661]/60">
                <div className="h-1 bg-[#C8A661]" />
                <CardContent className="p-6 md:p-8">
                  <div className="flex flex-col md:flex-row md:items-start gap-6">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <Badge className="bg-[#C8A661] text-[#09152B] font-bold">Authorized Dexter Distributor</Badge>
                        <Badge variant="outline">Nationwide Coverage</Badge>
                        <Badge variant="outline">SBA & Conventional</Badge>
                      </div>
                      <h3 className="text-2xl font-bold mb-1">ROK Financial — 75+ Lender Network</h3>
                      <p className="text-muted-foreground text-sm mb-4">ROK Financial connects you with 75+ lenders to find the best rates for your laundromat acquisition. Competitive terms specifically designed for the laundry industry.</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        {[
                          { label: "Loan Amount", value: "$1K–$15M" },
                          { label: "SBA Terms", value: "10–25 years" },
                          { label: "Rate", value: "Prime + 2.75%" },
                          { label: "Consultation", value: "Free" }
                        ].map((d, i) => (
                          <div key={i} className="bg-muted/40 rounded-lg p-3 text-center">
                            <div className="text-sm font-bold text-[#C8A661]">{d.value}</div>
                            <div className="text-xs text-muted-foreground mt-0.5">{d.label}</div>
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                        {[
                          "SBA 7(a) & conventional loan options",
                          "10% down payment (SBA 7a)",
                          "Factory-direct Dexter equipment pricing",
                          "Acquisition + equipment upgrade bundling",
                          "Professional store design & layout",
                          "Nationwide coverage & expert consultation"
                        ].map((r, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                            <span>{r}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="md:w-52 flex-shrink-0">
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                        <Button className="w-full bg-[#C8A661] text-[#09152B] font-bold mb-3" size="lg" data-testid="button-apply-rok">
                          Get Pre-Qualified
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </a>
                      <p className="text-xs text-muted-foreground text-center">Free consultation · No obligation</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="py-16 bg-muted/30">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-3">The Acquisition Process</h2>
              <p className="text-muted-foreground">From pre-qualification to keys in hand</p>
            </div>
            <div className="grid md:grid-cols-4 gap-6">
              {ACQUISITION_STEPS.map((step, i) => (
                <div key={i} className="text-center">
                  <div className="h-14 w-14 rounded-full bg-[#09152B] text-[#C8A661] font-black text-lg flex items-center justify-center mx-auto mb-4">
                    {parseInt(step.step)}
                  </div>
                  <h3 className="font-bold text-foreground mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16">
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

        <section className="py-16 bg-[#09152B]">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Ready to Buy Your Laundromat?</h2>
            <p className="text-gray-300 text-lg mb-8 max-w-2xl mx-auto">
              Start with a free consultation through ROK Financial — get expert guidance on financing, equipment, and store design all in one place.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-bold px-10" data-testid="button-bottom-apply">
                  Get Pre-Qualified
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </a>
              <Link href="/funding-wizard">
                <Button size="lg" variant="outline" className="border-white/40 text-white hover:bg-white/10">
                  Use the Funding Wizard
                </Button>
              </Link>
            </div>
            <p className="text-gray-500 text-xs mt-6">WashBizHub earns a referral fee from partners. All lending decisions made by the lender. Not a guarantee of approval.</p>
          </div>
        </section>

        <section className="py-12 border-t">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <p className="text-center text-muted-foreground text-sm mb-6 font-medium uppercase tracking-wider">Other Funding Types</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Startup Funding", href: "/startup-funding" },
                { label: "Equipment Financing", href: "/equipment-funding" },
                { label: "Commercial Real Estate", href: "/real-estate-funding" },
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
