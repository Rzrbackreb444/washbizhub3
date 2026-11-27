/**
 * SEO Landing Page: Laundromat Valuation — Industrial Directive
 * Target: "laundromat valuation", "how much is my laundromat worth", "laundromat value calculator"
 *
 * Stripped from the long blog format into a tight intelligence brief:
 * - Industrial Header
 * - Income Approach Veracity SGE table
 * - Direct CTA into the full Valuation Calculator
 * - Pro CTA
 */

import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { Breadcrumb } from "@/components/Breadcrumb";
import {
  Calculator, ArrowRight, Target, Shield, BadgeCheck, TrendingDown, TrendingUp, Activity,
} from "lucide-react";
import { IndustrialHeader, COPPER, BRONZE, STEEL, RUST } from "@/components/industrial/IndustrialHeader";
import { HazardBorder } from "@/components/industrial/HazardBorder";
import { ProCTA } from "@/components/industrial/ProCTA";

// 4 valuation methods reframed as veracity rows. Each row contrasts the
// "Broker Pro Forma" lift with the "WashBizHub Reality" — same numbers as
// the legacy multiples block, just framed as truth-vs-pitch.
const VERACITY_ROWS = [
  {
    metric: "SDE Multiple",
    broker: "4.5x – 6.0x",
    reality: "3.16x – 4.23x",
    note: "Median for owner-operated stores",
  },
  {
    metric: "EBITDA Multiple",
    broker: "5.0x – 7.0x",
    reality: "3.44x – 4.85x",
    note: "Institutional and investor-grade deals",
  },
  {
    metric: "Revenue Multiple",
    broker: "2.0x – 2.5x",
    reality: "1.15x – 1.78x",
    note: "Quick screen only — never definitive",
  },
  {
    metric: "Cap Rate (Income Approach)",
    broker: "12% – 18%",
    reality: "8% – 12%",
    note: "NOI ÷ cap rate = income value",
  },
  {
    metric: "Utility Drag (% Revenue)",
    broker: "≤ 18%",
    reality: "24% – 32%",
    note: "Hidden margin destroyer",
  },
];

// Light FAQ retained for SEO (still in the SEO component) but removed from the
// visible blog body. The intelligence brief stays tight.
const faqs = [
  { q: "How much is my laundromat worth?", a: "Most laundromats sell for 3–5x annual SDE or EBITDA. Run the calculator to get a fair market value range from all four methods simultaneously." },
  { q: "What's the difference between SDE and EBITDA multiples?", a: "SDE adds back the owner's salary; EBITDA is more standardized for institutional buyers. Owner-operated stores typically value 3.16x–4.23x SDE; institutional deals 3.44x–4.85x EBITDA." },
  { q: "Does location affect the multiple?", a: "Yes — significantly. A CLEANBI A-grade location can push multiples to 4x+; a C-grade location often gets 2.8x for the same financials." },
  { q: "What cap rate should I use?", a: "Commercial laundromats trade at 8–12% cap rates. Prime urban with strong CLEANBI scores warrants 8–9%; suburban with aging equipment closer to 11–12%." },
];

