import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingDown, TrendingUp, AlertTriangle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface FunnelResponse {
  windowDays: number;
  steps: {
    preview_email_capture: number;
    checkout_started: number;
    checkout_completed: number;
    memo_generated: number;
    memo_failed: number;
  };
  conversionRates: {
    previewToCheckout: number | null;
    checkoutToPaid: number | null;
    paidToDelivered: number | null;
  };
  revenue: {
    completedUsd: number;
    avgOrderUsd: number;
  };
  recentOrders: Array<{
    id: string;
    status: string | null;
    address: string | null;
    email: string | null;
    amountUsd: number | null;
    createdAt: string;
  }>;
}

const STEP_LABELS: Array<[keyof FunnelResponse["steps"], string, string]> = [
  ["preview_email_capture", "Preview emails captured", "Free Executive Verdict opt-ins (top of funnel)"],
  ["checkout_started", "Checkouts started", "Stripe sessions created — any status"],
  ["checkout_completed", "Checkouts paid", "$129 actually charged"],
  ["memo_generated", "Memos delivered", "Generator finished, PDF emailed"],
  ["memo_failed", "Generation failures", "Paid but delivery broke — manual hand-off needed"],
];

function rateBadge(rate: number | null) {
  if (rate === null) return <Badge variant="outline" className="text-xs text-muted-foreground">—</Badge>;
  const Icon = rate >= 5 ? TrendingUp : TrendingDown;
  const tone =
    rate >= 5 ? "border-emerald-500/40 text-emerald-700 dark:text-emerald-300" :
    rate >= 1 ? "border-amber-500/40 text-amber-700 dark:text-amber-300" :
    "border-red-500/40 text-red-700 dark:text-red-300";
  return (
    <Badge variant="outline" className={`text-xs inline-flex items-center gap-1 ${tone}`}>
      <Icon className="h-3 w-3" /> {rate.toFixed(1)}%
    </Badge>
  );
}

export function AcquisitionMemoFunnelCard() {
  const { data, isLoading, error } = useQuery<FunnelResponse>({
    queryKey: ["/api/admin/acquisition-memo-funnel"],
    refetchInterval: 60_000,
  });

  return (
    <Card data-testid="card-acquisition-memo-funnel">
      <CardHeader>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <CardTitle className="text-base">Acquisition Memo Funnel</CardTitle>
            <CardDescription>
              Top-down conversion from free verdict → $129 paid → delivered
              {data ? ` · last ${data.windowDays} days` : ""}
            </CardDescription>
          </div>
          {data && (
            <Badge variant="outline" className="text-xs" data-testid="badge-memo-revenue">
              ${data.revenue.completedUsd.toLocaleString()} revenue
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading && <p className="text-sm text-muted-foreground">Loading funnel…</p>}
        {error && <p className="text-sm text-red-600 dark:text-red-400">Failed to load funnel</p>}
        {data && (
          <div className="space-y-4">
            <div className="space-y-2" data-testid="funnel-steps">
              {STEP_LABELS.map(([key, label, hint]) => {
                const value = data.steps[key];
                const isFailRow = key === "memo_failed";
                return (
                  <div
                    key={key}
                    className={`flex items-center justify-between gap-3 px-3 py-2 rounded border ${
                      isFailRow && value > 0
                        ? "border-red-500/40 bg-red-500/5"
                        : "border-border bg-muted/20"
                    }`}
                    data-testid={`funnel-step-${key}`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium flex items-center gap-2">
                        {isFailRow && value > 0 && <AlertTriangle className="h-3 w-3 text-red-500" />}
                        {label}
                      </p>
                      <p className="text-xs text-muted-foreground">{hint}</p>
                    </div>
                    <span className="text-lg font-bold tabular-nums" data-testid={`funnel-count-${key}`}>
                      {value.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t">
              <div className="px-3 py-2 rounded border border-border bg-muted/20">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Preview → Checkout</p>
                <div className="mt-1">{rateBadge(data.conversionRates.previewToCheckout)}</div>
              </div>
              <div className="px-3 py-2 rounded border border-border bg-muted/20">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Checkout → Paid</p>
                <div className="mt-1">{rateBadge(data.conversionRates.checkoutToPaid)}</div>
              </div>
              <div className="px-3 py-2 rounded border border-border bg-muted/20">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Paid → Delivered</p>
                <div className="mt-1">{rateBadge(data.conversionRates.paidToDelivered)}</div>
              </div>
            </div>

            {data.recentOrders.length > 0 && (
              <div className="pt-2 border-t">
                <p className="text-xs font-medium text-muted-foreground mb-2">Recent orders</p>
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {data.recentOrders.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between gap-2 text-xs px-2 py-1.5 rounded hover-elevate"
                      data-testid={`row-recent-order-${o.id}`}
                    >
                      <div className="min-w-0 flex-1 truncate">
                        <span className="font-medium">{o.address || "(no address)"}</span>
                        <span className="text-muted-foreground"> · {o.email || "anon"}</span>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          o.status === "completed" ? "border-emerald-500/40 text-emerald-700 dark:text-emerald-300" :
                          o.status === "pending" ? "border-amber-500/40 text-amber-700 dark:text-amber-300" :
                          "border-red-500/40 text-red-700 dark:text-red-300"
                        }`}
                      >
                        {o.status}
                      </Badge>
                      <span className="text-muted-foreground tabular-nums whitespace-nowrap">
                        {formatDistanceToNow(new Date(o.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
