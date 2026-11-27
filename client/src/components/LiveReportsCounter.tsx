import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { TrendingUp } from "lucide-react";

interface LiveReportsCounterProps {
  variant?: "dark" | "light";
  className?: string;
}

interface LiveActivityEvent {
  id: string;
  type: string;
  label: string;
  detail: string;
  city: string;
  ageMinutes: number;
}

function formatAge(min: number): string {
  if (min < 1) return "just now";
  if (min < 60) return `${Math.round(min)}m ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export function LiveReportsCounter({ variant = "dark", className = "" }: LiveReportsCounterProps) {
  const { data: countData } = useQuery<{ count: number }>({
    queryKey: ["/api/cleanbi/reports-count"],
    refetchInterval: 5 * 60_000,
    staleTime: 5 * 60_000,
  });

  const { data: activityData } = useQuery<{ activity: LiveActivityEvent[] }>({
    queryKey: ["/api/activity/live"],
    refetchInterval: 60_000,
    staleTime: 60_000,
  });

  // Only show real CLEANBI scoring runs in the rotating line — these are genuine
  // grades the engine ran on real addresses (no PII), the honest "actually scored"
  // proof. The backend tags fresh grade-runs with label "CLEANBI grade"; we
  // exclude outcome events ("Bought a location" etc.) and non-cleanbi events
  // (listings/jobs) so the ticker never overstates live scoring activity.
  const events = (activityData?.activity || []).filter(
    (e) => e.type === "cleanbi" && e.label === "CLEANBI grade" && /\bgrade\b/i.test(e.detail),
  );

  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (events.length <= 1) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % events.length), 3500);
    return () => clearInterval(t);
  }, [events.length]);

  // Keep index in range when the event list shrinks on refetch.
  useEffect(() => {
    if (idx >= events.length && events.length > 0) setIdx(0);
  }, [events.length, idx]);

  const count = countData?.count ?? 0;
  const isDark = variant === "dark";

  // Nothing real to show — render nothing rather than a fabricated metric.
  if (count <= 0 && events.length === 0) return null;

  const pillClass = `inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium ${
    isDark
      ? "bg-white/5 border-[#C8A661]/30 text-white/90"
      : "bg-[#C8A661]/10 border-[#C8A661]/30 text-[#0A1628]"
  } ${className}`;

  const liveDot = (
    <span className="relative flex h-2 w-2 shrink-0">
      <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping"></span>
      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
    </span>
  );

  // Fallback: real total exists but no recent per-event activity in window.
  if (events.length === 0) {
    return (
      <div className={pillClass} data-testid="live-reports-counter">
        {liveDot}
        <TrendingUp className="h-3.5 w-3.5 text-[#C8A661]" />
        <span>
          <span className="font-bold text-[#C8A661]">{count.toLocaleString()}</span> reports run on real addresses
        </span>
      </div>
    );
  }

  const ev = events[Math.min(idx, events.length - 1)];

  return (
    <div className={pillClass} data-testid="live-reports-counter">
      {liveDot}
      <span className="flex items-center gap-1.5 min-w-0">
        <span className="overflow-hidden whitespace-nowrap" style={{ minWidth: 0 }}>
          <AnimatePresence mode="wait">
            <motion.span
              key={ev.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
              className="inline-flex items-center gap-1.5"
              data-testid="live-activity-event"
            >
              <span className="font-bold text-[#C8A661]">{ev.detail}</span>
              <span className={isDark ? "text-white/60" : "text-[#0A1628]/60"}>·</span>
              <span>{ev.city}</span>
              <span className={isDark ? "text-white/45" : "text-[#0A1628]/45"}>
                · {formatAge(ev.ageMinutes)}
              </span>
            </motion.span>
          </AnimatePresence>
        </span>
        {count > 0 && (
          <span className={`hidden sm:inline shrink-0 ${isDark ? "text-white/40" : "text-[#0A1628]/40"}`}>
            · <span className="font-bold text-[#C8A661]">{count.toLocaleString()}</span> scored
          </span>
        )}
      </span>
    </div>
  );
}
