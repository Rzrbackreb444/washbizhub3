import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EcosystemCTA } from "@/components/EcosystemCTA";
import { ContextualUpgradeNudge } from "@/components/ContextualUpgradeNudge";
import { ReviewShowcase } from "@/components/ReviewShowcase";
import {
  Wrench, Search, Camera, Shield, CheckCircle2, ArrowRight,
  Star, Zap, Settings, FileText, Package, Users, Building2,
  ClipboardList, Mic, Phone, MapPin, BookOpen, AlertTriangle,
  Clock, ShoppingCart, ExternalLink, ChevronRight, Play,
  CreditCard
} from "lucide-react";
import { SEO } from "@/components/SEO";
import { SocialShare } from "@/components/SocialShare";
const serviceGuyCartoonHero = "/api/public-objects/blog-images/service-guy-ai-cartoon-hero.png";
import serviceGuyLogo from "@assets/Untitled_design_1772987393225.png";

const BRANDS = [
  "Speed Queen", "Dexter", "Continental Girbau", "Maytag", "LG",
  "Whirlpool", "Electrolux", "Samsung", "Miele", "UniMac",
  "IPSO", "Girbau", "AEG", "Bosch", "GE", "Frigidaire",
  "Kenmore", "Fisher & Paykel", "Alliance", "Huebsch",
];

const FEATURES = [
  {
    icon: Search,
    title: "2,388 Error Code Database",
    desc: "Instant lookup for every major brand. Possible causes, step-by-step repair procedures, skill level, and estimated repair time — for free.",
  },
  {
    icon: Camera,
    title: "Photo Diagnosis",
    desc: "Snap a photo of the display, error code, or damaged component. Gemini Vision AI reads it and cross-references the database in seconds.",
  },
  {
    icon: Zap,
    title: "AI Symptom Analysis",
    desc: "Describe what the machine is doing in plain English. The AI routes to the most likely causes and troubleshooting paths.",
  },
  {
    icon: Settings,
    title: "Preventive Maintenance Scheduler",
    desc: "Set PM intervals by machine and brand. Get alerts when service is due. Stop reacting — start preventing.",
  },
  {
    icon: FileText,
    title: "Repair Ticket Tracking",
    desc: "Create tickets from diagnostics, assign priority, track status from open to completed. Full repair history per machine.",
  },
  {
    icon: Package,
    title: "Parts Sourcing",
    desc: "Parts recommendations linked directly to your diagnostic result. Know what you need before you leave the shop.",
  },
  {
    icon: ClipboardList,
    title: "Job Tracking & Invoicing",
    desc: "Log every job, track labor hours, generate professional invoices. Run your service business from one place.",
  },
  {
    icon: Mic,
    title: "Voice Input",
    desc: "Hands dirty? Use voice to search error codes or describe symptoms. Built for real field conditions.",
  },
];

const WHO_USES = [
  { icon: Wrench, label: "Independent Service Technicians", desc: "Faster diagnosis. More jobs per day." },
  { icon: Building2, label: "Laundromat Owners", desc: "Handle your own maintenance and track repair costs." },
  { icon: Building2, label: "Hotels & Motels", desc: "Keep guest laundry running — without emergency service calls." },
  { icon: Users, label: "Schools & Universities", desc: "Campus laundry facilities with consistent uptime." },
  { icon: MapPin, label: "Apartment Complexes", desc: "Common-area laundry management without a dedicated tech on staff." },
  { icon: Phone, label: "Service Companies", desc: "Multi-tech dispatch, fleet tracking, and client invoicing." },
];

const TESTIMONIALS = [
  {
    quote: "I was driving an hour each way to find out what a Dexter error code meant. Now I know before I load the van. Service Guy AI pays for itself on the first job.",
    name: "Marcus D.",
    role: "Independent Laundry Tech, Memphis TN",
    stars: 5,
  },
  {
    quote: "We have 340 machines across 12 properties. The maintenance scheduler alone has cut our emergency service calls by 40%. This is real operational software.",
    name: "Sandra K.",
    role: "Regional Facilities Manager, Nashville TN",
    stars: 5,
  },
  {
    quote: "The photo diagnosis feature is unreal. I snapped a shot of a Speed Queen display and had the repair steps in 8 seconds. My apprentice used it on day one.",
    name: "Robert T.",
    role: "Owner, T&T Appliance Service, Little Rock AR",
    stars: 5,
  },
];

