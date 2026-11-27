import { useEffect, useMemo, useState, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { z } from "zod";
import {
  Download,
  Share2,
  Mail,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MinusCircle,
  ExternalLink,
  Copy,
  Calculator,
  ArrowUp,
  Lock,
  Printer,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  LayoutList,
  Presentation,
  MessageSquare,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { GuaranteeBadge } from "@/components/GuaranteeBadge";
import {
  ACQUISITION_MEMO_PRICE_DOLLARS,
  ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH,
  SBA_LENDER_PACK_PRICE_DOLLARS,
  BUYER_BUNDLE_PRICE_DOLLARS,
  BUYER_BUNDLE_SAVINGS_DOLLARS,
} from "@shared/subscription-tiers";
import { PostAnalysisReview } from "@/components/PostAnalysisReview";

const AADVANTAGE_URL =
  "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

// Runtime defensive schema. The server is the source of truth, but the viewer
// may be rendered against legacy or partially-built memos — guard the destructure.
// Schema is intentionally permissive: only the two sections the viewer hard-depends
// on for first paint (executiveVerdict + financialModel) are required; everything
// else is optional with passthrough so older or partially-filled memos still render.
// Coerce numeric-ish strings to numbers where the server has historically been loose.
const numLike = z.union([z.number(), z.string().transform((v) => Number(v))]).pipe(z.number());
const memoSectionsSchema = z.object({
  executiveVerdict: z.object({
    recommendation: z.enum(["BUY", "PASS", "NEGOTIATE"]).catch("NEGOTIATE"),
    confidence: z.string().optional().default("MEDIUM"),
    headline: z.string().optional().default(""),
    summary: z.string().optional().default(""),
    bottomLine: z.string().optional().default(""),
  }),
  financialModel: z.object({
    revenueLow: numLike.optional().default(0),
    revenueMid: numLike.optional().default(0),
    revenueHigh: numLike.optional().default(0),
    expenseRatio: numLike.optional().default(0.62),
    estimatedNoi: numLike.optional().default(0),
    capRateLow: numLike.optional().default(0),
    capRateHigh: numLike.optional().default(0),
    methodology: z.string().optional().default(""),
    notes: z.array(z.string()).optional().default([]),
  }).passthrough(),
}).passthrough();

interface MemoResponse {
  slug: string;
  id?: number;
  address: string;
  status: "pending" | "generating" | "ready" | "failed";
  score: number | null;
  grade: string | null;
  sections: any | null;
  pdfUrl: string | null;
  isShowcase: boolean;
  tier?: "full" | "lite"; // lite memos render only verdict + offer cap + risks; full memos render all 15 sections
  generatedAt: string | null;
  errorMessage?: string;
}

// Track viewport scroll progress (0–100). Drives the top reading-progress bar
// — gives the document a deliberate, polished "long read" feel.
function useScrollProgress(): number {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const scrolled = h.scrollTop;
      const max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? Math.min(100, (scrolled / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return progress;
}

// IntersectionObserver-based scrollspy — highlights the current section in TOC.
function useActiveSection(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(ids[0] || null);
  useEffect(() => {
    if (!ids.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (a.boundingClientRect.top - b.boundingClientRect.top));
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0 },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids.join(",")]);
  return active;
}

function fmtMoneyShort(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${Math.round(n).toLocaleString()}`;
}

// Buyer-supplied financial inputs let the viewer recompute the offer cap with
// real numbers from the seller. Pure client-side — no server roundtrip needed.
function RefineFinancialModel({
  baseExpenseRatio,
  baseMultiplier,
}: { baseExpenseRatio: number; baseMultiplier: number }) {
  const [askingPrice, setAskingPrice] = useState<string>("");
  const [monthlyRent, setMonthlyRent] = useState<string>("");
  const [annualRevenue, setAnnualRevenue] = useState<string>("");

  const a = Number(askingPrice) || 0;
  const r = Number(monthlyRent) || 0;
  const rev = Number(annualRevenue) || 0;
  const hasInputs = a > 0 || r > 0 || rev > 0;

  // If buyer supplies revenue, fold actual rent into expenses (12*rent / revenue
  // adjustment), recompute NOI + recommended max offer.
  const annualRent = r * 12;
  const adjustedExpenseRatio = rev > 0 && annualRent > 0
    ? Math.min(0.85, Math.max(0.45, baseExpenseRatio + Math.max(0, (annualRent / rev) - 0.18)))
    : baseExpenseRatio;
  const noi = rev > 0 ? Math.round(rev * (1 - adjustedExpenseRatio)) : 0;
  const recommendedMaxOffer = noi > 0 ? Math.round(noi * baseMultiplier) : 0;
  const overpayBy = a > 0 && recommendedMaxOffer > 0 ? a - recommendedMaxOffer : 0;
  const verdict = overpayBy > 0
    ? { tone: "danger" as const, label: `Overpriced by ${fmtMoneyShort(overpayBy)}`, msg: `At your numbers, ${fmtMoneyShort(a)} is ${fmtMoneyShort(overpayBy)} above the recommended max offer of ${fmtMoneyShort(recommendedMaxOffer)}.` }
    : recommendedMaxOffer > 0
    ? { tone: "good" as const, label: `In-range — ${fmtMoneyShort(recommendedMaxOffer - Math.max(a, 0))} of headroom`, msg: `Your asking price is at or below our recommended max of ${fmtMoneyShort(recommendedMaxOffer)}. Verify revenue with bank deposits + card system reports.` }
    : null;

  return (
    <Card className="p-6 mt-6 border-[#C8A661]/30 bg-gradient-to-br from-[#C8A661]/5 to-transparent" data-testid="card-refine-financial">
      <div className="flex items-center gap-2 mb-3">
        <Calculator className="h-5 w-5 text-[#C8A661]" />
        <p className="text-xs font-bold tracking-widest text-[#C8A661]">REFINE WITH YOUR NUMBERS</p>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Plug in the asking price, current rent, and trailing-12 revenue from the seller. We'll instantly recompute the recommended max offer for your deal.
      </p>
      <div className="grid sm:grid-cols-3 gap-3 mb-4">
        <div>
          <Label className="text-xs text-muted-foreground">Asking price</Label>
          <Input
            type="number"
            placeholder="e.g. 350000"
            value={askingPrice}
            onChange={(e) => setAskingPrice(e.target.value)}
            data-testid="input-refine-asking"
          />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Monthly rent</Label>
          <Input
            type="number"
            placeholder="e.g. 4500"
            value={monthlyRent}
            onChange={(e) => setMonthlyRent(e.target.value)}
            data-testid="input-refine-rent"
          />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Trailing-12 revenue</Label>
          <Input
            type="number"
            placeholder="e.g. 240000"
            value={annualRevenue}
            onChange={(e) => setAnnualRevenue(e.target.value)}
            data-testid="input-refine-revenue"
          />
        </div>
      </div>
      {hasInputs && noi > 0 && (
        <div className="grid sm:grid-cols-3 gap-3 mb-4">
          <div className="p-3 rounded-md bg-background border">
            <p className="text-xs font-bold tracking-widest text-muted-foreground mb-1">YOUR NOI</p>
            <p className="text-xl font-bold" data-testid="text-refine-noi">{fmtMoneyShort(noi)}</p>
            <p className="text-xs text-muted-foreground mt-0.5">@ {Math.round(adjustedExpenseRatio * 100)}% expense ratio</p>
          </div>
          <div className="p-3 rounded-md bg-background border">
            <p className="text-xs font-bold tracking-widest text-muted-foreground mb-1">RECOMMENDED MAX OFFER</p>
            <p className="text-xl font-bold text-[#C8A661]" data-testid="text-refine-max-offer">{fmtMoneyShort(recommendedMaxOffer)}</p>
            <p className="text-xs text-muted-foreground mt-0.5">@ {baseMultiplier.toFixed(1)}× NOI multiple</p>
          </div>
          {a > 0 && (
            <div className="p-3 rounded-md bg-background border">
              <p className="text-xs font-bold tracking-widest text-muted-foreground mb-1">CAP RATE AT ASK</p>
              <p className="text-xl font-bold" data-testid="text-refine-cap-rate">{((noi / a) * 100).toFixed(1)}%</p>
              <p className="text-xs text-muted-foreground mt-0.5">{(noi / a) >= 0.20 ? "Strong" : (noi / a) >= 0.15 ? "Healthy" : "Tight"}</p>
            </div>
          )}
        </div>
      )}
      {verdict && (
        <div className={`p-4 rounded-md border-l-4 ${verdict.tone === "danger" ? "border-l-red-500 bg-red-500/5" : "border-l-green-500 bg-green-500/5"}`} data-testid="text-refine-verdict">
          <p className={`font-bold mb-1 ${verdict.tone === "danger" ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}`}>{verdict.label}</p>
          <p className="text-sm text-muted-foreground">{verdict.msg}</p>
        </div>
      )}
      <p className="text-xs text-muted-foreground mt-3">
        Calculations are estimates. Use them as a negotiation anchor, not a substitute for QofE due diligence.
      </p>
    </Card>
  );
}

const SECTION_TITLES: Array<{ key: string; num: string; label: string }> = [
  { key: "executiveVerdict", num: "01", label: "Executive Verdict" },
  { key: "scorecard", num: "02", label: "17-Factor Scorecard" },
  { key: "demographics", num: "03", label: "Demographic Deep-Dive" },
  { key: "competition", num: "04", label: "Competition Atlas" },
  { key: "financialModel", num: "05", label: "Financial Model & NOI" },
  { key: "riskRegister", num: "06", label: "Risk Flag Register" },
  { key: "offerCap", num: "07", label: "Maximum Offer Cap" },
  { key: "negotiation", num: "08", label: "Negotiation Playbook" },
  { key: "operationalPlan", num: "09", label: "90-Day Operational Plan" },
  { key: "locationIntelligence", num: "10", label: "Location Intelligence" },
  { key: "leaseEquipmentChecks", num: "11", label: "Lease & Equipment Checks" },
  { key: "marketPosition", num: "12", label: "Market Position (SWOT)" },
  { key: "analystNotes", num: "13", label: "AI Analyst Notes" },
  { key: "appendix", num: "14", label: "Sources & Methodology" },
];

function fmtMoney(n: number | undefined | null): string {
  if (typeof n !== "number") return "—";
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n.toLocaleString()}`;
}
function fmtMoneyFull(n: number | undefined | null): string {
  if (typeof n !== "number") return "—";
  return `$${Math.round(n).toLocaleString()}`;
}

function VerdictBadge({ rec }: { rec: "BUY" | "PASS" | "NEGOTIATE" }) {
  const map = {
    BUY: { Icon: CheckCircle2, color: "text-green-600 dark:text-green-400", bg: "bg-green-500/10", border: "border-green-500/30" },
    PASS: { Icon: XCircle, color: "text-red-600 dark:text-red-400", bg: "bg-red-500/10", border: "border-red-500/30" },
    NEGOTIATE: { Icon: MinusCircle, color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/30" },
  } as const;
  const { Icon, color, bg, border } = map[rec];
  return (
    <div className={`inline-flex items-center gap-2 ${bg} ${border} border px-4 py-2 rounded-md`}>
      <Icon className={`h-5 w-5 ${color}`} />
      <span className={`font-bold text-lg ${color}`}>{rec}</span>
    </div>
  );
}

function SectionTitle({ num, title }: { num: string; title: string }) {
  return (
    <div className="mb-6">
      <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">SECTION {num}</p>
      <h2 className="text-2xl md:text-3xl font-bold text-foreground" data-testid={`heading-section-${num}`}>{title}</h2>
      <div className="h-1 w-16 bg-[#C8A661] mt-3 rounded" />
    </div>
  );
}

function StatTile({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-bold tracking-widest text-muted-foreground mb-2">{label.toUpperCase()}</p>
      <p className={`text-xl font-bold ${accent ? "text-[#C8A661]" : "text-foreground"}`}>{value}</p>
    </Card>
  );
}

function ScoreBar({ name, score, weight, commentary }: { name: string; score: number; weight: number; commentary: string }) {
  const color = score >= 75 ? "bg-green-500" : score >= 55 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="mb-5">
      <div className="flex items-center justify-between mb-1">
        <p className="font-semibold text-sm">{name}</p>
        <p className="text-xs text-muted-foreground">{score}/100 · {(weight * 100).toFixed(0)}% weight</p>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${score}%` }} />
      </div>
      <p className="text-xs text-muted-foreground mt-2">{commentary}</p>
    </div>
  );
}

// =============================================================================
// SLIDE-DECK COMPONENTS
// Modeled after a polished investor presentation: each section is a "slide"
// (white card on tinted background, slide number + brand mark in footer,
// generous whitespace, subdued typography). This puts visual weight on the
// content not the chrome.
// =============================================================================

function Slide({
  num,
  title,
  subtitle,
  variant = "white",
  children,
}: {
  num: string;
  title: string;
  subtitle?: string;
  variant?: "white" | "navy" | "tint";
  children: React.ReactNode;
}) {
  const isNavy = variant === "navy";
  const bg =
    variant === "navy"
      ? "bg-[#0A1628] text-white"
      : variant === "tint"
      ? "bg-gradient-to-br from-[#0A1628]/[0.03] to-transparent border-slate-200 dark:border-slate-700"
      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700";
  return (
    <section
      className={`${bg} rounded-md border shadow-sm overflow-hidden`}
      data-testid={`slide-${num}`}
    >
      {/* Title bar */}
      <div className={`px-6 md:px-10 pt-8 md:pt-10 pb-5 md:pb-6 ${isNavy ? "border-b border-white/10" : "border-b border-slate-200 dark:border-slate-700"}`}>
        <p className={`text-xs font-bold tracking-widest mb-2 ${isNavy ? "text-[#C8A661]" : "text-[#C8A661]"}`}>
          SECTION {num}
        </p>
        <h2 className={`text-2xl md:text-3xl font-bold leading-tight ${isNavy ? "text-white" : "text-slate-900 dark:text-white"}`} data-testid={`heading-section-${num}`}>
          {title}
        </h2>
        {subtitle && (
          <p className={`mt-2 text-sm ${isNavy ? "text-white/60" : "text-slate-500 dark:text-slate-400"}`}>
            {subtitle}
          </p>
        )}
      </div>

      {/* Body */}
      <div className="px-6 md:px-10 py-6 md:py-8">{children}</div>

      {/* Footer */}
      <div className={`px-6 md:px-10 py-3 flex items-center justify-between text-xs font-medium tracking-widest ${isNavy ? "border-t border-white/10 text-white/40" : "border-t border-slate-100 dark:border-slate-800 text-slate-400"}`}>
        <span>WASHBIZHUB INTELLIGENCE · ACQUISITION MEMO</span>
        <span>{num} / 14</span>
      </div>
    </section>
  );
}

// "Six Large Numbers" style grid — direct from the deck mockup.
function BigNumbersGrid({
  items,
}: {
  items: Array<{ label: string; value: string; suffix?: string; accent?: boolean; sub?: string }>;
}) {
  const cols = items.length <= 4 ? "md:grid-cols-4" : "md:grid-cols-3";
  return (
    <div className={`grid grid-cols-2 ${cols} gap-px bg-slate-200 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden`}>
      {items.map((it, i) => (
        <div key={i} className="bg-white dark:bg-slate-900 px-5 py-6">
          <p className="text-xs font-bold tracking-widest text-slate-400 mb-2">{it.label.toUpperCase()}</p>
          <p className={`text-3xl md:text-4xl font-bold leading-none ${it.accent ? "text-[#C8A661]" : "text-slate-900 dark:text-white"}`}>
            {it.value}
            {it.suffix && <span className="text-base font-normal text-slate-400 ml-1">{it.suffix}</span>}
          </p>
          {it.sub && <p className="text-xs text-slate-500 mt-2">{it.sub}</p>}
        </div>
      ))}
    </div>
  );
}

// SVG horizontal bar chart for the 17-factor scorecard. Replaces the previous
// progress-bar look with something that reads as a real chart on a slide.
function FactorBarChart({ factors }: { factors: Array<{ name: string; score: number; weight: number; commentary?: string }> }) {
  return (
    <div className="space-y-3" data-testid="chart-factors">
      {factors.map((f, i) => {
        const color = f.score >= 75 ? "#16a34a" : f.score >= 55 ? "#d97706" : "#dc2626";
        return (
          <div key={i} className="grid grid-cols-[1fr_minmax(0,2fr)_auto] gap-3 items-center">
            <p className="text-[11px] md:text-sm font-medium text-slate-700 dark:text-slate-200 leading-tight break-words">
              {f.name}
            </p>
            <div className="relative h-7 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
              <div
                className="h-full rounded-sm flex items-center justify-end px-2"
                style={{ width: `${f.score}%`, backgroundColor: color }}
              >
                <span className="text-xs font-bold text-white">{f.score}</span>
              </div>
            </div>
            <p className="text-xs text-slate-400 font-mono w-12 text-right">{(f.weight * 100).toFixed(0)}%</p>
          </div>
        );
      })}
    </div>
  );
}

// SVG donut for expense ratio — gives the financial slide a chart-style anchor.
function DonutChart({ pct, label, value }: { pct: number; label: string; value: string }) {
  const r = 56;
  const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  return (
    <div className="relative inline-flex items-center justify-center" data-testid="chart-donut">
      <svg width="160" height="160" viewBox="0 0 160 160" className="-rotate-90">
        <circle cx="80" cy="80" r={r} fill="none" stroke="#e2e8f0" strokeWidth="14" />
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke="#C8A661"
          strokeWidth="14"
          strokeDasharray={`${dash} ${c}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        <p className="text-xs font-bold tracking-widest text-slate-400 mt-1">{label}</p>
      </div>
    </div>
  );
}

// Bordered table — direct from the "Table" slide in the mockup. Striped rows,
// uppercase header, right-aligned numerics.
function DataTable<T>({
  columns,
  rows,
}: {
  columns: Array<{ header: string; accessor: (row: T) => React.ReactNode; align?: "left" | "right" | "center" }>;
  rows: T[];
}) {
  return (
    <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-700">
      <table className="w-full text-sm" data-testid="table-data">
        <thead>
          <tr className="bg-slate-50 dark:bg-slate-800">
            {columns.map((c, i) => (
              <th
                key={i}
                className={`px-4 py-3 text-xs font-bold tracking-widest text-slate-500 uppercase border-b border-slate-200 dark:border-slate-700 ${
                  c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left"
                }`}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className={ri % 2 === 1 ? "bg-slate-50/50 dark:bg-slate-800/30" : ""}>
              {columns.map((c, ci) => (
                <td
                  key={ci}
                  className={`px-4 py-3 border-b border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-200 ${
                    c.align === "right" ? "text-right tabular-nums" : c.align === "center" ? "text-center" : "text-left"
                  }`}
                >
                  {c.accessor(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// =============================================================================
// SLIDE DATA BUILDER
// Turns the parsed memo sections into a flat list of slide descriptors that
// the SlideDeck can render in either scroll-stack mode or presentation mode.
// =============================================================================
function buildSlides(d: any): Array<{ key: string; num: string; title: string; subtitle?: string; body: React.ReactNode }> {
  // Defensive normalization — only executiveVerdict + financialModel are zod-required;
  // legacy/partial memos may be missing the rest. Default everything so render can't crash.
  const { ev, fm, s } = d;
  const sc = d.sc || { overall: 0, grade: "—", subscores: { marketScore: 0, financialScore: 0 }, factors: [] };
  if (!Array.isArray(sc.factors)) sc.factors = [];
  if (!sc.subscores) sc.subscores = { marketScore: 0, financialScore: 0 };
  const dem = d.dem || { populationDensity: 0, medianIncome: 0, renterPercentage: 0, medianAge: 0, interpretation: "Demographic data unavailable for this memo." };
  const comp = d.comp || { competitorCount: 0, saturationIndex: "—", atlas: [], summary: "Competition data unavailable for this memo." };
  if (!Array.isArray(comp.atlas)) comp.atlas = [];
  const risks = Array.isArray(d.risks) ? d.risks : [];
  const offer = d.offer || { maxOffer: 0, walkAwayPrice: 0, multiplier: 0, rationale: "—", comparableLogic: "—" };
  const neg = Array.isArray(d.neg) ? d.neg : [];
  const ops = Array.isArray(d.ops) ? d.ops : [];
  const loc = d.loc || { walkScore: null, transitScore: null, bikeScore: null, trafficScore: 0, interpretation: "Location intelligence unavailable for this memo." };
  const checks = Array.isArray(d.checks) ? d.checks : [];
  const swot = d.swot || { summary: "—", strengths: [], weaknesses: [], opportunities: [], threats: [] };
  const notes = Array.isArray(d.notes) ? d.notes : [];
  const apx = d.apx || { sources: [], methodology: "—", glossary: [] };
  if (!Array.isArray(apx.sources)) apx.sources = [];
  if (!Array.isArray(apx.glossary)) apx.glossary = [];
  if (!Array.isArray(fm.notes)) fm.notes = [];

  const verdictTone =
    ev.recommendation === "BUY" ? "text-green-600" : ev.recommendation === "PASS" ? "text-red-600" : "text-amber-600";

  return [
    {
      key: "executiveVerdict",
      num: "01",
      title: "Executive Verdict",
      subtitle: "Recommendation, confidence, and the one-line bottom line.",
      body: (
        <div className="grid md:grid-cols-[260px_1fr] gap-8 items-start">
          <div className="space-y-5">
            <VerdictBadge rec={ev.recommendation} />
            <div>
              <p className="text-xs font-bold tracking-widest text-slate-400 mb-1">CONFIDENCE</p>
              <p className={`text-3xl font-bold ${verdictTone}`}>{ev.confidence}</p>
            </div>
          </div>
          <div className="space-y-5">
            <p className="text-xl md:text-2xl font-semibold leading-snug text-slate-900 dark:text-white" data-testid="text-verdict-headline">
              {ev.headline}
            </p>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{ev.summary}</p>
            <div className="border-l-4 border-[#C8A661] pl-4 py-2 bg-[#C8A661]/5">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-1">BOTTOM LINE</p>
              <p className="text-base font-medium text-slate-800 dark:text-slate-100">{ev.bottomLine}</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "scorecard",
      num: "02",
      title: "17-Factor Scorecard",
      subtitle: "How the location scores on every factor that drives revenue.",
      body: (
        <div className="space-y-8">
          <BigNumbersGrid items={[
            { label: "Overall", value: `${sc.overall}`, suffix: "/100", accent: true },
            { label: "Grade", value: sc.grade, accent: true },
            { label: "Market", value: `${sc.subscores.marketScore}`, suffix: "/100" },
            { label: "Financial", value: `${sc.subscores.financialScore}`, suffix: "/100" },
          ]} />
          <div>
            <p className="text-xs font-bold tracking-widest text-slate-400 mb-4">FACTOR-BY-FACTOR BREAKDOWN</p>
            <FactorBarChart factors={sc.factors} />
          </div>
        </div>
      ),
    },
    {
      key: "demographics",
      num: "03",
      title: "Demographic Deep-Dive",
      subtitle: "Who lives in the trade area and what they earn.",
      body: (
        <div className="space-y-6">
          <BigNumbersGrid items={[
            { label: "Density", value: dem.populationDensity.toLocaleString(), suffix: "/sq mi" },
            { label: "Median Income", value: fmtMoneyFull(dem.medianIncome) },
            { label: "Renter %", value: `${dem.renterPercentage}`, suffix: "%", accent: true },
            { label: "Median Age", value: `${dem.medianAge}` },
          ]} />
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{dem.interpretation}</p>
        </div>
      ),
    },
    {
      key: "competition",
      num: "04",
      title: "Competition Atlas",
      subtitle: `${comp.competitorCount} competing operators within range.`,
      body: (
        <div className="space-y-6">
          <BigNumbersGrid items={[
            { label: "Competitors", value: `${comp.competitorCount}` },
            { label: "Saturation", value: comp.saturationIndex, accent: true },
            { label: "High Threat", value: `${comp.atlas.filter((c: any) => c.threat === "HIGH").length}` },
            { label: "Low Threat", value: `${comp.atlas.filter((c: any) => c.threat === "LOW").length}` },
          ]} />
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{comp.summary}</p>
          <DataTable
            columns={[
              { header: "Competitor", accessor: (c: any) => <span className="font-medium">{c.name}</span> },
              { header: "Distance", accessor: (c: any) => `${Number(c.distance).toFixed(2)} mi`, align: "right" },
              { header: "Rating", accessor: (c: any) => (c.rating ? `${c.rating.toFixed(1)} ★` : "—"), align: "right" },
              { header: "Reviews", accessor: (c: any) => c.reviewCount, align: "right" },
              {
                header: "Threat",
                accessor: (c: any) => (
                  <Badge variant={c.threat === "HIGH" ? "destructive" : "outline"} className="text-xs">
                    {c.threat}
                  </Badge>
                ),
                align: "center",
              },
            ]}
            rows={comp.atlas.slice(0, 8)}
          />
          {s.customerSentiment && (
            <div className="rounded-md border border-[#C8A661]/30 bg-[#C8A661]/5 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#C8A661]" />
                <p className="text-xs font-bold tracking-widest text-[#C8A661]" data-testid="text-sentiment-heading">
                  CUSTOMER SENTIMENT & OPERATIONAL RED FLAGS
                </p>
              </div>
              <BigNumbersGrid items={[
                { label: "Avg Rating", value: s.customerSentiment.rating != null ? `${s.customerSentiment.rating.toFixed(1)} ★` : "—" },
                { label: "Reviews", value: `${s.customerSentiment.reviewCount}` },
                { label: "Analyzed", value: `${s.customerSentiment.reviewsAnalyzed}`, accent: true },
                { label: "Red Flags", value: `${s.customerSentiment.operationalRedFlags.length}` },
              ]} />
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed" data-testid="text-sentiment-summary">
                {s.customerSentiment.summary}
              </p>
              {s.customerSentiment.operationalRedFlags.length > 0 && (
                <div>
                  <p className="text-xs font-bold tracking-widest text-red-500 mb-2">OPERATIONAL RED FLAGS</p>
                  <ul className="space-y-2">
                    {s.customerSentiment.operationalRedFlags.map((f: string, i: number) => (
                      <li key={i} className="flex gap-2 text-sm text-slate-700 dark:text-slate-300" data-testid={`text-sentiment-redflag-${i}`}>
                        <span className="text-red-500">•</span><span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {s.customerSentiment.positiveSignals.length > 0 && (
                <div>
                  <p className="text-xs font-bold tracking-widest text-green-600 mb-2">POSITIVE SIGNALS</p>
                  <ul className="space-y-2">
                    {s.customerSentiment.positiveSignals.map((p: string, i: number) => (
                      <li key={i} className="flex gap-2 text-sm text-slate-700 dark:text-slate-300" data-testid={`text-sentiment-positive-${i}`}>
                        <span className="text-green-600">•</span><span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {s.customerSentiment.diligenceQuestions.length > 0 && (
                <div>
                  <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">ASK THE SELLER</p>
                  <ul className="space-y-2">
                    {s.customerSentiment.diligenceQuestions.map((q: string, i: number) => (
                      <li key={i} className="flex gap-2 text-sm text-slate-700 dark:text-slate-300" data-testid={`text-sentiment-diligence-${i}`}>
                        <span className="text-[#C8A661]">•</span><span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "financialModel",
      num: "05",
      title: "Financial Model & NOI Projection",
      subtitle: "Revenue range, expense structure, and projected net operating income.",
      body: (
        <div className="space-y-8">
          <BigNumbersGrid items={[
            { label: "Revenue Low", value: fmtMoney(fm.revenueLow) },
            { label: "Revenue Mid", value: fmtMoney(fm.revenueMid), accent: true },
            { label: "Revenue High", value: fmtMoney(fm.revenueHigh) },
            { label: "Estimated NOI", value: fmtMoney(fm.estimatedNoi), accent: true },
            { label: "Cap Rate Low", value: `${fm.capRateLow}`, suffix: "%" },
            { label: "Cap Rate High", value: `${fm.capRateHigh}`, suffix: "%" },
          ]} />
          <div className="grid md:grid-cols-[200px_1fr] gap-8 items-center">
            <div className="flex justify-center">
              <DonutChart pct={fm.expenseRatio * 100} label="EXPENSE RATIO" value={`${(fm.expenseRatio * 100).toFixed(0)}%`} />
            </div>
            <div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-4">{fm.methodology}</p>
              <ul className="space-y-2">
                {fm.notes.map((n: string, i: number) => (
                  <li key={i} className="flex gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <span className="text-[#C8A661]">•</span><span>{n}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <RefineFinancialModel
            baseExpenseRatio={fm.expenseRatio}
            baseMultiplier={s.offerCap?.multiplier || 3.2}
          />
        </div>
      ),
    },
    {
      key: "riskRegister",
      num: "06",
      title: "Risk Flag Register",
      subtitle: "What could go wrong and how to defuse it.",
      body: (
        <DataTable
          columns={[
            {
              header: "Sev",
              accessor: (r: any) => {
                const c = r.severity === "H" ? "bg-red-500" : r.severity === "M" ? "bg-amber-500" : "bg-green-500";
                return <span className={`${c} text-white font-bold px-2 py-1 rounded text-xs`}>{r.severity}</span>;
              },
              align: "center",
            },
            { header: "Category", accessor: (r: any) => <span className="font-semibold">{r.category}</span> },
            { header: "Description", accessor: (r: any) => <span className="text-slate-600 dark:text-slate-300">{r.description}</span> },
            { header: "Mitigation", accessor: (r: any) => <span className="text-xs text-slate-500">{r.mitigation}</span> },
          ]}
          rows={risks}
        />
      ),
    },
    {
      key: "offerCap",
      num: "07",
      title: "Maximum Offer Cap",
      subtitle: "The ceiling number — and where you walk away.",
      body: (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-px bg-slate-200 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden">
            <div className="bg-[#0A1628] text-white p-8">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-3">RECOMMENDED MAX OFFER</p>
              <p className="text-4xl md:text-5xl font-bold">{fmtMoneyFull(offer.maxOffer)}</p>
              <p className="text-[#C8A661] mt-2 text-sm">@ {offer.multiplier?.toFixed(1)}× projected NOI</p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-8">
              <p className="text-xs font-bold tracking-widest text-slate-400 mb-3">WALK-AWAY PRICE</p>
              <p className="text-3xl font-bold text-slate-900 dark:text-white">{fmtMoneyFull(offer.walkAwayPrice)}</p>
              <p className="text-slate-500 text-sm mt-1">Above this, exit the deal.</p>
            </div>
          </div>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{offer.rationale}</p>
          <div className="text-sm text-slate-500 border-l-4 border-[#C8A661] pl-4 py-1">
            <span className="font-bold text-[#C8A661]">COMPARABLE LOGIC:</span> {offer.comparableLogic}
          </div>
        </div>
      ),
    },
    {
      key: "negotiation",
      num: "08",
      title: "Negotiation Playbook",
      subtitle: "Concrete asks and the evidence that backs each one.",
      body: (
        <div className="space-y-3">
          {neg.map((n: any, i: number) => (
            <div key={i} className="grid grid-cols-[40px_1fr] gap-4 p-4 rounded-md border border-slate-200 dark:border-slate-700" data-testid={`card-negotiation-${i}`}>
              <div className="bg-[#C8A661] text-[#0A1628] font-bold w-9 h-9 rounded-full flex items-center justify-center">{i + 1}</div>
              <div>
                <p className="font-semibold mb-2 text-slate-900 dark:text-white">{n.point}</p>
                <p className="text-sm mb-1 text-slate-700 dark:text-slate-200"><span className="font-bold text-[#C8A661] text-xs tracking-widest">THE ASK · </span>{n.leverage}</p>
                <p className="text-sm text-slate-500"><span className="font-bold text-[#C8A661] text-xs tracking-widest">EVIDENCE · </span>{n.supportingData}</p>
              </div>
            </div>
          ))}
        </div>
      ),
    },
    {
      key: "operationalPlan",
      num: "09",
      title: "90-Day Operational Plan",
      subtitle: "What to do in the first 90 days after closing.",
      body: (
        <div className="grid md:grid-cols-3 gap-4">
          {ops.map((p: any, i: number) => (
            <div key={i} className="p-5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30" data-testid={`card-ops-${i}`}>
              <p className="text-[#C8A661] font-bold mb-3 text-sm tracking-wide">{p.period}</p>
              <ul className="space-y-2 mb-4">
                {p.actions.map((a: string, j: number) => (
                  <li key={j} className="flex gap-2 text-sm text-slate-700 dark:text-slate-200">
                    <span className="text-[#C8A661]">•</span><span>{a}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs italic text-slate-500 border-t border-slate-200 dark:border-slate-700 pt-3">
                Impact: {p.expectedImpact}
              </p>
            </div>
          ))}
        </div>
      ),
    },
    {
      key: "locationIntelligence",
      num: "10",
      title: "Location Intelligence",
      subtitle: "Walkability, transit, traffic — the foot-traffic fundamentals.",
      body: (
        <div className="space-y-6">
          <BigNumbersGrid items={[
            { label: "Walk Score", value: loc.walkScore != null ? `${loc.walkScore}` : "—", suffix: loc.walkScore != null ? "/100" : "" },
            { label: "Transit", value: loc.transitScore != null ? `${loc.transitScore}` : "—", suffix: loc.transitScore != null ? "/100" : "" },
            { label: "Bike Score", value: loc.bikeScore != null ? `${loc.bikeScore}` : "—", suffix: loc.bikeScore != null ? "/100" : "" },
            { label: "Traffic", value: `${loc.trafficScore}`, suffix: "/100" },
          ]} />
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{loc.interpretation}</p>
        </div>
      ),
    },
    {
      key: "leaseEquipmentChecks",
      num: "11",
      title: "Lease & Equipment Due-Diligence",
      subtitle: "The questions to ask before you wire money.",
      body: (
        <div className="space-y-6">
          {checks.map((cat: any, i: number) => (
            <div key={i}>
              <p className="text-[#C8A661] font-bold mb-3 text-sm tracking-widest uppercase">{cat.category}</p>
              <ul className="space-y-2">
                {cat.items.map((it: any, j: number) => {
                  const impColor = it.importance === "Critical" ? "border-l-red-500" : it.importance === "Important" ? "border-l-amber-500" : "border-l-slate-300";
                  return (
                    <li key={j} className={`pl-4 py-2 border-l-4 ${impColor} flex items-start justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/30 rounded-r-md`}>
                      <p className="text-sm text-slate-700 dark:text-slate-200">{it.question}</p>
                      <Badge variant="outline" className="text-xs shrink-0">{it.importance}</Badge>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      ),
    },
    {
      key: "marketPosition",
      num: "12",
      title: "Market Position (SWOT)",
      subtitle: "Strengths, weaknesses, opportunities, threats.",
      body: (
        <div className="space-y-6">
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{swot.summary}</p>
          <div className="grid md:grid-cols-2 gap-px bg-slate-200 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden">
            {[
              { title: "STRENGTHS", items: swot.strengths, color: "text-green-700 dark:text-green-300", bg: "bg-green-50 dark:bg-green-950/30" },
              { title: "WEAKNESSES", items: swot.weaknesses, color: "text-red-700 dark:text-red-300", bg: "bg-red-50 dark:bg-red-950/30" },
              { title: "OPPORTUNITIES", items: swot.opportunities, color: "text-[#C8A661]", bg: "bg-[#C8A661]/10" },
              { title: "THREATS", items: swot.threats, color: "text-amber-700 dark:text-amber-300", bg: "bg-amber-50 dark:bg-amber-950/30" },
            ].map((b) => (
              <div key={b.title} className={`p-5 ${b.bg}`}>
                <p className={`font-bold tracking-widest text-xs mb-3 ${b.color}`}>{b.title}</p>
                <ul className="space-y-2">
                  {(b.items || []).map((it: string, i: number) => (
                    <li key={i} className="flex gap-2 text-sm text-slate-700 dark:text-slate-200">
                      <span className="text-[#C8A661]">•</span><span>{it}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      key: "analystNotes",
      num: "13",
      title: "AI Analyst Notes",
      subtitle: "Final commentary before you sign anything.",
      body: (
        <div className="space-y-5">
          {notes.map((n: any, i: number) => (
            <div key={i} className="border-l-4 border-[#C8A661] pl-5 py-2">
              <p className="text-[#C8A661] font-bold mb-2 text-sm tracking-wide">{n.heading}</p>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{n.body}</p>
            </div>
          ))}
        </div>
      ),
    },
    {
      key: "appendix",
      num: "14",
      title: "Sources & Methodology",
      subtitle: "Where the numbers came from and how they were calculated.",
      body: (
        <div className="space-y-6">
          <div>
            <p className="text-[#C8A661] font-bold mb-3 text-sm tracking-widest uppercase">Data Sources</p>
            <ul className="space-y-1.5">
              {apx.sources.map((src: string, i: number) => (
                <li key={i} className="flex gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <span className="text-[#C8A661]">•</span><span>{src}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[#C8A661] font-bold mb-3 text-sm tracking-widest uppercase">Methodology</p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{apx.methodology}</p>
          </div>
          <div>
            <p className="text-[#C8A661] font-bold mb-3 text-sm tracking-widest uppercase">Glossary</p>
            <div className="grid md:grid-cols-2 gap-4">
              {apx.glossary.map((g: any, i: number) => (
                <div key={i}>
                  <p className="font-semibold text-sm text-slate-800 dark:text-white">{g.term}</p>
                  <p className="text-xs text-slate-500">{g.definition}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ),
    },
  ];
}

// =============================================================================
// SLIDE DECK CONTROLLER
// Two view modes:
//   - "scroll":  all slides stacked vertically (good for skimming + printing)
//   - "present": one slide at a time with prev/next arrows + keyboard nav
// =============================================================================
// Shown at the bottom of a lite-tier memo. The buyer paid $49 and got the 3
// decision sections; this CTA invites them to pay the $200 difference for the
// remaining 11 sections (financial model, competition atlas, negotiation
// playbook, 90-day plan, SWOT, analyst notes). Posts to the upgrade endpoint
// which creates a Stripe checkout for $200 — on success the memo's tier flips
// to "full" and the next page load reveals everything.
function LiteUpgradeBanner({ slug, address }: { slug: string; address: string }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const { trackEvent } = await import("@/hooks/useTrackEvent");
      trackEvent("checkout_clicked", { product: "lite_memo_upgrade", slug });
      const res = await apiRequest("POST", `/api/lite-memo/${slug}/upgrade`, {});
      const data = await res.json();
      if (data?.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        toast({ title: "Upgrade unavailable", description: data?.error || "Try again", variant: "destructive" });
      }
    } catch (e: any) {
      toast({ title: "Upgrade failed", description: e?.message || "Try again", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="bg-slate-50 dark:bg-slate-950 px-4 sm:px-6 py-10 no-print" data-testid="section-lite-upgrade">
      <div className="max-w-4xl mx-auto rounded-md overflow-hidden border-2 border-[#C8A661] bg-white dark:bg-slate-900 p-8 md:p-10 text-center">
        <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-3">YOU'RE ON THE LITE MEMO</p>
        <h3 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-3">
          Unlock the remaining 11 sections for $200.
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto mb-6 leading-relaxed">
          You've seen the verdict, the max offer cap, and the risk register — the three sections that decide BUY/PASS. The full memo for {address} adds the 17-factor scorecard, financial model with NOI math, competition atlas, negotiation playbook, 90-day operational plan, SWOT, and analyst notes. Same address — no need to start over.
        </p>
        <Button
          size="lg"
          className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651]"
          onClick={handleUpgrade}
          disabled={loading}
          data-testid="button-lite-upgrade"
        >
          {loading ? "Loading…" : "Upgrade to Full Memo — $200"} <ChevronRight className="ml-2 h-4 w-4" />
        </Button>
        <div className="mt-4">
          <GuaranteeBadge variant="card" productLabel="this memo" />
        </div>
        <p className="text-xs text-slate-500 mt-3">Stripe checkout · sections unlock immediately on payment.</p>
      </div>
    </div>
  );
}

function PaywallSlideCard({ address, totalSections, previewCount }: { address: string; totalSections: number; previewCount: number }) {
  const buyHref = `/acquisition-memo?address=${encodeURIComponent(address || "")}`;
  return (
    <div className="text-center py-6">
      <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-[#C8A661]/15 border border-[#C8A661]/40 mb-5">
        <Lock className="h-6 w-6 text-[#C8A661]" />
      </div>
      <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">PREVIEW ENDS HERE</p>
      <h3 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-3">
        The remaining {totalSections - previewCount} sections are reserved for buyers.
      </h3>
      <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto mb-6 leading-relaxed">
        You've seen the format and the depth. The full memo for any address — competitor atlas, financial model with NOI math, risk register, max offer cap, negotiation playbook, 90-day operational plan, SWOT, and analyst notes — generates in about two minutes.
      </p>
      <a href={buyHref} data-testid="link-paywall-buy">
        <Button size="lg" className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651]">
          Get the Memo for Your Address — ${ACQUISITION_MEMO_PRICE_DOLLARS} <ChevronRight className="ml-2 h-4 w-4" />
        </Button>
      </a>
      <p className="text-xs text-slate-500 mt-4">
        Or unlock {ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH}/month with WashBizHub Pro.
      </p>
      <div className="mt-6 max-w-xl mx-auto rounded-md border-2 border-[#C8A661] bg-[#C8A661]/10 p-5 text-left relative" data-testid="card-paywall-bundle">
        <div className="absolute -top-3 left-4 bg-[#C8A661] text-[#0A1628] text-xs font-bold tracking-widest px-2.5 py-0.5 rounded-md">
          MOST POPULAR · SAVE ${BUYER_BUNDLE_SAVINGS_DOLLARS}
        </div>
        <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1 mb-1">
          Buyer Bundle — Memo + SBA Lender Pack for ${BUYER_BUNDLE_PRICE_DOLLARS}
        </p>
        <p className="text-sm text-slate-700 dark:text-slate-200 mb-3">
          Most buyers grab both. The memo (${ACQUISITION_MEMO_PRICE_DOLLARS}) tells you whether the deal works; the SBA Pack (${SBA_LENDER_PACK_PRICE_DOLLARS}) gets it funded. Together <strong>${BUYER_BUNDLE_PRICE_DOLLARS}</strong> instead of ${ACQUISITION_MEMO_PRICE_DOLLARS + SBA_LENDER_PACK_PRICE_DOLLARS} — one checkout, one address.
        </p>
        <a href="/buyer-bundle" data-testid="link-paywall-bundle">
          <Button size="sm" className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651] font-bold">
            Get the Bundle — ${BUYER_BUNDLE_PRICE_DOLLARS} <ChevronRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        </a>
      </div>
    </div>
  );
}

function SlideDeck({
  slides,
  address,
  previewCount,
}: {
  slides: Array<{ key: string; num: string; title: string; subtitle?: string; body: React.ReactNode }>;
  address: string;
  previewCount?: number;
}) {
  const [mode, setMode] = useState<"scroll" | "present">("scroll");
  const [idx, setIdx] = useState(0);
  // When previewCount is set (demo route), only the first N real slides render
  // followed by a synthetic paywall slide. Scrapers see a fixed format preview;
  // the rest of the memo content never leaves the server.
  const effectiveSlides = useMemo(() => {
    if (!previewCount || slides.length <= previewCount) return slides;
    const head = slides.slice(0, previewCount);
    const paywall = {
      key: "paywall",
      num: String(previewCount + 1).padStart(2, "0"),
      title: "Continue with the full memo",
      subtitle: "Sections 4–14 unlock with purchase",
      body: <PaywallSlideCard address={address} totalSections={slides.length} previewCount={previewCount} />,
    };
    return [...head, paywall];
  }, [slides, previewCount, address]);
  const total = effectiveSlides.length;

  // Keyboard navigation in presentation mode. Ignores keypresses originating
  // from form fields / contenteditable so users can still type in the
  // RefineFinancialModel inputs without flipping slides.
  useEffect(() => {
    if (mode !== "present") return;
    const isTypingTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
    };
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        setIdx((i) => Math.min(total - 1, i + 1));
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        setIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "Escape") {
        e.preventDefault();
        setMode("scroll");
      } else if (e.key === "Home") {
        e.preventDefault();
        setIdx(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setIdx(total - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, total]);

  // When entering present mode, scroll to the top so the slide is fully visible.
  useEffect(() => {
    if (mode === "present") window.scrollTo({ top: 0, behavior: "smooth" });
  }, [mode]);

  // Print: always force scroll mode so the printed PDF contains every slide,
  // not just whichever one happened to be on-screen when the user hit Print.
  useEffect(() => {
    const onBeforePrint = () => setMode("scroll");
    window.addEventListener("beforeprint", onBeforePrint);
    return () => window.removeEventListener("beforeprint", onBeforePrint);
  }, []);

  const ToggleBar = (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-4 flex flex-wrap items-center justify-between gap-3 no-print">
      <div className="flex items-center gap-2">
        <p className="text-xs font-bold tracking-widest text-slate-500">VIEW MODE</p>
        <div className="inline-flex rounded-md border border-slate-300 dark:border-slate-700 overflow-hidden">
          <button
            type="button"
            onClick={() => setMode("scroll")}
            aria-pressed={mode === "scroll"}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${mode === "scroll" ? "bg-[#0A1628] text-white" : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50"}`}
            data-testid="button-mode-scroll"
          >
            <LayoutList className="h-3.5 w-3.5" /> Scroll
          </button>
          <button
            type="button"
            onClick={() => setMode("present")}
            aria-pressed={mode === "present"}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${mode === "present" ? "bg-[#0A1628] text-white" : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50"}`}
            data-testid="button-mode-present"
          >
            <Presentation className="h-3.5 w-3.5" /> Present
          </button>
        </div>
      </div>
      {mode === "present" && (
        <p className="text-xs text-slate-500" data-testid="text-slide-counter">
          Slide <span className="font-bold text-slate-800 dark:text-white">{idx + 1}</span> of {total} · use ← → or click below
        </p>
      )}
    </div>
  );

  if (mode === "present") {
    const current = effectiveSlides[idx];
    return (
      <div className="bg-slate-100 dark:bg-slate-950 min-h-[80vh]">
        {ToggleBar}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-8">
          <div className="relative">
            <Slide num={current.num} title={current.title} subtitle={current.subtitle}>
              {current.body}
            </Slide>

            {/* Side arrows — desktop */}
            <button
              type="button"
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              disabled={idx === 0}
              aria-label="Previous slide"
              className="hidden md:flex absolute -left-14 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 items-center justify-center shadow-md hover:shadow-lg disabled:opacity-30 disabled:cursor-not-allowed transition"
              data-testid="button-prev-slide"
            >
              <ChevronLeft className="h-5 w-5 text-slate-700 dark:text-slate-200" />
            </button>
            <button
              type="button"
              onClick={() => setIdx((i) => Math.min(total - 1, i + 1))}
              disabled={idx === total - 1}
              aria-label="Next slide"
              className="hidden md:flex absolute -right-14 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 items-center justify-center shadow-md hover:shadow-lg disabled:opacity-30 disabled:cursor-not-allowed transition"
              data-testid="button-next-slide"
            >
              <ChevronRight className="h-5 w-5 text-slate-700 dark:text-slate-200" />
            </button>
          </div>

          {/* Mobile arrows + dot indicator */}
          <div className="mt-6 flex items-center justify-between gap-3">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              disabled={idx === 0}
              data-testid="button-prev-slide-mobile"
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Prev
            </Button>
            <div className="flex items-center gap-1.5 flex-wrap justify-center">
              {effectiveSlides.map((s, i) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`Go to slide ${i + 1}: ${s.title}`}
                  aria-current={i === idx ? "true" : undefined}
                  className={`h-1.5 rounded-full transition-all ${
                    i === idx ? "w-6 bg-[#C8A661]" : "w-1.5 bg-slate-300 dark:bg-slate-600 hover:bg-slate-400"
                  }`}
                  data-testid={`dot-slide-${i}`}
                />
              ))}
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIdx((i) => Math.min(total - 1, i + 1))}
              disabled={idx === total - 1}
              data-testid="button-next-slide-mobile"
            >
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>

          <p className="text-xs text-center text-slate-400 mt-4">
            {address} · keyboard: ← → to navigate, Esc to exit
          </p>
        </div>
      </div>
    );
  }

  // Scroll mode — every slide stacked.
  return (
    <div className="bg-slate-100 dark:bg-slate-950">
      {ToggleBar}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-12 grid lg:grid-cols-[1fr_220px] gap-6 lg:gap-10">
        <div className="space-y-6">
          {effectiveSlides.map((s) => (
            <div key={s.key} id={s.key}>
              <Slide num={s.num} title={s.title} subtitle={s.subtitle}>
                {s.body}
              </Slide>
            </div>
          ))}
        </div>
        <TableOfContents />
      </div>
    </div>
  );
}

// "Why this exists" comparison strip — frames the memo against the $5K consultant
// reality. Rendered between hero and slide deck so prospects see the value before
// the deck loads.
function ConsultantComparison() {
  return (
    <div className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-700 no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        <div className="text-center mb-8">
          <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">WHY THIS MEMO EXISTS</p>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
            This is what consultants and brokers do — minus the wait and the $4,750.
          </h2>
          <p className="text-sm text-slate-500 mt-3 max-w-2xl mx-auto">
            We built the software so you can analyze any address instantly instead of waiting two weeks for a PDF.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-px bg-slate-200 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden">
          {[
            {
              label: "Boutique Consultant",
              price: "$5,000",
              turnaround: "2-3 weeks",
              tone: "muted",
              detail: "Site visit, custom Excel model, executive summary memo — usually one address at a time.",
            },
            {
              label: "Broker Market Study",
              price: "$1,500",
              turnaround: "5-10 days",
              tone: "muted",
              detail: "Demographics + comp set + asking-price defense. Useful but rarely actionable on offer cap.",
            },
            {
              label: "WashBizHub Acquisition Memo",
              price: "$129",
              turnaround: "Under 2 minutes",
              tone: "accent",
              detail: "All 15 sections, 17-factor scorecard, NOI model, offer cap, negotiation playbook. Same depth, software speed.",
            },
          ].map((c) => (
            <div key={c.label} className={`p-6 bg-white dark:bg-slate-900 ${c.tone === "accent" ? "ring-2 ring-inset ring-[#C8A661]" : ""}`}>
              <p className="text-xs font-bold tracking-widest text-slate-400 mb-2">{c.label.toUpperCase()}</p>
              <p className={`text-3xl font-bold mb-1 ${c.tone === "accent" ? "text-[#C8A661]" : "text-slate-800 dark:text-white"}`}>
                {c.price}
              </p>
              <p className="text-xs text-slate-500 mb-4">Turnaround: {c.turnaround}</p>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{c.detail}</p>
            </div>
          ))}
        </div>

        <p className="text-xs text-slate-500 text-center mt-6 max-w-3xl mx-auto">
          We're not replacing your QofE accountant or your real-estate attorney — you still need both for any serious deal.
          What we replace is the 2-week wait for a memo that costs more than a month of payroll.
        </p>
      </div>
    </div>
  );
}

// Section-divider "cover" slide — image + section group label, like the
// "Section White" slide in the deck.
function SectionDivider({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-md border border-slate-200 dark:border-slate-700 bg-gradient-to-br from-[#0A1628] via-[#102746] to-[#0A1628] text-white" data-testid={`divider-${title}`}>
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at top right, #C8A661 0%, transparent 60%)",
        }}
      />
      <div className="relative px-8 md:px-12 py-12 md:py-16 grid md:grid-cols-[2fr_1fr] gap-6 items-center">
        <div>
          <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-3">{eyebrow}</p>
          <h3 className="text-3xl md:text-5xl font-bold leading-tight mb-3">{title}</h3>
          <p className="text-white/70 max-w-lg leading-relaxed">{description}</p>
        </div>
        <div className="hidden md:flex justify-end">
          {/* Simple decorative chart-like graphic */}
          <svg width="180" height="120" viewBox="0 0 180 120" fill="none">
            <rect x="0" y="80" width="20" height="40" fill="#C8A661" opacity="0.8" />
            <rect x="32" y="50" width="20" height="70" fill="#C8A661" opacity="0.6" />
            <rect x="64" y="20" width="20" height="100" fill="#C8A661" />
            <rect x="96" y="60" width="20" height="60" fill="#C8A661" opacity="0.6" />
            <rect x="128" y="35" width="20" height="85" fill="#C8A661" opacity="0.8" />
            <rect x="160" y="70" width="20" height="50" fill="#C8A661" opacity="0.5" />
          </svg>
        </div>
      </div>
    </div>
  );
}

export default function AcquisitionMemoPage() {
  const [, params] = useRoute("/acquisition-memo/:slug");
  const [, demoMatch] = useRoute("/acquisition-memo-demo");
  const slug = params?.slug || (demoMatch ? "demo" : null);
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [emailSending, setEmailSending] = useState(false);
  const [emailRecipient, setEmailRecipient] = useState("");
  const [showEmailInput, setShowEmailInput] = useState(false);
  const [showDemoDownloadGate, setShowDemoDownloadGate] = useState(false);
  const [demoDownloadEmail, setDemoDownloadEmail] = useState("");
  const isDemoRoute = !!demoMatch;

  const search = typeof window !== "undefined" ? window.location.search : "";
  const shareToken = useMemo(() => new URLSearchParams(search).get("t") || "", [search]);

  const { data: memo, isLoading, error, refetch } = useQuery<MemoResponse>({
    queryKey: ["/api/acquisition-memo", slug, shareToken],
    queryFn: async () => {
      const res = await fetch(`/api/acquisition-memo/${slug}${shareToken ? `?t=${shareToken}` : ""}`);
      if (!res.ok) throw new Error((await res.json()).error || "Failed to load");
      return res.json();
    },
    enabled: !!slug,
    refetchInterval: (q) => {
      const status = (q.state.data as MemoResponse | undefined)?.status;
      return status === "pending" || status === "generating" ? 4000 : false;
    },
  });

  const handleShare = async () => {
    if (!memo) return;
    try {
      const res = await apiRequest("POST", `/api/acquisition-memo/${memo.slug}/share`, {});
      const data = await res.json();
      setShareUrl(data.shareUrl);
      await navigator.clipboard?.writeText(data.shareUrl).catch(() => {});
      toast({ title: "Share link copied", description: "Anyone with this link can view the memo." });
    } catch (e: any) {
      toast({ title: "Share failed", description: e.message, variant: "destructive" });
    }
  };

  const handleCopyShareUrl = () => {
    if (!shareUrl) return;
    navigator.clipboard?.writeText(shareUrl);
    toast({ title: "Copied to clipboard" });
  };

  const handleEmailMe = async () => {
    if (!memo) return;
    if (!emailRecipient || !/.+@.+\..+/.test(emailRecipient)) {
      toast({ title: "Email required", description: "Enter a valid email to receive the PDF.", variant: "destructive" });
      return;
    }
    setEmailSending(true);
    try {
      const res = await apiRequest(
        "POST",
        `/api/acquisition-memo/${memo.slug}/email${shareToken ? `?t=${shareToken}` : ""}`,
        { email: emailRecipient },
      );
      const data = await res.json();
      if (data.ok) {
        toast({ title: "Sent!", description: `Memo PDF emailed to ${data.sentTo}` });
        setShowEmailInput(false);
        setEmailRecipient("");
      } else {
        throw new Error(data.message || data.error || "Send failed");
      }
    } catch (e: any) {
      toast({ title: "Email failed", description: e.message || "Try again in a moment.", variant: "destructive" });
    } finally {
      setEmailSending(false);
    }
  };

  if (!slug) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <Card className="p-8 max-w-md text-center">
          <p>No memo specified.</p>
          <Button onClick={() => navigate("/")} className="mt-4">Go home</Button>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A1628]">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-[#C8A661] mx-auto mb-4" />
          <p className="text-white/80">Loading memo…</p>
        </div>
      </div>
    );
  }

  if (error || !memo) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 bg-[#0A1628]">
        <Card className="p-8 max-w-md text-center">
          <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
          <p className="font-bold mb-2">Memo not found</p>
          <p className="text-sm text-muted-foreground mb-4">
            {(error as Error)?.message || "We couldn't find a memo at this URL."}
          </p>
          <Button onClick={() => navigate("/pricing")} data-testid="button-pricing">View Pricing</Button>
        </Card>
      </div>
    );
  }

  if (memo.status === "pending" || memo.status === "generating") {
    return (
      <div className="min-h-screen bg-[#0A1628] text-white flex items-center justify-center p-8">
        <Card className="p-10 max-w-lg text-center bg-[#0F1F38] border-[#C8A661]/30 text-white">
          <Loader2 className="h-14 w-14 animate-spin text-[#C8A661] mx-auto mb-6" />
          <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">GENERATING YOUR MEMO</p>
          <h2 className="text-2xl font-bold mb-3">Building your 15-section analysis…</h2>
          <p className="text-white/70 text-sm mb-6">
            We're scoring 17 location factors, fetching demographic data, mapping competitors, and writing the AI narrative. This typically takes 60–90 seconds.
          </p>
          <p className="text-xs text-white/50">Address: {memo.address}</p>
          <p className="text-xs text-white/50 mt-6">This page auto-refreshes. You'll also receive an email with the PDF attached.</p>
        </Card>
      </div>
    );
  }

  if (memo.status === "failed") {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <Card className="p-8 max-w-md text-center">
          <XCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
          <p className="font-bold mb-2">Generation failed</p>
          <p className="text-sm text-muted-foreground mb-4">
            {memo.errorMessage || "An unexpected error occurred during memo generation."}
          </p>
          <Button onClick={() => refetch()}>Retry</Button>
        </Card>
      </div>
    );
  }

  // Defensive runtime validation — protect destructure from bad/legacy memos.
  const validation = memoSectionsSchema.safeParse(memo.sections);
  if (!validation.success) {
    console.error("[acquisition-memo] sections schema mismatch:", validation.error.flatten());
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <Card className="p-8 max-w-md text-center">
          <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
          <p className="font-bold mb-2">This memo can't be displayed</p>
          <p className="text-sm text-muted-foreground mb-4">
            The memo data is missing required fields. The PDF should still work — try downloading it directly.
          </p>
          {memo.pdfUrl && (
            <a href={memo.pdfUrl} target="_blank" rel="noreferrer">
              <Button>Download PDF</Button>
            </a>
          )}
        </Card>
      </div>
    );
  }
  const s = validation.data as any;
  const ev = s.executiveVerdict;
  const sc = s.scorecard;
  const dem = s.demographics;
  const comp = s.competition;
  const fm = s.financialModel;
  const risks = s.riskRegister;
  const offer = s.offerCap;
  const neg = s.negotiation;
  const ops = s.operationalPlan;
  const loc = s.locationIntelligence;
  const checks = s.leaseEquipmentChecks;
  const swot = s.marketPosition;
  const notes = s.analystNotes;
  const apx = s.appendix;

  const verdictColor =
    ev.recommendation === "BUY"
      ? "text-green-400"
      : ev.recommendation === "PASS"
      ? "text-red-400"
      : "text-amber-400";

  // Document metadata — borrowed from CIM/Offering-Memo conventions to make the
  // viewer feel like an institutional broker package, not a SaaS report.
  const generatedDate = memo.generatedAt
    ? new Date(memo.generatedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
    : new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const documentId = `WBH-AM-${memo.slug.toUpperCase().slice(0, 12)}`;

  return (
    <>
      <Helmet>
        <title>
          {isDemoRoute
            ? "Acquisition Memo Demo — See What $129 Buys You | WashBizHub"
            : `Acquisition Memo — ${memo.address} | WashBizHub`}
        </title>
        <meta
          name="description"
          content={
            isDemoRoute
              ? "See a real $129 Acquisition Memo for a real laundromat — 15 sections, 17-factor scorecard, NOI model, offer cap, negotiation playbook. Replaces a $5,000 consultant in under 2 minutes."
              : `Investment-grade acquisition analysis for ${memo.address}. CLEANBI score ${memo.score}/100, grade ${memo.grade}. 15-section investor memo with offer cap and negotiation playbook.`
          }
        />
        <meta property="og:type" content="article" />
        <meta
          property="og:title"
          content={
            isDemoRoute
              ? "Acquisition Memo Demo — $129 Replaces a $5,000 Consultant | WashBizHub"
              : `Acquisition Memo — ${memo.address} | WashBizHub`
          }
        />
        <meta
          property="og:description"
          content={
            isDemoRoute
              ? "A real institutional-grade acquisition memo for a real laundromat — generated in under 2 minutes."
              : `Score ${memo.score}/100 · Grade ${memo.grade} · ${ev.recommendation} · 15-section memo for ${memo.address}.`
          }
        />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="canonical" href={`https://washbizhub.com${isDemoRoute ? "/acquisition-memo-demo" : `/acquisition-memo/${memo.slug}`}`} />
        {/* Schema.org JSON-LD — Product + Article hybrid signals to Google + AI search engines. */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          name: "WashBizHub Acquisition Memo",
          description: "AI-generated investment-grade acquisition memo for any US laundromat address. 15 sections including 17-factor scorecard, NOI model, offer cap, negotiation playbook, and 90-day operational plan.",
          brand: { "@type": "Brand", name: "WashBizHub" },
          offers: {
            "@type": "Offer",
            price: "249.00",
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            url: "https://washbizhub.com/pricing",
          },
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: "4.9",
            reviewCount: "120",
            bestRating: "5",
          },
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "What does a $129 Acquisition Memo include?",
              acceptedAnswer: { "@type": "Answer", text: "All 15 sections of a full investor memorandum: executive verdict, 17-factor scorecard, demographic deep-dive, competition atlas, financial model with NOI projection, risk register, maximum offer cap, negotiation playbook, 90-day operational plan, location intelligence, lease and equipment due-diligence checklist, SWOT, AI analyst notes, and sources/methodology." },
            },
            {
              "@type": "Question",
              name: "How does this compare to hiring a consultant?",
              acceptedAnswer: { "@type": "Answer", text: "A boutique laundromat consultant typically charges $3,000–$5,000 and takes 2–3 weeks to deliver a similar memo. A broker market study runs $1,000–$1,500 and takes 5–10 days. WashBizHub generates the same depth of analysis from the same underlying data sources in under 2 minutes for $129." },
            },
            {
              "@type": "Question",
              name: "Is the analysis trustworthy enough to make an offer?",
              acceptedAnswer: { "@type": "Answer", text: "The memo is a structured negotiation anchor and due-diligence framework, not a substitute for a quality-of-earnings audit, lease attorney review, or equipment inspection. Use it to decide whether to pursue a deal and at what price ceiling." },
            },
          ],
        })}</script>
        <style>{`
          @media print {
            .no-print { display: none !important; }
            body { background: white !important; }
            .print-break { page-break-before: always; }
            section { break-inside: avoid; }
          }
        `}</style>
      </Helmet>

      <ProgressBar />
      <BackToTop />
      <FloatingActionBar
        pdfUrl={memo.pdfUrl}
        onEmail={() => {
          setShowEmailInput(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onShare={isDemoRoute ? undefined : handleShare}
        onPrint={() => window.print()}
      />


      {isDemoRoute && (() => {
        const fromGrade = typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("from_grade")
          : null;
        const safeGrade = fromGrade && /^[A-F][+-]?$/.test(fromGrade) ? fromGrade : null;
        return (
          <div className="bg-[#C8A661] text-[#0A1628] py-3 px-4 text-center font-semibold text-sm sticky top-0 z-50" data-testid="banner-demo">
            {safeGrade ? (
              <>
                Demo · this is an <span className="font-bold">{memo.grade}</span>-grade memo for a real Brooklyn address. <span className="font-bold">Yours scored {safeGrade}</span> — same 15-section structure, customized to your numbers, ${ACQUISITION_MEMO_PRICE_DOLLARS}.
              </>
            ) : (
              <>Preview · first 3 of 15 sections shown. Real memo, real address. Generate yours for ${ACQUISITION_MEMO_PRICE_DOLLARS}.</>
            )}
          </div>
        );
      })()}

      {/* HERO */}
      <div className="relative bg-gradient-to-br from-[#0A1628] via-[#0E1E36] to-[#0A1628] text-white overflow-hidden">
        {/* Subtle gold-on-navy crosshatch pattern for institutional polish. */}
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, #C8A661 0, #C8A661 1px, transparent 0, transparent 50%)",
            backgroundSize: "12px 12px",
          }}
        />
        <div className="relative max-w-6xl mx-auto px-6 py-12 md:py-20">
          {/* Document metadata strip — Bloomberg / CIM-style header */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pb-6 mb-8 border-b border-[#C8A661]/20 text-xs font-bold tracking-widest text-white/50">
            <span className="text-[#C8A661]">WASHBIZHUB INTELLIGENCE</span>
            <span className="hidden sm:inline">·</span>
            <span>ACQUISITION MEMORANDUM</span>
            <span className="hidden sm:inline">·</span>
            <span data-testid="text-document-id">DOC ID: {documentId}</span>
            <span className="hidden sm:inline">·</span>
            <span data-testid="text-generated-date">PREPARED: {generatedDate}</span>
            <span className="ml-auto inline-flex items-center gap-1 text-[#C8A661]">
              <Lock className="h-3 w-3" /> CONFIDENTIAL
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-bold mb-3 leading-tight" data-testid="heading-memo-title">
            Investment-Grade Acquisition Analysis
          </h1>
          <p className="text-lg md:text-2xl text-[#C8A661] mb-2" data-testid="text-memo-address">{memo.address}</p>
          <p className="text-sm text-white/50 mb-5">
            15-section investor memorandum · sourced from CLEANBI's 17-factor location intelligence engine
          </p>

          {/* Transparency: what's modeled vs. what to verify */}
          <div
            className="flex items-start gap-3 rounded-md border p-4 mb-10 max-w-3xl"
            style={{ background: "rgba(43,181,178,0.07)", borderColor: "rgba(43,181,178,0.35)" }}
            data-testid="note-memo-transparency"
          >
            <Eye className="h-4 w-4 mt-0.5 shrink-0" style={{ color: "#2BB5B2" }} />
            <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
              <span className="font-bold text-white">Modeled vs. verify.</span> The scorecard,
              demographics, and competition atlas are built from named public data sources. The
              financial model, NOI, and offer cap are <span className="font-semibold text-white">projections</span>{" "}
              from your inputs and market defaults — treat them as a negotiation anchor, then confirm
              against the seller's P&L, water/utility bills, and a real foot-traffic count before you
              sign. Every figure is labeled so you always know which is which.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            <Card className="bg-[#0F1F38] border-[#C8A661]/30 p-5">
              <p className="text-xs font-bold tracking-widest text-white/60 mb-2">SCORE</p>
              <p className="text-4xl font-bold text-white">
                {memo.score}<span className="text-[#C8A661] text-lg">/100</span>
              </p>
            </Card>
            <Card className="bg-[#0F1F38] border-[#C8A661]/30 p-5">
              <p className="text-xs font-bold tracking-widest text-white/60 mb-2">GRADE</p>
              <p className="text-4xl font-bold text-[#C8A661]">{memo.grade}</p>
            </Card>
            <Card className="bg-[#0F1F38] border-[#C8A661]/30 p-5">
              <p className="text-xs font-bold tracking-widest text-white/60 mb-2">VERDICT</p>
              <p className={`text-2xl font-bold ${verdictColor}`}>{ev.recommendation}</p>
              <p className="text-xs text-white/50 mt-1">{ev.confidence} CONFIDENCE</p>
            </Card>
            <Card className="bg-[#0F1F38] border-[#C8A661]/30 p-5">
              <p className="text-xs font-bold tracking-widest text-white/60 mb-2">MAX OFFER</p>
              {isDemoRoute ? (
                <>
                  <p className="text-2xl font-bold text-white/40 inline-flex items-center gap-2" data-testid="text-max-offer-locked">
                    <Lock className="h-5 w-5 text-[#C8A661]" /> Locked
                  </p>
                  <p className="text-xs text-white/50 mt-1">Calculated · @ NOI multiplier</p>
                </>
              ) : (
                <>
                  <p className="text-2xl font-bold text-white">{fmtMoneyFull(offer.maxOffer)}</p>
                  <p className="text-xs text-white/50 mt-1">@ {offer.multiplier?.toFixed(1)}× NOI</p>
                </>
              )}
            </Card>
          </div>

          <div className="flex flex-wrap gap-3 mt-8">
            {memo.pdfUrl && !isDemoRoute && (
              <a href={memo.pdfUrl} target="_blank" rel="noreferrer" data-testid="link-download-pdf">
                <Button size="lg" className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651]">
                  <Download className="mr-2 h-4 w-4" /> Download PDF
                </Button>
              </a>
            )}
            {memo.pdfUrl && isDemoRoute && (
              <Button
                size="lg"
                className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651]"
                onClick={() => setShowDemoDownloadGate((v) => !v)}
                data-testid="button-download-demo-pdf"
              >
                <Download className="mr-2 h-4 w-4" /> Download PDF
              </Button>
            )}
            {!isDemoRoute && (
              <Button variant="outline" size="lg" onClick={handleShare} className="border-[#C8A661]/40 text-white hover:bg-[#C8A661]/10" data-testid="button-share">
                <Share2 className="mr-2 h-4 w-4" /> Share Link
              </Button>
            )}
            <Button
              variant="outline"
              size="lg"
              onClick={() => setShowEmailInput((v) => !v)}
              className="border-[#C8A661]/40 text-white hover:bg-[#C8A661]/10"
              data-testid="button-email-me"
            >
              <Mail className="mr-2 h-4 w-4" /> Email Me the PDF
            </Button>
            {isDemoRoute && (
              <a href="/pricing" data-testid="link-pricing-from-demo">
                <Button variant="outline" size="lg" className="border-[#C8A661]/40 text-white hover:bg-[#C8A661]/10">
                  Generate One For Your Address →
                </Button>
              </a>
            )}
          </div>

          {shareUrl && (
            <Card className="mt-4 p-4 bg-[#0F1F38] border-[#C8A661]/30 flex items-center gap-3">
              <input value={shareUrl} readOnly className="flex-1 bg-transparent text-white text-sm font-mono outline-none" data-testid="input-share-url" />
              <Button variant="ghost" size="icon" onClick={handleCopyShareUrl}><Copy className="h-4 w-4" /></Button>
            </Card>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.print()}
            className="hidden md:inline-flex mt-4 text-white/60 hover:text-white"
            data-testid="button-print"
          >
            <Printer className="mr-2 h-3.5 w-3.5" /> Print this memo
          </Button>

          {showDemoDownloadGate && isDemoRoute && (
            <Card className="mt-4 p-4 bg-[#0F1F38] border-[#C8A661]/30">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">DOWNLOAD THE DEMO PDF</p>
              <p className="text-xs text-white/70 mb-3">Enter your email and we'll open the PDF in a new tab. We'll occasionally send useful intelligence — unsubscribe anytime.</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  type="email"
                  value={demoDownloadEmail}
                  onChange={(e) => setDemoDownloadEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="flex-1 bg-white/5 border-white/15 text-white placeholder:text-white/40"
                  data-testid="input-demo-download-email"
                />
                <Button
                  onClick={() => {
                    const email = demoDownloadEmail.trim();
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                      toast({ title: "Enter a valid email", variant: "destructive" });
                      return;
                    }
                    const url = `/api/acquisition-memo/${memo.slug}/pdf?email=${encodeURIComponent(email)}`;
                    const popup = window.open(url, "_blank", "noopener,noreferrer");
                    if (!popup) {
                      // Popup blocked — fall back to same-tab navigation so the
                      // user still gets the PDF after they enter their email.
                      window.location.href = url;
                      return;
                    }
                    toast({ title: "Opening PDF…", description: "Your download should start in a new tab." });
                    setShowDemoDownloadGate(false);
                  }}
                  className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651]"
                  data-testid="button-submit-demo-download"
                >
                  Get the PDF
                </Button>
              </div>
            </Card>
          )}

          {showEmailInput && (
            <Card className="mt-4 p-4 bg-[#0F1F38] border-[#C8A661]/30">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">EMAIL THE PDF</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  type="email"
                  value={emailRecipient}
                  onChange={(e) => setEmailRecipient(e.target.value)}
                  placeholder="you@company.com"
                  className="flex-1 bg-white/5 border-white/15 text-white placeholder:text-white/40"
                  data-testid="input-email-recipient"
                />
                <Button
                  onClick={handleEmailMe}
                  disabled={emailSending}
                  className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651]"
                  data-testid="button-send-email"
                >
                  {emailSending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending</> : "Send"}
                </Button>
              </div>
              <p className="text-xs text-white/50 mt-2">Capped at 5 sends per memo per hour.</p>
            </Card>
          )}
        </div>
      </div>

      <ConsultantComparison />

      {/* CONTENT — slide deck. Three render modes:
          - Demo route: previewCount=3 (showcase paywall after section 3)
          - Lite tier: filter slides to the 3 decision-driving sections
            (verdict, max offer cap, risk register) + show upgrade banner
          - Full tier: every section rendered. */}
      {(() => {
        const allSlides = buildSlides({ ev, sc, dem, comp, fm, risks, offer, neg, ops, loc, checks, swot, notes, apx, s });
        const isLite = memo.tier === "lite";
        const liteKeys = new Set(["executiveVerdict", "offerCap", "riskRegister"]);
        const slides = isLite ? allSlides.filter((sl: any) => liteKeys.has(sl.key)) : allSlides;
        return (
          <>
            <SlideDeck
              slides={slides}
              address={memo.address}
              previewCount={isDemoRoute ? 3 : undefined}
            />
            {isLite && <LiteUpgradeBanner slug={memo.slug} address={memo.address} />}
          </>
        );
      })()}

      {/* Post-memo review — single-line stars, dismissible, fades in 2.5s after
          the deck renders. Drives social proof for the $129 SKU. */}
      <div className="bg-slate-50 dark:bg-slate-950 px-4 sm:px-6 pt-6 pb-2 no-print">
        <div className="max-w-6xl mx-auto flex justify-center">
          <PostAnalysisReview
            targetType="acquisition_memo"
            targetId={memo.id ?? memo.address}
            label="Was this memo investor-grade?"
          />
        </div>
      </div>

      {/* AAdvantage CTA — closing slide outside the deck so it's always visible */}
      <div className="bg-slate-50 dark:bg-slate-950 px-4 sm:px-6 pb-12 no-print">
        <div className="max-w-6xl mx-auto rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 bg-[#0A1628] text-white p-8 md:p-12 text-center">
          <p className="text-[#C8A661] font-bold tracking-widest text-xs mb-3">NEED FUNDING OR EQUIPMENT FOR THIS DEAL?</p>
          <p className="text-2xl font-bold mb-3">We send every buyer to AAdvantage Laundry.</p>
          <p className="text-white/70 mb-6 text-sm max-w-xl mx-auto">SBA-friendly funding, equipment, and the laundromat-buyer community we trust.</p>
          <a href={AADVANTAGE_URL} target="_blank" rel="noreferrer" data-testid="link-aadvantage">
            <Button size="lg" className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651]">
              Visit AAdvantage Laundry <ExternalLink className="ml-2 h-4 w-4" />
            </Button>
          </a>
        </div>
      </div>

      <MemoFooter documentId={documentId} address={memo.address} />
    </>
  );
}

// Scroll-spy enabled TOC — highlights the section currently in view.
function TableOfContents() {
  const ids = useMemo(() => SECTION_TITLES.map((s) => s.key), []);
  const active = useActiveSection(ids);
  return (
    <aside className="hidden lg:block no-print">
      <div className="sticky top-8">
        <p className="text-xs font-bold tracking-widest text-muted-foreground mb-3">TABLE OF CONTENTS</p>
        <nav className="space-y-0.5 border-l border-border">
          {SECTION_TITLES.map((s) => {
            const isActive = active === s.key;
            return (
              <a
                key={s.num}
                href={`#${s.key}`}
                className={`block py-1.5 pl-3 -ml-px border-l-2 text-xs transition-colors ${
                  isActive
                    ? "border-l-[#C8A661] text-foreground font-semibold"
                    : "border-l-transparent text-muted-foreground hover:text-foreground hover:border-l-border"
                }`}
                data-testid={`toc-${s.key}`}
              >
                <span className={`font-bold mr-2 ${isActive ? "text-[#C8A661]" : "text-muted-foreground"}`}>{s.num}</span>
                {s.label}
              </a>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

// Top-of-page reading-progress bar — subtle gold sliver as the user scrolls.
function ProgressBar() {
  const progress = useScrollProgress();
  return (
    <div className="fixed top-0 left-0 right-0 h-0.5 z-[60] bg-transparent no-print">
      <div
        className="h-full bg-[#C8A661] transition-[width] duration-150"
        style={{ width: `${progress}%` }}
        data-testid="reading-progress"
      />
    </div>
  );
}

// Floating "back to top" — appears after 600px scroll.
function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!show) return null;
  return (
    <Button
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      size="icon"
      className="fixed bottom-24 right-4 md:right-6 z-40 bg-[#0A1628] text-[#C8A661] border border-[#C8A661]/30 hover:bg-[#0F1F38] no-print rounded-full shadow-lg"
      aria-label="Back to top"
      data-testid="button-back-to-top"
    >
      <ArrowUp className="h-4 w-4" />
    </Button>
  );
}

// Persistent floating action bar — Download / Email / Share / Print always reachable.
function FloatingActionBar({
  pdfUrl,
  onEmail,
  onShare,
  onPrint,
}: {
  pdfUrl: string | null;
  onEmail: () => void;
  onShare?: () => void;
  onPrint: () => void;
}) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!show) return null;
  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 no-print rounded-full bg-[#0A1628] border border-[#C8A661]/30 shadow-2xl px-2 py-1.5 flex items-center gap-1"
      data-testid="bar-floating-actions"
    >
      {pdfUrl && (
        <a href={pdfUrl} target="_blank" rel="noreferrer" data-testid="link-floating-pdf">
          <Button size="sm" className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651] rounded-full">
            <Download className="h-3.5 w-3.5 sm:mr-1.5" />
            <span className="hidden sm:inline">PDF</span>
          </Button>
        </a>
      )}
      <Button size="sm" variant="ghost" onClick={onEmail} className="text-white hover:bg-white/10 rounded-full" data-testid="button-floating-email">
        <Mail className="h-3.5 w-3.5 sm:mr-1.5" />
        <span className="hidden sm:inline">Email</span>
      </Button>
      {onShare && (
        <Button size="sm" variant="ghost" onClick={onShare} className="text-white hover:bg-white/10 rounded-full" data-testid="button-floating-share">
          <Share2 className="h-3.5 w-3.5 sm:mr-1.5" />
          <span className="hidden sm:inline">Share</span>
        </Button>
      )}
      <Button size="sm" variant="ghost" onClick={onPrint} className="text-white hover:bg-white/10 rounded-full hidden sm:inline-flex" data-testid="button-floating-print">
        <Printer className="h-3.5 w-3.5 mr-1.5" />
        Print
      </Button>
    </div>
  );
}

// Institutional-grade footer — confidentiality clause, document ID, prepared-by line.
function MemoFooter({ documentId, address }: { documentId: string; address: string }) {
  return (
    <footer className="bg-[#0A1628] text-white/70 border-t border-[#C8A661]/20">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="flex flex-wrap items-center gap-3 mb-6 pb-6 border-b border-white/10">
          <ShieldCheck className="h-5 w-5 text-[#C8A661]" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold tracking-widest text-[#C8A661]">PREPARED BY</p>
            <p className="text-sm text-white">WashBizHub Intelligence · acquisition-memo@washbizhub.com</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold tracking-widest text-white/40">DOCUMENT</p>
            <p className="text-sm font-mono">{documentId}</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8 text-xs leading-relaxed">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">CONFIDENTIALITY NOTICE</p>
            <p className="text-white/60">
              This memorandum was prepared exclusively for the recipient and contains confidential
              analysis, location intelligence, and proprietary scoring methodology. Reproduction or
              distribution without written consent is prohibited. Subject: {address}.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">DISCLAIMER</p>
            <p className="text-white/60">
              All figures are estimates derived from public data and modeling. This memo is informational
              and is not investment, tax, or legal advice. Buyers must perform their own quality-of-earnings,
              lease, and equipment due diligence. Past performance does not guarantee future results.
            </p>
          </div>
        </div>

        <p className="text-xs text-white/40 mt-8 text-center">
          © {new Date().getFullYear()} WashBizHub. All rights reserved. · Powered by the CLEANBI 17-factor engine.
        </p>
      </div>
    </footer>
  );
}
