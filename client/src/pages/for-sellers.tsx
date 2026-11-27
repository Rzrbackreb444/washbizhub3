import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { InteractiveFAQ } from "@/components/InteractiveFAQ";
import { RelatedBlogPosts } from "@/components/RelatedBlogPosts";
import { 
  Calculator, DollarSign, FileText, Users,
  ArrowRight, CheckCircle, Handshake, TrendingUp,
  Building, Shield, BarChart3, Clock,
  ChevronRight, Star, AlertTriangle, Lightbulb,
  Target, Scale, Wrench, Calendar
} from "lucide-react";

const SELLER_FAQS = [
  { question: "Can I list my laundromat for sale for free?", answer: "Yes. WashBizHub lets you list your laundromat for sale 100% free with no commission, no listing fees, and no hidden charges. Your listing reaches industry professionals including active buyers, investors, and brokers." },
  { question: "How much is my laundromat worth?", answer: "Laundromats typically sell for 2.0x-3.5x SDE (Seller's Discretionary Earnings). A laundromat making $100,000 SDE/year is worth $200,000-$350,000. Use our free Valuation Calculator for a personalized 4-method estimate based on your actual financials." },
  { question: "How long does it take to sell a laundromat?", answer: "Most laundromats sell within 3-12 months. Well-priced laundromats with clean financials and long-term leases sell in 3-5 months. The #1 cause of delayed sales is overpricing — sellers who price at 4x SDE when the market is 2.5x-3.0x will sit for a year." },
  { question: "Do I need a broker to sell my laundromat?", answer: "No. Many laundromat owners sell FSBO (For Sale By Owner) successfully. WashBizHub provides valuation tools, buyer matching, and listing exposure to 80,000+ professionals — for free. If you want broker help, our directory connects you with verified laundromat specialists." },
  { question: "What do I need to sell my laundromat?", answer: "Prepare your last 3 years of P&L statements, equipment inventory with ages, lease terms, and utility costs. Run a CLEANBI score on your location to show buyers the investment grade. WashBizHub's Exit Preparation Checklist covers everything step by step." },
  { question: "What is SDE and how do I calculate it?", answer: "SDE (Seller's Discretionary Earnings) = Net Income + Owner's Salary + Owner Benefits + Interest + Depreciation + One-Time Expenses. It represents the total financial benefit to one owner-operator. This is the #1 number buyers use to value your business. Our Valuation Calculator computes it automatically." },
  { question: "Should I upgrade equipment before selling?", answer: "It depends on the ROI. New equipment increases sale price, but $200K in new machines doesn't add $200K in value — it might add $100K-$150K. The best pre-sale investments are cosmetic (paint, signage, lighting) and operational (cleaning, organizing, fixing broken machines). Use our Retool ROI Calculator to model the math." },
  { question: "How do I screen buyers for my laundromat?", answer: "Ask for proof of funds or pre-approval letter before sharing detailed financials. Require a signed NDA. Qualified buyers will have 20-30% down payment available and either SBA pre-approval or cash. WashBizHub's listing system lets you require proof of funds before releasing your P&L." }
];

const EXIT_TIMELINE = [
  {
    phase: "6-12 Months Before Listing",
    title: "Prepare for Maximum Value",
    tasks: [
      "Clean up financials — separate personal from business expenses",
      "Fix all broken machines and replace worn parts",
      "Complete cosmetic improvements (paint, signage, lighting, flooring)",
      "Lock in lease renewal or extension (minimum 10 years remaining)",
      "Document all income sources (vend, WDF, vending, ATM)",
      "Compile 3 years of tax returns and P&L statements"
    ],
    tool: "Exit Prep Checklist",
    toolLink: "/template-vault"
  },
  {
    phase: "1-2 Months Before Listing",
    title: "Price and Position",
    tasks: [
      "Run free Valuation Calculator for 4-method price estimate",
      "Get CLEANBI grade for your location (buyers will check this)",
      "Photograph everything — exterior, interior, equipment, back room",
      "Write honest, detailed listing description with real numbers",
      "Decide: FSBO or broker? If broker, interview 2-3 specialists"
    ],
    tool: "Valuation Calculator",
    toolLink: "/valuation-calculator"
  },
  {
    phase: "Active Listing Period",
    title: "List and Manage Buyers",
    tasks: [
      "List on WashBizHub Marketplace (free, 80,000+ reach)",
      "Require proof of funds before sharing detailed financials",
      "Have NDA ready for serious inquiries",
      "Schedule showings during off-peak hours",
      "Keep running the business at peak performance through closing"
    ],
    tool: "List Your Laundromat",
    toolLink: "/list-your-laundromat"
  },
  {
    phase: "Under Contract",
    title: "Due Diligence and Closing",
    tasks: [
      "Provide buyer access to utility bills, lease, equipment records",
      "Cooperate with buyer's due diligence (expect 30-60 days)",
      "Work with buyer's lender on required documentation",
      "Plan transition: introduce buyer to key vendors, techs, landlord",
      "Close with attorney — typical timeline 60-90 days from LOI"
    ],
    tool: "Seller Dashboard",
    toolLink: "/list-your-laundromat"
  }
];

