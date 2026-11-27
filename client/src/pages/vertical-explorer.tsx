import { useState, useMemo, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Helmet } from "react-helmet-async";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Loader2,
  MapPin,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Info,
} from "lucide-react";
import { GRADE_COLORS, GRADE_BG, type CLEANBIGrade } from "@/../../shared/cleanbi-grades";

interface VerticalOption {
  id: string;
  brandName: string;
  tagline: string;
}
interface FactorBreakdown {
  factorId: string;
  label: string;
  weight: number;
  rawValue: number | boolean | null;
  score: number;
  weightedContribution: number;
  benchmark: string;
  hasInput: boolean;
}
interface VerticalBIResult {
  vertical: string;
  brandName: string;
  packVersion: string;
  address: string;
  formattedAddress: string;
  overallScore: number;
  grade: CLEANBIGrade;
  horizontal: Record<string, number>;
  horizontalScore: number;
  verticalFactors: FactorBreakdown[];
  verticalScore: number;
  inputGaps: string[];
  dataGaps: string[];
  hardRuleFlags: string[];
  painPoints: string[];
  headlineKpis: string[];
  generatedAt: string;
}

/** Per-vertical operational input fields. Only the most important — full
 * factor list is scored on the server. Empty = neutral default (50). */
const INPUT_FIELDS: Record<
  string,
  Array<{ id: string; label: string; type: "number" | "boolean"; placeholder?: string; unit?: string }>
> = {
  coffee: [
    { id: "prime_cost_pct", label: "Prime Cost %", type: "number", placeholder: "55", unit: "%" },
    { id: "avg_ticket", label: "Avg Ticket", type: "number", placeholder: "8.50", unit: "$" },
    { id: "transactions_per_day", label: "Daily Transactions", type: "number", placeholder: "250" },
    { id: "labor_pct", label: "Labor %", type: "number", placeholder: "28", unit: "%" },
    { id: "utilities_pct", label: "Utilities %", type: "number", placeholder: "3.5", unit: "%" },
    { id: "review_sentiment", label: "Google Rating", type: "number", placeholder: "4.5", unit: "★" },
    { id: "drive_thru_ready", label: "Drive-thru ready", type: "boolean" },
  ],
  laundromat: [
    { id: "rent_to_revenue_pct", label: "Rent % of Revenue", type: "number", placeholder: "15", unit: "%" },
    { id: "ebitda_margin_pct", label: "EBITDA Margin", type: "number", placeholder: "30", unit: "%" },
    { id: "turns_per_day", label: "Turns Per Day", type: "number", placeholder: "4.5", unit: "TPD" },
    { id: "utilities_pct", label: "Utilities %", type: "number", placeholder: "10", unit: "%" },
    { id: "wdf_revenue_pct", label: "WDF Revenue Mix", type: "number", placeholder: "30", unit: "%" },
    { id: "avg_machine_age_yrs", label: "Avg Machine Age", type: "number", placeholder: "8", unit: "yrs" },
    { id: "cashless_enabled", label: "Cashless enabled", type: "boolean" },
    { id: "delivery_ready", label: "Delivery service", type: "boolean" },
  ],
};

