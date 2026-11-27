import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DollarSign, CheckCircle2, Shield,
  Clock, Star, Briefcase, Factory, PiggyBank,
  ArrowRight, Phone, Wrench, TrendingUp, Users,
  WashingMachine, Palette, HelpCircle, ChevronDown, Landmark, Zap
} from "lucide-react";
import { SEO } from "@/components/SEO";
import { SBAReadinessChecker } from "@/components/funding/SBAReadinessChecker";
import { LoanCalculator } from "@/components/funding/LoanCalculator";
import { DocumentChecklist } from "@/components/funding/DocumentChecklist";
import { FundingTimeline } from "@/components/funding/FundingTimeline";
import { trackPartnerClick } from "@/lib/track-click";
import heroBg from "@assets/AdobeStock_711286802_1767586431497.webp";
import { useState } from "react";

const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";
const SOUTH_END_LINK = "https://southendcapital.com/?rp=RP020811&sub_id=Laundromat";
const PFG_LINK = "https://preferredfundinggroup.wufoo.com/forms/m13ntdpn1knxetg/";

const FUNDING_TYPES = [
  {
    icon: PiggyBank,
    title: "Startup Packages",
    subtitle: "Preferred Funding Group — Personal Credit Programs",
    desc: "Building from the ground up? Get startup funding that leverages your personal credit for equipment, store buildout, and working capital. Flexible programs designed specifically for first-time laundromat owners.",
    highlights: ["Personal credit programs", "Equipment bundled", "First-time buyer friendly", "Nationwide support"],
    badge: "Most Popular",
    external: true,
    link: PFG_LINK,
    partnerId: "preferred-funding-group",
  },
  {
    icon: WashingMachine,
    title: "Equipment Financing",
    subtitle: "AAdvantage Laundry Systems — Dexter Financial Terms",
    desc: "Finance Dexter washers, dryers, and complete equipment packages through AAdvantage Laundry Systems. Factory-direct pricing with flexible terms, low down payments, and fast approval on commercial laundry equipment.",
    highlights: ["Factory-direct pricing", "Flexible terms", "Low down payments", "New & used equipment"],
    badge: "Fastest Approval",
    external: true,
    link: AADVANTAGE_LINK,
    partnerId: "aadvantage",
  },
  {
    icon: Briefcase,
    title: "SBA & Acquisition Loans",
    subtitle: "South End Capital — $3.2B Direct Lender",
    desc: "Acquiring an existing laundromat or starting new? South End Capital offers preferred SBA 7(a) financing up to $5M with terms up to 25 years, plus commercial real estate, equipment financing, and credit lines.",
    highlights: ["SBA 7(a) up to $5M", "Up to 25-year terms", "Rates from Prime + 2%", "Startup loans available"],
    badge: "Best Rates",
    external: true,
    link: SOUTH_END_LINK,
    partnerId: "south-end-capital",
  },
  {
    icon: Palette,
    title: "Store Design & Consultation",
    subtitle: "AAdvantage — Layout, Equipment Planning & Branding",
    desc: "AAdvantage provides professional store design services — optimized floor plans, equipment mix recommendations, utility planning, and branding consultation to maximize revenue per square foot.",
    highlights: ["Floor plan design", "Equipment mix optimization", "Utility planning", "Revenue maximization"],
    badge: null,
    external: true,
    link: AADVANTAGE_LINK,
    partnerId: "aadvantage",
  },
];

const FUNDING_PROCESS_STEPS = [
  {
    step: 1,
    title: "Identify Your Funding Need",
    desc: "Are you buying equipment, acquiring a store, starting from scratch, or need working capital? Each situation has its ideal funding partner.",
    icon: Phone,
  },
  {
    step: 2,
    title: "Choose the Right Partner",
    desc: "AAdvantage for equipment, South End Capital for SBA loans, ROK Financial for real estate & working capital, or Preferred Funding Group for startup capital.",
    icon: WashingMachine,
  },
  {
    step: 3,
    title: "Apply & Get Pre-Qualified",
    desc: "Each partner has a streamlined application process. Most provide initial answers within minutes to days depending on the funding type.",
    icon: DollarSign,
  },
  {
    step: 4,
    title: "Review Terms & Close",
    desc: "Compare rates, terms, and total costs. Our funding pages break down what to expect for each type so there are no surprises.",
    icon: CheckCircle2,
  },
  {
    step: 5,
    title: "Fund & Grow",
    desc: "Get funded and put your capital to work — whether that's new equipment, your first store, or expanding operations.",
    icon: Factory,
  },
];

