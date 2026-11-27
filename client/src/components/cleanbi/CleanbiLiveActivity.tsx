import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin } from "lucide-react";

interface ActivityItem {
  city: string;
  grade: string;
  score: number;
  ageMinutes: number;
}

interface ActivityResponse {
  activity: ActivityItem[];
}

const GRADE_COLOR: Record<string, string> = {
  A: "#22C55E",
  B: "#A3E635",
  C: "#FBBF24",
  "Needs Work": "#C8A661",
};

function formatAge(minutes: number): string {
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function CleanbiLiveActivity() {
  const { data } = useQuery<ActivityResponse>({
    queryKey: ["/api/cleanbi/recent-activity"],
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const items = data?.activity ?? [];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (items.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), 4500);
    return () => clearInterval(id);
  }, [items.length]);

  if (items.length === 0) return null;

  const current = items[index] ?? items[0];
  const color = GRADE_COLOR[current.grade] ?? "#C8A661";

  return (
    <div
      className="flex items-center justify-center gap-2.5 py-2"
      data-testid="strip-cleanbi-live-activity"
      aria-live="polite"
    >
      <span className="relative flex h-2 w-2 shrink-0">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
        Live
      </span>
      <span className="text-muted-foreground/40 text-xs">·</span>
      <div className="relative flex items-center gap-1.5 min-w-0 overflow-hidden h-5">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${current.city}-${index}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35 }}
            className="flex items-center gap-1.5 whitespace-nowrap"
          >
            <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
            <span className="text-xs text-muted-foreground">Just analyzed in</span>
            <span className="text-xs font-semibold text-foreground" data-testid="text-activity-city">
              {current.city}
            </span>
            <span className="text-muted-foreground/40 text-xs">·</span>
            <span className="text-xs text-muted-foreground/70 tabular-nums">
              {formatAge(current.ageMinutes)}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
