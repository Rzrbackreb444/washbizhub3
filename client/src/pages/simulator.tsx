/**
 * /simulator — Run-My-Laundromat visual simulator (the wow moment).
 *
 * Three sample scenarios (Buyer / Builder / Operator) each play a 10-second
 * time-lapse animation of a year of operations, then reveal year totals + a
 * 6-scenario optimizer comparison with the winner highlighted.
 *
 * Anon-friendly. The "Run with your address" CTA pushes signed-out users to
 * sign in; signed-in users get full personalization in the next phase.
 */

import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import {
  Play,
  RotateCcw,
  Share2,
  ArrowRight,
  ChevronRight,
  Building2,
  Hammer,
  TrendingUp,
  Info,
  Lock,
  ChevronDown,
  Building,
  FileSpreadsheet,
  FileText,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { NextCTA } from "@/components/NextCTA";
import { LearnMore } from "@/components/LearnMore";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import TimeLapseCanvas from "@/components/simulator/TimeLapseCanvas";
import ScenarioCompareCard from "@/components/simulator/ScenarioCompareCard";
import MetricExplainer from "@/components/simulator/MetricExplainer";
import WhyDiagnosis from "@/components/simulator/WhyDiagnosis";
import SensitivityPanel from "@/components/simulator/SensitivityPanel";
import DcfChart from "@/components/simulator/DcfChart";
import LenderVerdictChips from "@/components/simulator/LenderVerdictChips";
import { useTrackEvent } from "@/hooks/useTrackEvent";
import type { SimulationInput, SimulationResult, CitedNumber, MonteCarloBands } from "@shared/simulator-types";
import { buildFullShareUrl, parseFullSnapshot } from "@/lib/simulator-permalink";
import { buildSimulatorCsv, downloadCsv } from "@/lib/simulator-csv";

interface SamplePicker {
  id: string;
  audience: "buyer" | "builder" | "operator";
  title: string;
  blurb: string;
  hook: string;
  addressLabel: string;
  sqFt: number;
  cleanbiScore: number;
  washerCount: number;
  dryerCount: number;
}

const MODE_LABEL: Record<string, string> = {
  "self-serve": "Self-serve coin-op",
  hybrid: "Hybrid (vend + light WDF)",
  "full-service": "Full-service (vend + WDF + B2B)",
  opl: "OPL / Industrial plant",
};

const REGION_LABEL: Record<string, string> = {
  northeast: "Northeast",
  southeast: "Southeast",
  midwest: "Midwest",
  southwest: "Southwest",
  west: "West",
  pacific: "Pacific",
};

const AUDIENCE_ICON = {
  buyer: Building2,
  builder: Hammer,
  operator: TrendingUp,
};

const AUDIENCE_LABEL = {
  buyer: "Buyer",
  builder: "Builder",
  operator: "Operator",
};

function formatUsd(n: number): string {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1000) return `${sign}$${Math.round(abs / 1000)}k`;
  return `${sign}$${Math.round(abs).toLocaleString()}`;
}

interface CitedStatProps {
  label: React.ReactNode;
  value: string;
  citation?: CitedNumber;
  testId: string;
  emphasize?: boolean;
}

interface PnLRowProps {
  label: string;
  value: number;
  negative?: boolean;
  bold?: boolean;
  emphasize?: boolean;
}

function PnLRow({ label, value, negative, bold, emphasize }: PnLRowProps) {
  const display = negative ? `(${formatUsd(Math.abs(value))})` : formatUsd(value);
  const cls = [
    "tabular-nums text-right",
    bold ? "font-semibold" : "",
    emphasize ? "text-[hsl(var(--gold,40_50%_58%))] text-base" : "",
    negative && !bold ? "text-muted-foreground" : "",
  ].filter(Boolean).join(" ");
  return (
    <>
      <div className={`flex items-center ${bold ? "font-semibold" : "text-muted-foreground"} ${emphasize ? "text-foreground" : ""}`}>
        {bold ? label : <span className="pl-3">{label}</span>}
      </div>
      <div className={cls}>{display}</div>
    </>
  );
}

/**
 * SbaStamp — banker's red "REJECTED" / green "READY" overlay rotated -14°
 * across the top-right of the Year Totals card. Mirrors the look of a wet
 * ink stamp from an SBA underwriter's desk. Only renders when verdict exists.
 */
function SbaStamp({
  verdict,
}: {
  verdict?: SimulationResult["sbaVerdict"];
}) {
  if (!verdict) return null;
  const color =
    verdict.status === "ready"
      ? "#16a34a"
      : verdict.status === "marginal"
      ? "#d97706"
      : "#dc2626";
  const label =
    verdict.status === "ready"
      ? "SBA READY"
      : verdict.status === "marginal"
      ? "SBA MARGINAL"
      : "REJECTED BY SBA";
  return (
    <div
      className="pointer-events-none absolute top-3 right-3 md:top-4 md:right-6 z-10 select-none"
      style={{ transform: "rotate(-14deg)" }}
      data-testid={`sba-stamp-${verdict.status}`}
      aria-label={`SBA underwriting verdict: ${label}`}
    >
      <div
        className="px-3 py-1.5 md:px-4 md:py-2 font-extrabold uppercase tracking-[0.18em] text-[11px] md:text-sm rounded-sm"
        style={{
          color,
          border: `3px double ${color}`,
          background: "rgba(255,255,255,0.04)",
          textShadow: "0 1px 0 rgba(255,255,255,0.4)",
          letterSpacing: "0.18em",
          opacity: 0.92,
        }}
      >
        {label}
      </div>
    </div>
  );
}

function CitedStat({ label, value, citation, testId, emphasize }: CitedStatProps) {
  // When `label` is a ReactNode (e.g. MetricExplainer), it already owns its own
  // Tooltip — wrapping the whole stat in another Tooltip would nest Radix
  // triggers and steal focus. Render plain in that case; citation formula is
  // still surfaced via a tiny inline Info trigger separated from the label.
  const labelIsCustom = typeof label !== "string";
  return (
    <div>
      <div className="flex items-center gap-1 text-xs uppercase tracking-wider text-muted-foreground">
        {label}
        {citation && labelIsCustom && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="cursor-help opacity-60 hover:opacity-100"
                aria-label="How this is calculated"
                data-testid={`${testId}-citation`}
              >
                <Info className="w-3 h-3" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-sm">
              <div className="text-xs font-semibold mb-1">How this is calculated</div>
              <div className="text-xs mb-2">{citation.formula}</div>
              <div className="text-xs text-muted-foreground">Source: {citation.source}</div>
            </TooltipContent>
          </Tooltip>
        )}
        {citation && !labelIsCustom && <Info className="w-3 h-3 opacity-60" />}
      </div>
      {citation && !labelIsCustom ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <div
              className={`cursor-help tabular-nums font-bold ${emphasize ? "text-3xl text-[hsl(var(--gold,40_50%_58%))]" : "text-2xl"}`}
              data-testid={testId}
            >
              {value}
            </div>
          </TooltipTrigger>
          <TooltipContent className="max-w-sm">
            <div className="text-xs font-semibold mb-1">How this is calculated</div>
            <div className="text-xs mb-2">{citation.formula}</div>
            <div className="text-xs text-muted-foreground">Source: {citation.source}</div>
          </TooltipContent>
        </Tooltip>
      ) : (
        <div
          className={`tabular-nums font-bold ${emphasize ? "text-3xl text-[hsl(var(--gold,40_50%_58%))]" : "text-2xl"}`}
          data-testid={testId}
        >
          {value}
        </div>
      )}
    </div>
  );
}

