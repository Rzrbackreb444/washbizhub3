import { useState, useEffect, useRef } from "react";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
import { Trophy, TrendingUp, TrendingDown, Minus, ArrowRight, Shield, Zap, Target } from "lucide-react";
import type { CompareItem } from "./CompareBar";

const GRADE_COLORS: Record<string, string> = {
  A: "#22C55E", B: "#A3E635", C: "#FBBF24", "Needs Work": "#C8A661",
};

const LOCATION_COLORS = ["#2BB5B2", "#C8A661", "#8B5CF6", "#F97316"];

function normalize(val: number, min: number, max: number) {
  if (max === min) return 50;
  return Math.round(((val - min) / (max - min)) * 100);
}

function getGradeForScore(score: number): string {
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  return "NW";
}

interface ChartsProps {
  items: CompareItem[];
}

function AnimatedRing({
  score,
  maxScore = 100,
  size = 140,
  strokeWidth = 10,
  color,
  delay = 0,
  label,
  grade,
  rank,
}: {
  score: number;
  maxScore?: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  delay?: number;
  label: string;
  grade: string;
  rank?: number;
}) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const [mounted, setMounted] = useState(false);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (animatedScore / maxScore) * circumference;
  const dashOffset = circumference - progress;

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  useEffect(() => {
    if (!mounted) return;
    let frame: number;
    let start: number;
    const duration = 1200;
    const animate = (ts: number) => {
      if (!start) start = ts;
      const elapsed = ts - start;
      const pct = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - pct, 3);
      setAnimatedScore(Math.round(score * eased));
      if (pct < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [mounted, score]);

  const gradeLabel = grade === "Needs Work" ? "NW" : grade;
  const rankLabels = ["1st", "2nd", "3rd", "4th"];

  return (
    <div className="flex flex-col items-center" data-testid={`score-ring-${label}`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          <defs>
            <linearGradient id={`ring-grad-${label.replace(/\s/g, "")}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={color} stopOpacity="1" />
              <stop offset="100%" stopColor={color} stopOpacity="0.5" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#ring-grad-${label.replace(/\s/g, "")})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={mounted ? dashOffset : circumference}
            style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.33,1,0.68,1)" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black text-white leading-none">{animatedScore}</span>
          <span className="text-[9px] text-white/35 mt-0.5">/100</span>
        </div>
        {rank !== undefined && (
          <div
            className="absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-[8px] font-black shadow-lg"
            style={{
              backgroundColor: rank === 0 ? "#C8A661" : rank === 1 ? "#94A3B8" : "#CD7F32",
              color: "#09152B",
            }}
          >
            {rankLabels[rank]}
          </div>
        )}
      </div>
      <div
        className="mt-2 px-2.5 py-0.5 rounded-full text-xs font-bold"
        style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}40` }}
      >
        Grade {gradeLabel}
      </div>
      <p className="text-xs text-white/55 mt-1.5 max-w-[120px] text-center truncate font-medium">{label}</p>
    </div>
  );
}

export function CompareScoreDonut({ items }: ChartsProps) {
  const sorted = [...items].sort((a, b) => b.score - a.score);
  const maxScore = Math.max(...items.map(i => i.score));
  const minScore = Math.min(...items.map(i => i.score));
  const scoreDiff = maxScore - minScore;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-center gap-8 flex-wrap py-2" data-testid="score-donut-container">
        {sorted.map((item, idx) => {
          const color = GRADE_COLORS[item.grade] || GRADE_COLORS["Needs Work"];
          const name = item.businessName || item.address.split(",")[0];
          return (
            <AnimatedRing
              key={item.address}
              score={item.score}
              color={color}
              delay={idx * 200}
              label={name}
              grade={item.grade}
              rank={items.length > 1 ? idx : undefined}
              size={items.length > 3 ? 120 : 140}
              strokeWidth={items.length > 3 ? 8 : 10}
            />
          );
        })}
      </div>

      {items.length > 1 && scoreDiff > 0 && (
        <div
          className="flex items-center justify-center gap-3 py-2.5 px-4 rounded-lg mx-auto max-w-xs"
          style={{ backgroundColor: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.15)" }}
          data-testid="score-differential"
        >
          <TrendingUp className="h-3.5 w-3.5 text-green-400/70 shrink-0" />
          <span className="text-xs text-white/60">
            Score differential: <span className="font-bold text-green-400">+{scoreDiff} pts</span>
          </span>
        </div>
      )}
    </div>
  );
}

export function CompareRadarChart({ items }: ChartsProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const allPop = items.map(i => i.populationDensity || 0);
  const allInc = items.map(i => i.medianIncome || 0);
  const allWalk = items.map(i => i.walkScore || 0);
  const allComp = items.map(i => i.competitorCount ?? 0);

  const metrics = ["Score", "Density", "Income", "Traffic", "Walkability", "Low Competition"];

  const radarData = metrics.map((metric) => {
    const entry: Record<string, string | number> = { metric };
    items.forEach((item, idx) => {
      const key = `loc${idx}`;
      switch (metric) {
        case "Score": entry[key] = item.score; break;
        case "Density": entry[key] = normalize(item.populationDensity || 0, Math.min(...allPop), Math.max(...allPop)); break;
        case "Income": entry[key] = normalize(item.medianIncome || 0, Math.min(...allInc), Math.max(...allInc)); break;
        case "Traffic": entry[key] = item.trafficScore || 0; break;
        case "Walkability": entry[key] = normalize(item.walkScore || 0, Math.min(...allWalk), Math.max(...allWalk)); break;
        case "Low Competition": {
          const maxComp = Math.max(...allComp, 1);
          entry[key] = Math.round(100 - ((item.competitorCount ?? 0) / maxComp) * 100);
          break;
        }
      }
    });
    return entry;
  });

  const metricIcons: Record<string, string> = {
    "Score": "S",
    "Density": "D",
    "Income": "$",
    "Traffic": "T",
    "Walkability": "W",
    "Low Competition": "LC",
  };

  return (
    <div className="flex flex-col items-center" data-testid="radar-chart-container">
      <div
        className="w-full transition-opacity duration-700"
        style={{ opacity: mounted ? 1 : 0 }}
      >
        <ResponsiveContainer width="100%" height={320}>
          <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="75%">
            <defs>
              {items.map((_, idx) => (
                <linearGradient key={idx} id={`radar-fill-${idx}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={LOCATION_COLORS[idx]} stopOpacity="0.35" />
                  <stop offset="100%" stopColor={LOCATION_COLORS[idx]} stopOpacity="0.05" />
                </linearGradient>
              ))}
            </defs>
            <PolarGrid
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="3 3"
            />
            <PolarAngleAxis
              dataKey="metric"
              tick={({ x, y, payload }: any) => (
                <g transform={`translate(${x},${y})`}>
                  <text
                    x={0} y={0}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="rgba(255,255,255,0.55)"
                    fontSize={11}
                    fontWeight={600}
                  >
                    {payload.value}
                  </text>
                </g>
              )}
            />
            <PolarRadiusAxis tick={false} axisLine={false} domain={[0, 100]} />
            {items.map((_, idx) => (
              <Radar
                key={idx}
                dataKey={`loc${idx}`}
                stroke={LOCATION_COLORS[idx]}
                fill={`url(#radar-fill-${idx})`}
                strokeWidth={2.5}
                dot={{
                  r: 4,
                  fill: LOCATION_COLORS[idx],
                  stroke: "#09152B",
                  strokeWidth: 2,
                }}
                animationDuration={1500}
                animationBegin={idx * 300}
              />
            ))}
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap justify-center gap-4 mt-3" data-testid="radar-legend">
        {items.map((item, idx) => {
          const name = item.businessName || item.address.split(",")[0];
          return (
            <div
              key={idx}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
              style={{
                backgroundColor: `${LOCATION_COLORS[idx]}10`,
                border: `1px solid ${LOCATION_COLORS[idx]}30`,
              }}
            >
              <div
                className="w-3 h-3 rounded-full shadow-sm"
                style={{
                  backgroundColor: LOCATION_COLORS[idx],
                  boxShadow: `0 0 6px ${LOCATION_COLORS[idx]}50`,
                }}
              />
              <span className="text-xs text-white/65 max-w-[130px] truncate font-medium">
                {name}
              </span>
              <span
                className="text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                style={{
                  backgroundColor: `${LOCATION_COLORS[idx]}20`,
                  color: LOCATION_COLORS[idx],
                }}
              >
                {item.score}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CompareBarCharts({ items }: ChartsProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const metrics = [
    { key: "score", label: "CLEANBI Score", format: (v: number) => `${v}`, higherBetter: true, max: 100, icon: Target },
    { key: "populationDensity", label: "Population Density", format: (v: number) => `${(v / 1000).toFixed(1)}K/mi²`, higherBetter: true, icon: Shield },
    { key: "medianIncome", label: "Median Income", format: (v: number) => `$${Math.round(v / 1000)}K`, higherBetter: true, icon: Zap },
    { key: "competitorCount", label: "Competitors", format: (v: number) => `${v}`, higherBetter: false, icon: Shield },
    { key: "trafficScore", label: "Traffic Score", format: (v: number) => `${v}/100`, higherBetter: true, max: 100, icon: Target },
    { key: "walkScore", label: "Walk Score", format: (v: number) => `${v}/100`, higherBetter: true, max: 100, icon: Target },
  ];

  return (
    <div className="space-y-4" data-testid="bar-charts-container">
      {metrics.map((metric, mi) => {
        const values = items.map((item) => (item as any)[metric.key] ?? 0);
        const maxVal = metric.max || Math.max(...values, 1);
        const bestVal = metric.higherBetter ? Math.max(...values) : Math.min(...values);
        const worstVal = metric.higherBetter ? Math.min(...values) : Math.max(...values);
        const delta = Math.abs(bestVal - worstVal);

        const barData = items.map((item, idx) => ({
          name: item.businessName || item.address.split(",")[0],
          value: (item as any)[metric.key] ?? 0,
          color: LOCATION_COLORS[idx],
          isBest: values[idx] === bestVal && items.length > 1,
        }));

        return (
          <div
            key={metric.key}
            className="rounded-lg p-3.5"
            style={{ backgroundColor: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}
            data-testid={`bar-metric-${metric.key}`}
          >
            <div className="flex items-center justify-between mb-2.5 flex-wrap gap-1">
              <div className="flex items-center gap-2">
                <metric.icon className="h-3.5 w-3.5 text-white/30" />
                <span className="text-[12px] font-semibold text-white/70">{metric.label}</span>
              </div>
              <div className="flex items-center gap-2">
                {items.length > 1 && delta > 0 && (
                  <span className="text-[9px] px-2 py-0.5 rounded-full font-bold bg-white/[0.06] text-white/40">
                    {metric.higherBetter ? "+" : "-"}{metric.format(delta)} gap
                  </span>
                )}
                <span className="text-[9px] text-white/25 italic">
                  {metric.higherBetter ? "Higher is better" : "Lower is better"}
                </span>
              </div>
            </div>
            <div className="space-y-2">
              {barData.map((d, i) => {
                const pct = metric.higherBetter
                  ? Math.max((d.value / maxVal) * 100, 3)
                  : Math.max(((maxVal - d.value + 1) / maxVal) * 100, 3);
                return (
                  <div key={i} className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 w-[90px] shrink-0">
                      <div
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: d.color }}
                      />
                      <span className="text-xs text-white/45 truncate">{d.name}</span>
                    </div>
                    <div className="flex-1 h-7 rounded-md overflow-hidden relative" style={{ background: "rgba(255,255,255,0.03)" }}>
                      <div
                        className="h-full rounded-md flex items-center px-2.5 relative overflow-hidden"
                        style={{
                          width: mounted ? `${pct}%` : "3%",
                          transition: `width 1s cubic-bezier(0.33,1,0.68,1) ${mi * 0.1 + i * 0.05}s`,
                          background: d.isBest
                            ? `linear-gradient(90deg, ${d.color}cc, ${d.color})`
                            : `linear-gradient(90deg, ${d.color}30, ${d.color}50)`,
                        }}
                      >
                        {d.isBest && (
                          <div
                            className="absolute inset-0 opacity-20"
                            style={{
                              background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)`,
                            }}
                          />
                        )}
                        <span className="text-xs font-bold text-white whitespace-nowrap relative z-[1]">
                          {metric.format(d.value)}
                        </span>
                      </div>
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-white/20 font-medium">
                        {Math.round(pct)}%
                      </span>
                    </div>
                    {d.isBest && items.length > 1 && (
                      <div
                        className="flex items-center gap-1 px-2 py-0.5 rounded-full shrink-0"
                        style={{ backgroundColor: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.2)" }}
                        data-testid={`winner-badge-${metric.key}`}
                      >
                        <Trophy className="h-2.5 w-2.5 text-green-400" />
                        <span className="text-[8px] font-black text-green-400 uppercase tracking-wider">Winner</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface HeadToHeadMetric {
  label: string;
  key: string;
  format: (v: number) => string;
  higherBetter: boolean;
}

const H2H_METRICS: HeadToHeadMetric[] = [
  { label: "CLEANBI Score", key: "score", format: (v) => `${v}`, higherBetter: true },
  { label: "Population Density", key: "populationDensity", format: (v) => `${(v / 1000).toFixed(1)}K/mi²`, higherBetter: true },
  { label: "Median Income", key: "medianIncome", format: (v) => `$${Math.round(v / 1000)}K`, higherBetter: true },
  { label: "Competitors", key: "competitorCount", format: (v) => `${v}`, higherBetter: false },
  { label: "Traffic Score", key: "trafficScore", format: (v) => `${v}/100`, higherBetter: true },
  { label: "Walk Score", key: "walkScore", format: (v) => `${v}/100`, higherBetter: true },
];

export function CompareHeadToHead({ items }: ChartsProps) {
  if (items.length < 2) return null;

  const winsCount: number[] = items.map(() => 0);

  H2H_METRICS.forEach((metric) => {
    const values = items.map((item) => (item as any)[metric.key] ?? 0);
    let bestIdx = 0;
    for (let i = 1; i < values.length; i++) {
      if (metric.higherBetter ? values[i] > values[bestIdx] : values[i] < values[bestIdx]) {
        bestIdx = i;
      }
    }
    const bestVal = values[bestIdx];
    const hasTie = values.filter(v => v === bestVal).length > 1;
    if (!hasTie) {
      winsCount[bestIdx]++;
    }
  });

  return (
    <div className="space-y-4" data-testid="head-to-head-container">
      <div className="flex items-center justify-center gap-4 flex-wrap mb-2">
        {items.map((item, idx) => {
          const name = item.businessName || item.address.split(",")[0];
          return (
            <div
              key={idx}
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg"
              style={{
                backgroundColor: `${LOCATION_COLORS[idx]}10`,
                border: `1px solid ${LOCATION_COLORS[idx]}25`,
              }}
              data-testid={`h2h-player-${idx}`}
            >
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: LOCATION_COLORS[idx] }}
              />
              <span className="text-[12px] font-semibold text-white/70 max-w-[120px] truncate">{name}</span>
              <div className="flex items-center gap-1 ml-1">
                <Trophy className="h-3 w-3 text-[#C8A661]" />
                <span className="text-xs font-black text-[#C8A661]">{winsCount[idx]}</span>
                <span className="text-[9px] text-white/30">wins</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        {H2H_METRICS.map((metric) => {
          const values = items.map((item) => (item as any)[metric.key] ?? 0);
          let bestIdx = 0;
          for (let i = 1; i < values.length; i++) {
            if (metric.higherBetter ? values[i] > values[bestIdx] : values[i] < values[bestIdx]) {
              bestIdx = i;
            }
          }
          const bestVal = values[bestIdx];
          const hasTie = values.filter(v => v === bestVal).length > 1;

          return (
            <div
              key={metric.key}
              className="rounded-lg overflow-hidden"
              style={{
                backgroundColor: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.04)",
              }}
              data-testid={`h2h-metric-${metric.key}`}
            >
              <div className="flex items-center justify-between px-3.5 py-1.5 border-b border-white/[0.04]" style={{ backgroundColor: "rgba(255,255,255,0.02)" }}>
                <span className="text-xs font-semibold text-white/50">{metric.label}</span>
                <span className="text-[9px] text-white/25 italic">
                  {metric.higherBetter ? "Higher is better" : "Lower is better"}
                </span>
              </div>
              <div className="flex items-stretch">
                {items.map((item, idx) => {
                  const val = values[idx];
                  const isWinner = !hasTie && idx === bestIdx;
                  const isLoser = !hasTie && !isWinner;
                  const diff = isLoser ? Math.abs(val - bestVal) : 0;

                  return (
                    <div
                      key={idx}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-3 relative"
                      style={{
                        borderRight: idx < items.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                        backgroundColor: isWinner ? "rgba(34,197,94,0.06)" : "transparent",
                      }}
                    >
                      <div
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: LOCATION_COLORS[idx] }}
                      />
                      <span className={`text-sm font-bold tabular-nums ${isWinner ? "text-green-400" : "text-white/65"}`}>
                        {metric.format(val)}
                      </span>
                      {isWinner && (
                        <TrendingUp className="h-3 w-3 text-green-400/70 shrink-0" />
                      )}
                      {isLoser && diff > 0 && (
                        <span className="text-[9px] font-medium text-red-400/60 shrink-0">
                          {metric.higherBetter ? `-${metric.format(diff)}` : `+${metric.format(diff)}`}
                        </span>
                      )}
                      {hasTie && (
                        <Minus className="h-3 w-3 text-white/25 shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div
        className="rounded-lg p-3.5 mt-2"
        style={{ backgroundColor: "rgba(200,166,97,0.06)", border: "1px solid rgba(200,166,97,0.12)" }}
        data-testid="h2h-summary"
      >
        <div className="flex items-center gap-2 mb-2">
          <Shield className="h-3.5 w-3.5 text-[#C8A661]" />
          <span className="text-xs font-bold text-[#C8A661] uppercase tracking-widest">Head-to-Head Summary</span>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {items.map((item, idx) => {
            const name = item.businessName || item.address.split(",")[0];
            const total = H2H_METRICS.length;
            const pct = Math.round((winsCount[idx] / total) * 100);
            return (
              <div key={idx} className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: LOCATION_COLORS[idx] }} />
                <span className="text-xs text-white/55 font-medium">{name}:</span>
                <span className="text-xs font-bold" style={{ color: LOCATION_COLORS[idx] }}>
                  {winsCount[idx]}/{total} metrics won ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
