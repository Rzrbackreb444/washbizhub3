/**
 * Deal Simulator — Compare mode.
 *
 * Renders two scenarios side-by-side. Each side can be:
 *   1) a sample id (?a=brooklyn-3000&b=vegas-1800), or
 *   2) a full encoded SimulationInput snapshot (?a=<base64>&b=<base64>),
 *      using the same encoding as the main simulator's "?s=" share link.
 *
 * For each side we hit the existing public endpoints:
 *   - /api/simulator/run-demo for a sample id
 *   - /api/simulator/run     for a custom input
 *
 * The page is deliberately read-only — no sliders, no save. Use the main
 * simulator to build each scenario, then link to /simulator/compare to put
 * them next to each other for a buyer's-bundle review.
 */
import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { parseFullSnapshot } from "@/lib/simulator-permalink";
import LenderVerdictChips from "@/components/simulator/LenderVerdictChips";
import DcfChart from "@/components/simulator/DcfChart";
import type { SimulationInput, SimulationResult } from "@shared/simulator-types";

interface SideState {
  loading: boolean;
  error: string | null;
  result: SimulationResult | null;
  label: string;
}

const fmtUsd = (n: number) =>
  Math.abs(n) >= 1_000_000
    ? `$${(n / 1_000_000).toFixed(2)}M`
    : `$${Math.round(n).toLocaleString()}`;

async function loadSide(key: string | null, fallbackLabel: string): Promise<Omit<SideState, "loading">> {
  if (!key) {
    return { result: null, error: "Add a scenario to this side", label: fallbackLabel };
  }
  // Try snapshot decode first — base64url snapshots are long; sample ids are short.
  const snapshot = parseFullSnapshot(`?s=${encodeURIComponent(key)}`);
  try {
    if (snapshot) {
      const res = await apiRequest("POST", "/api/simulator/run", {
        audience: snapshot.audience ?? "buyer",
        input: snapshot,
        save: false,
      });
      const data = (await res.json()) as { result: SimulationResult };
      return { result: data.result, error: null, label: snapshot.addressLabel || fallbackLabel };
    }
    const res = await apiRequest("POST", "/api/simulator/run-demo", { sampleId: key });
    const data = (await res.json()) as { result: SimulationResult };
    return { result: data.result, error: null, label: data.result.meta.addressLabel };
  } catch (err) {
    return {
      result: null,
      error: err instanceof Error ? err.message : "Failed to load scenario",
      label: fallbackLabel,
    };
  }
}

function ScenarioColumn({ side, slot }: { side: SideState; slot: "A" | "B" }) {
  if (side.loading) {
    return (
      <Card>
        <CardContent className="p-6 flex items-center justify-center min-h-[420px]">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }
  if (!side.result) {
    return (
      <Card>
        <CardContent className="p-6 min-h-[420px] flex flex-col items-center justify-center text-center gap-3">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Scenario {slot}</div>
          <p className="text-sm text-muted-foreground max-w-sm">
            {side.error ?? "No scenario loaded."} Pass <code className="font-mono">?{slot.toLowerCase()}=sampleId</code> or a shared snapshot in the URL.
          </p>
          <Link href="/simulator">
            <Button variant="outline" size="sm" data-testid={`button-build-${slot.toLowerCase()}`}>Build a scenario in the simulator →</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }
  const r = side.result;
  const yt = r.yearTotals;
  return (
    <Card data-testid={`column-compare-${slot.toLowerCase()}`}>
      <CardContent className="p-5 md:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Scenario {slot}</div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant="secondary">{r.meta.operatingMode}</Badge>
            <Badge variant="outline">{r.meta.sqFt.toLocaleString()} sqft</Badge>
            <Badge variant="outline">CLEANBI {r.meta.cleanbiScore}</Badge>
          </div>
        </div>
        <div className="font-semibold text-sm leading-snug break-words" data-testid={`text-address-${slot.toLowerCase()}`}>{r.meta.addressLabel}</div>

        <div className="grid grid-cols-2 gap-3">
          <Stat label="Revenue" value={fmtUsd(yt.revenue)} />
          <Stat label={yt.sde != null ? "SDE" : "NOI"} value={fmtUsd(yt.sde ?? yt.noi)} emphasize />
          <Stat label="DSCR Yr-1" value={yt.dscr.toFixed(2)} />
          <Stat label="DCF IRR" value={`${yt.dcfIrrPct.toFixed(1)}%`} emphasize />
          <Stat label="Cash-on-cash" value={`${yt.cashOnCashPct.toFixed(1)}%`} />
          <Stat label="Payback" value={`${yt.paybackYears} yrs`} />
        </div>

        <LenderVerdictChips
          sba={r.sbaVerdict}
          conventional={r.conventionalVerdict}
          usda={r.usdaVerdict}
        />

        <DcfChart cashFlows={r.cashFlows} />
      </CardContent>
    </Card>
  );
}

function Stat({ label, value, emphasize }: { label: string; value: string; emphasize?: boolean }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={emphasize ? "text-xl font-bold tabular-nums" : "text-base font-semibold tabular-nums"}>{value}</div>
    </div>
  );
}

export default function SimulatorComparePage() {
  const [sides, setSides] = useState<{ a: SideState; b: SideState }>({
    a: { loading: true, error: null, result: null, label: "A" },
    b: { loading: true, error: null, result: null, label: "B" },
  });

  // Read query once on mount.
  const { aKey, bKey } = useMemo(() => {
    if (typeof window === "undefined") return { aKey: null, bKey: null };
    const p = new URLSearchParams(window.location.search);
    return { aKey: p.get("a"), bKey: p.get("b") };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [a, b] = await Promise.all([loadSide(aKey, "A"), loadSide(bKey, "B")]);
      if (cancelled) return;
      setSides({
        a: { loading: false, ...a },
        b: { loading: false, ...b },
      });
    })();
    return () => { cancelled = true; };
  }, [aKey, bKey]);

  // Quick verdict-on-verdict winner cue
  const winner = useMemo(() => {
    const ra = sides.a.result, rb = sides.b.result;
    if (!ra || !rb) return null;
    if (ra.yearTotals.dcfIrrPct === rb.yearTotals.dcfIrrPct) return null;
    return ra.yearTotals.dcfIrrPct > rb.yearTotals.dcfIrrPct ? "A" : "B";
  }, [sides]);

  return (
    <>
      <Helmet>
        <title>Compare Two Deals — Deal Simulator | WashBizHub</title>
        <meta name="description" content="Stack two laundromat deals side-by-side: revenue, NOI, DSCR, DCF IRR, and SBA / Conventional / USDA verdicts. Pick the winner before you write an offer." />
        <link rel="canonical" href="https://washbizhub.com/simulator/compare" />
      </Helmet>
      <div className="container max-w-7xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <Link href="/simulator">
              <Button variant="ghost" size="sm" className="gap-1 -ml-2" data-testid="link-back-simulator">
                <ArrowLeft className="w-4 h-4" /> Back to simulator
              </Button>
            </Link>
            <h1 className="text-2xl md:text-3xl font-bold mt-1">Compare two deals</h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Run two scenarios through the Deal Simulator, then drop their share links into this page (or pick two samples) to stack the verdicts.
            </p>
          </div>
          {winner && (
            <Badge className="text-xs px-3 py-1" data-testid="badge-compare-winner">
              Higher 10-yr IRR: Scenario {winner}
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ScenarioColumn side={sides.a} slot="A" />
          <ScenarioColumn side={sides.b} slot="B" />
        </div>
      </div>
    </>
  );
}
