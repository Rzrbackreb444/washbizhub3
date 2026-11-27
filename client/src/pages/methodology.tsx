import { useState } from "react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { Breadcrumb } from "@/components/Breadcrumb";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger
} from "@/components/ui/accordion";
import {
  Search, BarChart3, BookOpen, Wrench, ClipboardCheck,
  CheckCircle, ArrowRight, ChevronRight, Quote, Target,
  Users, MapPin, DollarSign, TrendingUp, Shield, Award,
  Zap, Calculator, FileText, Settings, Brain, Star
} from "lucide-react";

const NAVY = "#09152B";
const GOLD = "#C8A661";
const TEAL = "#2BB5B2";
const NICK_IMAGE = "/blog-images/nick-kremers-author.jpg";
const LARRY_IMAGE = "/blog-images/larry-larsen-author.jpg";

const FRAMEWORKS = [
  {
    acronym: "C.L.E.A.N.",
    fullName: "Community · Lease · Equipment · Accessibility · Numbers",
    color: "#22C55E",
    icon: Target,
    summary: "The 5-pillar location intelligence system that powers CLEANBI Explorer. Score any US address across demographics, lease viability, equipment fit, traffic accessibility, and financial projections before you invest a dollar.",
    letters: [
      { letter: "C", word: "Community", desc: "Analyze population density, median household income, renter percentage, and household size within the trade area. High-density renter markets with incomes in the $35K–$65K range are the sweet spot for coin laundry demand." },
      { letter: "L", word: "Lease", desc: "Evaluate rent-to-revenue ratio, lease term, renewal options, CAM charges, and assignment clauses. A lease above 25% of projected gross revenue is a red flag. Triple-net escalations can quietly destroy margins over a 10-year hold." },
      { letter: "E", word: "Equipment", desc: "Assess machine mix, age, capacity distribution, and efficiency potential. Modern Energy Star front-loaders cut utility costs 20–40% vs. older top-loaders. The right washer-to-dryer ratio and capacity spread maximize turns per day." },
      { letter: "A", word: "Accessibility", desc: "Measure walk score, transit access, parking availability, street visibility, anchor tenant proximity, and drive-by traffic volume. The best laundromat location in the world fails if customers can't find it or park." },
      { letter: "N", word: "Numbers", desc: "Project revenue potential, operating costs, cash-on-cash return, debt service coverage ratio, and payback period. Numbers don't lie — if the financials don't work on paper, they won't work in practice." },
    ],
    tools: [
      { name: "CLEANBI Explorer", href: "/cleanbi-explorer", desc: "Score any US address with the 17-factor system" },
      { name: "CLEANBI Reports", href: "/cleanbi-reports", desc: "Full 17-factor breakdown with competitor data ($79)" },
      { name: "Demographic Clusterer", href: "/demographic-clusterer", desc: "Deep demographic analysis for trade areas" },
    ],
    cta: { label: "Score a Location Free", href: "/cleanbi-explorer" },
    revenue: "CLEANBI Explorer (Pro $149/mo, one-time reports $79)",
  },
  {
    acronym: "W.A.S.H.",
    fullName: "Work · Automate · Staff · Hustle",
    color: TEAL,
    icon: Settings,
    summary: "The operations playbook for running a profitable laundromat. From daily routines to technology automation to staffing systems to marketing hustle — W.A.S.H. covers every dimension of laundromat management.",
    letters: [
      { letter: "W", word: "Work the Business", desc: "Show up. Walk the floor. Check machines. Talk to customers. The most profitable owners are hands-on during the critical first 18 months. Daily walkthroughs catch small problems before they become $5,000 repairs." },
      { letter: "A", word: "Automate", desc: "Deploy card/app payment systems, IoT machine monitoring, smart pricing, and automated reporting. Every manual process you automate frees time for growth. Target: 80% of recurring tasks automated within Year 2." },
      { letter: "S", word: "Staff", desc: "Hire for reliability, train for consistency, retain with respect. Build documented SOPs for opening, closing, cleaning, and customer interaction. A well-trained $15/hr attendant generates more revenue than an absent owner." },
      { letter: "H", word: "Hustle", desc: "Market relentlessly. Optimize your Google Business Profile weekly. Run targeted local ads. Launch a wash-dry-fold service. Add pickup/delivery. The operators who grow are the ones who never stop hustling for the next customer." },
    ],
    tools: [
      { name: "My Laundromat Dashboard", href: "/my-laundromat", desc: "Track valuation, financials, and equipment in real-time" },
      { name: "Service Guy AI", href: "/service-guy", desc: "AI-powered equipment diagnostics for 15 brands" },
      { name: "POS Command Center", href: "/my-laundromat?tab=operate", desc: "Point-of-sale management and reporting" },
    ],
    cta: { label: "Open My Dashboard", href: "/my-laundromat" },
    revenue: "My Laundromat dashboard (Pro), Service Guy AI (Pro)",
  },
  {
    acronym: "L.A.U.N.D.R.Y.",
    fullName: "Learn · Analyze · Underwrite · Negotiate · Deploy · Refine · Yield",
    color: GOLD,
    icon: BookOpen,
    summary: "The complete acquisition-to-exit framework. From finding your first deal to scaling a multi-store portfolio, L.A.U.N.D.R.Y. is the 7-step system that has guided hundreds of successful laundromat acquisitions in our 80,000+ community.",
    letters: [
      { letter: "L", word: "Learn", desc: "Master the fundamentals before you spend a dollar. Understand industry economics, typical margins (25–38% net), seasonal patterns, and the 80% Rule — 80% of your success is determined by location." },
      { letter: "A", word: "Analyze", desc: "Evaluate every opportunity with data, not emotion. Run CLEANBI scores, pull demographics, count competitors, and assess the trade area. Most buyers skip this step and regret it." },
      { letter: "U", word: "Underwrite", desc: "Build a financial model that accounts for real costs — not the seller's optimistic projections. Include utilities, rent escalations, equipment replacement reserves, and a realistic ramp-up timeline." },
      { letter: "N", word: "Negotiate", desc: "Structure deals that protect you. Negotiate seller financing, equipment warranties, lease assignments, and training periods. The purchase price is just one variable — terms matter more." },
      { letter: "D", word: "Deploy", desc: "Allocate capital strategically. Equipment, renovations, marketing launch, and working capital reserves. Under-capitalization is the #1 killer of new laundromat owners." },
      { letter: "R", word: "Refine", desc: "Optimize operations continuously. Track KPIs monthly: revenue per machine, utility cost per turn, customer acquisition cost, and turns per day. Small improvements compound into massive gains." },
      { letter: "Y", word: "Yield", desc: "Maximize returns through operational excellence, strategic pricing, service diversification, and — when the time is right — exit at peak valuation. Target: 20–35% cash-on-cash return." },
    ],
    tools: [
      { name: "The Laundromat Doctrine", href: "/doctrine", desc: "12-chapter interactive course ($499)" },
      { name: "Acquisition System", href: "/laundromat-acquisition-system", desc: "Full due diligence package ($297)" },
      { name: "80+ Calculators", href: "/calculators", desc: "ROI, valuation, break-even, and more" },
    ],
    cta: { label: "Start The Doctrine", href: "/doctrine" },
    revenue: "Doctrine ($499), Acquisition System ($297), 80+ calculators (Pro)",
  },
  {
    acronym: "S.O.A.P.",
    fullName: "Service · Optimize · Alert · Parts",
    color: "#F97316",
    icon: Wrench,
    summary: "The equipment maintenance system for keeping machines running and customers happy. S.O.A.P. covers preventive maintenance schedules, performance optimization, error code diagnostics, and parts sourcing across 74+ commercial laundry brands.",
    letters: [
      { letter: "S", word: "Service", desc: "Implement preventive maintenance schedules that extend machine life by 3–5 years. Clean lint traps daily, inspect bearings quarterly, replace drain valves proactively. A $200 PM visit prevents a $2,000 emergency repair." },
      { letter: "O", word: "Optimize", desc: "Maximize machine performance and revenue per turn. Calibrate water levels, optimize cycle times, adjust pricing by capacity tier, and ensure dryers hit proper temperatures. A 5-minute reduction in dry time increases daily turns by 15%." },
      { letter: "A", word: "Alert", desc: "Diagnose error codes instantly with Service Guy AI. Upload a photo or enter a code — get the probable cause, repair steps, required parts, and estimated cost in seconds. Covers Dexter, Speed Queen, Continental Girbau, Maytag, and 70+ more." },
      { letter: "P", word: "Parts", desc: "Source parts quickly and cost-effectively. Cross-reference OEM part numbers, find compatible aftermarket alternatives, and maintain a critical-spares inventory so common failures never leave a machine down for more than 24 hours." },
    ],
    tools: [
      { name: "Service Guy AI", href: "/service-guy", desc: "AI diagnostics for all commercial laundry equipment" },
      { name: "Equipment Diagnostics", href: "/equipment-diagnostics", desc: "Error code lookup and repair guides" },
      { name: "Parts Catalogue", href: "/parts-catalogue", desc: "Cross-reference and source parts" },
    ],
    cta: { label: "Try Service Guy AI", href: "/service-guy" },
    revenue: "POS Command Center (Pro), equipment diagnostics",
  },
  {
    acronym: "D.R.Y.",
    fullName: "Due Diligence · Review · Yield Analysis",
    color: "#A78BFA",
    icon: ClipboardCheck,
    summary: "The deal evaluation checklist that protects you from bad acquisitions. D.R.Y. is the systematic approach to verifying seller claims, reviewing financials and lease terms, and projecting realistic returns before you sign anything.",
    letters: [
      { letter: "D", word: "Due Diligence", desc: "Verify every claim the seller makes. Request 3 years of tax returns, utility bills, and bank statements — not just P&L spreadsheets. Visit at peak and off-peak hours. Talk to customers. Count cars. Check water meter readings against claimed revenue." },
      { letter: "R", word: "Review", desc: "Analyze the lease with a fine-tooth comb. Check assignment clauses, personal guarantees, CAM reconciliation, renewal options, and rent escalation formulas. Have an attorney review before you sign the LOI. A bad lease kills more deals than bad equipment." },
      { letter: "Y", word: "Yield Analysis", desc: "Project returns using conservative assumptions. Run ROI, cap rate, and SDE multiple calculations. Model worst-case scenarios: What if revenue drops 20%? What if utilities increase 15%? If the deal only works with perfect execution, it's not a good deal." },
    ],
    tools: [
      { name: "Analyze Any Listing", href: "/analyze-listing", desc: "AI-powered listing analysis and scoring" },
      { name: "Template Vault", href: "/template-vault", desc: "LOI templates, checklists, and due diligence docs" },
      { name: "Larry Consultation", href: "/consultation", desc: "1-on-1 expert review with Larry Larsen ($399)" },
    ],
    cta: { label: "Analyze a Listing", href: "/analyze-listing" },
    revenue: "Analyze Any Listing, Template Vault, Larry consultation ($399)",
  },
];

