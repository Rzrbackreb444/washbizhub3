import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GitCompareArrows, X, Plus, Trophy, ArrowRight, Users, DollarSign, Building2, Footprints, Car, TrendingUp, Crown, MapPin, BarChart3, Radar, Table2, Target, Swords, CheckCircle2, AlertTriangle, Sparkles, Award, ShieldCheck, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CompareRadarChart, CompareBarCharts, CompareScoreDonut, CompareHeadToHead } from "./CompareCharts";

export interface CompareItem {
  address: string;
  businessName?: string;
  grade: string;
  score: number;
  timestamp: number;
  populationDensity?: number;
  medianIncome?: number;
  competitorCount?: number;
  trafficScore?: number;
  walkScore?: number;
  transitScore?: number | null;
  bikeScore?: number | null;
  opportunityLevel?: string;
  locationType?: 'existing_laundromat' | 'potential_site' | 'other_business';
}

const COMPARE_KEY = "cleanbi_compare_items";

const GRADE_COLORS: Record<string, string> = {
  "A": "#22C55E",
  "B": "#A3E635",
  "C": "#FBBF24",
  "Needs Work": "#C8A661"
};

function getCompareItems(): CompareItem[] {
  try { return JSON.parse(localStorage.getItem(COMPARE_KEY) || "[]"); }
  catch { return []; }
}

function saveCompareItems(items: CompareItem[]) {
  localStorage.setItem(COMPARE_KEY, JSON.stringify(items.slice(0, 4)));
}

export function useCompare() {
  const [items, setItems] = useState<CompareItem[]>(getCompareItems());

  const addToCompare = (item: Omit<CompareItem, "timestamp">) => {
    const updated = getCompareItems();
    if (updated.find(i => i.address === item.address)) return;
    const next = [...updated, { ...item, timestamp: Date.now() }].slice(-4);
    saveCompareItems(next);
    setItems(next);
  };

  const removeFromCompare = (address: string) => {
    const updated = getCompareItems().filter(i => i.address !== address);
    saveCompareItems(updated);
    setItems(updated);
  };

  const clearCompare = () => {
    localStorage.removeItem(COMPARE_KEY);
    setItems([]);
  };

  const isInCompare = (address: string) => items.some(i => i.address === address);

  useEffect(() => {
    const interval = setInterval(() => setItems(getCompareItems()), 2000);
    return () => clearInterval(interval);
  }, []);

  return { items, addToCompare, removeFromCompare, clearCompare, isInCompare };
}

interface CompareBarProps {
  items: CompareItem[];
  onRemove: (address: string) => void;
  onClear: () => void;
  onCompare: () => void;
}

