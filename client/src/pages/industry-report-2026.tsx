import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Download, BookOpen, TrendingUp, BarChart3, Globe, Cpu, Building2, ChevronRight, DollarSign, Loader2, Mail, CheckCircle2 } from "lucide-react";
import { SEO } from "@/components/SEO";
import { SocialShare } from "@/components/SocialShare";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

interface IndustryReportStats {
  generatedAt: string;
  totals: { locations: number; states: number; cities: number; claimed: number; verified: number };
  topStates: Array<{ state: string; locations: number; avgWashers: number; avgDryers: number }>;
  underservedMetros: Array<{ city: string; state: string; locations: number; population_proxy: number }>;
  equipmentMix: { avgWashersPerStore: number; avgDryersPerStore: number; pctWithLargeMachines: number; pctWith24Hr: number; pctCardEnabled: number; pctWashAndFold: number };
  demographics: { avgMedianIncome: number; avgRenterPct: number; avgPopulationDensity: number; avgWalkScore: number; avgCompetitorsNearby: number };
  reviewQuality: { avgRating: number; avgReviewCount: number; pctRated4Plus: number };
}

function LiveDataSection() {
  const { data, isLoading } = useQuery<IndustryReportStats>({ queryKey: ["/api/industry-report/2026"] });

  if (isLoading || !data) {
    return (
      <div className="bg-[#0A1628] border border-[#C8A661]/20 rounded-md p-8 text-center" data-testid="loading-industry-stats">
        <Loader2 className="h-6 w-6 text-[#C8A661] animate-spin mx-auto" />
        <p className="text-white/50 text-sm mt-3">Computing live stats from 35,000+ locations…</p>
      </div>
    );
  }

  const fmt = (n: number) => n.toLocaleString();
  const usd = (n: number) => `$${Math.round(n / 1000)}k`;
  const hasWasherData = data.topStates.some((s) => s.avgWashers > 0);
  const hasEquipMix = data.equipmentMix.avgWashersPerStore > 0 || data.equipmentMix.pctWith24Hr > 0 || data.equipmentMix.pctCardEnabled > 0;

  return (
    <div className="space-y-8" data-testid="section-live-data">
      <div>
        <div className="flex items-end justify-between mb-3 flex-wrap gap-2">
          <h3 className="text-lg font-bold text-white" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.03em" }}>
            Top 10 States by Laundromat Count
          </h3>
          <span className="text-xs text-white/40">Source: WashBizHub proprietary dataset · {new Date(data.generatedAt).toLocaleDateString()}</span>
        </div>
        <div className="overflow-x-auto bg-[#0A1628] border border-[#C8A661]/20 rounded-md">
          <table className="w-full text-sm" data-testid="table-top-states">
            <thead className="bg-[#09152B] text-[#C8A661] text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Rank</th>
                <th className="px-4 py-3 text-left">State</th>
                <th className="px-4 py-3 text-right">Locations</th>
                <th className="px-4 py-3 text-right">% of US Market</th>
                {hasWasherData && <th className="px-4 py-3 text-right">Avg Washers</th>}
              </tr>
            </thead>
            <tbody>
              {data.topStates.map((s, i) => {
                const total = data.totals.locations || 1;
                const pct = ((s.locations / total) * 100).toFixed(1);
                return (
                  <tr key={s.state} className="border-t border-white/5" data-testid={`row-state-${s.state}`}>
                    <td className="px-4 py-3 text-white/40">{i + 1}</td>
                    <td className="px-4 py-3 text-white font-semibold">{s.state}</td>
                    <td className="px-4 py-3 text-right text-white/80">{fmt(s.locations)}</td>
                    <td className="px-4 py-3 text-right text-white/60">{pct}%</td>
                    {hasWasherData && <td className="px-4 py-3 text-right text-white/60">{s.avgWashers || "—"}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-bold text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.03em" }}>
          National Footprint Snapshot
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatBox label="Total active locations" value={fmt(data.totals.locations)} />
          <StatBox label="Cities with ≥1 laundromat" value={fmt(data.totals.cities)} />
          <StatBox label="States covered" value={String(data.totals.states)} />
          <StatBox label="Owner-claimed listings" value={fmt(data.totals.claimed)} />
        </div>
      </div>

      {hasEquipMix && (
        <div>
          <h3 className="text-lg font-bold text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.03em" }}>
            National Equipment & Service Mix
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <StatBox label="Avg washers per store" value={String(data.equipmentMix.avgWashersPerStore || "—")} />
            <StatBox label="Avg dryers per store" value={String(data.equipmentMix.avgDryersPerStore || "—")} />
            <StatBox label="Stores with 40lb+ washers" value={`${data.equipmentMix.pctWithLargeMachines}%`} />
            <StatBox label="24-hour locations" value={`${data.equipmentMix.pctWith24Hr}%`} />
            <StatBox label="Card / app payment enabled" value={`${data.equipmentMix.pctCardEnabled}%`} />
            <StatBox label="Offer wash-and-fold" value={`${data.equipmentMix.pctWashAndFold}%`} />
          </div>
        </div>
      )}

      <div>
        <h3 className="text-lg font-bold text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.03em" }}>
          Average Demographics of a US Laundromat Trade Area
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <StatBox label="Median household income" value={data.demographics.avgMedianIncome ? usd(data.demographics.avgMedianIncome) : "—"} />
          <StatBox label="Renter percentage" value={`${data.demographics.avgRenterPct}%`} />
          <StatBox label="Population density (per sq mi)" value={fmt(data.demographics.avgPopulationDensity)} />
          <StatBox label="Walk Score" value={String(data.demographics.avgWalkScore || "—")} />
          <StatBox label="Competitors within 1 mi" value={String(data.demographics.avgCompetitorsNearby || "—")} />
          <StatBox label="Avg Google rating" value={data.reviewQuality.avgRating ? data.reviewQuality.avgRating.toFixed(2) : "—"} />
        </div>
      </div>

      {data.underservedMetros.length > 0 && (
        <div>
          <h3 className="text-lg font-bold text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.03em" }}>
            Underserved High-Density Metros (Investment Opportunity)
          </h3>
          <p className="text-white/50 text-xs mb-3">Cities with 1–4 laundromats but population density above 5,000/sq mi — candidates for new-build or relocation.</p>
          <div className="overflow-x-auto bg-[#0A1628] border border-[#C8A661]/20 rounded-md">
            <table className="w-full text-sm" data-testid="table-underserved">
              <thead className="bg-[#09152B] text-[#C8A661] text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">City</th>
                  <th className="px-4 py-3 text-left">State</th>
                  <th className="px-4 py-3 text-right">Existing Locations</th>
                  <th className="px-4 py-3 text-right">Density Proxy</th>
                </tr>
              </thead>
              <tbody>
                {data.underservedMetros.slice(0, 15).map((m) => (
                  <tr key={`${m.city}-${m.state}`} className="border-t border-white/5">
                    <td className="px-4 py-3 text-white font-semibold">{m.city}</td>
                    <td className="px-4 py-3 text-white/60">{m.state}</td>
                    <td className="px-4 py-3 text-right text-white/80">{m.locations}</td>
                    <td className="px-4 py-3 text-right text-white/60">{fmt(m.population_proxy)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function EmailGate() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/industry-report/2026/lead", { email });
      return res.json();
    },
    onSuccess: () => {
      setSubmitted(true);
      toast({ title: "Report unlocked", description: "Check your inbox for the full PDF download link." });
    },
    onError: () => {
      toast({ title: "Something went wrong", description: "Please try again or email support@washbizhub.com", variant: "destructive" });
    },
  });

  if (submitted) {
    return (
      <div className="bg-[#0A1628] border border-emerald-500/30 rounded-md p-5 flex items-center gap-3" data-testid="email-gate-success">
        <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
        <p className="text-white/80 text-sm">You're in. Full 2026 report PDF on its way to <span className="text-emerald-300">{email}</span>.</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (email.includes("@")) mutation.mutate(); }}
      className="bg-[#0A1628] border border-[#C8A661]/30 rounded-md p-5"
      data-testid="email-gate-form"
    >
      <div className="flex items-center gap-2 mb-3">
        <Mail className="h-4 w-4 text-[#C8A661]" />
        <h4 className="text-white font-bold text-sm">Get the full 50-page PDF report</h4>
      </div>
      <p className="text-white/50 text-xs mb-4">Includes state-by-state deep dive, valuation multiples, lender data, and 3-year forecast. Free, email-gated.</p>
      <div className="flex gap-2 flex-wrap">
        <Input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@yourcompany.com"
          className="flex-1 min-w-[220px] bg-[#09152B] border-white/10 text-white"
          data-testid="input-email-gate"
        />
        <Button
          type="submit"
          disabled={mutation.isPending || !email.includes("@")}
          className="bg-[#C8A661] text-[#0A1628] font-bold hover:bg-[#C8A661]/90"
          data-testid="button-unlock-report"
        >
          {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send me the PDF"}
        </Button>
      </div>
    </form>
  );
}
import { EEATAuthorBlock } from "@/components/content/EEATAuthorBlock";
import { AEOAnswerBox } from "@/components/content/AEOAnswerBox";
import { PremiumFAQSection } from "@/components/content/PremiumFAQSection";
import { InternalLinkCluster, DEFAULT_LINK_CLUSTERS } from "@/components/content/InternalLinkCluster";

const CHAPTERS = [
  { id: "exec", icon: BookOpen, label: "Executive Summary" },
  { id: "market", icon: BarChart3, label: "Market Overview" },
  { id: "geographic", icon: Globe, label: "Geographic Trends" },
  { id: "technology", icon: Cpu, label: "Technology Adoption" },
  { id: "ma", icon: Building2, label: "M&A Activity" },
  { id: "revenue", icon: DollarSign, label: "Revenue Benchmarks" },
  { id: "outlook", icon: TrendingUp, label: "Outlook 2026–2028" },
];

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Report",
      "name": "State of the Laundromat Industry 2026",
      "description": "Comprehensive annual research report on the US laundromat industry: market size, M&A trends, technology adoption, revenue benchmarks, and 3-year outlook.",
      "url": "https://washbizhub.com/laundromat-industry-report-2026",
      "creator": { "@type": "Organization", "name": "WashBizHub", "url": "https://washbizhub.com" },
      "datePublished": "2026-01-15",
      "dateModified": "2026-01-15",
      "inLanguage": "en-US",
      "about": { "@type": "Thing", "name": "Laundromat Industry" },
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
        { "@type": "ListItem", "position": 2, "name": "Industry Statistics", "item": "https://washbizhub.com/laundromat-industry-statistics" },
        { "@type": "ListItem", "position": 3, "name": "Industry Report 2026", "item": "https://washbizhub.com/laundromat-industry-report-2026" },
      ],
    },
    {
      "@type": "FAQPage",
      "mainEntity": [
        { "@type": "Question", "name": "What is the laundromat industry market size in 2026?", "acceptedAnswer": { "@type": "Answer", "text": "The US laundromat industry generated an estimated $5.7 billion in revenue in 2026, with approximately 30,000 coin-operated laundry locations nationwide. The industry has grown at approximately 3.2% annually over the past five years." } },
        { "@type": "Question", "name": "What is the average laundromat revenue in 2026?", "acceptedAnswer": { "@type": "Answer", "text": "The average US laundromat generated $190,000 in annual revenue in 2026, with top-quartile performers exceeding $320,000. Urban locations in high-density markets (NYC, LA, Chicago) average significantly higher at $280,000–$450,000." } },
      ],
    },
  ],
};

function Section({ id, title, icon: Icon, children }: { id: string; title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <section id={id} className="mb-14 scroll-mt-6">
      <div className="flex items-center gap-3 mb-5 pb-3 border-b border-[#C8A661]/20">
        <div className="p-2 rounded-md bg-[#C8A661]/10">
          <Icon className="h-5 w-5 text-[#C8A661]" />
        </div>
        <h2 className="text-xl font-bold text-white" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.03em" }}>{title}</h2>
      </div>
      {children}
    </section>
  );
}

function StatBox({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-[#0A1628] border border-[#C8A661]/20 rounded-md p-4 text-center">
      <p className="text-[#C8A661] text-2xl font-extrabold" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>{value}</p>
      <p className="text-white/80 text-xs font-semibold mt-1">{label}</p>
      {sub && <p className="text-white/40 text-xs mt-0.5">{sub}</p>}
    </div>
  );
}

export default function IndustryReport2026() {
  const [activeChapter, setActiveChapter] = useState("exec");

  return (
    <>
      <SEO
        title="2026 Laundromat Industry Report — Data & Trends"
        description="The 2026 laundromat industry report. Market size ($5.4B+), growth trends, regional data, revenue benchmarks, and 2026–2028 outlook from WashBizHub."
        canonicalUrl="/laundromat-industry-report-2026"
        ogType="article"
        keywords={["laundromat industry report 2026", "coin laundry market size", "laundromat industry statistics", "laundromat investment trends 2026", "self-service laundry market analysis", "laundromat market size 2026", "laundromat revenue benchmarks"]}
        structuredData={structuredData}
        datePublished="2026-01-01"
        dateModified={new Date().toISOString().split('T')[0]}
        articleSection="Laundromat Industry Research"
        author={{ name: "Nick Kremers", expertise: "Founder & Laundromat Industry Expert", credentials: "Third-generation laundromat professional, WashBizHub founder, WashBizHub community leader" }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Industry Statistics", url: "/laundromat-industry-statistics" },
          { name: "Industry Report 2026", url: "/laundromat-industry-report-2026" }
        ]}
        faqs={[
          { question: "What is the laundromat industry market size in 2026?", answer: "The US laundromat industry generated an estimated $5.7 billion in revenue in 2026, with approximately 30,000 coin-operated laundry locations nationwide. The industry has grown at approximately 3.2% annually over the past five years." },
          { question: "What is the average laundromat revenue in 2026?", answer: "The average US laundromat generated $190,000 in annual revenue in 2026, with top-quartile performers exceeding $320,000. Urban locations in high-density markets (NYC, LA, Chicago) average significantly higher at $280,000–$450,000." }
        ]}
      />

      <div className="min-h-screen bg-[#09152B]">
        {/* Hero */}
        <div className="relative border-b border-[#C8A661]/20 py-12 px-4 overflow-hidden">
          <img
            src="/brand-results-banner.png"
            alt="WashBizHub Industry Report"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#0A1628]/97 via-[#0A1628]/88 to-[#09152B]/75" />
          <div className="max-w-5xl mx-auto relative z-10">
            <nav className="flex items-center gap-2 text-xs text-white/40 mb-6">
              <Link href="/" className="hover:text-white/60">Home</Link>
              <ChevronRight className="h-3 w-3" />
              <Link href="/laundromat-industry-statistics" className="hover:text-white/60">Industry Data</Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-white/70">2026 Report</span>
            </nav>

            <div className="flex flex-wrap gap-2 mb-5">
              <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">2026 Annual Report</Badge>
              <Badge className="bg-white/10 text-white/60 border-transparent text-xs">Published January 2026</Badge>
              <Badge className="bg-white/10 text-white/60 border-transparent text-xs">WashBizHub Research</Badge>
            </div>

            <h1 className="text-3xl md:text-5xl font-extrabold text-white mb-4" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              State of the Laundromat Industry<br />
              <span className="text-[#C8A661]">2026 Annual Report</span>
            </h1>
            <p className="text-white/60 text-base max-w-2xl leading-relaxed mb-6">
              The definitive research report on the US coin laundry industry. Covering market size, M&A activity, technology adoption, revenue benchmarks, geographic trends, and a three-year outlook for investors and operators.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                className="bg-[#C8A661] text-[#0A1628] font-bold"
                onClick={() => document.getElementById("email-gate")?.scrollIntoView({ behavior: "smooth", block: "center" })}
                data-testid="button-hero-download"
              >
                <Download className="h-4 w-4 mr-2" />
                Get the Full PDF Report
              </Button>
              <Button
                variant="outline"
                className="border-[#C8A661]/30 text-[#C8A661]"
                onClick={() => document.getElementById("live-data")?.scrollIntoView({ behavior: "smooth" })}
                data-testid="button-hero-livedata"
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                Jump to Live Data
              </Button>
              <SocialShare
                url="/laundromat-industry-report-2026"
                title="State of the Laundromat Industry 2026"
                description="Comprehensive annual research report on the US laundromat industry covering market size, M&A trends, and revenue benchmarks."
                buttonVariant="outline"
                buttonSize="sm"
                className="border-[#C8A661]/30 text-[#C8A661]"
              />
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 py-10">
          <div className="flex gap-8">
            {/* Chapter Nav — sticky sidebar */}
            <div className="hidden lg:block w-52 shrink-0">
              <div className="sticky top-24">
                <p className="text-white/30 text-xs uppercase tracking-wider mb-3">Chapters</p>
                <nav className="space-y-1">
                  {CHAPTERS.map(({ id, icon: Icon, label }) => (
                    <button
                      key={id}
                      onClick={() => {
                        setActiveChapter(id);
                        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-left text-sm transition-colors ${activeChapter === id ? "bg-[#C8A661]/15 text-[#C8A661]" : "text-white/50 hover:text-white/80"}`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {label}
                    </button>
                  ))}
                </nav>
                <div className="mt-6 p-3 bg-[#0A1628] border border-[#C8A661]/20 rounded-md">
                  <p className="text-white/50 text-xs mb-2">Get the full PDF</p>
                  <Button
                    size="sm"
                    className="w-full bg-[#C8A661] text-[#0A1628] text-xs font-bold"
                    onClick={() => document.getElementById("email-gate")?.scrollIntoView({ behavior: "smooth", block: "center" })}
                    data-testid="button-sidebar-download"
                  >
                    <Download className="h-3 w-3 mr-1" /> Unlock PDF
                  </Button>
                </div>
              </div>
            </div>

            {/* Report Content */}
            <div className="flex-1 min-w-0">
              <section id="live-data" className="mb-14 scroll-mt-6">
                <div className="flex items-center gap-3 mb-5 pb-3 border-b border-[#C8A661]/20">
                  <div className="p-2 rounded-md bg-[#C8A661]/10">
                    <BarChart3 className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <h2 className="text-xl font-bold text-white" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.03em" }}>
                    Live Data — Pulled from 35,000+ US Laundromats
                  </h2>
                </div>
                <p className="text-white/60 text-sm mb-6 leading-relaxed">
                  Every number below is a live aggregate from the WashBizHub laundromat intelligence dataset — refreshed daily, not hand-typed industry estimates.
                </p>
                <LiveDataSection />
              </section>

              <section id="email-gate" className="mb-14 scroll-mt-6">
                <EmailGate />
              </section>

              <Section id="exec" title="Executive Summary" icon={BookOpen}>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                  <StatBox label="Industry Revenue" value="$5.7B" sub="2026 estimated" />
                  <StatBox label="US Locations" value="~30,000" sub="Active laundromats" />
                  <StatBox label="Annual Growth" value="3.2%" sub="5-year CAGR" />
                  <StatBox label="Avg Store Revenue" value="$190K" sub="Per store / year" />
                </div>
                <div className="text-white/70 space-y-3 text-sm leading-relaxed">
                  <p>The US laundromat industry entered 2026 in its strongest position in a decade. Driven by structural housing trends — record-high apartment renter rates, declining in-unit washer/dryer hookup penetration in new affordable housing, and growing urban population density — the industry achieved its fourth consecutive year of revenue growth.</p>
                  <p>The <strong className="text-white">$5.7 billion market</strong> is increasingly bifurcating: premium attended stores with technology-forward payment systems, wash-dry-fold services, and loyalty programs are capturing disproportionate market share, while aging unattended coin-only locations are experiencing revenue stagnation and acquisition pressure.</p>
                  <p>Private equity interest has accelerated dramatically. Multi-unit laundromat operators with 3+ locations now represent 18% of the market by count but 34% of total industry revenue — a share that has doubled in five years. The era of purely Mom-and-Pop coin laundry is giving way to an operationally sophisticated, technology-enabled industry.</p>
                </div>
              </Section>

              <Section id="market" title="Market Overview" icon={BarChart3}>
                <div className="grid sm:grid-cols-2 gap-4 mb-6">
                  {[
                    { label: "Total US Laundromats", value: "~30,000", note: "Stable 2021–2026; net closures offset by new builds" },
                    { label: "Market Concentration", value: "Fragmented", note: "Top 10 operators control <4% of locations" },
                    { label: "Average Machine Count", value: "22 washers + 30 dryers", note: "Per 2,100 sq ft store" },
                    { label: "Attended Store Rate", value: "38%", note: "Up from 32% in 2021" },
                    { label: "Card/App Payment Adoption", value: "54%", note: "Of new installations in 2025–26" },
                    { label: "WDF Service Penetration", value: "31%", note: "Of attended laundromats offer WDF" },
                  ].map(({ label, value, note }) => (
                    <div key={label} className="bg-[#0A1628] border border-[#C8A661]/15 rounded-md p-4">
                      <p className="text-white/40 text-xs mb-1">{label}</p>
                      <p className="text-white font-bold">{value}</p>
                      <p className="text-white/40 text-xs mt-1">{note}</p>
                    </div>
                  ))}
                </div>
                <div className="text-white/70 space-y-3 text-sm leading-relaxed">
                  <p>Total location count has remained stable at approximately 30,000 since 2019. However, this masks significant churn: an estimated 1,500–2,000 locations closed due to lease expirations, owner retirement, or uncompetitive equipment, while a similar number of new builds and significant renovations came online annually.</p>
                  <p>The industry's attended store rate climbed to 38% in 2026, driven by the economic case for wash-dry-fold revenue. Industry data suggests attended stores generate 22% higher revenue per square foot than unattended locations, while experiencing 35% lower equipment repair frequency due to operator intervention.</p>
                </div>
              </Section>

              <Section id="geographic" title="Geographic Trends" icon={Globe}>
                <div className="text-white/70 space-y-3 text-sm leading-relaxed mb-6">
                  <p>The geographic distribution of laundromat activity shifted meaningfully in 2025–26, driven by internal US migration patterns. The most significant growth markets were in the Sun Belt states (Texas, Florida, Arizona, North Carolina, Tennessee) and emerging Pacific Northwest markets (Idaho, Utah).</p>
                </div>
                <div className="grid sm:grid-cols-3 gap-3 mb-6">
                  {[
                    { region: "Sun Belt", trend: "+8.3%", desc: "TX, FL, AZ, NC, TN driving new-build activity" },
                    { region: "Pacific Northwest", trend: "+6.1%", desc: "ID, UT, CO experiencing rapid population growth" },
                    { region: "Northeast Corridor", trend: "+1.2%", desc: "Mature market; renovation-driven value creation" },
                    { region: "Great Lakes", trend: "+2.8%", desc: "OH, IN, MI value plays at attractive cap rates" },
                    { region: "Southwest Border", trend: "+5.4%", desc: "TX border cities & CA inland empire growing" },
                    { region: "Rural Markets", trend: "-1.5%", desc: "Population outmigration challenging rural locations" },
                  ].map(({ region, trend, desc }) => (
                    <div key={region} className="bg-[#0A1628] border border-[#C8A661]/15 rounded-md p-3">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-white font-semibold text-sm">{region}</p>
                        <span className={`text-xs font-bold ${trend.startsWith("+") ? "text-green-400" : "text-red-400"}`}>{trend}</span>
                      </div>
                      <p className="text-white/50 text-xs">{desc}</p>
                    </div>
                  ))}
                </div>
              </Section>

              <Section id="technology" title="Technology Adoption" icon={Cpu}>
                <div className="text-white/70 space-y-3 text-sm leading-relaxed mb-6">
                  <p>Technology adoption accelerated sharply in 2024–2026, driven by declining card reader costs, smartphone payment ubiquity, and investor pressure for remote monitoring capabilities. The coin-only laundromat is rapidly becoming an endangered species in urban markets.</p>
                </div>
                <div className="space-y-3 mb-6">
                  {[
                    { label: "Card/App-Enabled Machines (new installs)", pct: 54 },
                    { label: "Remote Machine Monitoring Adoption", pct: 38 },
                    { label: "AI-Powered Predictive Maintenance", pct: 14 },
                    { label: "Loyalty/Rewards Program Integration", pct: 22 },
                    { label: "Dynamic Pricing (off-peak discounts)", pct: 9 },
                  ].map(({ label, pct }) => (
                    <div key={label}>
                      <div className="flex justify-between mb-1">
                        <span className="text-white/70 text-xs">{label}</span>
                        <span className="text-white/70 text-xs font-bold">{pct}%</span>
                      </div>
                      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-[#C8A661] rounded-full" style={{ width: `${pct}%`, transition: "width 1s ease" }} />
                      </div>
                    </div>
                  ))}
                </div>
                <Card className="bg-[#0A1628] border-[#C8A661]/20">
                  <CardContent className="p-4">
                    <p className="text-[#C8A661] text-xs font-bold mb-1">Key Technology Finding</p>
                    <p className="text-white/60 text-sm">Laundromats with card/app payment systems reported a median revenue increase of <strong className="text-white">14.2%</strong> in the 12 months following conversion, primarily driven by increased transaction frequency from customers without coins and extended evening hours activity.</p>
                  </CardContent>
                </Card>
              </Section>

              <Section id="ma" title="M&A Activity" icon={Building2}>
                <div className="text-white/70 space-y-3 text-sm leading-relaxed mb-6">
                  <p>Laundromat M&A activity reached record levels in 2025, with an estimated 4,200 ownership transfers — up 23% from 2023. The driver: a wave of Baby Boomer owner retirements (average age of laundromat owner: 61) meeting unprecedented investor demand from entrepreneurial buyers seeking cash-flowing, recession-resistant businesses.</p>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 mb-6">
                  {[
                    { label: "2025 Ownership Transfers", value: "~4,200", note: "+23% from 2023" },
                    { label: "Average Sale Price Multiple", value: "3.2× SDE", note: "Seller's Discretionary Earnings" },
                    { label: "Average Days on Market", value: "94 days", note: "Down from 127 days in 2022" },
                    { label: "Cash Buyer Rate", value: "34%", note: "No SBA financing required" },
                    { label: "SBA 7(a) Loan Share", value: "48%", note: "Of all financed acquisitions" },
                    { label: "Seller Financing Rate", value: "18%", note: "Of total transactions" },
                  ].map(({ label, value, note }) => (
                    <div key={label} className="bg-[#0A1628] border border-[#C8A661]/15 rounded-md p-4">
                      <p className="text-white/40 text-xs mb-1">{label}</p>
                      <p className="text-white font-bold">{value}</p>
                      <p className="text-white/40 text-xs mt-1">{note}</p>
                    </div>
                  ))}
                </div>
              </Section>

              <Section id="revenue" title="Revenue Benchmarks by Store Type" icon={DollarSign}>
                <div className="overflow-x-auto mb-6">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/10">
                        {["Store Type", "Avg Annual Revenue", "Avg SDE", "Avg Sale Price", "SDE Multiple"].map(h => (
                          <th key={h} className="text-left text-white/40 font-medium py-2 pr-4 text-xs">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["Small Unattended (coin)", "$95,000", "$42,000", "$134,000", "3.2×"],
                        ["Mid-Size Unattended (card)", "$148,000", "$68,000", "$218,000", "3.2×"],
                        ["Attended + WDF", "$215,000", "$88,000", "$290,000", "3.3×"],
                        ["Premium Attended + WDF", "$340,000", "$142,000", "$480,000", "3.4×"],
                        ["High-Density Urban (NYC/LA)", "$420,000", "$168,000", "$580,000", "3.5×"],
                      ].map(row => (
                        <tr key={row[0]} className="border-b border-white/5">
                          {row.map((cell, i) => (
                            <td key={i} className={`py-2.5 pr-4 ${i === 0 ? "text-white/80 font-medium" : i === 2 ? "text-[#C8A661] font-semibold" : "text-white/60"}`}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-white/30 text-xs">SDE = Seller's Discretionary Earnings (owner benefit). Data represents 2025 transaction medians from WashBizHub deal database and broker-reported sales.</p>
              </Section>

              <Section id="outlook" title="Outlook 2026–2028" icon={TrendingUp}>
                <div className="text-white/70 space-y-3 text-sm leading-relaxed mb-6">
                  <p>The three-year outlook for the laundromat industry is constructive, with five key structural drivers expected to sustain above-average returns for well-positioned operators and investors.</p>
                </div>
                <div className="space-y-4 mb-6">
                  {[
                    { num: "01", title: "Continued renter household formation", desc: "US homeownership rates are projected to remain below 65% through 2028 as housing affordability challenges persist. The renter class — laundromats' core customer — continues to grow in absolute terms." },
                    { num: "02", title: "WDF revenue expansion", desc: "Wash-Dry-Fold service revenue is projected to grow 12–18% annually through 2028, driven by adoption among dual-income households who value time savings over the marginal cost of drop-off laundry service." },
                    { num: "03", title: "Technology-driven margin improvement", desc: "AI-powered predictive maintenance is reducing equipment downtime by 30–40% for early adopters. Remote monitoring and dynamic pricing are expected to add 8–12% to revenues for technology-forward operators by 2027." },
                    { num: "04", title: "Continued M&A opportunity", desc: "The boomer retirement wave has another 5–7 years to run. Industry observers estimate 8,000–12,000 laundromat ownership transfers over 2026–2031 as aging owners seek exit liquidity — sustaining a buyer's market in most geographies." },
                    { num: "05", title: "Workforce shift to self-service", desc: "Rising minimum wages in key states (CA, WA, NY, CO) are paradoxically strengthening the unattended and vended laundromat model in those markets, as operator-managed WDF competes with expensive attended labor models." },
                  ].map(({ num, title, desc }) => (
                    <div key={num} className="flex gap-4 p-4 bg-[#0A1628] border border-[#C8A661]/15 rounded-md">
                      <span className="text-[#C8A661] text-2xl font-black shrink-0" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>{num}</span>
                      <div>
                        <p className="text-white font-semibold text-sm mb-1">{title}</p>
                        <p className="text-white/55 text-xs leading-relaxed">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Download CTA */}
                <div className="bg-gradient-to-r from-[#0A1628] to-[#0d1f3c] border border-[#C8A661]/30 rounded-md p-6 flex flex-wrap gap-4 items-center justify-between">
                  <div>
                    <h3 className="text-white font-bold text-lg mb-1">Get the Full PDF Report</h3>
                    <p className="text-white/60 text-sm">Download the complete 2026 report with all charts, state-by-state data tables, and methodology appendix.</p>
                  </div>
                  <div className="flex gap-3 flex-wrap">
                    <Link href="/cleanbi-explorer">
                      <Button variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">
                        Score Your Market
                      </Button>
                    </Link>
                    <Link href="/pricing">
                      <Button className="bg-[#C8A661] text-[#0A1628] font-bold">
                        <Download className="h-4 w-4 mr-2" />
                        Download Full Report
                      </Button>
                    </Link>
                  </div>
                </div>
              </Section>

              {/* AEO Answer Box */}
              <AEOAnswerBox
                primaryQuestion="How large is the US laundromat industry in 2026?"
                directAnswer="The US laundromat industry generates approximately $5.2–5.8 billion in annual revenue across 29,500+ locations nationwide. The average laundromat produces $300,000–$500,000 per year with 20–35% net margins, making it one of the most stable cash-flow businesses in the US economy."
                additionalContext="The industry is experiencing an M&A wave driven by boomer retirements, with 3,500–4,500 location transfers expected in 2026 alone. This represents the largest generational ownership transfer in the sector's 80-year history."
                className="mb-8"
              />

              {/* FAQ */}
              <PremiumFAQSection
                faqs={[
                  { question: "How many laundromats are in the United States?", answer: "There are approximately 29,500–31,000 laundromat locations in the United States as of 2026, down from a peak of 35,000 in the 1990s. Consolidation has been offset by demand growth, keeping the sector stable." },
                  { question: "What is the average laundromat revenue per year?", answer: "The average US laundromat generates $300,000–$500,000 in annual gross revenue, with top-quartile performers in urban markets reaching $700,000–$1.2M. Revenue is highly correlated with store size (sq footage), renter density, and equipment modernity." },
                  { question: "What is the average profit margin for a laundromat?", answer: "Net profit margins for laundromats typically range from 20–35% of gross revenue, after rent, utilities, debt service, and labor. Unattended stores often achieve higher margins (28–38%) than attended stores (15–25%) due to lower labor costs, though attended stores with WDF can offset this." },
                  { question: "Is the laundromat industry growing?", answer: "The laundromat industry is projected to grow at 4.8% CAGR through 2029, driven by multi-family housing growth, apartment unit demand exceeding in-unit washer space, rising housing costs pushing more Americans into renter status, and the WDF (wash-dry-fold) service boom." },
                  { question: "How much does it cost to buy a laundromat?", answer: "Laundromats sell for $150,000–$1.5M depending on revenue, location, equipment age, and lease terms. The standard valuation is 2.5–4x annual net operating income (NOI). Use the WashBizHub Valuation Calculator to price any specific opportunity." },
                ]}
                title="Laundromat Industry Report — FAQ"
                className="mb-8"
              />

              {/* EEAT */}
              <EEATAuthorBlock
                author={{
                  publishedAt: "2026-01-01",
                  updatedAt: new Date().toISOString(),
                  sourceCount: 8,
                  showConsultCTA: true,
                }}
                className="mb-8"
              />

              {/* Internal Links */}
              <InternalLinkCluster
                links={DEFAULT_LINK_CLUSTERS.statistics}
                title="Market Intelligence Tools"
                className="mb-8"
              />

              <div className="mt-8 p-4 bg-[#0A1628] border border-white/5 rounded-md">
                <p className="text-white/30 text-xs leading-relaxed">
                  <strong className="text-white/50">Methodology:</strong> This report synthesizes data from WashBizHub's proprietary deal database (2,400+ transactions), the Coin Laundry Association Industry Surveys (2024–2025), the U.S. Bureau of Labor Statistics, U.S. Census Bureau American Community Survey, and broker-reported transaction data. Market size estimates use a combination of operator-count data and per-location revenue modeling. Revenue and transaction data are median figures from 2025 reports and may vary significantly by market, store type, and operational model. This report is for informational purposes only and does not constitute investment advice.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