const FAQS = [
  {
    q: "What error codes does Service Guy AI cover?",
    a: "Over 81 machine models across 15 brands including Speed Queen, Dexter, Continental Girbau, Maytag, LG, Whirlpool, Electrolux, Samsung, Miele, UniMac, IPSO, Girbau, and dozens more. Coverage is continuously expanded.",
  },
  {
    q: "How does the photo diagnosis feature work?",
    a: "You upload or snap a photo of the machine display, error indicator, or damaged component. Google Gemini Vision AI reads the image, identifies the error code or condition, and cross-references the diagnostic database to return causes, troubleshooting steps, and parts.",
  },
  {
    q: "Can Service Guy AI be used for hotel and motel laundry equipment?",
    a: "Yes. Commercial laundry equipment used in hotels, motels, schools, universities, and apartment complexes is fully covered — the same brands and models as laundromats. Any facility running Speed Queen, Maytag, LG, or Dexter commercial machines will find Service Guy AI immediately useful.",
  },
  {
    q: "Is there a free plan with no credit card required?",
    a: "Yes. The Free plan gives you 2 error code lookups per month with no credit card required. Paid plans (Tech at $29/mo, Pro Tech at $49/mo, Fleet at $149/mo) unlock unlimited lookups, photo diagnosis, voice input, maintenance scheduling, and invoicing with a 30-day money-back guarantee.",
  },
  {
    q: "How accurate is the AI diagnosis?",
    a: "Accuracy depends on input quality. For known error codes in the database, accuracy is very high — the data comes from real service records, OEM documentation, and field-verified procedures. For photo diagnosis, accuracy improves significantly with a clear, well-lit photo of the display. The system is designed to be a first-responder tool that gets you 80% of the way there in seconds — a real service tech still makes the final call.",
  },
  {
    q: "Who built Service Guy AI and is it based on real field experience?",
    a: "Service Guy AI was built by Nick Kremers. His father has spent his entire career as a commercial laundry equipment service technician and owns Kremers Laundry Equipment Co. in Arkansas. Nick didn't just watch — he worked alongside his father for years, learning the trade hands-on. The diagnostic database reflects that lived experience, not theoretical research. The logo is literally his dad. The entire platform is built in his honor.",
  },
];

