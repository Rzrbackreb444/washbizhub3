import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { InteractiveFAQ } from "@/components/InteractiveFAQ";
import { RelatedBlogPosts } from "@/components/RelatedBlogPosts";
import { 
  MapPin, Calculator, DollarSign, FileText, 
  ArrowRight, CheckCircle, Target, TrendingUp,
  Users, Shield, Search, AlertTriangle,
  BarChart3, Clock, Building2, Lightbulb,
  ChevronRight, Star, Banknote, Scale
} from "lucide-react";

const BUYER_FAQS = [
  { question: "How much does it cost to buy a laundromat?", answer: "Laundromats range from $50,000 for a small existing store to $1M+ for a multi-location portfolio. The average sale price is $200,000-$500,000. Factor in 10-20% for working capital beyond the purchase price. Use our free Valuation Calculator to model any deal." },
  { question: "Is a laundromat a good investment?", answer: "Laundromats average 20-35% cash-on-cash returns. They are recession-resistant, semi-passive, and have low employee overhead. CLEANBI scores help you identify the best locations before you invest. The key is location quality — a great laundromat in a bad location will underperform." },
  { question: "How do I finance a laundromat purchase?", answer: "SBA 7(a) loans cover up to 90% with 10-year terms. Equipment financing is available with 0% down through partners like AAdvantage. WashBizHub's Funding Hub matches you with lenders based on your credit, down payment, and deal size." },
  { question: "What should I look for when buying a laundromat?", answer: "Location grade (CLEANBI score), lease terms (10+ years ideal), equipment age and condition, revenue trends, and competition density. Our 47-point due diligence checklist covers everything from utility costs to parking adequacy." },
  { question: "How long does it take to close on a laundromat?", answer: "Typically 60-90 days from signed LOI to closing. SBA loans add 30-45 days for underwriting. Cash deals can close in 30 days. Use our Acquisition System to streamline the process and avoid delays." },
  { question: "Should I buy an existing laundromat or build new?", answer: "Existing stores have proven revenue and immediate cash flow. New builds cost $250K-$1M+ but let you pick the ideal location and install modern equipment. Most first-time buyers start with an existing store. CLEANBI scores work for both — analyzing any address for demand potential." },
  { question: "What is a good CLEANBI score for a laundromat location?", answer: "A = 85+ (excellent opportunity), B = 70-84 (good opportunity), C = 55-69 (fair opportunity). Below 55 needs strategic improvements. Scores factor in 17 variables including demographics, competition density, renter rates, income levels, and foot traffic." },
  { question: "How much money do I need to put down?", answer: "SBA loans require 10-20% down. Conventional loans require 20-30%. Seller financing may require 10-30% down. Equipment financing through AAdvantage can be structured with minimal down payment on the equipment portion of the deal." }
];

const COMMON_MISTAKES = [
  {
    icon: AlertTriangle,
    mistake: "Skipping location analysis",
    detail: "70% of laundromat success is location. Buyers who skip demographic analysis pay retail for bad locations. A laundromat in a high-income area with 90% homeownership will never perform — even with new equipment.",
    fix: "Run a free CLEANBI grade before visiting any location",
    fixLink: "/cleanbi-explorer"
  },
  {
    icon: DollarSign,
    mistake: "Trusting seller financials at face value",
    detail: "Laundromat sellers commonly overstate revenue by 15-25%. Coin-operated businesses are especially prone to revenue inflation because cash is hard to verify independently.",
    fix: "Cross-check with utility bills, meter reads, and our Due Diligence Checklist",
    fixLink: "/template-vault"
  },
  {
    icon: Clock,
    mistake: "Ignoring lease terms",
    detail: "A laundromat is only as valuable as its lease. Short leases (under 5 years remaining) destroy value because a new landlord can refuse renewal or raise rent 40%. Equipment is worth zero if you have to move it.",
    fix: "Minimum 10-year remaining lease. Add our Lease Analysis Template to your due diligence",
    fixLink: "/template-vault"
  },
  {
    icon: Building2,
    mistake: "Not counting competitors within 2 miles",
    detail: "Competition density is the #2 factor after demographics. Three laundromats within 1.5 miles splits your customer base. CLEANBI maps every competitor automatically — most buyers are shocked by how many they missed.",
    fix: "CLEANBI competition mapping shows every competitor with distance and threat level",
    fixLink: "/cleanbi-explorer"
  }
];

