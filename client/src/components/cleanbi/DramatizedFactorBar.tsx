import { motion } from "framer-motion";
import { Trophy, CheckCircle2, AlertTriangle, Skull, Users } from "lucide-react";

const GRADE_COLORS: Record<string, string> = {
  "A": "#22C55E",
  "B": "#A3E635",
  "C": "#FBBF24",
  "Needs Work": "#C8A661",
};

const GRADE_BG: Record<string, string> = {
  "A": "rgba(34, 197, 94, 0.12)",
  "B": "rgba(163, 230, 53, 0.12)",
  "C": "rgba(251, 191, 36, 0.12)",
  "Needs Work": "rgba(200, 166, 97, 0.12)",
};

function gradeFor(score: number): string {
  if (score >= 80) return "A";
  if (score >= 65) return "B";
  if (score >= 50) return "C";
  return "Needs Work";
}

interface FactorVerdict {
  tag: string;
  color: string;
  icon: typeof Trophy;
  comparison: string;
  pulse: boolean;
}

function verdictFor(label: string, score: number): FactorVerdict {
  if (score >= 80) {
    return {
      tag: "CRUSHES",
      color: "#22C55E",
      icon: Trophy,
      comparison: `Top ${Math.max(1, Math.round((100 - score) * 0.6))}% of locations we've scored on ${label.toLowerCase()}`,
      pulse: false,
    };
  }
  if (score >= 65) {
    return {
      tag: "SOLID",
      color: "#A3E635",
      icon: CheckCircle2,
      comparison: `Beats ~${Math.round(50 + (score - 65) * 1.5)}% of laundromat locations on ${label.toLowerCase()}`,
      pulse: false,
    };
  }
  if (score >= 50) {
    return {
      tag: "RISKY",
      color: "#FBBF24",
      icon: AlertTriangle,
      comparison: `Below ~${Math.round(50 + (65 - score) * 1.5)}% of profitable laundromats on ${label.toLowerCase()}`,
      pulse: false,
    };
  }
  return {
    tag: "DEAL-KILLER",
    color: "#EF4444",
    icon: Skull,
    comparison: `Bottom ~${Math.max(8, Math.round(score * 0.6))}% — locations this weak on ${label.toLowerCase()} fail ~${Math.min(89, 65 + Math.round((50 - score) * 0.6))}% of the time`,
    pulse: true,
  };
}

interface RadialProgressProps {
  score: number;
  color: string;
  size?: number;
  strokeWidth?: number;
  delay?: number;
}

function RadialProgress({ score, color, size = 56, strokeWidth = 5, delay = 0 }: RadialProgressProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(100, Math.max(0, score));

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="block" style={{ transform: "rotate(-90deg)" }}>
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
          animate={{ strokeDashoffset: circumference - (circumference * progress) / 100 }}
          transition={{ duration: 1.1, delay, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-black tabular-nums leading-none" style={{ color }}>{score}</span>
      </div>
    </div>
  );
}

interface DramatizedFactorBarProps {
  label: string;
  score: number;
  icon: any;
  description: string;
  index: number;
}

export function DramatizedFactorBar({ label, score, icon: Icon, description, index }: DramatizedFactorBarProps) {
  const grade = gradeFor(score);
  const color = GRADE_COLORS[grade];
  const bg = GRADE_BG[grade];
  const verdict = verdictFor(label, score);
  const VerdictIcon = verdict.icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.07 }}
      className="space-y-2 relative"
      data-testid={`factor-dramatized-${label.toLowerCase().replace(/\s+/g, '-')}`}
    >
      {verdict.pulse && (
        <motion.div
          className="absolute -inset-2 rounded-lg pointer-events-none"
          style={{ background: `${verdict.color}08`, border: `1px solid ${verdict.color}24` }}
          animate={{ opacity: [0.4, 0.85, 0.4] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <div className="flex items-center gap-4 relative">
        <RadialProgress score={score} color={color} delay={index * 0.07} />
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"
                style={{ backgroundColor: bg, border: `1px solid ${color}20` }}
              >
                <Icon className="h-3.5 w-3.5" style={{ color }} />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-semibold text-foreground truncate block">{label}</span>
                <span className="text-xs text-muted-foreground leading-tight">{description}</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider uppercase px-1.5 py-0.5 rounded"
                style={{ color: verdict.color, background: `${verdict.color}18`, letterSpacing: "0.08em" }}
                data-testid={`verdict-tag-${label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <VerdictIcon className="h-2.5 w-2.5" />
                {verdict.tag}
              </span>
              <div className="text-xs font-bold px-2 py-1 rounded-md" style={{ backgroundColor: bg, color }}>
                {grade === "Needs Work" ? "NW" : grade}
              </div>
            </div>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${score}%` }}
              transition={{ duration: 0.9, delay: index * 0.07, ease: "easeOut" }}
              style={{ backgroundColor: color }}
            />
          </div>
          <p className="text-[11px] leading-snug flex items-start gap-1" style={{ color: `${verdict.color}DD` }}>
            <Users className="h-2.5 w-2.5 shrink-0 mt-0.5 opacity-70" />
            <span>{verdict.comparison}</span>
          </p>
        </div>
      </div>
    </motion.div>
  );
}

export default DramatizedFactorBar;
