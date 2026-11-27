/**
 * RecentGradesStrip — shows up to 8 recently-scored addresses from
 * localStorage (anonymous) or the DB history endpoint (authenticated).
 *
 * Also exports getRecentGrades / saveRecentGrade helpers so the
 * useCleanbiExplorer hook can persist scores after analysis.
 */
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { History, MapPin } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import type { RecentGrade, AnalysisResult } from "@/features/cleanbi/types";
import {
  getRecentGradesFrom,
  saveRecentGradeTo,
} from "@shared/cleanbi-recent-grades";

// ── localStorage helpers ──────────────────────────────────────────────────────

/** Returns recent grades from localStorage. Wraps the injectable shared helper. */
export function getRecentGrades(): RecentGrade[] {
  return getRecentGradesFrom(localStorage) as RecentGrade[];
}

/** Persists a grade to localStorage. Wraps the injectable shared helper. */
export function saveRecentGrade(result: AnalysisResult, businessName?: string) {
  saveRecentGradeTo(localStorage, result, businessName);
}

// ── RecentGradesStrip component ───────────────────────────────────────────────

export function RecentGradesStrip({
  onSelect,
}: {
  onSelect: (address: string, businessName?: string) => void;
}) {
  const { user } = useAuth();
  const [localGrades, setLocalGrades] = useState<RecentGrade[]>([]);

  useEffect(() => {
    setLocalGrades(getRecentGrades());
    const interval = setInterval(() => setLocalGrades(getRecentGrades()), 3000);
    return () => clearInterval(interval);
  }, []);

  const { data: dbHistory } = useQuery<{
    history: Array<{ address: string; timestamp: string }>;
  }>({
    queryKey: ["/api/cleanbi-explorer/my-history"],
    enabled: !!user,
    staleTime: 60 * 1000,
  });

  const grades: RecentGrade[] =
    user && dbHistory?.history?.length
      ? dbHistory.history.map((h) => ({
          address: h.address,
          grade: "",
          score: 0,
          timestamp: new Date(h.timestamp).getTime(),
        }))
      : localGrades;

  if (grades.length === 0) return null;

  const formatTime = (ts: number) => {
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-4"
      data-testid="recent-grades-strip"
    >
      <div className="flex items-center gap-2 mb-2.5">
        <History className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Recent Searches
        </span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-thin">
        {grades.map((g, i) => {
          const displayName = g.businessName || g.address.split(",")[0];
          return (
            <button
              key={`${g.address}-${i}`}
              onClick={() => onSelect(g.address, g.businessName)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card shrink-0 hover-elevate group"
              data-testid={`recent-grade-${i}`}
            >
              <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <div className="text-left min-w-0">
                <p className="text-xs font-semibold text-foreground truncate max-w-[160px]">
                  {displayName}
                </p>
                {g.businessName && (
                  <p className="text-xs text-muted-foreground truncate max-w-[160px]">
                    {g.address.split(",")[0]}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {formatTime(g.timestamp)}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
