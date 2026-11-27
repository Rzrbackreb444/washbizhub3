import { motion } from "framer-motion";
import { DollarSign, TrendingUp, ArrowUpRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface RevenueProjectionProps {
  cleanbiScore: number;
  grade: string;
  populationDensity: number;
  medianIncome: number;
  competitorCount: number;
  walkScore?: number;
}

function estimateRevenue(props: RevenueProjectionProps): { low: number; high: number; perMachine: number; machines: number } {
  const { cleanbiScore, populationDensity, medianIncome, competitorCount, walkScore } = props;

  let baseLow = 12000;
  let baseHigh = 18000;

  const scoreFactor = cleanbiScore / 70;
  baseLow *= scoreFactor;
  baseHigh *= scoreFactor;

  if (populationDensity > 5000) {
    baseLow *= 1.35;
    baseHigh *= 1.4;
  } else if (populationDensity > 3000) {
    baseLow *= 1.15;
    baseHigh *= 1.2;
  } else if (populationDensity < 1000) {
    baseLow *= 0.75;
    baseHigh *= 0.8;
  }

  if (medianIncome > 80000) {
    baseLow *= 1.1;
    baseHigh *= 1.15;
  } else if (medianIncome < 40000) {
    baseLow *= 0.85;
    baseHigh *= 0.9;
  }

  const competitionPenalty = Math.max(0.6, 1 - (competitorCount * 0.05));
  baseLow *= competitionPenalty;
  baseHigh *= competitionPenalty;

  if (walkScore && walkScore > 70) {
    baseLow *= 1.1;
    baseHigh *= 1.1;
  }

  const machines = cleanbiScore >= 85 ? 32 : cleanbiScore >= 70 ? 24 : cleanbiScore >= 55 ? 18 : 14;
  const perMachine = Math.round((baseLow + baseHigh) / 2 / machines);

  return {
    low: Math.round(baseLow / 100) * 100,
    high: Math.round(baseHigh / 100) * 100,
    perMachine,
    machines
  };
}

function formatCurrency(v: number): string {
  if (v >= 1000) return `$${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k`;
  return `$${v.toLocaleString()}`;
}

export function RevenueProjection(props: RevenueProjectionProps) {
  const est = estimateRevenue(props);
  const annualLow = est.low * 12;
  const annualHigh = est.high * 12;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
    >
      <Card
        className="border-0 overflow-visible"
        style={{ background: "linear-gradient(135deg, #09152B 0%, #0d1e38 50%, #132847 100%)" }}
        data-testid="card-revenue-projection"
      >
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: "rgba(34,197,94,0.12)" }}>
              <DollarSign className="h-3.5 w-3.5 text-green-500" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider uppercase text-[#C8A661]">Revenue Projection</p>
              <p className="text-xs text-white/40">Based on location grade, demographics & competition</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-white/[0.05] rounded-lg p-3 text-center">
              <p className="text-xs text-white/40 mb-1">Monthly Est.</p>
              <p className="text-lg font-black text-white leading-none">{formatCurrency(est.low)}–{formatCurrency(est.high)}</p>
            </div>
            <div className="bg-white/[0.05] rounded-lg p-3 text-center">
              <p className="text-xs text-white/40 mb-1">Annual Range</p>
              <p className="text-lg font-black text-white leading-none">{formatCurrency(annualLow)}–{formatCurrency(annualHigh)}</p>
            </div>
            <div className="bg-white/[0.05] rounded-lg p-3 text-center">
              <p className="text-xs text-white/40 mb-1">Per Machine</p>
              <p className="text-lg font-black text-white leading-none">${est.perMachine}<span className="text-xs font-normal text-white/40">/mo</span></p>
            </div>
          </div>

          <div className="flex items-center gap-2 mb-3">
            <div className="flex-1 h-2 bg-white/[0.06] rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: "linear-gradient(90deg, #C8A661, #22C55E)" }}
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, (props.cleanbiScore / 100) * 100)}%` }}
                transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
              />
            </div>
            <span className="text-xs text-white/50 font-medium shrink-0">{est.machines} machines</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2 bg-white/[0.03] rounded-md px-3 py-2">
              <TrendingUp className="h-3 w-3 text-green-400 shrink-0" />
              <span className="text-xs text-white/60">WDF service adds <span className="text-white font-semibold">+25–40%</span></span>
            </div>
            <div className="flex items-center gap-2 bg-white/[0.03] rounded-md px-3 py-2">
              <ArrowUpRight className="h-3 w-3 text-[#C8A661] shrink-0" />
              <span className="text-xs text-white/60">Pickup/delivery <span className="text-white font-semibold">+$3–5k/mo</span></span>
            </div>
          </div>

          <p className="text-[9px] text-white/25 mt-3 text-center">
            Estimates based on CLEANBI score, local demographics & competition. Actual results vary.
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}