const FAQS = [
  { question: "What is the Kremers Doctrine?", answer: "The Kremers Doctrine is a comprehensive business methodology for the laundromat industry, developed by Nick Kremers (third-generation laundromat professional) and Larry Larsen (50+ year industry veteran). It consists of five interconnected frameworks — C.L.E.A.N., W.A.S.H., L.A.U.N.D.R.Y., S.O.A.P., and D.R.Y. — that cover every aspect of laundromat ownership from location selection to daily operations to exit strategy." },
  { question: "How do the five frameworks work together?", answer: "The frameworks form a complete lifecycle system. C.L.E.A.N. scores locations before you invest. L.A.U.N.D.R.Y. guides you through acquisition. W.A.S.H. optimizes daily operations. S.O.A.P. keeps equipment running. D.R.Y. protects you during due diligence. Each framework connects to specific tools on WashBizHub that implement the methodology with real data and AI." },
  { question: "Who developed the Kremers Doctrine methodology?", answer: "The methodology was developed by Nick Kremers, a third-generation laundromat professional who founded the WashBizHub Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros, and Larry Larsen, a US Navy veteran with 50+ years of laundromat industry experience specializing in lease negotiation, insurance, and fire safety. Together they represent over 65 years of combined hands-on industry expertise." },
  { question: "How is the Kremers Doctrine different from generic business advice?", answer: "Every principle in the Kremers Doctrine is laundromat-specific, data-validated, and tool-connected. Generic business advice tells you to 'do your due diligence.' The D.R.Y. framework tells you exactly which water meter readings to check, which lease clauses kill deals, and which financial ratios matter for laundromats specifically. Each framework connects to actual tools that implement the methodology." },
  { question: "Do I need to be a Pro subscriber to use the methodology?", answer: "The methodology itself is freely accessible on this page and throughout WashBizHub. Many of the tools that implement the frameworks — like basic CLEANBI grades, the ROI calculator, and listing analysis — are also free. Pro subscribers ($149/mo) unlock advanced features like full CLEANBI reports, Service Guy AI diagnostics, and the My Laundromat dashboard." },
  { question: "Can the methodology help me evaluate a laundromat for purchase?", answer: "Absolutely — that is its primary purpose. Use C.L.E.A.N. to score the location, D.R.Y. to verify the seller's claims and analyze the lease, L.A.U.N.D.R.Y. to structure the deal, and then W.A.S.H. and S.O.A.P. to operate profitably after acquisition. The Laundromat Acquisition System ($297) packages these frameworks into a complete buyer's toolkit." },
];

