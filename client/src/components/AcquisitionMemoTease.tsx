import { Lock, Mail, Download, Share2, FileText, Loader2, Sparkles, ShieldCheck, ArrowRight, CheckCircle2, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured } from "@/lib/analytics";
import { ACQUISITION_MEMO_PRICE_DOLLARS } from "@shared/subscription-tiers";

interface Props {
  address?: string;
  score?: number;
  grade?: string;
  email?: string;
}

const RECENT_GRADES_KEY = "cleanbi_recent_grades";
const PREVIEW_CACHE_PREFIX = "memo_preview_v1:";

interface PreviewData {
  verdict: {
    recommendation: "BUY" | "PASS" | "NEGOTIATE";
    confidence: "HIGH" | "MEDIUM" | "LOW";
    headline: string;
    summary: string;
    bottomLine: string;
  };
  offerCap: {
    multiplier: number;
    rationale: string;
  };
}

function readMostRecentGrade(): { address: string; score: number; grade: string } | null {
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(RECENT_GRADES_KEY) : null;
    if (!raw) return null;
    const list = JSON.parse(raw) as Array<{ address: string; score: number; grade: string }>;
    if (!Array.isArray(list) || !list.length) return null;
    return list[0];
  } catch {
    return null;
  }
}

function readCachedPreview(address: string): PreviewData | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(`${PREVIEW_CACHE_PREFIX}${address.toLowerCase()}`);
    if (!raw) return null;
    return JSON.parse(raw) as PreviewData;
  } catch {
    return null;
  }
}

function writeCachedPreview(address: string, data: PreviewData) {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(`${PREVIEW_CACHE_PREFIX}${address.toLowerCase()}`, JSON.stringify(data));
  } catch {
    // localStorage full or disabled — fine, just lose the cache
  }
}

const RECOMMENDATION_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  BUY: { bg: "bg-emerald-500", text: "text-white", label: "BUY" },
  NEGOTIATE: { bg: "bg-[#C8A661]", text: "text-[#0A1628]", label: "NEGOTIATE" },
  PASS: { bg: "bg-rose-500", text: "text-white", label: "PASS" },
};

const SECTIONS: Array<{ num: string; title: string; teaser: string; locked: boolean }> = [
  { num: "01", title: "Executive Verdict", teaser: "BUY / PASS / NEGOTIATE recommendation with confidence rating and a one-paragraph bottom line.", locked: false },
  { num: "02", title: "17-Factor Scorecard", teaser: "Every factor scored, weighted, and explained — not just the headline grade.", locked: true },
  { num: "03", title: "Demographic Deep-Dive", teaser: "Density, median income, renter %, household size — what they mean for THIS site.", locked: true },
  { num: "04", title: "Competition Atlas", teaser: "Every competitor in 1-mile radius scored on threat level, with observed weaknesses to exploit.", locked: true },
  { num: "05", title: "Financial Model & NOI", teaser: "Revenue range (low/mid/high), expense ratio, projected NOI, cap-rate range.", locked: true },
  { num: "06", title: "Risk Flag Register", teaser: "Every risk flagged H/M/L with concrete mitigation steps you can take before closing.", locked: true },
  { num: "07", title: "Maximum Offer Cap", teaser: "The exact dollar number you should NOT pay above — backed by NOI multiplier logic.", locked: false },
  { num: "08", title: "Negotiation Playbook", teaser: "5+ specific negotiation points with the data to back each one when you sit down with the seller.", locked: true },
  { num: "09", title: "90-Day Operational Plan", teaser: "Days 1-30, 31-60, 61-90 action items with expected impact on revenue/cost.", locked: true },
  { num: "10", title: "Location Intelligence", teaser: "Walk Score, Transit Score, Bike Score, traffic — interpreted for laundromat economics.", locked: true },
  { num: "11", title: "Lease & Equipment Checklist", teaser: "Every question to ask the seller before signing, ranked Critical/Important/Nice-to-have.", locked: true },
  { num: "12", title: "Market Position (SWOT)", teaser: "Strengths, weaknesses, opportunities, threats — written for THIS address, not a template.", locked: true },
  { num: "13", title: "AI Analyst Notes", teaser: "What stands out, what's hiding in the data, and what an experienced operator would notice.", locked: true },
  { num: "14", title: "Sources & Methodology", teaser: "Every data source cited. The math behind the score. The glossary for every term.", locked: true },
];