export function CompareBar({ items, onRemove, onClear, onCompare }: CompareBarProps) {
  if (items.length === 0) return null;

  const winner = items.length > 1 ? items.reduce((a, b) => a.score > b.score ? a : b) : null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="fixed bottom-0 left-0 right-0 z-50 no-print sm:bottom-4 sm:left-1/2 sm:-translate-x-1/2 sm:right-auto"
        data-testid="compare-bar"
      >
        <div
          className="shadow-2xl backdrop-blur-md border-t sm:border border-white/10 sm:rounded-xl"
          style={{ background: "rgba(9,21,43,0.97)" }}
        >
          <div className="flex items-center justify-between gap-3 px-3 sm:px-4 py-2.5 sm:py-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex items-center gap-1.5 shrink-0">
                <GitCompareArrows className="h-4 w-4 text-[#C8A661]" />
                <span className="text-xs font-bold text-[#C8A661] uppercase tracking-wider hidden sm:inline">Compare</span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 overflow-x-auto scrollbar-hide">
                {items.map((item) => {
                  const color = GRADE_COLORS[item.grade] || GRADE_COLORS["Needs Work"];
                  const shortAddr = item.businessName || item.address.split(",")[0];
                  const isWinner = winner && item.address === winner.address;
                  return (
                    <div
                      key={item.address}
                      className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg shrink-0"
                      style={{ backgroundColor: `${color}12`, border: `1px solid ${color}30` }}
                    >
                      {isWinner && <Trophy className="h-3 w-3 text-[#C8A661] shrink-0" />}
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black text-white shrink-0"
                        style={{ backgroundColor: color }}
                      >
                        {item.grade === "Needs Work" ? "NW" : item.grade}
                      </div>
                      <span className="text-xs sm:text-xs font-medium text-white max-w-[60px] sm:max-w-[100px] truncate">{shortAddr}</span>
                      <button
                        onClick={() => onRemove(item.address)}
                        className="text-white/30 hover:text-white/60"
                        data-testid={`button-remove-compare-${shortAddr}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {items.length >= 2 && (
                <Button
                  size="sm"
                  className="font-bold text-xs"
                  style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                  onClick={onCompare}
                  data-testid="button-compare-now"
                >
                  <GitCompareArrows className="h-3 w-3 sm:hidden" />
                  <span className="hidden sm:inline">Compare {items.length}</span>
                  <span className="sm:hidden">{items.length}</span>
                  <ArrowRight className="h-3 w-3 ml-0.5" />
                </Button>
              )}
              <button
                onClick={onClear}
                className="text-xs text-white/30 hover:text-white/60 font-medium"
                data-testid="button-clear-compare"
              >
                <X className="h-3.5 w-3.5 sm:hidden" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

interface CompareViewProps {
  items: CompareItem[];
  onClose: () => void;
}

interface MetricRow {
  label: string;
  icon: any;
  getValue: (item: CompareItem) => string | number;
  getRawValue: (item: CompareItem) => number;
  higherIsBetter: boolean;
}

const METRIC_ROWS: MetricRow[] = [
  {
    label: "CLEANBI Score",
    icon: Crown,
    getValue: (item) => item.score,
    getRawValue: (item) => item.score,
    higherIsBetter: true,
  },
  {
    label: "Population Density",
    icon: Users,
    getValue: (item) => item.populationDensity ? `${Math.round(item.populationDensity).toLocaleString()}/mi\u00B2` : "N/A",
    getRawValue: (item) => item.populationDensity || 0,
    higherIsBetter: true,
  },
  {
    label: "Median Income",
    icon: DollarSign,
    getValue: (item) => item.medianIncome ? `$${Math.round(item.medianIncome / 1000)}k` : "N/A",
    getRawValue: (item) => item.medianIncome || 0,
    higherIsBetter: true,
  },
  {
    label: "Competitors",
    icon: Building2,
    getValue: (item) => item.competitorCount !== undefined ? `${item.competitorCount} nearby` : "N/A",
    getRawValue: (item) => item.competitorCount ?? 99,
    higherIsBetter: false,
  },
  {
    label: "Traffic Score",
    icon: Car,
    getValue: (item) => item.trafficScore ?? "N/A",
    getRawValue: (item) => item.trafficScore || 0,
    higherIsBetter: true,
  },
  {
    label: "Walk Score",
    icon: Footprints,
    getValue: (item) => item.walkScore ?? "N/A",
    getRawValue: (item) => item.walkScore || 0,
    higherIsBetter: true,
  },
];

function CompareScoreRing({ score, grade, size = 80, rank }: { score: number; grade: string; size?: number; rank: number }) {
  const color = GRADE_COLORS[grade] || GRADE_COLORS["Needs Work"];
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const rankColors = ["#C8A661", "#94A3B8", "#CD7F32", "#6B7280"];
  const rankLabels = ["1st", "2nd", "3rd", "4th"];

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90">
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4" />
        <motion.circle
          cx={size/2} cy={size/2} r={radius} fill="none" stroke={color}
          strokeWidth="4" strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: rank * 0.15 }}
          style={{ filter: `drop-shadow(0 0 4px ${color}40)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-black text-white leading-none">{score}</span>
        <span className="text-[8px] text-white/30 font-medium">/100</span>
      </div>
      <div
        className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-black"
        style={{ backgroundColor: rankColors[rank], color: rank === 0 ? "#09152B" : "#fff" }}
      >
        {rankLabels[rank]}
      </div>
    </div>
  );
}

function MetricCompareRow({ metric, sorted, index }: { metric: MetricRow; sorted: CompareItem[]; index: number }) {
  const rawValues = sorted.map(item => metric.getRawValue(item));
  const bestVal = metric.higherIsBetter ? Math.max(...rawValues) : Math.min(...rawValues);
  const worstVal = metric.higherIsBetter ? Math.min(...rawValues) : Math.max(...rawValues);
  const range = Math.abs(bestVal - worstVal) || 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="rounded-xl p-3.5 sm:p-4"
      style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}
    >
      <div className="flex items-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(200,166,97,0.1)" }}>
          <metric.icon className="h-3.5 w-3.5 text-[#C8A661]" />
        </div>
        <span className="text-xs font-semibold text-white/80">{metric.label}</span>
        <span className="text-[9px] text-white/25 ml-auto">{metric.higherIsBetter ? "Higher is better" : "Lower is better"}</span>
      </div>
      <div className="space-y-2.5">
        {sorted.map((item, idx) => {
          const raw = metric.getRawValue(item);
          const isBest = raw === bestVal && sorted.length > 1;
          const displayVal = metric.getValue(item);
          const displayName = item.businessName || item.address.split(",")[0];
          const locColor = ["#2BB5B2", "#C8A661", "#8B5CF6", "#F97316"][idx];
          const pct = Math.max(8, ((raw - (metric.higherIsBetter ? worstVal : bestVal)) / range) * 100);
          const barPct = Math.max(15, metric.higherIsBetter ? (raw / Math.max(...rawValues, 1)) * 100 : ((Math.max(...rawValues, 1) - raw + Math.min(...rawValues)) / Math.max(...rawValues, 1)) * 100);

          return (
            <div key={item.address} className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: locColor }} />
              <span className="text-xs text-white/40 w-[70px] sm:w-[100px] truncate shrink-0">{displayName}</span>
              <div className="flex-1 h-7 rounded-md overflow-hidden" style={{ background: "rgba(255,255,255,0.03)" }}>
                <motion.div
                  className="h-full rounded-md flex items-center px-2.5"
                  style={{
                    background: isBest
                      ? `linear-gradient(90deg, ${locColor}cc, ${locColor})`
                      : `${locColor}35`,
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: `${barPct}%` }}
                  transition={{ duration: 0.8, delay: index * 0.05 + idx * 0.1, ease: "easeOut" }}
                >
                  <span className={`text-xs font-bold whitespace-nowrap ${isBest ? "text-white" : "text-white/70"}`}>
                    {displayVal}
                  </span>
                </motion.div>
              </div>
              {isBest && (
                <div className="flex items-center gap-1 shrink-0">
                  <CheckCircle2 className="h-3 w-3 text-green-400" />
                  <span className="text-[9px] font-bold text-green-400 uppercase">Best</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

export function CompareView({ items, onClose }: CompareViewProps) {
  const [viewTab, setViewTab] = useState<"overview" | "radar" | "metrics" | "headtohead">("overview");

  if (items.length < 2) return null;

  const winner = items.reduce((a, b) => a.score > b.score ? a : b);
  const sorted = [...items].sort((a, b) => b.score - a.score);
  const loser = sorted[sorted.length - 1];

  const tabs = [
    { id: "overview" as const, label: "Overview", icon: BarChart3, mobileLabel: "Overview" },
    { id: "radar" as const, label: "Performance Radar", icon: Target, mobileLabel: "Radar" },
    { id: "metrics" as const, label: "Metric Breakdown", icon: Table2, mobileLabel: "Metrics" },
    { id: "headtohead" as const, label: "Head-to-Head", icon: Swords, mobileLabel: "H2H" },
  ];

  const winnerName = winner.businessName || winner.address.split(",")[0];
  const loserName = loser.businessName || loser.address.split(",")[0];
  const advantages: string[] = [];
  const considerations: string[] = [];

  if (winner.medianIncome && loser.medianIncome) {
    if (winner.medianIncome > loser.medianIncome) advantages.push(`Higher median income ($${Math.round(winner.medianIncome / 1000)}k vs $${Math.round(loser.medianIncome / 1000)}k) supports premium pricing and wash-dry-fold services`);
    else considerations.push(`${loserName} has higher income demographics ($${Math.round(loser.medianIncome / 1000)}k vs $${Math.round(winner.medianIncome / 1000)}k)`);
  }
  if (winner.competitorCount !== undefined && loser.competitorCount !== undefined) {
    if (winner.competitorCount < loser.competitorCount) advantages.push(`Less competition (${winner.competitorCount} vs ${loser.competitorCount} competitors) means more market share potential`);
    else if (winner.competitorCount > loser.competitorCount) considerations.push(`More competitors nearby (${winner.competitorCount} vs ${loser.competitorCount})`);
  }
  if (winner.walkScore && loser.walkScore) {
    if (winner.walkScore > loser.walkScore) advantages.push(`Superior walkability (${winner.walkScore} vs ${loser.walkScore}) drives organic foot traffic`);
  }
  if (winner.populationDensity && loser.populationDensity && winner.populationDensity > loser.populationDensity) {
    advantages.push(`Higher population density (${Math.round(winner.populationDensity).toLocaleString()} vs ${Math.round(loser.populationDensity).toLocaleString()}/mi\u00B2) means larger customer base`);
  }
  if (winner.trafficScore && loser.trafficScore && winner.trafficScore > loser.trafficScore) {
    advantages.push(`Better traffic exposure (${winner.trafficScore} vs ${loser.trafficScore}/100) for drive-by visibility`);
  }

  const winCount = METRIC_ROWS.reduce((count, metric) => {
    const rawValues = sorted.map(item => metric.getRawValue(item));
    const bestVal = metric.higherIsBetter ? Math.max(...rawValues) : Math.min(...rawValues);
    return count + (metric.getRawValue(winner) === bestVal ? 1 : 0);
  }, 0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="absolute inset-0 sm:inset-4 sm:rounded-2xl overflow-hidden flex flex-col"
        style={{ background: "linear-gradient(180deg, #09152B 0%, #0a1829 40%, #0d1e38 100%)" }}
        onClick={(e) => e.stopPropagation()}
        data-testid="compare-view-modal"
      >
        <div
          className="shrink-0 border-b border-white/[0.06]"
          style={{ background: "rgba(9,21,43,0.98)", backdropFilter: "blur(12px)" }}
        >
          <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "linear-gradient(135deg, #C8A661 0%, #B8963F 100%)" }}>
                <GitCompareArrows className="h-4.5 w-4.5 text-[#09152B]" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-white leading-tight">Location Comparison</h2>
                <p className="text-xs text-white/35 font-medium">
                  CLEANBI Intelligence Report
                  <span className="mx-1.5 text-white/15">|</span>
                  {sorted.length} locations analyzed
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="text-white/40 hover:text-white shrink-0" data-testid="button-close-compare" aria-label="Close">
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div className="flex items-center gap-0.5 px-3 sm:px-5 pb-0 overflow-x-auto scrollbar-hide">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setViewTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 text-xs sm:text-xs font-semibold whitespace-nowrap border-b-2 transition-all shrink-0 ${
                  viewTab === tab.id
                    ? "border-[#C8A661] text-[#C8A661] bg-[#C8A661]/[0.06]"
                    : "border-transparent text-white/35 hover:text-white/55"
                }`}
                data-testid={`button-compare-tab-${tab.id}`}
              >
                <tab.icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.mobileLabel}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6 space-y-5">

            {viewTab === "overview" && (
              <>
                <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                  {sorted.map((item, i) => {
                    const color = GRADE_COLORS[item.grade] || GRADE_COLORS["Needs Work"];
                    const isWinner = item.address === winner.address;
                    const displayName = item.businessName || item.address.split(",")[0];
                    return (
                      <motion.div
                        key={item.address}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="rounded-xl p-3 sm:p-5 text-center relative"
                        style={{
                          background: isWinner
                            ? `linear-gradient(135deg, ${color}12 0%, ${color}06 100%)`
                            : "rgba(255,255,255,0.02)",
                          border: isWinner ? `2px solid ${color}50` : "1px solid rgba(255,255,255,0.05)"
                        }}
                      >
                        {isWinner && (
                          <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
                            <Badge className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] font-bold shadow-lg" style={{ backgroundColor: "#C8A661", color: "#09152B" }}>
                              <Trophy className="h-2.5 w-2.5 mr-1" /> Best Pick
                            </Badge>
                          </div>
                        )}
                        <div className="flex justify-center mb-3 mt-1">
                          <CompareScoreRing score={item.score} grade={item.grade} size={sorted.length > 2 ? 70 : 85} rank={i} />
                        </div>
                        <Badge
                          className="no-default-hover-elevate no-default-active-elevate border-0 text-xs font-bold mb-2"
                          style={{ backgroundColor: `${color}20`, color }}
                        >
                          Grade {item.grade === "Needs Work" ? "NW" : item.grade}
                        </Badge>
                        <p className="text-xs sm:text-sm font-bold text-white mb-0.5 truncate">{displayName}</p>
                        <p className="text-[9px] sm:text-xs text-white/30 truncate">{item.address.split(",").slice(0, 2).join(",").trim()}</p>
                        {item.locationType && (
                          <div className="flex items-center justify-center gap-1 mt-2" data-testid={`location-type-badge-${i}`}>
                            <Badge
                              className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] font-semibold"
                              style={{
                                backgroundColor: item.locationType === 'existing_laundromat'
                                  ? 'rgba(34, 197, 94, 0.15)'
                                  : item.locationType === 'potential_site'
                                  ? 'rgba(200, 166, 97, 0.15)'
                                  : 'rgba(43, 181, 178, 0.15)',
                                color: item.locationType === 'existing_laundromat'
                                  ? '#22C55E'
                                  : item.locationType === 'potential_site'
                                  ? '#C8A661'
                                  : '#2BB5B2'
                              }}
                            >
                              {item.locationType === 'existing_laundromat' ? (
                                <Building2 className="h-2.5 w-2.5 mr-1" />
                              ) : item.locationType === 'potential_site' ? (
                                <MapPin className="h-2.5 w-2.5 mr-1" />
                              ) : (
                                <Store className="h-2.5 w-2.5 mr-1" />
                              )}
                              {item.locationType === 'existing_laundromat'
                                ? 'Existing Laundromat'
                                : item.locationType === 'potential_site'
                                ? 'New Site Opportunity'
                                : 'Market Opportunity'}
                            </Badge>
                          </div>
                        )}
                        {item.opportunityLevel && (
                          <p className="text-[9px] text-[#2BB5B2] font-medium mt-1.5">{item.opportunityLevel}</p>
                        )}
                      </motion.div>
                    );
                  })}
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="rounded-xl p-4 sm:p-5"
                  style={{ background: "linear-gradient(135deg, rgba(34,197,94,0.08) 0%, rgba(34,197,94,0.03) 100%)", border: "1px solid rgba(34,197,94,0.15)" }}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(34,197,94,0.15)" }}>
                      <Trophy className="h-5 w-5 text-[#C8A661]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white">
                        {winnerName} wins by {winner.score - loser.score} points
                      </p>
                      <p className="text-xs text-white/45">
                        Winning {winCount} of {METRIC_ROWS.length} metrics
                        <span className="mx-1.5 text-white/15">|</span>
                        Score: <span className="text-green-400 font-semibold">{winner.score}</span> vs <span className="text-white/60">{loser.score}</span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-2xl font-black text-green-400 leading-none">+{winner.score - loser.score}</p>
                      <p className="text-[9px] text-white/30 font-medium">point lead</p>
                    </div>
                  </div>

                  {advantages.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                      {advantages.map((a, i) => (
                        <div key={i} className="flex items-start gap-2 px-3 py-2 rounded-lg" style={{ background: "rgba(34,197,94,0.06)" }}>
                          <CheckCircle2 className="h-3.5 w-3.5 text-green-400/70 shrink-0 mt-0.5" />
                          <p className="text-xs text-white/60 leading-relaxed">{a}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {considerations.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-white/[0.06]">
                      <p className="text-xs font-bold text-[#C8A661]/70 uppercase tracking-wider mb-2">Considerations</p>
                      {considerations.map((c, i) => (
                        <div key={i} className="flex items-start gap-2 mb-1.5">
                          <AlertTriangle className="h-3 w-3 text-[#C8A661]/50 shrink-0 mt-0.5" />
                          <p className="text-xs text-white/50 leading-relaxed">{c}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>

                <div className="rounded-xl p-4 sm:p-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="h-4 w-4 text-[#C8A661]" />
                    <span className="text-xs font-bold text-[#C8A661] uppercase tracking-wider">Score Overview</span>
                  </div>
                  <CompareScoreDonut items={sorted} />
                </div>

                <div
                  className="rounded-xl p-4 sm:p-5"
                  style={{ background: "linear-gradient(135deg, rgba(200,166,97,0.06) 0%, rgba(200,166,97,0.02) 100%)", border: "1px solid rgba(200,166,97,0.12)" }}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <ShieldCheck className="h-4 w-4 text-[#C8A661]" />
                    <span className="text-xs font-bold text-[#C8A661] uppercase tracking-wider">Acquisition Recommendation</span>
                  </div>
                  <p className="text-xs text-white/65 leading-relaxed">
                    {winner.score >= 85
                      ? `${winnerName} is an excellent acquisition target. With a CLEANBI score of ${winner.score}, this location has strong fundamentals across demographics, competition density, and accessibility. A-grade locations represent the top 15% nationally — move quickly.`
                      : winner.score >= 70
                      ? `${winnerName} is a solid investment opportunity scoring ${winner.score}. The fundamentals are strong with room for operational improvements. Consider negotiating on price and plan targeted enhancements to push into A-grade territory for maximum ROI.`
                      : `${winnerName} leads at ${winner.score}, but both locations may benefit from strategic improvements. Conduct detailed due diligence, factor renovation costs into your offer, and identify specific demographic advantages to leverage.`
                    }
                  </p>
                </div>
              </>
            )}

            {viewTab === "radar" && (
              <>
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-xl p-4 sm:p-6"
                  style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Target className="h-4 w-4 text-[#C8A661]" />
                    <span className="text-xs font-bold text-[#C8A661] uppercase tracking-wider">Performance Shape</span>
                  </div>
                  <p className="text-xs text-white/35 mb-4">Multi-dimensional analysis across 6 key factors — larger area indicates stronger overall position</p>
                  <CompareRadarChart items={sorted} />
                </motion.div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {sorted.map((item, idx) => {
                    const color = GRADE_COLORS[item.grade] || GRADE_COLORS["Needs Work"];
                    const locColor = ["#2BB5B2", "#C8A661", "#8B5CF6", "#F97316"][idx];
                    const displayName = item.businessName || item.address.split(",")[0];
                    const metricsWon = METRIC_ROWS.reduce((count, metric) => {
                      const rawValues = sorted.map(i => metric.getRawValue(i));
                      const bestVal = metric.higherIsBetter ? Math.max(...rawValues) : Math.min(...rawValues);
                      return count + (metric.getRawValue(item) === bestVal ? 1 : 0);
                    }, 0);

                    return (
                      <motion.div
                        key={item.address}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="rounded-xl p-4"
                        style={{ background: "rgba(255,255,255,0.02)", border: `1px solid ${locColor}20` }}
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: locColor }} />
                          <span className="text-xs font-semibold text-white truncate">{displayName}</span>
                          <Badge className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] ml-auto shrink-0" style={{ backgroundColor: `${color}20`, color }}>
                            {item.grade === "Needs Work" ? "NW" : item.grade}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="text-center p-2 rounded-lg" style={{ background: "rgba(255,255,255,0.03)" }}>
                            <p className="text-lg font-black text-white leading-none">{item.score}</p>
                            <p className="text-[9px] text-white/30 mt-0.5">Score</p>
                          </div>
                          <div className="text-center p-2 rounded-lg" style={{ background: "rgba(255,255,255,0.03)" }}>
                            <p className="text-lg font-black leading-none" style={{ color: metricsWon >= 4 ? "#22C55E" : metricsWon >= 2 ? "#C8A661" : "#94A3B8" }}>{metricsWon}</p>
                            <p className="text-[9px] text-white/30 mt-0.5">Wins</p>
                          </div>
                          <div className="text-center p-2 rounded-lg" style={{ background: "rgba(255,255,255,0.03)" }}>
                            <p className="text-lg font-black text-white leading-none">{Math.round((metricsWon / METRIC_ROWS.length) * 100)}%</p>
                            <p className="text-[9px] text-white/30 mt-0.5">Win Rate</p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </>
            )}

            {viewTab === "metrics" && (
              <>
                <div className="flex items-center gap-2 mb-1">
                  <Table2 className="h-4 w-4 text-[#C8A661]" />
                  <span className="text-xs font-bold text-[#C8A661] uppercase tracking-wider">Metric-by-Metric Breakdown</span>
                </div>
                <p className="text-xs text-white/35 mb-4">Detailed comparison across all {METRIC_ROWS.length} scored dimensions</p>
                <div className="space-y-3">
                  {METRIC_ROWS.map((metric, mi) => (
                    <MetricCompareRow key={metric.label} metric={metric} sorted={sorted} index={mi} />
                  ))}
                </div>

                <CompareBarCharts items={sorted} />
              </>
            )}

            {viewTab === "headtohead" && (
              <>
                <div className="flex items-center gap-2 mb-1">
                  <Swords className="h-4 w-4 text-[#C8A661]" />
                  <span className="text-xs font-bold text-[#C8A661] uppercase tracking-wider">Head-to-Head Face-Off</span>
                </div>
                <p className="text-xs text-white/35 mb-4">Direct metric-vs-metric comparison — see exactly where each location excels</p>
                <CompareHeadToHead items={sorted} />
              </>
            )}

          </div>
        </div>

        <div
          className="shrink-0 border-t border-white/[0.06] flex items-center justify-between gap-3 px-4 sm:px-6 py-3"
          style={{ background: "rgba(9,21,43,0.98)", backdropFilter: "blur(12px)" }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Award className="h-3.5 w-3.5 text-[#C8A661]/50 shrink-0" />
            <p className="text-xs text-white/30 truncate">
              Powered by CLEANBI Intelligence
              <span className="mx-1.5 text-white/10">|</span>
              {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </p>
          </div>
          <Button
            size="sm"
            onClick={onClose}
            className="font-semibold shrink-0"
            style={{ backgroundColor: "#C8A661", color: "#09152B" }}
            data-testid="button-done-compare"
          >
            Done
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
