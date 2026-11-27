import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  ArrowLeft, Clock, AlertTriangle, CheckCircle2, XCircle, Users,
  Download, Activity, Flame, Snowflake,
} from "lucide-react";

interface ActivityCounts {
  cleanbi: number;
  serviceGuy: number;
  memos: number;
  simulator: number;
  equipmentVault: number;
  listingsSaved: number;
  listingsViewed: number;
  total: number;
  lastActiveAt: string | null;
}

interface TrialUser {
  id: string | null;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  subscriptionTier: string | null;
  stripeSubscriptionId: string | null;
  trialEndDate: string | null;
  createdAt: string | null;
  daysLeft: number;
  status: "active" | "expiring" | "expired";
  source?: string;
  activity?: ActivityCounts | null;
}

interface TrialsResponse {
  summary: {
    total: number;
    active: number;
    expiring: number;
    expired: number;
    converted: number;
    engaged: number;
    idle: number;
  };
  trials: TrialUser[];
}

interface TimelineEvent {
  kind: string;
  ts: string;
  detail: string | null;
  sub: string | null;
}

interface ActivityResponse {
  user: { email: string | null; firstName: string | null; lastName: string | null; subscriptionTier: string | null };
  events: TimelineEvent[];
  totalEvents: number;
}

type SortKey = "endsSoon" | "mostActive" | "leastActive" | "newest";

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function StatusBadge({ status, daysLeft }: { status: TrialUser["status"]; daysLeft: number }) {
  if (status === "active") {
    return <Badge variant="secondary" data-testid="badge-status-active">Active · {daysLeft}d</Badge>;
  }
  if (status === "expiring") {
    return <Badge className="bg-amber-500 text-white" data-testid="badge-status-expiring">Expiring · {daysLeft}d</Badge>;
  }
  return <Badge variant="outline" data-testid="badge-status-expired">Expired</Badge>;
}

function HeatBadge({ total }: { total: number }) {
  if (total === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Snowflake className="h-3 w-3" /> Idle
      </span>
    );
  }
  if (total >= 10) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 dark:text-orange-400">
        <Flame className="h-3 w-3" /> Hot · {total}
      </span>
    );
  }
  if (total >= 3) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
        <Activity className="h-3 w-3" /> Active · {total}
      </span>
    );
  }
  return <span className="text-xs text-muted-foreground">{total} action{total === 1 ? "" : "s"}</span>;
}