const VALUE_MULTIPLIERS = [
  { factor: "Long Lease (10+ years)", impact: "+0.3x to +0.5x multiple", direction: "up", detail: "A 15-year lease with options commands premium pricing. Under 5 years kills deals." },
  { factor: "Newer Equipment (<5 years)", impact: "+0.2x to +0.4x multiple", direction: "up", detail: "Buyers pay more when they don't face an immediate retool. New Dexter or Continental machines add real value." },
  { factor: "Clean, Verified Financials", impact: "+0.2x to +0.3x multiple", direction: "up", detail: "Tax returns matching bank deposits = trust. Cash-heavy books with no verification = discount." },
  { factor: "WDF Service Revenue", impact: "+0.1x to +0.3x multiple", direction: "up", detail: "Diversified revenue streams de-risk the business. WDF shows operational sophistication." },
  { factor: "Old Equipment (12+ years)", impact: "-0.3x to -0.5x multiple", direction: "down", detail: "Buyer will immediately need $100K-$300K for retool. They subtract that from your price." },
  { factor: "Short Lease (<5 years)", impact: "-0.5x to -1.0x multiple", direction: "down", detail: "No lender will fund a deal with under 5 years remaining. Cash buyers demand massive discounts." },
  { factor: "Declining Revenue Trend", impact: "-0.2x to -0.4x multiple", direction: "down", detail: "3 years of declining revenue signals a dying market, new competition, or neglect." },
  { factor: "Unreported Cash Income", impact: "-0.3x to -0.5x multiple", direction: "down", detail: "If it's not on your tax return, it doesn't exist for valuation purposes. No buyer pays for unverifiable income." }
];

const PRICING_REALITY = [
  { metric: "SDE Multiple Range", value: "2.0x - 3.5x", note: "Most deals close at 2.5x-3.0x" },
  { metric: "Average Days on Market", value: "90 - 180 days", note: "Well-priced stores: 60-90 days" },
  { metric: "Buyer Discount from Asking", value: "5% - 15%", note: "Expect negotiation; price accordingly" },
  { metric: "Broker Commission", value: "8% - 12%", note: "FSBO on WashBizHub: $0" },
];

