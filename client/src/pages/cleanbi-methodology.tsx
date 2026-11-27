import { useState } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { Breadcrumb } from "@/components/Breadcrumb";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger
} from "@/components/ui/accordion";
import {
  Calculator, Target, TrendingUp, Users, MapPin, Building2,
  DollarSign, BarChart3, Shield, Award, CheckCircle, ArrowRight,
  Scale, FileText, Lightbulb, Star, Brain, Zap, Camera, ChevronRight,
  ExternalLink, Quote, Database, Clock, AlertTriangle, Info, GitCommit
} from "lucide-react";

const ALGORITHM_VERSION = "4.0";
const LAST_UPDATED = "April 2026";

const seventeenFactors = [
  { name: "Rent % of Revenue", weight: 10, method: "Inverse normalize (lower = better)", optimal: "10–18%", category: "Numbers" },
  { name: "EBITDA Margin", weight: 10, method: "Linear normalize", optimal: "20–35%", category: "Numbers" },
  { name: "Turns Per Day", weight: 10, method: "Linear normalize", optimal: "4–6 TPD", category: "Equipment" },
  { name: "Market Saturation", weight: 8, method: "Inverse of competitor density (1mi/2mi/3mi)", optimal: "Lower density wins", category: "Intelligence" },
  { name: "DSCR (Debt Service Coverage)", weight: 8, method: "Linear normalize", optimal: "1.25–2.0", category: "Numbers" },
  { name: "Renter Percentage", weight: 6, method: "Linear normalize", optimal: "40–70%", category: "Customer" },
  { name: "Population Density", weight: 6, method: "Linear normalize", optimal: "2,000–5,000/sq mi", category: "Customer" },
  { name: "Traffic Score", weight: 6, method: "Direct 0–100 (Google Places + road-class signal)", optimal: "70+ is strong", category: "Location" },
  { name: "Equipment Mix Score", weight: 6, method: "Direct 0–100 (washer/dryer ratio + capacity fit)", optimal: "70+ is strong", category: "Equipment" },
  { name: "Median Household Income", weight: 5, method: "Bell curve to $55K target", optimal: "$40K–$70K", category: "Customer" },
  { name: "Utilities % of Revenue", weight: 5, method: "Inverse normalize", optimal: "8–12%", category: "Numbers" },
  { name: "Parking Score", weight: 4, method: "Direct 0–100", optimal: "70+ is strong", category: "Location" },
  { name: "Cashless Payment Enabled", weight: 4, method: "Boolean (100 if yes, 40 if no)", optimal: "Yes", category: "Adaptability" },
  { name: "WDF (Wash-Dry-Fold) Space", weight: 4, method: "Linear normalize on dedicated sqft", optimal: "200–500 sqft", category: "Adaptability" },
  { name: "Household Size", weight: 3, method: "Linear normalize", optimal: "2.5–3.5 persons", category: "Customer" },
  { name: "Delivery Ready", weight: 3, method: "Boolean (100 if yes, 50 if no)", optimal: "Yes", category: "Adaptability" },
  { name: "Curbside Ready", weight: 2, method: "Boolean (100 if yes, 50 if no)", optimal: "Yes", category: "Adaptability" }
];

const dataSources = [
  { name: "US Census Bureau (ACS 5-Year)", provides: "Population, household income, renter %, household size, age distribution", refresh: "Annual (ACS release schedule)", coverage: "All US Census tracts" },
  { name: "Google Places API", provides: "Competitor locations, ratings, hours, business categories within trade area", refresh: "Live (per query, cached 24h)", coverage: "Nationwide" },
  { name: "Google Maps / Routes", provides: "Drive-time isochrones, traffic patterns, road accessibility, parking signal", refresh: "Live (per query, cached 7d)", coverage: "Nationwide" },
  { name: "ATTOM Property Data", provides: "Property type, building size, lot size, ownership, last sale, assessed value", refresh: "Quarterly", coverage: "155M+ US parcels" },
  { name: "Bureau of Labor Statistics (QCEW)", provides: "County-level employment & wage data for labor cost modeling", refresh: "Quarterly", coverage: "All US counties" },
  { name: "Mapbox", provides: "Geocoding, isochrone fallbacks, map rendering", refresh: "Live", coverage: "Nationwide" },
  { name: "WashBizHub Internal Database", provides: "35,000+ verified laundromat locations, equipment catalog, regional benchmarks", refresh: "Continuous (community submissions + manual curation)", coverage: "US" },
  { name: "User-Provided Inputs", provides: "Actual rent, EBITDA, turns/day, equipment mix, WDF/delivery flags", refresh: "Per analysis", coverage: "Any address user runs" }
];

