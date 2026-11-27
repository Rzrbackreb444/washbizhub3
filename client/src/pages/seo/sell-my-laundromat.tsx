import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { InteractiveFAQ } from "@/components/InteractiveFAQ";
import { RelatedBlogPosts } from "@/components/RelatedBlogPosts";
import {
  ArrowRight, CheckCircle, Shield, Users, X,
  BarChart3, FileText, Clock,
  Handshake, Star, Target, Award, Eye,
  Calculator, Brain, Lock, ChevronRight, Zap
} from "lucide-react";

const SELLER_FAQS = [
  { question: "How does WashBizHub help me sell my laundromat?", answer: "WashBizHub provides a full-service selling experience. You submit your business details, our team reviews and optimizes your listing, connects you with our broker network, and markets your laundromat to qualified industry professionals. Our AI tools produce the same analysis a $5,000 consultant would deliver — in minutes instead of weeks." },
  { question: "What does it cost to list my laundromat for sale?", answer: "Submitting your laundromat details is free. Showcase listings ($99/mo) get featured placement and CLEANBI scoring. Diamond listings ($299/mo) get full-service support including broker matching, social promotion, and email blasts to our entire buyer database. Our broker partners earn their commission only when your deal closes." },
  { question: "How is WashBizHub different from hiring a consultant?", answer: "A traditional laundromat consultant charges $3,000-$10,000 for a market analysis and takes 2-4 weeks. WashBizHub's AI delivers the same 17-factor location analysis, demographic breakdown, competitive mapping, and financial projections — instantly. Plus you get exposure to qualified buyers that no consultant can offer." },
  { question: "How is WashBizHub different from BizBuySell?", answer: "Generic sites list everything from pizza shops to gas stations. WashBizHub is built exclusively for laundromats. Every listing gets a CLEANBI location score, AI-powered financial analysis, and exposure to the only laundromat-specific buyer community in the industry. Our buyers aren't browsing — they're actively looking for laundromats." },
  { question: "How long does it take to sell through WashBizHub?", answer: "Well-priced laundromats with clean financials typically sell within 3-6 months. Our AI valuation tools help you price correctly from day one — overpricing is the #1 reason deals stall. Our broker network actively matches your listing with pre-qualified buyers." },
  { question: "How much is my laundromat worth?", answer: "Most laundromats sell for 2.0x-3.5x SDE (Seller's Discretionary Earnings). A laundromat making $100,000 SDE/year is worth $200,000-$350,000. Use our free Valuation Calculator for a personalized 4-method estimate — the same analysis consultants charge thousands for." },
  { question: "What information do I need to submit?", answer: "Start with location, asking price, revenue, machine count, and lease details. The more you provide (equipment ages, utility costs, P&L statements, photos), the faster our team can create a listing that attracts serious buyers and commands your asking price." },
  { question: "Will my financial information be protected?", answer: "Absolutely. Sensitive financials are never displayed publicly. Detailed numbers are shared only with pre-qualified buyers who have demonstrated financial capacity. Our NDA-gated system ensures tire-kickers never see your data." },
];

const WHY_US = [
  {
    icon: Zap,
    title: "Minutes, Not Weeks",
    stat: "Instant AI analysis",
    description: "A consultant takes 2-4 weeks and charges $5,000+ for a market analysis. Our AI delivers the same 17-factor CLEANBI analysis in minutes — demographics, competition, traffic, and revenue projections included."
  },
  {
    icon: Users,
    title: "Qualified Buyers",
    stat: "Largest buyer pool",
    description: "No consultant has access to this. The biggest laundromat-specific buyer community in the industry — serious buyers, not random browsers on generic sites."
  },
  {
    icon: Brain,
    title: "AI That Outperforms Consultants",
    stat: "17-factor CLEANBI scoring",
    description: "Our AI analyzes demographics, competition density, traffic patterns, income levels, renter percentages, and 12 more factors. Data-driven, unbiased, and available 24/7."
  },
  {
    icon: Handshake,
    title: "Specialized Broker Network",
    stat: "Laundromat-only brokers",
    description: "We connect you with brokers who only do laundromats — not generalists who list pizza shops on Tuesday and laundromats on Wednesday. They know SDE multiples, lease assignments, and equipment valuations."
  },
  {
    icon: Shield,
    title: "Expert-Reviewed Listings",
    stat: "Quality guarantee",
    description: "Every submission is personally reviewed by our team before going live. We optimize your listing copy, verify details, and position your business to command maximum value."
  },
  {
    icon: Calculator,
    title: "Free Valuation Tools",
    stat: "4-method calculator",
    description: "The same valuation methodology consultants charge $2,000-$5,000 to perform — SDE multiples, comparable sales, asset value, and income capitalization — free and instant."
  },
  {
    icon: Eye,
    title: "Premium Market Exposure",
    stat: "SEO-powered reach",
    description: "Your listing appears on our marketplace, city-specific landing pages, and across our content network. We actively drive qualified buyers to your listing through targeted search visibility."
  },
  {
    icon: Lock,
    title: "NDA-Protected Financials",
    stat: "Controlled access",
    description: "Sensitive financial data stays protected behind our NDA system. Only pre-qualified buyers with verified financial capacity get access to your detailed numbers."
  },
];

