import { useEffect, useRef, useState } from "react";

// ─── Gauge geometry ────────────────────────────────────────────────────────
const W = 280;
const H = 155;
const CX = 140;   // horizontal center
const CY = 138;   // vertical center (low → arc sits near bottom of SVG)
const R = 100;    // arc radius
const TRACK = 12; // arc stroke width

// Calibrated industry median from 17-factor model distribution
const MEDIAN = 55;

function scoreAngle(score: number): number {
  // Score 0 → π (left); score 100 → 0 (right); through top (π/2)
  return Math.PI * (1 - score / 100);
}

function pt(score: number, radius = R) {
  const a = scoreAngle(score);
  return { x: CX + radius * Math.cos(a), y: CY - radius * Math.sin(a) };
}

function arc(s1: number, s2: number, radius = R): string {
  const p1 = pt(s1, radius);
  const p2 = pt(s2, radius);
  const large = s2 - s1 > 50 ? 1 : 0;
  // sweep-flag 0 → counterclockwise in SVG → goes through top of circle
  return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${radius} ${radius} 0 ${large} 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
}

// ─── Color zones ────────────────────────────────────────────────────────────
const ZONES = [
  { from: 0,  to: 40,  color: "#F04438", label: "Weak",   glow: "#F0443855" },
  { from: 40, to: 60,  color: "#F79009", label: "Fair",   glow: "#F7900955" },
  { from: 60, to: 80,  color: "#12B76A", label: "Strong", glow: "#12B76A55" },
  { from: 80, to: 100, color: "#C8A661", label: "Prime",  glow: "#C8A66155" },
];

function zoneFor(score: number) {
  return ZONES.find(z => score >= z.from && score < z.to) ?? ZONES[ZONES.length - 1];
}

// ─── Easing ─────────────────────────────────────────────────────────────────
function easeOutCubic(t: number) { return 1 - Math.pow(1 - t, 3); }

// ─── Component ──────────────────────────────────────────────────────────────
interface Props {
  score: number;
  percentile: number; // e.g. 14 means "top 14%"
}