const FUNDING_FAQS = [
  {
    q: "What financing options are available for laundromats?",
    a: "We connect you with the right partner for each funding type: AAdvantage Laundry Systems for equipment financing through Dexter Financial, South End Capital for SBA 7(a) and 504 loans, ROK Financial for commercial real estate, working capital, and bridge loans, and Preferred Funding Group for startup capital using personal credit."
  },
  {
    q: "What credit score do I need to finance laundromat equipment?",
    a: "Credit requirements vary by funding type. Equipment financing through AAdvantage/Dexter Financial has competitive credit requirements. SBA loans typically require 680+. Startup funding through Preferred Funding Group works with personal credit. ROK Financial works with 75+ lenders and has no minimum FICO for working capital."
  },
  {
    q: "Can I get financing as a first-time laundromat owner?",
    a: "Yes. Preferred Funding Group specializes in startup capital using personal credit — no business history required. AAdvantage provides equipment financing for first-time builds. ROK Financial offers startup-friendly term loans. SBA loans are also available for first-time buyers with the right qualifications."
  },
  {
    q: "How long does funding take to get approved?",
    a: "It depends on the type. Equipment financing through Dexter Financial can be approved within days. SBA loans typically take 30-90 days. Working capital and bridge loans can fund in 24-48 hours. Startup funding timelines vary based on your credit profile."
  },
  {
    q: "What is Dexter Financial?",
    a: "Dexter Financial is the financing arm of Dexter Laundry, one of the largest commercial laundry equipment manufacturers in the world. Through AAdvantage Laundry Systems — an authorized Dexter distributor — you can access Dexter Financial's competitive equipment financing programs with factory-direct terms."
  },
  {
    q: "How do I know which funding type is right for me?",
    a: "If you need equipment, go with AAdvantage/Dexter Financial. Acquiring a store? SBA loans through South End Capital offer the best rates. First-time buyer using personal credit? Preferred Funding Group. Need working capital or commercial real estate financing? ROK Financial connects you with 75+ lenders."
  },
  {
    q: "Can I combine multiple funding sources?",
    a: "Yes. Many laundromat deals use a combination — for example, SBA for the acquisition, equipment financing for a retool, and working capital for operational startup costs. Each funding type serves a different purpose and can work together."
  },
  {
    q: "Are these partners nationwide?",
    a: "Yes. All of our funding partners serve laundromat owners across the entire United States — whether you're in a major metro or rural market."
  },
];