export function AcquisitionMemoTease(props: Props) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [fallback, setFallback] = useState<{ address: string; score: number; grade: string } | null>(null);

  // Free-preview lever state
  const [previewEmail, setPreviewEmail] = useState(props.email || "");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [preview, setPreview] = useState<PreviewData | null>(null);

  // Live "memos generated" counter — honest, real DB count, hidden if too small
  // to be impressive (avoids early-stage social-proof anti-pattern).
  const { data: stats } = useQuery<{ generated: number }>({
    queryKey: ["/api/acquisition-memo/_public/stats"],
    staleTime: 5 * 60 * 1000,
  });
  const generatedCount = stats?.generated ?? 0;
  const showCounter = generatedCount >= 25;

  useEffect(() => {
    if (!props.address) setFallback(readMostRecentGrade());
  }, [props.address]);

  const address = props.address ?? fallback?.address;
  const score = props.score ?? fallback?.score;
  const grade = props.grade ?? fallback?.grade;

  // Hydrate cached preview on mount / address change so a returning visitor
  // doesn't have to re-enter their email to see what they already unlocked.
  useEffect(() => {
    if (!address) return;
    const cached = readCachedPreview(address);
    if (cached) setPreview(cached);
  }, [address]);

  if (!address || score == null || !grade) return null;

  const handleBuy = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("POST", "/api/report-checkout", {
        reportType: "acquisition_memo",
        address,
        email: previewEmail || props.email || "",
      });
      const data = await res.json();
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        throw new Error(data.error || "Could not start checkout");
      }
    } catch (err: any) {
      toast({ title: "Checkout error", description: err.message, variant: "destructive" });
      setLoading(false);
    }
  };

  const handlePreview = async () => {
    if (!previewEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(previewEmail.trim())) {
      toast({ title: "Email required", description: "Enter the email where we should send your verdict.", variant: "destructive" });
      return;
    }
    setPreviewLoading(true);
    try {
      const res = await apiRequest("POST", "/api/acquisition-memo/preview-verdict", {
        address,
        email: previewEmail.trim(),
        score,
        grade,
      });
      const data = await res.json();
      if (!data.verdict || !data.offerCap) throw new Error("Could not generate preview right now");
      markLeadCaptured(previewEmail.trim());
      const p: PreviewData = { verdict: data.verdict, offerCap: data.offerCap };
      setPreview(p);
      writeCachedPreview(address, p);
      // Smooth scroll the reveal into view so it's the next thing they see.
      setTimeout(() => {
        document.getElementById("memo-preview-reveal")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err: any) {
      toast({ title: "Preview unavailable", description: err.message || "Please try again.", variant: "destructive" });
    } finally {
      setPreviewLoading(false);
    }
  };

  const recStyle = preview ? RECOMMENDATION_STYLES[preview.verdict.recommendation] || RECOMMENDATION_STYLES.NEGOTIATE : null;

  // Demo link with grade context so the demo viewer can show "you were grade X" framing
  const demoHref = grade ? `/acquisition-memo-demo?from_grade=${encodeURIComponent(grade)}` : "/acquisition-memo-demo";

  return (
    <div className="my-12" data-testid="section-acquisition-memo-tease">
      {/* Hero */}
      <Card className="bg-[#0A1628] text-white p-8 md:p-12 mb-6 border-[#C8A661]/30">
        <div className="grid md:grid-cols-[1fr_auto] gap-8 items-center">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-3">THE NEXT STEP — IF YOU WANT IT</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">The full Acquisition Memo for this address</h2>
            <p className="text-white/80 mb-6 max-w-2xl">
              Your CLEANBI score gave you <span className="text-[#C8A661] font-bold">{grade} ({score}/100)</span>. The Acquisition Memo adds the max offer, the negotiation points, the risks to flag, and the 90-day plan — the same scope a broker market study or buy-side consultant would deliver.
            </p>
            <div className="flex flex-wrap gap-2 mb-6">
              <Badge variant="outline" className="border-[#C8A661]/40 text-white"><FileText className="h-3 w-3 mr-1" /> 15 sections</Badge>
              <Badge variant="outline" className="border-[#C8A661]/40 text-white"><Mail className="h-3 w-3 mr-1" /> Emailed in ~2 min</Badge>
              <Badge variant="outline" className="border-[#C8A661]/40 text-white"><Download className="h-3 w-3 mr-1" /> PDF + web viewer</Badge>
              <Badge variant="outline" className="border-[#C8A661]/40 text-white"><Share2 className="h-3 w-3 mr-1" /> Share with lender</Badge>
              <Badge variant="outline" className="border-[#C8A661]/40 text-white"><ShieldCheck className="h-3 w-3 mr-1" /> 30-day money-back</Badge>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" onClick={handleBuy} disabled={loading} className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651]" data-testid="button-buy-acquisition-memo">
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Get the Memo — ${ACQUISITION_MEMO_PRICE_DOLLARS}
              </Button>
              <a href={demoHref} data-testid="link-tease-demo">
                <Button size="lg" variant="outline" className="border-[#C8A661]/40 text-white hover:bg-[#C8A661]/10">
                  See a real example memo →
                </Button>
              </a>
            </div>
            {showCounter && (
              <p className="text-xs text-white/50 mt-4 inline-flex items-center gap-1.5" data-testid="text-memos-generated-count">
                <TrendingUp className="h-3 w-3 text-[#C8A661]" /> {generatedCount.toLocaleString()} memos generated for real buyers and counting.
              </p>
            )}
          </div>
          <div className="hidden md:block">
            <div className="relative w-48 h-64 bg-gradient-to-br from-[#C8A661] to-[#8a7140] rounded shadow-2xl rotate-3 p-4">
              <div className="text-[#0A1628] text-[8px] font-bold tracking-widest mb-2">WASHBIZHUB</div>
              <div className="text-[#0A1628] text-xs font-bold mb-4">ACQUISITION MEMO</div>
              <div className="space-y-1.5">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="h-1 bg-[#0A1628]/40 rounded" style={{ width: `${60 + (i % 3) * 15}%` }} />
                ))}
              </div>
              <div className="absolute bottom-4 left-4 right-4">
                <div className="text-[#0A1628] text-[8px] font-bold">${ACQUISITION_MEMO_PRICE_DOLLARS} · INSTANT</div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* FREE PREVIEW LEVER — email-gated 2-section preview computed for THIS address.
          This is the single biggest conversion lever in the funnel: prospect sees the AI
          actually analyze their address (Executive Verdict + Max Offer multiplier) before
          the $129 ask. We capture the email into the welcome drip in the same call. */}
      {!preview ? (
        <Card className="mb-6 p-6 md:p-8 border-2 border-[#C8A661]/40 bg-gradient-to-br from-amber-50 to-white dark:from-slate-900 dark:to-slate-950" data-testid="card-preview-gate">
          <div className="flex items-start gap-4 mb-4">
            <div className="bg-[#C8A661] text-[#0A1628] p-2 rounded shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-1">FREE — TAKES 30 SECONDS</p>
              <h3 className="text-xl md:text-2xl font-bold mb-2">See the Executive Verdict + Max Offer multiplier for this address — free</h3>
              <p className="text-sm text-muted-foreground">
                The same first two sections of the paid memo, generated right now from real CLEANBI data for <span className="font-semibold">{address}</span>. Then you decide if you want the other 12.
              </p>
            </div>
          </div>
          <div className="grid sm:grid-cols-[1fr_auto] gap-2 mt-4">
            <Input
              type="email"
              placeholder="your@email.com"
              value={previewEmail}
              onChange={(e) => setPreviewEmail(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handlePreview(); }}
              disabled={previewLoading}
              className="h-11"
              data-testid="input-preview-email"
            />
            <Button
              size="lg"
              onClick={handlePreview}
              disabled={previewLoading}
              className="bg-[#0A1628] text-white hover:bg-[#1a2a44] h-11 px-6"
              data-testid="button-preview-verdict"
            >
              {previewLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {previewLoading ? "Analyzing…" : "Show My Verdict"}
              {!previewLoading && <ArrowRight className="ml-2 h-4 w-4" />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1.5">
            <ShieldCheck className="h-3 w-3" /> No credit card. We'll also send the full PDF here if you decide to buy.
          </p>
        </Card>
      ) : (
        <Card id="memo-preview-reveal" className="mb-6 overflow-hidden border-2 border-[#C8A661]/50" data-testid="card-preview-reveal">
          {/* Verdict header */}
          <div className="bg-[#0A1628] text-white p-6 md:p-8">
            <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-1">SECTION 01 · EXECUTIVE VERDICT — FREE PREVIEW</p>
                <p className="text-xs text-white/60">{address}</p>
              </div>
              {recStyle && (
                <Badge className={`${recStyle.bg} ${recStyle.text} border-0 text-base font-bold px-4 py-1.5`} data-testid="badge-recommendation">
                  {recStyle.label} · {preview.verdict.confidence} CONFIDENCE
                </Badge>
              )}
            </div>
            <p className="text-xl md:text-2xl font-bold mb-3 leading-tight" data-testid="text-verdict-headline">{preview.verdict.headline}</p>
            <p className="text-white/80 leading-relaxed mb-4" data-testid="text-verdict-summary">{preview.verdict.summary}</p>
            <div className="bg-white/5 border border-white/10 rounded p-4">
              <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-1">BOTTOM LINE</p>
              <p className="text-white font-semibold" data-testid="text-verdict-bottom-line">{preview.verdict.bottomLine}</p>
            </div>
          </div>
          {/* Offer cap section */}
          <div className="p-6 md:p-8 border-t border-[#C8A661]/30">
            <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-1">SECTION 07 · MAXIMUM OFFER CAP — FREE PREVIEW</p>
            <div className="flex items-baseline gap-3 mb-3">
              <p className="text-3xl md:text-4xl font-bold" data-testid="text-offer-multiplier">{preview.offerCap.multiplier.toFixed(1)}× SDE</p>
              <p className="text-sm text-muted-foreground">recommended ceiling multiplier</p>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mb-5" data-testid="text-offer-rationale">{preview.offerCap.rationale}</p>
            <div className="bg-amber-50 dark:bg-slate-900 border border-[#C8A661]/30 rounded p-4 flex items-start gap-3">
              <Lock className="h-4 w-4 text-[#C8A661] mt-0.5 shrink-0" />
              <p className="text-sm">
                <span className="font-semibold">The exact dollar offer cap</span> for this address — computed from projected NOI — is unlocked in the full memo, along with 12 more sections.
              </p>
            </div>
          </div>
          {/* Unlock CTA */}
          <div className="p-6 md:p-8 bg-gradient-to-r from-[#0A1628] to-[#1a2a44] text-white text-center border-t border-[#C8A661]/30">
            <p className="text-lg font-bold mb-2">You've seen 2 of the 15 sections. Unlock the other 12.</p>
            <p className="text-white/70 text-sm mb-5 max-w-2xl mx-auto">
              Demographics deep-dive · Competition atlas · Financial model with $ NOI · Risk register · Negotiation playbook · 90-day operational plan · SWOT · and more — emailed as PDF in about two minutes.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button size="lg" onClick={handleBuy} disabled={loading} className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651]" data-testid="button-unlock-full-memo">
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Unlock the Full Memo — ${ACQUISITION_MEMO_PRICE_DOLLARS}
              </Button>
              <a href={demoHref}>
                <Button size="lg" variant="outline" className="border-[#C8A661]/40 text-white hover:bg-[#C8A661]/10">
                  See a real example first
                </Button>
              </a>
            </div>
            <p className="text-xs text-white/40 mt-4 inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3 w-3" /> 30-day money-back · Yours to keep · Pro members: included (5/mo)
            </p>
          </div>
        </Card>
      )}

      {/* Section grid — section 01 + 07 are now unlocked once preview shown */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {SECTIONS.map((s) => {
          const isUnlocked = preview && !s.locked;
          return (
            <Card key={s.num} className={`p-5 relative overflow-hidden hover-elevate ${isUnlocked ? "border-emerald-500/40" : ""}`} data-testid={`tease-section-${s.num}`}>
              <div className="flex items-start gap-3 mb-2">
                <span className="text-[#C8A661] font-bold text-lg">{s.num}</span>
                <p className="font-bold text-sm flex-1">{s.title}</p>
                {isUnlocked ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-1" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-1" />
                )}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{s.teaser}</p>
              {!isUnlocked && (
                <div className="mt-3 space-y-1.5">
                  <div className="h-1.5 bg-muted rounded blur-sm" />
                  <div className="h-1.5 bg-muted rounded blur-sm w-4/5" />
                  <div className="h-1.5 bg-muted rounded blur-sm w-2/3" />
                </div>
              )}
              {isUnlocked && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-3">✓ Unlocked in your free preview above</p>
              )}
            </Card>
          );
        })}
      </div>

      {/* Bottom anchor — calm price comparison, no false urgency */}
      <Card className="mt-6 p-6 bg-gradient-to-r from-[#0A1628] to-[#1a2a44] text-white text-center">
        <p className="text-lg font-bold mb-2">A comparable broker market study runs $1,000–$2,000 and takes a week.</p>
        <p className="text-white/70 text-sm mb-5">Same scope, generated from real location data, emailed in about two minutes. The PDF is yours to keep.</p>
        <Button size="lg" onClick={handleBuy} disabled={loading} className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651]" data-testid="button-buy-memo-bottom">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Get the Memo — ${ACQUISITION_MEMO_PRICE_DOLLARS}
        </Button>
      </Card>
    </div>
  );
}