export default function SimulatorPage() {
  const { toast } = useToast();
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [baselineInput, setBaselineInput] = useState<SimulationInput | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [playKey, setPlayKey] = useState(0);
  // Stress-Test handoff from /listing/:id — values written into URL params +
  // sessionStorage by `handleStressTest` in listing-detail.tsx. We surface them
  // as a context banner so the user can see what was loaded and pick the
  // closest sample to compare against.
  const [listingPrefill, setListingPrefill] = useState<{
    title?: string;
    address?: string;
    price?: number;
    annualRevenue?: number;
    monthlyRent?: number;
    listingId?: string;
  } | null>(null);
  // Owner-Operator mode — re-runs the engine with the owner's 1 FTE zeroed out
  // and surfaces SDE alongside NOI. Toggle lives in the Year Totals header.
  const [ownerOperator, setOwnerOperator] = useState(false);

  // Email gate — anonymous users get 2 free sample runs, then the server
  // returns 402 { emailGate: true } and we capture an email to unlock 50/wk
  // and enter them into the Memo nurture pipeline. `pendingSampleId` holds
  // the sample they tried to run so we can replay it after they submit.
  const [emailGateOpen, setEmailGateOpen] = useState(false);
  const [emailGateMsg, setEmailGateMsg] = useState<string>("");
  const [pendingSampleId, setPendingSampleId] = useState<string | null>(null);
  const [gateEmail, setGateEmail] = useState("");
  const [gateSubmitting, setGateSubmitting] = useState(false);

  // Funnel telemetry — every meaningful step in the Buyer's Gauntlet writes
  // an event so we can spot drop-off ("ran a sim but didn't click memo")
  // without bolting on a third-party analytics dependency.
  const track = useTrackEvent();

  // Paste-a-link prefill — extracts price/rent/revenue/address/sqft from a
  // public listing URL via Gemini. Result flows into the same `listingPrefill`
  // banner the Stress-Test handoff uses.
  const [pasteUrl, setPasteUrl] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [pasteMode, setPasteMode] = useState<"url" | "text">("url");
  const prefillMut = useMutation({
    mutationFn: async (url: string) => {
      const res = await apiRequest("POST", "/api/simulator/prefill-from-url", { url });
      return (await res.json()) as {
        prefill: {
          title?: string;
          address?: string;
          price?: number;
          annualRevenue?: number;
          monthlyRent?: number;
          sqFt?: number;
          sourceUrl?: string;
        };
      };
    },
    onSuccess: (data) => {
      setListingPrefill({
        title: data.prefill.title,
        address: data.prefill.address,
        price: data.prefill.price,
        annualRevenue: data.prefill.annualRevenue,
        monthlyRent: data.prefill.monthlyRent,
      });
      setPasteUrl("");
      toast({
        title: "Listing values loaded",
        description: `Imported ${[
          data.prefill.price && `$${data.prefill.price.toLocaleString()} price`,
          data.prefill.annualRevenue && `$${data.prefill.annualRevenue.toLocaleString()} revenue`,
          data.prefill.monthlyRent && `$${data.prefill.monthlyRent.toLocaleString()}/mo rent`,
        ].filter(Boolean).join(" · ") || "address only"}. Now pick the closest sample below.`,
      });
      const el = document.querySelector('[data-testid="banner-listing-prefill"]');
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      track("simulator_prefill_url_success", {
        hasPrice: !!data.prefill.price,
        hasRevenue: !!data.prefill.annualRevenue,
        hasRent: !!data.prefill.monthlyRent,
      });
    },
    onError: (err: any) => {
      track("simulator_prefill_url_failed", { code: err?.status, reason: err?.data?.error });
      toast({
        title: "Couldn't auto-fill from that link",
        description: err?.data?.message || "Try LoopNet, BizBuySell, Crexi, or paste the listing text directly.",
        variant: "destructive",
      });
    },
  });

  // Raw-text fallback — same Gemini extraction, no fetch. Use when the
  // listing site is login-walled, geo-blocked, or off the host allowlist.
  const prefillTextMut = useMutation({
    mutationFn: async (text: string) => {
      const res = await apiRequest("POST", "/api/simulator/prefill-from-text", { text });
      return (await res.json()) as {
        prefill: {
          title?: string;
          address?: string;
          price?: number;
          annualRevenue?: number;
          monthlyRent?: number;
          sqFt?: number;
        };
      };
    },
    onSuccess: (data) => {
      setListingPrefill({
        title: data.prefill.title,
        address: data.prefill.address,
        price: data.prefill.price,
        annualRevenue: data.prefill.annualRevenue,
        monthlyRent: data.prefill.monthlyRent,
      });
      setPasteText("");
      toast({
        title: "Listing values loaded from text",
        description: "Pick the closest sample below to benchmark against.",
      });
      const el = document.querySelector('[data-testid="banner-listing-prefill"]');
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      track("simulator_prefill_text_success", {
        hasPrice: !!data.prefill.price,
        hasRevenue: !!data.prefill.annualRevenue,
      });
    },
    onError: (err: any) => {
      track("simulator_prefill_text_failed", { code: err?.status, reason: err?.data?.error });
      toast({
        title: "Couldn't extract from that text",
        description: err?.data?.message || "Make sure you pasted the listing description, not just a headline.",
        variant: "destructive",
      });
    },
  });

  const ownerOpMut = useMutation({
    mutationFn: async (next: boolean) => {
      if (!baselineInput) throw new Error("no baseline");
      const res = await apiRequest("POST", "/api/simulator/run", {
        audience: baselineInput.audience,
        input: { ...baselineInput, ownerOperator: next },
        save: false,
      });
      return { res: (await res.json()) as { result: SimulationResult }, next };
    },
    onSuccess: ({ res, next }) => {
      setResult(res.result);
      setOwnerOperator(next);
      // Keep baselineInput in sync so SensitivityPanel re-derives from the new baseline.
      setBaselineInput((b) => (b ? { ...b, ownerOperator: next } : b));
    },
    onError: () => {
      toast({
        title: "Couldn't switch mode",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    },
  });

  const { data: samplesData, isLoading: samplesLoading } = useQuery<{
    samples: SamplePicker[];
  }>({
    queryKey: ["/api/simulator/samples"],
  });

  const runDemo = useMutation({
    mutationFn: async (sampleId: string) => {
      const res = await apiRequest("POST", "/api/simulator/run-demo", { sampleId });
      return (await res.json()) as {
        result: SimulationResult;
        input: SimulationInput;
        title: string;
      };
    },
    onSuccess: (data, sampleId) => {
      setSelectedSampleId(sampleId);
      setResult(data.result);
      setBaselineInput(data.input);
      setRevealed(false);
      setPlayKey((k) => k + 1);
      // Funnel telemetry — capture the verdict so we can later segment users
      // who saw a "ready" sim but never clicked through to the memo.
      track("simulator_run_complete", {
        sampleId,
        sbaStatus: data.result.sbaVerdict?.status ?? null,
        dscr: data.result.yearTotals.dscr,
        cashOnCashPct: data.result.yearTotals.cashOnCashPct,
        dcfIrrPct: data.result.yearTotals.dcfIrrPct,
      });
    },
    onError: (err: any, sampleId) => {
      if (err?.status === 402) {
        // Soft-wall: server says we need an email before more runs are allowed.
        // Open the capture modal, remember the sample so we can replay after
        // the email is on file.
        if (err?.data?.emailGate) {
          setEmailGateMsg(
            err?.data?.message ||
              "Drop an email to keep exploring — we'll send the Memo cheat-sheet too.",
          );
          setPendingSampleId(sampleId as string);
          setEmailGateOpen(true);
          return;
        }
        // Hard cap (already unlocked) — fall through to sign-in CTA.
        toast({
          title: "Free simulator limit reached",
          description: err?.data?.message || "Sign in to keep simulating — unlimited runs on the free signed-in tier.",
          variant: "destructive",
          action: (
            <a
              href={err?.data?.upgradeHref || "/sign-in"}
              className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover-elevate active-elevate-2"
              data-testid="link-quota-signin"
            >
              Sign in
            </a>
          ),
        });
        return;
      }
      if (err?.status === 429) {
        toast({
          title: "Slow down a touch",
          description: "Too many simulator runs in a short window. Try again in a minute.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Could not run the simulation",
        description: "Please try again in a moment.",
        variant: "destructive",
      });
    },
  });

  // Read the wbh_cid first-party cookie (set by analytics) so we can attribute
  // anonymous gate-unlocks back to the right visitor session in the leads
  // pipeline. Falls back to empty string if the cookie hasn't been planted yet.
  const readClientIdCookie = (): string => {
    if (typeof document === "undefined") return "";
    const m = document.cookie.match(/(?:^|; )wbh_cid=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : "";
  };

  const readUtm = (key: string): string => {
    if (typeof window === "undefined") return "";
    try {
      const sp = new URLSearchParams(window.location.search);
      return sp.get(key) || "";
    } catch {
      return "";
    }
  };

  async function submitEmailGate(e: React.FormEvent) {
    e.preventDefault();
    // Re-entrancy guard — React state update from setGateSubmitting is async,
    // so a rapid double-click on the submit button can fire two requests
    // before `disabled` propagates. This short-circuits the second call.
    if (gateSubmitting) return;
    const email = gateEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({
        title: "Email doesn't look right",
        description: "Double-check the address and try again.",
        variant: "destructive",
      });
      return;
    }
    setGateSubmitting(true);
    try {
      await apiRequest("POST", "/api/simulator/unlock-email", {
        email,
        clientId: readClientIdCookie() || undefined,
        utmSource: readUtm("utm_source") || undefined,
        utmMedium: readUtm("utm_medium") || undefined,
        utmCampaign: readUtm("utm_campaign") || undefined,
      });
      toast({
        title: "You're in — Memo cheat-sheet on its way",
        description: "Unlocking your simulation now.",
      });
      setEmailGateOpen(false);
      // Replay the run the user originally tried.
      const replay = pendingSampleId;
      setPendingSampleId(null);
      setGateEmail("");
      if (replay) runDemo.mutate(replay);
    } catch (err: any) {
      toast({
        title: "Couldn't save that email",
        description: err?.data?.message || "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setGateSubmitting(false);
    }
  }

  // Scroll the player into view when a sample is picked.
  useEffect(() => {
    if (result) {
      const el = document.getElementById("simulator-stage");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  // Stress-Test prefill consumer — fires once on mount. URL params take
  // precedence over sessionStorage when both exist. Stale storage entries
  // (>1 hour) are ignored to avoid accidental reuse across sessions.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const fromListing = params.get("from") === "listing";
    let payload: NonNullable<typeof listingPrefill> | null = null;
    try {
      const raw = sessionStorage.getItem("wbh_simulator_prefill");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && Date.now() - (parsed.ts || 0) < 60 * 60 * 1000) {
          payload = {
            title: parsed.title,
            address: parsed.address,
            price: parsed.price,
            annualRevenue: parsed.annualRevenue,
            monthlyRent: parsed.monthlyRent,
            listingId: parsed.listingId,
          };
        }
        sessionStorage.removeItem("wbh_simulator_prefill");
      }
    } catch {}
    // URL params override storage if present
    const urlPrice = parseFloat(params.get("price") || "");
    const urlRevenue = parseFloat(params.get("revenue") || "");
    const urlRent = parseFloat(params.get("rent") || "");
    const urlAddress = params.get("address");
    if (urlPrice || urlRevenue || urlRent || urlAddress || fromListing) {
      payload = {
        ...(payload || {}),
        ...(urlAddress ? { address: urlAddress } : {}),
        ...(isFinite(urlPrice) && urlPrice > 0 ? { price: urlPrice } : {}),
        ...(isFinite(urlRevenue) && urlRevenue > 0 ? { annualRevenue: urlRevenue } : {}),
        ...(isFinite(urlRent) && urlRent > 0 ? { monthlyRent: urlRent } : {}),
      };
    }
    if (payload && (payload.price || payload.annualRevenue || payload.monthlyRent || payload.address)) {
      setListingPrefill(payload);
      toast({
        title: "Listing values loaded",
        description: `Stress-testing ${payload.address || "your selected listing"}. Pick a sample below to benchmark against.`,
      });
    }
  // Run once on mount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Deal threading — arriving from a persistent deal (?dealId=N) prefills the
  // banner from that saved target and writes the "simulated" stage back so the
  // deal accrues this Gauntlet step. Best-effort: anonymous users 401 silently.
  const dealId = useMemo(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("dealId");
  }, []);

  useEffect(() => {
    if (!dealId) return;
    (async () => {
      try {
        const res = await apiRequest("GET", `/api/deals/${dealId}`);
        const d = await res.json();
        if (d && (d.askingPrice || d.annualRevenue || d.monthlyRent || d.address)) {
          setListingPrefill({
            title: d.name || undefined,
            address: d.address || undefined,
            price: d.askingPrice || undefined,
            annualRevenue: d.annualRevenue || undefined,
            monthlyRent: d.monthlyRent || undefined,
          });
          toast({
            title: "Target loaded",
            description: `Stress-testing ${d.address}. Pick a sample below to benchmark against.`,
          });
        }
      } catch {}
    })();
    // fire once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealId]);

  const wroteSimRef = useRef(false);
  useEffect(() => {
    if (!dealId || !result || wroteSimRef.current) return;
    wroteSimRef.current = true;
    const r: any = result;
    const snapshot = {
      noiYear1: r?.yearTotals?.noi ?? r?.noiYear1 ?? null,
      sde: r?.yearTotals?.sde ?? r?.sde ?? null,
      dscr: r?.dscr ?? null,
      verdict: r?.verdict ?? r?.summary ?? null,
    };
    apiRequest("PATCH", `/api/deals/${dealId}`, {
      stage: "simulated",
      simulatorData: snapshot,
    }).catch(() => {});
  }, [result, dealId]);

  // Permalink snapshot — ?s=<base64url(JSON)> reproduces the exact input
  // (machine layout + slider state) that another user shared. Wins over
  // sample id / compact prefill if present. Hits the regular /run endpoint
  // so the engine validates the payload server-side.
  useEffect(() => {
    if (typeof window === "undefined" || result) return;
    const snapshot = parseFullSnapshot(window.location.search);
    if (!snapshot) return;
    track("simulator_snapshot_link_loaded", { address: snapshot.addressLabel });
    (async () => {
      try {
        const res = await apiRequest("POST", "/api/simulator/run", {
          audience: snapshot.audience ?? "buyer",
          input: snapshot,
          save: false,
        });
        const data = (await res.json()) as { result: SimulationResult };
        setResult(data.result);
        setBaselineInput(snapshot);
        setRevealed(true);
        toast({
          title: "Shared scenario loaded",
          description: `Stress-testing ${snapshot.addressLabel}. Drag the sliders to make it yours.`,
        });
      } catch {
        toast({ title: "Couldn't load that share link", description: "It may be malformed or expired.", variant: "destructive" });
      }
    })();
    // fire once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Deep-link: ?sample=<id> auto-runs the matching scenario on mount so blog
  // posts and emails can drop a reader straight into a specific simulation.
  // Waits for the samples list to load so we only fire on a known id.
  const samples = samplesData?.samples;
  useEffect(() => {
    if (!samples || result || runDemo.isPending) return;
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get("sample");
    if (wanted && samples.some((s) => s.id === wanted)) {
      runDemo.mutate(wanted);
    }
    // intentionally only depend on samples list — fire once when it arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [samples]);

  const winningScenario = useMemo(
    () => result?.optimizer.find((s) => s.isWinner) ?? null,
    [result],
  );

  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const handleDownloadLenderPdf = async () => {
    if (!baselineInput) return;
    setDownloadingPdf(true);
    track("simulator_lender_pdf_download", {
      sbaStatus: result?.sbaVerdict?.status ?? null,
      address: baselineInput.addressLabel,
    });
    try {
      const res = await fetch("/api/simulator/lender-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ input: baselineInput }),
      });
      if (!res.ok) {
        if (res.status === 402) {
          const data = await res.json().catch(() => ({}));
          toast({
            title: "Free PDF previews used up",
            description: data?.message || "Sign in to download clean lender-ready PDFs without the watermark.",
            variant: "destructive",
            action: (
              <a
                href={data?.upgradeHref || "/sign-in"}
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover-elevate active-elevate-2"
                data-testid="link-pdf-signin"
              >
                Sign in
              </a>
            ),
          });
          return;
        }
        if (res.status === 429) {
          toast({
            title: "Slow down a touch",
            description: "Too many PDF requests in a short window. Try again in a minute.",
            variant: "destructive",
          });
          return;
        }
        throw new Error(`HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeAddr = (baselineInput.addressLabel || "lender-narrative")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60);
      a.download = `lender-narrative-${safeAddr}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({
        title: "Lender Narrative downloaded",
        description: "Drop it into your loan packet or send to your BDO.",
      });
    } catch {
      toast({
        title: "Download failed",
        description: "Please try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleShare = async () => {
    // Prefer a full-fidelity snapshot URL so the recipient lands on the
    // exact same scenario (machines, sliders, owner-op state). Falls back
    // to the current href if no baseline yet (shouldn't happen — Share
    // only renders after a run).
    const path = effectiveInput ? buildFullShareUrl(effectiveInput) : window.location.pathname;
    const url = `${window.location.origin}${path}`;
    track("simulator_share_link_built", {
      hasSnapshot: !!baselineInput,
      sbaStatus: result?.sbaVerdict?.status ?? null,
    });
    try {
      if (navigator.share) {
        await navigator.share({
          title: "I just simulated a laundromat",
          text: "Try the WashBizHub Simulator — this exact deal pre-loaded.",
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        toast({ title: "Share link copied", description: "Pastes the entire scenario, sliders and all." });
      }
    } catch {
      // user cancelled share — no-op
    }
  };

  const handleDownloadCsv = () => {
    if (!result) return;
    const safeAddress = result.meta.addressLabel.replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 40);
    track("simulator_csv_export", { sbaStatus: result.sbaVerdict?.status ?? null });
    downloadCsv(`washbizhub-proforma-${safeAddress || "deal"}.csv`, buildSimulatorCsv(result));
    toast({ title: "Pro-forma CSV downloaded", description: "Drop it straight into your underwriting spreadsheet." });
  };

  // Active scenario input — `baselineInput` is the unmodified run; the
  // SensitivityPanel emits its own `applyAdjustments(...)` result here as
  // the user drags sliders. Share / CSV / Monte Carlo all use this so the
  // captured scenario matches what's currently on-screen, not the stale
  // baseline. Falls back to baselineInput when no adjustments are live.
  const [activeInput, setActiveInput] = useState<SimulationInput | null>(null);
  const effectiveInput = activeInput ?? baselineInput;
  useEffect(() => { setActiveInput(baselineInput); }, [baselineInput]);

  // Monte Carlo — 120-run confidence band on Year-1 NOI / DSCR.
  const [monteCarlo, setMonteCarlo] = useState<MonteCarloBands | null>(null);
  const monteCarloMut = useMutation({
    mutationFn: async () => {
      const input = effectiveInput;
      if (!input) throw new Error("no baseline");
      const res = await apiRequest("POST", "/api/simulator/run-monte-carlo", { input });
      return (await res.json()) as { result: SimulationResult; bands: MonteCarloBands };
    },
    onSuccess: (data) => {
      setMonteCarlo(data.bands);
      // Splice the bands onto the live result so CSV export picks them up.
      setResult((prev) => (prev ? { ...prev, monteCarlo: data.bands } : prev));
      track("simulator_monte_carlo_run", {
        sbaReadyPct: data.bands.sbaReadyPct,
        iterations: data.bands.iterations,
      });
    },
    onError: () => {
      toast({ title: "Monte Carlo failed", description: "Try again in a moment.", variant: "destructive" });
    },
  });
  // Reset bands when the user re-runs from scratch (avoid stale numbers).
  useEffect(() => { setMonteCarlo(null); }, [baselineInput]);

  return (
    <TooltipProvider delayDuration={150}>
      <Helmet>
        <title>Run My Laundromat — Live Visual Simulator | WashBizHub</title>
        <meta
          name="description"
          content="Watch a year of operations play out in 10 seconds. See revenue, breakdowns, and the $50k+ you could be making. Buyer, builder, or operator — run any address."
        />
        <meta property="og:title" content="Run My Laundromat — Live Visual Simulator" />
        <meta
          property="og:description"
          content="Watch a year of operations play out in 10 seconds. Run any address. See your CLEANBI score, your year-end NOI, and the optimization that wins."
        />
        <meta property="og:type" content="website" />
        <meta property="og:video" content="https://washbizhub.com/videos/simulator-demo-60s.mp4" />
        <meta property="og:image" content="https://washbizhub.com/videos/simulator-demo-thumbnail.jpg" />
        <link rel="canonical" href="https://washbizhub.com/simulator" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "SoftwareApplication",
                "@id": "https://washbizhub.com/simulator#software",
                name: "WashBizHub Deal Simulator",
                applicationCategory: "BusinessApplication",
                applicationSubCategory: "Financial modeling",
                operatingSystem: "Web",
                description:
                  "52-week visual simulation of a laundromat deal. Per-machine cycle physics, real utility tariffs, debt service, working-capital float, and 10-year DCF IRR. Tells buyers whether a deal pencils before they sign.",
                offers: [
                  { "@type": "Offer", price: "0", priceCurrency: "USD", description: "Free simulator" },
                  { "@type": "Offer", price: "199", priceCurrency: "USD", description: "Pro — unlimited runs/mo" },
                ],
                featureList: [
                  "DSCR / cash-on-cash / IRR underwriting",
                  "Per-machine cycle modeling (washer + dryer + WDF)",
                  "Regional utility tariff and BOD surcharge",
                  "10-year DCF + terminal value",
                  "OpCo / PropCo real estate split",
                  "6-scenario optimizer with winner pick",
                ],
                url: "https://washbizhub.com/simulator",
              },
              {
                "@type": "VideoObject",
                "@id": "https://washbizhub.com/simulator#video",
                name: "How the WashBizHub Simulator killed a $385K Brooklyn deal",
                description:
                  "60-second walkthrough: a Brooklyn coin-op listed at $385K with a Grade-A CLEANBI score. Pro forma claims $94K NOI. The simulator runs the actual physics and shows DSCR 0.38, IRR -85%. The simulator paid for itself before the deal was even signed.",
                thumbnailUrl: "https://washbizhub.com/videos/simulator-demo-thumbnail.jpg",
                uploadDate: "2026-05-09",
                duration: "PT1M7S",
                contentUrl: "https://washbizhub.com/videos/simulator-demo-60s.mp4",
                embedUrl: "https://washbizhub.com/simulator",
                publisher: {
                  "@type": "Organization",
                  name: "WashBizHub",
                  logo: {
                    "@type": "ImageObject",
                    url: "https://washbizhub.com/washbizhub-logo.png",
                  },
                },
              },
              {
                "@type": "FAQPage",
                "@id": "https://washbizhub.com/simulator#faq",
                mainEntity: [
                  {
                    "@type": "Question",
                    name: "How accurate is the WashBizHub Simulator?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "It builds bottom-up from per-machine cycle physics, real regional utility tariffs, TRSA productivity benchmarks for OPL, and SBA 7(a) underwriting standards. Every formula is visible — hover any metric to see how it was calculated.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "What's the difference between CLEANBI and the Simulator?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "CLEANBI tells you WHERE — the location's demand, competition, and 17-factor score. The Simulator tells you WHETHER IT PENCILS — given a specific equipment mix, asking price, and debt structure, does the deal service the loan and clear your hurdle rate. You need both.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "Why does the Simulator fail deals the broker pro forma shows working?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Broker pro formas typically annualize the seller's best month, skip working-capital float on commercial AR, miss BOD/TSS sewer surcharges, under-count loaded labor, and ignore regional utility differentials. The Simulator builds bottom-up from cycles, so it captures all five.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "What is DSCR and why does the Simulator flag it?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "DSCR is NOI divided by annual debt service. SBA 7(a) requires 1.25 minimum — the store must generate 25% more NOI than the loan needs. Below 1.0 it can't pay its own loan. Most failed laundromat deals fail this single ratio.",
                    },
                  },
                ],
              },
            ],
          })}
        </script>
      </Helmet>

      <div className="min-h-screen bg-background">
        {/* Stress-Test prefill banner — shown when the user arrived from a
            listing's "Stress-Test This Deal" CTA. Surfaces the loaded
            price/revenue/rent so the user has context while choosing a sample. */}
        {listingPrefill && (
          <div
            className="border-b"
            style={{ borderColor: "#2A2F35", background: "linear-gradient(90deg, rgba(184,115,51,0.10), rgba(184,115,51,0.03))" }}
            data-testid="banner-listing-prefill"
          >
            <div className="container mx-auto max-w-6xl px-4 py-4 flex items-center gap-4 flex-wrap">
              <div className="flex-1 min-w-[220px]">
                <div className="text-[10px] font-mono uppercase tracking-[0.25em] mb-1" style={{ color: "#C8A661" }}>
                  Stress-Testing Listing
                </div>
                <div className="text-sm font-semibold" data-testid="text-prefill-address">
                  {listingPrefill.address || listingPrefill.title || "Loaded from listing"}
                </div>
              </div>
              <div className="flex items-center gap-4 text-sm font-mono tabular-nums">
                {listingPrefill.price ? (
                  <div data-testid="text-prefill-price">
                    <span className="text-muted-foreground text-xs uppercase tracking-widest mr-1">Price</span>
                    ${listingPrefill.price.toLocaleString()}
                  </div>
                ) : null}
                {listingPrefill.annualRevenue ? (
                  <div data-testid="text-prefill-revenue">
                    <span className="text-muted-foreground text-xs uppercase tracking-widest mr-1">Revenue</span>
                    ${listingPrefill.annualRevenue.toLocaleString()}
                  </div>
                ) : null}
                {listingPrefill.monthlyRent ? (
                  <div data-testid="text-prefill-rent">
                    <span className="text-muted-foreground text-xs uppercase tracking-widest mr-1">Rent/mo</span>
                    ${listingPrefill.monthlyRent.toLocaleString()}
                  </div>
                ) : null}
              </div>
              {listingPrefill.listingId && (
                <Button asChild variant="outline" size="sm" data-testid="link-back-to-listing">
                  <Link href={`/listing/${listingPrefill.listingId}`}>← Back to listing</Link>
                </Button>
              )}
            </div>
          </div>
        )}

        {/* HERO */}
        <section className="border-b bg-gradient-to-b from-card to-background">
          <div className="container mx-auto px-4 py-12 max-w-6xl">
            <div className="flex flex-col items-start gap-4">
              <Badge variant="outline" className="gap-1">
                <Play className="w-3 h-3" />
                New · Live Simulator
              </Badge>
              <h1
                className="text-4xl md:text-5xl font-bold tracking-tight"
                data-testid="text-simulator-hero-title"
              >
                Watch a year of your laundromat play out
                <span className="text-[hsl(var(--gold,40_50%_58%))]"> in 10 seconds.</span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl">
                Pick a sample below. See the floor light up as customers arrive, machines
                cycle, and revenue stacks. End the year with the exact lever that wins.
              </p>
              <div className="flex flex-wrap gap-3 mt-2">
                <Button asChild variant="outline" data-testid="link-cleanbi-method">
                  <Link href="/cleanbi-methodology">
                    How CLEANBI works <ChevronRight className="w-4 h-4" />
                  </Link>
                </Button>
                <Button asChild data-testid="link-pricing">
                  <Link href="/pricing">
                    Get unlimited runs (Pro) <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* EEAT — author / methodology block (collapsed by default: tool-first) */}
        <section className="container mx-auto px-4 max-w-6xl">
          <LearnMore
            title="Who built this & how the math works"
            subtitle="Methodology, sources, and the standards every formula follows"
            testId="learnmore-methodology"
          >
          <Card className="bg-card/50 border-0 shadow-none">
            <CardContent className="p-5 md:p-6 flex flex-col md:flex-row items-start gap-4">
              <img
                src="/blog-images/nick-kremers-author.jpg"
                alt="Nick Kremers, founder of WashBizHub"
                className="w-16 h-16 rounded-full object-cover shrink-0 border border-border"
                data-testid="img-author-nick"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <div className="font-semibold" data-testid="text-author-name">
                    Built by Nick Kremers
                  </div>
                  <Badge variant="secondary" className="text-xs">Founder, WashBizHub</Badge>
                  <Badge variant="outline" className="text-xs">Laundromat Business & Marketplace | WashBizHub</Badge>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Third-generation laundromat professional and founder of WashBizHub. Built
                  these tools to codify exactly how sophisticated buyers and SBA lenders
                  underwrite deals. Every formula follows the same three standards: SBA 7(a)
                  DSCR ≥ 1.25, TRSA productivity benchmarks for OPL (PPOH 115–160), and the
                  per-machine cycle physics in the Coin Laundry Association's CapEx playbook.
                  Every formula is shown — hover any metric to see the source.{" "}
                  <Link
                    href="/cleanbi-methodology"
                    className="text-foreground underline underline-offset-2 hover:opacity-80"
                    data-testid="link-methodology"
                  >
                    Full methodology
                  </Link>
                  .
                </p>
              </div>
            </CardContent>
          </Card>
          </LearnMore>
        </section>

        {/* PASTE-A-LINK — extract price/rent/revenue/address from a real listing
            so the user can stress-test the exact deal they're considering. */}
        <section className="container mx-auto px-4 pt-10 max-w-6xl">
          <Card className="border-dashed bg-card/40">
            <CardContent className="p-5 md:p-6 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Building className="w-4 h-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                      {pasteMode === "url" ? "Paste a listing URL" : "Paste listing text"}
                    </h3>
                    <Badge variant="outline" className="text-[10px]">
                      {pasteMode === "url" ? "21 broker sites supported" : "Works for any listing"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {pasteMode === "url"
                      ? "Auto-extracts price, revenue, rent, and address. Free up to 10 prefills/day for anonymous users."
                      : "Login-walled, geo-blocked, or off the allowlist? Paste the listing description here — same extractor, no fetch."}
                  </p>
                </div>
                <div className="flex gap-2 md:min-w-[460px]">
                  {pasteMode === "url" ? (
                    <>
                      <input
                        type="url"
                        inputMode="url"
                        placeholder="https://www.loopnet.com/Listing/..."
                        value={pasteUrl}
                        onChange={(e) => setPasteUrl(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && pasteUrl.trim()) {
                            prefillMut.mutate(pasteUrl.trim());
                          }
                        }}
                        className="flex-1 min-w-0 rounded-md border border-input bg-background px-3 text-sm h-9 focus:outline-none focus:ring-2 focus:ring-ring"
                        disabled={prefillMut.isPending}
                        data-testid="input-paste-listing-url"
                      />
                      <Button
                        size="default"
                        onClick={() => pasteUrl.trim() && prefillMut.mutate(pasteUrl.trim())}
                        disabled={prefillMut.isPending || !pasteUrl.trim()}
                        data-testid="button-paste-listing"
                      >
                        {prefillMut.isPending ? "Reading…" : "Auto-fill"}
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="default"
                      onClick={() => pasteText.trim().length >= 40 && prefillTextMut.mutate(pasteText.trim())}
                      disabled={prefillTextMut.isPending || pasteText.trim().length < 40}
                      data-testid="button-paste-listing-text-submit"
                    >
                      {prefillTextMut.isPending ? "Extracting…" : "Extract values"}
                    </Button>
                  )}
                </div>
              </div>
              {pasteMode === "text" && (
                <textarea
                  placeholder="Paste the full listing description here — at least a few lines. Include price, gross sales, rent, and address if visible."
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  className="w-full min-h-[120px] rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                  disabled={prefillTextMut.isPending}
                  maxLength={30000}
                  data-testid="textarea-paste-listing-text"
                />
              )}
              <div className="flex items-center justify-end gap-1 text-xs">
                <span className="text-muted-foreground">URL didn't work?</span>
                <button
                  type="button"
                  onClick={() => setPasteMode((m) => (m === "url" ? "text" : "url"))}
                  className="text-primary underline decoration-dotted underline-offset-2 hover:decoration-solid"
                  data-testid="button-toggle-paste-mode"
                >
                  {pasteMode === "url" ? "Paste the listing text instead →" : "← Back to URL"}
                </button>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* SAMPLE PICKER */}
        <section className="container mx-auto px-4 py-10 max-w-6xl">
          <h2 className="text-xl font-semibold mb-1">Pick a scenario to run</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Three audiences, one engine. Each runs the full 52-week simulation with real
            equipment mixes and benchmarked demand.
          </p>

          {samplesLoading && (
            <div className="grid md:grid-cols-3 gap-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-48 rounded-md border bg-card animate-pulse" />
              ))}
            </div>
          )}

          {samplesData && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {samplesData.samples.map((s) => {
                const Icon = AUDIENCE_ICON[s.audience];
                const isSelected = selectedSampleId === s.id;
                return (
                  <Card
                    key={s.id}
                    className={`hover-elevate active-elevate-2 cursor-pointer ${
                      isSelected ? "ring-2 ring-[hsl(var(--gold,40_50%_58%))]" : ""
                    }`}
                    onClick={() => runDemo.mutate(s.id)}
                    data-testid={`card-sample-${s.id}`}
                  >
                    <CardContent className="p-5">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="p-2 rounded-md bg-muted">
                          <Icon className="w-4 h-4" />
                        </div>
                        <Badge variant="secondary">{AUDIENCE_LABEL[s.audience]}</Badge>
                      </div>
                      <h3 className="font-semibold mb-1" data-testid={`text-sample-title-${s.id}`}>
                        {s.title}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3">{s.blurb}</p>
                      <p className="text-sm font-medium mb-4">{s.hook}</p>
                      <Button
                        size="sm"
                        className="gap-1 w-full"
                        disabled={runDemo.isPending}
                        data-testid={`button-run-${s.id}`}
                      >
                        {runDemo.isPending && selectedSampleId !== s.id ? (
                          "Running…"
                        ) : (
                          <>
                            <Play className="w-3 h-3" />
                            Run year-long simulation
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* STAGE — animation + reveal */}
        {result && (
          <>
          <section
            id="simulator-stage"
            className="container mx-auto px-4 pb-12 max-w-6xl"
          >
            <Card className="ring-1 ring-[hsl(var(--gold,40_50%_58%))]/25 shadow-md">
              <CardContent className="p-5 md:p-6">
                <TimeLapseCanvas
                  result={result}
                  onComplete={() => setRevealed(true)}
                  playKey={playKey}
                />

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRevealed(false);
                      setPlayKey((k) => k + 1);
                    }}
                    data-testid="button-replay"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Replay
                  </Button>
                  {revealed && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleShare}
                        data-testid="button-share"
                      >
                        <Share2 className="w-3 h-3" />
                        Share
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleDownloadCsv}
                        disabled={!result}
                        data-testid="button-download-csv"
                        title="Export Year-1 P&L, 10-yr DCF, equipment schedule, and underwriting verdicts as CSV. Paste straight into your spreadsheet."
                      >
                        <Download className="w-3 h-3" />
                        CSV pro-forma
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleDownloadLenderPdf}
                        disabled={downloadingPdf || !baselineInput}
                        data-testid="button-download-lender-pdf"
                      >
                        <Download className="w-3 h-3" />
                        {downloadingPdf ? "Building PDF…" : "Download Lender Narrative (PDF)"}
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            <AnimatePresence>
              {revealed && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="mt-8"
                >
                  {/* Two-column results layout: full-width on <xl, sidebar on xl+.
                      The What-If Workshop becomes a sticky right-rail so the user
                      can drag sliders and watch the verdict flip while scrolling
                      through the P&L, optimizer, enterprise schedule, and CTAs.
                      Mobile/tablet keeps the inline workshop directly under Year
                      Totals (best position on small screens). */}
                  <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-6 xl:items-start">
                    <div className="space-y-6 min-w-0">
                  {/* YEAR TOTALS */}
                  <Card className="relative overflow-hidden">
                    {/* SBA banker red stamp — drops in when DSCR/debt-yield fails. */}
                    <SbaStamp verdict={result.sbaVerdict} />
                    <CardContent className="p-5 md:p-6">
                      <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                        <div className="text-xs uppercase tracking-wider text-muted-foreground">
                          Year-end results · {result.meta.addressLabel}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="secondary" className="gap-1" data-testid="badge-operating-mode">
                            {MODE_LABEL[result.meta.operatingMode] ?? result.meta.operatingMode}
                          </Badge>
                          <Badge variant="outline" data-testid="badge-region">
                            {REGION_LABEL[result.meta.region] ?? result.meta.region}
                          </Badge>
                          <Badge variant="outline" data-testid="badge-sqft">
                            {result.meta.sqFt.toLocaleString()} sqft
                          </Badge>
                          {/* Owner-Operator toggle — re-runs engine with 1 FTE zeroed,
                              swaps NOI label for SDE in the metric grid below. */}
                          <Button
                            size="sm"
                            variant={ownerOperator ? "default" : "outline"}
                            onClick={() => ownerOpMut.mutate(!ownerOperator)}
                            disabled={ownerOpMut.isPending}
                            className="h-7 text-xs"
                            data-testid="button-owner-operator"
                            title="Owner-Operator mode treats 1 FTE of labor as $0 (the owner) and reports SDE = NOI + owner-labor add-back. Standard for sub-$500k acquisition underwriting."
                          >
                            {ownerOperator ? "Owner-Op · SDE" : "Absentee · NOI"}
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
                        <CitedStat
                          label={<MetricExplainer metric="revenue" label="Revenue" />}
                          value={formatUsd(result.yearTotals.revenue)}
                          citation={result.citations.revenue}
                          testId="text-totals-revenue"
                        />
                        {ownerOperator && result.yearTotals.sde !== undefined ? (
                          <CitedStat
                            label={<span className="font-semibold">SDE</span>}
                            value={formatUsd(result.yearTotals.sde)}
                            citation={{
                              id: "sde",
                              formula: `NOI (${formatUsd(result.yearTotals.noi)}) + owner labor add-back (${formatUsd(result.yearTotals.ownerLaborAddback ?? 0)}). Seller's Discretionary Earnings — the metric SBA lenders and brokers use to value owner-operated laundromats under ~$500k.`,
                              source: "International Business Brokers Association (IBBA) SDE convention.",
                            }}
                            testId="text-totals-sde"
                            emphasize
                          />
                        ) : (
                          <CitedStat
                            label={<MetricExplainer metric="noi" label="NOI" />}
                            value={formatUsd(result.yearTotals.noi)}
                            citation={result.citations.noi}
                            testId="text-totals-noi"
                            emphasize
                          />
                        )}
                        <CitedStat
                          label={<MetricExplainer metric="dscr" label="DSCR" />}
                          value={result.yearTotals.dscr === 0 ? "n/a" : result.yearTotals.dscr.toFixed(2)}
                          citation={result.citations.dscr}
                          testId="text-totals-dscr"
                        />
                        <CitedStat
                          label={<MetricExplainer metric="payback" label="Payback" />}
                          value={
                            result.yearTotals.paybackYears === 0
                              ? "n/a"
                              : `${result.yearTotals.paybackYears} yrs`
                          }
                          citation={result.citations.paybackYears}
                          testId="text-totals-payback"
                        />
                        <CitedStat
                          label={<MetricExplainer metric="irr" label="IRR" />}
                          value={`${result.yearTotals.irrPct}%`}
                          citation={result.citations.irrPct}
                          testId="text-totals-irr"
                        />
                      </div>
                      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div className="text-muted-foreground">
                          Customers served:{" "}
                          <span className="font-medium text-foreground tabular-nums">
                            {result.yearTotals.customers.toLocaleString()}
                          </span>
                        </div>
                        <div className="text-muted-foreground">
                          Cycles run:{" "}
                          <span className="font-medium text-foreground tabular-nums">
                            {result.yearTotals.cycles.toLocaleString()}
                          </span>
                        </div>
                        <div className="text-muted-foreground">
                          Breakdowns:{" "}
                          <span className="font-medium text-foreground tabular-nums">
                            {result.yearTotals.breakdowns}
                          </span>
                        </div>
                        <div className="text-muted-foreground">
                          Repair costs:{" "}
                          <span className="font-medium text-foreground tabular-nums">
                            {formatUsd(result.yearTotals.repairCost)}
                          </span>
                        </div>
                      </div>

                      {/* 3-up lender verdicts: SBA / Conventional / USDA B&I.
                          Buyer instantly sees all three financing paths so the
                          conversation isn't artificially narrowed to "SBA or
                          nothing". Engine computes each with its own DSCR/DY
                          gates (see buildLenderVerdict in engine.ts). */}
                      <div className="mt-5 pt-4 border-t border-border/60">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">
                          Lender verdicts
                        </div>
                        <LenderVerdictChips
                          sba={result.sbaVerdict}
                          conventional={result.conventionalVerdict}
                          usda={result.usdaVerdict}
                        />
                      </div>

                      {/* 10-yr DCF area chart — visual ramp of revenue, NOI,
                          and free cash flow across the projection horizon. */}
                      <div className="mt-5 pt-4 border-t border-border/60">
                        <DcfChart cashFlows={result.cashFlows} />
                      </div>

                      {/* Monte Carlo confidence band (P10/P50/P90) — 120
                          re-runs perturbing vend price, demand, rent, and
                          CLEANBI. Shows the user how robust the deal is to
                          real-world noise, not just the point estimate. */}
                      <div className="mt-5 pt-4 border-t border-border/60">
                        <div className="flex items-center justify-between gap-3 flex-wrap mb-2">
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                              Monte Carlo stress test
                            </div>
                            <div className="text-xs text-muted-foreground">
                              120 simulated runs with realistic noise on vend price, demand, rent, and CLEANBI.
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant={monteCarlo ? "outline" : "default"}
                            onClick={() => monteCarloMut.mutate()}
                            disabled={monteCarloMut.isPending || !baselineInput}
                            data-testid="button-run-monte-carlo"
                          >
                            {monteCarloMut.isPending
                              ? "Running 120 simulations…"
                              : monteCarlo
                                ? "Re-run Monte Carlo"
                                : "Run Monte Carlo (P10/P50/P90)"}
                          </Button>
                        </div>
                        {monteCarlo && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" data-testid="grid-monte-carlo-bands">
                            <div className="border rounded-md p-3">
                              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Year-1 NOI</div>
                              <div className="mt-1 grid grid-cols-3 gap-1 text-xs tabular-nums">
                                <div><div className="text-[10px] text-muted-foreground">P10</div><div className="font-mono">{formatUsd(monteCarlo.noi.p10)}</div></div>
                                <div><div className="text-[10px] text-muted-foreground">P50</div><div className="font-mono font-semibold">{formatUsd(monteCarlo.noi.p50)}</div></div>
                                <div><div className="text-[10px] text-muted-foreground">P90</div><div className="font-mono">{formatUsd(monteCarlo.noi.p90)}</div></div>
                              </div>
                            </div>
                            <div className="border rounded-md p-3">
                              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Year-1 DSCR</div>
                              <div className="mt-1 grid grid-cols-3 gap-1 text-xs tabular-nums">
                                <div><div className="text-[10px] text-muted-foreground">P10</div><div className="font-mono">{monteCarlo.dscr.p10.toFixed(2)}</div></div>
                                <div><div className="text-[10px] text-muted-foreground">P50</div><div className="font-mono font-semibold">{monteCarlo.dscr.p50.toFixed(2)}</div></div>
                                <div><div className="text-[10px] text-muted-foreground">P90</div><div className="font-mono">{monteCarlo.dscr.p90.toFixed(2)}</div></div>
                              </div>
                            </div>
                            <div className="border rounded-md p-3 bg-emerald-500/5 border-emerald-500/20">
                              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">% iterations SBA-ready</div>
                              <div className="text-2xl font-bold tabular-nums mt-1" data-testid="text-mc-sba-ready-pct">
                                {monteCarlo.sbaReadyPct}%
                              </div>
                              <div className="text-[10px] text-muted-foreground">of {monteCarlo.iterations} runs cleared SBA gates</div>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* SENSITIVITY (mobile/tablet only) — drag to flip the verdict.
                      Sits directly under Year Totals on <xl screens. On xl+ the
                      sticky right-rail instance below takes over so the workshop
                      stays visible while the user scrolls. */}
                  {baselineInput && (
                    <div className="xl:hidden">
                      <SensitivityPanel
                        baselineInput={baselineInput}
                        baselineResult={result}
                        onAdjustedInputChange={setActiveInput}
                      />
                    </div>
                  )}

                  {/* SBA reasons (lender's-eye-view) — surfaces specific failure
                      modes from the engine's underwriting check. Each reason is
                      a clickable chip that dispatches a `wbh-sensitivity-suggest`
                      CustomEvent — SensitivityPanel listens and auto-applies the
                      slider that would close that specific gap. */}
                  {result.sbaVerdict && result.sbaVerdict.status !== "ready" && result.sbaVerdict.reasons.length > 0 && (
                    <Card className="border-amber-500/40 bg-amber-50/40 dark:bg-amber-950/10">
                      <CardContent className="p-5 md:p-6">
                        <div className="flex items-center gap-2 mb-3">
                          <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                          <h3 className="text-sm font-semibold uppercase tracking-wider">
                            Why an SBA lender will{" "}
                            {result.sbaVerdict.status === "marginal" ? "hesitate" : "decline"}
                          </h3>
                          <Badge variant="outline" className="ml-auto text-[10px]">Click a reason to auto-fix</Badge>
                        </div>
                        <ul className="space-y-2 text-sm" data-testid="list-sba-reasons">
                          {result.sbaVerdict.reasons.map((r, i) => {
                            // Reason→adjustment mapping. Engine emits a small,
                            // fixed set of failure strings (see engine.ts:610–617).
                            // Match on substring so wording can evolve without
                            // breaking the chip wiring.
                            let suggest: Record<string, number> | null = null;
                            let hint = "";
                            if (/DSCR.*below 1\.25/i.test(r)) {
                              suggest = { pricePct: -10 };
                              hint = "Try −10% on price";
                            } else if (/Debt yield.*below 10%/i.test(r)) {
                              suggest = { pricePct: -15 };
                              hint = "Try −15% on price";
                            } else if (/Worst-year DSCR.*below 1\.10/i.test(r)) {
                              suggest = { rentPct: -15 };
                              hint = "Try −15% on rent";
                            } else if (/negative cash[- ]flow year/i.test(r)) {
                              suggest = { vendDelta: 0.25 };
                              hint = "Try +$0.25 vend price";
                            } else if (/No debt service modeled/i.test(r)) {
                              suggest = null;
                              hint = "";
                            }
                            const clickable = !!suggest;
                            return (
                              <li key={i} className="flex gap-2">
                                <span className="text-amber-600 dark:text-amber-400 font-mono shrink-0">→</span>
                                {clickable ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      track("simulator_sba_chip_click", { reason: r, suggest });
                                      window.dispatchEvent(
                                        new CustomEvent("wbh-sensitivity-suggest", { detail: suggest }),
                                      );
                                    }}
                                    className="text-left underline decoration-amber-500/40 decoration-dotted underline-offset-4 hover:decoration-amber-500 hover-elevate rounded-sm px-1 -mx-1"
                                    data-testid={`button-sba-fix-${i}`}
                                  >
                                    <span>{r}</span>{" "}
                                    <span className="text-xs text-amber-700 dark:text-amber-400 font-medium whitespace-nowrap">[{hint}]</span>
                                  </button>
                                ) : (
                                  <span>{r}</span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                        <p className="mt-3 text-xs text-muted-foreground">
                          Year-1 DSCR <span className="font-mono">{result.sbaVerdict.dscrYear1.toFixed(2)}</span>{" · "}
                          Debt yield <span className="font-mono">{(result.sbaVerdict.debtYieldYear1 * 100).toFixed(1)}%</span>{" · "}
                          Worst-year DSCR <span className="font-mono">{result.sbaVerdict.minDscrAllYears.toFixed(2)}</span>.
                          Click any reason above to auto-tune the slider that fixes it.
                        </p>
                      </CardContent>
                    </Card>
                  )}

                  {/* WHY — Nick's diagnosis */}
                  <WhyDiagnosis result={result} />

                  {/* FULL P&L BREAKDOWN */}
                  <Card>
                    <CardContent className="p-5 md:p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <FileSpreadsheet className="w-4 h-4 text-muted-foreground" />
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                          Full P&amp;L breakdown
                        </h3>
                      </div>
                      <div className="grid md:grid-cols-2 gap-x-8 gap-y-1 text-sm">
                        {/* Revenue */}
                        <div className="font-semibold text-foreground mt-2">Revenue</div>
                        <div></div>
                        <PnLRow label="Vend (washers + dryers)" value={result.yearTotals.vendRevenue} />
                        {result.yearTotals.wdfRevenue > 0 && (
                          <PnLRow label="Wash-Dry-Fold" value={result.yearTotals.wdfRevenue} />
                        )}
                        {result.yearTotals.contractRevenue > 0 && (
                          <PnLRow label="Commercial contracts" value={result.yearTotals.contractRevenue} />
                        )}
                        <PnLRow label="Total revenue" value={result.yearTotals.revenue} bold />

                        {/* COGS */}
                        <div className="font-semibold text-foreground mt-3">Cost of services</div>
                        <div></div>
                        <PnLRow label="Utilities (water + gas + electric)" value={result.yearTotals.utilitiesCost} negative />
                        <PnLRow label="Supplies (detergent, softener, etc.)" value={result.yearTotals.suppliesCost} negative />
                        {result.yearTotals.bodSurchargeCost > 0 && (
                          <PnLRow label="BOD/TSS environmental surcharge" value={result.yearTotals.bodSurchargeCost} negative />
                        )}
                        <PnLRow label="Total COGS" value={result.yearTotals.cogs} negative bold />

                        {/* OPEX */}
                        <div className="font-semibold text-foreground mt-3">Operating expenses</div>
                        <div></div>
                        <PnLRow label="Rent (NNN)" value={result.yearTotals.rentCost} negative />
                        <PnLRow label="Labor (loaded)" value={result.yearTotals.laborCost} negative />
                        <PnLRow label="Insurance" value={result.yearTotals.insuranceCost} negative />
                        <PnLRow label="Card processing" value={result.yearTotals.cardProcessingCost} negative />
                        <PnLRow label="Repairs" value={result.yearTotals.repairCost} negative />
                        <PnLRow label="Other (licenses, software, admin)" value={result.yearTotals.otherOpexCost} negative />
                        <PnLRow label="Total OPEX (incl. repairs)" value={result.yearTotals.opex} negative bold />

                        {/* EBITDA / NOI (or SDE in Owner-Operator mode) */}
                        <div className="font-semibold text-foreground mt-3">Profitability</div>
                        <div></div>
                        <PnLRow label="EBITDA / NOI" value={result.yearTotals.noi} bold emphasize />
                        {result.yearTotals.sde !== undefined && (
                          <>
                            <PnLRow
                              label="Owner labor add-back"
                              value={result.yearTotals.ownerLaborAddback ?? 0}
                            />
                            <PnLRow
                              label="SDE (Seller's Discretionary Earnings)"
                              value={result.yearTotals.sde}
                              bold
                              emphasize
                            />
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* ENTERPRISE SCHEDULE — only for commercial / real-estate / OPL */}
                  {(result.meta.hasContracts ||
                    result.meta.ownsRealEstate ||
                    result.meta.operatingMode === "opl" ||
                    result.meta.operatingMode === "full-service") && (
                    <Card>
                      <CardContent className="p-5 md:p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <Building className="w-4 h-4 text-[hsl(var(--gold,40_50%_58%))]" />
                          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                            Enterprise schedule
                          </h3>
                          <Badge variant="outline" className="text-xs">Institutional</Badge>
                        </div>
                        <div className="grid md:grid-cols-3 gap-6 mb-5">
                          <div>
                            <div className="text-xs uppercase tracking-wider text-muted-foreground">
                              <MetricExplainer metric="workingCapital" label="Working capital cost" />
                            </div>
                            <div className="text-xl font-bold tabular-nums" data-testid="text-wc-cost">
                              {formatUsd(result.yearTotals.workingCapitalCost)}
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              Float on B2B receivables (DSO × APR)
                            </div>
                          </div>
                          <div>
                            <div className="text-xs uppercase tracking-wider text-muted-foreground">
                              <MetricExplainer metric="cashOnCash" label="Cash-on-cash (Yr 1)" />
                            </div>
                            <div className="text-xl font-bold tabular-nums" data-testid="text-coc">
                              {result.yearTotals.cashOnCashPct}%
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              (NOI − debt − WC) ÷ invested capital
                            </div>
                          </div>
                          <div>
                            <div className="text-xs uppercase tracking-wider text-muted-foreground">
                              <MetricExplainer metric="dcfIrr" label="DCF IRR (10-yr + terminal)" />
                            </div>
                            <div className="text-xl font-bold tabular-nums text-[hsl(var(--gold,40_50%_58%))]" data-testid="text-dcf-irr">
                              {result.yearTotals.dcfIrrPct}%
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              Terminal at 5× trailing EBITDA
                            </div>
                          </div>
                        </div>

                        {(result.yearTotals.bodSurchargeCost > 0 ||
                          result.yearTotals.buildingDepreciation > 0) && (
                          <div className="grid md:grid-cols-3 gap-6 pt-5 border-t">
                            {result.yearTotals.equipmentDepreciation > 0 && (
                              <div>
                                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                                  Equipment depreciation (7-yr)
                                </div>
                                <div className="text-base font-semibold tabular-nums" data-testid="text-equip-depr">
                                  {formatUsd(result.yearTotals.equipmentDepreciation)}/yr
                                </div>
                              </div>
                            )}
                            {result.yearTotals.buildingDepreciation > 0 && (
                              <div>
                                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                                  Building depreciation (39-yr)
                                </div>
                                <div className="text-base font-semibold tabular-nums" data-testid="text-bldg-depr">
                                  {formatUsd(result.yearTotals.buildingDepreciation)}/yr
                                </div>
                              </div>
                            )}
                            {result.yearTotals.buildingAppreciation > 0 && (
                              <div>
                                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                                  Real estate appreciation
                                </div>
                                <div className="text-base font-semibold tabular-nums text-emerald-600 dark:text-emerald-400" data-testid="text-bldg-apprec">
                                  +{formatUsd(result.yearTotals.buildingAppreciation)}/yr
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {result.cashFlows.length > 0 && (
                          <details className="mt-5 group">
                            <summary className="cursor-pointer text-sm font-medium flex items-center gap-1 hover-elevate rounded-md px-2 py-1 -mx-2" data-testid="button-toggle-cashflows">
                              <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
                              10-year cash flow projection
                            </summary>
                            <div className="mt-3 overflow-x-auto">
                              <table className="w-full text-xs">
                                <thead>
                                  <tr className="text-muted-foreground border-b">
                                    <th className="text-left py-1 pr-3">Year</th>
                                    <th className="text-right py-1 px-3">Revenue</th>
                                    <th className="text-right py-1 px-3">NOI / EBITDA</th>
                                    <th className="text-right py-1 pl-3">Free cash flow</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {result.cashFlows.map((cf) => (
                                    <tr key={cf.year} className="border-b last:border-0">
                                      <td className="py-1 pr-3">Yr {cf.year}</td>
                                      <td className="text-right py-1 px-3 tabular-nums">{formatUsd(cf.revenue)}</td>
                                      <td className="text-right py-1 px-3 tabular-nums">{formatUsd(cf.noi)}</td>
                                      <td className="text-right py-1 pl-3 tabular-nums">{formatUsd(cf.freeCashFlow)}</td>
                                    </tr>
                                  ))}
                                  <tr className="font-semibold">
                                    <td className="py-2 pr-3">Terminal</td>
                                    <td colSpan={2} className="text-right py-2 px-3 text-muted-foreground text-xs">
                                      5× trailing EBITDA{result.meta.ownsRealEstate ? " + appreciated real estate" : ""}
                                    </td>
                                    <td className="text-right py-2 pl-3 tabular-nums text-[hsl(var(--gold,40_50%_58%))]">
                                      {formatUsd(result.terminalValue)}
                                    </td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          </details>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* OPTIMIZER */}
                  <div>
                    <div className="flex items-end justify-between flex-wrap gap-2 mb-3">
                      <div>
                        <h2 className="text-xl font-semibold">
                          We ran 6 scenarios in parallel.
                        </h2>
                        {winningScenario && winningScenario.liftAnnual > 0 && (
                          <p className="text-sm text-muted-foreground">
                            <span className="font-semibold text-[hsl(var(--gold,40_50%_58%))]">
                              {winningScenario.name}
                            </span>{" "}
                            wins by{" "}
                            <span className="font-semibold">
                              {formatUsd(winningScenario.liftAnnual)}/yr
                            </span>
                            .
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {result.optimizer.map((sc, i) => (
                        <ScenarioCompareCard key={sc.id} scenario={sc} index={i} />
                      ))}
                    </div>
                  </div>

                  {/* LENDER NARRATIVE PDF — free with watermark, clean when signed in */}
                  <Card>
                    <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <FileText className="w-8 h-8 text-[hsl(var(--gold,40_50%_58%))] shrink-0 mt-1" />
                        <div>
                          <h3 className="font-semibold text-lg">
                            Lender Narrative PDF — ready for your BDO
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            3-page underwriting packet: DSCR / NOI / cash-on-cash gauges, executive narrative,
                            full P&amp;L, 10-year DCF, and a 3-scenario stress test. Sign in for a clean PDF; the preview
                            version is watermarked.
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 shrink-0">
                        <Button
                          onClick={handleDownloadLenderPdf}
                          disabled={downloadingPdf || !baselineInput}
                          data-testid="button-download-lender-pdf-cta"
                        >
                          <Download className="w-3 h-3" />
                          {downloadingPdf ? "Building…" : "Download PDF"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* STEP 3 HANDOFF — Acquisition Memo. Dominant CTA, conditional copy
                      based on SBA verdict. This is the canonical buyer's-gauntlet next step:
                      Simulator (free) → Memo ($129). */}
                  <Card className="border-2 border-[#C8A661]/50 bg-gradient-to-br from-[#C8A661]/10 via-background to-background shadow-md">
                    <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1">
                        <div className="p-2.5 bg-[#C8A661]/20 rounded-lg shrink-0">
                          <FileText className="w-6 h-6 text-[#C8A661]" />
                        </div>
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wider text-[#C8A661] mb-1">
                            Step 3 — Investment-Grade Memo
                          </div>
                          <h3 className="font-bold text-lg mb-1">
                            {result.sbaVerdict?.status === "ready"
                              ? "Numbers work. Get the 15-section memo your offer needs."
                              : result.sbaVerdict?.status === "marginal"
                              ? "Deal is borderline. The full memo shows you exactly how to fix it."
                              : "This deal has problems. The memo tells you if they're fixable."}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            17-factor scorecard, financial model with NOI math, competition atlas, risk register,
                            max offer cap, negotiation playbook, 90-day operational plan, SWOT, analyst notes.
                            PDF emailed in ~2 minutes — same address, no re-entry.
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 shrink-0 md:items-end">
                        <Button
                          asChild
                          size="lg"
                          className="bg-[#C8A661] hover:bg-[#C8A661] text-[#0A1628] font-bold shadow-md"
                          data-testid="link-acquisition-memo"
                          onClick={() => track("simulator_cta_memo_click", { sbaStatus: result.sbaVerdict?.status ?? null })}
                        >
                          <Link href={`/acquisition-memo${baselineInput?.addressLabel ? `?address=${encodeURIComponent(baselineInput.addressLabel)}` : ""}`}>
                            Get the Memo — $129 <ArrowRight className="w-4 h-4 ml-1" />
                          </Link>
                        </Button>
                        <span className="text-xs text-muted-foreground">30-day refund · delivered in minutes</span>
                      </div>
                    </CardContent>
                  </Card>

                  {/* SBA LENDER PACK + BUYER BUNDLE + PRO BRIDGE — secondary CTAs,
                      demoted below the primary Step-3 memo handoff. The Buyer
                      Bundle (Memo + SBA, save $59) is promoted to a real button
                      since it's the highest-ARPU path for funded buyers. */}
                  <Card className="bg-card">
                    <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-lg">
                          Going to the bank? Skip both checkouts.
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          The <strong>Buyer Bundle ($249, save $59)</strong> ships the Memo + SBA Lender Pack
                          for one address — both deliverables, one cart. Or grab the SBA Pack alone for $179.
                          Or run unlimited deals on Pro at $149/mo.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          asChild
                          data-testid="link-buyer-bundle"
                          onClick={() => track("simulator_cta_bundle_click", { sbaStatus: result.sbaVerdict?.status ?? null })}
                        >
                          <Link href={`/buyer-bundle${baselineInput?.addressLabel ? `?address=${encodeURIComponent(baselineInput.addressLabel)}` : ""}`}>
                            <Sparkles className="w-3 h-3" />
                            Buyer Bundle — $249
                          </Link>
                        </Button>
                        <Button
                          asChild
                          variant="outline"
                          data-testid="link-sba-pack"
                          onClick={() => track("simulator_cta_sba_click", { sbaStatus: result.sbaVerdict?.status ?? null })}
                        >
                          <Link href="/sba-lender-pack">
                            <Lock className="w-3 h-3" />
                            SBA Pack — $179
                          </Link>
                        </Button>
                        <Button asChild data-testid="link-pro" variant="ghost">
                          <Link href="/pricing">
                            Go Pro <ArrowRight className="w-3 h-3" />
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                    </div>

                    {/* STICKY RIGHT RAIL (xl+ only) — live-slider What-If Workshop
                        floats alongside results so dragging vend/rent/WDF/FTE
                        recomputes the verdict without losing P&L scroll position.
                        top-20 leaves room for the global header. Two SensitivityPanel
                        instances are mounted (one mobile, one desktop); only one
                        is visible per viewport via xl:hidden / hidden xl:block.
                        Each has independent internal state; no shared mutations. */}
                    <aside className="hidden xl:block xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto xl:pr-1">
                      {baselineInput && (
                        <SensitivityPanel
                          baselineInput={baselineInput}
                          baselineResult={result}
                          onAdjustedInputChange={setActiveInput}
                        />
                      )}
                    </aside>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
          {revealed && (
            <div className="container mx-auto px-4 pb-12 max-w-6xl -mt-4">
              <NextCTA variant="banner" dealId={dealId} />
            </div>
          )}
          </>
        )}
      </div>

      {/* ─── Email-capture gate ────────────────────────────────────────────
          Fires after the anon user burns their 2 free /run-demo runs. We
          collect an email (stored in `leads` with source=simulator-gate +
          buyer persona), flip the IP to "unlocked" for the calendar month,
          and replay the sample they tried to run. */}
      <Dialog
        open={emailGateOpen}
        // Don't let users dismiss the modal mid-submit — request may still
        // complete and replay a run after the dialog has been closed, which
        // is jarring. Once unlock returns, the success branch closes it for us.
        onOpenChange={(open) => { if (!gateSubmitting) setEmailGateOpen(open); }}
      >
        <DialogContent
          className="sm:max-w-md"
          data-testid="dialog-simulator-email-gate"
          onPointerDownOutside={(e) => { if (gateSubmitting) e.preventDefault(); }}
          onEscapeKeyDown={(e) => { if (gateSubmitting) e.preventDefault(); }}
        >
          <DialogHeader>
            <DialogTitle>Keep simulating — drop your email</DialogTitle>
            <DialogDescription>
              {emailGateMsg}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitEmailGate} className="space-y-3">
            <Input
              type="email"
              required
              autoFocus
              value={gateEmail}
              onChange={(e) => setGateEmail(e.target.value)}
              placeholder="you@example.com"
              data-testid="input-email-gate"
              autoComplete="email"
            />
            <p className="text-xs text-muted-foreground">
              We'll send the Memo cheat-sheet and the weekly Hood Report. No spam — one-click unsubscribe in every email.
            </p>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEmailGateOpen(false)}
                disabled={gateSubmitting}
                data-testid="button-email-gate-cancel"
              >
                Not now
              </Button>
              <Button
                type="submit"
                disabled={gateSubmitting}
                data-testid="button-email-gate-submit"
              >
                {gateSubmitting ? "Unlocking…" : "Unlock + run"}
              </Button>
            </DialogFooter>
            <p className="text-xs text-center text-muted-foreground pt-1">
              Just browsing?{" "}
              <a
                href="/demo-showcase"
                className="text-[#C8A661] hover:underline"
                onClick={() => setEmailGateOpen(false)}
                data-testid="link-see-sample-result"
              >
                See a real example result →
              </a>
            </p>
          </form>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
