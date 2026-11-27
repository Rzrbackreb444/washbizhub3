import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { InteractiveFAQ } from "@/components/InteractiveFAQ";
import { RelatedBlogPosts } from "@/components/RelatedBlogPosts";
import { 
  Wrench, Monitor, DollarSign, 
  ArrowRight, CheckCircle, Settings, TrendingUp,
  Cpu, BarChart3, AlertTriangle, Lightbulb,
  ChevronRight, Timer, Zap, ShieldCheck,
  Droplets, Gauge, Star, Shield,
  Calculator, Clock, Hammer
} from "lucide-react";

const OWNER_FAQS = [
  { question: "How do I increase my laundromat revenue?", answer: "Top strategies: optimize vend pricing with WDF analysis (most stores are underpriced 15-25%), add wash-dry-fold service (30-50% margin boost), upgrade to high-efficiency machines, extend hours, and improve your Google Business profile. Our ROI calculator models each scenario with your actual numbers." },
  { question: "How often should I replace laundromat equipment?", answer: "Commercial washers last 10-15 years, dryers 12-18 years. Replace when repair costs exceed 50% of replacement cost per year, or when utility savings from new machines justify the investment. Use our Retool ROI Calculator to model the exact break-even point for your equipment." },
  { question: "What is a good profit margin for a laundromat?", answer: "Healthy laundromats run 25-35% net profit margins. Self-service only stores average 30-35%. Adding WDF service can increase total revenue by 40% but margins on WDF are 15-25%. Monitor your margins monthly with the My Laundromat dashboard." },
  { question: "How do I diagnose equipment problems?", answer: "Service Guy AI identifies issues from error codes, symptoms, or photos. Enter any code from Dexter, Maytag, Continental, Speed Queen, and 70+ other brands for step-by-step repair guides, parts lists, and cost estimates — all free." },
  { question: "Should I hire an attendant or run unattended?", answer: "Attended stores earn 15-25% more revenue and reduce vandalism. The break-even is typically 1,500+ sq ft or $15K+/month revenue. Our Staffing Calculator models attendant costs vs. revenue gains for your specific situation." },
  { question: "How much should I charge per wash and dry?", answer: "Pricing depends on your market, machine size, and competition. National averages: top-load $2.50-$4.00, front-load 20lb $3.50-$5.50, 40lb $5.00-$8.00, 60lb $7.00-$10.00. Dryers: $0.25-$0.50 per 6-8 minutes. Our WDF Pricing Optimizer analyzes your market and recommends optimal vend prices." },
  { question: "What are the biggest expenses for laundromat owners?", answer: "In order: rent/lease (20-30% of revenue), utilities (15-25% — water, gas, electric, sewer), equipment payments (10-20%), labor if attended (10-15%), supplies (3-5%), insurance (2-3%), maintenance (3-5%). Water and gas are the most controllable — high-efficiency machines cut both by 30-40%." },
  { question: "How do I know when my laundromat needs a retool?", answer: "Signs: repair frequency increasing (2+ calls/month per machine), utility costs rising despite stable usage, machines older than 12 years, customers complaining about cycle times, or competitors have newer equipment. Our Retool ROI Calculator models the exact payback period for new equipment." }
];

const REVENUE_LEVERS = [
  {
    lever: "Vend Price Optimization",
    impact: "+15-25% revenue",
    description: "Most laundromats are underpriced. A $0.50 increase across 30 machines = $4,500-$9,000/year more revenue with zero additional costs. Customers rarely switch over small price increases — the inconvenience of driving further outweighs $0.50.",
    tool: "WDF Pricing Optimizer",
    toolLink: "/wdf-pricing-optimizer"
  },
  {
    lever: "Add Wash-Dry-Fold Service",
    impact: "+30-50% total revenue",
    description: "WDF service averages $2.00-$4.00/lb with 15-25% margins after labor. A store processing 200 lbs/day at $2.50/lb adds $15,000/month in gross revenue. Start with a folding table and scale up — you don't need a full buildout to start.",
    tool: "WDF Calculator",
    toolLink: "/wdf-pricing-optimizer"
  },
  {
    lever: "Extended Hours",
    impact: "+10-15% revenue",
    description: "Most laundromats close at 8-9 PM. Extending to 11 PM or 24 hours captures shift workers, late-night customers, and college students. Card-only after hours eliminates cash-handling risk. Revenue per additional hour averages $8-$15 in mid-density markets.",
    tool: "Revenue Simulator",
    toolLink: "/what-if-analysis"
  },
  {
    lever: "High-Efficiency Equipment Upgrade",
    impact: "30-40% utility savings",
    description: "Modern commercial washers use 40% less water and 30% less gas than 15-year-old machines. On a 30-machine store spending $3,000/month on utilities, that's $1,000-$1,200/month in savings — plus faster cycle times mean more turns per day.",
    tool: "Retool ROI Calculator",
    toolLink: "/retool-calculator"
  }
];