export default function VerticalExplorer() {
  const [address, setAddress] = useState("");
  const [vertical, setVertical] = useState<string>("coffee");
  const [inputs, setInputs] = useState<Record<string, string | boolean>>({});

  const { data: verticalsData } = useQuery<{ verticals: VerticalOption[] }>({
    queryKey: ["/api/vertical-bi/verticals"],
  });

  const verticals = verticalsData?.verticals ?? [];
  const [, navigate] = useLocation();

  // Route-aware brand redirect: if the current brand surface only supports
  // ONE vertical, the operator should never land on this generic picker
  // page. Send them to their industry's canonical, fully-branded surface
  // with proper meta tags (CLEANBI Explorer for laundromat, etc.).
  useEffect(() => {
    if (verticals.length !== 1) return;
    const only = verticals[0].id;
    const canonical: Record<string, string> = {
      laundromat: "/cleanbi-explorer",
      // coffee: "/coffeebi-explorer", // when CoffeeBI page ships
    };
    const target = canonical[only];
    if (target) navigate(target, { replace: true });
  }, [verticals, navigate]);

  const activePack = useMemo(
    () => verticals.find((v) => v.id === vertical),
    [verticals, vertical]
  );
  const fields = INPUT_FIELDS[vertical] ?? [];

  // Page-level meta. Adapts to the active pack so unbranded/multi-vertical
  // surfaces still ship with proper title/description/canonical/OG tags.
  const metaTitle = activePack
    ? `${activePack.brandName} — Vertical BI for ${activePack.brandName === "CLEANBI" ? "Laundromats" : activePack.brandName.replace("BI", "")} | WashBizHub`
    : "Vertical BI Explorer | WashBizHub";
  const metaDescription = activePack
    ? `${activePack.tagline} ${activePack.brandName} layers ${activePack.brandName.toLowerCase()}-specific operational and financial benchmarks on top of universal location intelligence to grade any address.`
    : "Score any US address against industry-specific operational benchmarks. SiteScore horizontal engine + per-vertical Expert Pack.";
  const canonical = "https://washbizhub.com/vertical-explorer";

  const scoreMutation = useMutation({
    mutationFn: async () => {
      const cleaned: Record<string, number | boolean | null> = {};
      for (const f of fields) {
        const v = inputs[f.id];
        if (f.type === "boolean") {
          if (v === true) cleaned[f.id] = true;
          else if (v === false) cleaned[f.id] = false;
        } else if (typeof v === "string" && v.trim() !== "") {
          const n = Number(v);
          if (!Number.isNaN(n)) cleaned[f.id] = n;
        }
      }
      const res = await apiRequest("POST", "/api/vertical-bi/score", {
        address,
        vertical,
        inputs: cleaned,
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Score failed");
      return json.data as VerticalBIResult;
    },
  });

  const result = scoreMutation.data;
  const filledInputCount = fields.filter((f) => {
    const v = inputs[f.id];
    return v === true || v === false || (typeof v === "string" && v.trim() !== "");
  }).length;

  // Single-vertical brand surface: redirect already firing in the effect
  // above. Render a quiet loading state with proper meta to avoid a flash
  // of the generic picker for laundromat operators.
  if (verticals.length === 1) {
    return (
      <>
        <Helmet>
          <title>{metaTitle}</title>
          <meta name="description" content={metaDescription} />
          <link rel="canonical" href={canonical} />
        </Helmet>
        <div
          className="min-h-screen flex items-center justify-center"
          style={{ background: "#0A1628" }}
          data-testid="redirect-loading"
        >
          <Loader2 className="w-6 h-6 animate-spin text-[#C8A661]" />
        </div>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>{metaTitle}</title>
        <meta name="description" content={metaDescription} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={metaTitle} />
        <meta property="og:description" content={metaDescription} />
      </Helmet>
      <div className="min-h-screen" style={{ background: "#0A1628" }}>
      <div className="container mx-auto px-4 py-12 max-w-5xl">
        <div className="mb-8">
          <Badge
            variant="outline"
            className="mb-3 border-[#C8A661]/40 text-[#C8A661]"
            data-testid="badge-pack-version"
          >
            Vertical Expert Pack — {activePack?.brandName ?? "—"}{" "}
            {result?.packVersion ?? ""}
          </Badge>
          <h1
            className="text-4xl md:text-5xl font-bold text-white mb-2"
            style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}
            data-testid="heading-vertical-explorer"
          >
            Vertical Explorer
          </h1>
          <p className="text-white/70 text-lg max-w-3xl">
            One scoring engine, deep per-industry expertise. SiteScore handles the universal
            location intelligence; the Vertical Expert Pack adds{" "}
            {activePack?.brandName ?? "industry"}-specific operations & finance factors.{" "}
            {activePack?.tagline}
          </p>
        </div>

        <Card className="mb-6 bg-[#0E1F38] border-white/10">
          <CardHeader>
            <CardTitle className="text-white text-lg">Score a location</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-[1fr_220px_auto] gap-3">
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <Input
                  placeholder="123 Main St, Austin, TX 78701"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="pl-9 bg-[#0A1628] border-white/15 text-white placeholder:text-white/40"
                  data-testid="input-vertical-address"
                />
              </div>
              <Select
                value={vertical}
                onValueChange={(v) => {
                  setVertical(v);
                  setInputs({});
                }}
              >
                <SelectTrigger
                  className="bg-[#0A1628] border-white/15 text-white"
                  data-testid="select-vertical"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {verticals.map((v) => (
                    <SelectItem key={v.id} value={v.id} data-testid={`option-vertical-${v.id}`}>
                      {v.brandName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={() => scoreMutation.mutate()}
                disabled={!address || scoreMutation.isPending}
                style={{ background: "#C8A661", color: "#0A1628" }}
                data-testid="button-score-vertical"
              >
                {scoreMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Scoring…
                  </>
                ) : (
                  <>
                    Score Location <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>

            {/* Operational inputs — collapsible. Without these, vertical pack
                factors score neutral 50. We expose this honestly. */}
            <Collapsible className="mt-4">
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  className="text-white/70 hover:text-white -ml-2"
                  data-testid="button-toggle-inputs"
                >
                  <ChevronDown className="w-4 h-4 mr-2" />
                  Add operational inputs ({filledInputCount}/{fields.length} provided)
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="mt-3 p-4 bg-[#0A1628] rounded border border-white/5">
                  <p className="text-xs text-white/50 mb-3 flex items-start gap-2">
                    <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#2BB5B2]" />
                    Empty fields are scored as neutral (50) and surfaced as gaps in the result.
                    Fill in what you know — partial inputs still tune the score.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {fields.map((f) => (
                      <div key={f.id} className="space-y-1">
                        <Label
                          htmlFor={`input-${f.id}`}
                          className="text-xs text-white/60"
                        >
                          {f.label} {f.unit ? <span className="text-white/40">({f.unit})</span> : null}
                        </Label>
                        {f.type === "boolean" ? (
                          <div className="flex items-center gap-2 h-9">
                            <Checkbox
                              id={`input-${f.id}`}
                              checked={inputs[f.id] === true}
                              onCheckedChange={(c) =>
                                setInputs({ ...inputs, [f.id]: c === true })
                              }
                              data-testid={`input-${f.id}`}
                            />
                            <span className="text-sm text-white/70">Yes</span>
                          </div>
                        ) : (
                          <Input
                            id={`input-${f.id}`}
                            type="number"
                            step="any"
                            placeholder={f.placeholder}
                            value={(inputs[f.id] as string) ?? ""}
                            onChange={(e) =>
                              setInputs({ ...inputs, [f.id]: e.target.value })
                            }
                            className="bg-[#0E1F38] border-white/15 text-white placeholder:text-white/30"
                            data-testid={`input-${f.id}`}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>

            {scoreMutation.isError && (
              <p className="mt-3 text-sm text-red-400" data-testid="text-vertical-error">
                {(scoreMutation.error as Error).message}
              </p>
            )}
          </CardContent>
        </Card>

        {result && (
          <div className="space-y-6">
            {/* Honest wrapper notice for laundromat — points to canonical CLEANBI */}
            {result.vertical === "laundromat" && (
              <div
                className="rounded p-3 text-sm flex gap-3 border"
                style={{
                  background: "rgba(200,166,97,0.08)",
                  borderColor: "rgba(200,166,97,0.3)",
                  color: "#E5D9B6",
                }}
                data-testid="notice-laundromat-wrapper"
              >
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#C8A661]" />
                <span>
                  This is the unified <strong>CLEANBI Wrapper (Preview)</strong> — an 8-factor
                  subset for cross-vertical comparison. The canonical 17-factor CLEANBI engine
                  (used for the $49 PDF, valuation, Monte Carlo) lives at{" "}
                  <Link href="/cleanbi-explorer" className="underline">
                    /cleanbi-explorer
                  </Link>
                  . Scores here may differ from the canonical report.
                </span>
              </div>
            )}

            <Card className="bg-[#0E1F38] border-white/10">
              <CardContent className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-white/50 mb-1">
                      {result.brandName} Score
                    </p>
                    <p className="text-white/80 text-sm" data-testid="text-result-address">
                      {result.formattedAddress}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div
                        className="text-5xl font-bold leading-none"
                        style={{ color: GRADE_COLORS[result.grade] }}
                        data-testid="text-overall-score"
                      >
                        {result.overallScore}
                      </div>
                      <div className="text-xs text-white/50 mt-1">/ 100</div>
                    </div>
                    <Badge
                      className="text-base px-3 py-1.5"
                      style={{
                        background: GRADE_BG[result.grade],
                        color: GRADE_COLORS[result.grade],
                        borderColor: GRADE_COLORS[result.grade],
                      }}
                      data-testid="badge-grade"
                    >
                      {result.grade}
                    </Badge>
                  </div>
                </div>
                <div className="mt-5 grid md:grid-cols-2 gap-3 text-sm">
                  <div className="bg-[#0A1628] rounded-md p-3 border border-white/5">
                    <div className="text-white/55 text-xs mb-1">SiteScore (horizontal)</div>
                    <div className="text-white text-2xl font-semibold">
                      {Math.round(result.horizontalScore)}
                      <span className="text-white/40 text-sm ml-1">/100 · 45% weight</span>
                    </div>
                  </div>
                  <div className="bg-[#0A1628] rounded-md p-3 border border-white/5">
                    <div className="text-white/55 text-xs mb-1">{result.brandName} (vertical)</div>
                    <div className="text-white text-2xl font-semibold">
                      {Math.round(result.verticalScore)}
                      <span className="text-white/40 text-sm ml-1">/100 · 55% weight</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#0E1F38] border-white/10">
              <CardHeader>
                <CardTitle className="text-white text-base">
                  SiteScore Horizontal Subscores (8)
                </CardTitle>
              </CardHeader>
              <CardContent className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(result.horizontal).map(([k, v]) => (
                  <div
                    key={k}
                    className="bg-[#0A1628] rounded p-3 border border-white/5"
                    data-testid={`subscore-${k}`}
                  >
                    <div className="text-xs uppercase tracking-widest text-white/45 mb-1">
                      {k.replace(/([A-Z])/g, " $1").trim()}
                    </div>
                    <div className="text-white text-xl font-semibold">{Math.round(v)}</div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="bg-[#0E1F38] border-white/10">
              <CardHeader>
                <CardTitle className="text-white text-base flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#C8A661]" />
                  {result.brandName} Expert Factors ({result.verticalFactors.length})
                </CardTitle>
                {result.inputGaps.length > 0 && (
                  <p className="text-xs text-amber-400/90 mt-2">
                    {result.inputGaps.length} factor(s) used neutral defaults — provide more inputs
                    above for a tuned score.
                  </p>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {result.verticalFactors
                    .sort((a, b) => b.weight - a.weight)
                    .map((f) => (
                      <div
                        key={f.factorId}
                        className="bg-[#0A1628] rounded p-3 border border-white/5"
                        data-testid={`factor-${f.factorId}`}
                      >
                        <div className="flex items-center justify-between gap-3 mb-1">
                          <div className="text-white text-sm font-medium flex items-center gap-2">
                            {f.label}
                            {!f.hasInput && (
                              <Badge
                                variant="outline"
                                className="text-[9px] border-amber-500/40 text-amber-400/80"
                              >
                                neutral default
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <Badge
                              variant="outline"
                              className="text-xs border-white/15 text-white/60"
                            >
                              {(f.weight * 100).toFixed(0)}%
                            </Badge>
                            <div className="text-white/85 font-semibold w-10 text-right">
                              {f.score}
                            </div>
                          </div>
                        </div>
                        <p className="text-xs text-white/50">{f.benchmark}</p>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-6">
              <Card className="bg-[#0E1F38] border-white/10">
                <CardHeader>
                  <CardTitle className="text-white text-base flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    Operator Pain Points
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-white/75">
                    {result.painPoints.map((p, i) => (
                      <li key={i} className="flex gap-2" data-testid={`painpoint-${i}`}>
                        <span className="text-[#C8A661]">·</span> {p}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
              <Card className="bg-[#0E1F38] border-white/10">
                <CardHeader>
                  <CardTitle className="text-white text-base">Headline KPIs</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-white/75">
                    {result.headlineKpis.map((k, i) => (
                      <li key={i} className="flex gap-2" data-testid={`kpi-${i}`}>
                        <span className="text-[#2BB5B2]">▸</span> {k}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>

            {result.dataGaps.length > 0 && (
              <Card className="bg-[#0E1F38] border-white/10">
                <CardHeader>
                  <CardTitle className="text-white text-sm">Data Honesty</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1 text-xs text-white/55">
                    {result.dataGaps.map((g, i) => (
                      <li key={i} data-testid={`datagap-${i}`}>· {g}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {result.vertical === "laundromat" && (
              <Card className="bg-[#0E1F38] border-white/10">
                <CardContent className="p-4 flex items-center justify-between flex-wrap gap-3">
                  <p className="text-white/80 text-sm">
                    For the canonical 17-factor CLEANBI report (PDF, valuation, Monte Carlo) use
                    CLEANBI Explorer.
                  </p>
                  <Link href={`/cleanbi-explorer?address=${encodeURIComponent(result.address)}`}>
                    <Button
                      variant="outline"
                      className="border-[#C8A661] text-[#C8A661]"
                      data-testid="link-cleanbi-explorer"
                    >
                      Open CLEANBI Explorer <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
    </>
  );
}
