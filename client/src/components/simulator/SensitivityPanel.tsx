/**
 * SensitivityPanel — What-If Workshop
 *
 * 6 levers across two tabs, all wired to the real 52-week simulation
 * engine via POST /api/simulator/run (save: false), debounced 300 ms.
 * Quick preset scenarios, full base-vs-scenario comparison table, and a
 * sensitivity insight ranking which lever moved the needle most.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  Sliders,
  RotateCcw,
  TrendingUp,
  TrendingDown,
  Minus,
  DollarSign,
  Building,
  Users,
  Zap,
  Banknote,
  Shirt,
  Sparkles,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { SimulationInput, SimulationResult } from "@shared/simulator-types";

interface Props {
  baselineInput: SimulationInput;
  baselineResult: SimulationResult;
  /**
   * Fires whenever the live adjusted input changes (after each successful
   * re-run, and when sliders reset to baseline). Lets the parent capture
   * the *current* scenario state for share links, CSV export, and other
   * downstream consumers. Optional — undefined means the panel still
   * runs the engine but no propagation happens.
   */
  onAdjustedInputChange?: (input: SimulationInput) => void;
}

interface Adjustments {
  pricePct: number;     // −20..+20  (asking price %)
  vendDelta: number;    // −0.50..+0.50  (vend price $)
  rentPct: number;      // −25..+25  (rent %)
  wdfLbsDelta: number;  // 0..150  (add WDF lbs/day)
  fteDelta: number;     // −2..+2  (FTEs)
  cleanbiDelta: number; // −15..+15  (demand / traffic pts)
}

const DEFAULTS: Adjustments = {
  pricePct: 0,
  vendDelta: 0,
  rentPct: 0,
  wdfLbsDelta: 0,
  fteDelta: 0,
  cleanbiDelta: 0,
};

const PRESETS: Array<{ label: string; adj: Partial<Adjustments> }> = [
  { label: "Negotiate 10% off",   adj: { pricePct: -10 } },
  { label: "Raise vend $0.25",    adj: { vendDelta: 0.25 } },
  { label: "Add WDF ($3k/mo)",    adj: { wdfLbsDelta: 54 } },
  { label: "Cut rent 15%",        adj: { rentPct: -15 } },
  { label: "Best case combo",     adj: { pricePct: -10, vendDelta: 0.25, rentPct: -10, wdfLbsDelta: 54, cleanbiDelta: 10 } },
];