export function CleanbiScoreGauge({ score, percentile }: Props) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const duration = 1400;
    const start = performance.now();
    cancelAnimationFrame(rafRef.current);

    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      setDisplay(Math.round(easeOutCubic(t) * score));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [score]);

  const zone = zoneFor(display);
  const scorePoint = pt(display);
  const diff = score - MEDIAN;
  const diffLabel = diff >= 0 ? `+${diff}` : `${diff}`;

  // Zone color for the filled arc (real score, not animated display)
  const fillZone = zoneFor(score);

  return (
    <div className="w-full" data-testid="cleanbi-score-gauge">
      {/* ── SVG gauge ── */}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full overflow-visible"
        style={{ maxHeight: 170 }}
        aria-label={`CLEANBI score ${score} out of 100`}
        role="img"
      >
        <defs>
          {/* Glow filter for score indicator */}
          <filter id="sg-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {/* Softer glow for filled arc tip */}
          <filter id="sg-glow-soft" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* ─── Background full track ─── */}
        <path
          d={arc(0, 100)}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={TRACK + 2}
          strokeLinecap="round"
        />

        {/* ─── Zone ghost arcs (dim tinted rails) ─── */}
        {ZONES.map((z, i) => (
          <path
            key={i}
            d={arc(z.from + 0.8, z.to - 0.8)}
            fill="none"
            stroke={z.color}
            strokeWidth={TRACK - 6}
            opacity={0.14}
            strokeLinecap="round"
          />
        ))}

        {/* ─── Filled score arc ─── */}
        {display > 0.5 && (
          <path
            d={arc(0.5, Math.max(display, 0.6))}
            fill="none"
            stroke={zone.color}
            strokeWidth={TRACK}
            strokeLinecap="round"
            style={{
              filter: `drop-shadow(0 0 8px ${zone.glow})`,
              transition: "stroke 0.3s ease",
            }}
          />
        )}

        {/* ─── Tick marks ─── */}
        {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(s => {
          const major = s % 20 === 0;
          const outer = pt(s, R + TRACK / 2 + 3);
          const inner = pt(s, R - TRACK / 2 - 3 - (major ? 3 : 0));
          return (
            <line
              key={s}
              x1={outer.x.toFixed(2)} y1={outer.y.toFixed(2)}
              x2={inner.x.toFixed(2)} y2={inner.y.toFixed(2)}
              stroke={major ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.10)"}
              strokeWidth={major ? 1.5 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* ─── Median marker ─── */}
        {(() => {
          const outer = pt(MEDIAN, R + TRACK / 2 + 5);
          const inner = pt(MEDIAN, R - TRACK / 2 - 5);
          const label = pt(MEDIAN, R + TRACK / 2 + 18);
          const isLeftSide = MEDIAN < 50;
          return (
            <g>
              <line
                x1={outer.x.toFixed(2)} y1={outer.y.toFixed(2)}
                x2={inner.x.toFixed(2)} y2={inner.y.toFixed(2)}
                stroke="#64748B"
                strokeWidth={2}
                strokeLinecap="round"
              />
              <text
                x={label.x.toFixed(2)}
                y={(label.y + 4).toFixed(2)}
                textAnchor={isLeftSide ? "end" : "start"}
                fill="#64748B"
                fontSize={9}
                fontFamily="system-ui,-apple-system,sans-serif"
                fontWeight="500"
              >
                Avg 55
              </text>
            </g>
          );
        })()}

        {/* ─── End labels ─── */}
        {[{ s: 2, label: "0" }, { s: 98, label: "100" }].map(({ s, label }) => {
          const p = pt(s, R - TRACK / 2 - 18);
          return (
            <text
              key={label}
              x={p.x.toFixed(2)}
              y={(p.y + 4).toFixed(2)}
              textAnchor="middle"
              fill="rgba(255,255,255,0.22)"
              fontSize={9}
              fontFamily="system-ui,-apple-system,sans-serif"
            >
              {label}
            </text>
          );
        })}

        {/* ─── Score indicator dot (glowing) ─── */}
        {display > 0 && (
          <g filter="url(#sg-glow)">
            {/* Outer glow ring */}
            <circle
              cx={scorePoint.x.toFixed(2)}
              cy={scorePoint.y.toFixed(2)}
              r={9}
              fill={zone.color}
              opacity={0.3}
            />
            {/* Main dot */}
            <circle
              cx={scorePoint.x.toFixed(2)}
              cy={scorePoint.y.toFixed(2)}
              r={6}
              fill={zone.color}
            />
            {/* White center */}
            <circle
              cx={scorePoint.x.toFixed(2)}
              cy={scorePoint.y.toFixed(2)}
              r={2.5}
              fill="white"
            />
          </g>
        )}

        {/* ─── Center score text ─── */}
        <text
          x={CX}
          y={CY - 22}
          textAnchor="middle"
          fill="white"
          fontSize={42}
          fontWeight="700"
          fontFamily="system-ui,-apple-system,sans-serif"
          letterSpacing="-1"
        >
          {display}
        </text>
        <text
          x={CX}
          y={CY - 6}
          textAnchor="middle"
          fill="rgba(255,255,255,0.28)"
          fontSize={11}
          fontFamily="system-ui,-apple-system,sans-serif"
        >
          out of 100
        </text>
      </svg>

      {/* ─── Stats row ─── */}
      <div className="flex items-center justify-center gap-0 mt-0">
        {[
          {
            label: "RANK",
            value: `Top ${percentile}%`,
            color: fillZone.color,
          },
          {
            label: "ZONE",
            value: fillZone.label,
            color: fillZone.color,
          },
          {
            label: "VS. MEDIAN",
            value: `${diffLabel} pts`,
            color: diff >= 0 ? "#12B76A" : "#F04438",
          },
        ].map((stat, i, arr) => (
          <div key={stat.label} className="flex items-stretch">
            <div className="text-center px-5 py-2">
              <p className="text-[9px] uppercase tracking-widest text-white/35 font-semibold mb-1">{stat.label}</p>
              <p className="text-sm font-bold leading-none" style={{ color: stat.color }}>
                {stat.value}
              </p>
            </div>
            {i < arr.length - 1 && (
              <div className="w-px bg-white/10 self-stretch" />
            )}
          </div>
        ))}
      </div>

      {/* ─── Zone legend ─── */}
      <div className="flex items-center justify-center gap-4 mt-2 flex-wrap pb-1">
        {ZONES.map(z => (
          <div key={z.label} className="flex items-center gap-1.5">
            <div
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: z.color, boxShadow: `0 0 4px ${z.color}88` }}
            />
            <span className="text-[10px] text-white/30 font-medium">{z.label} {z.from}–{z.to}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
