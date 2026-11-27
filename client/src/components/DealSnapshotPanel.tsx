import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Loader2, Lock, ArrowRight, Sparkles,
  CheckCircle, AlertTriangle, TrendingUp, XCircle,
  MapPin, Bot, ChevronRight, Wrench,
} from "lucide-react";

interface SnapshotResult {
  verdict: "STRONG BUY" | "BUY" | "CAUTION" | "PASS";
  confidence: number;
  headline: string;
  observations: string[];
  lockedInsights: string[];
}

interface Props {
  prefillPrice?: number;
  prefillRevenue?: number;
  prefillExpenseRatio?: number;
  standalone?: boolean;
}

const VERDICT_CONFIG: Record<string, { color: string; bg: string; border: string; icon: any; label: string }> = {
  "STRONG BUY": { color: "#22C55E", bg: "rgba(34,197,94,0.12)",  border: "rgba(34,197,94,0.35)",  icon: TrendingUp,    label: "STRONG BUY" },
  "BUY":        { color: "#A3E635", bg: "rgba(163,230,53,0.12)", border: "rgba(163,230,53,0.35)", icon: CheckCircle,   label: "BUY" },
  "CAUTION":    { color: "#FBBF24", bg: "rgba(251,191,36,0.12)", border: "rgba(251,191,36,0.35)", icon: AlertTriangle, label: "CAUTION" },
  "PASS":       { color: "#EF4444", bg: "rgba(239,68,68,0.12)",  border: "rgba(239,68,68,0.35)",  icon: XCircle,       label: "PASS" },
};

