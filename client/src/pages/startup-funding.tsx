import { Link } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2, DollarSign, CreditCard, ArrowRight, Clock,
  Shield, FileText, Phone, Star, ChevronRight, Users, Zap
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import heroBg from '@assets/AdobeStock_507641449_1765330269999.webp';

import { MYPARTNER_FINANCING_LINK } from '@/data/fundingTypes';
const AFFILIATE_LINK = MYPARTNER_FINANCING_LINK;

const FAQS = [
  {
    q: "Do I need an existing business to qualify?",
    a: "No. The term loan program has no minimum time in business. You can be a brand-new startup. The business credit card program does require an established business entity (LLC or corporation)."
  },
  {
    q: "Will this hurt my personal credit score?",
    a: "The term loan will appear on your personal credit because it's based on your personal credit profile. The business credit card program reports ONLY to the business, protecting your personal credit score entirely."
  },
  {
    q: "How long does the process take?",
    a: "Term loans typically fund in 7-15 business days once all documents are received. Business credit cards are often approved in 24-48 hours. Having your 2 years of tax returns ready speeds everything up."
  },
  {
    q: "Can I combine both programs?",
    a: "Yes. Many laundromat operators use the term loan for the bulk of their startup capital and layer in business credit cards for 0% interest working capital on top. ROK Financial can help you structure both together."
  },
  {
    q: "What if my credit score is below 680?",
    a: "The personal credit programs require 680+ on all 3 bureaus. If you're below that, contact ROK Financial to discuss alternative funding options including revenue-based programs with no minimum credit requirement."
  }
];

