import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import type { SimulationResult, SimulationInput } from "@shared/simulator-types";
import {
  MapPin, ShieldCheck, DollarSign, TrendingDown,
  AlertTriangle, ArrowRight, Play, Pause, RotateCcw, Activity,
} from "lucide-react";

const NAVY = "#0A1628";
const GOLD = "#C8A661";
const RED = "#DC2626";
const GREEN = "#22C55E";

// Sample fed to the homepage demo. The engine produces the headline numbers
// (revenue, NOI, DSCR, IRR) live — if the fetch fails we fall back to the
// historically-validated Brooklyn figures so the page still tells the story.
const DEMO_SAMPLE_ID = "buy-brooklyn-corner";
const FALLBACK = {
  addressLabel: "123 Atlantic Ave, Brooklyn NY",
  sqFt: 1800,
  totalInvestment: 385000,
  revenueK: 164,
  noiK: 14,
  dscr: 0.38,
  irrPct: -85,
  noiMarginPct: 8.7,
  cocPct: -6.2,
  sbaStatus: "rejected" as const,
};

interface Step {
  id: string;
  eyebrow: string;
  headline: string;
  detail: string;
  metric?: { label: string; value: string; tone: "neutral" | "good" | "bad" };
  icon: typeof MapPin;
  durationMs: number;
}

function buildSteps(d: typeof FALLBACK): Step[] {
  const verdictHeadline = `10-year IRR: ${d.irrPct}%`;
  const verdictTone: "bad" | "good" | "neutral" = d.irrPct < 0 ? "bad" : d.irrPct >= 12 ? "good" : "neutral";
  const verdictWord = d.sbaStatus === "ready" ? "Worth a closer look" : "Walk away";
  return [
    {
      id: "address",
      eyebrow: "Step 1 — Paste any address",
      headline: d.addressLabel,
      detail: `${d.sqFt.toLocaleString()} sqft corner store. 12 washers. 12 dryers. Asking $${d.totalInvestment.toLocaleString()}.`,
      icon: MapPin,
      durationMs: 2200,
    },
    {
      id: "cleanbi",
      eyebrow: "Step 2 — CLEANBI grades the location",
      headline: "Score: 87 / 100  ·  Grade A",
      detail: "Renter density A+. Foot traffic A. Income B+. The broker is right — the location is real.",
      metric: { label: "Location grade", value: "A", tone: "good" },
      icon: ShieldCheck,
      durationMs: 2400,
    },
    {
      id: "math",
      eyebrow: "Step 3 — But does the math pencil?",
      headline: "Running 52 weeks of cash flow…",
      detail: "Per-machine cycle physics. Real utility drag. Capacity ceiling. Debt service.",
      icon: Activity,
      durationMs: 2400,
    },
    {
      id: "noi",
      eyebrow: "Step 4 — Year-end P&L",
      headline: `$${d.revenueK}k revenue  ·  $${d.noiK}k NOI`,
      detail: "Utilities, supplies, rent, labor, insurance, repairs — every line item simulated from per-machine cycle physics.",
      metric: { label: "NOI margin", value: `${d.noiMarginPct.toFixed(1)}%`, tone: d.noiMarginPct >= 15 ? "good" : d.noiMarginPct >= 8 ? "neutral" : "bad" },
      icon: DollarSign,
      durationMs: 2800,
    },
    {
      id: "dscr",
      eyebrow: "Step 5 — Debt service reality",
      headline: `DSCR: ${d.dscr.toFixed(2)}  ·  Cash-on-cash: ${d.cocPct >= 0 ? "+" : ""}${d.cocPct.toFixed(1)}%`,
      detail: `$${d.noiK}k of NOI against the loan. SBA underwriting requires DSCR ≥ 1.25.`,
      metric: { label: "DSCR", value: d.dscr.toFixed(2), tone: d.dscr >= 1.25 ? "good" : "bad" },
      icon: TrendingDown,
      durationMs: 3000,
    },
    {
      id: "verdict",
      eyebrow: "Step 6 — The verdict",
      headline: verdictHeadline,
      detail: `You just ${verdictTone === "bad" ? "dodged" : "validated"} a $${d.totalInvestment.toLocaleString()} decision. CLEANBI told you WHERE. The Simulator told you WHETHER.`,
      metric: { label: "Verdict", value: verdictWord, tone: verdictTone },
      icon: AlertTriangle,
      durationMs: 3600,
    },
  ];
}

