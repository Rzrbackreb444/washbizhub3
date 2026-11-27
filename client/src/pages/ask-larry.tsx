import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Award,
  Building2,
  Calendar,
  Hammer,
  MapPin,
  MessageSquare,
  ArrowRight,
  Wrench,
  Users,
  TrendingUp,
} from "lucide-react";

const COPPER = "#B87333";
const BRONZE = "#C8A661";
const STEEL = "#2A2F35";
const INK = "#08090A";

export default function AskLarryLegacyProfile() {
  const baseUrl =
    typeof window !== "undefined" ? window.location.origin : "https://washbizhub.com";

  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Larry Larsen",
    givenName: "Larry",
    familyName: "Larsen",
    jobTitle: "Laundromat Industry Veteran & WashBizHub Senior Advisor",
    description:
      "Larry Larsen is a 45+ year laundromat industry veteran who has personally developed, built, sold, and consulted on 130+ laundromat stores across the United States. Senior advisor to WashBizHub buyers, owners, and brokers.",
    url: `${baseUrl}/ask-larry`,
    knowsAbout: [
      "Laundromat site selection",
      "Laundromat construction & buildout",
      "Commercial laundry equipment",
      "Laundromat acquisition due diligence",
      "Laundromat valuation",
      "SBA financing for laundromats",
      "Laundromat operations management",
      "Wash-dry-fold business models",
      "Laundromat brokerage",
    ],
    award: [
      "45+ years in the laundromat industry",
      "130+ laundromat stores developed",
      "Senior Advisor: WashBizHub",
    ],
    worksFor: { "@type": "Organization", "name": "WashBizHub", "url": baseUrl },
  };

  const milestones = [
    {
      icon: Hammer,
      year: "1979 → present",
      label: "45+ Years In",
      desc:
        "Started in laundromats when Speed Queen still ran on quarters and a wrench. Forty-five years later he's still on the floor — only now the wrench is a spreadsheet and the quarter is a credit card processor.",
    },
    {
      icon: Building2,
      year: "130+ Stores",
      label: "Built. Sold. Saved.",
      desc:
        "Personally scoped, built, brokered, or rescued more than one hundred and thirty laundromat locations. Every one of them taught him something the next deal needed to know.",
    },
    {
      icon: MapPin,
      year: "Coast to Coast",
      label: "Every Market Type",
      desc:
        "Coin-only neighborhood mats. Card-system flagships. Wash-dry-fold dominators. Hospitality plants. Hybrid laundromats with attached cafés. He's underwritten and operated all of them.",
    },
    {
      icon: Wrench,
      year: "Equipment Whisperer",
      label: "Dexter · Continental · Speed Queen · Huebsch · Wascomat",
      desc:
        "Knows which machine survives a hard-water market, which one eats a buyer's CapEx alive, and which manufacturer's service network actually answers the phone at 2am.",
    },
  ];

  const expertise = [
    "Site Selection & Demographic Analysis",
    "Construction & Buildout Management",
    "Equipment Specification & Procurement",
    "Acquisition Due Diligence",
    "Valuation & Multiples",
    "SBA 7(a) Loan Packaging",
    "Lease Negotiation",
    "Operations & Labor Modeling",
    "Wash-Dry-Fold Pricing",
    "Distressed Asset Turnaround",
    "Broker Relationships",
    "Exit Planning & Sale Prep",
  ];

  return (
    <>
      <SEO
        title="Larry Larsen — 45+ Years, 130+ Stores | Laundromat Legacy Profile"
        description="Larry Larsen built and consulted on 130+ laundromat stores in 45 years. Senior advisor to WashBizHub buyers, owners, and brokers. Read his legacy profile."
        canonicalUrl="/ask-larry"
        ogType="profile"
        keywords={[
          "Larry Larsen laundromat",
          "Larry Larsen consultant",
          "laundromat industry veteran",
          "laundromat developer 130 stores",
          "WashBizHub senior advisor",
          "laundromat consulting expert",
        ]}
        structuredData={[personSchema]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Larry Larsen", url: "/ask-larry" },
        ]}
      />

      <div
        className="min-h-screen"
        style={{ background: `linear-gradient(180deg, ${INK} 0%, ${STEEL} 100%)` }}
      >
        {/* Hero — industrial copper rivet header */}
        <section
          className="relative px-6 py-16 border-b-4"
          style={{
            borderColor: COPPER,
            backgroundImage: `repeating-linear-gradient(45deg, transparent 0 12px, rgba(184,115,51,0.04) 12px 13px)`,
          }}
          data-testid="section-hero"
        >
          <div className="max-w-5xl mx-auto">
            <Badge
              className="mb-5 px-3 py-1.5 text-xs uppercase tracking-widest font-bold"
              style={{
                backgroundColor: `${COPPER}20`,
                color: BRONZE,
                border: `1px solid ${COPPER}`,
              }}
            >
              <Award className="w-3.5 h-3.5 mr-1.5" /> Senior Advisor · WashBizHub
            </Badge>
            <h1
              className="text-5xl md:text-7xl font-black text-white mb-4 leading-none"
              style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}
              data-testid="text-page-heading"
            >
              LARRY <span style={{ color: BRONZE }}>LARSEN</span>
            </h1>
            <p
              className="text-2xl md:text-3xl font-bold mb-6"
              style={{ color: COPPER, fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.05em" }}
            >
              45+ YEARS · 130+ STORES · ZERO BULLSHIT
            </p>
            <p className="text-white/80 text-lg max-w-3xl leading-relaxed">
              Some operators have read about laundromats. Larry Larsen has{" "}
              <span style={{ color: BRONZE }} className="font-semibold">built them</span>,{" "}
              <span style={{ color: BRONZE }} className="font-semibold">brokered them</span>,{" "}
              <span style={{ color: BRONZE }} className="font-semibold">turned them around</span>, and{" "}
              <span style={{ color: BRONZE }} className="font-semibold">walked away from the bad ones</span>{" "}
              for nearly half a century. When WashBizHub members need the answer that only comes from
              standing in 130 different mechanical rooms — Larry is who picks up the phone.
            </p>
          </div>
        </section>

        {/* Stat strip — riveted plate aesthetic */}
        <section className="px-6 py-12 border-b" style={{ borderColor: `${COPPER}40` }}>
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { num: "45+", label: "Years In The Industry", icon: Calendar },
              { num: "130+", label: "Stores Developed", icon: Building2 },
              { num: "1,000s", label: "Operators Coached", icon: Users },
            ].map((s) => (
              <Card
                key={s.label}
                className="border-2"
                style={{
                  backgroundColor: `${INK}cc`,
                  borderColor: `${COPPER}60`,
                  borderRadius: "4px",
                }}
                data-testid={`card-stat-${s.label.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <CardContent className="p-6 text-center">
                  <s.icon className="w-7 h-7 mx-auto mb-3" style={{ color: COPPER }} />
                  <div
                    className="text-5xl font-black mb-1"
                    style={{ color: BRONZE, fontFamily: "'Bebas Neue', sans-serif" }}
                  >
                    {s.num}
                  </div>
                  <div className="text-xs uppercase tracking-widest text-white/60">
                    {s.label}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* The Legacy timeline */}
        <section className="px-6 py-16">
          <div className="max-w-5xl mx-auto">
            <div className="mb-10">
              <Badge
                variant="outline"
                className="mb-3 uppercase tracking-widest text-xs"
                style={{ borderColor: COPPER, color: BRONZE }}
              >
                The Legacy
              </Badge>
              <h2
                className="text-4xl md:text-5xl font-black text-white"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                FORTY-FIVE YEARS OF FIELD WORK
              </h2>
            </div>
            <div className="space-y-4">
              {milestones.map((m) => (
                <Card
                  key={m.label}
                  className="border-l-4 border-r-0 border-t-0 border-b-0"
                  style={{
                    backgroundColor: `${STEEL}cc`,
                    borderLeftColor: COPPER,
                    borderRadius: "0",
                  }}
                  data-testid={`card-milestone-${m.label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
                >
                  <CardContent className="p-6 flex gap-5">
                    <div
                      className="shrink-0 w-12 h-12 rounded-sm flex items-center justify-center"
                      style={{ backgroundColor: `${COPPER}20`, border: `1px solid ${COPPER}` }}
                    >
                      <m.icon className="w-6 h-6" style={{ color: BRONZE }} />
                    </div>
                    <div>
                      <div
                        className="text-sm uppercase tracking-widest mb-1"
                        style={{ color: COPPER }}
                      >
                        {m.year}
                      </div>
                      <h3
                        className="text-2xl font-black text-white mb-2"
                        style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                      >
                        {m.label}
                      </h3>
                      <p className="text-white/70 leading-relaxed">{m.desc}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Expertise grid */}
        <section className="px-6 py-16 border-t" style={{ borderColor: `${COPPER}40` }}>
          <div className="max-w-5xl mx-auto">
            <div className="mb-8">
              <Badge
                variant="outline"
                className="mb-3 uppercase tracking-widest text-xs"
                style={{ borderColor: COPPER, color: BRONZE }}
              >
                What Larry Knows
              </Badge>
              <h2
                className="text-4xl md:text-5xl font-black text-white"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                THE FULL STACK
              </h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {expertise.map((e) => (
                <div
                  key={e}
                  className="px-4 py-3 text-sm font-semibold text-white/90 border"
                  style={{
                    backgroundColor: `${INK}aa`,
                    borderColor: `${COPPER}50`,
                    borderRadius: "2px",
                  }}
                  data-testid={`badge-expertise-${e.toLowerCase().replace(/[^a-z]+/g, "-")}`}
                >
                  <TrendingUp
                    className="inline w-3.5 h-3.5 mr-2"
                    style={{ color: COPPER }}
                  />
                  {e}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA strip */}
        <section
          className="px-6 py-16 border-t-4"
          style={{ borderColor: COPPER, backgroundColor: INK }}
        >
          <div className="max-w-4xl mx-auto text-center">
            <h2
              className="text-4xl md:text-5xl font-black text-white mb-4"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              GOT A DEAL? <span style={{ color: BRONZE }}>RUN IT BY LARRY.</span>
            </h2>
            <p className="text-white/70 text-lg max-w-2xl mx-auto mb-8 leading-relaxed">
              For deal-specific 1-on-1 guidance — site picks, lease reviews, equipment specs,
              acquisition memos — book direct.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/larry-larsen">
                <Button
                  size="lg"
                  className="text-base font-bold uppercase tracking-wide"
                  style={{ backgroundColor: COPPER, color: INK, border: `1px solid ${COPPER}` }}
                  data-testid="button-book-larry"
                >
                  Book Larry 1-on-1 <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/consult">
                <Button
                  size="lg"
                  variant="outline"
                  className="text-base font-bold uppercase tracking-wide bg-transparent"
                  style={{ borderColor: BRONZE, color: BRONZE }}
                  data-testid="button-instant-ai"
                >
                  <MessageSquare className="w-4 h-4 mr-2" /> Instant AI Advisor
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
