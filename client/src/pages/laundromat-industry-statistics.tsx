import { SEO } from "@/components/SEO";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Breadcrumb } from "@/components/Breadcrumb";
import {
  BarChart3, TrendingUp, DollarSign, Users, Building2, MapPin,
  Zap, ArrowRight, ChevronRight, FileText, Calculator, Globe,
  ShieldCheck, Calendar, Lightbulb, Target
} from "lucide-react";

const LAST_UPDATED = "March 2026";

const NATIONAL_STATS = [
  { label: "Coin Laundry Locations (US)", value: "~35,000", source: "US Census Bureau, NAICS 812310" },
  { label: "Industry Annual Revenue", value: "$5.9 Billion", source: "IBISWorld / Census Economic Census" },
  { label: "Annual Establishments Revenue (Avg)", value: "$167,000", source: "Census Bureau, 2022 Economic Census" },
  { label: "Employees in Industry", value: "~170,000", source: "Bureau of Labor Statistics, QCEW" },
  { label: "Owner-Operated (%)","value": "85%+", source: "Coin Laundry Association" },
  { label: "Average Net Income (Owner-Operated)", value: "$35,000–$60,000/yr", source: "CLA Industry Survey" },
  { label: "Absentee-Managed Locations", value: "~30%", source: "Coin Laundry Association" },
  { label: "Industry Growth (5-Year CAGR)", value: "+2.8%", source: "IBISWorld, 2020–2025" },
];

const STATE_MARKET_DATA = [
  { state: "California", locations: "4,200+", avgSalePrice: "$485,000", growth: "+5.2%", renters: "44%" },
  { state: "Florida", locations: "2,800+", avgSalePrice: "$285,000", growth: "+6.9%", renters: "38%" },
  { state: "Texas", locations: "3,200+", avgSalePrice: "$285,000", growth: "+7.4%", renters: "37%" },
  { state: "New York", locations: "2,850+", avgSalePrice: "$425,000", growth: "+3.2%", renters: "46%" },
  { state: "Illinois", locations: "1,450+", avgSalePrice: "$265,000", growth: "+2.8%", renters: "36%" },
  { state: "Georgia", locations: "1,100+", avgSalePrice: "$235,000", growth: "+5.8%", renters: "37%" },
  { state: "Ohio", locations: "1,085+", avgSalePrice: "$195,000", growth: "+3.4%", renters: "35%" },
  { state: "Pennsylvania", locations: "1,185+", avgSalePrice: "$225,000", growth: "+3.1%", renters: "32%" },
];

const EQUIPMENT_STATS = [
  { label: "Avg Machines per Location", value: "22–35 machines", detail: "Mix of top-load, front-load, stack dryers" },
  { label: "Avg Machine Age at Time of Sale", value: "8–12 years", detail: "Equipment lifecycle 12–15 years typical" },
  { label: "Speed Queen Market Share (US)", value: "~45%", detail: "Dominant commercial washer brand" },
  { label: "Card Payment Adoption (New Installs)", value: "~78%", detail: "Card/app systems now standard for new builds" },
  { label: "WDF (Wash-Dry-Fold) Services", value: "~42% of locations", detail: "Growing revenue stream, $2–$4/lb avg pricing" },
  { label: "Commercial Front-Load Washers (Avg Price)", value: "$2,500–$6,000", detail: "Per unit at distributor; Dexter, Speed Queen, Continental" },
];

const VALUATION_BENCHMARKS = [
  { metric: "Typical SDE Multiple", value: "2.0x – 3.5x", note: "Seller's Discretionary Earnings" },
  { metric: "Average Asking Price", value: "$185,000 – $485,000", note: "Nationwide range; CA/NY highest" },
  { metric: "Revenue Multiple", value: "0.8x – 1.6x", note: "Annual gross revenue" },
  { metric: "Monthly Revenue → Price Ratio", value: "~24x – 48x monthly", note: "Rule of thumb for quick valuation" },
  { metric: "Cap Rate (Estimate)", value: "15% – 25%", note: "Varies by location, equipment age, lease" },
  { metric: "Payback Period", value: "4–7 years", note: "Typical for well-located, well-operated mat" },
];