function StatCard({ icon: Icon, label, value, hint }: { icon: any; label: string; value: number | string; hint?: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 mb-2">
          <Icon className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</span>
        </div>
        <div className="text-3xl font-bold tabular-nums" data-testid={`stat-${label.toLowerCase().replace(/\s+/g, "-")}`}>{value}</div>
        {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
      </CardContent>
    </Card>
  );
}

function ActivityDetail({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { data, isLoading, error } = useQuery<ActivityResponse>({
    queryKey: ["/api/admin/dashboard/trials", userId, "activity"],
    queryFn: async () => {
      const res = await fetch(`/api/admin/dashboard/trials/${userId}/activity`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load activity");
      return res.json();
    },
  });

  return (
    <Sheet open onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle data-testid="heading-activity-detail">
            {data?.user.email || "Activity timeline"}
          </SheetTitle>
        </SheetHeader>
        <div className="mt-6">
          {isLoading && (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
            </div>
          )}
          {error && <p className="text-sm text-destructive">Could not load activity.</p>}
          {data && data.events.length === 0 && (
            <div className="py-12 text-center text-sm text-muted-foreground" data-testid="text-empty-timeline">
              No activity yet. This is a tire-kicker — consider a check-in email.
            </div>
          )}
          {data && data.events.length > 0 && (
            <ol className="space-y-3" data-testid="list-timeline">
              {data.events.map((ev, i) => (
                <li key={i} className="border-l-2 border-muted pl-3 py-1" data-testid={`event-${i}`}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-semibold uppercase tracking-wider text-foreground">{ev.kind}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">{fmtDateTime(ev.ts)}</span>
                  </div>
                  {ev.detail && <p className="text-sm mt-0.5 break-words">{ev.detail}</p>}
                  {ev.sub && <p className="text-xs text-muted-foreground mt-0.5">{ev.sub}</p>}
                </li>
              ))}
            </ol>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function AdminTrialsPage() {
  const [sortKey, setSortKey] = useState<SortKey>("endsSoon");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery<TrialsResponse>({
    queryKey: ["/api/admin/dashboard/trials"],
  });

  const sorted = useMemo(() => {
    if (!data?.trials) return [];
    const rows = [...data.trials];
    rows.sort((a, b) => {
      if (sortKey === "mostActive") return (b.activity?.total || 0) - (a.activity?.total || 0);
      if (sortKey === "leastActive") return (a.activity?.total || 0) - (b.activity?.total || 0);
      if (sortKey === "newest") {
        const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bt - at;
      }
      // endsSoon (default): active/expiring first by daysLeft asc, expired last
      const sw = (s: string) => (s === "expired" ? 1 : 0);
      const d = sw(a.status) - sw(b.status);
      if (d !== 0) return d;
      return a.daysLeft - b.daysLeft;
    });
    return rows;
  }, [data, sortKey]);

  return (
    <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="mb-6 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <Link href="/admin">
            <Button variant="ghost" size="sm" className="mb-2" data-testid="link-back-admin">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back to Admin
            </Button>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold" data-testid="heading-trials">Free Trial Subscribers</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Active and recently expired trials with what they've actually done. Click any row for the full timeline.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" data-testid="button-export-csv">
          <a href="/api/admin/dashboard/trials.csv">
            <Download className="h-4 w-4 mr-1.5" /> Export CSV
          </a>
        </Button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      )}

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-sm text-destructive">Could not load trials. Try refreshing the page.</p>
          </CardContent>
        </Card>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
            <StatCard icon={Users} label="Total" value={data.summary.total} hint="Last 14 days" />
            <StatCard icon={Clock} label="Active" value={data.summary.active} hint="Currently on trial" />
            <StatCard icon={AlertTriangle} label="Expiring" value={data.summary.expiring} hint="≤ 3 days left" />
            <StatCard icon={Flame} label="Engaged" value={data.summary.engaged} hint="3+ actions" />
            <StatCard icon={Snowflake} label="Idle" value={data.summary.idle} hint="0 actions — at risk" />
            <StatCard icon={CheckCircle2} label="Converted" value={data.summary.converted} hint="Expired w/ paid sub" />
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap space-y-0">
              <CardTitle className="text-base">Subscribers</CardTitle>
              <div className="flex items-center gap-1.5 flex-wrap">
                {([
                  { k: "endsSoon", label: "Ends soon" },
                  { k: "mostActive", label: "Most active" },
                  { k: "leastActive", label: "Least active" },
                  { k: "newest", label: "Newest" },
                ] as { k: SortKey; label: string }[]).map(({ k, label }) => (
                  <Button
                    key={k}
                    size="sm"
                    variant={sortKey === k ? "default" : "outline"}
                    onClick={() => setSortKey(k)}
                    data-testid={`sort-${k}`}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              {sorted.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No trial subscribers in the last 14 days yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm" data-testid="table-trials">
                    <thead>
                      <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                        <th className="py-3 pr-4 font-medium">Email</th>
                        <th className="py-3 pr-4 font-medium">Tier</th>
                        <th className="py-3 pr-4 font-medium">Status</th>
                        <th className="py-3 pr-4 font-medium">Activity</th>
                        <th className="py-3 pr-4 font-medium" title="CLEANBI runs">CB</th>
                        <th className="py-3 pr-4 font-medium" title="Service Guy lookups">SG</th>
                        <th className="py-3 pr-4 font-medium" title="Deal Simulator runs">Sim</th>
                        <th className="py-3 pr-4 font-medium" title="Acquisition Memos">Memo</th>
                        <th className="py-3 pr-4 font-medium" title="Equipment Vault">Eq</th>
                        <th className="py-3 pr-4 font-medium" title="Listings saved/viewed">List</th>
                        <th className="py-3 pr-4 font-medium">Last Active</th>
                        <th className="py-3 pr-4 font-medium">Trial Ends</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sorted.map((u, i) => {
                        const a = u.activity;
                        const rowKey = u.id || `unlinked-${u.stripeSubscriptionId || i}`;
                        const clickable = !!u.id;
                        return (
                          <tr
                            key={rowKey}
                            className={`border-b last:border-0 ${clickable ? "hover-elevate cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring" : ""}`}
                            onClick={() => { if (clickable) setSelectedUserId(u.id!); }}
                            onKeyDown={(e) => {
                              if (!clickable) return;
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                setSelectedUserId(u.id!);
                              }
                            }}
                            tabIndex={clickable ? 0 : -1}
                            role={clickable ? "button" : undefined}
                            aria-label={clickable ? `View activity timeline for ${u.email || "user"}` : undefined}
                            data-testid={`row-trial-${rowKey}`}
                          >
                            <td className="py-3 pr-4 font-medium" data-testid={`text-email-${rowKey}`}>
                              {u.email || "—"}
                              {u.source === "stripe-unlinked" && (
                                <span className="ml-1.5 text-[10px] text-muted-foreground">(stripe-only)</span>
                              )}
                            </td>
                            <td className="py-3 pr-4">
                              {u.subscriptionTier ? <Badge variant="outline">{u.subscriptionTier}</Badge> : <span className="text-muted-foreground">—</span>}
                            </td>
                            <td className="py-3 pr-4"><StatusBadge status={u.status} daysLeft={u.daysLeft} /></td>
                            <td className="py-3 pr-4">{a ? <HeatBadge total={a.total} /> : <span className="text-xs text-muted-foreground">n/a</span>}</td>
                            <td className="py-3 pr-4 tabular-nums text-muted-foreground">{a?.cleanbi ?? "—"}</td>
                            <td className="py-3 pr-4 tabular-nums text-muted-foreground">{a?.serviceGuy ?? "—"}</td>
                            <td className="py-3 pr-4 tabular-nums text-muted-foreground">{a?.simulator ?? "—"}</td>
                            <td className="py-3 pr-4 tabular-nums text-muted-foreground">{a?.memos ?? "—"}</td>
                            <td className="py-3 pr-4 tabular-nums text-muted-foreground">{a?.equipmentVault ?? "—"}</td>
                            <td className="py-3 pr-4 tabular-nums text-muted-foreground">{a ? (a.listingsSaved + a.listingsViewed) : "—"}</td>
                            <td className="py-3 pr-4 tabular-nums text-muted-foreground text-xs">
                              {a?.lastActiveAt ? fmtDateTime(a.lastActiveAt) : <XCircle className="h-3.5 w-3.5 inline" />}
                            </td>
                            <td className="py-3 pr-4 tabular-nums">{fmtDate(u.trialEndDate)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {selectedUserId && (
        <ActivityDetail userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
      )}
    </div>
  );
}
