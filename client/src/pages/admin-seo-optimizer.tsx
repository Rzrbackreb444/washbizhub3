import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  TrendingUp, TrendingDown, Target, Search, RefreshCw,
  CheckCircle, XCircle, AlertTriangle, ArrowUp, ArrowDown,
  Minus, BarChart3, Globe, Zap, Clock, Award, Eye,
  ChevronDown, ChevronUp, Loader2, Send, FileText,
  Shield, Activity, Map, ExternalLink, Copy,
} from "lucide-react";

const NAVY = "#09152B";
const GOLD = "#C8A661";
const TEAL = "#2BB5B2";

interface OptimizerDashboard {
  lastRun: string | null;
  isRunning: boolean;
  totalKeywordsTracked: number;
  keywordsInTop3: number;
  keywordsInTop10: number;
  keywordsInTop20: number;
  keywordsNotRanking: number;
  avgPosition: number;
  pendingSuggestions: number;
  appliedSuggestions: number;
  recentChanges: Array<{
    keyword: string;
    pageUrl: string;
    oldPosition: number | null;
    newPosition: number | null;
    change: number;
    direction: "up" | "down" | "new" | "lost" | "stable";
  }>;
  keywordBreakdown: Array<{
    keyword: string;
    pageUrl: string;
    position: number | null;
    previousPosition: number | null;
    change: number;
    priority: string;
    featuredSnippet: boolean;
    lastChecked: string;
  }>;
  suggestions: Array<{
    id: string;
    pageUrl: string;
    keyword: string;
    currentPosition: number | null;
    reason: string;
    suggestedTitle: string | null;
    suggestedDescription: string | null;
    priority: string;
    status: string;
    createdAt: string;
  }>;
}

interface FreshnessData {
  pages: Array<{ title: string; path: string; lastModified: string; daysStale: number; freshness: "fresh" | "aging" | "stale" }>;
  summary: { total: number; fresh: number; aging: number; stale: number };
}

interface SitemapHealth {
  totalSitemaps: number;
  totalUrls: number;
  sitemapIndexUrl: string;
  lastGenerated: string;
  robotsTxt: string;
  sitemaps: Array<{ name: string; path: string; estimatedUrls: number }>;
  health: string;
}

interface AuditSummary {
  totalPagesAudited: number;
  passing: number;
  failing: number;
  lastAuditTime: string;
  checks: Record<string, { pass: number; fail: number; label: string }>;
}

interface IndexLogEntry {
  url: string;
  engine: string;
  status: string;
  timestamp: string;
}

function PositionBadge({ position }: { position: number | null }) {
  if (position === null) return <Badge className="bg-red-900/30 text-red-400 border-red-800/40 no-default-active-elevate">Not Ranking</Badge>;
  if (position <= 3) return <Badge className="bg-emerald-900/30 text-emerald-400 border-emerald-800/40 no-default-active-elevate">#{position}</Badge>;
  if (position <= 10) return <Badge className="bg-teal-900/30 text-teal-400 border-teal-800/40 no-default-active-elevate">#{position}</Badge>;
  if (position <= 20) return <Badge className="bg-amber-900/30 text-amber-400 border-amber-800/40 no-default-active-elevate">#{position}</Badge>;
  return <Badge className="bg-orange-900/30 text-orange-400 border-orange-800/40 no-default-active-elevate">#{position}</Badge>;
}

function ChangeBadge({ change, direction }: { change: number; direction: string }) {
  if (direction === "new") return <span className="flex items-center gap-1 text-emerald-400 text-xs font-semibold"><Zap className="w-3 h-3" /> New</span>;
  if (direction === "lost") return <span className="flex items-center gap-1 text-red-400 text-xs font-semibold"><XCircle className="w-3 h-3" /> Lost</span>;
  if (change > 0) return <span className="flex items-center gap-1 text-emerald-400 text-xs font-semibold"><ArrowUp className="w-3 h-3" /> +{change}</span>;
  if (change < 0) return <span className="flex items-center gap-1 text-red-400 text-xs font-semibold"><ArrowDown className="w-3 h-3" /> {change}</span>;
  return <span className="flex items-center gap-1 text-white/40 text-xs"><Minus className="w-3 h-3" /> 0</span>;
}

