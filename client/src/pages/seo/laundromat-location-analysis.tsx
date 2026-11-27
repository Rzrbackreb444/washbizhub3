/**
 * SEO Landing Page: Laundromat Location Analysis
 *
 * Refactored as a "Black Box Intelligence Directive" — high-authority,
 * post-apocalyptic-professional aesthetic. Embeds a functional CLEANBI
 * address search directly in the article body. Reveals factor *names*
 * (Utility Drag, Demographic Clustering, Cap Rate Drift, etc.) but never
 * scoring weights — only A-F grades and high-level Red Flags are user-facing.
 *
 * SEO contract preserved: canonical URL, breadcrumbs, FAQ JSON-LD, title,
 * description, and keywords still flow from getSEOPageConfig().
 *
 * Target Keywords: laundromat location analysis, laundromat site selection,
 *                  laundromat demographics, CLEANBI score, 17-factor engine
 */

import { useState } from "react";
import { Link, useLocation } from "wouter";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { getSEOPageConfig } from "@/lib/seo-keywords";
import {
  ChevronRight,
  MapPin,
  Search,
  ArrowRight,
  AlertTriangle,
  Lock,
  Radio,
  Activity,
  Zap,
  Crosshair,
  Layers,
  Gauge,
  ShieldAlert,
  Skull,
} from "lucide-react";

const COPPER = "#B87333";
const BRONZE = "#C8A661";
const STEEL = "#2A2F35";
const RUST = "#B45A3C";

const physicsTable: Array<{
  factor: string;
  tier1: string;
  failure: string;
  weight: string;
}> = [
  {
    factor: "Renter-to-Owner Ratio",
    tier1: "≥ 55% renter-occupied within 1-mile",
    failure: "< 30% renter density (in-unit laundry kills demand)",
    weight: "Critical",
  },
  {
    factor: "Utility Drag",
    tier1: "Sub-$0.14/kWh + sub-$8/kgal water",
    failure: "Coastal CA/NY utility load > 28% of revenue",
    weight: "Critical",
  },
  {
    factor: "Competitor Drive-Time Radius",
    tier1: "No 4-star competitor within 6-min drive",
    failure: "≥ 2 competitors inside 1.5-mile circle",
    weight: "High",
  },
  {
    factor: "Demographic Clustering",
    tier1: "Tract-level renter density gradient stable 5+ yrs",
    failure: "Census tract renter % falling YoY",
    weight: "High",
  },
  {
    factor: "Median Household Income Band",
    tier1: "$28K – $62K (laundromat sweet spot)",
    failure: "< $20K (price collapse) or > $85K (in-unit washers)",
    weight: "High",
  },
  {
    factor: "Cap Rate Drift",
    tier1: "County cap rates compressed 50bps in trailing 24mo",
    failure: "Cap rates expanding (capital fleeing the market)",
    weight: "Moderate",
  },
  {
    factor: "Foot Traffic & Anchor Tenants",
    tier1: "Co-anchored with grocery / dollar / QSR",
    failure: "Strip vacancy ≥ 20% or no anchor",
    weight: "Moderate",
  },
];

// IP-safe factor descriptions — name and behavior only, NEVER weights.
const engineFactors: Array<{ name: string; icon: React.ElementType; behavior: string }> = [
  { name: "Utility Drag", icon: Zap, behavior: "Models kWh + water load against trailing revenue to flag margin-killing locations." },
  { name: "Demographic Clustering", icon: Layers, behavior: "Tract-level density gradient analysis — not raw demographics, the *shape* of the demand basin." },
  { name: "Cap Rate Drift", icon: Activity, behavior: "Tracks county-level cap rate movement to detect capital flight before it shows in listings." },
  { name: "Competitor Drive-Time Topology", icon: Crosshair, behavior: "Isochrone-based, not radius circles. The 1-mile circle is dead." },
  { name: "Renter Saturation Curve", icon: Gauge, behavior: "Identifies the inflection point where renter density stops adding revenue." },
  { name: "Anchor Tenant Decay", icon: Radio, behavior: "Monitors strip-center co-tenant churn — your anchor leaving is a leading indicator." },
  { name: "Income Band Fit", icon: ShieldAlert, behavior: "Two-sided guardrail — too poor compresses ticket size, too rich kills foot traffic." },
];

