import { useQuery } from "@tanstack/react-query";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, RefreshCw, AlertTriangle, DollarSign, Wrench } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

type ActivityType =
  | "cleanbi_run"
  | "memo"
  | "report_purchase"
  | "credit_purchase"
  | "addon_purchase"
  | "sba_purchase"
  | "user_signup"
  | "lead"
  | "service_guy"
  | "subscription";

interface ActivityEvent {
  id: string;
  type: ActivityType;
  timestamp: string;
  status?: string | null;
  amountUsd?: number | null;
  email?: string | null;
  userId?: string | null;
  label: string;
  detail?: string | null;
  meta?: Record<string, any>;
}

interface AllActivityResponse {
  totals: {
    byType: Record<string, number>;
    revenueCompletedUsd: number;
    revenuePendingUsd: number;
    total: number;
    windowHours: number;
  };
  events: ActivityEvent[];
}

interface ReconcileResponse {
  checked: number;
  fulfilled: number;
  expired: number;
  stillPending: number;
  errors: Array<{ table: string; id: number; error: string }>;
}

const TYPE_COLOR: Record<ActivityType, string> = {
  cleanbi_run: "border-blue-500/30 text-blue-700 dark:text-blue-300",
  memo: "border-purple-500/30 text-purple-700 dark:text-purple-300",
  report_purchase: "border-emerald-500/30 text-emerald-700 dark:text-emerald-300",
  credit_purchase: "border-emerald-500/30 text-emerald-700 dark:text-emerald-300",
  addon_purchase: "border-emerald-500/30 text-emerald-700 dark:text-emerald-300",
  sba_purchase: "border-emerald-500/30 text-emerald-700 dark:text-emerald-300",
  user_signup: "border-amber-500/30 text-amber-700 dark:text-amber-300",
  lead: "border-amber-500/30 text-amber-700 dark:text-amber-300",
  service_guy: "border-cyan-500/30 text-cyan-700 dark:text-cyan-300",
  subscription: "border-rose-500/30 text-rose-700 dark:text-rose-300",
};

function statusBadge(status?: string | null) {
  if (!status) return null;
  const tone =
    status === "completed" || status === "paid" || status === "ready" || status === "active"
      ? "border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
      : status === "pending" || status === "generating"
      ? "border-amber-500/40 text-amber-700 dark:text-amber-300"
      : status === "failed" || status === "expired" || status === "canceled"
      ? "border-red-500/40 text-red-700 dark:text-red-300"
      : "border-muted-foreground/30 text-muted-foreground";
  return (
    <Badge variant="outline" className={`text-xs uppercase tracking-wide ${tone}`}>
      {status}
    </Badge>
  );
}

export function AllActivityInlineCard() {
  const { toast } = useToast();

  const { data, isLoading, refetch, isFetching } = useQuery<AllActivityResponse>({
    queryKey: ["/api/admin/all-activity"],
    queryFn: async () => {
      const res = await fetch("/api/admin/all-activity?limit=80&hours=168", {
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Failed: ${res.status}`);
      return res.json();
    },
    refetchInterval: 30_000,
  });

  const reconcile = useMutation<ReconcileResponse>({
    mutationFn: async () => {
      const res = await fetch("/api/admin/stripe-reconcile", {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Reconcile failed: ${res.status}`);
      return res.json();
    },
    onSuccess: (r) => {
      toast({
        title: "Stripe reconcile complete",
        description: `Checked ${r.checked} pending rows — fulfilled ${r.fulfilled}, marked expired ${r.expired}, still pending ${r.stillPending}.`,
      });
      refetch();
    },
    onError: (e: any) => {
      toast({
        title: "Reconcile failed",
        description: e?.message || "Unknown error",
        variant: "destructive",
      });
    },
  });

  const events = data?.events ?? [];
  const totals = data?.totals;

  return (
    <Card data-testid="card-all-activity-inline">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3 flex-wrap">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Activity className="h-4 w-4 text-[#C8A661]" />
            All Platform Activity (last 7d)
          </CardTitle>
          <CardDescription className="text-xs mt-1">
            Every meaningful event — runs, memos, purchase attempts (any status), signups, leads, lookups, subscriptions.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => reconcile.mutate()}
            disabled={reconcile.isPending}
            data-testid="button-stripe-reconcile"
            title="Ask Stripe what really happened to every row stuck pending >1h"
          >
            <Wrench className={`h-3.5 w-3.5 mr-1.5 ${reconcile.isPending ? "animate-spin" : ""}`} />
            Reconcile Stripe
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            data-testid="button-refresh-all-activity"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {totals && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded-md border p-2">
              <div className="text-muted-foreground">Events</div>
              <div className="font-mono text-base" data-testid="text-total-events">{totals.total}</div>
            </div>
            <div className="rounded-md border p-2">
              <div className="text-muted-foreground flex items-center gap-1"><DollarSign className="h-3 w-3" />Completed</div>
              <div className="font-mono text-base text-emerald-600 dark:text-emerald-400" data-testid="text-revenue-completed">
                ${totals.revenueCompletedUsd.toFixed(0)}
              </div>
            </div>
            <div className="rounded-md border p-2">
              <div className="text-muted-foreground flex items-center gap-1"><AlertTriangle className="h-3 w-3" />Pending</div>
              <div className="font-mono text-base text-amber-600 dark:text-amber-400" data-testid="text-revenue-pending">
                ${totals.revenuePendingUsd.toFixed(0)}
              </div>
            </div>
            <div className="rounded-md border p-2">
              <div className="text-muted-foreground">Top type</div>
              <div className="font-mono text-base truncate">
                {Object.entries(totals.byType).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—"}
              </div>
            </div>
          </div>
        )}

        {isLoading && <div className="text-sm text-muted-foreground">Loading…</div>}

        {!isLoading && events.length === 0 && (
          <div className="text-sm text-muted-foreground">No activity in the last 7 days.</div>
        )}

        <div className="divide-y max-h-[480px] overflow-y-auto -mx-2">
          {events.map((e) => (
            <div
              key={e.id}
              className="px-2 py-2 flex items-start justify-between gap-3"
              data-testid={`row-activity-${e.id}`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className={`text-xs uppercase tracking-wide ${TYPE_COLOR[e.type]}`}>
                    {e.type.replace(/_/g, " ")}
                  </Badge>
                  {statusBadge(e.status)}
                  <span className="text-sm font-medium truncate">{e.label}</span>
                </div>
                {e.detail && (
                  <div className="text-xs text-muted-foreground truncate mt-0.5" title={e.detail}>
                    {e.detail}
                  </div>
                )}
                {(e.email || e.userId) && (
                  <div className="text-xs text-muted-foreground mt-0.5 truncate">
                    {e.email || `user:${e.userId}`}
                  </div>
                )}
              </div>
              <div className="text-right shrink-0">
                {typeof e.amountUsd === "number" && (
                  <div className="font-mono text-sm" data-testid={`text-amount-${e.id}`}>
                    ${e.amountUsd.toFixed(2)}
                  </div>
                )}
                <div className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(e.timestamp), { addSuffix: true })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