const DIAGNOSTIC_WORKFLOW = [
  { step: "Machine throws error code", icon: AlertTriangle, color: "text-red-400" },
  { step: "Enter code in Service Guy AI", icon: Wrench, color: "text-[#C8A661]" },
  { step: "Get diagnosis + repair steps", icon: Lightbulb, color: "text-blue-400" },
  { step: "Order parts or call tech", icon: Hammer, color: "text-green-400" },
];

const OWNER_METRICS = [
  { metric: "Revenue per Machine/Month", good: "$200-$350", great: "$350-$500+", note: "Includes all machine types" },
  { metric: "Utility Cost % of Revenue", good: "20-25%", great: "15-20%", note: "Water, gas, electric, sewer" },
  { metric: "Turns per Machine/Day", good: "4-6", great: "7-10+", note: "Front-load washers" },
  { metric: "Net Profit Margin", good: "25-30%", great: "30-40%", note: "After all expenses" },
  { metric: "Repair Cost % of Revenue", good: "3-5%", great: "Under 3%", note: "Monthly average" },
  { metric: "Customer Return Rate", good: "60-70%", great: "75%+", note: "Monthly regulars" },
];

export default function ForOwners() {
  return (
    <>
      <SEO
        title="Run Your Laundromat Smarter — Owner's Operations Guide"
        description="Increase laundromat revenue 15-50% with vend pricing optimization, WDF service, equipment diagnostics, and utility cost reduction. Free tools for laundromat owners."
        canonicalUrl="/for-owners"
        keywords={[
          "laundromat owner tools",
          "increase laundromat revenue",
          "laundromat equipment diagnostics",
          "laundromat vend pricing",
          "wash dry fold service",
          "laundromat profit margin",
          "laundromat maintenance",
          "Service Guy AI",
          "laundromat operations",
          "laundromat utility costs"
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "For Owners", url: "/for-owners" }
        ]}
        faqs={OWNER_FAQS}
      />
      
      <div className="min-h-screen bg-background">
        <section className="py-16 md:py-24 bg-gradient-to-b from-[#0A1628] to-[#1a3a5c]" data-testid="section-owner-hero">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto">
              <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30" data-testid="badge-owner-persona">
                <Settings className="w-3 h-3 mr-1" />
                For Owners & Operators
              </Badge>
              <h1 className="text-3xl md:text-5xl font-bold text-white mb-6" data-testid="text-owner-headline">
                Run a More Profitable Laundromat — Starting Today
              </h1>
              <p className="text-lg md:text-xl text-gray-300 mb-8" data-testid="text-owner-subheadline">
                Most laundromats leave 15-25% of potential revenue on the table. Vend pricing, WDF service, equipment efficiency, and operational hours — we'll show you exactly where your money is and how to get more of it.
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link href="/service-guy-ai">
                  <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-owner-cta-primary">
                    <Wrench className="w-4 h-4 mr-2" />
                    Diagnose Equipment Issue
                  </Button>
                </Link>
                <Link href="/wdf-pricing-optimizer">
                  <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10" data-testid="button-owner-cta-secondary">
                    Optimize Vend Pricing
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </div>
            
            <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-6 text-center" data-testid="owner-stats">
              <div>
                <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">81</div>
                <div className="text-sm text-gray-400">Error Codes Covered</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">70+</div>
                <div className="text-sm text-gray-400">Equipment Brands</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">24/7</div>
                <div className="text-sm text-gray-400">AI Diagnostics</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">15-50%</div>
                <div className="text-sm text-gray-400">Revenue Lift Potential</div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 md:py-20" data-testid="section-revenue-levers">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge className="mb-3 bg-green-500/10 text-green-400 border-green-500/20">
                <TrendingUp className="w-3 h-3 mr-1" /> Revenue Growth
              </Badge>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                4 Proven Ways to Increase Laundromat Revenue
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                These aren't theories — they're the four highest-impact changes we've seen across thousands of stores. Each one has a free tool to model the exact impact on your numbers.
              </p>
            </div>
            
            <div className="space-y-5">
              {REVENUE_LEVERS.map((lever, i) => (
                <Card key={i} className="border overflow-hidden" data-testid={`revenue-lever-${i}`}>
                  <CardContent className="p-0">
                    <div className="flex flex-col md:flex-row">
                      <div className="md:w-44 bg-[#0A1628] flex flex-col items-center justify-center p-5 gap-2">
                        <span className="text-xl font-black text-[#C8A661]">{lever.impact}</span>
                        <span className="text-xs text-gray-400 text-center">Typical Impact</span>
                      </div>
                      <div className="flex-1 p-6">
                        <h3 className="text-lg font-bold text-foreground mb-2">{lever.lever}</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed mb-4">{lever.description}</p>
                        <Link href={lever.toolLink}>
                          <Button variant="outline" size="sm" className="text-[#C8A661] border-[#C8A661]/30">
                            {lever.tool} <ArrowRight className="w-3 h-3 ml-2" />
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

        <section className="py-16 bg-muted/30" data-testid="section-kpi-benchmarks">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                Laundromat KPI Benchmarks — How Do You Compare?
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Track these six metrics monthly. If you're in the "Good" column, there's room to grow. If you're below "Good," that metric is costing you money.
              </p>
            </div>
            <Card className="border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-muted/50 border-b">
                      <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Metric</th>
                      <th className="text-center py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Good</th>
                      <th className="text-center py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Great</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {OWNER_METRICS.map((row, i) => (
                      <tr key={i} className="border-b hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4 font-semibold text-sm">{row.metric}</td>
                        <td className="py-3 px-4 text-center text-sm text-muted-foreground">{row.good}</td>
                        <td className="py-3 px-4 text-center text-sm font-semibold text-[#C8A661]">{row.great}</td>
                        <td className="py-3 px-4 text-right text-xs text-muted-foreground">{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <div className="mt-4 text-center">
              <Link href="/my-laundromat">
                <Button className="bg-[#0A1628] text-white">
                  <Gauge className="w-4 h-4 mr-2" /> Track Your KPIs — My Laundromat Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="py-16" data-testid="section-diagnostics">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="grid md:grid-cols-2 gap-10 items-start">
              <div>
                <Badge className="mb-3 bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20">
                  <Wrench className="w-3 h-3 mr-1" /> Equipment
                </Badge>
                <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
                  Fix Equipment Issues in Minutes, Not Days
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  Service Guy AI covers 81 machine models across 70+ commercial laundry brands. Enter the error code from your machine's display, describe symptoms, or upload a photo — get step-by-step repair instructions, parts lists with part numbers, and a Fix vs. Replace cost comparison.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  The average service call costs $150-$300 and takes 3-5 business days to schedule. Service Guy AI gives you the same diagnosis in 30 seconds — free. If you still need a tech, you'll know exactly what to tell them.
                </p>

                <div className="space-y-3 mb-6">
                  {DIAGNOSTIC_WORKFLOW.map((item, i) => {
                    const Icon = item.icon;
                    return (
                      <div key={i} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                          <Icon className={`w-4 h-4 ${item.color}`} />
                        </div>
                        <div className="flex-1 flex items-center gap-2">
                          <span className="text-sm text-foreground">{item.step}</span>
                          {i < DIAGNOSTIC_WORKFLOW.length - 1 && <ChevronRight className="w-3 h-3 text-muted-foreground" />}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Link href="/service-guy-ai">
                  <Button className="bg-[#C8A661] text-[#0A1628] font-semibold">
                    <Wrench className="w-4 h-4 mr-2" /> Open Service Guy AI
                  </Button>
                </Link>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-foreground">Popular Error Code Lookups</h3>
                {[
                  { brand: "Dexter", codes: "E1, E2, E6, E8, E11", desc: "Door lock, fill, drain, motor, inverter issues" },
                  { brand: "Speed Queen", codes: "nF, nd, Lr, dL, DO", desc: "No fill, no drain, long run, door lock, door open" },
                  { brand: "Maytag Commercial", codes: "F5E2, F8E1, F0E5, F7E1", desc: "Door, water supply, unbalanced, motor" },
                  { brand: "Continental Girbau", codes: "E01, E02, E05, E07", desc: "Water inlet, drain, imbalance, motor" },
                  { brand: "LG Commercial", codes: "OE, dE, LE, UE, FE", desc: "Drain, door, motor, unbalanced, overflow" },
                ].map((item) => (
                  <Card key={item.brand} className="border" data-testid={`error-codes-${item.brand.toLowerCase().replace(/\s+/g, '-')}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h4 className="font-semibold text-foreground text-sm">{item.brand}</h4>
                        <Link href={`/error-codes/brand/${item.brand.toLowerCase().replace(/\s+/g, '-')}`}>
                          <span className="text-xs text-[#C8A661] cursor-pointer">All codes</span>
                        </Link>
                      </div>
                      <p className="text-xs text-muted-foreground mb-1">Common: {item.codes}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </CardContent>
                  </Card>
                ))}
                <Link href="/error-codes">
                  <Button variant="outline" size="sm" className="w-full">
                    Browse All 81 Machine Models <ArrowRight className="w-3 h-3 ml-2" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 bg-muted/30" data-testid="section-utility-costs">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                Utility Costs — The #2 Expense You Can Control
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Rent is #1 but it's fixed. Utilities are #2 and directly controllable. Water and gas make up 70% of utility costs — both drop 30-40% with high-efficiency equipment.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { icon: Droplets, name: "Water", range: "$800-$2,500/mo", tip: "High-efficiency front-loads use 40% less water per cycle" },
                { icon: Zap, name: "Gas/Heat", range: "$600-$2,000/mo", tip: "Modern dryers recirculate heat — 30% less gas consumption" },
                { icon: Lightbulb, name: "Electric", range: "$400-$1,200/mo", tip: "LED conversion + variable frequency drives cut 20%" },
                { icon: Gauge, name: "Sewer", range: "$500-$1,500/mo", tip: "Often 1:1 with water — reducing water cuts sewer equally" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.name} className="border" data-testid={`utility-${item.name.toLowerCase()}`}>
                    <CardContent className="p-5">
                      <div className="w-9 h-9 rounded-lg bg-[#0A1628] flex items-center justify-center mb-3">
                        <Icon className="w-4 h-4 text-[#C8A661]" />
                      </div>
                      <h3 className="font-bold text-foreground text-sm mb-1">{item.name}</h3>
                      <p className="text-lg font-black text-[#C8A661] mb-2">{item.range}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.tip}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
            <div className="mt-6 flex flex-wrap gap-3 justify-center">
              <Link href="/retool-calculator">
                <Button className="bg-[#0A1628] text-white">
                  <Calculator className="w-4 h-4 mr-2" /> Retool ROI Calculator
                </Button>
              </Link>
              <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" target="_blank" rel="noopener noreferrer">
                <Button variant="outline">
                  Get Equipment Pricing from AAdvantage <ArrowRight className="w-3 h-3 ml-2" />
                </Button>
              </a>
            </div>
          </div>
        </section>

        <section className="py-16" data-testid="section-owner-tools">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                Free Tools for Laundromat Owners
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                { icon: Wrench, title: "Service Guy AI", desc: "81 machine models, photo diagnosis, repair guides, parts lists. Free instant diagnostics for 15 brands.", link: "/service-guy-ai", badge: "Most Used" },
                { icon: DollarSign, title: "WDF Pricing Optimizer", desc: "Analyze your market and get optimal vend pricing recommendations based on competition and demographics.", link: "/wdf-pricing-optimizer", badge: "Revenue" },
                { icon: Calculator, title: "Retool ROI Calculator", desc: "Model the payback period for new equipment. Compare old vs. new machines including utility savings and financing.", link: "/retool-calculator", badge: "Equipment" },
                { icon: Gauge, title: "My Laundromat Dashboard", desc: "Track revenue, expenses, equipment health, maintenance schedules, and business KPIs in one place.", link: "/my-laundromat", badge: "Pro" },
                { icon: BarChart3, title: "Valuation Calculator", desc: "Know what your laundromat is worth today. Four valuation methods using SDE, revenue, and market multiples.", link: "/valuation-calculator", badge: "Free" },
                { icon: Monitor, title: "CLEANBI for Your Location", desc: "Run a competitive analysis on your own address. See who's around you, what demographics you serve, and where gaps exist.", link: "/cleanbi-explorer", badge: "Free" },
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
        
        <section className="py-16 bg-[#0A1628]" data-testid="section-owner-cta">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              Your Laundromat Is Leaving Money on the Table
            </h2>
            <p className="text-gray-300 mb-8 max-w-2xl mx-auto">
              Run a free diagnostic on your equipment or optimize your vend pricing. Most owners find at least one lever worth $500+/month within 10 minutes.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link href="/service-guy-ai">
                <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-owner-final-cta">
                  Open Service Guy AI
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/wdf-pricing-optimizer">
                <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                  Optimize Pricing
                </Button>
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-5 text-sm text-gray-400">
              <div className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-[#C8A661]" /> Free diagnostics</div>
              <div className="flex items-center gap-1.5"><Shield className="w-4 h-4 text-[#C8A661]" /> 15 brands supported</div>
              <div className="flex items-center gap-1.5"><Star className="w-4 h-4 text-[#C8A661]" /> 81 machine models</div>
            </div>
          </div>
        </section>

        <section className="py-12 bg-[#0A1628]/50" data-testid="section-owner-faq">
          <div className="max-w-3xl mx-auto px-6 lg:px-8">
            <InteractiveFAQ items={OWNER_FAQS} title="Common Questions From Laundromat Owners" />
          </div>
        </section>

        <RelatedBlogPosts
          searchTerms="laundromat operations revenue management equipment maintenance vend pricing"
          title="Owner's Toolkit — Expert Articles"
          subtitle="Practical guides to run your laundromat more profitably."
        />
      </div>
    </>
  );
}
