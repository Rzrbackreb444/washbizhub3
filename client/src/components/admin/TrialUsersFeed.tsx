import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Activity, Clock, Crown } from "lucide-react";
import { format } from "date-fns";

interface TrialUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  subscriptionTier: string | null;
  stripeSubscriptionId: string | null;
  trialEndDate: string | null;
  daysLeft: number;
  status: "active" | "expiring" | "expired";
}

interface TrialsResponse {
  summary: { total: number; active: number; expiring: number; expired: number; converted: number };
  trials: TrialUser[];
}

export function TrialUsersFeed({ height = 320 }: { height?: number }) {
  const { data, isLoading, isError } = useQuery<TrialsResponse>({
    queryKey: ["/api/admin/dashboard/trials"],
    refetchInterval: 60_000,
  });

  const trials = data?.trials || [];
  const summary = data?.summary;

  return (
    <Card className="bg-card border shadow-sm overflow-hidden" data-testid="card-admin-trials">
      <div className="h-1 bg-[#C8A661]" />
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="text-lg text-foreground flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#C8A661]" />
            Free Trials
          </CardTitle>
          {summary && (
            <p className="text-xs text-muted-foreground mt-1" data-testid="text-trials-summary">
              {summary.active} active · {summary.expiring} expiring soon · {summary.expired} expired ({summary.converted} converted)
            </p>
          )}
        </div>
        <Badge className="bg-green-500/20 text-green-600 border-green-500/30 text-xs">
          <Activity className="w-3 h-3 mr-1" />
          Live
        </Badge>
      </CardHeader>
      <CardContent>
        <ScrollArea style={{ height }}>
          {isLoading && (
            <div className="space-y-3" data-testid="trials-loading">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 rounded-md bg-muted/40 animate-pulse" />
              ))}
            </div>
          )}
          {!isLoading && isError && (
            <p className="text-center text-red-500 text-sm py-8" data-testid="trials-error">
              Failed to load trials. Please refresh.
            </p>
          )}
          {!isLoading && !isError && trials.length === 0 && (
            <p className="text-center text-muted-foreground text-sm py-8" data-testid="trials-empty">
              No active or recent trials.
            </p>
          )}
          <div className="space-y-3">
            {trials.map((t, idx) => {
              const name = [t.firstName, t.lastName].filter(Boolean).join(" ") || (t.email || "Unknown").split("@")[0];
              const statusColor =
                t.status === "expired"
                  ? "bg-red-500/15 text-red-600 border-red-500/30"
                  : t.status === "expiring"
                  ? "bg-amber-500/15 text-amber-600 border-amber-500/30"
                  : "bg-green-500/15 text-green-600 border-green-500/30";
              const statusLabel =
                t.status === "expired"
                  ? t.stripeSubscriptionId
                    ? "Converted"
                    : "Expired"
                  : `${t.daysLeft}d left`;
              return (
                <div key={t.id} className="flex items-start gap-3" data-testid={`trial-row-${idx}`}>
                  <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                    <Crown className="h-4 w-4 text-[#C8A661]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm text-foreground truncate font-medium">{name}</p>
                      <Badge variant="outline" className={`text-xs ${statusColor}`} data-testid={`trial-status-${idx}`}>
                        {statusLabel}
                      </Badge>
                      {t.subscriptionTier && (
                        <Badge variant="secondary" className="text-xs capitalize">{t.subscriptionTier}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{t.email}</p>
                    {t.trialEndDate && (
                      <p className="text-xs text-muted-foreground/70 mt-0.5">
                        Trial ends {format(new Date(t.trialEndDate), "MMM d, yyyy")}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
