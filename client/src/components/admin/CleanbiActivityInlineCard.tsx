import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, RefreshCw, User as UserIcon, Globe, Database } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface CleanbiRun {
  id: number;
  timestamp: string;
  addressScored: string | null;
  userType: "anonymous" | "authenticated";
  userId: string | null;
  ipHashShort: string | null;
  reportType: string | null;
  grade: string | null;
  score: number | null;
  tier: string | null;
  cached: boolean;
}

interface RecentRunsResponse {
  totals: {
    runs: number;
    anonymous: number;
    authenticated: number;
    uniqueAnonymousIps: number;
    uniqueAuthenticatedUsers: number;
    cachedHits: number;
  };
  runs: CleanbiRun[];
  windowHours: number;
}

const GRADE_COLOR: Record<string, string> = {
  A: "text-emerald-500",
  B: "text-lime-500",
  C: "text-amber-500",
  D: "text-orange-500",
  F: "text-red-500",
};

function gradeColorClass(grade: string | null): string {
  if (!grade) return "text-muted-foreground";
  return GRADE_COLOR[grade.charAt(0).toUpperCase()] || "text-foreground";
}

export function CleanbiActivityInlineCard() {
  const { data, isLoading, refetch, isFetching } = useQuery<RecentRunsResponse>({
    queryKey: ["/api/cleanbi-explorer/admin/recent-runs"],
    queryFn: async () => {
      const res = await fetch("/api/cleanbi-explorer/admin/recent-runs?limit=20&hours=24", {
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Failed: ${res.status}`);
      return res.json();
    },
    refetchInterval: 30_000,
  });

  return (
    <Card data-testid="card-cleanbi-activity-inline">
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Activity className="h-4 w-4 text-[#C8A661]" />
            CLEANBI Activity (last 24h)
          </CardTitle>
          <CardDescription className="text-xs mt-1">
            Every grade run on the platform — anonymous + authenticated.
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          data-testid="button-refresh-cleanbi-activity"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stats grid */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
          <div className="rounded-md bg-muted/40 px-2 py-2">
            <div className="text-lg font-bold text-foreground" data-testid="stat-cleanbi-total-runs">
              {data?.totals.runs ?? "—"}
            </div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Runs</div>
          </div>
          <div className="rounded-md bg-muted/40 px-2 py-2">
            <div className="text-lg font-bold text-blue-500" data-testid="stat-cleanbi-anonymous">
              {data?.totals.anonymous ?? "—"}
            </div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Anon</div>
          </div>
          <div className="rounded-md bg-muted/40 px-2 py-2">
            <div className="text-lg font-bold text-emerald-500" data-testid="stat-cleanbi-authenticated">
              {data?.totals.authenticated ?? "—"}
            </div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Auth</div>
          </div>
          <div className="rounded-md bg-muted/40 px-2 py-2">
            <div className="text-lg font-bold text-foreground" data-testid="stat-cleanbi-unique-ips">
              {data?.totals.uniqueAnonymousIps ?? "—"}
            </div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Anon IPs</div>
          </div>
          <div className="rounded-md bg-muted/40 px-2 py-2">
            <div className="text-lg font-bold text-foreground" data-testid="stat-cleanbi-unique-users">
              {data?.totals.uniqueAuthenticatedUsers ?? "—"}
            </div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Users</div>
          </div>
          <div className="rounded-md bg-muted/40 px-2 py-2">
            <div className="text-lg font-bold text-muted-foreground" data-testid="stat-cleanbi-cached">
              {data?.totals.cachedHits ?? "—"}
            </div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Cached</div>
          </div>
        </div>

        {/* Runs table */}
        <div className="overflow-x-auto rounded-md border border-border/60">
          <table className="w-full text-xs">
            <thead className="bg-muted/30 text-muted-foreground">
              <tr className="text-left">
                <th className="px-3 py-2 font-medium">When</th>
                <th className="px-3 py-2 font-medium">Address</th>
                <th className="px-3 py-2 font-medium">Grade</th>
                <th className="px-3 py-2 font-medium hidden sm:table-cell">Score</th>
                <th className="px-3 py-2 font-medium">User</th>
                <th className="px-3 py-2 font-medium hidden md:table-cell">Type</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">
                    Loading recent runs…
                  </td>
                </tr>
              )}
              {!isLoading && data?.runs?.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">
                    No CLEANBI runs in the last 24 hours.
                  </td>
                </tr>
              )}
              {data?.runs?.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-border/40 hover-elevate"
                  data-testid={`row-cleanbi-run-${r.id}`}
                >
                  <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">
                    {formatDistanceToNow(new Date(r.timestamp), { addSuffix: true })}
                  </td>
                  <td className="px-3 py-2 max-w-[260px]">
                    <div className="truncate text-foreground" title={r.addressScored || ""}>
                      {r.addressScored || <span className="text-muted-foreground italic">—</span>}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    {r.grade ? (
                      <span className={`font-bold ${gradeColorClass(r.grade)}`}>{r.grade}</span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 hidden sm:table-cell tabular-nums">
                    {r.score ?? <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="px-3 py-2">
                    {r.userType === "authenticated" ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <UserIcon className="h-3 w-3" />
                        <span className="font-mono text-xs">{r.userId?.slice(0, 6) || "user"}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                        <Globe className="h-3 w-3" />
                        <span className="font-mono text-xs">{r.ipHashShort || "anon"}</span>
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 hidden md:table-cell">
                    <div className="flex items-center gap-1.5">
                      {r.reportType && (
                        <Badge variant="outline" className="text-xs py-0 px-1.5 h-4">
                          {r.reportType}
                        </Badge>
                      )}
                      {r.cached && (
                        <span className="inline-flex items-center gap-0.5 text-muted-foreground" title="Cache hit">
                          <Database className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