const fmt = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${n.toLocaleString()}`;

export function DealSnapshotPanel({ prefillPrice, prefillRevenue, prefillExpenseRatio, standalone }: Props) {
  const [price, setPrice]         = useState(prefillPrice   ? String(prefillPrice)   : "");
  const [revenue, setRevenue]     = useState(prefillRevenue ? String(prefillRevenue) : "");
  const [expRatio, setExpRatio]   = useState(prefillExpenseRatio ? String(prefillExpenseRatio) : "45");
  const [location, setLocation]   = useState("");
  const [context, setContext]     = useState("");
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState<SnapshotResult | null>(null);
  const [error, setError]         = useState("");

  const handleSubmit = async () => {
    const ap = standalone ? parseFloat(price.replace(/[^0-9.]/g, "")) : (prefillPrice || 0);
    const mr = standalone ? parseFloat(revenue.replace(/[^0-9.]/g, "")) : (prefillRevenue || 0);
    if (!ap || !mr) { setError("Enter asking price and monthly revenue to continue."); return; }
    setError(""); setLoading(true); setResult(null);
    try {
      const res = await fetch("/api/deal-snapshot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          askingPrice: ap,
          monthlyRevenue: mr,
          expenseRatio: parseFloat(expRatio) || 45,
          location: location || undefined,
          context: context || undefined,
        }),
      });
      if (!res.ok) throw new Error("Analysis failed");
      setResult(await res.json());
    } catch {
      setError("Analysis failed — please try again.");
    } finally {
      setLoading(false);
    }
  };

  const cfg = result ? (VERDICT_CONFIG[result.verdict] ?? VERDICT_CONFIG["CAUTION"]) : null;
  const VerdictIcon = cfg?.icon;

  return (
    <div
      style={{ background: "#0a1929", border: "1px solid rgba(200,166,97,0.3)" }}
      className="rounded-xl overflow-hidden"
      data-testid="deal-snapshot-panel"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
        style={{ background: "rgba(200,166,97,0.08)", borderBottom: "1px solid rgba(200,166,97,0.15)" }}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: "rgba(200,166,97,0.18)" }}>
            <Bot className="w-4 h-4" style={{ color: "#C8A661" }} />
          </div>
          <div>
            <div className="text-sm font-bold text-white">AI Deal Verdict</div>
            <div className="text-xs" style={{ color: "rgba(200,166,97,0.7)" }}>Powered by Gemini AI · Free</div>
          </div>
        </div>
        <Badge style={{ background: "rgba(200,166,97,0.15)", color: "#C8A661", border: "1px solid rgba(200,166,97,0.3)" }}>
          <Sparkles className="w-3 h-3 mr-1" /> No account required
        </Badge>
      </div>

      <div className="p-6 space-y-5">
        {/* Standalone mode: show price + revenue inputs */}
        {standalone && (
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-white/60 mb-1.5">Asking Price</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold" style={{ color: "#C8A661" }}>$</span>
                <Input value={price} onChange={e => setPrice(e.target.value)}
                  className="pl-6 bg-white/5 border-white/15 text-white text-sm h-9 focus-visible:ring-[#C8A661]"
                  placeholder="350,000" data-testid="input-snapshot-price" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-white/60 mb-1.5">Monthly Revenue</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold" style={{ color: "#C8A661" }}>$</span>
                <Input value={revenue} onChange={e => setRevenue(e.target.value)}
                  className="pl-6 bg-white/5 border-white/15 text-white text-sm h-9 focus-visible:ring-[#C8A661]"
                  placeholder="18,000" data-testid="input-snapshot-revenue" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-white/60 mb-1.5">Expense Ratio %</label>
              <Input value={expRatio} onChange={e => setExpRatio(e.target.value)}
                className="bg-white/5 border-white/15 text-white text-sm h-9 focus-visible:ring-[#C8A661]"
                placeholder="45" data-testid="input-snapshot-expenses" />
            </div>
          </div>
        )}

        {/* Prefill confirmation (attached mode) */}
        {!standalone && prefillPrice && prefillRevenue && (
          <div className="flex flex-wrap items-center gap-3 px-3 py-2 rounded-lg"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <span className="text-xs text-white/40">From calculator:</span>
            <span className="text-xs font-semibold text-white">{fmt(prefillPrice)} asking</span>
            <span className="text-white/20 text-xs">·</span>
            <span className="text-xs font-semibold text-white">{fmt(prefillRevenue)}/mo revenue</span>
            <span className="text-white/20 text-xs">·</span>
            <span className="text-xs font-semibold" style={{ color: "#C8A661" }}>{prefillExpenseRatio ?? 45}% expenses</span>
          </div>
        )}

        {/* Location + Context */}
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-white/60 mb-1.5">
              <MapPin className="w-3 h-3 inline mr-1" />Location (City, State)
            </label>
            <Input
              value={location}
              onChange={e => setLocation(e.target.value)}
              className="bg-white/5 border-white/15 text-white text-sm h-9 focus-visible:ring-[#C8A661]"
              placeholder="e.g. Brevard County, FL"
              data-testid="input-snapshot-location"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-white/60 mb-1.5">
              Any context? (optional)
            </label>
            <Input
              value={context}
              onChange={e => setContext(e.target.value)}
              className="bg-white/5 border-white/15 text-white text-sm h-9 focus-visible:ring-[#C8A661]"
              placeholder="e.g. Coin-op only, seller retiring"
              data-testid="input-snapshot-context"
            />
          </div>
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <Button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full font-bold text-sm"
          style={{ background: "linear-gradient(135deg, #C8A661, #b8914d)", color: "#09152B" }}
          data-testid="button-snapshot-analyze"
        >
          {loading ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Analyzing your deal with AI…</>
          ) : (
            <><Sparkles className="w-4 h-4 mr-2" />Get AI Deal Verdict — Free</>
          )}
        </Button>

        {/* ── RESULT ─────────────────────────────────────────────────────── */}
        {result && cfg && VerdictIcon && (
          <div className="space-y-4 pt-1" data-testid="snapshot-result">

            {/* Verdict banner */}
            <div className="rounded-xl p-5 text-center"
              style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}>
              <div className="flex items-center justify-center gap-2 mb-2">
                <VerdictIcon className="w-5 h-5" style={{ color: cfg.color }} />
                <span className="text-xs font-bold tracking-widest uppercase" style={{ color: cfg.color }}>
                  AI Verdict
                </span>
              </div>
              <div className="text-3xl font-black mb-2" style={{ color: cfg.color }}>
                {result.verdict}
              </div>
              <p className="text-sm text-white/70 italic leading-relaxed">
                "{result.headline}"
              </p>
              {/* Confidence bar */}
              <div className="mt-4 space-y-1">
                <div className="flex justify-between text-xs text-white/40">
                  <span>AI Confidence</span>
                  <span style={{ color: cfg.color }}>{result.confidence}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${result.confidence}%`, background: cfg.color }} />
                </div>
              </div>
            </div>

            {/* Visible observations */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-white/40 mb-2">
                Key Findings (Preview)
              </div>
              {result.observations.map((obs, i) => (
                <div key={i} className="flex items-start gap-2.5 p-3 rounded-lg"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                  <CheckCircle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: cfg.color }} />
                  <span className="text-sm text-white/80 leading-relaxed">{obs}</span>
                </div>
              ))}
            </div>

            {/* Locked insights */}
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-bold uppercase tracking-wider text-white/40">
                  Full Analysis ({result.lockedInsights.length} more findings)
                </div>
                <Badge style={{ background: "rgba(200,166,97,0.12)", color: "#C8A661", border: "1px solid rgba(200,166,97,0.25)" }}
                  className="text-xs">
                  <Lock className="w-2.5 h-2.5 mr-1" />Locked
                </Badge>
              </div>
              {result.lockedInsights.map((insight, i) => (
                <div key={i} className="relative rounded-lg overflow-hidden"
                  style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="p-3 blur-[3px] select-none pointer-events-none">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-white/10 shrink-0" />
                      <span className="text-sm text-white/50">{insight}</span>
                    </div>
                  </div>
                  <div className="absolute inset-0 flex items-center px-4 gap-1.5"
                    style={{ background: "rgba(9,21,43,0.6)" }}>
                    <Lock className="w-3 h-3 shrink-0" style={{ color: "#C8A661" }} />
                    <span className="text-xs text-white/40">Unlock with the WashBizHub Consultation</span>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA strip */}
            <div className="rounded-xl p-4 space-y-3"
              style={{ background: "rgba(200,166,97,0.07)", border: "1px solid rgba(200,166,97,0.2)" }}>
              <p className="text-xs text-white/60 text-center">
                Get all {result.lockedInsights.length} locked findings + a single authoritative verdict
              </p>
              <Link href="/washbizhub-consulting">
                <Button className="w-full font-bold"
                  style={{ background: "linear-gradient(135deg, #C8A661, #b8914d)", color: "#09152B" }}
                  data-testid="button-snapshot-upgrade">
                  Unlock the WashBizHub Consultation — $399
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <div className="flex flex-wrap gap-2">
                <Link href="/cleanbi-explorer" className="flex-1">
                  <Button variant="outline" size="sm" className="w-full border-white/15 text-white/60 text-xs"
                    data-testid="button-snapshot-cleanbi">
                    Grade the Location (CLEANBI)
                    <ChevronRight className="w-3 h-3 ml-1" />
                  </Button>
                </Link>
                <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry"
                  target="_blank" rel="noopener noreferrer" className="flex-1">
                  <Button variant="outline" size="sm" className="w-full border-white/15 text-white/60 text-xs"
                    data-testid="button-snapshot-equipment">
                    <Wrench className="w-3 h-3 mr-1" />Equipment Quotes
                  </Button>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