const limitations = [
  { title: "Self-reported financials are not audited", desc: "When you enter rent, EBITDA, or turns/day yourself, CLEANBI uses those values as-is. Garbage in, garbage out. Always verify financials against tax returns, P&Ls, and water bills during diligence." },
  { title: "Mobile foot traffic is approximated, not measured", desc: "We use road-class + Google Places signal density as a proxy. We do not currently integrate Placer.ai or SafeGraph mobile-device data. For very high-stakes decisions, supplement with a pro foot-traffic study." },
  { title: "Hyperlocal nuance is invisible from data alone", desc: "A score can't see a stinky alley, a hostile neighbor, an upcoming road closure, or whether the landlord is reasonable. CLEANBI is a screening tool — it narrows the field, it does not replace a site visit." },
  { title: "New-build / pre-construction sites have lower confidence", desc: "When there's no operating history and limited surrounding data (rural/exurban greenfield), CLEANBI's confidence interval widens. Treat scores in those scenarios as directional only." },
  { title: "International coverage is limited", desc: "The model is calibrated against US Census + US laundromat outcomes. Canadian, Mexican, and overseas addresses will return a score but it should be considered exploratory." },
  { title: "Future change is modeled with caveats", desc: "We can show 'what-if a new apartment complex is built here' scenarios via the What-If tool, but those are user-supplied assumptions, not predictions." }
];

const NICK_IMAGE = "/blog-images/nick-kremers-author.jpg";

const scoringCategories = [
  {
    key: "customer", name: "Customer", weight: 20, icon: Users,
    color: "#C8A661",
    description: "Population density, household income, renter concentration",
    factors: [
      { name: "Population Density", description: "Residents per square mile within your trade area. Higher density = more potential customers." },
      { name: "Median Income", description: "Household income levels — optimal range is $35K–$65K for coin laundry demand." },
      { name: "Renter Percentage", description: "Renters rarely have in-unit washers. High renter % is a strong positive signal." }
    ]
  },
  {
    key: "location", name: "Location", weight: 18, icon: MapPin,
    color: "#3B82F6",
    description: "Visibility, accessibility, parking, foot traffic patterns",
    factors: [
      { name: "Walk Score", description: "Pedestrian accessibility. High walk scores drive spontaneous visits." },
      { name: "Transit Access", description: "Proximity to bus/train stops expands your effective trade area." },
      { name: "Visibility", description: "Street frontage, signage potential, corner lot advantage, parking availability." }
    ]
  },
  {
    key: "equipment", name: "Equipment", weight: 15, icon: Zap,
    color: "#8B5CF6",
    description: "Machine mix, age, capacity, efficiency potential",
    factors: [
      { name: "Market Capacity", description: "Optimal machine count for the trade area population — over-equipped or under-equipped both hurt." },
      { name: "Efficiency Potential", description: "Modern Energy Star equipment cuts utility costs 20–40% vs. older machines." },
      { name: "Mix Optimization", description: "Washer/dryer ratio, capacity distribution, and whether top-load vs. front-load matches the market." }
    ]
  },
  {
    key: "numbers", name: "Numbers", weight: 15, icon: DollarSign,
    color: "#22C55E",
    description: "Revenue potential, margins, ROI benchmarks",
    factors: [
      { name: "Revenue Potential", description: "Projected gross revenue based on market size, pricing, and utilization rates." },
      { name: "Cost Efficiency", description: "Rent-to-revenue ratio, utility benchmarks, labor requirements vs. market." },
      { name: "ROI Outlook", description: "Expected return vs. industry benchmarks. Healthy laundromats target 20–35% cash-on-cash." }
    ]
  },
  {
    key: "adaptability", name: "Adaptability", weight: 12, icon: TrendingUp,
    color: "#F59E0B",
    description: "Growth potential, service diversification, expansion room",
    factors: [
      { name: "Service Diversification", description: "Room to add wash-dry-fold, pickup/delivery, commercial accounts, or dry cleaning drop-off." },
      { name: "Market Gaps", description: "Unmet demand in the local area — untapped price tiers, underserved time slots, etc." },
      { name: "Physical Growth Room", description: "Space and lease flexibility to add machines, vending, or self-service options." }
    ]
  },
  {
    key: "brand", name: "Brand", weight: 10, icon: Star,
    color: "#EF4444",
    description: "Online presence, reviews, local reputation",
    factors: [
      { name: "Review Ratings", description: "Aggregate Google, Yelp, and social ratings. 4.0+ is baseline; 4.5+ is exceptional." },
      { name: "Online Presence", description: "Google Business Profile completeness, website quality, social media activity." },
      { name: "Local Reputation", description: "Word-of-mouth strength, community awareness, recurring customer loyalty signals." }
    ]
  },
  {
    key: "intelligence", name: "Intelligence", weight: 10, icon: Brain,
    color: "#06B6D4",
    description: "Competition density, market saturation, positioning opportunity",
    factors: [
      { name: "Competition Density", description: "Number of active competitors within 1, 2, and 3-mile radii." },
      { name: "Market Saturation", description: "Supply vs. demand equilibrium — how many machines per 1,000 renters." },
      { name: "Strategic Positioning", description: "Competitive advantages available: pricing, convenience, cleanliness, technology." }
    ]
  }
];

