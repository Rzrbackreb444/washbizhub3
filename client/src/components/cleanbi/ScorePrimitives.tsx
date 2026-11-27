/**
 * Inline visual primitives extracted from cleanbi-explorer.tsx.
 * RadialProgress, CircularGauge, ScoreBar, MetricCard.
 */
import { motion } from "framer-motion";
import {
  GRADE_COLORS,
  GRADE_BG,
  getGrade as getGradeFromScore,
} from "@shared/cleanbi-grades";
import { Card, CardContent } from "@/components/ui/card";

// ── RadialProgress ────────────────────────────────────────────────────────────

export function RadialProgress({
  score,
  color,
  bg,
  size = 56,
  strokeWidth = 5,
  delay = 0,
}: {
  score: number;
  color: string;
  bg: string;
  size?: number;
  strokeWidth?: number;
  delay?: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(100, Math.max(0, score));

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        className="block"
        style={{ transform: "rotate(-90deg)" }}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-muted/30"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{
            strokeDashoffset: circumference - (circumference * progress) / 100,
          }}
          transition={{ duration: 1.1, delay, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="text-sm font-black tabular-nums leading-none"
          style={{ color }}
        >
          {score}
        </span>
      </div>
    </div>
  );
}

// ── CircularGauge ─────────────────────────────────────────────────────────────

export function CircularGauge({
  score,
  color,
  size = 64,
  strokeWidth = 5,
}: {
  score: number;
  color: string;
  size?: number;
  strokeWidth?: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const normalizedScore = Math.max(0, Math.min(100, score));
  const offset = circumference - (normalizedScore / 100) * circumference;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        className="text-muted/30"
        strokeWidth={strokeWidth}
      />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1.2, ease: "easeOut", delay: 0.2 }}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ filter: `drop-shadow(0 0 4px ${color}40)` }}
      />
      <text
        x={size / 2}
        y={size / 2}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-foreground"
        style={{ fontSize: size * 0.22, fontWeight: 800 }}
      >
        {normalizedScore}
      </text>
    </svg>
  );
}

// ── ScoreBar ──────────────────────────────────────────────────────────────────

export function ScoreBar({
  label,
  score,
  icon: Icon,
  description,
  index,
}: {
  label: string;
  score: number;
  icon: any;
  description: string;
  index: number;
}) {
  const grade = getGradeFromScore(score);
  const color = GRADE_COLORS[grade];
  const bg = GRADE_BG[grade];

  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.07 }}
      className="space-y-2"
      data-testid={`score-category-${label.toLowerCase().replace(/\s+/g, "-")}`}
    >
      <div className="flex items-center gap-4">
        <RadialProgress
          score={score}
          color={color}
          bg={bg}
          delay={index * 0.07}
        />
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"
                style={{ backgroundColor: bg, border: `1px solid ${color}20` }}
              >
                <Icon className="h-3.5 w-3.5" style={{ color }} />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-semibold text-foreground leading-tight block">
                  {label}
                </span>
                <span className="text-xs text-muted-foreground leading-tight">
                  {description}
                </span>
              </div>
            </div>
            <div
              className="text-xs font-bold px-2 py-1 rounded-md shrink-0"
              style={{ backgroundColor: bg, color }}
            >
              {grade === "Needs Work" ? "NW" : grade}
            </div>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${score}%` }}
              transition={{
                duration: 0.9,
                delay: index * 0.07,
                ease: "easeOut",
              }}
              style={{ backgroundColor: color }}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── MetricCard ────────────────────────────────────────────────────────────────

export function MetricCard({
  label,
  value,
  sub,
  icon: Icon,
  color,
  gaugeScore,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: any;
  color: string;
  gaugeScore?: number;
}) {
  return (
    <Card className="overflow-visible">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {gaugeScore !== undefined ? (
            <CircularGauge
              score={gaugeScore}
              color={color}
              size={60}
              strokeWidth={5}
            />
          ) : (
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shadow-sm shrink-0"
              style={{
                backgroundColor: `${color}18`,
                border: `1px solid ${color}15`,
              }}
            >
              <Icon className="h-4 w-4" style={{ color }} />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground leading-tight mb-1">
              {label}
            </p>
            <p className="text-xl font-black text-foreground tabular-nums leading-none">
              {value}
            </p>
            {sub && (
              <p className="text-xs text-muted-foreground/80 mt-1 leading-tight">
                {sub}
              </p>
            )}
            {gaugeScore !== undefined && (
              <div className="mt-1.5 flex items-center gap-1.5">
                <Icon className="h-3 w-3" style={{ color }} />
                <div
                  className="text-[9px] font-bold px-1.5 py-0.5 rounded"
                  style={{ backgroundColor: `${color}18`, color }}
                >
                  {getGradeFromScore(gaugeScore) === "Needs Work"
                    ? "NW"
                    : getGradeFromScore(gaugeScore)}
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