const PROCESS_STEPS = [
  {
    step: 1,
    title: "Submit Your Details",
    description: "Tell us about your laundromat — location, financials, equipment, and your goals. Takes 10 minutes.",
    detail: "Our intake form captures everything a qualified buyer needs: revenue, expenses, machine count, lease terms, and more. No commitment required."
  },
  {
    step: 2,
    title: "AI Analysis + Expert Review",
    description: "Our AI runs a full CLEANBI analysis while our team reviews your submission and crafts a premium listing.",
    detail: "You get the same location intelligence a $5,000 consultant would deliver — demographics, competition mapping, revenue projections — plus expert listing optimization."
  },
  {
    step: 3,
    title: "Broker Matching + Market Launch",
    description: "We connect you with specialized laundromat brokers and launch your listing to industry professionals.",
    detail: "Your listing goes live on our marketplace, appears in city-specific pages, and reaches our entire buyer community through targeted promotion."
  },
  {
    step: 4,
    title: "Buyer Qualification + Negotiation",
    description: "Our broker partners screen inquiries, qualify buyers, manage showings, and negotiate the best deal.",
    detail: "You stay focused on running your business. We handle buyer screening, due diligence coordination, and push the deal toward closing."
  },
  {
    step: 5,
    title: "Close + Transition",
    description: "Your broker manages closing, documentation, and buyer transition — ensuring a smooth handoff.",
    detail: "From LOI to closing day: escrow, lease assignment, equipment transfer, vendor introductions. A complete, professional transaction."
  },
];

const VS_CONSULTANT = [
  { feature: "Market & Location Analysis", us: "AI-powered, instant", consultant: "2-4 weeks, manual" },
  { feature: "Cost", us: "Free - $299/mo", consultant: "$3,000 - $10,000+" },
  { feature: "Buyer Access", us: "industry pros", consultant: "Personal network only" },
  { feature: "Availability", us: "24/7, on-demand", consultant: "Business hours, by appointment" },
  { feature: "Data Points Analyzed", us: "17 factors, AI-scored", consultant: "5-8 factors, subjective" },
  { feature: "Valuation Methods", us: "4 methods, instant", consultant: "1-2 methods, weeks" },
  { feature: "Broker Matching", us: "Specialized network", consultant: "Referrals (maybe)" },
  { feature: "Listing Optimization", us: "Expert-reviewed + AI", consultant: "Not included" },
  { feature: "Ongoing Support", us: "Through closing", consultant: "Per engagement" },
];