const gradeThresholds = [
  { grade: "A", range: "85–100", color: "#22C55E", bg: "rgba(34,197,94,0.12)", label: "Gold Mine Zone", description: "Prime investment with strong fundamentals. All major indicators are favorable." },
  { grade: "B", range: "70–84", color: "#A3E635", bg: "rgba(163,230,53,0.12)", label: "High Opportunity", description: "Solid investment with minor improvement areas. Worth pursuing with standard diligence." },
  { grade: "C", range: "55–69", color: "#FBBF24", bg: "rgba(251,191,36,0.12)", label: "Good Potential", description: "Viable with strategic improvements. May require price negotiation or capital for upgrades." },
  { grade: "Needs Work", range: "0–54", color: "#C8A661", bg: "rgba(200,166,97,0.12)", label: "Strategic Location", description: "Significant improvements needed. Could be a turnaround play for experienced operators." }
];

const faqs = [
  { q: "What data sources power CLEANBI scoring?", a: "CLEANBI integrates live data from the Google Maps API (location intelligence, places, walk scores), the US Census Bureau (demographics, income, renter percentages), commercial real estate databases (rent comparables, lease data), and industry benchmarks validated by our 80,000+ laundromat operator community. All data layers are refreshed regularly." },
  { q: "How was the CLEANBI algorithm developed?", a: "Nick Kremers developed the CLEANBI methodology after 15+ years analyzing hundreds of laundromat acquisitions and failures. The 17-factor scoring system emerged from identifying which variables consistently predicted success vs. failure. Data scientists then formalized the weights through regression analysis on thousands of real store outcomes." },
  { q: "How accurate is the CLEANBI score?", a: "CLEANBI scores have demonstrated 87% correlation with actual laundromat performance over a 3-year tracking period across stores in our community. It is, however, one powerful input — not a replacement for physical site inspection, lease review, and full financial due diligence." },
  { q: "Why don't you use D or F grades?", a: "Laundromats are resilient businesses. A low score doesn't mean a location is worthless — it often means it needs strategic positioning, price negotiation, or capital investment. 'Needs Work' is honest while remaining constructive. We built CLEANBI to empower investors, not discourage them." },
  { q: "How is CLEANBI different from just checking Google Maps?", a: "Google Maps tells you where things are. CLEANBI tells you whether a laundromat at that location will succeed. We combine 17 weighted factors across 7 categories — demographics, competition, equipment capacity, brand strength, adaptability — into a single actionable score you can compare across multiple locations." },
  { q: "Can I use CLEANBI to compare multiple locations?", a: "Yes — that's exactly what it's designed for. Run CLEANBI on every address you're considering and you'll have objective, apples-to-apples scores to rank opportunities. Investors regularly use it to narrow a list of 10 potential locations down to 2–3 worth pursuing." },
  { q: "How often is the scoring methodology updated?", a: "Major methodology updates are released quarterly, validated against historical performance data before deployment. Minor algorithm improvements are made monthly. All updates are backward-compatible so you can track score changes over time on the same address." },
  { q: "What CLEANBI score should I target before making an offer?", a: "We recommend a minimum of B (70+) for first-time buyers. Experienced operators have successfully acquired and turned around C and even Needs Work locations, but those require significant operational expertise and capital. A-grade locations (85+) are the most competitive to acquire but carry the least risk." }
];

const tools = [
  { name: "CLEANBI Explorer", desc: "The location intelligence engine. Run a score first, before you ever look at financials.", href: "/cleanbi-explorer", icon: Target, color: "#C8A661" },
  { name: "Equipment Appraiser", desc: "Upload machine photos for Gemini Vision AI appraisals with condition scores and FMV.", href: "/equipment-appraiser", icon: Camera, color: "#8B5CF6" },
  { name: "Valuation Calculator", desc: "4-method fair market value: Revenue, EBITDA, Cap Rate, Asset-Based — simultaneously.", href: "/valuation-calculator", icon: Calculator, color: "#22C55E" },
  { name: "What-If Analysis", desc: "10-variable scenario engine. See how price increases, cost cuts, or WDF launch changes your valuation.", href: "/what-if-analysis", icon: TrendingUp, color: "#3B82F6" },
  { name: "ROI Calculator", desc: "Cash-on-cash return, DSCR, payback period, and multi-year projection modeling.", href: "/roi-calculator-advanced", icon: BarChart3, color: "#F59E0B" }
];

const stats = [
  { value: "17", label: "Scoring Factors" },
  { value: "7", label: "Weighted Categories" },
  { value: "87%", label: "Performance Correlation" },
  { value: "80,000+", label: "Community Insights" }
];

