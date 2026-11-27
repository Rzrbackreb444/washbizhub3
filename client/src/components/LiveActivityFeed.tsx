import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Map, Package, Wrench, Briefcase, Zap, MapPin } from "lucide-react";

type LiveEvent = {
  id: string;
  type: "cleanbi" | "marketplace" | "equipment" | "job";
  label: string;
  detail: string;
  city: string;
  ageMinutes: number;
};

const TYPE_META: Record<LiveEvent["type"], { icon: typeof Map; color: string; ring: string }> = {
  cleanbi:     { icon: Map,       color: "text-[#C8A661]", ring: "bg-[#C8A661]/10" },
  marketplace: { icon: Package,   color: "text-blue-500",  ring: "bg-blue-500/10" },
  equipment:   { icon: Wrench,    color: "text-emerald-500", ring: "bg-emerald-500/10" },
  job:         { icon: Briefcase, color: "text-purple-500", ring: "bg-purple-500/10" },
};

function formatAge(min: number): string {
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export function LiveActivityFeed({ maxItems = 6, title = "Live Platform Activity" }: { maxItems?: number; title?: string }) {
  const { data, isLoading, isError } = useQuery<{ activity: LiveEvent[]; freshestMinutes: number | null }>({
    queryKey: ["/api/activity/live"],
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

  const events = (data?.activity || []).slice(0, maxItems);
  const showEmpty = !isLoading && !isError && events.length === 0;
  const freshest = data?.freshestMinutes ?? null;
  const freshness =
    freshest === null      ? { label: "Last 7 days",  dot: "bg-muted-foreground", pulse: false } :
    freshest < 60          ? { label: "Live now",     dot: "bg-emerald-500",      pulse: true  } :
    freshest < 60 * 24     ? { label: "Last 24 hours",dot: "bg-amber-500",        pulse: false } :
                             { label: "Last 7 days",  dot: "bg-muted-foreground", pulse: false };

  return (
    <Card className="border-[#C8A661]/20" data-testid="live-activity-feed">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Zap className="w-5 h-5 text-[#C8A661]" />
              {freshness.pulse && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              )}
            </div>
            <CardTitle className="text-base">{title}</CardTitle>
          </div>
          <Badge variant="secondary" className="text-xs inline-flex items-center gap-1.5">
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${freshness.dot} ${freshness.pulse ? "animate-pulse" : ""}`} />
            {freshness.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading && (
          <div className="space-y-2" data-testid="live-activity-loading">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-12 rounded-lg bg-muted/40 animate-pulse" />
            ))}
          </div>
        )}
        {isError && (
          <p className="text-xs text-muted-foreground py-4 text-center" data-testid="live-activity-error">
            Activity feed temporarily unavailable.
          </p>
        )}
        {showEmpty && (
          <p className="text-xs text-muted-foreground py-4 text-center" data-testid="live-activity-empty">
            No recent activity yet — be the first.
          </p>
        )}
        <AnimatePresence mode="popLayout">
          {events.map((event) => {
            const meta = TYPE_META[event.type];
            const Icon = meta.icon;
            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.3 }}
                className="flex items-center gap-3 p-2 rounded-lg bg-muted/40"
                data-testid={`activity-${event.type}-${event.id}`}
              >
                <div className={`p-1.5 rounded-lg ${meta.ring} ${meta.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-medium leading-tight">{event.label}</span>
                    {event.detail && (
                      <span className="text-xs text-muted-foreground truncate">· {event.detail}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{event.city}</span>
                    <span className="text-muted-foreground/50">·</span>
                    <span className="tabular-nums">{formatAge(event.ageMinutes)}</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