const FAQS = [
  {
    q: "How many laundromats are in the United States?",
    a: "According to the US Census Bureau NAICS code 812310 (Coin-Operated Laundries and Drycleaners), there are approximately 35,000 laundromat locations across the United States. The Coin Laundry Association (CLA) estimates between 29,500 and 35,000 active locations. The discrepancy reflects the mix of standalone coin laundries, attended mat operations, and hybrid laundromat/dry cleaner combinations captured by the census code."
  },
  {
    q: "What is the total revenue of the US laundromat industry?",
    a: "The US coin-operated laundry industry (NAICS 812310) generates approximately $5.9 billion in annual revenue as of 2022 Census data, with consistent growth driven by multifamily housing expansion, immigration-driven demographics, and the addition of WDF (wash-dry-fold) and delivery services. IBISWorld projects continued growth at approximately 2.8% CAGR through 2028."
  },
  {
    q: "How profitable is owning a laundromat?",
    a: "The average owner-operated laundromat generates $35,000–$60,000 in net annual income (SDE — Seller's Discretionary Earnings), though high-performing urban locations can exceed $150,000/year. Profitability depends heavily on location quality (demographics, renter density), equipment age, utility costs, and whether the owner operates the business personally or hires staff. Absentee-managed laundromats typically yield 15–25% lower net income due to labor costs."
  },
  {
    q: "How do you value a laundromat business?",
    a: "Laundromats are typically valued at 2.0x–3.5x Seller's Discretionary Earnings (SDE), or 0.8x–1.6x annual gross revenue. The SDE multiple method is most common among buyers and brokers. A laundromat generating $60,000/year SDE would typically sell for $120,000–$210,000 depending on equipment condition, lease quality, location grade, and market. Use WashBizHub's free Valuation Calculator for a personalized estimate."
  },
  {
    q: "What demographics drive laundromat revenue?",
    a: "The key demand driver for laundromats is renter-occupied households without in-unit washers/dryers. Areas with 35%+ renter rates, household incomes of $25,000–$65,000, and population densities above 5,000/sq mi typically produce the strongest laundromat revenue. Census demographic data, accessible through WashBizHub's CLEANBI scoring system, quantifies these factors for any US address."
  },
];