export default function MethodologyPage() {
  const [expandedFramework, setExpandedFramework] = useState<string | null>(null);
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://washbizhub.com";

  const methodologySchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": "The Kremers Doctrine — 5 Frameworks for Laundromat Business Success",
    "description": "The complete methodology system for evaluating, acquiring, operating, and scaling laundromat businesses. Five frameworks: C.L.E.A.N., W.A.S.H., L.A.U.N.D.R.Y., S.O.A.P., and D.R.Y.",
    "author": [
      { "@type": "Person", "name": "Nick Kremers", "jobTitle": "Founder, WashBizHub", "url": `${baseUrl}/about-us` },
      { "@type": "Person", "name": "Larry Larsen", "jobTitle": "Senior Industry Advisor", "url": `${baseUrl}/larry-larsen` }
    ],
    "publisher": { "@type": "Organization", "name": "WashBizHub", "url": baseUrl },
    "datePublished": "2024-06-01",
    "dateModified": new Date().toISOString().split("T")[0],
    "mainEntityOfPage": `${baseUrl}/methodology`,
  };

  return (
    <>
      <SEO
        title="The Kremers Doctrine — 5 Laundromat Methodology Frameworks"
        description="C.L.E.A.N., W.A.S.H., L.A.U.N.D.R.Y., S.O.A.P., D.R.Y. — the complete methodology for evaluating, acquiring, and operating laundromats. By Nick Kremers & Larry Larsen."
        canonicalUrl="/methodology"
        keywords={[
          "laundromat business methodology", "how to evaluate a laundromat",
          "Kremers Doctrine", "laundromat acquisition framework",
          "laundromat operations system", "laundromat due diligence checklist",
          "CLEANBI methodology", "laundromat investment analysis"
        ]}
        structuredData={methodologySchema}
        faqs={FAQS.map(f => ({ question: f.question, answer: f.answer }))}
        author={{
          name: "Nick Kremers",
          expertise: "Laundromat Business Methodology & Investment Analysis",
          credentials: "Third-generation laundromat professional, founder of WashBizHub-member community, co-author of the Kremers Doctrine with Larry Larsen"
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Methodology", url: "/methodology" }
        ]}
      />

      <div className="min-h-screen" style={{ background: NAVY }}>
        <div className="border-b border-white/10">
          <div className="mx-auto max-w-7xl px-6 py-3">
            <Breadcrumb items={[
              { name: "Home", url: "/" },
              { name: "Methodology", url: "/methodology" }
            ]} />
          </div>
        </div>

        <section className="relative py-20 md:py-28 overflow-hidden">
          <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, #09152B 0%, #1a1a2e 50%, #09152B 100%)" }} />
          <div className="absolute inset-0 opacity-5" style={{ backgroundImage: "radial-gradient(circle at 30% 40%, #C8A661 0%, transparent 50%)" }} />
          <div className="relative mx-auto max-w-5xl px-6 text-center">
            <Badge className="mb-6 text-xs font-bold tracking-widest uppercase" style={{ background: "rgba(200,166,97,0.15)", color: GOLD, border: "1px solid rgba(200,166,97,0.3)" }} data-testid="badge-methodology">
              The Kremers Doctrine
            </Badge>
            <h1 className="text-4xl md:text-6xl font-black text-white mb-6 leading-tight" data-testid="text-methodology-title">
              Five Frameworks.
              <span style={{ color: GOLD }}> One System.</span>
              <br className="hidden md:block" />
              Built From Three Generations.
            </h1>
            <p className="text-xl text-white/60 mb-10 max-w-3xl mx-auto leading-relaxed" data-testid="text-methodology-subtitle">
              Every tool on WashBizHub is built on proven methodology — not guesswork. The Kremers Doctrine is a complete system for evaluating, acquiring, operating, and scaling laundromat businesses, developed from 65+ combined years of hands-on industry experience.
            </p>

            <div className="flex flex-wrap justify-center gap-3 mb-10">
              {FRAMEWORKS.map(fw => (
                <a key={fw.acronym} href={`#${fw.acronym.replace(/\./g, "").toLowerCase()}`} className="flex items-center gap-2 px-4 py-2 rounded-lg transition-colors" style={{ background: `${fw.color}12`, border: `1px solid ${fw.color}25` }} data-testid={`link-framework-${fw.acronym.replace(/\./g, "").toLowerCase()}`}>
                  <span className="text-sm font-black" style={{ color: fw.color }}>{fw.acronym}</span>
                </a>
              ))}
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/doctrine">
                <Button size="lg" className="font-bold" style={{ background: GOLD, color: NAVY }} data-testid="button-methodology-doctrine">
                  <BookOpen className="w-4 h-4 mr-2" />
                  Read The Full Doctrine ($499)
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/cleanbi-explorer">
                <Button size="lg" variant="outline" className="border-white/20 text-white" data-testid="button-methodology-cleanbi">
                  <Target className="w-4 h-4 mr-2" />
                  Try CLEANBI Free
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="py-12 border-y border-white/10" style={{ background: "rgba(255,255,255,0.02)" }}>
          <div className="mx-auto max-w-5xl px-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              {[
                { value: "5", label: "Core Frameworks" },
                { value: "65+", label: "Years Combined Experience" },
                { value: "35,000+", label: "U.S. Laundromats Analyzed" },
                { value: "17", label: "Weighted Scoring Factors" },
              ].map((s, i) => (
                <div key={i} data-testid={`stat-methodology-${i}`}>
                  <div className="text-3xl font-black mb-1" style={{ color: GOLD }}>{s.value}</div>
                  <div className="text-white/50 text-sm">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="data-sources" className="py-16 border-b border-white/10" data-testid="section-data-sources">
          <div className="mx-auto max-w-6xl px-6">
            <div className="text-center mb-10">
              <Badge className="mb-4 text-xs font-bold tracking-widest uppercase" style={{ background: "rgba(34,197,94,0.12)", color: "#22C55E", border: "1px solid rgba(34,197,94,0.3)" }} data-testid="badge-transparency">
                Full Transparency
              </Badge>
              <h2 className="text-3xl md:text-4xl font-black text-white mb-3" data-testid="text-data-sources-title">
                Data Sources & Scoring Transparency
              </h2>
              <p className="text-white/60 max-w-2xl mx-auto leading-relaxed">
                Every CLEANBI grade is built from publicly verifiable government and commercial data sources. Here is exactly what we pull, how it's weighted, and how the grade is computed — no black boxes.
              </p>
            </div>

            <div className="mb-10">
              <h3 className="text-xs font-bold tracking-widest uppercase text-white/50 mb-4">1. Where the data comes from</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  { name: "U.S. Census Bureau", source: "ACS 5-year (2018–2022)", role: "Tract-level demographics: income, population, age, housing, renters, commute", color: GOLD },
                  { name: "U.S. Bureau of Labor Statistics", source: "QCEW (latest quarter)", role: "County employment trends, average wages, establishment counts — feeds the Growth & Stability factor", color: "#22C55E" },
                  { name: "Google Places", source: "Live API", role: "Real competitor map: names, ratings, distance, review counts within trade area", color: "#A3E635" },
                  { name: "Google Geocoder + Census Geocoder", source: "Live API", role: "Address → lat/lng → Census Tract resolution (~4,000-person precision)", color: TEAL },
                  { name: "Google Places (walkability proxy)", source: "Live API", role: "Counts amenities, transit, parks within walking distance — replaces paid Walk Score", color: TEAL },
                  { name: "U.S. Census ACS Housing", source: "ACS 5-year", role: "Property intelligence: housing stock, ownership, vacancy, rent levels", color: "#A78BFA" },
                ].map((src, i) => (
                  <div key={i} className="rounded-xl p-4 hover-elevate" style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${src.color}25` }} data-testid={`card-source-${i}`}>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: src.color }} />
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: src.color }}>{src.source}</span>
                    </div>
                    <p className="text-white font-bold text-sm mb-1.5">{src.name}</p>
                    <p className="text-white/55 text-xs leading-snug">{src.role}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-white/40 mt-4 text-center">
                All sources are free and publicly accessible. No paid third-party data resellers (we removed Walk Score and ATTOM in April 2026).
              </p>
            </div>

            <div className="mb-10">
              <h3 className="text-xs font-bold tracking-widest uppercase text-white/50 mb-4">2. The 17 weighted factors</h3>
              <div className="rounded-xl overflow-hidden" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <div className="grid grid-cols-12 gap-2 px-4 py-3 border-b border-white/10 text-xs font-bold tracking-wider uppercase text-white/40">
                  <div className="col-span-5">Category</div>
                  <div className="col-span-5">Factors</div>
                  <div className="col-span-2 text-right">Weight</div>
                </div>
                {[
                  { cat: "Demographics", factors: "Median income · population density · renter % · age mix · household size", weight: "30%", color: GOLD },
                  { cat: "Competition", factors: "Competitor count · ratings · proximity · review velocity", weight: "20%", color: "#A3E635" },
                  { cat: "Accessibility", factors: "Walkability proxy · transit access · drive-by traffic · parking", weight: "20%", color: TEAL },
                  { cat: "Growth & Stability", factors: "Census income trend · BLS employment YoY · wage growth", weight: "15%", color: "#22C55E" },
                  { cat: "Property Fit", factors: "Housing stock · ownership ratio · vacancy · rent levels", weight: "15%", color: "#A78BFA" },
                ].map((row, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 px-4 py-3.5 border-b border-white/5 last:border-0 items-center" data-testid={`row-factor-${i}`}>
                    <div className="col-span-5 flex items-center gap-2">
                      <div className="w-1.5 h-6 rounded-sm" style={{ background: row.color }} />
                      <span className="text-white font-semibold text-sm">{row.cat}</span>
                    </div>
                    <div className="col-span-5 text-white/55 text-xs leading-snug">{row.factors}</div>
                    <div className="col-span-2 text-right">
                      <span className="text-white font-black text-base" style={{ color: row.color }}>{row.weight}</span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-white/40 mt-3 text-center">
                Weights are tuned against the 35,000+ U.S. laundromats in our database. Every factor must pass a real-data check before contributing — modeled fallbacks are flagged in the Data Quality panel on every report.
              </p>
            </div>

            <div className="mb-4">
              <h3 className="text-xs font-bold tracking-widest uppercase text-white/50 mb-4">3. How grades work</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { grade: "A", range: "85–100", label: "Excellent Opportunity", desc: "Strong demographics, low competition, supportive growth signals", color: "#22C55E" },
                  { grade: "B", range: "70–84", label: "Good Opportunity", desc: "Solid fundamentals, workable trade-offs, viable for a serious buyer", color: "#A3E635" },
                  { grade: "C", range: "55–69", label: "Fair Opportunity", desc: "Mixed signals — viable with the right strategy or operator", color: "#FBBF24" },
                  { grade: "Needs Work", range: "Below 55", label: "Requires Strategy", desc: "Significant headwinds — pass, or only buy at a steep discount", color: GOLD },
                ].map((band, i) => (
                  <div key={i} className="rounded-xl p-4 text-center" style={{ background: `${band.color}10`, border: `1px solid ${band.color}30` }} data-testid={`band-grade-${band.grade.toLowerCase().replace(/\s+/g, "-")}`}>
                    <div className="text-3xl font-black mb-1" style={{ color: band.color }}>{band.grade}</div>
                    <div className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: band.color }}>{band.range}</div>
                    <p className="text-white font-semibold text-xs mb-1.5">{band.label}</p>
                    <p className="text-white/50 text-xs leading-snug">{band.desc}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-white/40 mt-4 text-center">
                We deliberately don't use D or F grades. Every location has potential — sub-55 scores are framed as <span className="text-white/60 italic">Needs Work</span> with a clear path to improvement.
              </p>
            </div>

            <div className="mt-10 text-center">
              <Link href="/cleanbi-explorer">
                <Button size="lg" className="font-bold" style={{ background: GOLD, color: NAVY }} data-testid="button-data-sources-cta">
                  <Target className="w-4 h-4 mr-2" />
                  Run a CLEANBI Grade Free{/* copy-guard-ok: methodology CTA button text, intentional marketing copy */}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="py-12 border-b border-white/10">
          <div className="mx-auto max-w-5xl px-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="rounded-xl p-6" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(200,166,97,0.2)" }} data-testid="card-author-nick">
                <div className="flex items-start gap-4 mb-4">
                  <img src={NICK_IMAGE} alt="Nick Kremers" className="w-16 h-16 rounded-full object-cover object-top flex-shrink-0 border-2" style={{ borderColor: GOLD }} loading="lazy" />
                  <div>
                    <span className="text-white font-bold text-lg">Nick Kremers</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      <Badge className="text-xs font-bold" style={{ background: "rgba(200,166,97,0.15)", color: GOLD, border: "1px solid rgba(200,166,97,0.25)" }}>WashBizHub Founder</Badge>
                      <Badge className="text-xs font-bold" style={{ background: "rgba(200,166,97,0.15)", color: GOLD, border: "1px solid rgba(200,166,97,0.25)" }}>CLEANBI Creator</Badge>
                    </div>
                  </div>
                </div>
                <p className="text-white/60 text-sm leading-relaxed mb-3">
                  Third-generation laundromat professional who founded the WashBizHub WashBizHub community. 15+ years analyzing laundromat acquisitions, turnarounds, and operations. Creator of CLEANBI and the Kremers Doctrine methodology.
                </p>
                <div className="flex flex-wrap gap-2 text-xs text-white/40">
                  <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-green-500" /> 3rd-generation operator</span>
                  <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-green-500" /> WashBizHub community founder</span>
                </div>
              </div>

              <div className="rounded-xl p-6" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(43,181,178,0.2)" }} data-testid="card-author-larry">
                <div className="flex items-start gap-4 mb-4">
                  <img src={LARRY_IMAGE} alt="Larry Larsen" className="w-16 h-16 rounded-full object-cover object-top flex-shrink-0 border-2" style={{ borderColor: TEAL }} loading="lazy" />
                  <div>
                    <span className="text-white font-bold text-lg">Larry Larsen</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      <Badge className="text-xs font-bold" style={{ background: "rgba(43,181,178,0.15)", color: TEAL, border: "1px solid rgba(43,181,178,0.25)" }}>Senior Advisor</Badge>
                      <Badge className="text-xs font-bold" style={{ background: "rgba(43,181,178,0.15)", color: TEAL, border: "1px solid rgba(43,181,178,0.25)" }}>US Navy Veteran</Badge>
                    </div>
                  </div>
                </div>
                <p className="text-white/60 text-sm leading-relaxed mb-3">
                  US Navy veteran with 50+ years in the laundromat industry. Expert in lease negotiation, insurance optimization, fire safety compliance, and operational turnarounds. Larry has personally consulted on hundreds of laundromat deals.
                </p>
                <div className="flex flex-wrap gap-2 text-xs text-white/40">
                  <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-green-500" /> 50+ years experience</span>
                  <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-green-500" /> Hundreds of deals reviewed</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {FRAMEWORKS.map((fw) => {
          const Icon = fw.icon;
          return (
            <section
              key={fw.acronym}
              id={fw.acronym.replace(/\./g, "").toLowerCase()}
              className="py-16 border-b border-white/10"
              data-testid={`section-framework-${fw.acronym.replace(/\./g, "").toLowerCase()}`}
            >
              <div className="mx-auto max-w-5xl px-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 rounded-xl flex items-center justify-center" style={{ background: `${fw.color}18`, border: `1px solid ${fw.color}30` }}>
                    <Icon className="w-7 h-7" style={{ color: fw.color }} />
                  </div>
                  <div>
                    <h2 className="text-3xl md:text-4xl font-black text-white" data-testid={`text-framework-title-${fw.acronym.replace(/\./g, "").toLowerCase()}`}>
                      {fw.acronym}
                    </h2>
                    <p className="text-white/40 text-sm">{fw.fullName}</p>
                  </div>
                </div>

                <p className="text-white/60 text-base leading-relaxed mb-8 max-w-3xl">
                  {fw.summary}
                </p>

                <div className="space-y-3 mb-8">
                  {fw.letters.map((l) => (
                    <div key={l.letter} className="rounded-xl p-5" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }} data-testid={`card-letter-${fw.acronym.replace(/\./g, "").toLowerCase()}-${l.letter.toLowerCase()}`}>
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 mt-0.5" style={{ background: `${fw.color}15`, border: `1px solid ${fw.color}25` }}>
                          <span className="text-lg font-black" style={{ color: fw.color }}>{l.letter}</span>
                        </div>
                        <div>
                          <h3 className="text-white font-bold text-lg mb-1">{l.word}</h3>
                          <p className="text-white/50 text-sm leading-relaxed">{l.desc}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl p-5 mb-6" style={{ background: `${fw.color}08`, border: `1px solid ${fw.color}20` }}>
                  <h3 className="text-white font-bold text-sm mb-3 flex items-center gap-2">
                    <Zap className="w-4 h-4" style={{ color: fw.color }} />
                    Tools That Implement {fw.acronym}
                  </h3>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {fw.tools.map((tool) => (
                      <Link key={tool.name} href={tool.href}>
                        <div className="rounded-lg p-3 hover-elevate cursor-pointer" style={{ background: "rgba(255,255,255,0.04)" }} data-testid={`link-tool-${tool.name.replace(/\s+/g, "-").toLowerCase()}`}>
                          <span className="text-white text-sm font-semibold flex items-center gap-1">
                            {tool.name} <ChevronRight className="w-3 h-3 text-white/30" />
                          </span>
                          <p className="text-white/40 text-xs mt-0.5">{tool.desc}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                <Link href={fw.cta.href}>
                  <Button className="font-bold" style={{ background: fw.color, color: NAVY }} data-testid={`button-cta-${fw.acronym.replace(/\./g, "").toLowerCase()}`}>
                    <Icon className="w-4 h-4 mr-2" />
                    {fw.cta.label}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </section>
          );
        })}

        <section className="py-16 border-b border-white/10" data-testid="section-how-system-works">
          <div className="mx-auto max-w-5xl px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4">How the System Works Together</h2>
              <p className="text-white/50 max-w-2xl mx-auto">
                The five frameworks aren't isolated — they form a complete lifecycle. Here's how a typical laundromat investor uses them.
              </p>
            </div>

            <div className="space-y-4">
              {[
                { step: "1", title: "Score the Location", framework: "C.L.E.A.N.", desc: "Run a CLEANBI score on every address you're considering. Filter out locations that score below B (70+) unless you're an experienced turnaround operator.", color: "#22C55E" },
                { step: "2", title: "Verify the Deal", framework: "D.R.Y.", desc: "For locations that pass CLEANBI screening, run the D.R.Y. due diligence checklist. Verify financials, review the lease, and project conservative returns.", color: "#A78BFA" },
                { step: "3", title: "Structure the Acquisition", framework: "L.A.U.N.D.R.Y.", desc: "Follow the 7-step acquisition framework to negotiate terms, deploy capital strategically, and close the deal with confidence.", color: GOLD },
                { step: "4", title: "Operate Profitably", framework: "W.A.S.H.", desc: "Use the operations playbook to work the business, automate processes, build a reliable staff, and hustle for growth.", color: TEAL },
                { step: "5", title: "Maintain Equipment", framework: "S.O.A.P.", desc: "Keep machines running with preventive maintenance, performance optimization, instant error diagnostics, and smart parts sourcing.", color: "#F97316" },
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-4 rounded-xl p-5" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }} data-testid={`card-step-${item.step}`}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-lg font-black text-white" style={{ background: item.color }}>
                    {item.step}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="text-white font-bold">{item.title}</h3>
                      <Badge className="text-xs font-bold" style={{ background: `${item.color}15`, color: item.color, border: `1px solid ${item.color}30` }}>{item.framework}</Badge>
                    </div>
                    <p className="text-white/50 text-sm leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 border-b border-white/10" data-testid="section-methodology-faq">
          <div className="mx-auto max-w-4xl px-6">
            <div className="text-center mb-10">
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4">Frequently Asked Questions</h2>
            </div>
            <Accordion type="single" collapsible className="space-y-3">
              {FAQS.map((faq, i) => (
                <AccordionItem key={i} value={`faq-${i}`} className="rounded-xl border-0" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                  <AccordionTrigger className="px-5 py-4 text-white font-semibold text-sm text-left hover:no-underline" data-testid={`button-faq-${i}`}>
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-5 text-white/55 text-sm leading-relaxed" data-testid={`text-faq-answer-${i}`}>
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        <section className="py-20" data-testid="section-methodology-cta">
          <div className="mx-auto max-w-4xl px-6 text-center">
            <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
              Ready to Put the Methodology to Work?
            </h2>
            <p className="text-white/50 text-lg mb-8 max-w-2xl mx-auto">
              Start with a free CLEANBI location score, explore the Doctrine course, or dive into any of the 80+ tools built on these frameworks.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/cleanbi-explorer">
                <Button size="lg" className="font-bold" style={{ background: GOLD, color: NAVY }} data-testid="button-final-cta-cleanbi">
                  <Target className="w-4 h-4 mr-2" />
                  Score a Location Free
                </Button>
              </Link>
              <Link href="/doctrine">
                <Button size="lg" variant="outline" className="border-white/20 text-white" data-testid="button-final-cta-doctrine">
                  <BookOpen className="w-4 h-4 mr-2" />
                  The Laundromat Doctrine
                </Button>
              </Link>
              <Link href="/calculators">
                <Button size="lg" variant="outline" className="border-white/20 text-white" data-testid="button-final-cta-calculators">
                  <Calculator className="w-4 h-4 mr-2" />
                  80+ Calculators
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
