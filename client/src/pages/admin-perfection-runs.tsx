import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import AdminCommandBar from "@/components/admin/AdminCommandBar";
import { SEO } from "@/components/SEO";
import { Sparkles, Undo2, ExternalLink, Loader2, AlertTriangle, Wrench } from "lucide-react";
import { useState } from "react";

interface PerfectionRun {
  id: string;
  targetType: string;
  targetId: string | null;
  targetUrl: string;
  stage: string;
  trigger: string;
  beforeScore: number | null;
  afterScore: number | null;
  changesSummary: string | null;
  status: string;
  triggeredBy: string | null;
  runAt: string;
  revertedAt: string | null;
}

interface ThinPost {
  id: string;
  slug: string;
  title: string;
  score: number;
  dateModified: string | null;
}

function formatDelta(before: number | null, after: number | null) {
  if (before === null || after === null) return "—";
  const d = after - before;
  if (d > 0) return <span className="text-green-500">+{d}</span>;
  if (d < 0) return <span className="text-orange-500">{d}</span>;
  return <span className="text-muted-foreground">0</span>;
}

function formatRelative(iso: string | null | undefined) {
  if (!iso) return "—";
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 60_000) return "just now";
  const min = Math.floor(ms / 60_000);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}

export default function AdminPerfectionRunsPage() {
  const { toast } = useToast();
  const [revertingId, setRevertingId] = useState<string | null>(null);
  const [perfectingId, setPerfectingId] = useState<string | null>(null);

  const runsQuery = useQuery<{ runs: PerfectionRun[] }>({
    queryKey: ["/api/admin/perfection/runs"],
    refetchInterval: 30_000,
  });

  const thinQuery = useQuery<{ posts: ThinPost[] }>({
    queryKey: ["/api/admin/perfection/thin-posts"],
    refetchInterval: 60_000,
  });

  const revert = useMutation({
    mutationFn: async (id: string) => {
      const r = await apiRequest("POST", `/api/admin/perfection/revert/${id}`, {});
      return r.json();
    },
    onSuccess: () => {
      toast({ title: "Reverted", description: "Post restored to pre-run snapshot" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/perfection/runs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/command-bar/stats"] });
    },
    onError: (e: any) => toast({ title: "Revert failed", description: e?.message, variant: "destructive" }),
    onSettled: () => setRevertingId(null),
  });

  const perfectOne = useMutation({
    mutationFn: async (postId: string) => {
      const r = await apiRequest("POST", "/api/admin/perfection/run-now", { postId });
      return r.json();
    },
    onSuccess: (d: any) => {
      const delta = (d?.after?.total ?? 0) - (d?.before?.total ?? 0);
      toast({ title: "Perfected", description: `Score ${d?.before?.total} → ${d?.after?.total} (${delta >= 0 ? "+" : ""}${delta})` });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/perfection/runs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/perfection/thin-posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/command-bar/stats"] });
    },
    onError: (e: any) => toast({ title: "Perfect failed", description: e?.message, variant: "destructive" }),
    onSettled: () => setPerfectingId(null),
  });

  return (
    <>
      <SEO title="Perfection Engine Runs — Admin" description="History and controls for the WashBizHub Perfection Engine v2." canonicalUrl="/admin-perfection-runs" />
      <div className="container mx-auto p-4 max-w-7xl">
        <div className="mb-4">
          <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-page-title">
            <Sparkles className="w-6 h-6 text-primary" /> Perfection Engine v2
          </h1>
          <p className="text-muted-foreground text-sm">Body rewrites · EEAT/AEO/SEO scoring · revertable run history</p>
        </div>

        <AdminCommandBar />

        <Tabs defaultValue="runs" className="mt-2">
          <TabsList>
            <TabsTrigger value="runs" data-testid="tab-runs">Recent Runs</TabsTrigger>
            <TabsTrigger value="thin" data-testid="tab-thin">Thin Posts ({thinQuery.data?.posts?.length ?? "…"})</TabsTrigger>
          </TabsList>

          <TabsContent value="runs" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Perfection Runs</CardTitle>
                <CardDescription>Each run captures a before/after snapshot and is fully revertable.</CardDescription>
              </CardHeader>
              <CardContent>
                {runsQuery.isLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-full" />)}
                  </div>
                ) : !runsQuery.data?.runs?.length ? (
                  <div className="text-sm text-muted-foreground py-8 text-center" data-testid="text-empty-runs">
                    No perfection runs yet. Click "Perfect Top 5" in the bar above to start.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>When</TableHead>
                          <TableHead>Target</TableHead>
                          <TableHead>Stage</TableHead>
                          <TableHead>Trigger</TableHead>
                          <TableHead className="text-center">Score Δ</TableHead>
                          <TableHead>Summary</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {runsQuery.data.runs.map(r => (
                          <TableRow key={r.id} data-testid={`row-run-${r.id}`}>
                            <TableCell className="text-xs whitespace-nowrap">{formatRelative(r.runAt)}</TableCell>
                            <TableCell className="max-w-xs truncate">
                              <a href={r.targetUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                                {r.targetUrl.replace(/^https?:\/\/[^/]+/, "")}
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </TableCell>
                            <TableCell><Badge variant="outline" className="text-xs">{r.stage}</Badge></TableCell>
                            <TableCell><Badge variant="secondary" className="text-xs">{r.trigger}</Badge></TableCell>
                            <TableCell className="text-center font-mono text-sm">
                              {r.beforeScore ?? "—"} → {r.afterScore ?? "—"} {formatDelta(r.beforeScore, r.afterScore)}
                            </TableCell>
                            <TableCell className="max-w-md text-xs text-muted-foreground truncate" title={r.changesSummary || ""}>
                              {r.changesSummary || "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              {r.status === "reverted" ? (
                                <Badge variant="outline" className="text-xs">reverted</Badge>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={revertingId === r.id}
                                  onClick={() => { setRevertingId(r.id); revert.mutate(r.id); }}
                                  data-testid={`button-revert-${r.id}`}
                                >
                                  {revertingId === r.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Undo2 className="w-3.5 h-3.5" />}
                                  <span className="ml-1.5">Revert</span>
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="thin" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-500" /> Posts below 70/100
                </CardTitle>
                <CardDescription>Detected by the real EEAT/AEO/SEO/Technical scorer.</CardDescription>
              </CardHeader>
              <CardContent>
                {thinQuery.isLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-full" />)}
                  </div>
                ) : !thinQuery.data?.posts?.length ? (
                  <div className="text-sm text-muted-foreground py-8 text-center">All posts scoring ≥ 70. Excellent.</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead className="text-center">Score</TableHead>
                        <TableHead>Modified</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {thinQuery.data.posts.map(p => (
                        <TableRow key={p.id} data-testid={`row-thin-${p.id}`}>
                          <TableCell className="max-w-md">
                            <a href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                              {p.title}
                            </a>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant={p.score < 50 ? "destructive" : "secondary"} className="font-mono">{p.score}</Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{formatRelative(p.dateModified)}</TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              disabled={perfectingId === p.id}
                              onClick={() => { setPerfectingId(p.id); perfectOne.mutate(p.id); }}
                              data-testid={`button-perfect-${p.id}`}
                            >
                              {perfectingId === p.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wrench className="w-3.5 h-3.5" />}
                              <span className="ml-1.5">Perfect</span>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