const ACQUISITION_STEPS = [
  {
    step: 1,
    title: "Grade the Location",
    description: "Before you tour, negotiate, or run numbers — grade the address. CLEANBI analyzes 17 factors including renter density, household income, competition within 2 miles, population density, and foot traffic to give you an A/B/C grade. This eliminates 60% of bad deals before you waste a single day.",
    tool: "CLEANBI Explorer",
    toolLink: "/cleanbi-explorer",
    time: "60 seconds",
    cost: "Free basic grade"
  },
  {
    step: 2,
    title: "Run the Numbers",
    description: "Model the deal with real math, not seller projections. Input asking price, monthly revenue, utilities, rent, and equipment age. Our ROI Calculator returns cash-on-cash return, cap rate, break-even timeline, and SDE multiple — the four numbers every buyer needs to make a decision.",
    tool: "ROI Calculator",
    toolLink: "/calculators",
    time: "5 minutes",
    cost: "Free"
  },
  {
    step: 3,
    title: "Verify Everything",
    description: "Trust but verify. Request 3 years of tax returns, 12 months of utility bills, and water meter reads. Cross-reference claimed revenue against water usage (industry benchmark: $15-$25 revenue per 1,000 gallons). Our 47-point Due Diligence Checklist catches what most buyers miss.",
    tool: "Due Diligence Checklist",
    toolLink: "/template-vault",
    time: "1-2 weeks",
    cost: "Included in Acquisition Bundle"
  },
  {
    step: 4,
    title: "Secure Funding",
    description: "SBA 7(a) is the most common path — 10% down, 10-year terms, competitive rates. Equipment financing through AAdvantage covers washers and dryers separately. Our SBA Readiness Quiz tells you where you stand before you apply, so you don't waste time or take credit hits.",
    tool: "Funding Hub",
    toolLink: "/startup-funding",
    time: "30-60 days",
    cost: "No platform fee"
  },
  {
    step: 5,
    title: "Close and Optimize",
    description: "After closing, the real work starts. Audit vend pricing (most acquired stores are underpriced by 15-25%), add card payment systems, clean up signage, extend hours, and set up your operator dashboard. Stores that optimize within 90 days of closing see 20-30% revenue lifts.",
    tool: "Owner Dashboard",
    toolLink: "/my-laundromat",
    time: "First 90 days",
    cost: "Pro subscription"
  }
];

const VALUATION_BENCHMARKS = [
  { label: "Typical SDE Multiple", value: "2.0x - 3.5x", note: "Most deals close at 2.5x-3.0x SDE" },
  { label: "Revenue Multiple", value: "0.8x - 1.6x", note: "Annual gross revenue" },
  { label: "Average Sale Price", value: "$200K - $500K", note: "National average; CA/NY run higher" },
  { label: "Cash-on-Cash Return", value: "20% - 35%", note: "With SBA financing (10% down)" },
  { label: "Payback Period", value: "4 - 7 years", note: "Well-located, well-operated stores" },
  { label: "Cap Rate Range", value: "15% - 25%", note: "Varies by location and equipment age" }
];

