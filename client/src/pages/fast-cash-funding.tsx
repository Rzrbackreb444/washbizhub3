import { Link } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2, DollarSign, ArrowRight, Clock,
  ChevronRight, Zap, AlertCircle
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import heroBg from '@assets/AdobeStock_111864759_1767586475572.webp';

import { PREFERRED_FUNDING_GROUP_LINK } from '@/data/fundingTypes';
const AFFILIATE_LINK = PREFERRED_FUNDING_GROUP_LINK;

const USE_CASES = [
  { title: "Emergency Equipment Repair", desc: "Broken washer mid-season? Get cash same day to keep machines running." },
  { title: "Payroll & Staffing", desc: "Cash flow gap between peak and slow seasons covered instantly." },
  { title: "Utility Bills", desc: "Keep the lights and water on while waiting for revenue to catch up." },
  { title: "Inventory & Supplies", desc: "Detergent, bags, hangers — stock up before a busy period." },
  { title: "Marketing & Promotions", desc: "Launch a grand opening or seasonal campaign without waiting." },
  { title: "Opportunity Capital", desc: "Grab a deal on used equipment or a lease before someone else does." },
];

const FAQS = [
  {
    q: "What is a merchant cash advance (MCA) for laundromats?",
    a: "An MCA gives you a lump sum upfront in exchange for a percentage of your daily card sales. Repayment is automatic and scales with your revenue — on slow days you pay less, on busy days more. Factor rates typically range from 1.1x to 1.5x, meaning you repay $1.10–$1.50 for every $1.00 borrowed."
  },
  {
    q: "How fast can I actually get the money?",
    a: "Preferred Funding Group offers fast-track funding for approved applications. Most approvals happen within 24–48 hours with minimal documentation — primarily recent bank statements and valid ID."
  },
  {
    q: "What credit score do I need?",
    a: "Preferred Funding Group focuses primarily on your revenue and cash flow rather than credit history. They work with a wide range of credit profiles to help laundromat owners access the capital they need."
  },
  {
    q: "Is fast cash funding more expensive than bank loans?",
    a: "Yes — revenue-based funding carries higher effective rates than SBA or conventional loans in exchange for speed, ease of qualification, and no collateral. It's the right tool when speed matters more than cost, or when you don't qualify for traditional financing. Use it for short-term gaps, not long-term capital."
  },
  {
    q: "Can I get fast cash if my laundromat is new?",
    a: "Preferred Funding Group typically requires 6+ months in business. If you're under 6 months, reach out directly — they may be able to structure a solution based on your equipment package and projected revenue."
  }
];

