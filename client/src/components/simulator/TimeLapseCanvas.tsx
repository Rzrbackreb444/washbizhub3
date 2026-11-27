/**
 * TimeLapseCanvas — the wow moment.
 *
 * Animates the year-long simulation as a ~10-second time-lapse:
 *   • Header: day counter, money counter, CLEANBI score (revealed on play).
 *   • Floor: real top-down floor plan SVG. Washers as rounded rectangles with
 *     porthole windows. Dryers as square blocks with vent slats. Folding
 *     tables along the back. Entrance arrow. Animated customer dots that
 *     drift between active machines.
 *   • Bottom: recharts area chart (gridlines, currency ticks, gradient fill,
 *     animated current-day marker) replacing the old flat sparkline strip.
 *
 * Engine logic untouched — purely a visual redesign.
 */

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { motion, useMotionValue, useTransform, animate, AnimatePresence } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  ReferenceDot,
  ReferenceLine,
  Tooltip,
} from "recharts";
import type { SimulationResult } from "@shared/simulator-types";

const FRAME_MS = 180; // 52 frames × 180ms ≈ 9.4s

interface Props {
  result: SimulationResult;
  /** Called once playback finishes so the parent can reveal the totals panel. */
  onComplete?: () => void;
  /** Force-restart the animation (incremented from parent). */
  playKey?: number;
}

function formatUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1000) return `$${(n / 1000).toFixed(1)}k`;
  return `$${Math.round(n).toLocaleString()}`;
}

function formatUsdAxis(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `$${Math.round(n / 1000)}k`;
  return `$${n}`;
}

// ───────────────────────────── floor plan geometry ─────────────────────────────
// Layout uses an extra-wide grid; each cell is 40 SVG units. We compute the
// bounding box from the actual machines, then add walls + folding tables +
// entrance and use a viewBox so it always fits its container without overflow.

const CELL = 40;
const WALL_PAD = 20;

interface FloorGeometry {
  cols: number;
  rows: number;
  vbWidth: number;
  vbHeight: number;
}

function computeGeometry(layout: SimulationResult["layout"]): FloorGeometry {
  let maxX = 0;
  let maxY = 0;
  for (const m of layout) {
    if (m.x > maxX) maxX = m.x;
    if (m.y > maxY) maxY = m.y;
  }
  const cols = Math.max(maxX + 1, 8);
  const rows = Math.max(maxY + 1, 4);
  return {
    cols,
    rows,
    vbWidth: cols * CELL + WALL_PAD * 2,
    vbHeight: rows * CELL + WALL_PAD * 2 + 28, // extra strip for folding tables
  };
}

// ───────────────────────────── customer dots ─────────────────────────────
// Lightweight wandering dots. We sample positions of currently-active machines
// and let a handful of dots drift toward them. Pure visual — no engine impact.

interface Dot {
  id: number;
  x: number;
  y: number;
  shirt: string;
  pants: string;
}

const SHIRT_COLORS = [
  "hsl(0 65% 52%)",
  "hsl(210 65% 50%)",
  "hsl(140 50% 42%)",
  "hsl(280 45% 50%)",
  "hsl(40 75% 55%)",
  "hsl(180 50% 45%)",
  "hsl(20 70% 55%)",
  "hsl(330 50% 55%)",
];
const PANTS_COLORS = [
  "hsl(220 25% 28%)",
  "hsl(220 15% 22%)",
  "hsl(35 25% 35%)",
  "hsl(220 30% 18%)",
];

function pickActiveTargets(
  layout: SimulationResult["layout"],
  activity: Record<string, number>,
  count: number,
  geo: FloorGeometry,
): { x: number; y: number }[] {
  const active = layout
    .filter((m) => (activity[m.id] ?? 0) > 0.05)
    .sort((a, b) => (activity[b.id] ?? 0) - (activity[a.id] ?? 0));
  if (active.length === 0) {
    // Drift near the entrance
    return Array.from({ length: count }, () => ({
      x: WALL_PAD + 8,
      y: WALL_PAD + (geo.rows * CELL) / 2,
    }));
  }
  const targets: { x: number; y: number }[] = [];
  for (let i = 0; i < count; i++) {
    const m = active[i % active.length];
    targets.push({
      x: WALL_PAD + m.x * CELL + CELL / 2 + (Math.random() - 0.5) * 12,
      y: WALL_PAD + m.y * CELL + CELL / 2 + (Math.random() - 0.5) * 12,
    });
  }
  return targets;
}