export default function LaundromatLocationAnalysisSEO() {
  const config = getSEOPageConfig("/laundromat-location-analysis");
  const [, navigate] = useLocation();
  const [address, setAddress] = useState("");

  if (!config) return null;

  const handleScore = () => {
    if (!address.trim()) return;
    navigate(`/cleanbi-explorer?address=${encodeURIComponent(address)}`);
  };

  return (
    <>
      <SEO
        title={config.title}
        description={config.description}
        keywords={config.keywords}
        canonicalUrl={config.slug}
        breadcrumbs={config.breadcrumbs}
        faqs={config.faqs}
        ogType="website"
        author={{
          name: "WashBizHub Intelligence Desk",
          expertise: "Laundromat Site Selection — 17-Factor CLEANBI Engine",
          credentials: "35,000+ locations modeled · proprietary site-physics framework",
        }}
      />

      <div
        className="min-h-screen text-white"
        style={{
          background:
            "radial-gradient(1200px 600px at 70% 0%, rgba(184,115,51,0.08), transparent 60%), linear-gradient(180deg, #08090A 0%, #0C0E11 100%)",
        }}
      >
        {/* Breadcrumb — industrial steel bar */}
        <div className="border-b" style={{ borderColor: STEEL, background: "rgba(0,0,0,0.4)" }}>
          <div className="max-w-7xl mx-auto px-4 py-3">
            <nav className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-white/45" data-testid="breadcrumb-nav">
              {config.breadcrumbs.map((crumb, idx) => (
                <div key={crumb.url} className="flex items-center gap-2">
                  {idx > 0 && <ChevronRight className="w-3 h-3" style={{ color: COPPER }} />}
                  <Link href={crumb.url}>
                    <span className="hover:text-white cursor-pointer transition-colors" data-testid={`breadcrumb-${idx}`}>
                      {crumb.name}
                    </span>
                  </Link>
                </div>
              ))}
            </nav>
          </div>
        </div>

        {/* HERO — directive headline */}
        <section className="relative overflow-hidden">
          {/* Hazard stripe top border */}
          <div
            className="h-1 w-full"
            style={{
              background:
                "repeating-linear-gradient(45deg, #B87333 0 12px, #08090A 12px 22px)",
            }}
          />

          <div className="max-w-7xl mx-auto px-4 py-16 md:py-24">
            <div className="max-w-4xl">
              <div className="flex items-center gap-2 mb-6">
                <div className="h-px w-12" style={{ background: COPPER }} />
                <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/50">
                  Intelligence Directive · 04
                </span>
              </div>

              <Badge
                variant="outline"
                className="mb-6 font-mono uppercase text-[10px] tracking-widest"
                style={{ borderColor: COPPER, color: BRONZE, background: "rgba(184,115,51,0.08)" }}
              >
                <Lock className="w-3 h-3 mr-1.5" /> Black Box · Proprietary 17-Factor Engine
              </Badge>

              <h1
                className="text-4xl md:text-5xl lg:text-6xl font-black mb-6 leading-[1.05] tracking-tight"
                data-testid="heading-h1"
              >
                Demographics are Dead.{" "}
                <span style={{ color: BRONZE }}>Welcome to Laundromat Physics.</span>
              </h1>

              <p
                className="text-lg md:text-xl text-white/70 mb-8 leading-relaxed max-w-3xl primary-answer speakable-content"
                data-testid="text-description"
              >
                Site selection is no longer a 1-mile census circle and a renter percentage. It is a
                17-factor physics simulation — utility drag, demographic clustering, cap rate drift,
                drive-time topology — modeled across 35,000+ locations. This page is your directive.
                Run an address through the engine before you run a checkbook.
              </p>

              <div className="flex flex-wrap items-center gap-6 text-xs font-mono uppercase tracking-widest text-white/40">
                <div>17 Factors</div>
                <div className="h-3 w-px" style={{ background: STEEL }} />
                <div>35,000+ Locations Modeled</div>
                <div className="h-3 w-px" style={{ background: STEEL }} />
                <div>A-F Grade Output</div>
                <div className="h-3 w-px" style={{ background: STEEL }} />
                <div style={{ color: COPPER }}>Weights Classified</div>
              </div>
            </div>
          </div>
        </section>

        {/* SGE STRIKE — Location Physics Table */}
        <section className="border-y" style={{ borderColor: STEEL, background: "rgba(255,255,255,0.015)" }}>
          <div className="max-w-7xl mx-auto px-4 py-16 md:py-20">
            <div className="mb-10 max-w-3xl">
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] mb-3" style={{ color: COPPER }}>
                Section 01 · SGE Reference Table
              </div>
              <h2
                className="text-3xl md:text-4xl font-bold mb-4 leading-tight"
                data-testid="heading-physics-table"
              >
                What Defines a Tier-1 Laundromat Location?
              </h2>
              <p className="text-white/60 text-base leading-relaxed">
                The seven gates every Tier-1 site must clear. Pass all seven and you have an A-grade
                location. Fail any "Critical" row and the engine flags the deal — regardless of how
                pretty the listing photos look.
              </p>
            </div>

            <div
              className="overflow-x-auto rounded-sm border"
              style={{ borderColor: STEEL, background: "#0B0D10" }}
              data-testid="table-physics"
            >
              <table className="w-full text-sm">
                <thead>
                  <tr
                    className="text-left font-mono uppercase tracking-widest text-[10px]"
                    style={{
                      background: "rgba(184,115,51,0.08)",
                      color: BRONZE,
                      borderBottom: `1px solid ${COPPER}`,
                    }}
                  >
                    <th className="px-4 py-3 w-1/4">Factor</th>
                    <th className="px-4 py-3 w-2/5">Tier-1 Threshold</th>
                    <th className="px-4 py-3 w-1/3">Failure Mode</th>
                    <th className="px-4 py-3 w-[120px] text-right">Severity</th>
                  </tr>
                </thead>
                <tbody>
                  {physicsTable.map((row, idx) => (
                    <tr
                      key={row.factor}
                      className="border-b transition-colors hover:bg-white/[0.02]"
                      style={{ borderColor: STEEL }}
                      data-testid={`physics-row-${idx}`}
                    >
                      <td className="px-4 py-4 font-semibold text-white">{row.factor}</td>
                      <td className="px-4 py-4 text-white/70">{row.tier1}</td>
                      <td className="px-4 py-4 text-white/55 italic">{row.failure}</td>
                      <td className="px-4 py-4 text-right">
                        <span
                          className="inline-block font-mono uppercase tracking-wider text-[10px] px-2 py-1 rounded-sm"
                          style={{
                            background:
                              row.weight === "Critical"
                                ? "rgba(180,90,60,0.18)"
                                : row.weight === "High"
                                  ? "rgba(184,115,51,0.15)"
                                  : "rgba(255,255,255,0.05)",
                            color:
                              row.weight === "Critical"
                                ? RUST
                                : row.weight === "High"
                                  ? BRONZE
                                  : "rgba(255,255,255,0.5)",
                            border: `1px solid ${
                              row.weight === "Critical"
                                ? RUST
                                : row.weight === "High"
                                  ? COPPER
                                  : STEEL
                            }`,
                          }}
                        >
                          {row.weight}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs font-mono uppercase tracking-widest text-white/30 mt-4 flex items-center gap-2">
              <Lock className="w-3 h-3" style={{ color: COPPER }} />
              Severity bands shown. Internal scoring weights remain classified.
            </p>
          </div>
        </section>

        {/* INTERACTIVE CORE — embedded functional CLEANBI search */}
        <section className="py-16 md:py-20">
          <div className="max-w-4xl mx-auto px-4">
            <div className="text-center mb-8">
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] mb-3" style={{ color: COPPER }}>
                Section 02 · Live Engine Access
              </div>
              <h2 className="text-3xl md:text-4xl font-bold mb-3" data-testid="heading-engine-access">
                Run an Address. Right Now.
              </h2>
              <p className="text-white/60 max-w-2xl mx-auto">
                No signup. No credit card. The engine returns an A-F grade and a Red Flag list.
                Specific scoring math is never displayed — only the verdict.
              </p>
            </div>

            <div
              className="p-6 md:p-8 rounded-sm border-2 relative"
              style={{
                borderColor: COPPER,
                background:
                  "linear-gradient(135deg, rgba(184,115,51,0.06) 0%, rgba(0,0,0,0.4) 100%)",
                boxShadow: "0 0 0 1px rgba(184,115,51,0.2), 0 30px 60px -20px rgba(0,0,0,0.6)",
              }}
              data-testid="panel-cleanbi-search"
            >
              {/* Corner brackets — industrial frame */}
              <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2" style={{ borderColor: COPPER }} />
              <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2" style={{ borderColor: COPPER }} />
              <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2" style={{ borderColor: COPPER }} />
              <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2" style={{ borderColor: COPPER }} />

              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest" style={{ color: BRONZE }}>
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: COPPER }} />
                  Engine Online · CLEANBI v17
                </div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-white/40">
                  US Only
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <MapPin
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                    style={{ color: COPPER }}
                  />
                  <Input
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    autoComplete="street-address"
                    placeholder="Enter any US address..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleScore()}
                    className="pl-10 h-12 bg-black/50 border text-white placeholder:text-white/35 text-base rounded-sm font-mono"
                    style={{ borderColor: STEEL }}
                    data-testid="input-cleanbi-address"
                  />
                </div>
                <Button
                  onClick={handleScore}
                  className="h-12 px-7 font-bold text-sm shrink-0 rounded-sm border-0 uppercase tracking-widest"
                  style={{ background: COPPER, color: "#08090A" }}
                  data-testid="button-cleanbi-score"
                >
                  <Search className="w-4 h-4 mr-2" /> Run Engine
                </Button>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[10px] font-mono uppercase tracking-widest text-white/35">
                <span className="flex items-center gap-1.5">
                  <span className="w-1 h-1 rounded-full" style={{ background: COPPER }} />
                  17 factors evaluated
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-1 h-1 rounded-full" style={{ background: COPPER }} />
                  Grade + Red Flags returned
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-1 h-1 rounded-full" style={{ background: COPPER }} />
                  Scoring weights classified
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* THE 17-FACTOR ENGINE — IP-safe descriptions */}
        <section className="border-y py-16 md:py-20" style={{ borderColor: STEEL, background: "rgba(255,255,255,0.015)" }}>
          <div className="max-w-7xl mx-auto px-4">
            <div className="mb-10 max-w-3xl">
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] mb-3" style={{ color: COPPER }}>
                Section 03 · Engine Architecture
              </div>
              <h2
                className="text-3xl md:text-4xl font-bold mb-4 leading-tight"
                data-testid="heading-engine-architecture"
              >
                The 17-Factor Engine. Seven Of Them, Visible.
              </h2>
              <p className="text-white/60 text-base leading-relaxed">
                Most consultants run three or four factors and call it analysis. The CLEANBI engine
                models seventeen, weighted against a 35,000-location reference set. Below: the seven
                factor families we publicly name. The other ten — and every weight — stay inside the
                box.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-px" style={{ background: STEEL }}>
              {engineFactors.map((factor, idx) => {
                const Icon = factor.icon;
                return (
                  <div
                    key={factor.name}
                    className="p-6 transition-colors hover:bg-white/[0.02]"
                    style={{ background: "#0B0D10" }}
                    data-testid={`engine-factor-${idx}`}
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className="w-10 h-10 rounded-sm flex items-center justify-center shrink-0 border"
                        style={{ borderColor: COPPER, background: "rgba(184,115,51,0.08)" }}
                      >
                        <Icon className="w-5 h-5" style={{ color: BRONZE }} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[9px] font-mono uppercase tracking-widest text-white/35 mb-1">
                          Factor · {String(idx + 1).padStart(2, "0")}
                        </div>
                        <h3 className="font-bold text-white mb-2 leading-tight">{factor.name}</h3>
                        <p className="text-sm text-white/55 leading-relaxed">{factor.behavior}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
              {/* Classified slot to make it 8 cells, last one shows the lock */}
              <div
                className="p-6 flex flex-col items-center justify-center text-center"
                style={{ background: "#0B0D10" }}
                data-testid="engine-factor-classified"
              >
                <Lock className="w-7 h-7 mb-3" style={{ color: COPPER }} />
                <div className="font-mono uppercase tracking-widest text-[10px] mb-1" style={{ color: BRONZE }}>
                  Factors 08 – 17
                </div>
                <div className="text-xs text-white/40 leading-relaxed">
                  Classified. The remaining ten factors and all scoring weights are proprietary IP.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* OUTPUT CONTRACT — Grade + Red Flags only */}
        <section className="py-16 md:py-20">
          <div className="max-w-7xl mx-auto px-4">
            <div className="mb-10 max-w-3xl">
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] mb-3" style={{ color: COPPER }}>
                Section 04 · Output Contract
              </div>
              <h2
                className="text-3xl md:text-4xl font-bold mb-4 leading-tight"
                data-testid="heading-output-contract"
              >
                Two Outputs. Zero Math Exposed.
              </h2>
              <p className="text-white/60 text-base leading-relaxed">
                The engine never shows you a weighted sum. It shows you a letter grade and a red-flag
                list — the two pieces of information that drive a buy-or-walk decision. Everything
                else is noise.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Grade output */}
              <div
                className="p-8 rounded-sm border"
                style={{ borderColor: STEEL, background: "#0B0D10" }}
                data-testid="output-grade"
              >
                <div className="text-[10px] font-mono uppercase tracking-widest text-white/40 mb-4">
                  Output 01 · Grade
                </div>
                <div className="grid grid-cols-5 gap-2 mb-6">
                  {[
                    { g: "A", desc: "Tier-1", color: BRONZE },
                    { g: "B", desc: "Strong", color: BRONZE },
                    { g: "C", desc: "Marginal", color: "#9CA3AF" },
                    { g: "D", desc: "Risk", color: RUST },
                    { g: "F", desc: "Walk", color: RUST },
                  ].map((item) => (
                    <div
                      key={item.g}
                      className="flex flex-col items-center justify-center aspect-square rounded-sm border"
                      style={{ borderColor: item.color, background: "rgba(0,0,0,0.4)" }}
                      data-testid={`grade-${item.g.toLowerCase()}`}
                    >
                      <div className="text-2xl font-black" style={{ color: item.color }}>
                        {item.g}
                      </div>
                      <div className="text-[9px] font-mono uppercase tracking-widest text-white/40 mt-1">
                        {item.desc}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-white/55 leading-relaxed">
                  A single letter. Driven by the full 17-factor stack. No score breakdown. No weight
                  table. The grade is the answer.
                </p>
              </div>

              {/* Red Flags output */}
              <div
                className="p-8 rounded-sm border"
                style={{ borderColor: STEEL, background: "#0B0D10" }}
                data-testid="output-redflags"
              >
                <div className="text-[10px] font-mono uppercase tracking-widest text-white/40 mb-4">
                  Output 02 · Red Flags
                </div>
                <div className="space-y-2 mb-6">
                  {[
                    "Renter density falling YoY",
                    "Utility load > 28% of trailing revenue",
                    "Two competitors inside 1.5-mile circle",
                    "Anchor tenant lease expiring < 18mo",
                  ].map((flag, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3 rounded-sm border"
                      style={{
                        borderColor: idx === 0 || idx === 1 ? RUST : STEEL,
                        background: idx === 0 || idx === 1 ? "rgba(180,90,60,0.06)" : "rgba(255,255,255,0.015)",
                      }}
                      data-testid={`redflag-sample-${idx}`}
                    >
                      {idx === 0 || idx === 1 ? (
                        <Skull className="w-4 h-4 shrink-0 mt-0.5" style={{ color: RUST }} />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: BRONZE }} />
                      )}
                      <span className="text-sm text-white/75">{flag}</span>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-white/55 leading-relaxed">
                  High-level. Plain English. The flags name the failure mode — not the formula that
                  detected it.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* AUTHORITY COPY — site selection paradigm shift */}
        <section className="border-t py-16 md:py-20" style={{ borderColor: STEEL }}>
          <div className="max-w-4xl mx-auto px-4">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] mb-3" style={{ color: COPPER }}>
              Section 05 · Doctrine
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-8 leading-tight" data-testid="heading-doctrine">
              The 1-Mile Circle is Dead. Long Live the Isochrone.
            </h2>

            <div className="space-y-6 text-white/70 text-base leading-relaxed">
              <p>
                For thirty years, laundromat site selection meant drawing a 1-mile circle on a map,
                pulling census-tract demographics, and counting renters. That worked when fuel was
                $1.50/gallon and competitors were two miles apart. It does not work now.
              </p>
              <p>
                A 1-mile circle treats the customer as a point in space. The CLEANBI engine treats
                the customer as a <span style={{ color: BRONZE }}>flow</span> — drive-time
                isochrones, demographic gradient maps, utility-cost surfaces, cap-rate drift fields.
                Site selection is a physics problem, and physics problems require modeling, not
                averages.
              </p>
              <p>
                <span className="font-bold text-white">Utility Drag</span> alone has killed more
                acquisitions than bad demographics ever did. <span className="font-bold text-white">Demographic Clustering</span> reveals
                why two locations with identical median income perform 3x apart.{" "}
                <span className="font-bold text-white">Cap Rate Drift</span> is the leading indicator
                that institutional money is exiting your market — usually 6 to 9 months before
                listings reflect it.
              </p>
              <p>
                None of this is mystical. It is just math the rest of the industry has not bothered
                to do. The engine does it for you. You read the grade. You read the flags. You make
                the call.
              </p>
            </div>
          </div>
        </section>

        {/* FUNNEL CTA — high contrast directive */}
        <section className="relative overflow-hidden">
          <div
            className="h-1 w-full"
            style={{
              background:
                "repeating-linear-gradient(45deg, #B87333 0 12px, #08090A 12px 22px)",
            }}
          />
          <div
            className="py-20 md:py-24"
            style={{
              background:
                "radial-gradient(800px 400px at 50% 50%, rgba(184,115,51,0.12), transparent 70%), #08090A",
            }}
          >
            <div className="max-w-4xl mx-auto px-4 text-center">
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] mb-4" style={{ color: COPPER }}>
                End of Directive
              </div>
              <h2 className="text-3xl md:text-5xl font-black mb-6 leading-tight" data-testid="heading-final-cta">
                You have the doctrine.{" "}
                <span style={{ color: BRONZE }}>Now run an address.</span>
              </h2>
              <p className="text-white/60 text-lg mb-10 max-w-2xl mx-auto">
                Open the CLEANBI Explorer. Drop any US address. Get the grade and the red flags
                before you wire a deposit.
              </p>

              <Link href="/cleanbi-explorer">
                <Button
                  size="lg"
                  className="h-14 px-10 font-bold text-base rounded-sm border-0 uppercase tracking-widest"
                  style={{
                    background: COPPER,
                    color: "#08090A",
                    boxShadow: "0 0 0 1px rgba(184,115,51,0.4), 0 20px 40px -10px rgba(184,115,51,0.4)",
                  }}
                  data-testid="button-open-cleanbi-explorer"
                >
                  Open CLEANBI Explorer
                  <ArrowRight className="ml-3 w-5 h-5" />
                </Button>
              </Link>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-[10px] font-mono uppercase tracking-widest text-white/35">
                <span>No signup</span>
                <span className="h-3 w-px" style={{ background: STEEL }} />
                <span>No credit card</span>
                <span className="h-3 w-px" style={{ background: STEEL }} />
                <span>Free 17-factor grade</span>
              </div>
            </div>
          </div>
          <div
            className="h-1 w-full"
            style={{
              background:
                "repeating-linear-gradient(45deg, #B87333 0 12px, #08090A 12px 22px)",
            }}
          />
        </section>
      </div>
    </>
  );
}
