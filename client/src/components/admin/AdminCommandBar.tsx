import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";
import {
  Activity, Zap, Sparkles, TrendingUp, TrendingDown, FileText,
  Loader2, Wrench, RefreshCw, ExternalLink, History,
} from "lucide-react";
import { useState } from "react";

interface CommandBarStats {
  indexing: {
    schedulerRunning: boolean;
    lastBackfillAt: string | null;
    lastQueueProcessAt: string | null;
    queueLength: number;
    submitted24h: number;
  };
  ranks: {
    movements24h: number;
    ups: number;
    downs: number;
    topMover: { keyword: string; delta: number; position: number; previousPosition: number } | null;
  };
  perfection: {
    runs24h: number;
    postsImproved24h: number;
    totalScoreDelta24h: number;
    lastRunAt: string | null;
  };
  content: {
    published: number;
    drafts: number;
    pendingOptimizations: number;
  };
}

function formatRelative(iso: string | null | undefined): string {
  if (!iso) return "never";
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 60_000) return "just now";
  const min = Math.floor(ms / 60_000);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}

interface AdminCommandBarProps {
  /** Slug of the current page/post to enable "Perfect This Page" */
  perfectTargetId?: string;
  perfectTargetLabel?: string;
}

export default function AdminCommandBar({ perfectTargetId, perfectTargetLabel }: AdminCommandBarProps) {
  const { toast } = useToast();
  const [busy, setBusy] = useState<null | "sitemap" | "mass-index" | "perfect" | "batch-perfect">(null);

  const { data, isLoading } = useQuery<CommandBarStats>({
    queryKey: ["/api/admin/command-bar/stats"],
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

  const submitSitemap = useMutation({
    mutationFn: async () => {
      const r = await apiRequest("POST", "/api/admin/sitemap/submit", {});
      return r.json();
    },
    onSuccess: (d: any) => toast({
      title: "Sitemap submitted",
      description: d?.message || "Pinged Google + Bing search consoles",
    }),
    onError: (e: any) => toast({ title: "Sitemap submit failed", description: e?.message, variant: "destructive" }),
    onSettled: () => setBusy(null),
  });

  const massIndex = useMutation({
    mutationFn: async () => {
      const r = await apiRequest("POST", "/api/admin/indexing/mass-submit", { limit: 50 });
      return r.json();
    },
    onSuccess: (d: any) => {
      toast({ title: "Mass index queued", description: `${d?.submitted ?? 0} URLs submitted to IndexNow` });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/command-bar/stats"] });
    },
    onError: (e: any) => toast({ title: "Mass index failed", description: e?.message, variant: "destructive" }),
    onSettled: () => setBusy(null),
  });

  const perfectThis = useMutation({
    mutationFn: async () => {
      const r = await apiRequest("POST", "/api/admin/perfection/run-now", { postId: perfectTargetId });
      return r.json();
    },
    onSuccess: (d: any) => {
      const before = d?.before?.total ?? 0;
      const after = d?.after?.total ?? 0;
      const delta = after - before;
      toast({
        title: "Perfection run complete",
        description: `Score ${before} → ${after}${delta !== 0 ? ` (${delta > 0 ? "+" : ""}${delta})` : " — no changes needed"}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/command-bar/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/perfection/runs"] });
    },
    onError: (e: any) => toast({ title: "Perfect failed", description: e?.message, variant: "destructive" }),
    onSettled: () => setBusy(null),
  });

  const batchPerfect = useMutation({
    mutationFn: async () => {
      const r = await apiRequest("POST", "/api/admin/perfection/run-now", { batch: true, limit: 5 });
      return r.json();
    },
    onSuccess: (d: any) => {
      const b = d?.batch || {};
      toast({
        title: "Batch perfection complete",
        description: `${b.improved ?? 0} improved · ${b.unchanged ?? 0} unchanged · +${b.totalScoreDelta ?? 0} total score`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/command-bar/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/perfection/runs"] });
    },
    onError: (e: any) => toast({ title: "Batch failed", description: e?.message, variant: "destructive" }),
    onSettled: () => setBusy(null),
  });

  return (
    <Card className="mb-4 p-3" data-testid="admin-command-bar">
      <div className="flex flex-wrap items-center gap-3">
        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={busy !== null}
            onClick={() => { setBusy("sitemap"); submitSitemap.mutate(); }}
            data-testid="button-submit-sitemap"
          >
            {busy === "sitemap" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span className="ml-1.5">Sitemap</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy !== null}
            onClick={() => { setBusy("mass-index"); massIndex.mutate(); }}
            data-testid="button-mass-index"
          >
            {busy === "mass-index" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
            <span className="ml-1.5">Mass Index</span>
          </Button>
          {perfectTargetId ? (
            <Button
              size="sm"
              disabled={busy !== null}
              onClick={() => { setBusy("perfect"); perfectThis.mutate(); }}
              data-testid="button-perfect-this"
              title={perfectTargetLabel ? `Perfect: ${perfectTargetLabel}` : "Perfect this page"}
            >
              {busy === "perfect" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span className="ml-1.5">Perfect This Page</span>
            </Button>
          ) : (
            <Button
              size="sm"
              disabled={busy !== null}
              onClick={() => { setBusy("batch-perfect"); batchPerfect.mutate(); }}
              data-testid="button-batch-perfect"
            >
              {busy === "batch-perfect" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wrench className="w-3.5 h-3.5" />}
              <span className="ml-1.5">Perfect Top 5</span>
            </Button>
          )}
        </div>

        <div className="h-8 w-px bg-border" />

        {/* Live stats strip */}
        {isLoading || !data ? (
          <div className="flex items-center gap-3 flex-1">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-6 w-24" />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 flex-1 text-sm">
            <div className="flex items-center gap-1.5" data-testid="stat-indexing">
              <Activity className={`w-3.5 h-3.5 ${data.indexing.schedulerRunning ? "text-green-500" : "text-muted-foreground"}`} />
              <span className="text-muted-foreground">Index:</span>
              <span className="font-medium">{data.indexing.submitted24h}/24h</span>
              <span className="text-muted-foreground text-xs">· last {formatRelative(data.indexing.lastBackfillAt || data.indexing.lastQueueProcessAt)}</span>
            </div>
            <div className="flex items-center gap-1.5" data-testid="stat-ranks">
              {data.ranks.ups >= data.ranks.downs ? (
                <TrendingUp className="w-3.5 h-3.5 text-green-500" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 text-orange-500" />
              )}
              <span className="text-muted-foreground">Ranks:</span>
              <span className="text-green-500 font-medium">+{data.ranks.ups}</span>
              <span className="text-muted-foreground">·</span>
              <span className="text-orange-500 font-medium">-{data.ranks.downs}</span>
              {data.ranks.topMover && (
                <Badge variant="outline" className="text-xs ml-1" data-testid="badge-top-mover">
                  {data.ranks.topMover.keyword.slice(0, 24)} {data.ranks.topMover.delta > 0 ? "+" : ""}{data.ranks.topMover.delta}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1.5" data-testid="stat-perfection">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span className="text-muted-foreground">Perfected:</span>
              <span className="font-medium">{data.perfection.postsImproved24h}/24h</span>
              {data.perfection.totalScoreDelta24h !== 0 && (
                <span className={data.perfection.totalScoreDelta24h > 0 ? "text-green-500 text-xs" : "text-orange-500 text-xs"}>
                  ({data.perfection.totalScoreDelta24h > 0 ? "+" : ""}{data.perfection.totalScoreDelta24h} pts)
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5" data-testid="stat-content">
              <FileText className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="font-medium">{data.content.published}</span>
              <span className="text-muted-foreground text-xs">pub · {data.content.drafts} drafts</span>
            </div>
          </div>
        )}

        {/* Quick links */}
        <div className="flex items-center gap-1">
          <Button asChild size="sm" variant="ghost" data-testid="link-indexing">
            <Link href="/admin/indexing">
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="ml-1.5 hidden md:inline">Indexing</span>
            </Link>
          </Button>
          <Button asChild size="sm" variant="ghost" data-testid="link-perfection-runs">
            <Link href="/admin-perfection-runs">
              <History className="w-3.5 h-3.5" />
              <span className="ml-1.5 hidden md:inline">Runs</span>
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
