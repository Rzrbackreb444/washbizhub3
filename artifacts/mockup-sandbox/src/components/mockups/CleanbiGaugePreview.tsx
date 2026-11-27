import { useEffect, useRef, useState } from "react";

// ─── Gauge geometry ─────────────────────────────────────────────────────────
const W = 280, H = 155, CX = 140, CY = 138, R = 100, TRACK = 12;
const MEDIAN = 55;

function scoreAngle(score: number) { return Math.PI * (1 - score / 100); }
function pt(score: number, radius = R) {
  const a = scoreAngle(score);
  return { x: CX + radius * Math.cos(a), y: CY - radius * Math.sin(a) };
}
function arc(s1: number, s2: number, radius = R) {
  const p1 = pt(s1, radius), p2 = pt(s2, radius);
  const large = s2 - s1 > 50 ? 1 : 0;
  return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${radius} ${radius} 0 ${large} 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
}

const ZONES = [
  { from: 0,  to: 40,  color: "#F04438", label: "Weak",   glow: "#F0443855" },
  { from: 40, to: 60,  color: "#F79009", label: "Fair",   glow: "#F7900955" },
  { from: 60, to: 80,  color: "#12B76A", label: "Strong", glow: "#12B76A55" },
  { from: 80, to: 100, color: "#C8A661", label: "Prime",  glow: "#C8A66155" },
];
function zoneFor(score: number) {
  return ZONES.find(z => score >= z.from && score < z.to) ?? ZONES[ZONES.length - 1];
}
function easeOutCubic(t: number) { return 1 - Math.pow(1 - t, 3); }

function Gauge({ score, percentile }: { score: number; percentile: number }) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number>(0);
  useEffect(() => {
    const duration = 1400, start = performance.now();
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
  const fillZone = zoneFor(score);
  const scorePoint = pt(display);
  const diff = score - MEDIAN;
  const diffLabel = diff >= 0 ? `+${diff}` : `${diff}`;

  const stats = [
    { label: "RANK",       value: `Top ${percentile}%`, color: fillZone.color },
    { label: "ZONE",       value: fillZone.label,        color: fillZone.color },
    { label: "VS. MEDIAN", value: `${diffLabel} pts`,    color: diff >= 0 ? "#12B76A" : "#F04438" },
  ];

  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", overflow: "visible", maxHeight: 170 }}>
        <defs>
          <filter id="sg-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* Background track */}
        <path d={arc(0, 100)} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={TRACK + 2} strokeLinecap="round" />

        {/* Zone ghost rails */}
        {ZONES.map((z, i) => (
          <path key={i} d={arc(z.from + 0.8, z.to - 0.8)} fill="none" stroke={z.color} strokeWidth={TRACK - 6} opacity={0.16} strokeLinecap="round" />
        ))}

        {/* Filled arc */}
        {display > 0.5 && (
          <path d={arc(0.5, Math.max(display, 0.6))} fill="none" stroke={zone.color} strokeWidth={TRACK} strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 8px ${zone.glow})` }} />
        )}

        {/* Tick marks */}
        {[0,10,20,30,40,50,60,70,80,90,100].map(s => {
          const major = s % 20 === 0;
          const outer = pt(s, R + TRACK/2 + 3), inner = pt(s, R - TRACK/2 - 3 - (major ? 3 : 0));
          return <line key={s} x1={outer.x.toFixed(2)} y1={outer.y.toFixed(2)} x2={inner.x.toFixed(2)} y2={inner.y.toFixed(2)}
            stroke={major ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.10)"}
            strokeWidth={major ? 1.5 : 1} strokeLinecap="round" />;
        })}

        {/* Median marker */}
        {(() => {
          const outer = pt(MEDIAN, R + TRACK/2 + 5), inner = pt(MEDIAN, R - TRACK/2 - 5);
          const label = pt(MEDIAN, R + TRACK/2 + 18);
          return (
            <g>
              <line x1={outer.x.toFixed(2)} y1={outer.y.toFixed(2)} x2={inner.x.toFixed(2)} y2={inner.y.toFixed(2)}
                stroke="#64748B" strokeWidth={2} strokeLinecap="round" />
              <text x={label.x.toFixed(2)} y={(label.y + 4).toFixed(2)} textAnchor="end"
                fill="#64748B" fontSize={9} fontFamily="system-ui,sans-serif" fontWeight="500">Avg 55</text>
            </g>
          );
        })()}

        {/* End labels */}
        {[{ s: 2, label: "0" }, { s: 98, label: "100" }].map(({ s, label }) => {
          const p = pt(s, R - TRACK/2 - 18);
          return <text key={label} x={p.x.toFixed(2)} y={(p.y + 4).toFixed(2)} textAnchor="middle"
            fill="rgba(255,255,255,0.22)" fontSize={9} fontFamily="system-ui,sans-serif">{label}</text>;
        })}

        {/* Score dot */}
        {display > 0 && (
          <g filter="url(#sg-glow)">
            <circle cx={scorePoint.x.toFixed(2)} cy={scorePoint.y.toFixed(2)} r={9} fill={zone.color} opacity={0.3} />
            <circle cx={scorePoint.x.toFixed(2)} cy={scorePoint.y.toFixed(2)} r={6} fill={zone.color} />
            <circle cx={scorePoint.x.toFixed(2)} cy={scorePoint.y.toFixed(2)} r={2.5} fill="white" />
          </g>
        )}

        {/* Center score */}
        <text x={CX} y={CY - 22} textAnchor="middle" fill="white" fontSize={42} fontWeight="700"
          fontFamily="system-ui,-apple-system,sans-serif" letterSpacing="-1">{display}</text>
        <text x={CX} y={CY - 6} textAnchor="middle" fill="rgba(255,255,255,0.28)" fontSize={11}
          fontFamily="system-ui,-apple-system,sans-serif">out of 100</text>
      </svg>

      {/* Stats */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", marginTop: 0 }}>
        {stats.map((stat, i) => (
          <div key={stat.label} style={{ display: "flex", alignItems: "stretch" }}>
            <div style={{ textAlign: "center", padding: "8px 20px" }}>
              <p style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", color: "rgba(255,255,255,0.35)", fontWeight: 600, marginBottom: 4, margin: 0 }}>{stat.label}</p>
              <p style={{ fontSize: 14, fontWeight: 700, color: stat.color, lineHeight: 1, marginTop: 4 }}>{stat.value}</p>
            </div>
            {i < stats.length - 1 && <div style={{ width: 1, background: "rgba(255,255,255,0.1)", alignSelf: "stretch" }} />}
          </div>
        ))}
      </div>

      {/* Zone legend */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, marginTop: 8, flexWrap: "wrap", paddingBottom: 4 }}>
        {ZONES.map(z => (
          <div key={z.label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: z.color, boxShadow: `0 0 4px ${z.color}88` }} />
            <span style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", fontWeight: 500 }}>{z.label} {z.from}–{z.to}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Preview wrapper ─────────────────────────────────────────────────────────
export default function CleanbiGaugePreview() {
  return (
    <div style={{
      minHeight: "100vh",
      background: "#0A1628",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    }}>
      <div style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 16,
        padding: "32px 24px 24px",
        width: "100%",
        maxWidth: 400,
      }}>
        <p style={{ textAlign: "center", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.12em", color: "rgba(200,166,97,0.7)", fontWeight: 600, marginBottom: 4 }}>
          CLEANBI Score
        </p>
        <Gauge score={84} percentile={7} />
      </div>
    </div>
  );
}