export default function ForSellers() {
  return (
    <>
      <SEO
        title="Sell Your Laundromat Free — No Commission, No Fees"
        description="List your laundromat for free on WashBizHub. Free 4-method valuation calculator, exit preparation checklist, and access to 80,000+ qualified buyers. No commission."
        canonicalUrl="/for-sellers"
        keywords={[
          "sell my laundromat",
          "sell laundromat for free",
          "list laundromat for sale",
          "sell coin laundry",
          "laundromat for sale by owner",
          "how to sell a laundromat",
          "laundromat valuation",
          "laundromat exit strategy",
          "sell laundromat no commission",
          "laundromat SDE multiple"
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Sell Your Laundromat", url: "/for-sellers" }
        ]}
        faqs={SELLER_FAQS}
      />
      
      <div className="min-h-screen bg-background">
        <section className="py-16 md:py-24 bg-gradient-to-b from-[#0A1628] to-[#1a3a5c]" data-testid="section-seller-hero">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto">
              <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30" data-testid="badge-seller-persona">
                <Handshake className="w-3 h-3 mr-1" />
                For Sellers & Brokers
              </Badge>
              <h1 className="text-3xl md:text-5xl font-bold text-white mb-6" data-testid="text-seller-headline">
                Sell Your Laundromat for Free — No Commission, No Fees
              </h1>
              <p className="text-lg md:text-xl text-gray-300 mb-8" data-testid="text-seller-subheadline">
                List to qualified buyers at zero cost. Free 4-method valuation calculator, exit preparation timeline, and everything you need to price, prepare, and sell — without paying a broker 8-12% commission.
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link href="/valuation-calculator">
                  <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-seller-cta-primary">
                    <Calculator className="w-4 h-4 mr-2" />
                    Get Free Valuation
                  </Button>
                </Link>
                <Link href="/list-your-laundromat">
                  <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10" data-testid="button-seller-cta-secondary">
                    List Your Business Free
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </div>
            
            <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-6 text-center" data-testid="seller-stats">
              <div>
                <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">$0</div>
                <div className="text-sm text-gray-400">Listing Fee / Commission</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">80,000+</div>
                <div className="text-sm text-gray-400">Active Buyers & Investors</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">4 Methods</div>
                <div className="text-sm text-gray-400">Valuation Calculator</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">5 min</div>
                <div className="text-sm text-gray-400">To List Your Business</div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 md:py-20" data-testid="section-pricing-reality">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <Badge className="mb-3 bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20">
                <DollarSign className="w-3 h-3 mr-1" /> Pricing Reality
              </Badge>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                What Your Laundromat Is Actually Worth
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                The #1 reason laundromats don't sell is overpricing. Here's the current market reality — and a free calculator to apply it to your specific numbers.
              </p>
            </div>
            
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {PRICING_REALITY.map((item, i) => (
                <Card key={i} className="border" data-testid={`pricing-${i}`}>
                  <CardContent className="p-5">
                    <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">{item.metric}</p>
                    <p className="text-xl font-black text-[#C8A661] mb-2">{item.value}</p>
                    <p className="text-xs text-muted-foreground">{item.note}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="border bg-[#0A1628] text-white">
              <CardContent className="p-6">
                <div className="flex items-start gap-3">
                  <Lightbulb className="w-5 h-5 text-[#C8A661] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold mb-2">How SDE Valuation Works — A Quick Example</p>
                    <p className="text-white/70 text-sm leading-relaxed mb-3">
                      Your laundromat grosses $250,000/year. After all expenses (rent, utilities, repairs, supplies) your net income is $65,000. Add back your salary ($40,000) and one-time expenses ($5,000 new signage). Your SDE = $110,000.
                    </p>
                    <p className="text-white/70 text-sm leading-relaxed mb-4">
                      At a 2.5x multiple: $275,000. At 3.0x: $330,000. At 3.5x: $385,000. Where you land in that range depends on lease length, equipment age, location quality, and financial documentation.
                    </p>
                    <Link href="/valuation-calculator">
                      <Button size="sm" className="bg-[#C8A661] text-[#0A1628] font-bold">
                        Calculate Your Valuation <ArrowRight className="w-3 h-3 ml-2" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="py-16 bg-muted/30" data-testid="section-value-multipliers">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                What Increases (and Decreases) Your Sale Price
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                These factors move your SDE multiple up or down. Understanding them lets you make targeted improvements before listing — or set a realistic price if time is short.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {VALUE_MULTIPLIERS.map((item, i) => (
                <Card key={i} className="border" data-testid={`multiplier-${i}`}>
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.direction === 'up' ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                        {item.direction === 'up' ? (
                          <TrendingUp className="w-4 h-4 text-green-500" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-red-400" />
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="font-bold text-foreground text-sm">{item.factor}</h3>
                          <span className={`text-xs font-bold ${item.direction === 'up' ? 'text-green-500' : 'text-red-400'}`}>
                            {item.impact}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{item.detail}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16" data-testid="section-exit-timeline">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge className="mb-3 bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20">
                <Calendar className="w-3 h-3 mr-1" /> Exit Timeline
              </Badge>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                The Exit Timeline — From Decision to Close
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Selling a laundromat well takes preparation. Here's the exact timeline and action items for each phase. Rushing costs you 10-20% of your sale price.
              </p>
            </div>
            
            <div className="space-y-6">
              {EXIT_TIMELINE.map((phase, i) => (
                <Card key={i} className="border overflow-hidden" data-testid={`timeline-${i}`}>
                  <CardContent className="p-0">
                    <div className="flex flex-col md:flex-row">
                      <div className="md:w-56 bg-[#0A1628] flex flex-col justify-center p-5 gap-1">
                        <span className="text-xs text-[#C8A661] font-bold uppercase tracking-wider">Phase {i + 1}</span>
                        <span className="text-sm font-bold text-white">{phase.phase}</span>
                      </div>
                      <div className="flex-1 p-6">
                        <h3 className="text-lg font-bold text-foreground mb-3">{phase.title}</h3>
                        <ul className="space-y-2 mb-4">
                          {phase.tasks.map((task, j) => (
                            <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                              <CheckCircle className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" />
                              {task}
                            </li>
                          ))}
                        </ul>
                        <Link href={phase.toolLink}>
                          <Button variant="outline" size="sm" className="text-[#C8A661] border-[#C8A661]/30">
                            {phase.tool} <ArrowRight className="w-3 h-3 ml-2" />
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

        <section className="py-16 bg-muted/30" data-testid="section-fsbo-vs-broker">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                FSBO vs. Broker — Which Is Right for You?
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                A broker charges 8-12% commission ($20K-$50K on an average deal). Here's when it makes sense to pay — and when you can save that money.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="border ring-2 ring-[#C8A661]/30" data-testid="fsbo-card">
                <div className="h-1 bg-[#C8A661]" />
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <h3 className="text-lg font-bold text-foreground">Sell FSBO on WashBizHub</h3>
                    <Badge className="bg-[#C8A661] text-[#0A1628]">$0 Cost</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">Best when you have clean financials, time to manage showings, and a realistically priced asset.</p>
                  <ul className="space-y-2 text-sm text-muted-foreground mb-4">
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" /> No commission — keep 100% of sale price</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" /> 80,000+ qualified buyer network</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" /> Free valuation and CLEANBI grade</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" /> You control the process and timeline</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" /> List in 5 minutes, update anytime</li>
                  </ul>
                  <Link href="/list-your-laundromat">
                    <Button className="w-full bg-[#C8A661] text-[#0A1628] font-bold">
                      List Free Now <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
              <Card className="border" data-testid="broker-card">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <h3 className="text-lg font-bold text-foreground">Hire a Broker</h3>
                    <Badge variant="secondary">8-12% Commission</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">Best when the deal is complex, you don't have time, or you need help with SBA buyer qualification.</p>
                  <ul className="space-y-2 text-sm text-muted-foreground mb-4">
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" /> Broker handles showings and negotiations</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" /> Pre-qualifies buyers for you</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" /> Experience with SBA documentation</li>
                    <li className="flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" /> Market knowledge for complex deals</li>
                    <li className="flex items-start gap-2"><AlertTriangle className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" /> $20K-$50K in fees on average deal</li>
                  </ul>
                  <Link href="/directory">
                    <Button variant="outline" className="w-full">
                      Find Verified Brokers
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="py-16" data-testid="section-seller-tools">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                Free Tools for Sellers
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                { icon: Calculator, title: "Valuation Calculator", desc: "4-method valuation using SDE multiple, revenue multiple, market comps, and asset-based approaches. Instant PDF report.", link: "/valuation-calculator", badge: "Free" },
                { icon: FileText, title: "Exit Prep Checklist", desc: "Everything to do 6-12 months before listing: financials, equipment, lease, cosmetic improvements, documentation.", link: "/template-vault", badge: "Free" },
                { icon: Building, title: "List Your Laundromat", desc: "Free listing on WashBizHub marketplace. 80,000+ buyer reach. CLEANBI grade included. No commission, no fees.", link: "/list-your-laundromat", badge: "Free" },
                { icon: Target, title: "CLEANBI Location Grade", desc: "Buyers will check your location grade. Know your score before they do — and include it in your listing for credibility.", link: "/cleanbi-explorer", badge: "Free" },
                { icon: Scale, title: "Retool ROI Calculator", desc: "Should you upgrade equipment before selling? Model the cost vs. value-add to decide if pre-sale retool makes financial sense.", link: "/retool-calculator", badge: "Free" },
                { icon: Users, title: "Broker Directory", desc: "If you want professional help, find verified laundromat brokers in your market with commission rates and specializations.", link: "/directory", badge: "Free" },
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
                          <Badge variant="secondary" className="text-xs">{tool.badge}</Badge>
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

        <section className="py-16 bg-[#0A1628]" data-testid="section-seller-cta">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              Start With Your Number — Know What It's Worth
            </h2>
            <p className="text-gray-300 mb-8 max-w-2xl mx-auto">
              Our free Valuation Calculator uses four methods to estimate your laundromat's market value. Takes 5 minutes, generates a PDF. Then list for free when you're ready.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link href="/valuation-calculator">
                <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-seller-final-cta">
                  Get Free Valuation
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/list-your-laundromat">
                <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                  List Free Now
                </Button>
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-5 text-sm text-gray-400">
              <div className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-[#C8A661]" /> No commission</div>
              <div className="flex items-center gap-1.5"><Shield className="w-4 h-4 text-[#C8A661]" /> Free valuation</div>
              <div className="flex items-center gap-1.5"><Star className="w-4 h-4 text-[#C8A661]" /> 80,000+ buyer network</div>
            </div>
          </div>
        </section>

        <section className="py-12 bg-[#0A1628]/50" data-testid="section-seller-faq">
          <div className="max-w-3xl mx-auto px-6 lg:px-8">
            <InteractiveFAQ items={SELLER_FAQS} title="Common Questions About Selling a Laundromat" />
          </div>
        </section>

        <RelatedBlogPosts
          searchTerms="sell laundromat valuation exit strategy SDE multiple"
          title="Selling Your Laundromat — Expert Guides"
          subtitle="In-depth articles to help you maximize your sale price and close faster."
        />
      </div>
    </>
  );
}