export default function Funding() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <>
      <SEO
        title="Laundromat Financing — Equipment, SBA, Startup & Working Capital"
        description="Pre-vetted funding partners for laundromats: equipment financing, SBA loans, startup capital, and working capital. Find the right lender in minutes."
        canonicalUrl="/funding"
        ogType="website"
        keywords={[
          "laundromat financing",
          "laundromat equipment financing",
          "dexter financial",
          "aadvantage laundry systems",
          "laundromat startup funding",
          "laundromat business loan",
          "laundromat acquisition loan",
          "dexter laundry financing",
          "commercial laundry equipment financing",
          "coin laundry financing"
        ]}
        faqs={FUNDING_FAQS.map(f => ({ question: f.q, answer: f.a }))}
        breadcrumbs={[{ name: "Home", url: "/" }, { name: "Funding", url: "/funding" }]}
      />

      <div className="min-h-screen bg-background">

        {/* Hero */}
        <section className="relative min-h-[560px] flex items-center overflow-hidden" style={{ background: "linear-gradient(135deg, #EFF5FA 0%, #FAFCFE 50%, #F0F7FF 100%)" }}>
          <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8 py-24 w-full">
            <div className="max-w-2xl">
              <Badge className="mb-6 bg-[#2BB5B2]/10 text-[#2BB5B2] border-[#2BB5B2]/30" data-testid="badge-hero-partner">
                <DollarSign className="w-3 h-3 mr-1.5" />
                Pre-Vetted Funding Partners
              </Badge>
              <h1 className="text-5xl md:text-7xl font-black text-[#1D3461] mb-4 leading-tight tracking-tight uppercase" style={{ fontFamily: 'Bebas Neue, Impact, sans-serif' }}>
                Laundromat<br />
                <span className="text-[#2BB5B2]">Funding Made Simple</span>
              </h1>
              <p className="text-xl text-[#1D3461]/70 mb-10 max-w-xl" data-testid="text-hero-subtitle">
                SBA loans, equipment financing, startup capital, and working capital — matched to the right lender for your situation. Every partner is pre-vetted for the laundromat industry.
              </p>
              <div className="flex flex-wrap gap-4">
                <a href="#funding-types">
                  <Button size="lg" className="font-bold text-base px-8" style={{ background: "#C8A661", color: "#1D3461" }} data-testid="button-hero-cta">
                    Find Your Funding
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </a>
                <a href="#funding-types">
                  <Button size="lg" variant="outline" className="border-[#1D3461]/40 text-[#1D3461]" data-testid="button-explore-programs">
                    Explore Funding Programs
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Stats bar */}
        <div className="border-b border-[#E2E8F0]" style={{ background: "#F1F5F9" }}>
          <div className="max-w-6xl mx-auto px-6 lg:px-8 py-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { value: "Nationwide", label: "Coverage" },
                { value: "5+", label: "Funding Partners" },
                { value: "Flexible", label: "Financing Terms" },
                { value: "SBA to MCA", label: "Every Funding Type" }
              ].map((s, i) => (
                <div key={i} className="text-center py-2" data-testid={`stat-${i}`}>
                  <div className="text-xl font-bold text-[#2BB5B2]">{s.value}</div>
                  <div className="text-xs text-[#1D3461]/50 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Funding Type Cards */}
        <section className="py-16 md:py-20" id="funding-types">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 text-[#C8A661] border-[#C8A661]/40" data-testid="badge-funding-programs">6 Funding Programs</Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Choose Your Funding Path</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Every stage of laundromat ownership has the right funding partner — from first-time startups to multi-store expansion.
              </p>
            </div>

            <div className="grid gap-5">
              {FUNDING_TYPES.map((type, i) => {
                const Icon = type.icon;
                return (
                  <a key={i} href={type.link} target="_blank" rel="noopener noreferrer" data-testid={`card-funding-type-${i}`}
                    onClick={() => trackPartnerClick(type.partnerId, "funding-page")}>
                    <Card className="hover-elevate cursor-pointer group transition-all border-border/60">
                      <CardContent className="p-6 md:p-7">
                        <div className="flex flex-col md:flex-row md:items-start gap-4">
                          <div className="flex items-start gap-4 flex-1">
                            <div className="h-12 w-12 rounded-lg flex items-center justify-center flex-shrink-0 bg-[#C8A661]/10">
                              <Icon className="w-6 h-6 text-[#C8A661]" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <h3 className="text-xl font-bold text-foreground">{type.title}</h3>
                                {type.badge && (
                                  <Badge className="bg-[#C8A661] text-[#0A1628] text-xs font-bold">
                                    {type.badge}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm font-medium text-[#C8A661] mb-2">{type.subtitle}</p>
                              <p className="text-muted-foreground text-sm mb-4">{type.desc}</p>
                              <div className="flex flex-wrap gap-2">
                                {type.highlights.map((h, j) => (
                                  <div key={j} className="flex items-center gap-1.5 text-xs bg-muted/60 rounded-md px-2.5 py-1.5">
                                    <CheckCircle2 className="w-3 h-3 flex-shrink-0 text-[#22C55E]" />
                                    <span className="text-foreground font-medium">{h}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                          <div className="md:flex-shrink-0 md:self-center">
                            <Button className="w-full md:w-auto font-bold whitespace-nowrap bg-[#C8A661] text-[#0A1628]"
                              data-testid={`button-go-${i}`}>
                              Get Started
                              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        {/* Why Our Funding Partners */}
        <section className="py-16 md:py-20" style={{ background: "#F1F5F9" }}>
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <Badge className="mb-4 bg-[#2BB5B2]/10 text-[#2BB5B2] border-[#2BB5B2]/25 text-xs font-bold tracking-widest uppercase px-4 py-1.5" data-testid="badge-why-aadvantage">
                Pre-Vetted for Laundromats
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-[#1D3461] mb-3">
                Why Our Funding Partners?
              </h2>
              <p className="text-[#1D3461]/60 text-lg max-w-2xl mx-auto">
                Every partner is hand-picked for the laundromat industry. The right lender for equipment, SBA, startup capital, working capital, and commercial real estate.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
              {[
                { icon: Factory, title: "Equipment Financing", desc: "AAdvantage Laundry Systems provides factory-direct Dexter equipment with financing through Dexter Financial — low down payments and flexible terms." },
                { icon: Landmark, title: "SBA Loan Specialists", desc: "South End Capital specializes in SBA 7(a) and 504 loans for laundromat acquisitions and expansions — the best rates and longest terms available." },
                { icon: Users, title: "Startup & Personal Credit", desc: "Preferred Funding Group helps first-time buyers leverage personal credit for startup capital — no business history required." },
                { icon: Zap, title: "Working Capital & Real Estate", desc: "Fast business financing for working capital, commercial real estate, bridge loans, and more — see offers in minutes." },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className="bg-white border border-[#E2E8F0] rounded-lg p-5 h-full" data-testid={`card-why-${i}`}>
                    <div className="w-10 h-10 rounded-lg bg-[#2BB5B2]/10 flex items-center justify-center mb-3">
                      <Icon className="w-5 h-5 text-[#2BB5B2]" />
                    </div>
                    <h3 className="text-[#1D3461] font-semibold text-sm mb-2">{item.title}</h3>
                    <p className="text-[#1D3461]/50 text-xs leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>

            <div className="text-center">
              <a href={AADVANTAGE_LINK} target="_blank" rel="noopener noreferrer"
                onClick={() => trackPartnerClick("aadvantage", "funding-page-cta")}>
                <Button size="lg" className="font-bold px-10 text-base" style={{ background: "#C8A661", color: "#1D3461" }} data-testid="button-aadvantage-cta-main">
                  Equipment Financing — Talk to AAdvantage
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </a>
              <p className="text-[#1D3461]/35 text-xs mt-4">Authorized Dexter Distributor &middot; Nationwide Coverage &middot; Equipment + Funding + Design</p>
            </div>
          </div>
        </section>

        {/* Loan Calculator */}
        <section className="py-16 md:py-20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <Badge variant="outline" className="mb-4">
                <Zap className="w-3 h-3 mr-1" />
                Free Tool
              </Badge>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">Loan Payment Calculator</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Compare monthly payments and total costs across different financing options before you apply.
              </p>
            </div>
            <div className="max-w-4xl mx-auto">
              <LoanCalculator />
            </div>
          </div>
        </section>

        {/* Step-by-Step Funding Process */}
        <section className="py-16 md:py-20 bg-muted/30">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 text-[#C8A661] border-[#C8A661]/40" data-testid="badge-process">5-Step Process</Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">How to Get Your Laundromat Funded</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                From identifying your needs to closing — our partner network walks you through every step of the funding process.
              </p>
            </div>

            <div className="grid gap-6 max-w-3xl mx-auto">
              {FUNDING_PROCESS_STEPS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <div key={i} className="flex gap-4" data-testid={`step-${step.step}`}>
                    <div className="flex flex-col items-center">
                      <div className="w-12 h-12 rounded-xl bg-[#C8A661]/10 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-6 h-6 text-[#C8A661]" />
                      </div>
                      {i < FUNDING_PROCESS_STEPS.length - 1 && (
                        <div className="w-0.5 flex-1 mt-2 bg-[#C8A661]/20" />
                      )}
                    </div>
                    <div className="flex-1 pb-2">
                      <Card>
                        <CardContent className="p-5">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <Badge variant="outline" className="font-mono text-xs text-[#C8A661] border-[#C8A661]/40">
                              Step {step.step}
                            </Badge>
                            <h3 className="text-lg font-semibold">{step.title}</h3>
                          </div>
                          <p className="text-sm text-muted-foreground">{step.desc}</p>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-center mt-10">
              <a href="#funding-types">
                <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-bold" data-testid="button-start-process">
                  Choose Your Funding Path
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </a>
            </div>
          </div>
        </section>

        {/* SBA Readiness Checker */}
        <section className="py-16 md:py-20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <Badge variant="outline" className="mb-4">
                <Shield className="w-3 h-3 mr-1" />
                Free Assessment
              </Badge>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">Check Your SBA Loan Readiness</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Answer 4 quick questions to see if you qualify for SBA financing — no credit check required.
              </p>
            </div>
            <div className="max-w-4xl mx-auto">
              <SBAReadinessChecker />
            </div>
          </div>
        </section>

        {/* Document Checklist & Funding Timeline */}
        <section className="py-16 md:py-20 bg-muted/20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <Badge variant="outline" className="mb-4">
                <Zap className="w-3 h-3 mr-1" />
                Preparation Tools
              </Badge>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">Prepare Before You Apply</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Use these tools to organize your documents and understand the funding timeline before applying with any of our partners.
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <DocumentChecklist />
              <FundingTimeline />
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-16 md:py-20">
          <div className="max-w-4xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 text-[#C8A661] border-[#C8A661]/40">
                <HelpCircle className="w-3 h-3 mr-1" />
                FAQ
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Frequently Asked Questions</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Everything you need to know about laundromat financing through our partner network.
              </p>
            </div>

            <div className="space-y-3">
              {FUNDING_FAQS.map((faq, i) => (
                <Card key={i} className="cursor-pointer" data-testid={`faq-item-${i}`}>
                  <CardContent className="p-0">
                    <button
                      className="w-full text-left p-5 flex items-start justify-between gap-4"
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      data-testid={`button-faq-${i}`}
                    >
                      <h3 className="font-semibold text-foreground pr-4">{faq.q}</h3>
                      <ChevronDown className={`w-5 h-5 flex-shrink-0 text-muted-foreground transition-transform ${openFaq === i ? 'rotate-180' : ''}`} />
                    </button>
                    {openFaq === i && (
                      <div className="px-5 pb-5 pt-0">
                        <p className="text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="py-16 md:py-20" style={{ background: "linear-gradient(135deg, #C8A661 0%, #b8944f 50%, #C8A661 100%)" }}>
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-[#09152B] mb-4" style={{ fontFamily: 'Bebas Neue, Impact, sans-serif' }} data-testid="text-cta-heading">
              Ready to Get Your Laundromat Funded?
            </h2>
            <p className="text-[#09152B]/80 text-lg mb-8 max-w-2xl mx-auto">
              Every funding partner is pre-vetted for the laundromat industry. Pick the right one for your situation — equipment, SBA, startup, or working capital.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <a href="#funding-types">
                <Button size="lg" className="font-bold text-base px-10" style={{ background: "#C8A661", color: "#1D3461" }} data-testid="button-cta-talk">
                  Find Your Funding
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </a>
            </div>
            <div className="flex flex-wrap justify-center gap-6 mt-8">
              {[
                { icon: Shield, text: "Pre-Vetted Partners" },
                { icon: Users, text: "Nationwide Coverage" },
                { icon: Star, text: "Every Funding Type" },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className="flex items-center gap-2 text-[#09152B]/70">
                    <Icon className="w-4 h-4" />
                    <span className="text-sm font-medium">{item.text}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Trust signals */}
        <section className="py-10 border-t border-b bg-muted/20">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="flex flex-wrap justify-center gap-8 items-center text-muted-foreground">
              {[
                { icon: Shield, text: "Authorized Dexter Distributor" },
                { icon: Clock, text: "Fast Equipment Financing" },
                { icon: Landmark, text: "SBA Loan Guidance" },
                { icon: Users, text: "Nationwide Coverage" },
                { icon: Star, text: "Full-Service Partner" },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className="flex items-center gap-2" data-testid={`trust-signal-${i}`}>
                    <Icon className="w-5 h-5 text-[#C8A661]" />
                    <span className="text-sm font-medium">{item.text}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
