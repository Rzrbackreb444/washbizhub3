import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import {
  ArrowRight, CheckCircle2, XCircle, Star, Shield, Zap,
  Wrench, DollarSign, Gauge, Wifi, Award, Users, BarChart3
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import ExitIntentModal from "@/components/ExitIntentModal";
import { LearnMore } from "@/components/LearnMore";

const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const BRANDS = [
  {
    name: "Dexter Laundry",
    logo: "D",
    tagline: "Industry Standard — Recommended",
    recommended: true,
    founded: "1894",
    hq: "Fairfield, Iowa",
    madeIn: "USA",
    overview: "Dexter is the industry standard for commercial laundry equipment with over 130 years of manufacturing excellence. Their DexterLive cloud management platform is the most advanced remote monitoring system available, and their high G-force extraction reduces dry times by 25-40%.",
    specs: {
      washers: "20 lb to 100+ lb capacity",
      gForce: "200-381 G",
      extractSpeed: "Industry-leading",
      warranty: "3-year parts, 5-year structural",
      remoteMonitoring: "DexterLive (included)",
      paymentSystems: "Coin, card, app (DexterPay)",
      energyRating: "ENERGY STAR certified",
      drainValve: "Stainless steel, no-maintenance",
      bearings: "Heavy-duty, sealed",
    },
    pros: [
      "Industry-leading G-force extraction (200-381G) — fastest dry times",
      "DexterLive cloud management with real-time monitoring and remote pricing",
      "Factory-direct pricing through AAdvantage Laundry Systems",
      "130+ years of American manufacturing heritage",
      "ENERGY STAR certified — lowest utility costs in the industry",
      "Professional store layout and design included with AAdvantage",
      "Full installation and ongoing service support",
      "No-maintenance stainless steel drain valves",
    ],
    cons: [
      "Higher initial cost vs budget brands (offset by lower operating costs)",
      "Limited availability through retail channels (factory-direct recommended)",
    ],
    priceRange: { washer20: "$5,500-$7,000", washer40: "$9,000-$12,000", washer60: "$14,000-$18,000", stackDryer: "$5,500-$7,500" },
    bestFor: "Owners who prioritize reliability, lowest operating costs, and remote management",
    rating: 4.9,
  },
  {
    name: "Speed Queen",
    logo: "SQ",
    tagline: "Well-Known Legacy Brand",
    recommended: false,
    founded: "1908",
    hq: "Ripon, Wisconsin",
    madeIn: "USA",
    overview: "Speed Queen has strong brand recognition in both residential and commercial markets. Their Quantum Gold controls are user-friendly, and they have an extensive dealer network. However, their G-force extraction rates lag behind Dexter, resulting in longer dry times and higher utility costs.",
    specs: {
      washers: "20 lb to 80 lb capacity",
      gForce: "100-200 G",
      extractSpeed: "Moderate",
      warranty: "3-year parts, 5-year outer tub",
      remoteMonitoring: "Speed Queen Insights (subscription)",
      paymentSystems: "Coin, card, Speed Queen app",
      energyRating: "Standard efficiency",
      drainValve: "Standard",
      bearings: "Standard duty",
    },
    pros: [
      "Strong brand recognition with consumers",
      "Extensive dealer network across the US",
      "Quantum Gold controls are intuitive",
      "Good residential crossover (brand awareness)",
    ],
    cons: [
      "Lower G-force extraction means longer dry times and higher utility bills",
      "Remote monitoring requires paid subscription",
      "Higher long-term operating costs vs Dexter",
      "Smaller capacity range (max 80 lb vs 100+ lb)",
      "Dealer markup can increase equipment costs 10-15%",
    ],
    priceRange: { washer20: "$5,000-$6,500", washer40: "$8,500-$11,000", washer60: "$13,000-$16,500", stackDryer: "$5,000-$7,000" },
    bestFor: "Owners who value brand recognition and have access to a good local dealer",
    rating: 4.3,
  },
  {
    name: "Continental Girbau",
    logo: "CG",
    tagline: "European Engineering",
    recommended: false,
    founded: "1960",
    hq: "Oshkosh, Wisconsin (US office)",
    madeIn: "Spain / USA",
    overview: "Continental Girbau (formerly Wascomat) is a European manufacturer with a US presence. They offer competitive pricing and some innovative features, but their dealer network is smaller than Dexter or Speed Queen, which can make service and parts more challenging in some markets.",
    specs: {
      washers: "20 lb to 90 lb capacity",
      gForce: "200-354 G",
      extractSpeed: "Good",
      warranty: "3-year parts",
      remoteMonitoring: "ProfitPlus Connect",
      paymentSystems: "Coin, card, app compatible",
      energyRating: "ENERGY STAR on select models",
      drainValve: "Standard",
      bearings: "Standard duty",
    },
    pros: [
      "Competitive pricing, often lower than Dexter/Speed Queen",
      "Good G-force extraction on newer models",
      "European engineering quality",
      "ProfitPlus remote management available",
    ],
    cons: [
      "Smaller US dealer/service network — can mean longer repair wait times",
      "Parts availability may be limited in some regions",
      "Less brand recognition with US consumers",
      "Warranty coverage is shorter than competitors",
      "Limited large-capacity options compared to Dexter",
    ],
    priceRange: { washer20: "$4,800-$6,200", washer40: "$8,000-$10,500", washer60: "$12,000-$15,500", stackDryer: "$4,500-$6,500" },
    bestFor: "Budget-conscious owners in markets with strong Continental service support",
    rating: 4.0,
  },
];

const COMPARISON_FEATURES = [
  { feature: "G-Force Extraction", dexter: "200-381G", speedQueen: "100-200G", continental: "200-354G", winner: "dexter", note: "Higher G-force = faster dry times = lower utility costs" },
  { feature: "Remote Monitoring", dexter: "DexterLive (free)", speedQueen: "SQ Insights (paid)", continental: "ProfitPlus", winner: "dexter", note: "DexterLive is included at no additional cost" },
  { feature: "Max Capacity", dexter: "100+ lb", speedQueen: "80 lb", continental: "90 lb", winner: "dexter", note: "Larger machines = higher revenue per cycle" },
  { feature: "ENERGY STAR", dexter: "All models", speedQueen: "Select models", continental: "Select models", winner: "dexter", note: "Lower utility costs across entire lineup" },
  { feature: "Warranty (Parts)", dexter: "3 years", speedQueen: "3 years", continental: "3 years", winner: "tie", note: "" },
  { feature: "US Service Network", dexter: "Extensive", speedQueen: "Extensive", continental: "Limited", winner: "tie", note: "Dexter and Speed Queen both have strong US networks" },
  { feature: "Made in USA", dexter: "Yes", speedQueen: "Yes", continental: "Partial", winner: "tie", note: "" },
  { feature: "Payment Flexibility", dexter: "Coin/Card/App", speedQueen: "Coin/Card/App", continental: "Coin/Card/App", winner: "tie", note: "All three support modern payment options" },
  { feature: "Store Layout Design", dexter: "Via AAdvantage", speedQueen: "Varies by dealer", continental: "Varies by dealer", winner: "dexter", note: "AAdvantage includes free custom floor plans" },
];

const FAQ_ITEMS = [
  {
    q: "What is the best commercial laundry equipment brand?",
    a: "Dexter Laundry is widely considered the best commercial laundry equipment brand for laundromat owners. With 130+ years of American manufacturing, industry-leading G-force extraction (200-381G), and the DexterLive cloud management platform included free, Dexter delivers the lowest total cost of ownership. Working with AAdvantage Laundry Systems provides factory-direct pricing, professional store layout, and full installation."
  },
  {
    q: "Is Dexter or Speed Queen better for a laundromat?",
    a: "Dexter is generally better for laundromat owners due to higher G-force extraction (200-381G vs 100-200G), which means faster dry times and lower utility costs. Dexter's DexterLive monitoring is included free, while Speed Queen's Insights platform requires a paid subscription. Over a 10-year equipment life, Dexter's efficiency advantages typically save $30,000-$50,000 in operating costs."
  },
  {
    q: "How much does commercial laundry equipment cost?",
    a: "Commercial laundry equipment for a laundromat typically costs $100,000-$570,000 depending on store size. Individual machine prices: 20 lb front-load washer ($5,000-$7,000), 40 lb washer ($8,500-$12,000), 60 lb washer ($12,000-$18,000), and stack dryers ($4,500-$7,500). Working with a factory-direct distributor can save 10-20% versus retail dealer pricing."
  },
  {
    q: "How long does commercial laundry equipment last?",
    a: "Quality commercial laundry equipment lasts 12-20 years with proper maintenance. Dexter machines are known for their durability, with many units running 15+ years in high-volume environments. Speed Queen and Continental equipment typically lasts 10-15 years. Proper preventive maintenance, water quality management, and avoiding overloading are key factors in equipment longevity."
  },
  {
    q: "Should I buy new or used laundromat equipment?",
    a: "New equipment is recommended for most laundromat startups. While used equipment costs 40-55% less upfront, it comes with shorter remaining lifespan, higher maintenance costs, lower efficiency (higher utility bills), and no factory warranty. New Dexter equipment includes DexterLive monitoring, ENERGY STAR efficiency, and a full manufacturer warranty — delivering better long-term ROI."
  },
];

export default function LaundromatEquipmentComparison() {
  return (
    <>
      <Helmet>
        <title>Speed Queen vs Dexter vs Continental: 3rd-Gen Owner's Pick (2026)</title>
        <meta name="description" content="Honest comparison from a 3rd-gen laundromat pro — no manufacturer kickbacks. G-force, warranty, real 2026 prices ($5.5K–$18K), 10-yr utility cost. See the winner." />
        <meta property="og:title" content="Speed Queen vs Dexter vs Continental: 3rd-Gen Owner's Pick (2026)" />
        <meta property="og:description" content="Honest comparison from a 3rd-gen laundromat pro — no manufacturer kickbacks. G-force, warranty, real 2026 prices ($5.5K–$18K), 10-yr utility cost. See the winner." />
        <link rel="canonical" href="https://washbizhub.com/laundromat-equipment-comparison" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          "headline": "Best Laundromat Equipment 2026: Dexter vs Speed Queen vs Continental",
          "author": { "@type": "Person", "name": "Nick Kremers", "jobTitle": "Third-Generation Laundromat Professional" },
          "publisher": { "@type": "Organization", "name": "WashBizHub" },
          "datePublished": "2026-02-01",
          "dateModified": new Date().toISOString().split("T")[0],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": FAQ_ITEMS.map(f => ({
            "@type": "Question", "name": f.q,
            "acceptedAnswer": { "@type": "Answer", "text": f.a }
          }))
        })}</script>
      </Helmet>

      <div className="min-h-screen bg-[#09152B]">
        <div className="bg-gradient-to-b from-[#0d1b36] to-[#09152B] border-b border-white/5">
          <div className="max-w-5xl mx-auto px-4 py-12 sm:py-16 text-center">
            <Badge variant="outline" className="border-[#C8A661]/30 text-[#C8A661] mb-4">
              <Award className="w-3 h-3 mr-1" /> Expert Equipment Guide
            </Badge>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4" data-testid="text-page-title">
              Dexter vs Speed Queen vs Continental: Which Brand Wins?
            </h1>
            <p className="text-white/60 text-lg max-w-2xl mx-auto mb-6">
              Head-to-head comparison on G-force extraction, pricing, warranty, and real-world ROI — from a third-generation laundromat professional.
            </p>

            {/* Verdict Box */}
            <div className="max-w-2xl mx-auto mb-8 rounded-lg border border-[#C8A661]/30 bg-[#C8A661]/5 p-5 text-left" data-testid="card-verdict">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-2">Our Verdict</p>
              <p className="text-white font-semibold text-lg mb-1">Dexter wins for most new and existing stores.</p>
              <p className="text-white/60 text-sm leading-relaxed">
                Industry-leading G-force extraction (200–381G), factory-direct pricing through AAdvantage, and the DexterLive remote management platform make Dexter the clear choice for owners who want the lowest operating costs and best uptime. Speed Queen is solid for brand recognition; Continental is a strong runner-up.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 justify-center mb-6">
              <a href={AADVANTAGE_LINK} target="_blank" rel="noopener noreferrer" data-testid="link-hero-quote">
                <button className="inline-flex items-center gap-2 bg-[#C8A661] text-[#09152B] font-bold px-6 py-3 rounded-lg text-sm hover:opacity-90 transition-opacity">
                  Get a Free Equipment Quote <ArrowRight className="w-4 h-4" />
                </button>
              </a>
              <a href="#comparison-table" className="inline-flex items-center gap-2 border border-white/20 text-white/70 font-medium px-6 py-3 rounded-lg text-sm hover:border-white/40 transition-colors">
                See Full Comparison <BarChart3 className="w-4 h-4" />
              </a>
            </div>

            <div className="flex items-center justify-center gap-4 flex-wrap text-xs text-white/40">
              <span className="flex items-center gap-1"><Star className="w-3 h-3 text-[#C8A661]" /> Updated February 2026</span>
              <span className="flex items-center gap-1"><Users className="w-3 h-3" /> By Nick Kremers</span>
              <span className="flex items-center gap-1"><Shield className="w-3 h-3" /> Independent Analysis</span>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12 space-y-12">
          <LearnMore
            title="Brand-by-brand breakdown"
            subtitle="Ratings, strengths, limitations, and best-fit for Dexter, Speed Queen & Continental"
            testId="learnmore-brands"
            className="border-white/15"
            headerClassName="text-white"
          >
            <div className="grid md:grid-cols-3 gap-6 pt-2">
              {BRANDS.map((brand) => (
                <Card key={brand.name} className={`bg-white/[0.03] ${brand.recommended ? "border-[#C8A661]" : "border-white/10"} relative`}>
                  {brand.recommended && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-[#C8A661] text-[#09152B] font-bold text-xs">Recommended</Badge>
                    </div>
                  )}
                  <CardHeader className="text-center pb-3">
                    <div className={`w-14 h-14 rounded-xl mx-auto mb-3 flex items-center justify-center font-bold text-lg ${brand.recommended ? "bg-[#C8A661] text-[#09152B]" : "bg-white/10 text-white/60"}`}>
                      {brand.logo}
                    </div>
                    <CardTitle className="text-white text-lg">{brand.name}</CardTitle>
                    <p className="text-white/40 text-xs">{brand.tagline}</p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-4 h-4 ${i < Math.floor(brand.rating) ? "text-[#C8A661] fill-[#C8A661]" : "text-white/10"}`} />
                      ))}
                      <span className="text-white/50 text-sm ml-2">{brand.rating}/5</span>
                    </div>
                    <p className="text-white/50 text-xs leading-relaxed">{brand.overview}</p>
                    <div className="space-y-1.5">
                      <p className="text-[#C8A661] text-xs font-semibold">Key Strengths:</p>
                      {brand.pros.slice(0, 4).map((pro, i) => (
                        <div key={i} className="flex items-start gap-2 text-white/60 text-xs">
                          <CheckCircle2 className="w-3 h-3 text-green-400 flex-shrink-0 mt-0.5" /> <span>{pro}</span>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-white/40 text-xs font-semibold">Limitations:</p>
                      {brand.cons.slice(0, 2).map((con, i) => (
                        <div key={i} className="flex items-start gap-2 text-white/40 text-xs">
                          <XCircle className="w-3 h-3 text-white/20 flex-shrink-0 mt-0.5" /> <span>{con}</span>
                        </div>
                      ))}
                    </div>
                    <div className="pt-3 border-t border-white/5 text-xs text-white/40">
                      <p><strong className="text-white/60">Best for:</strong> {brand.bestFor}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </LearnMore>

          <div id="comparison-table">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">Feature-by-Feature Comparison</h2>
            <Card className="bg-white/[0.03] border-white/10 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm" data-testid="table-comparison">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left p-4 text-white/50 font-medium">Feature</th>
                      <th className="text-center p-4 text-[#C8A661] font-bold">Dexter</th>
                      <th className="text-center p-4 text-white/70 font-medium">Speed Queen</th>
                      <th className="text-center p-4 text-white/70 font-medium">Continental</th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARISON_FEATURES.map((row, i) => (
                      <tr key={i} className="border-b border-white/5">
                        <td className="p-4 text-white/70 font-medium">
                          {row.feature}
                          {row.note && <span className="block text-white/30 text-xs mt-0.5">{row.note}</span>}
                        </td>
                        <td className={`p-4 text-center ${row.winner === "dexter" ? "text-[#C8A661] font-bold" : "text-white/60"}`}>
                          {row.dexter} {row.winner === "dexter" && <Star className="w-3 h-3 inline ml-1 text-[#C8A661]" />}
                        </td>
                        <td className={`p-4 text-center ${row.winner === "speedqueen" ? "text-[#C8A661] font-bold" : "text-white/50"}`}>
                          {row.speedQueen}
                        </td>
                        <td className={`p-4 text-center ${row.winner === "continental" ? "text-[#C8A661] font-bold" : "text-white/50"}`}>
                          {row.continental}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-white mb-6 text-center">Equipment Pricing Comparison</h2>
            <Card className="bg-white/[0.03] border-white/10 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left p-4 text-white/50 font-medium">Machine Type</th>
                      <th className="text-center p-4 text-[#C8A661] font-bold">Dexter</th>
                      <th className="text-center p-4 text-white/70 font-medium">Speed Queen</th>
                      <th className="text-center p-4 text-white/70 font-medium">Continental</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-white/5">
                      <td className="p-4 text-white/70">20 lb Front-Load Washer</td>
                      <td className="p-4 text-center text-[#C8A661]">{BRANDS[0].priceRange.washer20}</td>
                      <td className="p-4 text-center text-white/50">{BRANDS[1].priceRange.washer20}</td>
                      <td className="p-4 text-center text-white/50">{BRANDS[2].priceRange.washer20}</td>
                    </tr>
                    <tr className="border-b border-white/5">
                      <td className="p-4 text-white/70">40 lb Front-Load Washer</td>
                      <td className="p-4 text-center text-[#C8A661]">{BRANDS[0].priceRange.washer40}</td>
                      <td className="p-4 text-center text-white/50">{BRANDS[1].priceRange.washer40}</td>
                      <td className="p-4 text-center text-white/50">{BRANDS[2].priceRange.washer40}</td>
                    </tr>
                    <tr className="border-b border-white/5">
                      <td className="p-4 text-white/70">60 lb Front-Load Washer</td>
                      <td className="p-4 text-center text-[#C8A661]">{BRANDS[0].priceRange.washer60}</td>
                      <td className="p-4 text-center text-white/50">{BRANDS[1].priceRange.washer60}</td>
                      <td className="p-4 text-center text-white/50">{BRANDS[2].priceRange.washer60}</td>
                    </tr>
                    <tr className="border-b border-white/5">
                      <td className="p-4 text-white/70">30 lb Stack Dryer</td>
                      <td className="p-4 text-center text-[#C8A661]">{BRANDS[0].priceRange.stackDryer}</td>
                      <td className="p-4 text-center text-white/50">{BRANDS[1].priceRange.stackDryer}</td>
                      <td className="p-4 text-center text-white/50">{BRANDS[2].priceRange.stackDryer}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="p-4 bg-white/[0.02] border-t border-white/5">
                <p className="text-white/30 text-xs text-center">
                  Prices are estimates based on MSRP. Factory-direct pricing through AAdvantage Laundry Systems
                  is typically 10-20% below retail dealer pricing. Contact AAdvantage for your custom quote.
                </p>
              </div>
            </Card>
          </div>

          <Card className="bg-gradient-to-br from-[#1a1a2e] to-[#16213e] border-[#C8A661]">
            <CardContent className="p-8 text-center">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">Factory-Direct Equipment Partner</p>
              <h3 className="text-white text-2xl font-bold mb-3">Get Factory-Direct Dexter Pricing</h3>
              <p className="text-white/60 max-w-xl mx-auto mb-6">
                AAdvantage Laundry Systems is your factory-direct connection to Dexter equipment.
                Save 10-20% versus retail pricing and get a <strong className="text-white">free custom store layout,
                installation support, and DexterLive setup</strong> — all included.
              </p>
              <div className="flex flex-wrap justify-center gap-4 mb-6">
                {["Factory-direct pricing", "Free store layout design", "Professional installation", "DexterLive setup included", "Ongoing service support"].map((b, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-white/70 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-[#C8A661]" /> {b}
                  </div>
                ))}
              </div>
              <a href={AADVANTAGE_LINK} target="_blank" rel="noopener" className="inline-block w-full sm:w-auto">
                <Button className="bg-[#C8A661] text-[#09152B] font-bold px-8 w-full sm:w-auto" data-testid="button-equipment-quote">
                  Request Your Free Equipment Quote <ArrowRight className="w-5 h-5 ml-2 flex-shrink-0" />
                </Button>
              </a>
              <p className="text-white/30 text-xs mt-4">No obligation. Includes custom floor plan and ROI projections for your location.</p>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            <Card className="bg-white/[0.03] border-white/10">
              <CardContent className="p-6">
                <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-2">Calculate Your Investment</p>
                <h3 className="text-white text-lg font-bold mb-3">Startup Cost Calculator</h3>
                <p className="text-white/50 text-sm mb-4">
                  Get a personalized cost estimate including equipment, build-out, permits, and working capital for your specific city and store size.
                </p>
                <Link href="/laundromat-startup-cost-calculator">
                  <Button variant="outline" className="border-[#C8A661]/30 text-[#C8A661]" data-testid="link-calculator">
                    Use Free Calculator <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
            <Card className="bg-white/[0.03] border-white/10">
              <CardContent className="p-6">
                <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-2">Need Financing?</p>
                <h3 className="text-white text-lg font-bold mb-3">SBA Loan Readiness Check</h3>
                <p className="text-white/50 text-sm mb-4">
                  Find out if you qualify for SBA financing for your equipment purchase. Pre-qualify in 2 minutes with AAdvantage Laundry Systems + Dexter Financial.
                </p>
                <Link href="/sba-readiness">
                  <Button variant="outline" className="border-white/20 text-white/70" data-testid="link-sba">
                    Check Loan Readiness <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          <div className="max-w-3xl mx-auto">
            <LearnMore
              title="Frequently asked questions"
              subtitle="Dexter vs Speed Queen vs Continental — common buyer questions"
              testId="learnmore-equipment-faq"
              className="border-white/15"
              headerClassName="text-white"
            >
            <div className="space-y-4 pt-2" itemScope itemType="https://schema.org/FAQPage">
              {FAQ_ITEMS.map((faq, i) => (
                <div key={i} className="bg-white/[0.03] rounded-lg p-5 border border-white/5" itemScope itemType="https://schema.org/Question" data-testid={`faq-item-${i}`}>
                  <h3 className="text-white font-semibold text-sm mb-2" itemProp="name">{faq.q}</h3>
                  <div itemProp="acceptedAnswer" itemScope itemType="https://schema.org/Answer">
                    <p className="text-white/50 text-sm leading-relaxed" itemProp="text">{faq.a}</p>
                  </div>
                </div>
              ))}
            </div>
            </LearnMore>
          </div>

          <div className="text-center">
            <p className="text-white/30 text-xs">
              Comparison by Nick Kremers, third-generation laundromat professional and founder of WashBizHub.
              Equipment specifications and pricing verified February 2026. Pricing may vary by region and configuration.
            </p>
          </div>
        </div>
      </div>
      <ExitIntentModal variant="startup_checklist" />
    </>
  );
}