export default function SellMyLaundromat() {
  return (
    <>
      <SEO
        title="Sell My Laundromat — Smarter Than a Consultant, Faster Than a Broker | WashBizHub"
        description="Sell your laundromat with AI-powered analysis that replaces $5,000 consultants. CLEANBI scoring, broker matching, and 80,000+ buyers."
        canonicalUrl="/sell-my-laundromat"
        ogType="website"
        keywords={[
          "sell my laundromat",
          "sell a laundromat",
          "how to sell a laundromat",
          "sell laundromat fast",
          "laundromat for sale by owner",
          "sell coin laundry business",
          "laundromat broker",
          "laundromat business broker",
          "how much is my laundromat worth",
          "laundromat exit strategy",
          "selling a laundromat tips",
          "laundromat valuation consultant"
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Marketplace", url: "/marketplace" },
          { name: "Sell My Laundromat", url: "/sell-my-laundromat" }
        ]}
        faqs={SELLER_FAQS}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "Service",
          "name": "WashBizHub Laundromat Selling Service",
          "description": "AI-powered laundromat selling platform with CLEANBI analysis, expert listing review, and specialized broker network. Replaces $5,000+ consultant engagements.",
          "provider": {
            "@type": "Organization",
            "name": "WashBizHub",
            "url": "https://washbizhub.com"
          },
          "serviceType": "Business Brokerage Platform",
          "areaServed": { "@type": "Country", "name": "United States" }
        }}
        author={{ name: "Nick Kremers", expertise: "Founder & Laundromat Industry Expert", credentials: "Third-generation laundromat professional" }}
      />

      <div className="min-h-screen bg-background">
        {/* Hero */}
        <section className="relative py-20 md:py-28 bg-gradient-to-b from-[#0A1628] via-[#0d2240] to-[#0A1628] overflow-hidden" data-testid="section-sell-hero">
          <div className="absolute inset-0 bg-gradient-to-r from-[#C8A661]/5 via-transparent to-[#C8A661]/5" />
          <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
            <div className="text-center max-w-4xl mx-auto">
              <Badge className="mb-5 bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/30" data-testid="badge-sell-hero">
                <Award className="w-3 h-3 mr-1" />
                Smarter Than a Consultant. Faster Than a Broker.
              </Badge>
              <h1 className="text-3xl md:text-5xl lg:text-6xl font-black text-white mb-6 leading-tight" data-testid="text-sell-headline">
                Sell Your Laundromat<br />
                <span className="text-[#C8A661]">For What It's Actually Worth</span>
              </h1>
              <p className="text-lg md:text-xl text-gray-300 mb-4 max-w-3xl mx-auto leading-relaxed" data-testid="text-sell-subheadline">
                Traditional consultants charge $5,000+ and take weeks. WashBizHub delivers the same AI-powered market analysis in minutes — plus connects you with specialized brokers and qualified buyers.
              </p>
              <p className="text-sm text-[#C8A661]/80 mb-10">
                The same intelligence. A fraction of the cost. In a fraction of the time.
              </p>
              <div className="flex flex-wrap gap-4 justify-center mb-12">
                <Link href="/list-your-laundromat">
                  <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-bold text-base" data-testid="button-sell-hero-primary">
                    Start Selling
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
                <Link href="/valuation-calculator">
                  <Button size="lg" variant="outline" className="border-white/30 text-white" data-testid="button-sell-hero-valuation">
                    <Calculator className="w-4 h-4 mr-2" />
                    Free Valuation
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto" data-testid="sell-hero-stats">
                <div className="text-center">
                  <div className="text-2xl md:text-3xl font-black text-[#C8A661]">80,000+</div>
                  <div className="text-xs text-gray-400 mt-1">Qualified Buyers</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl md:text-3xl font-black text-white">17</div>
                  <div className="text-xs text-gray-400 mt-1">AI Analysis Factors</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl md:text-3xl font-black text-white">Minutes</div>
                  <div className="text-xs text-gray-400 mt-1">Not Weeks</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl md:text-3xl font-black text-white">90%</div>
                  <div className="text-xs text-gray-400 mt-1">Less Than Consultants</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Consultant vs WashBizHub */}
        <section className="py-16 md:py-24 bg-muted/30" data-testid="section-vs-consultant">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-14">
              <Badge className="mb-4 bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20">
                <Target className="w-3 h-3 mr-1" /> The Real Comparison
              </Badge>
              <h2 className="text-2xl md:text-4xl font-black text-foreground mb-4">
                Why Pay a Consultant $5,000+<br />
                When AI Delivers Better Results?
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Traditional consultants rely on experience and gut feel. Our AI analyzes 17 data-driven factors, cross-references thousands of comparable locations, and delivers results in minutes — not weeks.
              </p>
            </div>

            <Card className="border overflow-visible" data-testid="comparison-table">
              <CardContent className="p-0">
                <div className="grid grid-cols-3 gap-0">
                  <div className="p-4 border-b border-r font-bold text-sm text-muted-foreground"></div>
                  <div className="p-4 border-b border-r text-center font-bold text-sm text-[#C8A661]">WashBizHub</div>
                  <div className="p-4 border-b text-center font-bold text-sm text-muted-foreground">Traditional Consultant</div>
                  {VS_CONSULTANT.map((row, i) => (
                    <div key={i} className="contents">
                      <div className={`p-4 ${i < VS_CONSULTANT.length - 1 ? 'border-b' : ''} border-r text-sm font-medium text-foreground`}>{row.feature}</div>
                      <div className={`p-4 ${i < VS_CONSULTANT.length - 1 ? 'border-b' : ''} border-r text-center text-sm text-[#C8A661] font-semibold`}>{row.us}</div>
                      <div className={`p-4 ${i < VS_CONSULTANT.length - 1 ? 'border-b' : ''} text-center text-sm text-muted-foreground`}>{row.consultant}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="text-center mt-8">
              <p className="text-sm text-muted-foreground mb-4">
                Our CLEANBI analysis delivers what consultants charge $3,000-$10,000 for. Instantly.
              </p>
              <Link href="/cleanbi-explorer">
                <Button variant="outline" className="border-[#C8A661]/30 text-[#C8A661]">
                  Try CLEANBI Analysis
                  <ArrowRight className="w-3 h-3 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Why WashBizHub */}
        <section className="py-16 md:py-24" data-testid="section-why-us">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-14">
              <Badge className="mb-4 bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20">
                <Star className="w-3 h-3 mr-1" /> Why WashBizHub
              </Badge>
              <h2 className="text-2xl md:text-4xl font-black text-foreground mb-4" data-testid="text-why-us-title">
                Everything a Consultant Does.<br />
                Plus Everything They Can't.
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto text-base">
                A consultant gives you advice. WashBizHub gives you advice, analysis, buyer access, broker matching, and listing optimization — all powered by AI that never sleeps.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
              {WHY_US.map((item, i) => (
                <Card key={i} className="border" data-testid={`card-why-us-${i}`}>
                  <CardContent className="p-6">
                    <div className="w-10 h-10 rounded-lg bg-[#C8A661]/10 flex items-center justify-center mb-4">
                      <item.icon className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#C8A661] mb-1">{item.stat}</p>
                    <h3 className="font-bold text-foreground mb-2 text-sm">{item.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-16 md:py-24 bg-muted/30" data-testid="section-how-it-works">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-14">
              <Badge className="mb-4 bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20">
                <Clock className="w-3 h-3 mr-1" /> How It Works
              </Badge>
              <h2 className="text-2xl md:text-4xl font-black text-foreground mb-4">
                From Submission to Sold
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                A consultant gives you a report and walks away. We stay with you from first submission to final closing.
              </p>
            </div>

            <div className="space-y-5">
              {PROCESS_STEPS.map((step) => (
                <Card key={step.step} className="border" data-testid={`step-${step.step}`}>
                  <CardContent className="p-6">
                    <div className="flex items-start gap-5">
                      <div className="w-12 h-12 rounded-full bg-[#C8A661]/10 flex items-center justify-center shrink-0">
                        <span className="text-lg font-black text-[#C8A661]">{step.step}</span>
                      </div>
                      <div>
                        <h3 className="font-bold text-foreground text-base mb-1">{step.title}</h3>
                        <p className="text-sm text-foreground/80 mb-2">{step.description}</p>
                        <p className="text-xs text-muted-foreground leading-relaxed">{step.detail}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="text-center mt-10">
              <Link href="/list-your-laundromat">
                <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-bold">
                  Submit Your Laundromat
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Pricing Reality */}
        <section className="py-16 md:py-24" data-testid="section-pricing-reality">
          <div className="max-w-4xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge className="mb-4 bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20">
                <BarChart3 className="w-3 h-3 mr-1" /> Transparent Pricing
              </Badge>
              <h2 className="text-2xl md:text-3xl font-black text-foreground mb-4">
                Premium Service. Fair Price.
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Compare what you'd pay a consultant versus what you get with WashBizHub.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <Card className="border" data-testid="price-free">
                <CardContent className="p-6 text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Get Started</p>
                  <p className="text-3xl font-black text-foreground mb-1">Free</p>
                  <p className="text-xs text-muted-foreground mb-4">Valuation + CLEANBI Grade</p>
                  <div className="space-y-2 text-left text-xs text-muted-foreground">
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-green-500 shrink-0" /> AI Valuation Calculator</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-green-500 shrink-0" /> CLEANBI Location Grade</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-green-500 shrink-0" /> Basic listing (5 photos, 90 days)</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-green-500 shrink-0" /> Buyer inquiry notifications</div>
                  </div>
                  <Link href="/list-your-laundromat">
                    <Button variant="outline" className="w-full mt-5">
                      List for Free
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card className="border border-[#C8A661]/30 relative" data-testid="price-showcase">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-[#C8A661] text-[#0A1628] border-0">Most Popular</Badge>
                </div>
                <CardContent className="p-6 text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#C8A661] mb-2">Showcase</p>
                  <p className="text-3xl font-black text-foreground mb-1">$99<span className="text-base font-normal text-muted-foreground">/mo</span></p>
                  <p className="text-xs text-muted-foreground mb-4">Featured + CLEANBI Score</p>
                  <div className="space-y-2 text-left text-xs text-muted-foreground">
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-green-500 shrink-0" /> Everything in Free</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-[#C8A661] shrink-0" /> Featured search placement</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-[#C8A661] shrink-0" /> 30 photos + 5 video walkthrough</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-[#C8A661] shrink-0" /> CLEANBI score badge</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-[#C8A661] shrink-0" /> Advanced buyer analytics</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-[#C8A661] shrink-0" /> Verified seller badge</div>
                  </div>
                  <Link href="/list-your-laundromat">
                    <Button className="w-full mt-5 bg-[#C8A661] text-[#0A1628] font-bold">
                      Get Featured
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card className="border" data-testid="price-diamond">
                <CardContent className="p-6 text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-purple-400 mb-2">Diamond</p>
                  <p className="text-3xl font-black text-foreground mb-1">$299<span className="text-base font-normal text-muted-foreground">/mo</span></p>
                  <p className="text-xs text-muted-foreground mb-4">Full-Service Selling</p>
                  <div className="space-y-2 text-left text-xs text-muted-foreground">
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-green-500 shrink-0" /> Everything in Showcase</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-purple-400 shrink-0" /> Homepage carousel feature</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-purple-400 shrink-0" /> Unlimited media uploads</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-purple-400 shrink-0" /> Dedicated account manager</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-purple-400 shrink-0" /> Email blast to 80,000+ buyers</div>
                    <div className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-purple-400 shrink-0" /> Broker matching assistance</div>
                  </div>
                  <Link href="/list-your-laundromat">
                    <Button variant="outline" className="w-full mt-5">
                      Go Diamond
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>

            <div className="text-center mt-8">
              <p className="text-sm text-muted-foreground">
                A consultant charges $5,000-$10,000 for a one-time analysis with no buyer access. Diamond gives you AI analysis, broker matching, and 80,000+ buyers — for $299/mo.
              </p>
            </div>
          </div>
        </section>

        {/* Valuation Teaser */}
        <section className="py-16 md:py-20 bg-gradient-to-b from-[#0A1628] to-[#0d2240]" data-testid="section-valuation-cta">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-2xl md:text-4xl font-black text-white mb-4">
              Know Your Number — Free, Instantly
            </h2>
            <p className="text-gray-300 max-w-2xl mx-auto mb-3 text-base">
              Our Valuation Calculator uses 4 industry-standard methods to give you a realistic range. The same analysis consultants charge $2,000-$5,000 to deliver.
            </p>
            <p className="text-sm text-[#C8A661]/80 mb-8">
              No signup. No payment. No strings.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/valuation-calculator">
                <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-bold">
                  <Calculator className="w-4 h-4 mr-2" />
                  Free Valuation Calculator
                </Button>
              </Link>
              <Link href="/analyze-listing">
                <Button size="lg" variant="outline" className="border-white/30 text-white">
                  <FileText className="w-4 h-4 mr-2" />
                  Analyze Any Listing
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section className="py-16 md:py-24" data-testid="section-sell-faqs">
          <div className="max-w-4xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-2xl md:text-3xl font-black text-foreground mb-4">
                Frequently Asked Questions
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Everything you need to know about selling your laundromat through WashBizHub.
              </p>
            </div>
            <InteractiveFAQ items={SELLER_FAQS} />
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-16 md:py-20 bg-muted/30" data-testid="section-final-cta">
          <div className="max-w-3xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-2xl md:text-3xl font-black text-foreground mb-4">
              Stop Paying Consultants. Start Selling Smarter.
            </h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              Submit your details in 10 minutes. Get AI-powered analysis instantly. Our team reviews every listing personally, connects you with the right broker, and markets to qualified buyers.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/list-your-laundromat">
                <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-bold">
                  Start Selling
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/marketplace">
                <Button size="lg" variant="outline">
                  Browse Marketplace
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <div className="py-12 max-w-4xl mx-auto px-6">
          <RelatedBlogPosts searchTerms="sell laundromat broker valuation consultant" limit={3} />
        </div>
      </div>
    </>
  );
}