function TimeLapseCanvasInner({ result, onComplete, playKey = 0 }: Props) {
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const moneyMV = useMotionValue(0);
  const moneyDisplay = useTransform(moneyMV, (v) => formatUsd(v));
  const completedRef = useRef(false);
  const completeTimeoutRef = useRef<number | null>(null);

  const geo = useMemo(() => computeGeometry(result.layout), [result.layout]);

  // Reset on playKey change (parent "Replay" button).
  useEffect(() => {
    completedRef.current = false;
    if (completeTimeoutRef.current !== null) {
      window.clearTimeout(completeTimeoutRef.current);
      completeTimeoutRef.current = null;
    }
    setFrameIdx(0);
    setPlaying(true);
    moneyMV.set(0);
  }, [playKey, moneyMV]);

  // Frame ticker.
  useEffect(() => {
    if (!playing || result.frames.length === 0) return;
    const id = window.setInterval(() => {
      setFrameIdx((i) => {
        if (i >= result.frames.length - 1) {
          window.clearInterval(id);
          if (!completedRef.current) {
            completedRef.current = true;
            completeTimeoutRef.current = window.setTimeout(() => {
              completeTimeoutRef.current = null;
              onComplete?.();
            }, 600);
          }
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, FRAME_MS);
    return () => window.clearInterval(id);
  }, [playing, result.frames.length, onComplete]);

  // Clear pending completion timer on unmount.
  useEffect(() => {
    return () => {
      if (completeTimeoutRef.current !== null) {
        window.clearTimeout(completeTimeoutRef.current);
        completeTimeoutRef.current = null;
      }
    };
  }, []);

  // Animate money counter to track cumulative revenue.
  useEffect(() => {
    const target = result.frames[frameIdx]?.cumRevenue ?? 0;
    const controls = animate(moneyMV, target, {
      duration: FRAME_MS / 1000,
      ease: "linear",
    });
    return () => controls.stop();
  }, [frameIdx, result.frames, moneyMV]);

  const frame = result.frames[frameIdx];

  // Customer dots — recompute targets on each frame.
  const dots: Dot[] = useMemo(() => {
    const count = Math.min(10, Math.max(3, Math.round((frame?.weekCustomers ?? 0) / 70)));
    const targets = pickActiveTargets(result.layout, frame?.machineActivity ?? {}, count, geo);
    return targets.map((t, i) => ({
      id: i,
      x: t.x,
      y: t.y,
      shirt: SHIRT_COLORS[i % SHIRT_COLORS.length],
      pants: PANTS_COLORS[i % PANTS_COLORS.length],
    }));
  }, [frame, result.layout, geo]);

  // Sequential machine numbering (W1, W2.., D1, D2..) — derived from layout order.
  const machineNumber = useMemo(() => {
    const map: Record<string, string> = {};
    let wi = 0;
    let di = 0;
    for (const m of result.layout) {
      if (m.kind === "washer") {
        wi += 1;
        map[m.id] = `W${wi}`;
      } else {
        di += 1;
        map[m.id] = `D${di}`;
      }
    }
    return map;
  }, [result.layout]);

  // Cap concurrent infinite animations — only the top N busiest machines
  // run the rotating-clothes + pulse halo loops. Prevents 30+ simultaneous
  // framer-motion infinites on low-end mobile.
  const ANIMATED_MACHINE_CAP = 8;
  const animatedSet = useMemo(() => {
    const acts = result.layout
      .map((m) => ({ id: m.id, a: frame?.machineActivity[m.id] ?? 0 }))
      .filter((x) => x.a > 0.05)
      .sort((a, b) => b.a - a.a)
      .slice(0, ANIMATED_MACHINE_CAP);
    return new Set(acts.map((x) => x.id));
  }, [frame, result.layout]);

  // Chart milestones — peak revenue week + worst breakdown week.
  const milestones = useMemo(() => {
    let peakWeek = 1;
    let peakDelta = 0;
    let worstBreakWeek: number | null = null;
    let worstBreakCount = 0;
    for (let i = 0; i < result.frames.length; i++) {
      const f = result.frames[i];
      const prev = result.frames[i - 1]?.cumRevenue ?? 0;
      const delta = f.cumRevenue - prev;
      if (delta > peakDelta) {
        peakDelta = delta;
        peakWeek = f.week;
      }
      if (f.weekBreakdowns > worstBreakCount) {
        worstBreakCount = f.weekBreakdowns;
        worstBreakWeek = f.week;
      }
    }
    return { peakWeek, peakDelta, worstBreakWeek, worstBreakCount };
  }, [result.frames]);

  // Recharts data — build the full series once; we just shift the marker.
  const chartData = useMemo(
    () =>
      result.frames.map((f) => ({
        week: f.week,
        day: f.dayOfYear,
        revenue: f.cumRevenue,
      })),
    [result.frames],
  );

  const currentPoint = chartData[frameIdx];
  const finalRevenue = chartData[chartData.length - 1]?.revenue ?? 0;

  return (
    <div className="w-full" data-testid="simulator-canvas">
      {/* HEADER — tabular, premium */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-x-8 gap-y-3 flex-wrap">
          <div>
            <div className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground font-medium">
              Day
            </div>
            <div
              className="text-3xl md:text-4xl font-bold tabular-nums leading-none mt-1"
              data-testid="text-day-counter"
            >
              {frame?.dayOfYear ?? 0}
              <span className="text-muted-foreground text-base font-normal">/365</span>
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground font-medium">
              Cumulative revenue
            </div>
            <motion.div
              className="text-3xl md:text-4xl font-bold tabular-nums leading-none mt-1 text-[hsl(var(--gold,40_50%_58%))]"
              data-testid="text-money-counter"
            >
              {moneyDisplay}
            </motion.div>
          </div>
          <div className="hidden sm:block">
            <div className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground font-medium">
              Customers this week
            </div>
            <div
              className="text-2xl md:text-3xl font-bold tabular-nums leading-none mt-1"
              data-testid="text-week-customers"
            >
              {frame?.weekCustomers ?? 0}
            </div>
          </div>
        </div>
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 260, damping: 22 }}
          className="flex items-center gap-3 px-4 py-2.5 rounded-md border bg-card"
        >
          <div className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground font-medium">
            CLEANBI
          </div>
          <div
            className="text-2xl md:text-3xl font-bold tabular-nums leading-none"
            data-testid="text-cleanbi-score"
          >
            {result.meta.cleanbiScore}
          </div>
        </motion.div>
      </div>

      {/* FLOOR PLAN — real top-down SVG, no overflow */}
      <div className="rounded-md border bg-gradient-to-b from-muted/40 to-muted/10 p-3 md:p-4 relative">
        <div className="absolute top-2 right-3 text-[10px] uppercase tracking-[0.12em] text-muted-foreground font-medium">
          Floor plan · {result.meta.washerCount} washers · {result.meta.dryerCount} dryers
        </div>
        <svg
          viewBox={`0 0 ${geo.vbWidth} ${geo.vbHeight}`}
          preserveAspectRatio="xMidYMid meet"
          className="block w-full h-auto"
          role="img"
          aria-label="Simulated laundromat floor plan"
        >
          <defs>
            {/* Polished tile floor */}
            <pattern id="floor-tiles" width="24" height="24" patternUnits="userSpaceOnUse">
              <rect width="24" height="24" fill="hsl(210 12% 92%)" />
              <rect x="0.5" y="0.5" width="23" height="23" fill="hsl(210 14% 95%)" />
              <path d="M0 24 L24 24 M24 0 L24 24" stroke="hsl(210 10% 78%)" strokeWidth="0.6" />
            </pattern>
            {/* Brushed stainless body — top-down view */}
            <linearGradient id="steel-body" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="hsl(210 8% 96%)" />
              <stop offset="45%" stopColor="hsl(210 6% 86%)" />
              <stop offset="100%" stopColor="hsl(210 8% 74%)" />
            </linearGradient>
            <linearGradient id="steel-body-active" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="hsl(210 8% 96%)" />
              <stop offset="45%" stopColor="hsl(210 6% 86%)" />
              <stop offset="100%" stopColor="hsl(210 8% 74%)" />
            </linearGradient>
            {/* Brushed metal striations */}
            <pattern id="brush-lines" width="2" height="2" patternUnits="userSpaceOnUse">
              <rect width="2" height="2" fill="transparent" />
              <line x1="0" y1="0" x2="2" y2="0" stroke="hsl(210 8% 80%)" strokeWidth="0.15" opacity="0.55" />
            </pattern>
            {/* Dexter-red control panel */}
            <linearGradient id="control-red" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(0 72% 52%)" />
              <stop offset="100%" stopColor="hsl(0 75% 38%)" />
            </linearGradient>
            <linearGradient id="control-dark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(220 14% 22%)" />
              <stop offset="100%" stopColor="hsl(220 16% 12%)" />
            </linearGradient>
            {/* Chrome porthole ring */}
            <radialGradient id="chrome-ring" cx="0.35" cy="0.35" r="0.7">
              <stop offset="0%" stopColor="hsl(210 12% 96%)" />
              <stop offset="55%" stopColor="hsl(210 10% 78%)" />
              <stop offset="100%" stopColor="hsl(210 12% 52%)" />
            </radialGradient>
            {/* Glass: deep tinted with bright reflection arc */}
            <radialGradient id="washer-glass" cx="0.3" cy="0.25" r="0.85">
              <stop offset="0%" stopColor="hsl(200 35% 92%)" stopOpacity="0.95" />
              <stop offset="35%" stopColor="hsl(210 28% 60%)" stopOpacity="0.7" />
              <stop offset="100%" stopColor="hsl(218 35% 22%)" stopOpacity="0.95" />
            </radialGradient>
            <radialGradient id="washer-glass-active" cx="0.3" cy="0.25" r="0.85">
              <stop offset="0%" stopColor="hsl(40 60% 90%)" stopOpacity="0.95" />
              <stop offset="40%" stopColor="hsl(38 55% 60%)" stopOpacity="0.85" />
              <stop offset="100%" stopColor="hsl(30 45% 22%)" stopOpacity="0.95" />
            </radialGradient>
            {/* Dryer drum — slightly warmer */}
            <radialGradient id="dryer-glass" cx="0.3" cy="0.25" r="0.85">
              <stop offset="0%" stopColor="hsl(40 25% 88%)" stopOpacity="0.92" />
              <stop offset="40%" stopColor="hsl(35 22% 55%)" stopOpacity="0.78" />
              <stop offset="100%" stopColor="hsl(28 30% 18%)" stopOpacity="0.95" />
            </radialGradient>
            {/* Soft equipment shadow */}
            <filter id="machine-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur in="SourceAlpha" stdDeviation="0.8" />
              <feOffset dx="0.5" dy="1.2" result="off" />
              <feComponentTransfer><feFuncA type="linear" slope="0.35" /></feComponentTransfer>
              <feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* Floor with tile pattern */}
          <rect
            x={WALL_PAD / 2}
            y={WALL_PAD / 2}
            width={geo.vbWidth - WALL_PAD}
            height={geo.vbHeight - WALL_PAD}
            rx={6}
            fill="url(#floor-tiles)"
            className="stroke-border"
            strokeWidth={1.5}
          />

          {/* Folding zone — 3 separate tables with neatly folded clothes piles + a bench */}
          {(() => {
            const zoneY = geo.vbHeight - WALL_PAD - 24;
            const zoneW = geo.vbWidth - WALL_PAD * 2 - 8;
            const tableCount = 3;
            const tableW = (zoneW - 8 * (tableCount - 1) - 90) / tableCount;
            const tableH = 18;
            return (
              <g>
                {Array.from({ length: tableCount }).map((_, ti) => {
                  const tx = WALL_PAD + 4 + ti * (tableW + 8);
                  return (
                    <g key={`table-${ti}`}>
                      {/* Wood top */}
                      <rect x={tx} y={zoneY} width={tableW} height={tableH} rx={1.5}
                        fill="hsl(35 35% 78%)" stroke="hsl(35 30% 55%)" strokeWidth={0.6} />
                      {/* Folded laundry piles */}
                      <rect x={tx + 4} y={zoneY + 3} width={9} height={5} rx={0.6}
                        fill="hsl(0 0% 96%)" stroke="hsl(210 10% 75%)" strokeWidth={0.3} />
                      <rect x={tx + 4} y={zoneY + 9} width={9} height={4} rx={0.6}
                        fill="hsl(210 25% 55%)" stroke="hsl(210 25% 35%)" strokeWidth={0.3} />
                      <rect x={tx + 16} y={zoneY + 4} width={11} height={6} rx={0.6}
                        fill="hsl(0 50% 55%)" stroke="hsl(0 45% 35%)" strokeWidth={0.3} />
                      <rect x={tx + 16} y={zoneY + 11} width={11} height={3} rx={0.4}
                        fill="hsl(40 60% 65%)" opacity={0.85} />
                      {tableW > 50 && (
                        <>
                          <rect x={tx + 30} y={zoneY + 3} width={10} height={5} rx={0.6}
                            fill="hsl(140 25% 55%)" stroke="hsl(140 30% 35%)" strokeWidth={0.3} />
                          <rect x={tx + 30} y={zoneY + 9} width={10} height={4} rx={0.6}
                            fill="hsl(220 15% 30%)" stroke="hsl(220 20% 18%)" strokeWidth={0.3} />
                        </>
                      )}
                    </g>
                  );
                })}
                {/* Bench at far right */}
                <rect x={WALL_PAD + 4 + zoneW - 80} y={zoneY + 2} width={76} height={6} rx={1}
                  fill="hsl(35 30% 45%)" stroke="hsl(35 30% 30%)" strokeWidth={0.5} />
                <rect x={WALL_PAD + 4 + zoneW - 80} y={zoneY + 10} width={76} height={3} rx={0.6}
                  fill="hsl(35 25% 35%)" />
                <text x={WALL_PAD + 4 + zoneW - 42} y={zoneY + 17} textAnchor="middle"
                  fill="hsl(35 20% 25%)"
                  style={{ fontSize: 4, letterSpacing: 1, fontWeight: 600 }}>
                  WAITING BENCH
                </text>
              </g>
            );
          })()}

          {/* Entrance — storefront window with daylight glow + sliding doors */}
          <g>
            {/* Daylight wash spilling onto floor */}
            <rect x={WALL_PAD / 2} y={geo.vbHeight / 2 - 26} width={28} height={52}
              fill="hsl(45 80% 75%)" opacity={0.18} />
            {/* Storefront frame */}
            <rect x={WALL_PAD / 2 - 4} y={geo.vbHeight / 2 - 28} width={8} height={56} rx={1}
              fill="hsl(220 14% 18%)" />
            {/* Glass panels — with bright daylight */}
            <rect x={WALL_PAD / 2 - 2} y={geo.vbHeight / 2 - 26} width={4} height={24} rx={0.5}
              fill="hsl(195 75% 78%)" opacity={0.85} />
            <rect x={WALL_PAD / 2 - 2} y={geo.vbHeight / 2 + 2} width={4} height={24} rx={0.5}
              fill="hsl(195 75% 78%)" opacity={0.85} />
            {/* Door split line + handle dots */}
            <line x1={WALL_PAD / 2} y1={geo.vbHeight / 2 - 26} x2={WALL_PAD / 2} y2={geo.vbHeight / 2 + 26}
              stroke="hsl(220 14% 12%)" strokeWidth={0.5} />
            <circle cx={WALL_PAD / 2 - 2.5} cy={geo.vbHeight / 2 - 1} r={0.6} fill="hsl(40 80% 60%)" />
            <circle cx={WALL_PAD / 2 + 2.5} cy={geo.vbHeight / 2 + 1} r={0.6} fill="hsl(40 80% 60%)" />
            {/* Welcome arrow inside */}
            <path d={`M${WALL_PAD / 2 + 10} ${geo.vbHeight / 2} l8 -5 v3 h10 v4 h-10 v3 z`}
              fill="hsl(var(--gold,40 50% 58%))" opacity={0.6} />
            <text x={WALL_PAD / 2 - 6} y={geo.vbHeight / 2 + 38} textAnchor="start"
              className="fill-muted-foreground"
              style={{ fontSize: 6, letterSpacing: 1.2, textTransform: "uppercase" }}>
              Entrance
            </text>
          </g>

          {/* Ancillary equipment along right wall: change machine + soap vending + ATM */}
          {(() => {
            const rx = geo.vbWidth - WALL_PAD - 10;
            const cy0 = WALL_PAD + 8;
            const items = [
              { label: "CHANGE", color: "hsl(0 60% 45%)" },
              { label: "SOAP", color: "hsl(210 50% 38%)" },
              { label: "ATM", color: "hsl(140 35% 30%)" },
            ];
            return (
              <g>
                {items.map((it, i) => {
                  const y = cy0 + i * 22;
                  return (
                    <g key={it.label}>
                      <rect x={rx - 1} y={y} width={11} height={18} rx={1}
                        fill="url(#steel-body)" stroke="hsl(210 8% 55%)" strokeWidth={0.4}
                        filter="url(#machine-shadow)" />
                      <rect x={rx} y={y + 1} width={9} height={5} rx={0.5} fill={it.color} />
                      <rect x={rx + 1} y={y + 8} width={7} height={3} rx={0.3} fill="hsl(220 14% 8%)" opacity={0.7} />
                      <text x={rx + 4.5} y={y + 16} textAnchor="middle"
                        style={{ fontSize: 2.5, fontWeight: 700, letterSpacing: 0.3 }}
                        fill="hsl(210 10% 30%)">
                        {it.label}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })()}

          {/* Machines — top-down photoreal Dexter-style stainless units */}
          {result.layout.map((m) => {
            const cx = WALL_PAD + m.x * CELL + CELL / 2;
            const cy = WALL_PAD + m.y * CELL + CELL / 2;
            const activity = frame?.machineActivity[m.id] ?? 0;
            const broken = frame?.machinesInRepair.includes(m.id);
            const isActive = activity > 0.05 && !broken;
            // Only animate top-N busiest machines to keep concurrent
            // framer-motion infinites bounded on mobile.
            const animatesActive = isActive && animatedSet.has(m.id);

            // Size by capacity
            const sizeMult = m.capacityLb >= 60 ? 1.05 : m.capacityLb >= 40 ? 1.0 : 0.9;
            const w = (CELL - 4) * sizeMult;
            const h = (CELL - 6) * sizeMult;
            const x = cx - w / 2;
            const y = cy - h / 2;

            // Control panel strip at top of unit (where customer faces)
            const panelH = Math.max(5, h * 0.18);
            const panelFill = broken
              ? "hsl(0 75% 35%)"
              : m.kind === "washer"
              ? "url(#control-red)"
              : "url(#control-dark)";

            // Glass / drum window region
            const glassPadX = w * 0.18;
            const glassPadTop = panelH + 2;
            const glassPadBot = h * 0.12;
            const glassW = w - glassPadX * 2;
            const glassH = h - glassPadTop - glassPadBot;
            const glassCx = cx;
            const glassCy = y + glassPadTop + glassH / 2;
            const portholeR = Math.min(glassW, glassH) / 2;

            const glassFill = broken
              ? "hsl(0 30% 25%)"
              : m.kind === "washer"
              ? isActive
                ? "url(#washer-glass-active)"
                : "url(#washer-glass)"
              : "url(#dryer-glass)";

            return (
              <g key={m.id} data-testid={`machine-${m.id}`} filter="url(#machine-shadow)">
                {/* Stainless body */}
                <motion.rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={2.5}
                  fill="url(#steel-body)"
                  stroke="hsl(210 8% 55%)"
                  strokeWidth={0.6}
                  animate={broken ? { opacity: [0.6, 1, 0.6] } : { opacity: 1 }}
                  transition={broken ? { duration: 0.6, repeat: Infinity } : { duration: 0.25 }}
                />
                {/* Brushed metal striations overlay */}
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={2.5}
                  fill="url(#brush-lines)"
                  pointerEvents="none"
                />
                {/* Control panel strip (Dexter red for washers, black for dryers) */}
                <rect
                  x={x + 1}
                  y={y + 1}
                  width={w - 2}
                  height={panelH}
                  rx={1.5}
                  fill={panelFill}
                />
                {/* Coin slot + display dot row on panel */}
                <rect
                  x={x + w * 0.62}
                  y={y + 2}
                  width={w * 0.22}
                  height={Math.max(1.2, panelH * 0.35)}
                  rx={0.4}
                  fill="hsl(220 14% 8%)"
                  opacity={0.8}
                />
                <circle
                  cx={x + w * 0.18}
                  cy={y + 1 + panelH / 2}
                  r={Math.max(0.6, panelH * 0.18)}
                  fill={isActive ? "hsl(120 70% 55%)" : broken ? "hsl(0 90% 55%)" : "hsl(40 60% 50%)"}
                />
                <circle
                  cx={x + w * 0.28}
                  cy={y + 1 + panelH / 2}
                  r={Math.max(0.5, panelH * 0.15)}
                  fill="hsl(220 14% 8%)"
                  opacity={0.6}
                />

                {m.kind === "washer" ? (
                  <>
                    {/* Chrome porthole ring */}
                    <circle
                      cx={glassCx}
                      cy={glassCy}
                      r={portholeR + 1.2}
                      fill="url(#chrome-ring)"
                    />
                    {/* Glass disc */}
                    <circle
                      cx={glassCx}
                      cy={glassCy}
                      r={portholeR}
                      fill={glassFill}
                    />
                    {/* Tumbling clothes silhouette when running */}
                    {animatesActive && (
                      <motion.g
                        animate={{ rotate: 360 }}
                        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                        style={{ transformOrigin: `${glassCx}px ${glassCy}px` }}
                      >
                        <ellipse
                          cx={glassCx}
                          cy={glassCy + portholeR * 0.35}
                          rx={portholeR * 0.55}
                          ry={portholeR * 0.32}
                          fill="hsl(0 0% 100%)"
                          opacity={0.55}
                        />
                        <ellipse
                          cx={glassCx - portholeR * 0.25}
                          cy={glassCy + portholeR * 0.15}
                          rx={portholeR * 0.22}
                          ry={portholeR * 0.18}
                          fill="hsl(220 30% 30%)"
                          opacity={0.4}
                        />
                      </motion.g>
                    )}
                    {/* Glass reflection highlight (top-left arc) */}
                    <path
                      d={`M ${glassCx - portholeR * 0.7} ${glassCy - portholeR * 0.25} A ${portholeR * 0.85} ${portholeR * 0.85} 0 0 1 ${glassCx - portholeR * 0.1} ${glassCy - portholeR * 0.78}`}
                      stroke="hsl(0 0% 100%)"
                      strokeWidth={0.8}
                      strokeLinecap="round"
                      fill="none"
                      opacity={0.85}
                    />
                  </>
                ) : (
                  <>
                    {/* Dryer: large round door (top-down view shows door circle too) */}
                    <circle
                      cx={glassCx}
                      cy={glassCy}
                      r={portholeR + 1}
                      fill="url(#chrome-ring)"
                    />
                    <circle
                      cx={glassCx}
                      cy={glassCy}
                      r={portholeR}
                      fill={broken ? "hsl(0 30% 25%)" : "url(#dryer-glass)"}
                    />
                    {/* Tumbling silhouette */}
                    {animatesActive && (
                      <motion.g
                        animate={{ rotate: -360 }}
                        transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                        style={{ transformOrigin: `${glassCx}px ${glassCy}px` }}
                      >
                        <ellipse
                          cx={glassCx + portholeR * 0.2}
                          cy={glassCy + portholeR * 0.3}
                          rx={portholeR * 0.5}
                          ry={portholeR * 0.28}
                          fill="hsl(40 60% 88%)"
                          opacity={0.55}
                        />
                      </motion.g>
                    )}
                    {/* Reflection */}
                    <path
                      d={`M ${glassCx - portholeR * 0.7} ${glassCy - portholeR * 0.25} A ${portholeR * 0.85} ${portholeR * 0.85} 0 0 1 ${glassCx - portholeR * 0.1} ${glassCy - portholeR * 0.78}`}
                      stroke="hsl(0 0% 100%)"
                      strokeWidth={0.8}
                      strokeLinecap="round"
                      fill="none"
                      opacity={0.7}
                    />
                  </>
                )}

                {/* Active glow halo on tile floor under machine */}
                {animatesActive && (
                  <motion.rect
                    x={x - 1}
                    y={y - 1}
                    width={w + 2}
                    height={h + 2}
                    rx={3}
                    fill="none"
                    stroke="hsl(40 80% 55%)"
                    strokeWidth={0.6}
                    animate={{ opacity: [0.25, 0.6, 0.25] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                  />
                )}

                {/* Machine number plate (top-left of panel) */}
                <text
                  x={x + 3}
                  y={y + panelH - 1.2}
                  style={{ fontSize: 3, fontWeight: 700, letterSpacing: 0.4, pointerEvents: "none" }}
                  fill="hsl(0 0% 100%)"
                  opacity={0.95}
                >
                  {machineNumber[m.id]}
                </text>

                {/* Capacity badge — bottom of unit */}
                <rect
                  x={cx - 7}
                  y={y + h - 5}
                  width={14}
                  height={4}
                  rx={0.6}
                  fill="hsl(220 14% 8%)"
                  opacity={0.78}
                />
                <text
                  x={cx}
                  y={y + h - 2.2}
                  textAnchor="middle"
                  style={{ fontSize: 3, fontWeight: 700, letterSpacing: 0.3, pointerEvents: "none" }}
                  fill="hsl(40 60% 75%)"
                >
                  {m.capacityLb} LB
                </text>
              </g>
            );
          })}

          {/* Customers — top-down little people: head + shirt + pants, drifting between active machines */}
          <AnimatePresence>
            {dots.map((d) => (
              <motion.g
                key={d.id}
                initial={{ x: WALL_PAD + 4, y: geo.vbHeight / 2, opacity: 0 }}
                animate={{ x: d.x, y: d.y, opacity: 0.92 }}
                exit={{ opacity: 0 }}
                transition={{ duration: FRAME_MS / 1000, ease: "easeInOut" }}
              >
                {/* Soft shadow on the floor */}
                <ellipse cx={0} cy={2.4} rx={2.6} ry={1} fill="hsl(220 20% 10%)" opacity={0.22} />
                {/* Pants (legs) */}
                <rect x={-1.5} y={0.4} width={3} height={2.4} rx={0.5} fill={d.pants} />
                {/* Shirt / torso */}
                <ellipse cx={0} cy={-0.6} rx={2.1} ry={1.8} fill={d.shirt} stroke="hsl(220 20% 15%)" strokeWidth={0.2} />
                {/* Head — overhead, shows hair color */}
                <circle cx={0} cy={-1.2} r={1.25} fill="hsl(28 35% 55%)" stroke="hsl(28 35% 35%)" strokeWidth={0.2} />
                <circle cx={0} cy={-1.4} r={0.9} fill="hsl(28 30% 25%)" opacity={0.7} />
              </motion.g>
            ))}
          </AnimatePresence>

          {/* Breakdown flash badge */}
          {frame && frame.weekBreakdowns > 0 && (
            <motion.g
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              data-testid="text-breakdown-flash"
            >
              <rect
                x={geo.vbWidth - WALL_PAD - 80}
                y={WALL_PAD - 2}
                width={72}
                height={14}
                rx={3}
                fill="hsl(0 70% 55%)"
                opacity={0.18}
              />
              <text
                x={geo.vbWidth - WALL_PAD - 44}
                y={WALL_PAD + 7}
                textAnchor="middle"
                fill="hsl(0 70% 45%)"
                style={{ fontSize: 7, fontWeight: 600, letterSpacing: 0.5 }}
              >
                {frame.weekBreakdowns} BREAKDOWN{frame.weekBreakdowns > 1 ? "S" : ""}
              </text>
            </motion.g>
          )}
        </svg>
      </div>

      {/* CHART — real recharts area chart */}
      <div className="mt-4 rounded-md border bg-card p-4">
        <div className="flex items-end justify-between mb-3 flex-wrap gap-2">
          <div>
            <div className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground font-medium">
              Cumulative revenue
            </div>
            <div className="text-sm text-muted-foreground mt-0.5">
              Week <span className="text-foreground font-semibold tabular-nums">{frame?.week ?? 0}</span> of 52
              <span className="mx-2 text-border">·</span>
              Projecting{" "}
              <span className="text-foreground font-semibold tabular-nums">{formatUsd(finalRevenue)}</span> year-end
            </div>
          </div>
        </div>
        <div className="h-[180px] md:h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
            >
              <defs>
                <linearGradient id="rev-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(40 60% 58%)" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="hsl(40 60% 58%)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="2 4" vertical={false} />
              <XAxis
                dataKey="week"
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={{ stroke: "hsl(var(--border))" }}
                ticks={[1, 13, 26, 39, 52]}
                tickFormatter={(w) => `Wk ${w}`}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatUsdAxis}
                width={56}
              />
              <Tooltip
                cursor={{ stroke: "hsl(var(--border))", strokeDasharray: "2 4" }}
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 6,
                  fontSize: 12,
                }}
                labelFormatter={(w) => `Week ${w}`}
                formatter={(v: number) => [formatUsd(v), "Revenue"]}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="hsl(40 60% 48%)"
                strokeWidth={2}
                fill="url(#rev-fill)"
                isAnimationActive={false}
              />
              {currentPoint && (
                <ReferenceLine
                  x={currentPoint.week}
                  stroke="hsl(40 60% 48%)"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
              )}
              {currentPoint && (
                <ReferenceDot
                  x={currentPoint.week}
                  y={currentPoint.revenue}
                  r={5}
                  fill="hsl(40 60% 48%)"
                  stroke="white"
                  strokeWidth={2}
                  isFront
                />
              )}
              {/* Peak week marker */}
              {(() => {
                const pk = chartData.find((d) => d.week === milestones.peakWeek);
                if (!pk || frameIdx === 0) return null;
                return (
                  <ReferenceDot
                    x={pk.week}
                    y={pk.revenue}
                    r={3.5}
                    fill="hsl(140 50% 45%)"
                    stroke="white"
                    strokeWidth={1.5}
                    label={{ value: "PEAK", position: "top", fontSize: 9, fill: "hsl(140 50% 35%)" }}
                  />
                );
              })()}
              {/* Worst breakdown week marker */}
              {milestones.worstBreakWeek !== null && (() => {
                const bw = chartData.find((d) => d.week === milestones.worstBreakWeek);
                if (!bw) return null;
                return (
                  <ReferenceDot
                    x={bw.week}
                    y={bw.revenue}
                    r={3.5}
                    fill="hsl(0 70% 52%)"
                    stroke="white"
                    strokeWidth={1.5}
                    label={{ value: `${milestones.worstBreakCount} BREAKS`, position: "bottom", fontSize: 9, fill: "hsl(0 70% 42%)" }}
                  />
                );
              })()}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// Memoize the canvas — parent (simulator.tsx) re-renders on tab switches and
// scenario picker hover; without memo we'd re-mount the entire SVG tree and
// restart every framer-motion animation. Re-render only when result/playKey
// or onComplete identity actually changes.
const TimeLapseCanvas = memo(TimeLapseCanvasInner, (prev, next) => {
  return (
    prev.result === next.result &&
    prev.playKey === next.playKey &&
    prev.onComplete === next.onComplete
  );
});
export default TimeLapseCanvas;