export default function StartupFunding() {
  return (
    <>
      <SEO
        title="Startup Laundromat Funding — Up to $500K, No History"
        description="Get up to $500,000 to start a laundromat with no business history required. Revenue-based and asset-backed options available."
        canonicalUrl="/startup-funding"
        keywords={[
          'laundromat startup funding',
          'first time laundromat owner financing',
          'unsecured laundromat loan',
          'personal credit laundromat loan',
          'startup laundromat no business history',
          'laundromat business credit card',
          'how to buy a laundromat with no money',
          'laundromat startup capital'
        ]}
        faqs={FAQS.map(f => ({ question: f.q, answer: f.a }))}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Funding", url: "/funding" },
          { name: "Startup Funding", url: "/startup-funding" }
        ]}
      />

      <div className="min-h-screen bg-background">

        {/* Hero */}
        <section className="relative min-h-[520px] flex items-center overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${heroBg})` }}
          />
          <div className="absolute inset-0 bg-[#09152B]/90" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09152B] via-transparent to-[#09152B]/60" />
          <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8 py-20 w-full">
            <div className="max-w-2xl">
              <Badge className="mb-6 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/40">
                <Star className="w-3 h-3 mr-1.5" />
                ROK Financial — 75+ Lender Network
              </Badge>
              <h1 className="text-5xl md:text-6xl font-black text-white mb-4 leading-tight tracking-tight uppercase" style={{ fontFamily: 'Bebas Neue, Impact, sans-serif', letterSpacing: '0.02em' }}>
                Qualify for Up to<br />
                <span className="text-[#C8A661]">$500,000 Today</span>
              </h1>
              <p className="text-xl text-gray-200 mb-8 max-w-xl">
                Unsecured funding programs for first-time laundromat owners. No business history. No collateral. Fund in 7–15 days.
              </p>
              <div className="flex flex-wrap gap-3 mb-8">
                {["No Collateral Required", "No Business History Needed", "Fixed Monthly Payments"].map(t => (
                  <div key={t} className="flex items-center gap-2 text-white text-sm bg-white/10 backdrop-blur-sm rounded-md px-3 py-2">
                    <CheckCircle2 className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                    {t}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-4">
                <Button
                  size="lg"
                  className="bg-[#C8A661] hover:bg-[#b8965a] text-[#09152B] font-bold text-base px-8"
                  onClick={() => window.open(AFFILIATE_LINK, '_blank')}
                  data-testid="button-hero-apply"
                >
                  Get Pre-Qualified — Free Consultation
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
                <Link href="/funding">
                  <Button size="lg" variant="outline" className="border-white/50 text-white hover:bg-white/10 backdrop-blur-sm">
                    Compare All Funding Types
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Quick stats bar */}
        <div className="bg-[#09152B] border-b border-[#C8A661]/20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8 py-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { value: "$500,000", label: "Maximum Funding" },
                { value: "9–15%", label: "Interest Rate (Term Loans)" },
                { value: "7–15 Days", label: "Time to Fund" },
                { value: "680+", label: "Minimum Credit Score" }
              ].map((s, i) => (
                <div key={i} className="text-center py-2">
                  <div className="text-xl font-bold text-[#C8A661]">{s.value}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Programs */}
        <section className="py-16 md:py-20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 text-[#C8A661] border-[#C8A661]/40">
                Unsecured Funding Programs
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Two Programs, One Application</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Choose the path that fits your situation — or combine both for maximum startup capital.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Term Loans */}
              <Card className="overflow-hidden border-2 border-[#C8A661]/60 relative">
                <div className="absolute top-0 left-0 right-0 h-1 bg-[#C8A661]" />
                <div className="bg-[#09152B] p-6">
                  <div className="flex items-center justify-between mb-2">
                    <Badge className="bg-[#C8A661] text-[#09152B] font-bold">Most Popular</Badge>
                    <CreditCard className="w-6 h-6 text-[#C8A661]" />
                  </div>
                  <h3 className="text-2xl font-black text-white tracking-wide uppercase" style={{ fontFamily: 'Bebas Neue, Impact, sans-serif' }}>
                    5 or 7 Year Term Loans
                  </h3>
                  <p className="text-[#C8A661] text-sm mt-1">Up to $500,000 · Unsecured · Fixed Rate</p>
                </div>
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-3">
                    {[
                      "Rates range from 9–15% (based on personal credit strength)",
                      "No minimum time in business — startups welcome",
                      "Fixed monthly payment — no surprises",
                      "No upfront fees or down payment",
                      "Full liquidity immediately upon funding",
                      "Funding in 7–15 business days",
                      "No assets or collateral required",
                      "No prepayment penalty"
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <CheckCircle2 className="w-4 h-4 text-[#C8A661] flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-foreground">{item}</span>
                      </div>
                    ))}
                  </div>

                  <div className="bg-muted/40 rounded-lg p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Requirements</p>
                    <div className="space-y-2">
                      <div className="flex items-start gap-2">
                        <Shield className="w-4 h-4 text-[#C8A661] flex-shrink-0 mt-0.5" />
                        <span className="text-sm">680+ Personal Credit scores on all 3 bureaus</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <FileText className="w-4 h-4 text-[#C8A661] flex-shrink-0 mt-0.5" />
                        <span className="text-sm">2 years personal tax returns showing $50,000+ taxable income</span>
                      </div>
                    </div>
                  </div>

                  <Button
                    className="w-full bg-[#C8A661] text-[#09152B] font-bold"
                    size="lg"
                    onClick={() => window.open(AFFILIATE_LINK, '_blank')}
                    data-testid="button-apply-term-loan"
                  >
                    Apply for Term Loan
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>

              {/* Business Credit Cards */}
              <Card className="overflow-hidden border-2 border-border relative">
                <div className="absolute top-0 left-0 right-0 h-1 bg-[#09152B]" />
                <div className="bg-[#09152B]/90 p-6">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline" className="border-[#C8A661]/50 text-[#C8A661]">0% Intro Rate</Badge>
                    <Zap className="w-6 h-6 text-[#C8A661]" />
                  </div>
                  <h3 className="text-2xl font-black text-white tracking-wide uppercase" style={{ fontFamily: 'Bebas Neue, Impact, sans-serif' }}>
                    Business Credit Card Program
                  </h3>
                  <p className="text-[#C8A661] text-sm mt-1">0% for 6–12 months · Reports to Business Only</p>
                </div>
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-3">
                    {[
                      "0% interest for 6–12 months intro period",
                      "No minimum length of time in business",
                      "Stated income — minimal documentation",
                      "No upfront fees",
                      "Reports ONLY to the business credit bureaus",
                      "Protects your personal credit score entirely",
                      "Multiple cards can be stacked for higher limits",
                      "Revolving credit line — reuse as you pay down"
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-foreground">{item}</span>
                      </div>
                    ))}
                  </div>

                  <div className="bg-muted/40 rounded-lg p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Requirements</p>
                    <div className="space-y-2">
                      <div className="flex items-start gap-2">
                        <Shield className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                        <span className="text-sm">700+ Personal Credit Scores on all 3 bureaus</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <FileText className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                        <span className="text-sm">Established Business Entity (LLC or Corporation)</span>
                      </div>
                    </div>
                  </div>

                  <Button
                    className="w-full bg-[#09152B] text-white font-bold hover:bg-[#1a2f50]"
                    size="lg"
                    onClick={() => window.open(AFFILIATE_LINK, '_blank')}
                    data-testid="button-apply-credit-card"
                  >
                    Apply for Business Credit Cards
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Quick Comparison Table */}
        <section className="py-12 bg-muted/30">
          <div className="max-w-4xl mx-auto px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-center mb-8">Side-by-Side Comparison</h2>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#09152B] text-white">
                    <th className="text-left py-4 px-5 font-semibold">Feature</th>
                    <th className="text-center py-4 px-5 font-semibold text-[#C8A661]">5–7 Year Term Loan</th>
                    <th className="text-center py-4 px-5 font-semibold">Business Credit Cards</th>
                  </tr>
                </thead>
                <tbody className="bg-card divide-y divide-border">
                  {[
                    ["Maximum Amount", "$500,000", "Varies by profile"],
                    ["Interest Rate", "9–15% fixed", "0% for 6–12 months"],
                    ["Minimum Credit Score", "680+ (all 3 bureaus)", "700+ (all 3 bureaus)"],
                    ["Repayment", "Fixed monthly, 5–7 years", "Revolving (minimum monthly)"],
                    ["Collateral Required", "None", "None"],
                    ["Time in Business", "Not required", "Not required"],
                    ["Funding Speed", "7–15 business days", "24–48 hours"],
                    ["Reports To", "Personal credit", "Business credit only"],
                    ["Best For", "Full build-out capital", "Working capital + credit building"],
                  ].map(([feature, term, card], i) => (
                    <tr key={i} className={i % 2 === 0 ? "bg-card" : "bg-muted/20"}>
                      <td className="py-3 px-5 font-medium text-foreground">{feature}</td>
                      <td className="py-3 px-5 text-center text-[#C8A661] font-medium">{term}</td>
                      <td className="py-3 px-5 text-center text-muted-foreground">{card}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Process */}
        <section className="py-16 md:py-20">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-3">How It Works</h2>
              <p className="text-muted-foreground text-lg">Three steps from application to funded</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  step: "01",
                  icon: FileText,
                  title: "Apply",
                  desc: "Reach out to ROK Financial for a free consultation. Provide your 2 years of tax returns and basic personal info to get started.",
                  detail: "5–10 minute application"
                },
                {
                  step: "02",
                  icon: Phone,
                  title: "Consult",
                  desc: "A ROK Financial specialist reviews your profile and structures the best combination of term loans and business cards for your situation.",
                  detail: "Same-day or next-day call"
                },
                {
                  step: "03",
                  icon: DollarSign,
                  title: "Funded",
                  desc: "Funds deposited directly to your account. Term loans fund in 7–15 business days. Business cards arrive in 1–2 weeks.",
                  detail: "7–15 business days"
                }
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className="text-center relative">
                    {i < 2 && (
                      <div className="hidden md:block absolute top-8 left-[60%] w-[calc(100%-20px)] h-px bg-[#C8A661]/30" />
                    )}
                    <div className="relative inline-flex">
                      <div className="h-16 w-16 rounded-full bg-[#09152B] flex items-center justify-center mx-auto mb-4">
                        <Icon className="w-7 h-7 text-[#C8A661]" />
                      </div>
                      <span className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-[#C8A661] text-[#09152B] text-xs font-black flex items-center justify-center">
                        {item.step.replace('0', '')}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold mb-2 text-foreground">{item.title}</h3>
                    <p className="text-muted-foreground text-sm mb-3">{item.desc}</p>
                    <Badge variant="outline" className="text-[#C8A661] border-[#C8A661]/40 text-xs">
                      {item.detail}
                    </Badge>
                  </div>
                );
              })}
            </div>
            <div className="text-center mt-12">
              <Button
                size="lg"
                className="bg-[#C8A661] text-[#09152B] font-bold px-10 text-base"
                onClick={() => window.open(AFFILIATE_LINK, '_blank')}
                data-testid="button-process-apply"
              >
                Start Your Application
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              <p className="text-xs text-muted-foreground mt-3">Free consultation · No obligation · Nationwide coverage</p>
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

        {/* Bottom CTA */}
        <section className="py-16 md:py-20 bg-[#09152B]">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <div className="flex items-center justify-center gap-3 mb-6">
              <Users className="w-6 h-6 text-[#C8A661]" />
              <span className="text-[#C8A661] text-sm font-medium">Nick Kremers — WashBizHub Founder &amp; Laundromat Financial Group Executive</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Ready to Fund Your First Laundromat?</h2>
            <p className="text-gray-300 text-lg mb-8 max-w-2xl mx-auto">
              ROK Financial provides nationwide startup funding solutions. The consultation is free and there's no obligation.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button
                size="lg"
                className="bg-[#C8A661] text-[#09152B] font-bold px-10"
                onClick={() => window.open(AFFILIATE_LINK, '_blank')}
                data-testid="button-bottom-apply"
              >
                Get Pre-Qualified — Free Consultation
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              <Link href="/funding">
                <Button size="lg" variant="outline" className="border-white/40 text-white hover:bg-white/10">
                  Explore Other Funding Types
                </Button>
              </Link>
            </div>
            <p className="text-gray-500 text-xs mt-6 max-w-xl mx-auto">
              WashBizHub maintains an affiliate relationship with ROK Financial. All funding decisions are made by the lender. Not a guarantee of approval.
            </p>
          </div>
        </section>

        {/* Other Funding Types Nav */}
        <section className="py-12 border-t">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <p className="text-center text-muted-foreground text-sm mb-6 font-medium uppercase tracking-wider">Other Funding Types</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Acquisitions & SBA", href: "/acquisitions-funding" },
                { label: "Equipment Financing", href: "/equipment-funding" },
                { label: "Commercial Real Estate", href: "/real-estate-funding" },
                { label: "Fast Cash / Working Capital", href: "/fast-cash-funding" },
              ].map((item, i) => (
                <Link key={i} href={item.href}>
                  <Button variant="outline" className="w-full justify-between" data-testid={`link-funding-type-${i}`}>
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