export default function ForBuyers() {
  return (
    <>
      <SEO
        title="Buy a Laundromat — 5-Step Acquisition Guide (2026)"
        description="Step-by-step guide to buying a laundromat. CLEANBI location grades, ROI calculators, due diligence checklists, and SBA funding — used on 10,000+ deals."
        canonicalUrl="/for-buyers"
        keywords={[
          "buy a laundromat",
          "laundromat for sale",
          "how to buy a laundromat",
          "laundromat investment",
          "laundromat due diligence",
          "laundromat ROI",
          "CLEANBI score",
          "laundromat acquisition",
          "laundromat financing",
          "SBA laundromat loan"
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Buy a Laundromat", url: "/for-buyers" }
        ]}
        faqs={BUYER_FAQS}
      />
      
      <div className="min-h-screen bg-background">
        <section className="py-16 md:py-24 bg-gradient-to-b from-[#0A1628] to-[#1a3a5c]" data-testid="section-buyer-hero">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto">
              <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30" data-testid="badge-buyer-persona">
                <Target className="w-3 h-3 mr-1" />
                For Buyers & Investors
              </Badge>
              <h1 className="text-3xl md:text-5xl font-bold text-white mb-6" data-testid="text-buyer-headline">
                How to Buy a Laundromat — The Data-Driven Approach
              </h1>
              <p className="text-lg md:text-xl text-gray-300 mb-8" data-testid="text-buyer-subheadline">
                70% of laundromat success is location. CLEANBI grades any address in 60 seconds, our calculators model the deal, and our due diligence system catches what most buyers miss. Used on 10,000+ deals.
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link href="/cleanbi-explorer">
                  <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-buyer-cta-primary">
                    <MapPin className="w-4 h-4 mr-2" />
                    Grade a Location Free
                  </Button>
                </Link>
                <Link href="/laundromat-listings">
                  <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10" data-testid="button-buyer-cta-secondary">
                    Browse Listings
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </div>
            
            <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-6 text-center" data-testid="buyer-stats">
              <div>
                <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">17</div>
                <div className="text-sm text-gray-400">CLEANBI Analysis Factors</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">10,000+</div>
                <div className="text-sm text-gray-400">Deals Analyzed</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">47-Point</div>
                <div className="text-sm text-gray-400">Due Diligence Checklist</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">$1M+</div>
                <div className="text-sm text-gray-400">Funding Available</div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 md:py-20" data-testid="section-acquisition-process">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge className="mb-3 bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20">
                <BarChart3 className="w-3 h-3 mr-1" /> Step-by-Step
              </Badge>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3" data-testid="text-process-heading">
                The 5-Step Laundromat Acquisition Process
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Every successful acquisition follows the same sequence: grade the location, model the deal, verify the data, secure funding, then optimize. Here's exactly how to do each step.
              </p>
            </div>
            
            <div className="space-y-6">
              {ACQUISITION_STEPS.map((step) => (
                <Card key={step.step} className="border overflow-hidden" data-testid={`step-${step.step}`}>
                  <CardContent className="p-0">
                    <div className="flex flex-col md:flex-row">
                      <div className="md:w-20 bg-[#0A1628] flex items-center justify-center p-4 md:p-0">
                        <span className="text-3xl font-black text-[#C8A661]">{step.step}</span>
                      </div>
                      <div className="flex-1 p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                          <h3 className="text-lg font-bold text-foreground">{step.title}</h3>
                          <div className="flex flex-wrap gap-2">
                            <Badge variant="secondary" className="text-xs">{step.time}</Badge>
                            <Badge variant="secondary" className="text-xs">{step.cost}</Badge>
                          </div>
                        </div>
                        <p className="text-muted-foreground text-sm leading-relaxed mb-4">{step.description}</p>
                        <Link href={step.toolLink}>
                          <Button variant="outline" size="sm" className="text-[#C8A661] border-[#C8A661]/30">
                            {step.tool} <ArrowRight className="w-3 h-3 ml-2" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 bg-muted/30" data-testid="section-valuation-benchmarks">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                2026 Laundromat Valuation Benchmarks
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Know what a fair price looks like before you negotiate. These are current industry averages — your specific deal depends on location, equipment, and lease quality.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {VALUATION_BENCHMARKS.map((bm, i) => (
                <Card key={i} className="border" data-testid={`benchmark-${i}`}>
                  <CardContent className="p-5">
                    <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">{bm.label}</p>
                    <p className="text-xl font-black text-[#C8A661] mb-2">{bm.value}</p>
                    <p className="text-xs text-muted-foreground">{bm.note}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-3 justify-center">
              <Link href="/valuation-calculator">
                <Button className="bg-[#0A1628] text-white">
                  <Calculator className="w-4 h-4 mr-2" /> Free Valuation Calculator
                </Button>
              </Link>
              <Link href="/calculators">
                <Button variant="outline">
                  <BarChart3 className="w-4 h-4 mr-2" /> All Calculators
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="py-16" data-testid="section-common-mistakes">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <Badge className="mb-3 bg-red-500/10 text-red-400 border-red-500/20">
                <AlertTriangle className="w-3 h-3 mr-1" /> Avoid These
              </Badge>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                4 Mistakes That Cost Buyers $50K-$200K
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                We've seen these on thousands of deals. Every one is avoidable with the right data.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              {COMMON_MISTAKES.map((item, i) => {
                const Icon = item.icon;
                return (
                  <Card key={i} className="border" data-testid={`mistake-${i}`}>
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0 mt-0.5">
                          <Icon className="w-5 h-5 text-red-400" />
                        </div>
                        <div>
                          <h3 className="font-bold text-foreground mb-2">{item.mistake}</h3>
                          <p className="text-sm text-muted-foreground leading-relaxed mb-3">{item.detail}</p>
                          <div className="flex items-start gap-2 p-3 rounded-lg bg-[#C8A661]/5 border border-[#C8A661]/15">
                            <CheckCircle className="w-4 h-4 text-[#C8A661] mt-0.5 shrink-0" />
                            <div>
                              <span className="text-sm font-medium text-foreground">Fix: </span>
                              <span className="text-sm text-muted-foreground">{item.fix}</span>
                              <Link href={item.fixLink}>
                                <span className="text-sm text-[#C8A661] ml-1 inline-flex items-center gap-0.5 cursor-pointer">
                                  Use tool <ChevronRight className="w-3 h-3" />
                                </span>
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="py-16 bg-muted/30" data-testid="section-funding-options">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                How to Finance a Laundromat Purchase
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Most buyers use a combination of SBA loans and equipment financing. Here's what each option looks like.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              <Card className="border" data-testid="funding-sba">
                <CardContent className="p-6">
                  <div className="w-10 h-10 rounded-lg bg-[#0A1628] flex items-center justify-center mb-4">
                    <Banknote className="w-5 h-5 text-[#C8A661]" />
                  </div>
                  <h3 className="font-bold text-foreground mb-2">SBA 7(a) Loan</h3>
                  <p className="text-sm text-muted-foreground mb-4">The most common path for laundromat acquisitions. Government-backed, longer terms, lower rates.</p>
                  <ul className="space-y-2 text-sm text-muted-foreground mb-4">
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" /> 10-20% down payment</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" /> 10-year terms typical</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" /> Up to $5M per loan</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" /> 680+ credit score preferred</li>
                  </ul>
                  <Link href="/sba-readiness">
                    <Button variant="outline" size="sm" className="w-full">Check SBA Readiness</Button>
                  </Link>
                </CardContent>
              </Card>
              <Card className="border ring-2 ring-[#C8A661]/30" data-testid="funding-equipment">
                <div className="h-1 bg-[#C8A661]" />
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className="w-10 h-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
                      <Scale className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <Badge className="bg-[#C8A661] text-[#0A1628]">Popular</Badge>
                  </div>
                  <h3 className="font-bold text-foreground mb-2">Equipment Financing</h3>
                  <p className="text-sm text-muted-foreground mb-4">Finance the equipment separately through AAdvantage. Often paired with SBA for the business purchase.</p>
                  <ul className="space-y-2 text-sm text-muted-foreground mb-4">
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" /> Low or no down payment</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" /> 5-7 year terms</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" /> Equipment is collateral</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" /> New Dexter, Continental, Maytag</li>
                  </ul>
                  <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" target="_blank" rel="noopener noreferrer">
                    <Button size="sm" className="w-full bg-[#C8A661] text-[#0A1628]">Get Equipment Quote</Button>
                  </a>
                </CardContent>
              </Card>
              <Card className="border" data-testid="funding-seller">
                <CardContent className="p-6">
                  <div className="w-10 h-10 rounded-lg bg-[#0A1628] flex items-center justify-center mb-4">
                    <Users className="w-5 h-5 text-[#C8A661]" />
                  </div>
                  <h3 className="font-bold text-foreground mb-2">Seller Financing</h3>
                  <p className="text-sm text-muted-foreground mb-4">Some sellers will carry a note — especially motivated sellers or those who can't qualify the business for bank loans.</p>
                  <ul className="space-y-2 text-sm text-muted-foreground mb-4">
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" /> 10-30% down typical</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" /> 3-7 year terms</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" /> Negotiable rates</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" /> Faster closing (30 days)</li>
                  </ul>
                  <Link href="/startup-funding">
                    <Button variant="outline" size="sm" className="w-full">Explore All Options</Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="py-16" data-testid="section-buyer-tools">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                Free Tools for Laundromat Buyers
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Every tool below helps at a specific step of the acquisition process. Most are free — no account required.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                { icon: MapPin, title: "CLEANBI Explorer", desc: "17-factor location grade for any US address. Demographics, competition, income, density — instant A/B/C score.", link: "/cleanbi-explorer", step: "Step 1" },
                { icon: Calculator, title: "ROI Calculator", desc: "Model cash-on-cash return, cap rate, break-even, and SDE multiple for any deal. Input real numbers, get real answers.", link: "/calculators", step: "Step 2" },
                { icon: FileText, title: "Due Diligence Checklist", desc: "47-point verification system. Utility cross-checks, lease red flags, equipment audit, financial verification.", link: "/template-vault", step: "Step 3" },
                { icon: Search, title: "Marketplace", desc: "Browse laundromats for sale across all 50 states. CLEANBI grades, broker contacts, and deal details on every listing.", link: "/marketplace", step: "Browse" },
                { icon: DollarSign, title: "Funding Hub", desc: "SBA lenders, equipment financing, and investor matching. Our SBA Readiness Quiz tells you where you stand.", link: "/startup-funding", step: "Step 4" },
                { icon: Lightbulb, title: "What-If Simulator", desc: "Model 10 variables: What if rent increases 15%? What if I add WDF? What if equipment costs $50K more? See the impact.", link: "/what-if-analysis", step: "Scenario" }
              ].map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link key={tool.title} href={tool.link}>
                    <Card className="border h-full hover:border-[#C8A661]/50 hover-elevate transition-all cursor-pointer" data-testid={`tool-${tool.title.toLowerCase().replace(/\s+/g, '-')}`}>
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="w-9 h-9 rounded-lg bg-[#0A1628] flex items-center justify-center">
                            <Icon className="w-4 h-4 text-[#C8A661]" />
                          </div>
                          <Badge variant="secondary" className="text-xs">{tool.step}</Badge>
                        </div>
                        <h3 className="font-bold text-foreground text-sm mb-1.5">{tool.title}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{tool.desc}</p>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
        
        <section className="py-16 bg-[#0A1628]" data-testid="section-buyer-cta">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              Start With the Location — Everything Else Follows
            </h2>
            <p className="text-gray-300 mb-8 max-w-2xl mx-auto">
              Grade any US address in 60 seconds. If the location scores below a C, you just saved yourself months of wasted due diligence. If it scores A or B, you've found a deal worth pursuing.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link href="/cleanbi-explorer">
                <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-buyer-final-cta">
                  Grade a Location Free
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/marketplace">
                <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                  Browse Marketplace
                </Button>
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-5 text-sm text-gray-400">
              <div className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-[#C8A661]" /> Free basic CLEANBI grade</div>
              <div className="flex items-center gap-1.5"><Shield className="w-4 h-4 text-[#C8A661]" /> No account required</div>
              <div className="flex items-center gap-1.5"><Star className="w-4 h-4 text-[#C8A661]" /> Used on 10,000+ deals</div>
            </div>
          </div>
        </section>

        <section className="py-12 bg-[#0A1628]/50" data-testid="section-buyer-faq">
          <div className="max-w-3xl mx-auto px-6 lg:px-8">
            <InteractiveFAQ items={BUYER_FAQS} title="Common Questions About Buying a Laundromat" />
          </div>
        </section>

        <RelatedBlogPosts
          searchTerms="buy laundromat acquisition investment due diligence"
          title="Buyer's Guide — Expert Articles"
          subtitle="Research from our team to help you find, evaluate, and close on the right laundromat."
        />
      </div>
    </>
  );
}