export default function LaundromatIndustryStatistics() {
  return (
    <>
      <SEO
        title="US Laundromat Industry Statistics 2026 — Market Data"
        description="2026 laundromat industry data: market size, revenue per store, occupancy rates, equipment costs, valuation benchmarks, and growth trends."
        canonicalUrl="/laundromat-industry-statistics"
        ogType="article"
        dateModified="2026-03-06"
        datePublished="2026-01-01"
        articleSection="Industry Research"
        keywords={[
          "laundromat industry statistics",
          "US laundromat market size",
          "how many laundromats in US",
          "laundromat industry revenue",
          "laundromat valuation benchmarks",
          "coin laundry industry data",
          "laundromat market trends 2026",
          "NAICS 812310 statistics",
          "laundromat average revenue",
          "laundromat business statistics",
        ]}
        author={{ name: "Nick Kremers", url: "https://washbizhub.com/about", jobTitle: "Founder & Laundromat Industry Consultant" }}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "Dataset",
          "name": "US Laundromat Industry Statistics 2026",
          "description": "Comprehensive statistics on the US coin-operated laundry industry including location counts, revenue, valuation benchmarks, equipment data, and state-by-state market analysis.",
          "url": "https://washbizhub.com/laundromat-industry-statistics",
          "creator": { "@type": "Organization", "name": "WashBizHub", "url": "https://washbizhub.com" },
          "dateModified": "2026-03-06",
          "temporalCoverage": "2022/2026",
          "spatialCoverage": { "@type": "Place", "name": "United States of America" },
          "keywords": "laundromat, coin laundry, NAICS 812310, industry statistics, market data",
          "license": "https://washbizhub.com/terms",
          "about": { "@type": "Thing", "name": "Coin-Operated Laundries and Drycleaners", "identifier": "NAICS 812310" },
        }}
        faqs={FAQS.map(f => ({ question: f.q, answer: f.a }))}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Industry Data", url: "/laundromat-industry-statistics" },
        ]}
      />

      <div className="min-h-screen bg-background">
        <div className="bg-[#0A1628] py-16 relative overflow-hidden">
          <div className="absolute inset-0 opacity-5" style={{ backgroundImage: "radial-gradient(circle at 20% 50%, #C8A661 0%, transparent 50%)" }} />
          <div className="container mx-auto px-4 max-w-7xl relative">
            <Breadcrumb items={[
              { name: "Home", url: "/" },
              { name: "Industry Statistics", url: "/laundromat-industry-statistics" },
            ]} />
            <div className="mt-6 max-w-4xl">
              <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 mb-4">
                <Calendar className="w-3 h-3 mr-1" /> Updated {LAST_UPDATED}
              </Badge>
              <h1 className="text-4xl md:text-5xl font-black text-white mb-4" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
                US LAUNDROMAT INDUSTRY STATISTICS 2026
              </h1>
              <p className="text-white/70 text-lg max-w-3xl leading-relaxed">
                The definitive data resource for the US coin-operated laundry industry. Market size, revenue benchmarks, state-by-state data, equipment statistics, and valuation multiples — sourced from US Census Bureau, BLS, IBISWorld, and the Coin Laundry Association.
              </p>
              <div className="flex flex-wrap gap-3 mt-6">
                <Link href="/cleanbi-explorer">
                  <Button className="bg-[#C8A661] text-[#0A1628] font-bold">
                    Grade Any Location <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
                <Link href="/valuation">
                  <Button variant="outline" className="border-white/30 text-white">
                    Free Valuation Tool
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 max-w-7xl py-12">
          <section className="mb-16">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-[#C8A661]/10">
                <BarChart3 className="w-6 h-6 text-[#C8A661]" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">National Industry Overview</h2>
                <p className="text-sm text-muted-foreground">Source: US Census Bureau NAICS 812310, BLS, Coin Laundry Association</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {NATIONAL_STATS.map((stat, i) => (
                <Card key={i} className="border">
                  <CardContent className="p-5">
                    <p className="text-2xl font-black text-[#C8A661] mb-1">{stat.value}</p>
                    <p className="text-sm font-semibold mb-2">{stat.label}</p>
                    <p className="text-xs text-muted-foreground">{stat.source}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <section className="mb-16">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-[#C8A661]/10">
                <MapPin className="w-6 h-6 text-[#C8A661]" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Top Laundromat Markets by State</h2>
                <p className="text-sm text-muted-foreground">Estimated locations, average sale prices, and market growth rates</p>
              </div>
            </div>
            <Card className="border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-muted/50 border-b">
                      <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">State</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Est. Locations</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Avg Sale Price</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Mkt Growth</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Renter Rate</th>
                      <th className="py-3 px-4" />
                    </tr>
                  </thead>
                  <tbody>
                    {STATE_MARKET_DATA.map((row, i) => (
                      <tr key={i} className="border-b hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4 font-semibold">{row.state}</td>
                        <td className="py-3 px-4 text-right text-muted-foreground">{row.locations}</td>
                        <td className="py-3 px-4 text-right font-semibold text-[#C8A661]">{row.avgSalePrice}</td>
                        <td className="py-3 px-4 text-right text-green-500 font-semibold">{row.growth}</td>
                        <td className="py-3 px-4 text-right text-muted-foreground">{row.renters}</td>
                        <td className="py-3 px-4 text-right">
                          <Link href={`/laundromats-for-sale/${row.state.toLowerCase().replace(/\s+/g, "-")}`}>
                            <Button variant="ghost" size="sm" className="text-[#C8A661] h-7">
                              View State <ChevronRight className="w-3 h-3 ml-1" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-4 border-t">
                <Link href="/laundromats-for-sale">
                  <Button variant="outline" size="sm">
                    View All 50 States <ArrowRight className="w-3 h-3 ml-2" />
                  </Button>
                </Link>
              </div>
            </Card>
          </section>

          <section className="mb-16">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-[#C8A661]/10">
                <DollarSign className="w-6 h-6 text-[#C8A661]" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Valuation Benchmarks</h2>
                <p className="text-sm text-muted-foreground">Industry-standard multiples for pricing laundromat acquisitions</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {VALUATION_BENCHMARKS.map((bm, i) => (
                <Card key={i} className="border">
                  <CardContent className="p-5">
                    <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">{bm.metric}</p>
                    <p className="text-xl font-black text-[#C8A661] mb-2">{bm.value}</p>
                    <p className="text-xs text-muted-foreground">{bm.note}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="mt-6 p-5 rounded-xl bg-[#0A1628] border border-[#C8A661]/20">
              <div className="flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-[#C8A661] mt-0.5 shrink-0" />
                <div>
                  <p className="text-white font-semibold mb-1">How to use these benchmarks</p>
                  <p className="text-white/70 text-sm leading-relaxed">These are industry averages. A well-located laundromat with newer equipment, strong lease terms, and growing WDF revenue commands the high end of these multiples. Use WashBizHub's free ROI and Valuation calculators to apply these benchmarks to any specific deal.</p>
                  <div className="flex gap-3 mt-3">
                    <Link href="/roi-calculator">
                      <Button size="sm" className="bg-[#C8A661] text-[#0A1628] font-bold text-xs h-8">
                        ROI Calculator
                      </Button>
                    </Link>
                    <Link href="/valuation">
                      <Button size="sm" variant="outline" className="border-white/30 text-white text-xs h-8">
                        Valuation Tool
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="mb-16">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-[#C8A661]/10">
                <Zap className="w-6 h-6 text-[#C8A661]" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Equipment Statistics</h2>
                <p className="text-sm text-muted-foreground">Commercial laundry equipment market data and adoption rates</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {EQUIPMENT_STATS.map((stat, i) => (
                <Card key={i} className="border">
                  <CardContent className="p-5">
                    <p className="text-sm font-semibold mb-2">{stat.label}</p>
                    <p className="text-xl font-black text-[#C8A661] mb-2">{stat.value}</p>
                    <p className="text-xs text-muted-foreground">{stat.detail}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <section className="mb-16">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 rounded-lg bg-[#C8A661]/10">
                <FileText className="w-6 h-6 text-[#C8A661]" />
              </div>
              <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
            </div>
            <div className="space-y-4">
              {FAQS.map((faq, i) => (
                <Card key={i} className="border">
                  <CardContent className="p-6">
                    <h3 className="font-bold text-base mb-3">{faq.q}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{faq.a}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <section className="mb-12">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-[#C8A661]/10">
                <ShieldCheck className="w-6 h-6 text-[#C8A661]" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Data Sources & Methodology</h2>
                <p className="text-sm text-muted-foreground">How we compile and verify these statistics</p>
              </div>
            </div>
            <Card className="border">
              <CardContent className="p-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-bold mb-3">Primary Sources</h3>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li className="flex items-start gap-2"><ChevronRight className="w-4 h-4 text-[#C8A661] mt-0.5 shrink-0" /><span><strong className="text-foreground">US Census Bureau</strong> — 2022 Economic Census, NAICS 812310 (Coin-Operated Laundries and Drycleaners), County Business Patterns</span></li>
                      <li className="flex items-start gap-2"><ChevronRight className="w-4 h-4 text-[#C8A661] mt-0.5 shrink-0" /><span><strong className="text-foreground">Bureau of Labor Statistics</strong> — Quarterly Census of Employment and Wages (QCEW), May 2024 Occupational Employment Statistics</span></li>
                      <li className="flex items-start gap-2"><ChevronRight className="w-4 h-4 text-[#C8A661] mt-0.5 shrink-0" /><span><strong className="text-foreground">Coin Laundry Association (CLA)</strong> — Annual Industry Survey, Operator Research Reports</span></li>
                      <li className="flex items-start gap-2"><ChevronRight className="w-4 h-4 text-[#C8A661] mt-0.5 shrink-0" /><span><strong className="text-foreground">IBISWorld</strong> — Industry Research Report: Coin-Operated Laundries, 2024</span></li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-bold mb-3">WashBizHub Platform Data</h3>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li className="flex items-start gap-2"><ChevronRight className="w-4 h-4 text-[#C8A661] mt-0.5 shrink-0" /><span>Sale price data derived from active and closed marketplace listings tracked by WashBizHub</span></li>
                      <li className="flex items-start gap-2"><ChevronRight className="w-4 h-4 text-[#C8A661] mt-0.5 shrink-0" /><span>CLEANBI demographic analysis of 10,000+ scored locations across all 50 states</span></li>
                      <li className="flex items-start gap-2"><ChevronRight className="w-4 h-4 text-[#C8A661] mt-0.5 shrink-0" /><span>Community survey data from 80,000+ member Facebook group (WashBizHub)</span></li>
                      <li className="flex items-start gap-2"><ChevronRight className="w-4 h-4 text-[#C8A661] mt-0.5 shrink-0" /><span>Equipment error code database: 81 models from 70+ manufacturers tracked by Service Guy AI</span></li>
                    </ul>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-6 pt-4 border-t">
                  Statistics are updated periodically. Regional sale price data represents estimates based on available market data and should be treated as directional benchmarks, not appraisals. Last updated: {LAST_UPDATED}. For investment decisions, consult a licensed business broker or CPA.
                </p>
              </CardContent>
            </Card>
          </section>

          <section className="rounded-2xl bg-[#0A1628] border border-[#C8A661]/20 p-8 text-center">
            <Target className="w-12 h-12 text-[#C8A661] mx-auto mb-4" />
            <h2 className="text-2xl font-black text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              PUT THIS DATA TO WORK
            </h2>
            <p className="text-white/70 mb-6 max-w-xl mx-auto">
              WashBizHub's free tools apply industry benchmarks to your specific address, deal, or location. Run a free CLEANBI grade on any US address in 60 seconds.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link href="/cleanbi-explorer">
                <Button className="bg-[#C8A661] text-[#0A1628] font-bold">
                  Free Location Grade <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/calculators">
                <Button variant="outline" className="border-white/30 text-white">
                  <Calculator className="w-4 h-4 mr-2" /> All Calculators
                </Button>
              </Link>
              <Link href="/marketplace">
                <Button variant="outline" className="border-white/30 text-white">
                  <Building2 className="w-4 h-4 mr-2" /> Browse Listings
                </Button>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