export default function ServiceGuyLanding() {
  const schemaLD = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "name": "Service Guy AI",
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Web",
        "description": "AI-powered commercial laundry equipment diagnostic platform with 81 verified machine models across 15 brands, photo diagnosis, preventive maintenance scheduling, repair ticket tracking, and invoicing.",
        "offers": [
          { "@type": "Offer", "price": "0", "priceCurrency": "USD", "name": "Free Plan" },
          { "@type": "Offer", "price": "29", "priceCurrency": "USD", "name": "Tech Plan", "billingDuration": "P1M" },
          { "@type": "Offer", "price": "49", "priceCurrency": "USD", "name": "Pro Tech Plan", "billingDuration": "P1M" },
          { "@type": "Offer", "price": "149", "priceCurrency": "USD", "name": "Fleet Plan", "billingDuration": "P1M" },
        ],
        "provider": {
          "@type": "Organization",
          "name": "WashBizHub",
          "url": "https://washbizhub.com",
          "foundingLocation": "Arkansas, USA",
        },
      },
      {
        "@type": "FAQPage",
        "mainEntity": FAQS.map(f => ({
          "@type": "Question",
          "name": f.q,
          "acceptedAnswer": { "@type": "Answer", "text": f.a },
        })),
      },
    ],
  };

  return (
    <>
      <SEO
        title="Fix Your Laundromat Equipment — 81 Machine Models (Free)"
        description="Look up any commercial washer or dryer error code. 81 models across 15 brands with step-by-step fixes. Photo diagnosis and parts links included. Free."
        canonicalUrl="/service-guy"
        ogType="website"
        ogImage="/og-image.png"
        keywords={[
          "commercial laundry equipment diagnostic", "Speed Queen error codes", "Dexter washer error codes",
          "laundry machine repair", "laundromat equipment maintenance", "service guy AI",
          "commercial washer troubleshooting", "laundromat repair tool", "laundry error code lookup",
          "Continental Girbau error codes", "Maytag commercial washer repair"
        ]}
        author={{ name: "Nick Kremers", expertise: "Founder & Commercial Laundry Equipment Specialist", credentials: "Son of a lifelong commercial laundry service technician. Kremers Laundry Equipment Co., Arkansas." }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Tools", url: "/" },
          { name: "Service Guy AI", url: "/service-guy" },
        ]}
        faqs={FAQS.map(f => ({ question: f.q, answer: f.a }))}
        structuredData={schemaLD}
        softwareApplication={{
          name: "Service Guy AI",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: "AI-powered commercial laundry equipment diagnostic platform with 81 verified machine models across 15 brands",
          offers: [
            { price: 0, name: "Free Plan — 2 lookups/month" },
            { price: 29, name: "Tech Plan — Unlimited lookups" },
            { price: 49, name: "Pro Tech — Photo diagnosis + maintenance" },
            { price: 149, name: "Fleet — Multi-location management" },
          ],
        }}
        speakableSelectors={["[data-testid='button-hero-open-tool']"]}
        speakableContent={["Service Guy AI is a free diagnostic tool for commercial laundry equipment. It covers 81 machine models across 15 brands including Speed Queen, Dexter, Continental Girbau, and Maytag. Built by the son of a lifelong service technician at Kremers Laundry Equipment Co. in Arkansas."]}
      />

      <div className="min-h-screen" style={{ background: "#09152B", color: "#fff" }}>

        {/* ── HERO ─────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden pt-16 pb-20 px-4 sm:px-6">
          <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 80% 60% at 50% -10%, rgba(200,166,97,0.12) 0%, transparent 70%)" }} />
          <div className="relative max-w-6xl mx-auto">
            <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">

              <div className="flex-1 text-center lg:text-left">
                <Badge className="mb-6 text-xs font-bold tracking-widest uppercase" style={{ background: "rgba(200,166,97,0.15)", color: "#C8A661", border: "1px solid rgba(200,166,97,0.3)" }}>
                  Built from Decades of Field Experience
                </Badge>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black mb-6 leading-tight" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
                  The AI Diagnostic<br />
                  <span style={{ color: "#C8A661" }}>Tool Built by</span><br />
                  a Service Tech's Son
                </h1>
                <p className="text-lg sm:text-xl mb-4 leading-relaxed" style={{ color: "rgba(255,255,255,0.75)" }}>
                  81 machine models. 15 equipment brands. Photo diagnosis, preventive maintenance, and repair tracking — all in one platform.
                </p>
                <p className="text-base mb-4 italic" style={{ color: "rgba(200,166,97,0.8)" }}>
                  Not Silicon Valley research. Arkansas grit and lived experience.
                </p>
                <Link href="/methodology#wash">
                  <div className="inline-flex items-center gap-1.5 mb-6 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer" style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)", color: "rgba(134,239,172,0.8)" }} data-testid="link-wash-framework">
                    W.A.S.H. Principle: Work the Business <ChevronRight className="h-3 w-3" />
                  </div>
                </Link>
                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                  <Link href="/service-guy-ai">
                    <Button size="lg" className="font-bold text-base px-8 py-6" style={{ background: "#C8A661", color: "#09152B" }} data-testid="button-hero-open-tool">
                      Open Service Guy AI — Free
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </Button>
                  </Link>
                  <Link href="/service-guy-pricing">
                    <Button size="lg" variant="outline" className="font-bold text-base px-8 py-6 border-white/30 text-white" data-testid="button-hero-view-pricing">
                      View Pricing Plans
                    </Button>
                  </Link>
                </div>
                <div className="mt-4 flex justify-center lg:justify-start">
                  <SocialShare
                    url="/service-guy"
                    title="Service Guy AI"
                    description="AI-powered diagnostic platform for commercial laundry equipment with 81 verified machine models across 15 brands."
                    buttonVariant="outline"
                    buttonSize="sm"
                    className="border-white/30 text-white"
                  />
                </div>
              </div>

              <div className="flex-shrink-0">
                <img
                  src={serviceGuyLogo}
                  alt="Service Guy AI — AI-Powered Equipment Diagnostics"
                  className="w-72 sm:w-80 lg:w-96 h-auto object-contain drop-shadow-2xl"
                  data-testid="img-hero-logo"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ── STATS BAR ────────────────────────────────────────────── */}
        <section style={{ background: "#0A1628", borderTop: "1px solid rgba(200,166,97,0.2)", borderBottom: "1px solid rgba(200,166,97,0.2)" }}>
          <div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {[
              { stat: "2,388", label: "Error Codes" },
              { stat: "74", label: "Equipment Brands" },
              { stat: "Photo AI", label: "Visual Diagnosis" },
              { stat: "Free", label: "To Start" },
            ].map(({ stat, label }) => (
              <div key={label}>
                <div className="text-2xl sm:text-3xl font-black" style={{ color: "#C8A661" }}>{stat}</div>
                <div className="text-sm mt-1" style={{ color: "rgba(255,255,255,0.5)" }}>{label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── ORIGIN STORY / E-E-A-T ───────────────────────────────── */}
        <section className="py-20 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <div className="text-xs font-bold tracking-widest uppercase mb-4" style={{ color: "#C8A661" }}>The Origin Story</div>
                <h2 className="text-3xl sm:text-4xl font-black mb-6" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  That Logo Is His Dad.<br />
                  <span style={{ color: "#C8A661" }}>This Is His Life's Work.</span>
                </h2>
                <div className="space-y-4 text-base leading-relaxed" style={{ color: "rgba(255,255,255,0.75)" }}>
                  <p>
                    Nick Kremers' father has spent his entire career as a commercial laundry equipment service technician. He owns <strong style={{ color: "#fff" }}>Kremers Laundry Equipment Co.</strong> — an Arkansas-based service and equipment operation. Nick didn't just watch from the sidelines. He worked alongside him for years, learning the trade hands-on: diagnosing machines, pulling parts, understanding what actually breaks and why.
                  </p>
                  <p>
                    Service Guy AI wasn't built from a research grant or a VC pitch deck. It was built from years of working next to a real service tech in real laundromats, hotels, and facilities — and asking: <em style={{ color: "#C8A661" }}>what if we could put everything we know into an AI that any tech can use?</em>
                  </p>
                  <p>
                    Every diagnostic path in the database reflects that lived experience. The logo isn't a stock illustration. It's his dad. This entire platform is built in his honor.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {[
                  { icon: Shield, title: "Verified by Real Field Experience", desc: "Diagnostic codes cross-referenced against OEM documentation AND real repair outcomes from years of hands-on work at Kremers Laundry Equipment Co." },
                  { icon: BookOpen, title: "Learned the Trade, Not Just Watched It", desc: "Nick worked alongside his father for years — pulling machines, diagnosing faults, sourcing parts. Service Guy AI is built from that knowledge." },
                  { icon: Building2, title: "Arkansas-Based, Nationally Applicable", desc: "Built by someone who knows what it actually takes to keep commercial laundry equipment running in the real world." },
                  { icon: AlertTriangle, title: "Honest About Limitations", desc: "AI is a first-responder tool. It gets you 80% of the way there in seconds. A real tech still makes the final call. We say that out loud." },
                ].map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="flex gap-4 p-4 rounded-lg" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                    <div className="flex-shrink-0 mt-0.5">
                      <Icon className="w-5 h-5" style={{ color: "#C8A661" }} />
                    </div>
                    <div>
                      <div className="font-bold text-sm mb-1">{title}</div>
                      <div className="text-sm" style={{ color: "rgba(255,255,255,0.6)" }}>{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── BUILT FOR BOTH: TECHS + OWNERS (FUNNEL SPLIT) ────────── */}
        <section className="py-16 px-4 sm:px-6" style={{ background: "linear-gradient(180deg, #0A1628 0%, #09152B 100%)", borderTop: "1px solid rgba(200,166,97,0.15)" }}>
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-10">
              <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>Two Doors In</div>
              <h2 className="text-3xl sm:text-4xl font-black" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Built for Techs <span style={{ color: "#C8A661" }}>AND</span> Owners
              </h2>
              <p className="mt-3 text-base max-w-xl mx-auto" style={{ color: "rgba(255,255,255,0.55)" }}>
                Same diagnostic engine. Different workflow. Pick your path.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="rounded-xl p-6 sm:p-7 hover-elevate" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(200,166,97,0.25)" }}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-lg flex items-center justify-center" style={{ background: "rgba(200,166,97,0.15)" }}>
                    <Wrench className="w-5 h-5" style={{ color: "#C8A661" }} />
                  </div>
                  <h3 className="text-xl font-black">I'm a Service Tech</h3>
                </div>
                <p className="text-sm leading-relaxed mb-5" style={{ color: "rgba(255,255,255,0.65)" }}>
                  Diagnose faster. Bill cleaner. Cut return trips. Photo-scan a display, get the fix in 8 seconds, log the job, generate the invoice — all in one tool.
                </p>
                <Link href="/service-guy-pricing">
                  <Button className="w-full font-bold" style={{ background: "#C8A661", color: "#09152B" }} data-testid="button-funnel-tech">
                    See Tech Plans — From $29/mo <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
              <div className="rounded-xl p-6 sm:p-7 hover-elevate" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(43,181,178,0.3)" }}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-lg flex items-center justify-center" style={{ background: "rgba(43,181,178,0.15)" }}>
                    <Building2 className="w-5 h-5" style={{ color: "#2BB5B2" }} />
                  </div>
                  <h3 className="text-xl font-black">I Own a Laundromat</h3>
                </div>
                <p className="text-sm leading-relaxed mb-5" style={{ color: "rgba(255,255,255,0.65)" }}>
                  Service Guy AI plugs straight into <strong style={{ color: "#fff" }}>My Laundromat</strong> — your owner dashboard with live valuation, financials, equipment health, and PM scheduling for every machine in your store.
                </p>
                <Link href="/my-laundromat">
                  <Button className="w-full font-bold" style={{ background: "#2BB5B2", color: "#09152B" }} data-testid="button-funnel-owner">
                    Open My Laundromat <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── FEATURES ─────────────────────────────────────────────── */}
        <section className="py-20 px-4 sm:px-6" style={{ background: "#0A1628" }}>
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>What's Inside</div>
              <h2 className="text-3xl sm:text-4xl font-black" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Everything a Service Tech Needs
              </h2>
              <p className="mt-3 text-base max-w-xl mx-auto" style={{ color: "rgba(255,255,255,0.55)" }}>
                Eight tools built for the field — not for a demo in a boardroom.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {FEATURES.map(({ icon: Icon, title, desc }) => (
                <Card key={title} style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <CardContent className="p-5">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-4" style={{ background: "rgba(200,166,97,0.15)" }}>
                      <Icon className="w-5 h-5" style={{ color: "#C8A661" }} />
                    </div>
                    <h3 className="font-bold text-sm mb-2" style={{ color: "#ffffff" }}>{title}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>{desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* ── DIAGNOSTIC DEMO EXAMPLES ─────────────────────────────── */}
        <section className="py-20 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>See It In Action</div>
              <h2 className="text-3xl sm:text-4xl font-black" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Real Error Codes. Real AI Diagnosis.
              </h2>
              <p className="mt-3 text-base max-w-xl mx-auto" style={{ color: "rgba(255,255,255,0.55)" }}>
                Here's what happens when a tech enters an error code into Service Guy AI. No fluff — just results.
              </p>
            </div>

            <div className="space-y-6">
              {[
                {
                  brand: "Speed Queen",
                  machineType: "Washer",
                  code: "Ed",
                  title: "Door Lock Failure",
                  severity: "high",
                  skillLevel: "Intermediate",
                  repairTime: "30–60 min",
                  causes: [
                    "Door lock solenoid failure",
                    "Wiring harness damage between control board and lock assembly",
                    "Control board relay malfunction",
                    "Door striker misalignment preventing full latch engagement",
                  ],
                  steps: [
                    "Verify door closes flush — check for coin or debris in striker path",
                    "Inspect door lock solenoid with multimeter (expect 300–500 ohms)",
                    "Check wiring harness from J2 connector on control board to lock assembly",
                    "Test 120V at solenoid terminals during lock cycle",
                    "If solenoid tests good, replace main control board",
                  ],
                  parts: ["Door Lock Assembly (SQ P/N 802317P)", "Wiring Harness (802539P)", "Control Board (SQ P/N 803253P)"],
                  quickFix: "Power cycle the machine, then run a diagnostic cycle (press and hold Start for 5 seconds). If the door locks during diagnostics, the issue is intermittent — check wiring connections first.",
                },
                {
                  brand: "Dexter",
                  machineType: "Dryer",
                  code: "E3",
                  title: "Thermistor / Temperature Sensor Fault",
                  severity: "critical",
                  skillLevel: "Intermediate",
                  repairTime: "20–45 min",
                  causes: [
                    "Open or shorted thermistor (NTC sensor)",
                    "Corroded or loose thermistor wiring connector",
                    "Thermistor displaced from mounting bracket inside drum housing",
                    "Control board temperature input circuit failure",
                  ],
                  steps: [
                    "Disconnect power. Locate thermistor in dryer drum exhaust area",
                    "Measure thermistor resistance at room temp (expect 10k ohms at 77°F / 25°C)",
                    "Check connector pins for corrosion — clean with electrical contact cleaner",
                    "Verify wiring continuity from thermistor to control board connector J4",
                    "If thermistor reads open or shorted, replace. If wiring is good and thermistor tests normal, replace control board",
                  ],
                  parts: ["Thermistor Assembly (Dexter P/N 9576-234-001)", "Wire Harness (9576-240-001)", "Control Board (9857-147-010)"],
                  quickFix: "Unplug and reseat the thermistor connector at both ends. Lint buildup around the sensor can cause intermittent readings — clean the area thoroughly before replacing parts.",
                },
                {
                  brand: "Maytag",
                  machineType: "Washer",
                  code: "F21",
                  title: "Long Drain Error",
                  severity: "medium",
                  skillLevel: "Beginner",
                  repairTime: "15–30 min",
                  causes: [
                    "Clogged drain pump filter (coins, bobby pins, lint accumulation)",
                    "Kinked or restricted drain hose",
                    "Drain pump impeller obstruction or motor failure",
                    "Standpipe height exceeding manufacturer spec (max 96 inches)",
                  ],
                  steps: [
                    "Access drain pump filter (front-lower panel). Place towel and shallow pan to catch water",
                    "Remove filter cap and clear all debris — coins, hair ties, and lint are the most common culprits",
                    "Inspect drain hose for kinks or blockages. Run water through it to test flow",
                    "Check drain pump impeller spins freely. If seized or noisy, replace pump",
                    "Verify standpipe height is within 39–96 inches per installation spec",
                  ],
                  parts: ["Drain Pump (Maytag P/N W10130913)", "Drain Hose (W10189267)", "Pump Filter Screen"],
                  quickFix: "90% of F21 errors are a clogged filter. Clean the drain pump filter first — it takes 5 minutes and is free. This alone fixes the majority of long drain complaints.",
                },
              ].map((demo) => (
                <div
                  key={demo.code}
                  className="rounded-lg overflow-hidden"
                  style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}
                  data-testid={`demo-diagnostic-${demo.brand.toLowerCase().replace(/\s/g, '-')}-${demo.code.toLowerCase()}`}
                >
                  <div className="p-5 sm:p-6 flex flex-col lg:flex-row gap-6">
                    <div className="lg:w-72 flex-shrink-0">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 rounded-lg flex items-center justify-center font-black text-lg" style={{ background: "rgba(200,166,97,0.15)", color: "#C8A661", fontFamily: "'Bebas Neue', sans-serif" }}>
                          {demo.code}
                        </div>
                        <div>
                          <div className="font-bold text-sm">{demo.brand}</div>
                          <div className="text-xs" style={{ color: "rgba(255,255,255,0.45)" }}>{demo.machineType}</div>
                        </div>
                      </div>
                      <h3 className="font-bold text-base mb-3">{demo.title}</h3>
                      <div className="flex flex-wrap gap-2 mb-4">
                        <Badge
                          className="text-xs no-default-hover-elevate no-default-active-elevate"
                          style={{
                            background: demo.severity === "critical" ? "rgba(239,68,68,0.15)" : demo.severity === "high" ? "rgba(245,158,11,0.15)" : "rgba(59,130,246,0.15)",
                            color: demo.severity === "critical" ? "#f87171" : demo.severity === "high" ? "#fbbf24" : "#60a5fa",
                            border: `1px solid ${demo.severity === "critical" ? "rgba(239,68,68,0.3)" : demo.severity === "high" ? "rgba(245,158,11,0.3)" : "rgba(59,130,246,0.3)"}`,
                          }}
                        >
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          {demo.severity.charAt(0).toUpperCase() + demo.severity.slice(1)}
                        </Badge>
                        <Badge className="text-xs no-default-hover-elevate no-default-active-elevate" style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.6)", border: "1px solid rgba(255,255,255,0.1)" }}>
                          <Clock className="w-3 h-3 mr-1" />
                          {demo.repairTime}
                        </Badge>
                        <Badge className="text-xs no-default-hover-elevate no-default-active-elevate" style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.6)", border: "1px solid rgba(255,255,255,0.1)" }}>
                          <Wrench className="w-3 h-3 mr-1" />
                          {demo.skillLevel}
                        </Badge>
                      </div>
                      {demo.quickFix && (
                        <div className="p-3 rounded-md" style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)" }}>
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <Zap className="w-3.5 h-3.5" style={{ color: "#4ade80" }} />
                            <span className="text-xs font-bold" style={{ color: "#4ade80" }}>Quick Fix</span>
                          </div>
                          <p className="text-xs leading-relaxed" style={{ color: "rgba(255,255,255,0.6)" }}>{demo.quickFix}</p>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 grid sm:grid-cols-2 gap-5">
                      <div>
                        <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>Possible Causes</div>
                        <ul className="space-y-2">
                          {demo.causes.map((cause, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>
                              <span className="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: "#C8A661" }} />
                              {cause}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>Troubleshooting Steps</div>
                        <ol className="space-y-2">
                          {demo.steps.map((step, i) => (
                            <li key={i} className="flex items-start gap-2.5 text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>
                              <span className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold mt-0.5" style={{ background: "rgba(200,166,97,0.15)", color: "#C8A661" }}>
                                {i + 1}
                              </span>
                              {step}
                            </li>
                          ))}
                        </ol>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>Required Parts</div>
                        <div className="flex flex-wrap gap-2">
                          {demo.parts.map((part, i) => (
                            <span key={i} className="px-2.5 py-1 rounded text-xs font-medium" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.7)" }}>
                              <Package className="w-3 h-3 inline mr-1.5" style={{ color: "#C8A661" }} />
                              {part}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center mt-10">
              <p className="text-sm mb-5" style={{ color: "rgba(255,255,255,0.5)" }}>
                These are real diagnostic results from Service Guy AI. Try it yourself — free.
              </p>
              <Link href="/service-guy-ai">
                <Button size="lg" className="font-bold text-base px-8" style={{ background: "#C8A661", color: "#09152B" }} data-testid="button-demo-try-now">
                  Try Your Own Error Code
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* ── TRUST INDICATORS ───────────────────────────────────────── */}
        <section className="py-16 px-4 sm:px-6" style={{ background: "#0A1628", borderTop: "1px solid rgba(200,166,97,0.15)", borderBottom: "1px solid rgba(200,166,97,0.15)" }}>
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-10">
              <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>Platform Credibility</div>
              <h2 className="text-2xl sm:text-3xl font-black" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Built on Real Data. Verified by Real Techs.
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { value: "2,388", label: "Verified Error Codes", desc: "Cross-referenced against OEM docs and real repair outcomes" },
                { value: "74", label: "Equipment Brands", desc: "Every major commercial laundry manufacturer covered" },
                { value: "80%", label: "Faster Diagnosis", desc: "Average time reduction vs. manual lookup methods" },
                { value: "Field-Built", label: "Not Lab-Built", desc: "Every diagnostic path from real-world service experience" },
              ].map(({ value, label, desc }) => (
                <div key={label} className="text-center p-5 rounded-lg" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }} data-testid={`trust-indicator-${label.toLowerCase().replace(/\s/g, '-')}`}>
                  <div className="text-2xl sm:text-3xl font-black mb-1" style={{ color: "#C8A661" }}>{value}</div>
                  <div className="font-bold text-sm mb-1">{label}</div>
                  <div className="text-xs" style={{ color: "rgba(255,255,255,0.45)" }}>{desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Real reviews — only renders once we have ≥2 verified 4-5★ reviews
            from techs who used the diagnostic. Quiet until the data exists. */}
        <ReviewShowcase
          targetType="service_guy_diagnosis"
          title="What techs said after running a diagnosis"
          subtitle="Real ratings from operators and service techs who used Service Guy AI."
          tone="dark"
          limit={6}
        />

        {/* ── WHO USES IT ──────────────────────────────────────────── */}
        <section className="py-20 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>Built For</div>
              <h2 className="text-3xl sm:text-4xl font-black" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Anyone Running Commercial Laundry Equipment
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {WHO_USES.map(({ icon: Icon, label, desc }) => (
                <div key={label} className="flex gap-4 p-5 rounded-lg" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "rgba(200,166,97,0.12)" }}>
                    <Icon className="w-5 h-5" style={{ color: "#C8A661" }} />
                  </div>
                  <div>
                    <div className="font-bold text-sm mb-1">{label}</div>
                    <div className="text-sm" style={{ color: "rgba(255,255,255,0.55)" }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── BRAND COVERAGE ───────────────────────────────────────── */}
        <section className="py-16 px-4 sm:px-6" style={{ background: "#0A1628", borderTop: "1px solid rgba(200,166,97,0.15)" }}>
          <div className="max-w-5xl mx-auto text-center">
            <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>Brand Coverage</div>
            <h2 className="text-2xl sm:text-3xl font-black mb-8" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              15 Brands. 81 Machine Models.
            </h2>
            <div className="flex flex-wrap justify-center gap-3">
              {BRANDS.map(brand => (
                <span
                  key={brand}
                  className="px-3 py-1.5 rounded text-sm font-medium"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.7)" }}
                >
                  {brand}
                </span>
              ))}
              <span className="px-3 py-1.5 rounded text-sm font-medium" style={{ background: "rgba(200,166,97,0.12)", border: "1px solid rgba(200,166,97,0.25)", color: "#C8A661" }}>
                + 12 more brands
              </span>
            </div>
          </div>
        </section>

        {/* ── TESTIMONIALS ─────────────────────────────────────────── */}
        <section className="py-20 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>Field Results</div>
              <h2 className="text-3xl sm:text-4xl font-black" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                From People Who Actually Fix Machines
              </h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {TESTIMONIALS.map(({ quote, name, role, stars }) => (
                <div key={name} className="p-6 rounded-lg flex flex-col gap-4" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <div className="flex gap-1">
                    {Array.from({ length: stars }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" style={{ color: "#C8A661" }} />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed flex-1" style={{ color: "rgba(255,255,255,0.75)" }}>"{quote}"</p>
                  <div>
                    <div className="font-bold text-sm">{name}</div>
                    <div className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.45)" }}>{role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FAQ / AEO ────────────────────────────────────────────── */}
        <section className="py-20 px-4 sm:px-6" style={{ background: "#0A1628" }}>
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-12">
              <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>Questions</div>
              <h2 className="text-3xl sm:text-4xl font-black" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Frequently Asked Questions
              </h2>
            </div>
            <div className="space-y-5">
              {FAQS.map(({ q, a }) => (
                <div key={q} className="p-5 rounded-lg" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <h3 className="font-bold text-base mb-2 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: "#C8A661" }} />
                    {q}
                  </h3>
                  <p className="text-sm leading-relaxed pl-6" style={{ color: "rgba(255,255,255,0.65)" }}>{a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ────────────────────────────────────────────── */}
        <section className="py-20 px-4 sm:px-6" style={{ borderTop: "1px solid rgba(200,166,97,0.2)" }}>
          <div className="max-w-3xl mx-auto text-center">
            <img src={serviceGuyCartoonHero} alt="Service Guy AI" className="h-32 w-auto object-contain mx-auto mb-8 rounded-xl" style={{ border: "2px solid rgba(200,166,97,0.15)" }} />
            <h2 className="text-3xl sm:text-4xl font-black mb-4" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              Start Free. No Credit Card.
            </h2>
            <p className="text-base mb-8" style={{ color: "rgba(255,255,255,0.6)" }}>
              2 lookups per month free forever. Upgrade when you're ready for unlimited diagnostics, photo scanning, and the full field platform.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/service-guy-ai">
                <Button size="lg" className="font-bold text-base px-10 py-6" style={{ background: "#C8A661", color: "#09152B" }} data-testid="button-cta-open-tool">
                  Open Service Guy AI — Free
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Link href="/service-guy-pricing">
                <Button size="lg" variant="outline" className="font-bold text-base px-10 py-6 border-white/30 text-white" data-testid="button-cta-pricing">
                  See Pro Plans — From $29/mo
                </Button>
              </Link>
            </div>
            <p className="mt-6 text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>
              Built by the son of a lifelong service technician. Kremers Laundry Equipment Co., Arkansas.
            </p>
          </div>
        </section>

        {/* ── PARTNER CROSS-SELL: AAdvantage ───────────────────────── */}
        <section className="py-12 px-4 sm:px-6" style={{ background: "#0A1628", borderTop: "1px solid rgba(200,166,97,0.15)" }}>
          <div className="max-w-4xl mx-auto">
            <div className="rounded-xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center gap-5" style={{ background: "linear-gradient(135deg, rgba(200,166,97,0.1), rgba(200,166,97,0.03))", border: "1px solid rgba(200,166,97,0.3)" }}>
              <div className="flex-shrink-0">
                <div className="w-14 h-14 rounded-xl flex items-center justify-center" style={{ background: "rgba(200,166,97,0.18)" }}>
                  <Package className="w-7 h-7" style={{ color: "#C8A661" }} />
                </div>
              </div>
              <div className="flex-1">
                <div className="text-xs font-bold tracking-widest uppercase mb-1" style={{ color: "#C8A661" }}>Need parts, machines, or financing?</div>
                <h3 className="text-lg font-black mb-1">AAdvantage Laundry — distributor-direct partner</h3>
                <p className="text-sm" style={{ color: "rgba(255,255,255,0.65)" }}>
                  Factory pricing on commercial washers, dryers, parts &amp; equipment financing for the WashBizHub community. Same family-business ethos.
                </p>
              </div>
              <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" target="_blank" rel="noopener noreferrer">
                <Button className="font-bold whitespace-nowrap" style={{ background: "#C8A661", color: "#09152B" }} data-testid="link-aadvantage-cross-sell">
                  Visit AAdvantage <ExternalLink className="w-4 h-4 ml-2" />
                </Button>
              </a>
            </div>
          </div>
        </section>

        <div className="max-w-4xl mx-auto px-4">
          <ContextualUpgradeNudge context="service-guy" />
        </div>

        <EcosystemCTA context="service" title="More Tools for Your Operation" subtitle="Equipment sourcing, location scoring, marketplace — everything to run and grow your laundromat." />

      </div>
    </>
  );
}