export default function LaundromatValuationSEO() {
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://washbizhub.com";

  const schema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Laundromat Valuation Calculator",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web Browser",
    description:
      "Professional laundromat business valuation tool using 4 proven methodologies: Revenue Multiple, EBITDA Multiple, Cap Rate, and Asset-Based.",
    url: `${baseUrl}/valuation`,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author: {
      "@type": "Person",
      name: "Nick Kremers",
      jobTitle: "WashBizHub Founder",
    },
    datePublished: "2024-01-15",
    dateModified: new Date().toISOString().split("T")[0],
  };

  return (
    <>
      <SEO
        title="Laundromat Valuation Calculator — How Much Is My Laundromat Worth? (2026)"
        description="Discover what your laundromat is worth with 4 professional valuation methods: Revenue Multiple, EBITDA, Cap Rate, and Asset-Based. CLEANBI location scoring + AI equipment appraisal."
        canonicalUrl="/valuation"
        keywords={[
          "laundromat valuation",
          "how much is my laundromat worth",
          "laundromat value calculator",
          "laundromat EBITDA multiple",
          "laundromat SDE multiple",
          "laundromat cap rate",
        ]}
        structuredData={schema}
        faqs={faqs.map((f) => ({ question: f.q, answer: f.a }))}
        author={{
          name: "Nick Kremers",
          expertise: "Laundromat Valuation & Investment Analysis",
          credentials: "Third-generation laundromat professional, WashBizHub community founder, 15+ years of deal analysis",
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Tools", url: "/calculators" },
          { name: "Laundromat Valuation", url: "/valuation" },
        ]}
      />

      <div className="min-h-screen" style={{ background: "#08090A" }}>
        <div className="border-b" style={{ borderColor: STEEL }}>
          <div className="mx-auto max-w-6xl px-6 py-3">
            <Breadcrumb
              items={[
                { name: "Home", url: "/" },
                { name: "Tools", url: "/calculators" },
                { name: "Laundromat Valuation", url: "/valuation" },
              ]}
            />
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
          <IndustrialHeader
            eyebrow="Section 01 · Valuation Intelligence"
            title={<>Stop Guessing.<br /><span style={{ color: BRONZE }}>Start Underwriting.</span></>}
            subtitle="Four methods. One answer. Run the same scoring math sophisticated investors use to decide whether to write the check or walk."
            badges={[
              { label: "4 Methods", tone: "copper" },
              { label: "CLEANBI-Linked", tone: "steel" },
              { label: "Investor-Grade", tone: "steel" },
            ]}
            rightSlot={
              <div
                className="rounded-sm border-2 px-5 py-4 text-center min-w-[140px]"
                style={{
                  borderColor: COPPER,
                  background: "rgba(0,0,0,0.4)",
                  boxShadow: `0 0 0 1px ${COPPER}33, 0 0 30px -5px ${COPPER}66`,
                  animation: "pulse 2.4s ease-in-out infinite",
                }}
              >
                <div className="text-[9px] font-mono uppercase tracking-[0.2em] text-white/50 mb-1">Median Multiple</div>
                <div className="text-4xl font-black leading-none" style={{ color: BRONZE }}>3.5x</div>
                <div className="text-[9px] font-mono uppercase tracking-widest mt-2" style={{ color: BRONZE }}>EBITDA · 2026</div>
              </div>
            }
            testId="panel-valuation-header"
          />

          {/* SGE Strike — Income Approach Veracity */}
          <div
            className="rounded-sm border overflow-hidden"
            style={{ borderColor: STEEL, background: "#0B0D10" }}
            data-testid="panel-veracity-table"
          >
            <div className="px-5 py-4 border-b flex items-center justify-between flex-wrap gap-3" style={{ borderColor: STEEL }}>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.3em] mb-1" style={{ color: COPPER }}>
                  Section 02 · SGE Strike
                </div>
                <h2 className="text-lg font-bold text-white" data-testid="heading-veracity">
                  Income Approach Veracity — Broker Pitch vs WashBizHub Reality
                </h2>
              </div>
              <BadgeCheck className="w-5 h-5" style={{ color: BRONZE }} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="table-veracity">
                <thead>
                  <tr
                    className="text-left font-mono uppercase tracking-widest text-[10px]"
                    style={{ background: "rgba(184,115,51,0.06)", color: BRONZE, borderBottom: `1px solid ${COPPER}` }}
                  >
                    <th className="px-4 py-3">Metric</th>
                    <th className="px-4 py-3">Broker Pro Forma</th>
                    <th className="px-4 py-3">WashBizHub Reality</th>
                    <th className="px-4 py-3 hidden md:table-cell">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {VERACITY_ROWS.map((row, idx) => (
                    <tr
                      key={row.metric}
                      className="border-b transition-colors hover:bg-white/[0.02]"
                      style={{ borderColor: STEEL }}
                      data-testid={`veracity-row-${idx}`}
                    >
                      <td className="px-4 py-3 font-semibold text-white">{row.metric}</td>
                      <td className="px-4 py-3 text-white/55 italic font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1.5"><TrendingUp className="w-3 h-3" style={{ color: RUST }} />{row.broker}</span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums font-bold" style={{ color: BRONZE }}>
                        <span className="inline-flex items-center gap-1.5"><TrendingDown className="w-3 h-3" />{row.reality}</span>
                      </td>
                      <td className="px-4 py-3 text-white/45 text-xs hidden md:table-cell">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-5 py-3 border-t flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-white/40" style={{ borderColor: STEEL }}>
              <Shield className="w-3 h-3" style={{ color: COPPER }} />
              Calibrated against BizBuySell · IBBA · 35,000+ scored locations · WashBizHub Intelligence Desk
            </div>
          </div>

          {/* Embedded Valuation Calculator entry — the calculator itself lives at
              /valuation-calculator (810-line page). Embedding it inline would double
              the page weight; instead we frame it as a Restricted Operations panel
              with a high-contrast jump CTA. */}
          <HazardBorder label="Section 03 · Operations · Run the 4-Method Engine" testId="panel-calculator-entry">
            <div className="p-6 sm:p-8 grid md:grid-cols-[1fr,auto] gap-6 items-center">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Activity className="w-4 h-4" style={{ color: COPPER }} />
                  <span className="text-[10px] font-mono uppercase tracking-widest" style={{ color: BRONZE }}>
                    Live Tool · No Account Required
                  </span>
                </div>
                <h3 className="text-2xl font-black uppercase italic text-white mb-2 tracking-tight">
                  Valuation Calculator
                </h3>
                <p className="text-white/60 max-w-xl mb-4">
                  Enter SDE, revenue, equipment value, and cap-rate target. The engine runs all four methods
                  in parallel and returns a fair-market value <em>range</em> — not a single fragile number.
                  Exports to PDF.
                </p>
                <div className="flex flex-wrap gap-2 text-[10px] font-mono uppercase tracking-widest text-white/40">
                  <span className="px-2 py-1 rounded-sm border" style={{ borderColor: STEEL, color: BRONZE }}>SDE Method</span>
                  <span className="px-2 py-1 rounded-sm border" style={{ borderColor: STEEL, color: BRONZE }}>EBITDA Method</span>
                  <span className="px-2 py-1 rounded-sm border" style={{ borderColor: STEEL, color: BRONZE }}>Revenue Method</span>
                  <span className="px-2 py-1 rounded-sm border" style={{ borderColor: STEEL, color: BRONZE }}>Cap-Rate Method</span>
                </div>
              </div>
              <div className="flex flex-col gap-3 md:items-end">
                <Link href="/valuation-calculator">
                  <Button
                    size="lg"
                    className="h-12 px-6 font-bold text-sm rounded-sm border-0 uppercase tracking-widest w-full md:w-auto"
                    style={{
                      background: COPPER,
                      color: "#08090A",
                      boxShadow: `0 0 0 1px ${COPPER}66, 0 18px 40px -10px ${COPPER}88`,
                    }}
                    data-testid="button-launch-calculator"
                  >
                    <Calculator className="w-4 h-4 mr-2" />
                    Launch Calculator
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
                <Link href="/cleanbi-explorer">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-white/20 text-white/80 hover:text-white w-full md:w-auto"
                    data-testid="button-cleanbi-first"
                  >
                    <Target className="w-4 h-4 mr-2" />
                    Score the Location First
                  </Button>
                </Link>
              </div>
            </div>
          </HazardBorder>

          <Badge
            variant="outline"
            className="font-mono text-[10px] uppercase tracking-widest mx-auto block w-fit"
            style={{ borderColor: STEEL, color: BRONZE, background: "rgba(184,115,51,0.06)" }}
          >
            Verified by WashBizHub Intelligence Desk
          </Badge>
        </div>

        <ProCTA
          headline="Unlock Full Financial Intelligence"
          subtext="See the proprietary math behind the multiples. Pro adds saved valuations, scenario modeling, lender PDF exports, and unlimited CLEANBI runs."
          ctaLabel="Get Pro"
          ctaHref="/pricing"
          secondaryLabel="See a Sample Memo"
          secondaryHref="/acquisition-memo-demo"
        />
      </div>
    </>
  );
}