const CLAMP = {
  totalInvestmentMax: 50_000_000,
  totalInvestmentMin: 0,
  annualDebtServiceMax: 10_000_000,
  annualDebtServiceMin: 0,
  vendPriceMin: 0.5,
  vendPriceMax: 50,
  rentPerSqFtMax: 200,
  rentPerSqFtMin: 0,
  cleanbiMin: 1,
  cleanbiMax: 100,
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function applyAdjustments(base: SimulationInput, a: Adjustments): SimulationInput {
  const priceMul = 1 + a.pricePct / 100;
  const rentMul = 1 + a.rentPct / 100;
  const newVend = clamp(+(base.avgVendPrice + a.vendDelta).toFixed(2), CLAMP.vendPriceMin, CLAMP.vendPriceMax);
  const newWdfLbs = clamp((base.wdfLbsPerDay ?? 0) + a.wdfLbsDelta, 0, 300);
  const newFtes = clamp((base.ftes ?? 1) + a.fteDelta, 0, 20);
  const newCleanbi = clamp(base.cleanbiScore + a.cleanbiDelta, CLAMP.cleanbiMin, CLAMP.cleanbiMax);

  const updated: SimulationInput = {
    ...base,
    totalInvestment: clamp(
      Math.round(base.totalInvestment * priceMul),
      CLAMP.totalInvestmentMin,
      CLAMP.totalInvestmentMax,
    ),
    annualDebtService: clamp(
      Math.round(base.annualDebtService * priceMul),
      CLAMP.annualDebtServiceMin,
      CLAMP.annualDebtServiceMax,
    ),
    avgVendPrice: newVend,
    rentPerSqFtAnnual:
      base.rentPerSqFtAnnual !== undefined
        ? clamp(+(base.rentPerSqFtAnnual * rentMul).toFixed(2), CLAMP.rentPerSqFtMin, CLAMP.rentPerSqFtMax)
        : base.rentPerSqFtAnnual,
    machines: base.machines.map((m) =>
      m.vendPrice !== undefined && m.kind === "washer"
        ? { ...m, vendPrice: clamp(+(m.vendPrice + a.vendDelta).toFixed(2), CLAMP.vendPriceMin, CLAMP.vendPriceMax) }
        : m,
    ),
    wdfLbsPerDay: newWdfLbs,
    ftes: newFtes,
    cleanbiScore: newCleanbi,
  };

  // Switching a pure self-serve store to hybrid enables WDF cost modeling
  if (a.wdfLbsDelta > 0 && (!base.operatingMode || base.operatingMode === "self-serve")) {
    updated.operatingMode = "hybrid";
  }

  return updated;
}

function deriveVerdict(dscr: number, irr: number, coc: number) {
  if (dscr > 0 && dscr < 1.0) return { label: "PASS", color: "bg-destructive text-white" };
  if (irr <= 0) return { label: "PASS", color: "bg-destructive text-white" };
  if ((dscr > 0 && dscr < 1.25) || coc < 0 || irr < 10)
    return { label: "RENEGOTIATE", color: "bg-amber-500 text-black" };
  return { label: "BUY", color: "bg-emerald-600 text-white" };
}

function fmtUsd(n: number) {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${Math.round(n).toLocaleString()}`;
}

function wdfRevPerLb(base: SimulationInput) {
  return base.wdfRevPerLb ?? 1.85;
}

function wdfMonthlyRevenue(lbsDelta: number, base: SimulationInput) {
  return lbsDelta * wdfRevPerLb(base) * 30;
}

function computeLeverInsights(
  adj: Adjustments,
  base: SimulationInput,
  baseResult: SimulationResult,
): Array<{ label: string; estimated: number }> {
  const items: Array<{ label: string; estimated: number }> = [];

  if (adj.pricePct !== 0) {
    const est = -(base.annualDebtService * adj.pricePct / 100);
    items.push({ label: `Price ${adj.pricePct > 0 ? "+" : ""}${adj.pricePct}%`, estimated: est });
  }
  if (adj.vendDelta !== 0) {
    const est = adj.vendDelta * baseResult.yearTotals.customers * 0.6;
    items.push({ label: `Vend ${adj.vendDelta > 0 ? "+" : ""}$${Math.abs(adj.vendDelta).toFixed(2)}`, estimated: est });
  }
  if (adj.rentPct !== 0) {
    const est = -(baseResult.yearTotals.rentCost * adj.rentPct / 100);
    items.push({ label: `Rent ${adj.rentPct > 0 ? "+" : ""}${adj.rentPct}%`, estimated: est });
  }
  if (adj.wdfLbsDelta > 0) {
    const est = adj.wdfLbsDelta * wdfRevPerLb(base) * 365 * 0.55;
    items.push({ label: `WDF +${fmtUsd(adj.wdfLbsDelta * wdfRevPerLb(base) * 30)}/mo`, estimated: est });
  }
  if (adj.fteDelta !== 0) {
    const est = -(adj.fteDelta * (base.hourlyWage ?? 16) * 2080);
    items.push({ label: `${adj.fteDelta > 0 ? "+" : ""}${adj.fteDelta} FTE`, estimated: est });
  }
  if (adj.cleanbiDelta !== 0) {
    const scorePct = adj.cleanbiDelta / Math.max(base.cleanbiScore, 1);
    const est = baseResult.yearTotals.noi * scorePct * 0.5;
    items.push({ label: `Demand ${adj.cleanbiDelta > 0 ? "+" : ""}${adj.cleanbiDelta} pts`, estimated: est });
  }

  return items.sort((a, b) => Math.abs(b.estimated) - Math.abs(a.estimated));
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function DeltaIcon({ delta }: { delta: number }) {
  if (Math.abs(delta) < 0.01) return <Minus className="w-3 h-3 opacity-50" />;
  return delta > 0
    ? <TrendingUp className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
    : <TrendingDown className="w-3 h-3 text-destructive" />;
}

function DeltaCell({ delta, isPercent, isCurrency }: { delta: number; isPercent?: boolean; isCurrency?: boolean }) {
  const threshold = isCurrency ? 50 : 0.01;
  if (Math.abs(delta) < threshold) {
    return <span className="text-muted-foreground text-xs">—</span>;
  }
  const pos = delta > 0;
  const cls = pos ? "text-emerald-600 dark:text-emerald-400" : "text-destructive";
  let label: string;
  if (isCurrency) label = (pos ? "+" : "") + fmtUsd(delta);
  else if (isPercent) label = (pos ? "+" : "") + delta.toFixed(1) + "%";
  else label = (pos ? "+" : "") + delta.toFixed(2);
  return (
    <span className={`flex items-center gap-0.5 text-xs font-semibold ${cls}`}>
      <DeltaIcon delta={delta} />
      {label}
    </span>
  );
}

interface SliderRowProps {
  icon: React.ElementType;
  label: string;
  currentDisplay: React.ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  leftLabel: string;
  rightLabel: string;
  testId: string;
}

function SliderRow({ icon: Icon, label, currentDisplay, value, min, max, step, onChange, leftLabel, rightLabel, testId }: SliderRowProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <Icon className="w-3.5 h-3.5 text-muted-foreground" />
          <label className="text-sm font-medium">{label}</label>
        </div>
        <span className="text-sm tabular-nums font-semibold" data-testid={`${testId}-display`}>
          {currentDisplay}
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(v[0])}
        data-testid={`slider-${testId}`}
      />
      <div className="flex justify-between text-xs text-muted-foreground mt-1">
        <span>{leftLabel}</span>
        <span>{rightLabel}</span>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function SensitivityPanel({ baselineInput, baselineResult, onAdjustedInputChange }: Props) {
  const [adj, setAdj] = useState<Adjustments>(DEFAULTS);
  const [liveResult, setLiveResult] = useState<SimulationResult>(baselineResult);
  const debounce = useRef<number | null>(null);
  // Race guard — only the most recent request commits to UI.
  const reqSeq = useRef(0);

  useEffect(() => {
    setAdj(DEFAULTS);
    setLiveResult(baselineResult);
    reqSeq.current += 1;
    // Reset = adjusted input is the unmodified baseline. Tell the parent
    // so share links built right after a baseline re-run match the screen.
    onAdjustedInputChange?.(baselineInput);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baselineInput, baselineResult]);

  const { toast } = useToast();
  const quotaToastShown = useRef(false);
  const runMut = useMutation({
    mutationFn: async (next: Adjustments) => {
      const myId = ++reqSeq.current;
      const input = applyAdjustments(baselineInput, next);
      const res = await apiRequest("POST", "/api/simulator/run", {
        audience: baselineInput.audience,
        input,
        save: false,
      });
      const json = (await res.json()) as { result: SimulationResult };
      return { result: json.result, id: myId, input };
    },
    onSuccess: ({ result, id, input }) => {
      if (id !== reqSeq.current) return;
      setLiveResult(result);
      // Surface the adjusted input so the parent's Share button captures
      // the live scenario (sliders + all), not the original baseline.
      onAdjustedInputChange?.(input);
    },
    onError: (err: any) => {
      if (err?.status === 402 && !quotaToastShown.current) {
        quotaToastShown.current = true;
        toast({
          title: "Free simulator limit reached",
          description: err?.data?.message || "Sign in for unlimited what-if simulations.",
          variant: "destructive",
        });
      }
      // 429 + transient errors: silently fall back to the last good result.
      // The slider keeps working; user just doesn't see the live update.
    },
  });

  function pushAdj(next: Adjustments) {
    setAdj(next);
    if (debounce.current) window.clearTimeout(debounce.current);
    debounce.current = window.setTimeout(() => runMut.mutate(next), 300);
  }

  // Cross-component bridge — SBA verdict reason chips on the results page
  // dispatch `wbh-sensitivity-suggest` with a partial Adjustments payload.
  // We merge it on top of the current adjustments (so users can stack reason
  // fixes), debounce-run the engine, and scroll the panel into view.
  useEffect(() => {
    function handler(e: Event) {
      const detail = (e as CustomEvent<Partial<Adjustments>>).detail;
      if (!detail || typeof detail !== "object") return;
      const next: Adjustments = { ...adj, ...detail };
      pushAdj(next);
      // Scroll the (first visible) panel into view so the fix is obvious.
      requestAnimationFrame(() => {
        const el = document.querySelector('[data-testid="sensitivity-panel"]');
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
    window.addEventListener("wbh-sensitivity-suggest", handler as EventListener);
    return () => window.removeEventListener("wbh-sensitivity-suggest", handler as EventListener);
  // adj is intentionally captured fresh each render so suggestions stack.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adj]);

  function applyPreset(p: typeof PRESETS[number]) {
    const next = { ...DEFAULTS, ...p.adj };
    pushAdj(next);
  }

  function reset() {
    if (debounce.current) window.clearTimeout(debounce.current);
    reqSeq.current += 1;
    setAdj(DEFAULTS);
    setLiveResult(baselineResult);
  }

  // ── Derived values ────────────────────────────────────────────────────────
  const baseY = baselineResult.yearTotals;
  const liveY = liveResult.yearTotals;
  const liveIrr = Number.isFinite(liveY.dcfIrrPct) && liveY.dcfIrrPct !== 0 ? liveY.dcfIrrPct : liveY.irrPct;
  const baseIrr = Number.isFinite(baseY.dcfIrrPct) && baseY.dcfIrrPct !== 0 ? baseY.dcfIrrPct : baseY.irrPct;
  const liveVerdict = deriveVerdict(liveY.dscr, liveIrr, liveY.cashOnCashPct);

  const dirty = (Object.values(adj) as number[]).some((v) => v !== 0);

  const adjustedPrice = Math.round(baselineInput.totalInvestment * (1 + adj.pricePct / 100));
  const adjustedVend = +(baselineInput.avgVendPrice + adj.vendDelta).toFixed(2);
  const adjustedRentPsf = ((baselineInput.rentPerSqFtAnnual ?? 0) * (1 + adj.rentPct / 100)).toFixed(0);
  const showRent = baselineInput.rentPerSqFtAnnual !== undefined;
  const wdfMonthly = wdfMonthlyRevenue(adj.wdfLbsDelta, baselineInput);
  const adjustedFtes = +((baselineInput.ftes ?? 1) + adj.fteDelta).toFixed(1);
  const adjustedCleanbi = baselineInput.cleanbiScore + adj.cleanbiDelta;

  const baseValuation = baseY.noi * 5;
  const liveValuation = liveY.noi * 5;

  const leverInsights = useMemo(
    () => computeLeverInsights(adj, baselineInput, baselineResult),
    [adj, baselineInput, baselineResult],
  );

  const topLever = leverInsights[0] ?? null;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Card
      data-testid="sensitivity-panel"
      className="ring-1 ring-[hsl(var(--gold,40_50%_58%))]/20 shadow-sm"
    >
      <CardContent className="p-5 md:p-6 space-y-5">

        {/* Header */}
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[hsl(var(--gold,40_50%_58%))] font-semibold mb-1">
              <Sliders className="w-3.5 h-3.5" />
              What-If Workshop
            </div>
            <h3 className="text-lg font-semibold">Drag a slider. Watch the verdict flip.</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Every adjustment re-runs the full 52-week physics engine in real time — not simplified math.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge
              className={`${liveVerdict.color} text-sm px-3 py-1 font-bold tracking-wider`}
              data-testid="badge-live-verdict"
            >
              {liveVerdict.label}
            </Badge>
            {dirty && (
              <Button size="sm" variant="outline" onClick={reset} data-testid="button-reset-sensitivity">
                <RotateCcw className="w-3 h-3 mr-1" />
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Quick presets */}
        <div>
          <p className="text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wider">
            Quick scenarios
          </p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button
                key={p.label}
                size="sm"
                variant="outline"
                className="text-xs h-7 px-2.5 gap-1"
                onClick={() => applyPreset(p)}
                data-testid={`button-preset-${p.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              >
                {p.label === "Best case combo" && <Sparkles className="w-3 h-3" />}
                {p.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Sliders in two tabs */}
        <Tabs defaultValue="deal">
          <TabsList className="w-full">
            <TabsTrigger value="deal" className="flex-1 text-xs" data-testid="tab-deal-structure">
              Deal Structure
            </TabsTrigger>
            <TabsTrigger value="ops" className="flex-1 text-xs" data-testid="tab-operations">
              Operations
            </TabsTrigger>
          </TabsList>

          {/* ── Deal Structure ── */}
          <TabsContent value="deal" className="mt-4 space-y-5">
            <SliderRow
              icon={Banknote}
              label="Asking price"
              currentDisplay={
                <>
                  {fmtUsd(adjustedPrice)}{" "}
                  <span className={`text-xs ${adj.pricePct === 0 ? "text-muted-foreground" : adj.pricePct < 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}>
                    ({adj.pricePct > 0 ? "+" : ""}{adj.pricePct}%)
                  </span>
                </>
              }
              value={adj.pricePct}
              min={-20}
              max={20}
              step={1}
              onChange={(v) => pushAdj({ ...adj, pricePct: v })}
              leftLabel="−20% (negotiate hard)"
              rightLabel="+20% (full ask)"
              testId="price"
            />
            <SliderRow
              icon={DollarSign}
              label="Vend price / cycle"
              currentDisplay={
                <>
                  ${adjustedVend.toFixed(2)}{" "}
                  <span className={`text-xs ${adj.vendDelta === 0 ? "text-muted-foreground" : adj.vendDelta > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}>
                    ({adj.vendDelta > 0 ? "+" : ""}${adj.vendDelta.toFixed(2)})
                  </span>
                </>
              }
              value={adj.vendDelta}
              min={-0.5}
              max={0.5}
              step={0.05}
              onChange={(v) => pushAdj({ ...adj, vendDelta: +v.toFixed(2) })}
              leftLabel="−$0.50"
              rightLabel="+$0.50 per cycle"
              testId="vend"
            />
            {showRent && (
              <SliderRow
                icon={Building}
                label="Rent"
                currentDisplay={
                  <>
                    ${adjustedRentPsf}/sqft/yr{" "}
                    <span className={`text-xs ${adj.rentPct === 0 ? "text-muted-foreground" : adj.rentPct < 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}>
                      ({adj.rentPct > 0 ? "+" : ""}{adj.rentPct}%)
                    </span>
                  </>
                }
                value={adj.rentPct}
                min={-25}
                max={25}
                step={1}
                onChange={(v) => pushAdj({ ...adj, rentPct: v })}
                leftLabel="−25% (renegotiate)"
                rightLabel="+25% (renewal spike)"
                testId="rent"
              />
            )}
          </TabsContent>

          {/* ── Operations ── */}
          <TabsContent value="ops" className="mt-4 space-y-5">
            <SliderRow
              icon={Shirt}
              label="Add Wash-Dry-Fold"
              currentDisplay={
                <>
                  {adj.wdfLbsDelta === 0 ? (
                    <span className="text-muted-foreground text-xs">Off</span>
                  ) : (
                    <>
                      +{fmtUsd(wdfMonthly)}/mo{" "}
                      <span className="text-xs text-emerald-600 dark:text-emerald-400">
                        ({adj.wdfLbsDelta} lbs/day)
                      </span>
                    </>
                  )}
                </>
              }
              value={adj.wdfLbsDelta}
              min={0}
              max={150}
              step={5}
              onChange={(v) => pushAdj({ ...adj, wdfLbsDelta: v })}
              leftLabel="None"
              rightLabel={`150 lbs/day (${fmtUsd(wdfMonthlyRevenue(150, baselineInput))}/mo)`}
              testId="wdf"
            />
            <SliderRow
              icon={Users}
              label="Staff (FTEs)"
              currentDisplay={
                <>
                  {adjustedFtes} FTE{adjustedFtes !== 1 ? "s" : ""}{" "}
                  <span className={`text-xs ${adj.fteDelta === 0 ? "text-muted-foreground" : adj.fteDelta < 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}>
                    ({adj.fteDelta > 0 ? "+" : ""}{adj.fteDelta > 0 ? adj.fteDelta.toFixed(1) : adj.fteDelta.toFixed(1)})
                  </span>
                </>
              }
              value={adj.fteDelta}
              min={-2}
              max={2}
              step={0.5}
              onChange={(v) => pushAdj({ ...adj, fteDelta: v })}
              leftLabel="−2 (lean ops)"
              rightLabel="+2 (full crew)"
              testId="ftes"
            />
            <SliderRow
              icon={Zap}
              label="Customer demand"
              currentDisplay={
                <>
                  {adjustedCleanbi} CLEANBI{" "}
                  <span className={`text-xs ${adj.cleanbiDelta === 0 ? "text-muted-foreground" : adj.cleanbiDelta > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}>
                    ({adj.cleanbiDelta > 0 ? "+" : ""}{adj.cleanbiDelta} pts)
                  </span>
                </>
              }
              value={adj.cleanbiDelta}
              min={-15}
              max={15}
              step={1}
              onChange={(v) => pushAdj({ ...adj, cleanbiDelta: v })}
              leftLabel="−15 pts (pessimistic)"
              rightLabel="+15 pts (marketing lift)"
              testId="cleanbi"
            />
          </TabsContent>
        </Tabs>

        {/* Side-by-side comparison table */}
        <div>
          <p className="text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wider">
            Base case vs. your scenario
          </p>
          <div className="border rounded-lg overflow-x-auto text-sm">
            <div className="min-w-[480px]">
            <div className="grid grid-cols-4 bg-muted/50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b">
              <div>Metric</div>
              <div className="text-right">Base</div>
              <div className="text-right">Scenario</div>
              <div className="text-right">Change</div>
            </div>

            {([
              {
                label: "Revenue",
                base: fmtUsd(baseY.revenue),
                live: fmtUsd(liveY.revenue),
                delta: <DeltaCell delta={(liveY.revenue - baseY.revenue) / Math.max(Math.abs(baseY.revenue), 1) * 100} isPercent />,
                testId: "compare-revenue",
                highlight: false,
              },
              {
                label: "NOI / EBITDA",
                base: fmtUsd(baseY.noi),
                live: fmtUsd(liveY.noi),
                delta: <DeltaCell delta={liveY.noi - baseY.noi} isCurrency />,
                testId: "compare-noi",
                highlight: true,
              },
              {
                label: "DSCR",
                base: baseY.dscr > 0 ? baseY.dscr.toFixed(2) : "n/a",
                live: liveY.dscr > 0 ? liveY.dscr.toFixed(2) : "n/a",
                delta: baseY.dscr > 0 ? <DeltaCell delta={liveY.dscr - baseY.dscr} /> : <span className="text-muted-foreground text-xs">—</span>,
                testId: "compare-dscr",
                highlight: false,
              },
              {
                label: "DCF IRR",
                base: `${baseIrr}%`,
                live: `${liveIrr}%`,
                delta: <DeltaCell delta={liveIrr - baseIrr} isPercent />,
                testId: "compare-irr",
                highlight: false,
              },
              {
                label: "Cash-on-cash",
                base: `${baseY.cashOnCashPct}%`,
                live: `${liveY.cashOnCashPct}%`,
                delta: <DeltaCell delta={liveY.cashOnCashPct - baseY.cashOnCashPct} isPercent />,
                testId: "compare-coc",
                highlight: false,
              },
              {
                label: "Valuation (5× NOI)",
                base: fmtUsd(baseValuation),
                live: fmtUsd(liveValuation),
                delta: <DeltaCell delta={liveValuation - baseValuation} isCurrency />,
                testId: "compare-valuation",
                highlight: false,
              },
            ] as const).map((row) => (
              <div
                key={row.label}
                className={`grid grid-cols-4 px-4 py-2.5 items-center border-t ${row.highlight ? "bg-[hsl(var(--gold,40_50%_58%))]/5" : ""}`}
                data-testid={row.testId}
              >
                <div className={`font-medium ${row.highlight ? "text-[hsl(var(--gold,40_50%_58%))] font-semibold" : ""}`}>
                  {row.label}
                </div>
                <div className="text-right tabular-nums text-muted-foreground text-sm">{row.base}</div>
                <div className={`text-right tabular-nums font-semibold text-sm ${row.highlight ? "text-[hsl(var(--gold,40_50%_58%))]" : ""}`}>
                  {row.live}
                </div>
                <div className="flex justify-end">{row.delta}</div>
              </div>
            ))}
            </div>
          </div>
        </div>

        {/* Sensitivity insight */}
        {dirty && topLever && (
          <div
            className="flex items-start gap-2 text-xs bg-muted/30 rounded-md px-3 py-2.5"
            data-testid="sensitivity-insight"
          >
            <Sliders className="w-3.5 h-3.5 shrink-0 mt-0.5 text-muted-foreground" />
            <div>
              <span className="text-muted-foreground">Biggest individual lever: </span>
              <span className="font-semibold text-foreground">{topLever.label}</span>
              {Math.abs(topLever.estimated) > 100 && (
                <>
                  <span className="text-muted-foreground"> — estimated </span>
                  <span className={`font-semibold ${topLever.estimated > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}>
                    {topLever.estimated > 0 ? "+" : ""}{fmtUsd(topLever.estimated)}/yr NOI impact
                  </span>
                </>
              )}
              {leverInsights.length > 1 && (
                <span className="text-muted-foreground">
                  {" "}· {leverInsights.length} levers active
                </span>
              )}
            </div>
          </div>
        )}

        {runMut.isPending && (
          <div className="text-xs text-muted-foreground italic" data-testid="text-simulating">
            Re-simulating 52 weeks…
          </div>
        )}
      </CardContent>
    </Card>
  );
}