export default function FastCashFunding() {
  return (
    <>
      <SEO
        title="Fast Cash for Laundromats — Same-Day Working Capital"
        description="Same-day working capital for laundromat owners through Preferred Funding Group. $5K-$2M. Fast approval for emergency capital needs."
        canonicalUrl="/fast-cash-funding"
        keywords={[
          'laundromat working capital loan',
          'fast cash laundromat',
          'merchant cash advance laundromat',
          'same day laundromat funding',
          'emergency laundromat capital',
          'laundromat revenue based financing',
          'preferred funding group laundromat',
          'quick laundromat business loan'
        ]}
        faqs={FAQS.map(f => ({ question: f.q, answer: f.a }))}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Funding", url: "/funding" },
          { name: "Fast Cash", url: "/fast-cash-funding" }
        ]}
      />

      <div className="min-h-screen bg-background">

        {/* Hero */}
        <section className="relative min-h-[460px] flex items-center overflow-hidden">
          <div className="absolute inset-0 bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${heroBg})` }} aria-hidden="true" />
          <div className="absolute inset-0 bg-[#09152B]/90" aria-hidden="true" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09152B] via-transparent to-[#09152B]/60" aria-hidden="true" />
          <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8 py-20 w-full">
            <div className="max-w-2xl">
              <Badge className="mb-6 bg-green-500/20 text-green-400 border-green-500/40">
                <Zap className="w-3 h-3 mr-1.5" />
                Preferred Funding Group
              </Badge>
              <h1 className="text-5xl md:text-6xl font-black text-white mb-4 leading-tight tracking-tight uppercase" style={{ fontFamily: 'Bebas Neue, Impact, sans-serif' }}>
                Cash in Your Account<br />
                <span className="text-green-400">Today.</span>
              </h1>
              <p className="text-xl text-gray-200 mb-8 max-w-xl">
                Same-day working capital for laundromat owners. Fast approval. No collateral. $5K–$2M available through Preferred Funding Group.
              </p>
              <div className="flex flex-wrap gap-3 mb-8">
                {["Fast Approval", "Same-Day Funding", "Equipment + Capital Solutions"].map(t => (
                  <div key={t} className="flex items-center gap-2 text-white text-sm bg-white/10 backdrop-blur-sm rounded-md px-3 py-2">
                    <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0" />
                    {t}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-4">
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer" data-testid="button-hero-apply">
                  <Button size="lg" className="bg-green-500 hover:bg-green-600 text-white font-bold text-base px-8">
                    Get Cash Today — Apply Now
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
        <div className="bg-[#09152B] border-b border-green-500/20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8 py-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { value: "$5K–$2M", label: "Funding Range" },
                { value: "Fast", label: "Approval Speed" },
                { value: "Flexible", label: "Credit Requirements" },
                { value: "Same Day", label: "Funding Available" }
              ].map((s, i) => (
                <div key={i} className="text-center py-2">
                  <div className="text-xl font-bold text-green-400">{s.value}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Use Cases */}
        <section className="py-14 bg-muted/30">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold mb-2">When Fast Cash Makes Sense</h2>
              <p className="text-muted-foreground">Speed over cost — the right tool for urgent, short-term capital needs</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {USE_CASES.map((uc, i) => (
                <div key={i} className="bg-card border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Zap className="w-4 h-4 text-green-500 flex-shrink-0" />
                    <p className="font-semibold text-sm text-foreground">{uc.title}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">{uc.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Lender Card */}
        <section className="py-16 md:py-20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 text-green-500 border-green-500/40">Exclusive Partner</Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-3">Your Funding Partner</h2>
              <p className="text-muted-foreground text-lg">Preferred Funding Group offer fast, flexible funding tailored for laundromat owners.</p>
            </div>
            <div className="space-y-6">
              <Card className="overflow-hidden border-2 border-green-500/50">
                <div className="h-1 bg-green-500" />
                <CardContent className="p-6 md:p-8">
                  <div className="flex flex-col md:flex-row md:items-start gap-6">
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-2 mb-3">
                        <Badge className="bg-green-600 text-white font-bold">Preferred Partner</Badge>
                        <Badge variant="outline">Equipment + Capital</Badge>
                        <Badge variant="outline">Fast-Track Funding</Badge>
                      </div>
                      <h3 className="text-2xl font-bold mb-1">Preferred Funding Group</h3>
                      <p className="text-muted-foreground text-sm mb-4">Preferred Funding Group delivers fast working capital and revenue-based financing solutions built specifically for laundromat owners. From emergency repairs to full retool projects, get the funding you need with speed and flexibility.</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        {[
                          { label: "Amount", value: "$5K–$2M" },
                          { label: "Terms", value: "Flexible" },
                          { label: "Factor Rate", value: "Competitive" },
                          { label: "Approval", value: "Fast-Track" }
                        ].map((d, i) => (
                          <div key={i} className="bg-muted/40 rounded-lg p-3 text-center">
                            <div className="text-sm font-bold text-green-600">{d.value}</div>
                            <div className="text-xs text-muted-foreground mt-0.5">{d.label}</div>
                          </div>
                        ))}
                      </div>
                      <div className="grid md:grid-cols-2 gap-1.5">
                        {[
                          "Flexible credit requirements",
                          "6+ months in business",
                          "Equipment + working capital solutions",
                          "No collateral required",
                          "Same-day funding available",
                          "Streamlined application process"
                        ].map((r, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                            <span>{r}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="md:w-52 flex-shrink-0">
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer" data-testid="button-apply-pfg">
                        <Button className="w-full bg-green-600 text-white font-bold mb-3" size="lg">
                          Apply — Get Cash Today
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </a>
                      <p className="text-xs text-muted-foreground text-center">Fast funding · No upfront fees</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Cost warning */}
            <div className="mt-8 bg-[#C8A661]/10 dark:bg-[#C8A661]/10 border border-[#C8A661]/30 dark:border-[#C8A661]/30 rounded-lg p-5 flex gap-3">
              <AlertCircle className="w-5 h-5 text-[#C8A661] flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#C8A661] dark:text-[#C8A661] text-sm mb-1">Important: Fast Cash Costs More</p>
                <p className="text-[#C8A661] dark:text-[#C8A661] text-sm">Revenue-based funding carries higher effective rates than SBA or conventional loans. A 1.3x factor rate on $100,000 means you repay $130,000. Use fast cash for short-term needs, not long-term capital. If you have time, explore our <Link href="/acquisitions-funding" className="underline font-medium">SBA Loan options</Link> instead.</p>
              </div>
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
                      <ChevronRight className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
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
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Need Cash Today?</h2>
            <p className="text-gray-300 text-lg mb-8 max-w-2xl mx-auto">
              Preferred Funding Group offer fast-track funding built for laundromat owners. Apply now to get started.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer" data-testid="button-bottom-apply">
                <Button size="lg" className="bg-green-500 hover:bg-green-600 text-white font-bold px-10">
                  Apply Now — Same-Day Funding
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </a>
            </div>
            <p className="text-gray-500 text-xs mt-6">WashBizHub earns a referral fee from lending partners. All lending decisions made by the lender. Not a guarantee of approval.</p>
          </div>
        </section>

        <section className="py-12 border-t">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <p className="text-center text-muted-foreground text-sm mb-6 font-medium uppercase tracking-wider">Lower-Cost Alternatives</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Startup Funding (Up to $500K)", href: "/startup-funding" },
                { label: "Acquisitions & SBA Loans", href: "/acquisitions-funding" },
                { label: "Equipment Financing", href: "/equipment-funding" },
                { label: "Commercial Real Estate", href: "/real-estate-funding" },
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