function PriorityBadge({ priority }: { priority: string }) {
  const colors: Record<string, string> = {
    high: "bg-red-900/30 text-red-300 border-red-800/30",
    medium: "bg-amber-900/30 text-amber-300 border-amber-800/30",
    low: "bg-blue-900/30 text-blue-300 border-blue-800/30",
  };
  return <Badge className={`${colors[priority] || colors.medium} text-xs no-default-active-elevate`}>{priority}</Badge>;
}

function FreshnessDot({ freshness }: { freshness: string }) {
  const c = freshness === "fresh" ? "bg-emerald-400" : freshness === "aging" ? "bg-amber-400" : "bg-red-400";
  return <span className={`inline-block w-2.5 h-2.5 rounded-full ${c}`} />;
}

function OverviewTab({ dashboard: d, onRunScan, onReindexAll, scanPending, reindexPending }: {
  dashboard: OptimizerDashboard | undefined;
  onRunScan: () => void;
  onReindexAll: () => void;
  scanPending: boolean;
  reindexPending: boolean;
}) {
  const changes = d?.recentChanges ?? [];
  const kpiCards = [
    { label: "Keywords Tracked", value: d?.totalKeywordsTracked ?? 0, icon: Target, color: "white" },
    { label: "Top 3", value: d?.keywordsInTop3 ?? 0, icon: Award, color: "#22C55E" },
    { label: "Top 10", value: d?.keywordsInTop10 ?? 0, icon: TrendingUp, color: TEAL },
    { label: "Top 20", value: d?.keywordsInTop20 ?? 0, icon: BarChart3, color: GOLD },
    { label: "Not Ranking", value: d?.keywordsNotRanking ?? 0, icon: AlertTriangle, color: "#EF4444" },
    { label: "Avg Position", value: d?.avgPosition ?? "—", icon: Globe, color: "white" },
    { label: "Pending Fixes", value: d?.pendingSuggestions ?? 0, icon: Eye, color: GOLD },
    { label: "Applied", value: d?.appliedSuggestions ?? 0, icon: CheckCircle, color: "#22C55E" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpiCards.map((stat, i) => (
          <Card key={i} className="bg-white/[0.04] border-white/10">
            <CardContent className="p-4 text-center">
              <stat.icon className="w-5 h-5 mx-auto mb-2" style={{ color: stat.color }} />
              <div className="text-2xl font-bold" style={{ color: stat.color }} data-testid={`stat-${stat.label.toLowerCase().replace(/\s/g, "-")}`}>
                {stat.value}
              </div>
              <div className="text-xs text-white/50 mt-1">{stat.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <Button onClick={onRunScan} disabled={scanPending || d?.isRunning} style={{ background: TEAL, color: "#fff" }} data-testid="button-run-scan">
          {scanPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
          Run Full Rank Scan
        </Button>
        <Button onClick={onReindexAll} disabled={reindexPending} variant="outline" className="border-white/20 text-white" data-testid="button-reindex-all-overview">
          {reindexPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Zap className="w-4 h-4 mr-2" />}
          Reindex Entire Site
        </Button>
        <span className="text-xs text-white/40">
          {d?.lastRun ? `Last scan: ${new Date(d.lastRun).toLocaleString()}` : "No scans yet"}
          {d?.isRunning && <span className="ml-2 text-teal-400 font-semibold">Scanning...</span>}
        </span>
      </div>

      {changes.length > 0 && (
        <Card className="bg-white/[0.04] border-white/10">
          <CardContent className="p-5">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-2" style={{ color: GOLD }}>
              <Activity className="w-4 h-4" /> Recent Position Changes
            </h3>
            <div className="space-y-1.5">
              {changes.slice(0, 10).map((c, i) => (
                <div key={i} className="flex items-center justify-between gap-3 py-1.5 px-3 rounded bg-white/[0.03] flex-wrap">
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-white">{c.keyword}</span>
                    <span className="text-xs text-white/40 ml-2">{c.pageUrl}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-white/40">
                      {c.oldPosition ? `#${c.oldPosition}` : "—"} → {c.newPosition ? `#${c.newPosition}` : "—"}
                    </span>
                    <ChangeBadge change={c.change} direction={c.direction} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="bg-white/[0.04] border-white/10">
        <CardContent className="p-5">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2" style={{ color: GOLD }}>
            <Clock className="w-4 h-4" /> How the Auto-Optimizer Works
          </h3>
          <div className="grid sm:grid-cols-4 gap-4 text-sm text-white/60">
            <div>
              <p className="font-semibold text-white/80 mb-1">Weekly Rank Scan</p>
              <p>Checks {d?.totalKeywordsTracked ?? 35} keywords against Google SERP. Tracks positions and featured snippets.</p>
            </div>
            <div>
              <p className="font-semibold text-white/80 mb-1">Drop Detection</p>
              <p>Flags keywords dropping 3+ positions or falling off page 1 with severity-based alerts.</p>
            </div>
            <div>
              <p className="font-semibold text-white/80 mb-1">Smart Suggestions</p>
              <p>Generates title/description optimizations based on rank position and keyword priority.</p>
            </div>
            <div>
              <p className="font-semibold text-white/80 mb-1">Instant Re-Index</p>
              <p>Applying a suggestion pings Google + Bing via IndexNow + Google Indexing API.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function RankTrackerTab({ keywords, showAll, setShowAll, priorityFilter, setPriorityFilter }: {
  keywords: OptimizerDashboard["keywordBreakdown"];
  showAll: boolean;
  setShowAll: (v: boolean) => void;
  priorityFilter: string;
  setPriorityFilter: (v: string) => void;
}) {
  const filtered = priorityFilter === "all" ? keywords : keywords.filter(k => k.priority === priorityFilter);
  const display = showAll ? filtered : filtered.slice(0, 20);

  return (
    <Card className="bg-white/[0.04] border-white/10">
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <h3 className="text-sm font-bold flex items-center gap-2" style={{ color: GOLD }}>
            <Search className="w-4 h-4" /> Keyword Rankings ({filtered.length})
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            {["all", "high", "medium", "low"].map(p => (
              <Button
                key={p}
                size="sm"
                variant={priorityFilter === p ? "default" : "ghost"}
                onClick={() => setPriorityFilter(p)}
                className={priorityFilter === p ? "" : "text-white/50"}
                data-testid={`filter-priority-${p}`}
              >
                {p === "all" ? "All" : p.charAt(0).toUpperCase() + p.slice(1)}
              </Button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-white/40 text-xs border-b border-white/10">
                <th className="text-left py-2 pr-4">Keyword</th>
                <th className="text-left py-2 pr-4">Page</th>
                <th className="text-center py-2 px-2">Position</th>
                <th className="text-center py-2 px-2">Change</th>
                <th className="text-center py-2 px-2">Priority</th>
                <th className="text-center py-2 px-2">Snippet</th>
                <th className="text-right py-2">Checked</th>
              </tr>
            </thead>
            <tbody>
              {display.map((kw, i) => (
                <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02]" data-testid={`row-keyword-${i}`}>
                  <td className="py-2.5 pr-4 font-medium text-white">{kw.keyword}</td>
                  <td className="py-2.5 pr-4 text-white/50 text-xs max-w-[180px] truncate">{kw.pageUrl}</td>
                  <td className="py-2.5 px-2 text-center"><PositionBadge position={kw.position} /></td>
                  <td className="py-2.5 px-2 text-center"><ChangeBadge change={kw.change} direction={kw.change > 0 ? "up" : kw.change < 0 ? "down" : "stable"} /></td>
                  <td className="py-2.5 px-2 text-center"><PriorityBadge priority={kw.priority} /></td>
                  <td className="py-2.5 px-2 text-center">
                    {kw.featuredSnippet ? <CheckCircle className="w-4 h-4 text-emerald-400 mx-auto" /> : <span className="text-white/20">—</span>}
                  </td>
                  <td className="py-2.5 text-right text-white/30 text-xs">
                    {kw.lastChecked !== "never" ? new Date(kw.lastChecked).toLocaleDateString() : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length > 20 && (
          <Button variant="ghost" size="sm" onClick={() => setShowAll(!showAll)} className="text-white/60 mt-3 w-full" data-testid="button-toggle-all-keywords">
            {showAll ? <ChevronUp className="w-4 h-4 mr-1" /> : <ChevronDown className="w-4 h-4 mr-1" />}
            {showAll ? "Show Less" : `Show All ${filtered.length}`}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function IndexingTab() {
  const { toast } = useToast();
  const [singleUrl, setSingleUrl] = useState("");
  const [bulkUrls, setBulkUrls] = useState("");

  const { data: indexLog } = useQuery<IndexLogEntry[]>({ queryKey: ["/api/optimizer/indexing-log"] });
  const { data: sitemapHealth } = useQuery<SitemapHealth>({ queryKey: ["/api/optimizer/sitemap-health"] });
  const queryClient = useQueryClient();

  const submitSingle = useMutation({
    mutationFn: () => apiRequest("POST", "/api/optimizer/submit-single-url", { url: singleUrl }),
    onSuccess: () => {
      toast({ title: "URL submitted for indexing" });
      setSingleUrl("");
      queryClient.invalidateQueries({ queryKey: ["/api/optimizer/indexing-log"] });
    },
    onError: () => toast({ title: "Failed to submit URL", variant: "destructive" }),
  });

  const submitBulk = useMutation({
    mutationFn: () => {
      const urls = bulkUrls.split("\n").map(u => u.trim()).filter(Boolean);
      return apiRequest("POST", "/api/optimizer/submit-urls", { urls });
    },
    onSuccess: () => {
      toast({ title: "Bulk URLs submitted for indexing" });
      setBulkUrls("");
      queryClient.invalidateQueries({ queryKey: ["/api/optimizer/indexing-log"] });
    },
    onError: () => toast({ title: "Failed to submit URLs", variant: "destructive" }),
  });

  const reindexAll = useMutation({
    mutationFn: () => apiRequest("POST", "/api/optimizer/reindex-all"),
    onSuccess: () => {
      toast({ title: "Full site reindex started" });
      queryClient.invalidateQueries({ queryKey: ["/api/optimizer/indexing-log"] });
    },
    onError: () => toast({ title: "Failed to start reindex", variant: "destructive" }),
  });

  return (
    <div className="space-y-6">
      <Card className="bg-white/[0.04] border-white/10 border-2" style={{ borderColor: `${GOLD}40` }}>
        <CardContent className="p-5">
          <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2" style={{ color: GOLD }}>
                <Zap className="w-4 h-4" /> Full Site Reindex
              </h3>
              <p className="text-xs text-white/40 mt-1">Submit all pages, blogs, listings, and error codes to Google + Bing + Yandex</p>
            </div>
            <Button onClick={() => reindexAll.mutate()} disabled={reindexAll.isPending} style={{ background: GOLD, color: NAVY }} data-testid="button-reindex-everything">
              {reindexAll.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Zap className="w-4 h-4 mr-2" />}
              Index Everything Now
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="bg-white/[0.04] border-white/10">
          <CardContent className="p-5">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-2" style={{ color: GOLD }}>
              <Send className="w-4 h-4" /> Submit Single URL
            </h3>
            <div className="flex gap-2">
              <Input
                value={singleUrl}
                onChange={e => setSingleUrl(e.target.value)}
                placeholder="/blog/my-new-post"
                className="bg-white/5 border-white/15 text-white placeholder:text-white/30"
                data-testid="input-single-url"
              />
              <Button onClick={() => submitSingle.mutate()} disabled={submitSingle.isPending || !singleUrl.trim()} style={{ background: TEAL, color: "#fff" }} data-testid="button-submit-single">
                {submitSingle.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/[0.04] border-white/10">
          <CardContent className="p-5">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-2" style={{ color: GOLD }}>
              <FileText className="w-4 h-4" /> Bulk Submit URLs
            </h3>
            <Textarea
              value={bulkUrls}
              onChange={e => setBulkUrls(e.target.value)}
              placeholder={"/blog/post-1\n/blog/post-2\n/listing/123"}
              rows={4}
              className="bg-white/5 border-white/15 text-white placeholder:text-white/30 mb-2 text-xs"
              data-testid="textarea-bulk-urls"
            />
            <Button onClick={() => submitBulk.mutate()} disabled={submitBulk.isPending || !bulkUrls.trim()} size="sm" style={{ background: TEAL, color: "#fff" }} data-testid="button-submit-bulk">
              {submitBulk.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Send className="w-4 h-4 mr-1" />}
              Submit {bulkUrls.split("\n").filter(l => l.trim()).length} URLs
            </Button>
          </CardContent>
        </Card>
      </div>

      {sitemapHealth && (
        <Card className="bg-white/[0.04] border-white/10">
          <CardContent className="p-5">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-2" style={{ color: GOLD }}>
              <Map className="w-4 h-4" /> Sitemap Health
            </h3>
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="text-center p-3 rounded bg-white/[0.03]">
                <div className="text-xl font-bold text-white" data-testid="stat-total-sitemaps">{sitemapHealth.totalSitemaps}</div>
                <div className="text-xs text-white/50">Sitemaps</div>
              </div>
              <div className="text-center p-3 rounded bg-white/[0.03]">
                <div className="text-xl font-bold text-white" data-testid="stat-total-urls">{sitemapHealth.totalUrls.toLocaleString()}</div>
                <div className="text-xs text-white/50">Total URLs</div>
              </div>
              <div className="text-center p-3 rounded bg-white/[0.03]">
                <div className="text-xl font-bold text-emerald-400" data-testid="stat-sitemap-health">{sitemapHealth.health}</div>
                <div className="text-xs text-white/50">Status</div>
              </div>
            </div>
            <div className="space-y-1.5">
              {sitemapHealth.sitemaps.map((sm, i) => (
                <div key={i} className="flex items-center justify-between py-1.5 px-3 rounded bg-white/[0.02] text-sm">
                  <div className="flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-white/30" />
                    <span className="text-white/80">{sm.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-white/40 text-xs">{sm.estimatedUrls.toLocaleString()} URLs</span>
                    <a href={`https://washbizhub.com${sm.path}`} target="_blank" rel="noopener noreferrer" className="text-teal-400/60 hover:text-teal-400">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4 mt-3 pt-3 border-t border-white/10 text-xs text-white/40">
              <a href={sitemapHealth.sitemapIndexUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-teal-400" data-testid="link-sitemap-index">
                <Globe className="w-3 h-3" /> sitemap_index.xml
              </a>
              <a href={sitemapHealth.robotsTxt} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-teal-400" data-testid="link-robots-txt">
                <Shield className="w-3 h-3" /> robots.txt
              </a>
            </div>
          </CardContent>
        </Card>
      )}

      {indexLog && indexLog.length > 0 && (
        <Card className="bg-white/[0.04] border-white/10">
          <CardContent className="p-5">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-2" style={{ color: GOLD }}>
              <Clock className="w-4 h-4" /> Recent Submissions ({indexLog.length})
            </h3>
            <div className="space-y-1 max-h-[300px] overflow-y-auto">
              {indexLog.slice(0, 30).map((entry, i) => (
                <div key={i} className="flex items-center justify-between py-1.5 px-3 rounded bg-white/[0.02] text-xs flex-wrap gap-1">
                  <span className="text-white/70 font-mono truncate max-w-[300px]">{entry.url}</span>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-teal-900/30 text-teal-400 border-teal-800/40 text-[9px] no-default-active-elevate">{entry.engine}</Badge>
                    <span className="text-white/30">{new Date(entry.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function FreshnessTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<FreshnessData>({ queryKey: ["/api/optimizer/content-freshness"] });

  const submitSingle = useMutation({
    mutationFn: (url: string) => apiRequest("POST", "/api/optimizer/submit-single-url", { url }),
    onSuccess: () => {
      toast({ title: "Page submitted for reindexing" });
      queryClient.invalidateQueries({ queryKey: ["/api/optimizer/indexing-log"] });
    },
  });

  const refreshStale = useMutation({
    mutationFn: () => {
      const staleUrls = data?.pages.filter(p => p.freshness === "stale").map(p => p.path) || [];
      return apiRequest("POST", "/api/optimizer/submit-urls", { urls: staleUrls.slice(0, 100) });
    },
    onSuccess: () => {
      toast({ title: "All stale pages submitted for reindexing" });
      queryClient.invalidateQueries({ queryKey: ["/api/optimizer/indexing-log"] });
    },
  });

  if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-white/40" /></div>;

  const summary = data?.summary;
  const pages = data?.pages ?? [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Total Pages", value: summary?.total ?? 0, color: "white" },
          { label: "Fresh (<30d)", value: summary?.fresh ?? 0, color: "#22C55E" },
          { label: "Aging (30-90d)", value: summary?.aging ?? 0, color: "#FBBF24" },
          { label: "Stale (>90d)", value: summary?.stale ?? 0, color: "#EF4444" },
        ].map((s, i) => (
          <Card key={i} className="bg-white/[0.04] border-white/10">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</div>
              <div className="text-xs text-white/50 mt-1">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(summary?.stale ?? 0) > 0 && (
        <Button onClick={() => refreshStale.mutate()} disabled={refreshStale.isPending} style={{ background: TEAL, color: "#fff" }} data-testid="button-refresh-all-stale">
          {refreshStale.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
          Reindex All Stale Pages ({summary?.stale})
        </Button>
      )}

      <Card className="bg-white/[0.04] border-white/10">
        <CardContent className="p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-white/40 text-xs border-b border-white/10">
                  <th className="text-left py-2 pr-4">Status</th>
                  <th className="text-left py-2 pr-4">Page</th>
                  <th className="text-left py-2 pr-4">Path</th>
                  <th className="text-right py-2 pr-4">Days Stale</th>
                  <th className="text-right py-2 pr-4">Last Modified</th>
                  <th className="text-right py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {pages.slice(0, 50).map((p, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02]" data-testid={`row-freshness-${i}`}>
                    <td className="py-2 pr-4"><FreshnessDot freshness={p.freshness} /></td>
                    <td className="py-2 pr-4 text-white font-medium text-xs truncate max-w-[200px]">{p.title}</td>
                    <td className="py-2 pr-4 text-white/40 text-xs font-mono truncate max-w-[200px]">{p.path}</td>
                    <td className="py-2 pr-4 text-right text-white/60 text-xs">{p.daysStale}d</td>
                    <td className="py-2 pr-4 text-right text-white/40 text-xs">{new Date(p.lastModified).toLocaleDateString()}</td>
                    <td className="py-2 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-teal-400 h-7"
                        onClick={() => submitSingle.mutate(p.path)}
                        disabled={submitSingle.isPending}
                        data-testid={`button-reindex-${i}`}
                      >
                        <RefreshCw className="w-3 h-3" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SuggestionsTab({ suggestions, expandedId, setExpandedId }: {
  suggestions: OptimizerDashboard["suggestions"];
  expandedId: string | null;
  setExpandedId: (id: string | null) => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const dismissMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/optimizer/suggestions/${id}/dismiss`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/optimizer/dashboard"] });
      toast({ title: "Suggestion dismissed" });
    },
  });

  const applyMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/optimizer/suggestions/${id}/apply`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/optimizer/dashboard"] });
      toast({ title: "Applied + page submitted for re-indexing" });
    },
  });

  if (suggestions.length === 0) {
    return (
      <Card className="bg-white/[0.04] border-white/10">
        <CardContent className="p-8 text-center">
          <CheckCircle className="w-10 h-10 mx-auto mb-3 text-emerald-400/60" />
          <p className="text-white/60 text-sm">No pending optimization suggestions.</p>
          <p className="text-white/40 text-xs mt-1">Run a rank scan to generate new suggestions based on current positions.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-white/40 text-xs">{suggestions.length} pending suggestions — review and apply to boost rankings</p>
      {suggestions.map(s => (
        <Card key={s.id} className="bg-white/[0.04] border-white/10" data-testid={`suggestion-${s.id}`}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="font-semibold text-white text-sm">{s.keyword}</span>
                  <PositionBadge position={s.currentPosition} />
                  <PriorityBadge priority={s.priority} />
                </div>
                <div className="text-xs text-white/40 mb-2">{s.pageUrl}</div>
                <p className="text-sm text-white/70 leading-relaxed">{s.reason}</p>
                {expandedId === s.id && s.suggestedTitle && (
                  <div className="mt-3 p-3 rounded bg-white/[0.03] border border-white/10 space-y-2">
                    {s.suggestedTitle && (
                      <div>
                        <p className="text-xs text-white/40 mb-0.5">Suggested title:</p>
                        <p className="text-sm text-teal-300 font-medium">{s.suggestedTitle}</p>
                      </div>
                    )}
                    {s.suggestedDescription && (
                      <div>
                        <p className="text-xs text-white/40 mb-0.5">Suggested description:</p>
                        <p className="text-sm text-teal-300">{s.suggestedDescription}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {s.suggestedTitle && (
                  <Button size="icon" aria-label="View" variant="ghost" onClick={() => setExpandedId(expandedId === s.id ? null : s.id)} className="text-white/50" data-testid={`button-expand-${s.id}`}>
                    <Eye className="w-4 h-4" />
                  </Button>
                )}
                <Button size="icon" aria-label="Cancel" variant="ghost" onClick={() => dismissMutation.mutate(s.id)} disabled={dismissMutation.isPending} className="text-red-400" data-testid={`button-dismiss-${s.id}`}>
                  <XCircle className="w-4 h-4" />
                </Button>
                <Button size="sm" onClick={() => applyMutation.mutate(s.id)} disabled={applyMutation.isPending} style={{ background: TEAL, color: "#fff" }} data-testid={`button-apply-${s.id}`}>
                  <CheckCircle className="w-4 h-4 mr-1" /> Apply
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function AuditTab() {
  const { data, isLoading } = useQuery<AuditSummary>({ queryKey: ["/api/optimizer/seo-audit-summary"] });

  if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-white/40" /></div>;

  const checks = data?.checks ? Object.values(data.checks) : [];
  const overallScore = checks.length > 0
    ? Math.round(checks.reduce((sum, c) => sum + (c.pass / (c.pass + c.fail)) * 100, 0) / checks.length)
    : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="bg-white/[0.04] border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold" style={{ color: overallScore >= 90 ? "#22C55E" : overallScore >= 70 ? GOLD : "#EF4444" }} data-testid="stat-audit-score">{overallScore}%</div>
            <div className="text-xs text-white/50 mt-1">Overall Score</div>
          </CardContent>
        </Card>
        <Card className="bg-white/[0.04] border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-white" data-testid="stat-pages-audited">{data?.totalPagesAudited ?? 0}</div>
            <div className="text-xs text-white/50 mt-1">Pages Audited</div>
          </CardContent>
        </Card>
        <Card className="bg-white/[0.04] border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-emerald-400" data-testid="stat-passing">{data?.passing ?? 0}</div>
            <div className="text-xs text-white/50 mt-1">Passing</div>
          </CardContent>
        </Card>
        <Card className="bg-white/[0.04] border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-red-400" data-testid="stat-failing">{data?.failing ?? 0}</div>
            <div className="text-xs text-white/50 mt-1">Failing</div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-white/[0.04] border-white/10">
        <CardContent className="p-5">
          <h3 className="text-sm font-bold mb-4 flex items-center gap-2" style={{ color: GOLD }}>
            <Shield className="w-4 h-4" /> SEO Check Breakdown
          </h3>
          <div className="space-y-2.5">
            {checks.map((check, i) => {
              const total = check.pass + check.fail;
              const pct = total > 0 ? Math.round((check.pass / total) * 100) : 0;
              return (
                <div key={i} className="flex items-center gap-3" data-testid={`audit-check-${i}`}>
                  <div className="w-36 text-sm text-white/80 shrink-0">{check.label}</div>
                  <div className="flex-1 h-2.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        background: pct === 100 ? "#22C55E" : pct >= 80 ? TEAL : pct >= 60 ? GOLD : "#EF4444",
                      }}
                    />
                  </div>
                  <div className="text-xs text-white/60 w-20 text-right shrink-0">
                    {check.pass}/{total} ({pct}%)
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {data?.lastAuditTime && (
        <p className="text-xs text-white/30 text-center">
          Last audit: {new Date(data.lastAuditTime).toLocaleString()}
        </p>
      )}
    </div>
  );
}

export default function AdminSeoOptimizer() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showAllKeywords, setShowAllKeywords] = useState(false);
  const [expandedSuggestion, setExpandedSuggestion] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState("all");

  const { data: dashboard, isLoading } = useQuery<OptimizerDashboard>({
    queryKey: ["/api/optimizer/dashboard"],
  });

  const runCycleMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/optimizer/run"),
    onSuccess: () => {
      toast({ title: "Optimization cycle started", description: "Checking all keyword rankings..." });
      queryClient.invalidateQueries({ queryKey: ["/api/optimizer/dashboard"] });
    },
    onError: () => toast({ title: "Failed to start cycle", variant: "destructive" }),
  });

  const reindexAllMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/optimizer/reindex-all"),
    onSuccess: () => {
      toast({ title: "Full site reindex started in background" });
      queryClient.invalidateQueries({ queryKey: ["/api/optimizer/indexing-log"] });
    },
    onError: () => toast({ title: "Failed to start reindex", variant: "destructive" }),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: NAVY }}>
        <Loader2 className="w-8 h-8 animate-spin text-white/50" />
      </div>
    );
  }

  const keywords = dashboard?.keywordBreakdown ?? [];
  const suggestions = dashboard?.suggestions ?? [];

  return (
    <div className="min-h-screen p-4 md:p-6" style={{ background: NAVY, color: "#fff" }}>
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1
            className="text-3xl md:text-4xl font-black tracking-tight"
            style={{ fontFamily: "'Bebas Neue', sans-serif", color: GOLD }}
            data-testid="heading-seo-command-center"
          >
            SEO Command Center
          </h1>
          <p className="text-white/50 text-sm mt-1">
            Rank tracking, indexing, content freshness, and optimization — all in one place.
          </p>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-white/[0.06] border border-white/10 p-1 flex-wrap h-auto gap-1">
            <TabsTrigger value="overview" className="text-white/70 data-[state=active]:bg-white/10 data-[state=active]:text-white text-xs" data-testid="tab-overview">
              <BarChart3 className="w-3.5 h-3.5 mr-1.5" /> Overview
            </TabsTrigger>
            <TabsTrigger value="rankings" className="text-white/70 data-[state=active]:bg-white/10 data-[state=active]:text-white text-xs" data-testid="tab-rankings">
              <TrendingUp className="w-3.5 h-3.5 mr-1.5" /> Rank Tracker
              {(dashboard?.keywordsInTop3 ?? 0) > 0 && <Badge className="ml-1.5 bg-emerald-900/30 text-emerald-400 text-[9px] no-default-active-elevate">{dashboard?.keywordsInTop3}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="indexing" className="text-white/70 data-[state=active]:bg-white/10 data-[state=active]:text-white text-xs" data-testid="tab-indexing">
              <Globe className="w-3.5 h-3.5 mr-1.5" /> Indexing
            </TabsTrigger>
            <TabsTrigger value="freshness" className="text-white/70 data-[state=active]:bg-white/10 data-[state=active]:text-white text-xs" data-testid="tab-freshness">
              <Clock className="w-3.5 h-3.5 mr-1.5" /> Freshness
            </TabsTrigger>
            <TabsTrigger value="suggestions" className="text-white/70 data-[state=active]:bg-white/10 data-[state=active]:text-white text-xs" data-testid="tab-suggestions">
              <AlertTriangle className="w-3.5 h-3.5 mr-1.5" /> Suggestions
              {suggestions.length > 0 && <Badge className="ml-1.5 bg-amber-900/30 text-amber-400 text-[9px] no-default-active-elevate">{suggestions.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="audit" className="text-white/70 data-[state=active]:bg-white/10 data-[state=active]:text-white text-xs" data-testid="tab-audit">
              <Shield className="w-3.5 h-3.5 mr-1.5" /> Audit
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <OverviewTab
              dashboard={dashboard}
              onRunScan={() => runCycleMutation.mutate()}
              onReindexAll={() => reindexAllMutation.mutate()}
              scanPending={runCycleMutation.isPending}
              reindexPending={reindexAllMutation.isPending}
            />
          </TabsContent>

          <TabsContent value="rankings">
            <RankTrackerTab
              keywords={keywords}
              showAll={showAllKeywords}
              setShowAll={setShowAllKeywords}
              priorityFilter={priorityFilter}
              setPriorityFilter={setPriorityFilter}
            />
          </TabsContent>

          <TabsContent value="indexing">
            <IndexingTab />
          </TabsContent>

          <TabsContent value="freshness">
            <FreshnessTab />
          </TabsContent>

          <TabsContent value="suggestions">
            <SuggestionsTab
              suggestions={suggestions}
              expandedId={expandedSuggestion}
              setExpandedId={setExpandedSuggestion}
            />
          </TabsContent>

          <TabsContent value="audit">
            <AuditTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