export function SimulatorDemo() {
  // Live-fetch the demo numbers from the engine. 5-min React Query cache makes
  // this effectively a single call per page-session per visitor.
  const { data: engineData } = useQuery<{ result: SimulationResult; input: SimulationInput }>({
    queryKey: ["/api/simulator/run-demo", DEMO_SAMPLE_ID],
    queryFn: async () => {
      const res = await apiRequest("POST", "/api/simulator/run-demo", { sampleId: DEMO_SAMPLE_ID });
      return (await res.json()) as { result: SimulationResult; input: SimulationInput };
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
    // This is a passive marketing widget mounted on the home page. It MUST
    // never surface a destructive toast — after 2 page-loads from the same
    // IP the server returns 402 email_gate_required, and without this the
    // raw error code bleeds onto the hero as a red "Request failed" banner
    // (see screenshot incident 2026-05). Fall back silently to FALLBACK.
    meta: { suppressError: true },
  });

  // Derive headline figures from the live engine output (or fall back).
  const derived = (() => {
    if (!engineData?.result) return FALLBACK;
    const r = engineData.result;
    const inp = engineData.input;
    const revenue = r.yearTotals.revenue;
    const noi = r.yearTotals.noi;
    const cashFlow0 = r.cashFlows?.[0]?.freeCashFlow ?? noi - inp.annualDebtService;
    const equity = Math.max(1, inp.totalInvestment * 0.10);
    return {
      addressLabel: r.meta.addressLabel,
      sqFt: r.meta.sqFt,
      totalInvestment: inp.totalInvestment,
      revenueK: Math.round(revenue / 1000),
      noiK: Math.round(noi / 1000),
      dscr: r.yearTotals.dscr,
      irrPct: Math.round(r.yearTotals.irrPct),
      noiMarginPct: revenue > 0 ? Math.round((noi / revenue) * 1000) / 10 : 0,
      cocPct: Math.round((cashFlow0 / equity) * 1000) / 10,
      sbaStatus: r.sbaVerdict?.status ?? FALLBACK.sbaStatus,
    };
  })();

  const STEPS = buildSteps(derived);

  // Respect prefers-reduced-motion: freeze on the verdict step so the
  // accessibility-sensitive user still sees the punchline without churn.
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const [stepIdx, setStepIdx] = useState(prefersReducedMotion ? STEPS.length - 1 : 0);
  const [playing, setPlaying] = useState(!prefersReducedMotion);
  const [revenueAnim, setRevenueAnim] = useState(prefersReducedMotion ? derived.revenueK : 0);
  const [noiAnim, setNoiAnim] = useState(prefersReducedMotion ? derived.noiK : 0);
  const [dscrAnim, setDscrAnim] = useState(prefersReducedMotion ? derived.dscr : 0);
  const [irrAnim, setIrrAnim] = useState(prefersReducedMotion ? derived.irrPct : 0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inViewRef = useRef(false);
  const rafIdsRef = useRef<number[]>([]);

  // Pause when scrolled out of view; resume when back.
  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = entry.isIntersecting;
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Auto-advance through steps when playing.
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (!inViewRef.current && stepIdx > 0) return; // freeze when not visible
      setStepIdx((i) => (i + 1) % STEPS.length);
    }, STEPS[stepIdx].durationMs);
    return () => clearTimeout(t);
  }, [stepIdx, playing, STEPS]);

  // Animate the headline numbers when each relevant step lands. Targets the
  // live engine values; cancels in-flight rAF loops on cleanup.
  useEffect(() => {
    if (prefersReducedMotion) return;
    const id = STEPS[stepIdx].id;
    const cancel = (n: number) => rafIdsRef.current.push(n);
    if (id === "noi") {
      cancel(animateNumber(0, derived.revenueK, 1400, setRevenueAnim));
      cancel(animateNumber(0, derived.noiK, 1800, setNoiAnim));
    }
    if (id === "dscr") {
      cancel(animateNumber(0, derived.dscr, 1200, setDscrAnim));
    }
    if (id === "verdict") {
      cancel(animateNumber(0, derived.irrPct, 1600, setIrrAnim));
    }
    return () => {
      rafIdsRef.current.forEach((rid) => cancelAnimationFrame(rid));
      rafIdsRef.current = [];
    };
  }, [stepIdx, prefersReducedMotion, derived.revenueK, derived.noiK, derived.dscr, derived.irrPct]);

  const step = STEPS[stepIdx];
  const StepIcon = step.icon;
  const dscrTone = derived.dscr >= 1.25 ? GREEN : RED;
  const irrTone = derived.irrPct >= 0 ? GREEN : RED;

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden"
      style={{ background: NAVY }}
      data-testid="section-simulator-demo"
    >
      {/* subtle gold radial accent */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 30% 40%, rgba(200,166,97,0.08) 0%, transparent 55%)",
        }}
      />

      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-14 lg:py-20">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 lg:mb-12">
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-4"
            style={{
              background: "rgba(200,166,97,0.12)",
              border: "1px solid rgba(200,166,97,0.3)",
            }}
            data-testid="badge-simulator-eyebrow"
          >
            <Activity className="w-3.5 h-3.5" style={{ color: GOLD }} />
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: GOLD }}>
              New · The Deal Simulator
            </span>
          </div>
          <h2
            className="text-[1.75rem] sm:text-[2.25rem] lg:text-[3rem] font-extrabold text-white leading-[1.05] tracking-tight mb-3"
            data-testid="text-simulator-demo-title"
          >
            CLEANBI tells you <span style={{ color: GOLD }}>where</span>.
            <br className="hidden sm:block" />
            The Simulator tells you <span style={{ color: GOLD }}>whether</span>.
          </h2>
          <p className="text-sm sm:text-base text-white/65 leading-relaxed max-w-xl mx-auto">
            Watch a year of cash flow run on a real Brooklyn deal. A-grade location. Broker says it's a winner. The math says walk away.
          </p>
        </div>

        {/* The animated tape */}
        <div className="grid lg:grid-cols-5 gap-6 lg:gap-8 items-stretch">
          {/* LEFT — narrative tape (3 cols) */}
          <div className="lg:col-span-3">
            <div
              className="relative rounded-xl overflow-hidden h-full min-h-[360px] lg:min-h-[440px]"
              style={{
                background: "linear-gradient(135deg, #0E1D38 0%, #0A1628 100%)",
                border: "1px solid rgba(255,255,255,0.08)",
                boxShadow: "0 8px 40px rgba(0,0,0,0.4)",
              }}
              data-testid="simulator-demo-tape"
            >
              {/* Top progress bar */}
              <div className="flex gap-1 p-3">
                {STEPS.map((s, i) => (
                  <div
                    key={s.id}
                    className="flex-1 h-1 rounded-full overflow-hidden"
                    style={{ background: "rgba(255,255,255,0.08)" }}
                  >
                    <div
                      className="h-full transition-all"
                      style={{
                        background: i <= stepIdx ? GOLD : "transparent",
                        width: i < stepIdx ? "100%" : i === stepIdx ? "100%" : "0%",
                        transitionDuration: i === stepIdx ? `${step.durationMs}ms` : "300ms",
                      }}
                    />
                  </div>
                ))}
              </div>

              {/* Step content */}
              <div className="px-6 sm:px-8 pt-4 pb-8">
                <div
                  key={step.id}
                  className="animate-in fade-in slide-in-from-bottom-2 duration-500"
                  data-testid={`simulator-step-${step.id}`}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-8 h-8 rounded-md flex items-center justify-center"
                      style={{
                        background:
                          step.metric?.tone === "bad"
                            ? "rgba(220,38,38,0.18)"
                            : step.metric?.tone === "good"
                            ? "rgba(34,197,94,0.18)"
                            : "rgba(200,166,97,0.18)",
                      }}
                    >
                      <StepIcon
                        className="w-4 h-4"
                        style={{
                          color:
                            step.metric?.tone === "bad" ? RED :
                            step.metric?.tone === "good" ? GREEN : GOLD,
                        }}
                      />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-widest text-white/55">
                      {step.eyebrow}
                    </span>
                  </div>

                  <h3
                    className="text-[1.5rem] sm:text-[1.85rem] lg:text-[2.15rem] font-extrabold text-white leading-tight mb-3"
                    data-testid={`text-simulator-step-headline-${step.id}`}
                  >
                    {step.id === "noi" ? (
                      <>
                        <span style={{ color: GOLD }}>${revenueAnim}k</span>{" "}
                        revenue · <span style={{ color: GOLD }}>${noiAnim}k</span> NOI
                      </>
                    ) : step.id === "dscr" ? (
                      <>
                        DSCR: <span style={{ color: dscrTone }}>{dscrAnim.toFixed(2)}</span>
                        {" "}·{" "}
                        <span style={{ color: derived.cocPct >= 0 ? GREEN : RED }}>
                          {derived.cocPct >= 0 ? "+" : ""}{derived.cocPct.toFixed(1)}%
                        </span> cash-on-cash
                      </>
                    ) : step.id === "verdict" ? (
                      <>
                        10-year IRR: <span style={{ color: irrTone }}>{irrAnim}%</span>
                      </>
                    ) : (
                      step.headline
                    )}
                  </h3>

                  <p className="text-sm sm:text-base text-white/70 leading-relaxed max-w-2xl">
                    {step.detail}
                  </p>

                  {/* Big metric chip */}
                  {step.metric && (
                    <div className="mt-5 inline-flex items-center gap-3 px-4 py-2.5 rounded-lg"
                      style={{
                        background:
                          step.metric.tone === "bad" ? "rgba(220,38,38,0.12)" :
                          step.metric.tone === "good" ? "rgba(34,197,94,0.12)" :
                          "rgba(200,166,97,0.12)",
                        border: `1px solid ${
                          step.metric.tone === "bad" ? "rgba(220,38,38,0.35)" :
                          step.metric.tone === "good" ? "rgba(34,197,94,0.35)" :
                          "rgba(200,166,97,0.35)"
                        }`,
                      }}
                    >
                      <span className="text-xs font-bold uppercase tracking-widest text-white/55">
                        {step.metric.label}
                      </span>
                      <span
                        className="text-lg font-extrabold"
                        style={{
                          color:
                            step.metric.tone === "bad" ? RED :
                            step.metric.tone === "good" ? GREEN : GOLD,
                        }}
                      >
                        {step.metric.value}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom controls */}
              <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="w-8 h-8 rounded-md flex items-center justify-center hover-elevate"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
                  aria-label={playing ? "Pause demo" : "Play demo"}
                  data-testid="button-simulator-demo-toggle"
                >
                  {playing ? (
                    <Pause className="w-3.5 h-3.5 text-white/70" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-white/70" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => { setStepIdx(0); setPlaying(true); }}
                  className="w-8 h-8 rounded-md flex items-center justify-center hover-elevate"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
                  aria-label="Restart demo"
                  data-testid="button-simulator-demo-restart"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-white/70" />
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT — three live readouts + CTA (2 cols) */}
          <div className="lg:col-span-2 flex flex-col gap-3">
            <ReadoutCard
              label="Revenue"
              value={`$${(stepIdx >= 3 ? derived.revenueK : 0)}k`}
              tone="gold"
              active={stepIdx >= 3}
            />
            <ReadoutCard
              label="NOI margin"
              value={stepIdx >= 3 ? `${derived.noiMarginPct.toFixed(1)}%` : "—"}
              tone="gold"
              active={stepIdx >= 3}
            />
            <ReadoutCard
              label="DSCR (need ≥ 1.25)"
              value={stepIdx >= 4 ? derived.dscr.toFixed(2) : "—"}
              tone={derived.dscr >= 1.25 ? "good" : "bad"}
              active={stepIdx >= 4}
            />
            <ReadoutCard
              label="10-yr IRR"
              value={stepIdx >= 5 ? `${derived.irrPct >= 0 ? "+" : ""}${derived.irrPct}%` : "—"}
              tone={derived.irrPct >= 0 ? "good" : "bad"}
              active={stepIdx >= 5}
              big
            />

            <div className="mt-auto pt-4">
              <Link href="/simulator">
                <Button
                  className="w-full h-12 font-bold text-sm rounded-lg border-0"
                  style={{ background: GOLD, color: NAVY }}
                  data-testid="button-simulator-demo-cta"
                >
                  Run your address through the Simulator
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <p className="text-xs text-white/45 text-center mt-2">
                Free to try · 5 sample scenarios · Pro unlocks unlimited runs
              </p>
            </div>
          </div>
        </div>

        {/* Bottom strip: the institutional capability stack */}
        <div className="mt-8 lg:mt-12 grid grid-cols-2 sm:grid-cols-4 gap-3" data-testid="simulator-demo-capability-strip">
          {[
            { label: "Per-cycle utility physics", detail: "Gallons · therms · kWh by machine" },
            { label: "10-year DCF + IRR", detail: "5× EBITDA terminal" },
            { label: "Working capital drag", detail: "Weighted DSO from contracts" },
            { label: "OpCo / PropCo split", detail: "Building depr · appreciation" },
          ].map((cap) => (
            <div
              key={cap.label}
              className="rounded-md px-3 py-3"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
            >
              <div className="text-xs font-semibold text-white/85">{cap.label}</div>
              <div className="text-xs text-white/45 mt-0.5">{cap.detail}</div>
            </div>
          ))}
        </div>
      </div>

      <div
        className="h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${GOLD}30, transparent)` }}
      />
    </section>
  );
}