export default function CLEANBIMethodology() {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : "https://washbizhub.com";

  const methodologySchema = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "headline": "CLEANBI™ Scoring Methodology — The 17-Factor Laundromat Location Intelligence System",
    "description": "Complete technical documentation of the CLEANBI 7-category weighted scoring system. Learn how demographics, competition, equipment, and 14 other factors combine into a single location intelligence score for laundromat investors.",
    "author": {
      "@type": "Person",
      "name": "Nick Kremers",
      "jobTitle": "Founder, WashBizHub & CLEANBI Creator",
      "description": "Third-generation laundromat professional and founder of the WashBizHub-member Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros",
      "url": `${baseUrl}/about`
    },
    "publisher": {
      "@type": "Organization",
      "name": "WashBizHub",
      "logo": { "@type": "ImageObject", "url": `${baseUrl}/washbizhub-logo.png` }
    },
    "datePublished": "2024-01-15",
    "dateModified": new Date().toISOString().split('T')[0],
    "mainEntityOfPage": `${baseUrl}/cleanbi-methodology`
  };

  return (
    <>
      <SEO
        title="CLEANBI Scoring Methodology — 17 Factors Explained"
        description="How CLEANBI grades laundromat locations. 17 weighted factors across demographics, competition, traffic, accessibility, economics, and quality."
        canonicalUrl="/cleanbi-methodology"
        keywords={[
          "CLEANBI methodology", "laundromat location scoring", "laundromat investment analysis",
          "17 factor scoring system", "laundromat site selection", "laundromat due diligence methodology",
          "laundromat demographics analysis", "laundromat competition analysis"
        ]}
        structuredData={methodologySchema}
        faqs={faqs.map(f => ({ question: f.q, answer: f.a }))}
        author={{
          name: "Nick Kremers",
          expertise: "Laundromat Investment & Location Analysis",
          credentials: "Third-generation laundromat professional, founder of WashBizHub-member community, creator of the CLEANBI scoring system"
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "CLEANBI Explorer", url: "/cleanbi-explorer" },
          { name: "Methodology", url: "/cleanbi-methodology" }
        ]}
      />

      <div className="min-h-screen" style={{ background: "#09152B" }}>
        <div className="border-b border-white/10">
          <div className="mx-auto max-w-7xl px-6 py-3">
            <Breadcrumb items={[
              { name: "Home", url: "/" },
              { name: "CLEANBI Explorer", url: "/cleanbi-explorer" },
              { name: "Methodology", url: "/cleanbi-methodology" }
            ]} />
          </div>
        </div>

        {/* Hero */}
        <section className="relative py-20 md:py-28 overflow-hidden">
          <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, #09152B 0%, #1a1a2e 50%, #09152B 100%)" }} />
          <div className="absolute inset-0 opacity-5" style={{ backgroundImage: "radial-gradient(circle at 25% 50%, #C8A661 0%, transparent 50%)" }} />
          <div className="relative mx-auto max-w-5xl px-6 text-center">
            <Badge className="mb-6 text-xs font-bold tracking-widest uppercase" style={{ background: "rgba(200,166,97,0.15)", color: "#C8A661", border: "1px solid rgba(200,166,97,0.3)" }}>
              Technical Documentation · v{ALGORITHM_VERSION} · Updated {LAST_UPDATED}
            </Badge>
            <h1 className="text-4xl md:text-6xl font-black text-white mb-6 leading-tight">
              CLEANBI™ Scoring
              <span style={{ color: "#C8A661" }}> Methodology</span>
            </h1>
            <p className="text-xl text-white/60 mb-8 max-w-3xl mx-auto leading-relaxed">
              A transparent breakdown of the 17-factor weighted system that turns raw data about any address into a single, actionable location intelligence score for laundromat investors.
            </p>

            {/* Grade showcase */}
            <div className="flex flex-wrap justify-center gap-4 mb-10">
              {gradeThresholds.map(g => (
                <div key={g.grade} className="flex flex-col items-center gap-1">
                  <div className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-black text-white shadow-lg" style={{ background: g.color }}>
                    {g.grade === "Needs Work" ? "NW" : g.grade}
                  </div>
                  <span className="text-white/40 text-xs font-medium">{g.range}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/cleanbi-explorer">
                <Button size="lg" className="font-bold" style={{ background: "#C8A661", color: "#09152B" }} data-testid="button-try-cleanbi">
                  <Target className="w-4 h-4 mr-2" />
                  Run a CLEANBI Score Free
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/cleanbi-reports">
                <Button size="lg" variant="outline" className="border-white/20 text-white hover:bg-white/10" data-testid="button-reports">
                  <FileText className="w-4 h-4 mr-2" />
                  Full Reports ($49)
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Stats bar */}
        <div className="border-y border-white/10" style={{ background: "rgba(255,255,255,0.03)" }}>
          <div className="mx-auto max-w-5xl px-6 py-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {stats.map((s, i) => (
                <div key={i} className="text-center">
                  <div className="text-3xl font-black mb-1" style={{ color: "#C8A661" }}>{s.value}</div>
                  <div className="text-white/50 text-sm">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Nick Kremers E-E-A-T Author Box */}
        <section className="py-12 border-b border-white/10">
          <div className="mx-auto max-w-4xl px-6">
            <div className="rounded-2xl p-6 md:p-8" style={{ background: "linear-gradient(135deg, #1a1a2e, #16213e)", border: "1px solid rgba(200,166,97,0.25)" }}>
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <img
                  src={NICK_IMAGE}
                  alt="Nick Kremers — WashBizHub Founder & CLEANBI Creator"
                  className="w-20 h-20 rounded-full object-cover object-top flex-shrink-0 border-2"
                  style={{ borderColor: "#C8A661" }}
                  loading="lazy"
                />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="text-white font-bold text-lg">Nick Kremers</span>
                    <Badge className="text-xs font-bold" style={{ background: "rgba(200,166,97,0.2)", color: "#C8A661", border: "1px solid rgba(200,166,97,0.3)" }}>CLEANBI Creator</Badge>
                    <Badge className="text-xs font-bold" style={{ background: "rgba(200,166,97,0.2)", color: "#C8A661", border: "1px solid rgba(200,166,97,0.3)" }}>WashBizHub Founder</Badge>
                  </div>
                  <p className="text-white/70 text-sm leading-relaxed mb-3">
                    Third-generation laundromat professional who has spent 15+ years analyzing laundromat acquisitions, turnarounds, and failures across the US. Nick founded the WashBizHub Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros and built CLEANBI from the ground up — identifying the 17 factors that consistently separate thriving stores from struggling ones.
                  </p>
                  <div className="flex flex-wrap gap-3 text-xs text-white/40">
                    <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-green-500" /> 3rd-generation operator</span>
                    <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-green-500" /> WashBizHub community founder</span>
                    <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-green-500" /> 15+ years deal analysis</span>
                    <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-green-500" /> 100s of store evaluations</span>
                  </div>
                </div>
              </div>
              <div className="mt-5 pt-5 border-t border-white/10">
                <div className="flex gap-3">
                  <Quote className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: "#C8A661" }} />
                  <p className="text-white/60 text-sm italic leading-relaxed">
                    "I built CLEANBI because I was tired of watching buyers make $200K mistakes on locations that were obviously wrong. The data was always there — we just needed a system to read it. Every factor in CLEANBI is something I've personally seen kill or save a laundromat deal."
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Scoring Principles */}
        <section className="py-16 border-b border-white/10">
          <div className="mx-auto max-w-6xl px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4">Built on Three Principles</h2>
              <p className="text-white/50 max-w-2xl mx-auto">Every design decision in CLEANBI comes back to these core commitments.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { icon: Shield, title: "Data-Driven Objectivity", desc: "Every score is calculated from verified, live data sources. No gut feelings, no opinions — just real signals processed through a validated algorithm.", color: "#22C55E" },
                { icon: Scale, title: "Industry-Validated Weights", desc: "Category weights were derived from analysis of hundreds of successful and struggling stores, then validated by our operator community over years of real-world use.", color: "#C8A661" },
                { icon: Award, title: "Continuous Improvement", desc: "The algorithm improves every quarter as new market data comes in. All updates are validated against historical performance before deployment.", color: "#3B82F6" }
              ].map((p, i) => {
                const Icon = p.icon;
                return (
                  <div key={i} className="rounded-xl p-6" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} data-testid={`card-principle-${i}`}>
                    <div className="w-12 h-12 rounded-lg flex items-center justify-center mb-4" style={{ background: `${p.color}22` }}>
                      <Icon className="w-6 h-6" style={{ color: p.color }} />
                    </div>
                    <h3 className="text-white font-bold text-lg mb-2">{p.title}</h3>
                    <p className="text-white/50 text-sm leading-relaxed">{p.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7 Scoring Categories */}
        <section className="py-16 border-b border-white/10" data-testid="section-categories">
          <div className="mx-auto max-w-5xl px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4">The 7 Scoring Categories</h2>
              <p className="text-white/50 max-w-2xl mx-auto">
                Each location is evaluated across 7 weighted categories totaling 100 points. The weight of each category reflects how strongly it predicts laundromat success.
              </p>
            </div>

            <div className="space-y-5">
              {scoringCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <div key={cat.key} className="rounded-xl overflow-hidden" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }} data-testid={`card-category-${cat.key}`}>
                    <div className="p-5">
                      <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${cat.color}22` }}>
                            <Icon className="w-5 h-5" style={{ color: cat.color }} />
                          </div>
                          <div>
                            <span className="text-white font-black text-lg">{cat.name}</span>
                            <p className="text-white/40 text-xs">{cat.description}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-2xl font-black" style={{ color: cat.color }}>{cat.weight}%</span>
                          <p className="text-white/30 text-xs">of total score</p>
                        </div>
                      </div>
                      {/* Weight bar */}
                      <div className="h-2 rounded-full mb-4" style={{ background: "rgba(255,255,255,0.07)" }}>
                        <div className="h-2 rounded-full transition-all" style={{ width: `${cat.weight * 3.5}%`, background: `linear-gradient(90deg, ${cat.color}, ${cat.color}99)` }} />
                      </div>
                      <div className="grid sm:grid-cols-3 gap-3">
                        {cat.factors.map((f, idx) => (
                          <div key={idx} className="rounded-lg p-3" style={{ background: "rgba(255,255,255,0.04)" }}>
                            <div className="flex items-center gap-2 mb-1">
                              <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" style={{ color: cat.color }} />
                              <span className="text-white text-xs font-semibold">{f.name}</span>
                            </div>
                            <p className="text-white/40 text-xs leading-relaxed">{f.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Weight summary */}
            <div className="mt-6 rounded-xl p-5" style={{ background: "rgba(200,166,97,0.08)", border: "1px solid rgba(200,166,97,0.2)" }}>
              <div className="flex items-center gap-2 mb-3">
                <Scale className="w-4 h-4" style={{ color: "#C8A661" }} />
                <span className="text-white font-bold text-sm">Weight Distribution</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {scoringCategories.map(cat => (
                  <span key={cat.key} className="px-3 py-1 rounded-full text-xs font-medium" style={{ background: `${cat.color}22`, color: cat.color, border: `1px solid ${cat.color}44` }}>
                    {cat.name} {cat.weight}%
                  </span>
                ))}
                <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: "#C8A661", color: "#09152B" }}>Total 100%</span>
              </div>
            </div>
          </div>
        </section>

        {/* Grade Thresholds */}
        <section className="py-16 border-b border-white/10" data-testid="section-grading">
          <div className="mx-auto max-w-5xl px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4">Grade Interpretation</h2>
              <p className="text-white/50 max-w-2xl mx-auto">
                CLEANBI uses a positive A–B–C grading system. We never use D or F — anything below a C is "Needs Work" to encourage strategic thinking rather than discouragement.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {gradeThresholds.map((g) => (
                <div key={g.grade} className="rounded-xl p-6 text-center" style={{ background: g.bg, border: `1px solid ${g.color}44` }} data-testid={`card-grade-${g.grade.toLowerCase().replace(' ', '-')}`}>
                  <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center text-2xl font-black text-white mb-4 shadow-lg" style={{ background: g.color }}>
                    {g.grade === "Needs Work" ? "NW" : g.grade}
                  </div>
                  <div className="text-sm font-bold mb-1" style={{ color: g.color }}>{g.label}</div>
                  <div className="text-white/40 text-xs mb-3">{g.range} points</div>
                  <p className="text-white/60 text-xs leading-relaxed">{g.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Full 17-Factor Breakdown */}
        <section className="py-16 border-b border-white/10" data-testid="section-factors">
          <div className="mx-auto max-w-6xl px-6">
            <div className="text-center mb-10">
              <Badge className="mb-4 text-xs font-bold tracking-widest uppercase" style={{ background: "rgba(200,166,97,0.15)", color: "#C8A661", border: "1px solid rgba(200,166,97,0.3)" }}>
                Full Transparency
              </Badge>
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4">17 Factors, 7 Weighted Categories</h2>
              <p className="text-white/50 max-w-3xl mx-auto leading-relaxed">
                The algorithm computes 17 individual factors and rolls them into the 7 weighted categories above. The category weights are public — the per-factor weights, normalization curves, and optimal-range thresholds are proprietary IP licensed only inside paid CLEANBI reports. This protects against listing-side gaming and keeps the score honest.
              </p>
            </div>

            <div className="rounded-xl p-8 text-center" style={{ background: "rgba(200,166,97,0.06)", border: "1px solid rgba(200,166,97,0.2)" }}>
              <Shield className="w-10 h-10 mx-auto mb-4" style={{ color: "#C8A661" }} />
              <h3 className="text-xl font-black text-white mb-3">Per-factor weights are proprietary</h3>
              <p className="text-white/70 text-sm max-w-2xl mx-auto leading-relaxed mb-6">
                We publish what we measure (the 17 factors below) and how we group them (the 7 categories above with their weights). We don't publish the exact weight, normalization curve, or optimal range for each individual factor — that's the IP that makes CLEANBI hard to game and keeps scores credible in a deal negotiation.
              </p>
              <div className="grid sm:grid-cols-2 gap-3 max-w-2xl mx-auto text-left mb-6">
                {seventeenFactors.map((f, idx) => (
                  <div key={f.name} className="flex items-center gap-2 p-2.5 rounded-lg" style={{ background: "rgba(255,255,255,0.04)" }} data-testid={`row-factor-${idx + 1}`}>
                    <span className="text-white/30 text-xs font-mono shrink-0 w-6">{String(idx + 1).padStart(2, '0')}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-white text-sm font-semibold truncate">{f.name}</div>
                      <div className="text-white/40 text-xs">{f.category}</div>
                    </div>
                  </div>
                ))}
              </div>
              <Link href="/cleanbi-explorer">
                <Button style={{ background: "#C8A661", color: "#09152B" }} className="font-bold">
                  See all 17 in a real report — $49 <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>

            <div className="mt-6 grid sm:grid-cols-3 gap-3">
              <div className="rounded-lg p-4" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <GitCommit className="w-4 h-4 mb-2" style={{ color: "#C8A661" }} />
                <div className="text-white text-xs font-bold mb-1">Algorithm Version</div>
                <div className="text-white/50 text-xs">v{ALGORITHM_VERSION} — Last updated {LAST_UPDATED}. Full changelog tracked internally; major weight changes always announced to subscribers.</div>
              </div>
              <div className="rounded-lg p-4" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <Calculator className="w-4 h-4 mb-2" style={{ color: "#C8A661" }} />
                <div className="text-white text-xs font-bold mb-1">Letter Grade Cutoffs</div>
                <div className="text-white/50 text-xs">A = 85+ · B = 70–84 · C = 55–69 · Needs Work &lt; 55. Internally the algorithm computes finer +/- bands; we round to A/B/C/NW for clarity.</div>
              </div>
              <div className="rounded-lg p-4" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <BarChart3 className="w-4 h-4 mb-2" style={{ color: "#C8A661" }} />
                <div className="text-white text-xs font-bold mb-1">Confidence Bands</div>
                <div className="text-white/50 text-xs">Each Pro report includes a Monte Carlo simulation (500 runs) showing the score's p10/p50/p90 range under input uncertainty.</div>
              </div>
            </div>
          </div>
        </section>

        {/* Data Sources & Refresh Cadence */}
        <section className="py-16 border-b border-white/10" data-testid="section-data-sources">
          <div className="mx-auto max-w-6xl px-6">
            <div className="text-center mb-10">
              <Badge className="mb-4 text-xs font-bold tracking-widest uppercase" style={{ background: "rgba(43,181,178,0.15)", color: "#2BB5B2", border: "1px solid rgba(43,181,178,0.3)" }}>
                <Database className="w-3 h-3 mr-1.5 inline" />
                Where the Data Comes From
              </Badge>
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4">Data Sources & Refresh Cadence</h2>
              <p className="text-white/50 max-w-3xl mx-auto leading-relaxed">
                CLEANBI is only as good as its inputs. Every upstream source we use, what it provides, and how often it refreshes — so you can judge how recent the signal really is for your specific market.
              </p>
            </div>

            <div className="space-y-3">
              {dataSources.map((src, idx) => (
                <div
                  key={src.name}
                  className="rounded-xl p-5"
                  style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}
                  data-testid={`card-source-${idx}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 flex-shrink-0" style={{ color: "#2BB5B2" }} />
                      <span className="text-white font-bold text-sm">{src.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-white/40" />
                      <span className="text-white/60 text-xs font-medium">{src.refresh}</span>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3 mt-3">
                    <div>
                      <div className="text-white/40 text-xs font-bold uppercase tracking-wider mb-1">Provides</div>
                      <div className="text-white/70 text-xs leading-relaxed">{src.provides}</div>
                    </div>
                    <div>
                      <div className="text-white/40 text-xs font-bold uppercase tracking-wider mb-1">Coverage</div>
                      <div className="text-white/70 text-xs leading-relaxed">{src.coverage}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-lg p-4 flex items-start gap-3" style={{ background: "rgba(43,181,178,0.06)", border: "1px solid rgba(43,181,178,0.2)" }}>
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: "#2BB5B2" }} />
              <p className="text-white/60 text-xs leading-relaxed">
                Every CLEANBI report header shows the timestamp of when each upstream signal was last fetched for that specific address. If a source was unreachable, we surface that explicitly rather than silently substituting a stale or default value.
              </p>
            </div>
          </div>
        </section>

        {/* Known Limitations */}
        <section className="py-16 border-b border-white/10" data-testid="section-limitations">
          <div className="mx-auto max-w-5xl px-6">
            <div className="text-center mb-10">
              <Badge className="mb-4 text-xs font-bold tracking-widest uppercase" style={{ background: "rgba(251,191,36,0.15)", color: "#FBBF24", border: "1px solid rgba(251,191,36,0.3)" }}>
                <AlertTriangle className="w-3 h-3 mr-1.5 inline" />
                Honest About What It Can't Do
              </Badge>
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4">Known Limitations</h2>
              <p className="text-white/50 max-w-3xl mx-auto leading-relaxed">
                CLEANBI is a screening and decision-support tool, not a crystal ball. Here's what it doesn't see — so you know exactly when to lean on it and when to override it with your own work.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {limitations.map((lim, idx) => (
                <div
                  key={lim.title}
                  className="rounded-xl p-5"
                  style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}
                  data-testid={`card-limitation-${idx}`}
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: "#FBBF24" }} />
                    <div>
                      <div className="text-white font-bold text-sm mb-1.5">{lim.title}</div>
                      <p className="text-white/55 text-xs leading-relaxed">{lim.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-lg p-5" style={{ background: "rgba(200,166,97,0.06)", border: "1px solid rgba(200,166,97,0.2)" }}>
              <div className="flex items-start gap-3">
                <Lightbulb className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: "#C8A661" }} />
                <div>
                  <div className="text-white font-bold text-sm mb-2">How to use CLEANBI well</div>
                  <p className="text-white/60 text-xs leading-relaxed">
                    Treat the score as the start of due diligence, not the end. A-grade locations earn the right to a deeper look — site visit, lease abstract, water-bill verification, competitor walk-through. Needs Work locations earn skepticism, but not automatic rejection if you're an experienced operator with a turnaround thesis. The score moves you from "10 candidates" to "the 2 worth flying out for." That's the whole job.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5-Tool Ecosystem */}
        <section className="py-16 border-b border-white/10">
          <div className="mx-auto max-w-5xl px-6">
            <div className="text-center mb-12">
              <Badge className="mb-4 text-xs font-bold tracking-widest uppercase" style={{ background: "rgba(200,166,97,0.15)", color: "#C8A661", border: "1px solid rgba(200,166,97,0.3)" }}>
                Complete Intelligence Platform
              </Badge>
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
                CLEANBI Is the First Step
              </h2>
              <p className="text-white/50 max-w-2xl mx-auto">
                Your location score unlocks the rest of the toolkit. Serious buyers run CLEANBI on every candidate, then work through the full stack before making an offer.
              </p>
            </div>

            <div className="space-y-3">
              {tools.map((tool, i) => {
                const Icon = tool.icon;
                return (
                  <Link key={tool.href} href={tool.href}>
                    <div className="flex items-center gap-4 rounded-xl p-4 cursor-pointer group transition-all" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }} data-testid={`card-tool-${i}`}>
                      <div className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform" style={{ background: `${tool.color}22` }}>
                        <Icon className="w-6 h-6" style={{ color: tool.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-white font-bold">{tool.name}</span>
                          {i === 0 && <Badge className="text-xs" style={{ background: "#C8A661", color: "#09152B" }}>Start Here</Badge>}
                        </div>
                        <p className="text-white/50 text-sm">{tool.desc}</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-white/20 group-hover:text-white/50 transition-colors flex-shrink-0" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-16 border-b border-white/10" data-testid="section-faq">
          <div className="mx-auto max-w-3xl px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4">Frequently Asked Questions</h2>
              <p className="text-white/50">Everything investors ask about how CLEANBI works.</p>
            </div>

            <Accordion type="single" collapsible className="space-y-3">
              {faqs.map((faq, idx) => (
                <AccordionItem
                  key={idx}
                  value={`faq-${idx}`}
                  className="rounded-xl overflow-hidden border-0"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                  data-testid={`faq-${idx}`}
                >
                  <AccordionTrigger className="px-5 py-4 text-white font-semibold text-left hover:no-underline hover:text-[#C8A661] transition-colors text-sm">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-5">
                    <p className="text-white/60 text-sm leading-relaxed">{faq.a}</p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="py-20" data-testid="section-cta">
          <div className="mx-auto max-w-3xl px-6 text-center">
            <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
              Ready to Score Your First Location?
            </h2>
            <p className="text-white/50 mb-8 max-w-xl mx-auto leading-relaxed">
              Run a free CLEANBI score on any US address in seconds. No account required for the basic score — Pro members get the full 17-factor breakdown with the competitive intelligence overlay.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/cleanbi-explorer">
                <Button size="lg" className="font-bold" style={{ background: "#C8A661", color: "#09152B" }} data-testid="button-cta-explorer">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Open CLEANBI Explorer
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/cleanbi-reports">
                <Button size="lg" variant="outline" className="border-white/20 text-white hover:bg-white/10" data-testid="button-cta-reports">
                  <FileText className="w-4 h-4 mr-2" />
                  Full Reports ($49)
                </Button>
              </Link>
              <Link href="/blog/what-is-cleanbi-location-intelligence-guide">
                <Button size="lg" variant="ghost" className="text-white/50 hover:text-white hover:bg-white/5" data-testid="button-cta-guide">
                  Read the Deep Dive Guide
                  <ExternalLink className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