function ReadoutCard({
  label, value, tone, active, big,
}: {
  label: string;
  value: string;
  tone: "gold" | "bad" | "good";
  active: boolean;
  big?: boolean;
}) {
  const color = tone === "bad" ? RED : tone === "good" ? GREEN : GOLD;
  return (
    <div
      className="rounded-lg px-4 py-3 transition-all duration-500"
      style={{
        background: active ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.02)",
        border: `1px solid ${active ? `${color}55` : "rgba(255,255,255,0.06)"}`,
        opacity: active ? 1 : 0.55,
      }}
      data-testid={`readout-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
    >
      <div className="text-xs font-bold uppercase tracking-widest text-white/55 mb-1">
        {label}
      </div>
      <div
        className={`font-extrabold leading-none ${big ? "text-3xl" : "text-2xl"}`}
        style={{ color: active ? color : "rgba(255,255,255,0.3)" }}
      >
        {value}
      </div>
    </div>
  );
}

function animateNumber(
  from: number,
  to: number,
  durationMs: number,
  setter: (n: number) => void,
): number {
  const start = performance.now();
  let rafId = 0;
  function tick(now: number) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / durationMs, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = from + (to - from) * eased;
    setter(Math.abs(to) < 10 ? Math.round(value * 100) / 100 : Math.round(value));
    if (progress < 1) rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);
  return rafId;
}
