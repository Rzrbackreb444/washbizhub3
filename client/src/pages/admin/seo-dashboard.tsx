import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  FileSearch,
  Gauge,
  Globe,
  Image as ImageIcon,
  Link2,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wand2,
  XCircle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface RegistryStats {
  totalKnownRoutes: number;
  indexableStaticRoutes: number;
  noindexPatterns: number;
  categoryRules: number;
  explicitOverrides: number;
  byCategory: Record<string, number>;
  byIndexability: Record<string, number>;
  qualityFlags: { lowPriority: number; weakDescription: number };
  samplesByCategory: Record<string, string[]>;
}

interface SitemapStats {
  baseUrl: string;
  generatedAt: string;
  totalUrls: number;
  gscSubmitUrl: string;
  sitemaps: Array<{ path: string; status: number; urlCount: number; sizeKb: number }>;
}

interface GscHistory {
  lastRunAt: number | null;
  lastRunDurationMs: number | null;
  entries: Array<{ sitemap: string; ok: boolean; at: number; error?: string }>;
}

interface RouteInspection {
  path: string;
  isNoindexPattern: boolean;
  hasExplicitOverride: boolean;
  entry: {
    category: string;
    intent: string;
    priority?: number;
    changefreq?: string;
    indexability?: string;
  };
  generatedMeta: {
    title: string;
    description: string;
    canonical: string;
    keywords?: string;
    noindex?: boolean;
  };
}

interface CwvStats {
  windowDays: number;
  metrics: Array<{ metric: string; p75: number; p50: number; samples: number }>;
  worstLcp: Array<{ path: string; p75: number; samples: number }>;
}

interface AltAuditRow {
  kind: "blog" | "listing";
  id: string | number;
  slug?: string | null;
  title: string;
  imageUrl: string;
  currentAlt: string | null;
  reason: "missing" | "weak";
}

interface AltAuditResult {
  total: number;
  blogMissing: number;
  listingMissing: number;
  rows: AltAuditRow[];
}

function fmtCwv(metric: string, value: number): string {
  if (value == null || isNaN(value)) return "—";
  if (metric === "CLS") return value.toFixed(3);
  return `${Math.round(value)} ms`;
}

function cwvRating(metric: string, p75: number): { label: string; tone: "default" | "secondary" | "destructive" } {
  if (metric === "LCP") {
    if (p75 <= 2500) return { label: "Good", tone: "default" };
    if (p75 <= 4000) return { label: "Needs Work", tone: "secondary" };
    return { label: "Poor", tone: "destructive" };
  }
  if (metric === "INP") {
    if (p75 <= 200) return { label: "Good", tone: "default" };
    if (p75 <= 500) return { label: "Needs Work", tone: "secondary" };
    return { label: "Poor", tone: "destructive" };
  }
  if (metric === "CLS") {
    if (p75 <= 0.1) return { label: "Good", tone: "default" };
    if (p75 <= 0.25) return { label: "Needs Work", tone: "secondary" };
    return { label: "Poor", tone: "destructive" };
  }
  if (metric === "FCP") {
    if (p75 <= 1800) return { label: "Good", tone: "default" };
    if (p75 <= 3000) return { label: "Needs Work", tone: "secondary" };
    return { label: "Poor", tone: "destructive" };
  }
  if (metric === "TTFB") {
    if (p75 <= 800) return { label: "Good", tone: "default" };
    if (p75 <= 1800) return { label: "Needs Work", tone: "secondary" };
    return { label: "Poor", tone: "destructive" };
  }
  return { label: "—", tone: "secondary" };
}

export default function AdminSeoDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [authChecked, setAuthChecked] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [inspectPath, setInspectPath] = useState("/sitescore");
  const [inspection, setInspection] = useState<RouteInspection | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [bulkAltRunning, setBulkAltRunning] = useState(false);
  const [generatingAlt, setGeneratingAlt] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/admin/check", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        setAuthed(!!d.authenticated);
        setAuthChecked(true);
        if (!d.authenticated) setLocation("/admin/login");
      })
      .catch(() => {
        setAuthChecked(true);
        setLocation("/admin/login");
      });
  }, [setLocation]);

  const { data: registry, isLoading: registryLoading } = useQuery<RegistryStats>({
    queryKey: ["/api/admin/seo/registry-stats"],
    enabled: authed,
  });

  const { data: sitemap, isLoading: sitemapLoading, refetch: refetchSitemap } = useQuery<SitemapStats>({
    queryKey: ["/api/admin/seo/sitemap-stats"],
    enabled: authed,
  });

  const { data: gscHistory, isLoading: gscHistoryLoading, refetch: refetchGscHistory } = useQuery<GscHistory>({
    queryKey: ["/api/admin/seo/gsc-history"],
    enabled: authed,
  });
  const [gscRunning, setGscRunning] = useState(false);
  async function runGscNow() {
    setGscRunning(true);
    try {
      const res = await fetch("/api/admin/seo/gsc-run-now", {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.message || body?.error || `HTTP ${res.status}`);
      }
      await refetchGscHistory();
      toast({ title: "GSC submission complete", description: "All sitemaps re-submitted." });
    } catch (err: any) {
      toast({ title: "GSC submission failed", description: err?.message || "Unknown error", variant: "destructive" });
    } finally {
      setGscRunning(false);
    }
  }

  const { data: cwv, isLoading: cwvLoading, refetch: refetchCwv } = useQuery<CwvStats>({
    queryKey: ["/api/admin/cwv/p75"],
    enabled: authed,
  });

  const { data: altAudit, isLoading: altLoading, refetch: refetchAlt } = useQuery<AltAuditResult>({
    queryKey: ["/api/admin/seo/alt-text-audit"],
    enabled: authed,
  });

  async function runBulkAlt() {
    setBulkAltRunning(true);
    try {
      const r = await fetch("/api/admin/seo/bulk-generate-alt-text", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ max: 25 }),
      });
      const data = await r.json();
      if (r.ok) {
        toast({
          title: "Auto-fix complete",
          description: `Generated alt text for ${data.succeeded}/${data.attempted} images. ${data.failed} failed.`,
        });
        refetchAlt();
      } else {
        toast({ title: "Auto-fix failed", description: data.message || "Server error", variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "Auto-fix failed", description: err?.message || "Unknown error", variant: "destructive" });
    } finally {
      setBulkAltRunning(false);
    }
  }

  async function generateSingleAlt(
    kind: "blog" | "listing",
    id: string | number,
    imageUrl: string,
    title: string,
  ) {
    const key = `${kind}-${id}`;
    setGeneratingAlt((prev) => ({ ...prev, [key]: true }));
    try {
      const r = await fetch("/api/admin/seo/generate-alt-text", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, id, imageUrl, contextTitle: title, persist: true }),
      });
      const data = await r.json();
      if (r.ok) {
        toast({ title: "Alt text generated", description: data.alt });
        refetchAlt();
      } else {
        toast({ title: "Generate failed", description: data.message || "Server error", variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "Network error", description: err?.message, variant: "destructive" });
    } finally {
      setGeneratingAlt((prev) => ({ ...prev, [key]: false }));
    }
  }

  async function inspect() {
    if (!inspectPath.startsWith("/")) return;
    setInspecting(true);
    try {
      const r = await fetch(`/api/admin/seo/route?path=${encodeURIComponent(inspectPath)}`, {
        credentials: "include",
      });
      if (r.ok) setInspection(await r.json());
      else setInspection(null);
    } finally {
      setInspecting(false);
    }
  }

  if (!authChecked) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  if (!authed) return null;

  const categoryEntries = registry ? Object.entries(registry.byCategory).sort((a, b) => b[1] - a[1]) : [];

  return (
    <div className="container mx-auto max-w-6xl space-y-6 px-4 py-8" data-testid="admin-seo-dashboard">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-page-title">SEO Coverage Dashboard</h1>
          <p className="text-muted-foreground">Registry-driven indexing, sitemap inventory, and Google Search Console submission.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm" data-testid="link-view-sitemap">
            <a href="/sitemap.xml" target="_blank" rel="noreferrer">
              <Globe className="mr-2 h-4 w-4" /> View sitemap.xml
            </a>
          </Button>
          <Button asChild size="sm" data-testid="button-submit-gsc">
            <a href="/api/admin/gsc-submit">
              <Sparkles className="mr-2 h-4 w-4" /> Submit Sitemaps to Google
            </a>
          </Button>
        </div>
      </div>

      {/* Top stat cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card data-testid="card-stat-total">
          <CardHeader className="pb-2">
            <CardDescription>Cataloged Routes</CardDescription>
            <CardTitle className="text-3xl" data-testid="text-stat-total">
              {registryLoading ? "…" : registry?.totalKnownRoutes ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            All public paths in the registry.
          </CardContent>
        </Card>
        <Card data-testid="card-stat-indexable">
          <CardHeader className="pb-2">
            <CardDescription>Indexable</CardDescription>
            <CardTitle className="text-3xl text-green-600 dark:text-green-400" data-testid="text-stat-indexable">
              {registryLoading ? "…" : registry?.indexableStaticRoutes ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Pages eligible for Google.
          </CardContent>
        </Card>
        <Card data-testid="card-stat-sitemap">
          <CardHeader className="pb-2">
            <CardDescription>Sitemap URLs (live)</CardDescription>
            <CardTitle className="text-3xl" data-testid="text-stat-sitemap">
              {sitemapLoading ? "…" : sitemap?.totalUrls ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Across {sitemap?.sitemaps.length ?? 0} sitemap files.
          </CardContent>
        </Card>
        <Card data-testid="card-stat-noindex">
          <CardHeader className="pb-2">
            <CardDescription>Intentional noindex</CardDescription>
            <CardTitle className="text-3xl" data-testid="text-stat-noindex">
              {registryLoading ? "…" : registry?.byIndexability.noindex ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Admin, dashboards, drafts.
          </CardContent>
        </Card>
      </div>

      {/* GSC submissions — daily cron status + manual trigger (T4 SEO push) */}
      <Card data-testid="card-gsc-submissions">
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" /> Google Search Console — Daily Submissions
            </CardTitle>
            <CardDescription>
              {gscHistory?.lastRunAt
                ? `Last run ${new Date(gscHistory.lastRunAt).toLocaleString()}${gscHistory.lastRunDurationMs ? ` · ${gscHistory.lastRunDurationMs}ms` : ""}`
                : "Cron hasn't run yet — first run +5min after boot, then every 24h."}
            </CardDescription>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={runGscNow}
            disabled={gscRunning}
            data-testid="button-gsc-run-now"
          >
            {gscRunning ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            {gscRunning ? "Submitting…" : "Run now"}
          </Button>
        </CardHeader>
        <CardContent>
          {gscHistoryLoading ? (
            <p className="text-sm text-muted-foreground">Loading submission history…</p>
          ) : !gscHistory || gscHistory.entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No submissions recorded yet. The cron runs once every 24 hours; click "Run now" to submit immediately.
            </p>
          ) : (
            <div className="space-y-1.5">
              {gscHistory.entries.map((entry, i) => (
                <div
                  key={`${entry.sitemap}-${entry.at}-${i}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2 text-sm"
                  data-testid={`row-gsc-entry-${i}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {entry.ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-destructive" />
                    )}
                    <code className="text-xs font-mono truncate">{entry.sitemap}</code>
                    {entry.error && (
                      <span className="text-xs text-destructive truncate">— {entry.error}</span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {new Date(entry.at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="categories">
        <TabsList>
          <TabsTrigger value="categories" data-testid="tab-categories">
            <Activity className="mr-2 h-4 w-4" /> Categories
          </TabsTrigger>
          <TabsTrigger value="sitemaps" data-testid="tab-sitemaps">
            <FileSearch className="mr-2 h-4 w-4" /> Sitemaps
          </TabsTrigger>
          <TabsTrigger value="inspect" data-testid="tab-inspect">
            <Search className="mr-2 h-4 w-4" /> Inspect URL
          </TabsTrigger>
          <TabsTrigger value="cwv" data-testid="tab-cwv">
            <Gauge className="mr-2 h-4 w-4" />
            Core Web Vitals
          </TabsTrigger>
          <TabsTrigger value="alt-text" data-testid="tab-alt-text">
            <ImageIcon className="mr-2 h-4 w-4" />
            Alt Text
          </TabsTrigger>
          <TabsTrigger value="not-found" data-testid="tab-not-found">
            <AlertTriangle className="mr-2 h-4 w-4" />
            404 Monitor
          </TabsTrigger>
          <TabsTrigger value="search-performance" data-testid="tab-search-performance">
            <TrendingUp className="mr-2 h-4 w-4" />
            Search Performance
          </TabsTrigger>
          <TabsTrigger value="internal-linking" data-testid="tab-internal-linking">
            <Link2 className="mr-2 h-4 w-4" />
            Internal Linking
          </TabsTrigger>
          <TabsTrigger value="schema-validator" data-testid="tab-schema-validator">
            <Code2 className="mr-2 h-4 w-4" />
            Schema Validator
          </TabsTrigger>
          <TabsTrigger value="actions" data-testid="tab-actions">
            <ShieldCheck className="mr-2 h-4 w-4" /> Actions
          </TabsTrigger>
        </TabsList>

        {/* Categories */}
        <TabsContent value="categories" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Coverage by Category</CardTitle>
              <CardDescription>Every public route is auto-categorized so meta + schema templates can target intent.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-2">
                {categoryEntries.map(([cat, count]) => (
                  <div key={cat} className="flex items-start justify-between rounded-md border p-3" data-testid={`row-category-${cat}`}>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold capitalize">{cat.replace(/-/g, " ")}</span>
                        <Badge variant="secondary" data-testid={`badge-count-${cat}`}>{count}</Badge>
                      </div>
                      <div className="mt-1 truncate text-xs text-muted-foreground">
                        {(registry?.samplesByCategory[cat] ?? []).slice(0, 3).join(" · ")}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quality Flags</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center justify-between" data-testid="row-flag-weak-desc">
                <span>Routes with short description (&lt;70 chars)</span>
                <Badge variant={registry?.qualityFlags.weakDescription ? "destructive" : "secondary"}>
                  {registry?.qualityFlags.weakDescription ?? 0}
                </Badge>
              </div>
              <div className="flex items-center justify-between" data-testid="row-flag-low-priority">
                <span>Indexable routes with low sitemap priority (&le;0.4)</span>
                <Badge variant="secondary">{registry?.qualityFlags.lowPriority ?? 0}</Badge>
              </div>
              <div className="flex items-center justify-between" data-testid="row-flag-explicit">
                <span>Hand-curated route overrides</span>
                <Badge variant="secondary">{registry?.explicitOverrides ?? 0}</Badge>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sitemaps */}
        <TabsContent value="sitemaps" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
              <div>
                <CardTitle>Live Sitemap Inventory</CardTitle>
                <CardDescription>
                  URL counts pulled live from {sitemap?.baseUrl ?? "the running server"}. Last fetched{" "}
                  {sitemap?.generatedAt ? new Date(sitemap.generatedAt).toLocaleTimeString() : "—"}.
                </CardDescription>
              </div>
              <Button size="sm" variant="outline" onClick={() => refetchSitemap()} data-testid="button-refresh-sitemaps">
                Refresh
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {(sitemap?.sitemaps ?? []).map((s) => (
                  <div key={s.path} className="flex items-center justify-between rounded-md border p-3" data-testid={`row-sitemap-${s.path.replace(/\//g, "-")}`}>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <a href={s.path} target="_blank" rel="noreferrer" className="text-sm font-medium hover:underline" data-testid={`link-sitemap-${s.path.replace(/\//g, "-")}`}>
                          {s.path}
                        </a>
                        <ExternalLink className="h-3 w-3 text-muted-foreground" />
                        {s.status === 200 ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                        ) : (
                          <Badge variant="destructive">HTTP {s.status}</Badge>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {s.sizeKb} KB
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-base" data-testid={`badge-sitemap-count-${s.path.replace(/\//g, "-")}`}>
                      {s.urlCount.toLocaleString()} URLs
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Inspect */}
        <TabsContent value="inspect" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Inspect a URL</CardTitle>
              <CardDescription>See exactly what meta tags, robots directive, and schema the registry will emit.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Input
                  className="flex-1 min-w-[260px]"
                  placeholder="/path-to-inspect"
                  value={inspectPath}
                  onChange={(e) => setInspectPath(e.target.value)}
                  data-testid="input-inspect-path"
                />
                <Button onClick={inspect} disabled={inspecting} data-testid="button-inspect">
                  {inspecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                  Inspect
                </Button>
              </div>

              {inspection && (
                <div className="space-y-3 rounded-md border p-4" data-testid="result-inspection">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={inspection.generatedMeta.noindex ? "destructive" : "default"} data-testid="badge-inspect-indexability">
                      {inspection.generatedMeta.noindex ? "noindex" : "index, follow"}
                    </Badge>
                    <Badge variant="secondary" data-testid="badge-inspect-category">
                      {inspection.entry.category}
                    </Badge>
                    <Badge variant="outline" data-testid="badge-inspect-intent">
                      {inspection.entry.intent}
                    </Badge>
                    {inspection.hasExplicitOverride && (
                      <Badge variant="default" data-testid="badge-inspect-override">explicit override</Badge>
                    )}
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Title</div>
                    <div className="font-medium" data-testid="text-inspect-title">{inspection.generatedMeta.title}</div>
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Description</div>
                    <div className="text-sm" data-testid="text-inspect-description">{inspection.generatedMeta.description}</div>
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Canonical</div>
                    <a href={inspection.generatedMeta.canonical} target="_blank" rel="noreferrer" className="text-sm hover:underline" data-testid="link-inspect-canonical">
                      {inspection.generatedMeta.canonical}
                    </a>
                  </div>
                  {inspection.generatedMeta.keywords && (
                    <div>
                      <div className="text-xs uppercase tracking-wide text-muted-foreground">Keywords</div>
                      <div className="text-xs text-muted-foreground" data-testid="text-inspect-keywords">{inspection.generatedMeta.keywords}</div>
                    </div>
                  )}
                  <div className="grid gap-2 text-xs sm:grid-cols-2">
                    <div>Sitemap priority: <strong>{inspection.entry.priority ?? "—"}</strong></div>
                    <div>Change frequency: <strong>{inspection.entry.changefreq ?? "—"}</strong></div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Core Web Vitals */}
        <TabsContent value="cwv" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Core Web Vitals — p75 (last 7 days)</CardTitle>
                  <CardDescription>Real-user measurements from {cwv?.metrics?.reduce((s, m) => s + m.samples, 0) || 0} samples.</CardDescription>
                </div>
                <Button size="sm" variant="outline" onClick={() => refetchCwv()} data-testid="button-cwv-refresh">
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {cwvLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
              ) : cwv && cwv.metrics?.length ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {cwv.metrics.map((m) => {
                    const r = cwvRating(m.metric, m.p75);
                    return (
                      <div key={m.metric} className="rounded-md border p-3" data-testid={`card-cwv-${m.metric.toLowerCase()}`}>
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-medium uppercase tracking-wide text-muted-foreground">{m.metric}</div>
                          <Badge variant={r.tone}>{r.label}</Badge>
                        </div>
                        <div className="mt-2 text-2xl font-bold" data-testid={`text-cwv-p75-${m.metric.toLowerCase()}`}>
                          {fmtCwv(m.metric, m.p75)}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          p50 {fmtCwv(m.metric, m.p50)} · {m.samples.toLocaleString()} samples
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                  <AlertCircle className="mt-0.5 h-4 w-4" />
                  <div>No samples yet. Browse the site for a few minutes — the beacon samples ~25% of sessions.</div>
                </div>
              )}
            </CardContent>
          </Card>

          {cwv && cwv.worstLcp?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Slowest pages by LCP p75</CardTitle>
                <CardDescription>Pages with at least 3 samples. Optimize images and above-the-fold render here first.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {cwv.worstLcp.map((p) => (
                  <div key={p.path} className="flex items-center justify-between rounded-md border p-2" data-testid={`row-cwv-worst-${p.path.replace(/\//g, "-")}`}>
                    <a href={p.path} target="_blank" rel="noreferrer" className="text-sm hover:underline" data-testid={`link-cwv-worst-${p.path.replace(/\//g, "-")}`}>
                      {p.path}
                    </a>
                    <div className="flex items-center gap-2 text-sm">
                      <Badge variant="outline">{p.samples} samples</Badge>
                      <Badge variant={cwvRating("LCP", p.p75).tone}>{fmtCwv("LCP", p.p75)}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Alt Text */}
        <TabsContent value="alt-text" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Image alt-text audit</CardTitle>
                  <CardDescription>Blog and listing images missing or with weak alt text. Auto-fix uses Gemini Vision.</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => refetchAlt()} data-testid="button-alt-refresh">
                    Re-audit
                  </Button>
                  <Button size="sm" onClick={runBulkAlt} disabled={bulkAltRunning} data-testid="button-alt-bulk-fix">
                    {bulkAltRunning ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                    Auto-fix next 25
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {altLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
              ) : altAudit ? (
                <div className="space-y-3">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="rounded-md border p-3">
                      <div className="text-xs uppercase tracking-wide text-muted-foreground">Total flagged</div>
                      <div className="mt-1 text-2xl font-bold" data-testid="text-alt-total">{altAudit.total}</div>
                    </div>
                    <div className="rounded-md border p-3">
                      <div className="text-xs uppercase tracking-wide text-muted-foreground">Blog posts</div>
                      <div className="mt-1 text-2xl font-bold" data-testid="text-alt-blog">{altAudit.blogMissing}</div>
                    </div>
                    <div className="rounded-md border p-3">
                      <div className="text-xs uppercase tracking-wide text-muted-foreground">Listings</div>
                      <div className="mt-1 text-2xl font-bold" data-testid="text-alt-listing">{altAudit.listingMissing}</div>
                    </div>
                  </div>
                  {altAudit.rows.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4" /> Every image has alt text.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {altAudit.rows.slice(0, 50).map((row) => {
                        const altKey = `${row.kind}-${row.id}`;
                        const isGenerating = !!generatingAlt[altKey];
                        return (
                          <div key={altKey} className="flex items-start justify-between gap-3 rounded-md border p-2" data-testid={`row-alt-${row.kind}-${row.id}`}>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="outline">{row.kind}</Badge>
                                <Badge variant={row.reason === "missing" ? "destructive" : "secondary"}>{row.reason}</Badge>
                                <span className="truncate text-sm font-medium">{row.title}</span>
                              </div>
                              <div className="mt-1 truncate text-xs text-muted-foreground">{row.imageUrl}</div>
                              {row.currentAlt && (
                                <div className="mt-0.5 truncate text-xs text-amber-600 dark:text-amber-400">Current: {row.currentAlt}</div>
                              )}
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isGenerating || !row.imageUrl}
                              onClick={() => generateSingleAlt(row.kind, row.id, row.imageUrl, row.title)}
                              data-testid={`button-alt-generate-${row.kind}-${row.id}`}
                            >
                              {isGenerating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />}
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">No data.</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Actions */}
        <TabsContent value="actions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Submit to Google Search Console</CardTitle>
              <CardDescription>Authorizes one-click submission of every WashBizHub sitemap to GSC. Uses your Google account.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild data-testid="button-action-submit-gsc">
                <a href="/api/admin/gsc-submit">
                  <Sparkles className="mr-2 h-4 w-4" />
                  Authorize &amp; Submit Sitemaps
                </a>
              </Button>
              <p className="text-xs text-muted-foreground">
                Resubmit anytime after publishing major content. Google typically refreshes within 24-48 hours.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Useful Tools</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-sm">
              <a className="hover:underline" href="/admin/seo-audit" data-testid="link-tool-audit">SEO Audit Tool →</a>
              <a className="hover:underline" href="/admin/seo-rank-tracker" data-testid="link-tool-ranks">Rank Tracker →</a>
              <a className="hover:underline" href="/seo-command-center" data-testid="link-tool-command">SEO Command Center →</a>
              <a className="hover:underline" href="/robots.txt" target="_blank" rel="noreferrer" data-testid="link-tool-robots">View robots.txt →</a>
              <a className="hover:underline" href="/llms.txt" target="_blank" rel="noreferrer" data-testid="link-tool-llms">View llms.txt →</a>
              <a className="hover:underline" href="/llms-full.txt" target="_blank" rel="noreferrer" data-testid="link-tool-llms-full">View llms-full.txt →</a>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 404 Monitor */}
        <TabsContent value="not-found" className="space-y-4">
          <NotFoundMonitorPanel />
        </TabsContent>

        {/* Search Performance (GSC) */}
        <TabsContent value="search-performance" className="space-y-4">
          <SearchPerformancePanel />
        </TabsContent>

        {/* Internal Linking */}
        <TabsContent value="internal-linking" className="space-y-4">
          <InternalLinkingPanel />
        </TabsContent>

        {/* Schema Validator */}
        <TabsContent value="schema-validator" className="space-y-4">
          <SchemaValidatorPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ─── 404 Monitor ──────────────────────────────────────────────────────────────

interface NotFoundRow {
  id: number;
  path: string;
  referrer: string | null;
  userAgent: string | null;
  hits: number;
  firstSeen: string;
  lastSeen: string;
  resolved: boolean;
}

function NotFoundMonitorPanel() {
  const { toast } = useToast();
  const [days, setDays] = useState(30);
  const { data, isLoading, refetch } = useQuery<{ windowDays: number; count: number; rows: NotFoundRow[] }>({
    queryKey: ["/api/admin/seo/not-found", days],
    queryFn: async () => {
      const r = await fetch(`/api/admin/seo/not-found?days=${days}&limit=50`);
      if (!r.ok) throw new Error("Failed to load 404 log");
      return r.json();
    },
  });

  async function handleResolve(path: string) {
    try {
      const r = await fetch("/api/admin/seo/not-found/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path }),
      });
      const j = await r.json();
      if (j.ok) {
        toast({ title: "Marked resolved", description: path });
        refetch();
      } else {
        toast({ title: "Failed to resolve", description: path });
      }
    } catch {
      toast({ title: "Network error" });
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <CardTitle>Top 404s — Last {days} Days</CardTitle>
          <CardDescription>
            Broken inbound links to fix with 301 redirects. Tracked when the React 404 page loads.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            value={days}
            onChange={(e) => setDays(Math.min(Math.max(Number(e.target.value) || 30, 1), 365))}
            className="w-24"
            data-testid="input-not-found-days"
          />
          <Button variant="outline" size="sm" onClick={() => refetch()} data-testid="button-not-found-refresh">
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading…
          </div>
        ) : !data || data.rows.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground" data-testid="text-not-found-empty">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            No unresolved 404s in this window.
          </div>
        ) : (
          <div className="space-y-2">
            {data.rows.map((row) => (
              <div
                key={row.id}
                className="flex items-start justify-between gap-2 rounded-md border p-3"
                data-testid={`row-not-found-${row.id}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="destructive">{row.hits} hits</Badge>
                    <code className="truncate text-sm" data-testid={`text-not-found-path-${row.id}`}>
                      {row.path}
                    </code>
                  </div>
                  <div className="mt-1 truncate text-xs text-muted-foreground">
                    Referrer: {row.referrer || "—"} · Last seen {new Date(row.lastSeen).toLocaleString()}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleResolve(row.path)}
                  data-testid={`button-not-found-resolve-${row.id}`}
                >
                  Mark resolved
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Search Performance (GSC) ────────────────────────────────────────────────

interface PerfRow {
  key: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}
interface GscResult {
  configured: boolean;
  reason?: string;
  siteUrl?: string;
  range?: { start: string; end: string };
  totals?: { clicks: number; impressions: number; ctr: number; position: number };
  topQueries?: PerfRow[];
  topPages?: PerfRow[];
}

function SearchPerformancePanel() {
  const [days, setDays] = useState(28);
  const { data, isLoading, refetch } = useQuery<GscResult>({
    queryKey: ["/api/admin/seo/gsc-performance", days],
    queryFn: async () => {
      const r = await fetch(`/api/admin/seo/gsc-performance?days=${days}`);
      if (!r.ok) throw new Error("Failed to fetch GSC performance");
      return r.json();
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading Search Console performance…
      </div>
    );
  }

  if (!data?.configured) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Search Console Not Configured</CardTitle>
          <CardDescription>
            {data?.reason ||
              "Add GOOGLE_SERVICE_ACCOUNT_JSON (recommended) or GSC_ACCESS_TOKEN to enable real-time performance data."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            Without a Search Console connection, this tab can't load query/click data. You can still submit sitemaps
            from the Actions tab.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
          <div>
            <CardTitle>Search Console — Last {days} Days</CardTitle>
            <CardDescription>
              {data.range?.start} → {data.range?.end} · {data.siteUrl}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              value={days}
              onChange={(e) => setDays(Math.min(Math.max(Number(e.target.value) || 28, 1), 90))}
              className="w-24"
              data-testid="input-gsc-days"
            />
            <Button variant="outline" size="sm" onClick={() => refetch()} data-testid="button-gsc-refresh">
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-4">
            <div className="rounded-md border p-3" data-testid="stat-gsc-clicks">
              <div className="text-xs text-muted-foreground">Total clicks</div>
              <div className="text-2xl font-bold">{data.totals?.clicks?.toLocaleString() ?? 0}</div>
            </div>
            <div className="rounded-md border p-3" data-testid="stat-gsc-impressions">
              <div className="text-xs text-muted-foreground">Impressions</div>
              <div className="text-2xl font-bold">{data.totals?.impressions?.toLocaleString() ?? 0}</div>
            </div>
            <div className="rounded-md border p-3" data-testid="stat-gsc-ctr">
              <div className="text-xs text-muted-foreground">CTR</div>
              <div className="text-2xl font-bold">{((data.totals?.ctr ?? 0) * 100).toFixed(2)}%</div>
            </div>
            <div className="rounded-md border p-3" data-testid="stat-gsc-position">
              <div className="text-xs text-muted-foreground">Avg position</div>
              <div className="text-2xl font-bold">{data.totals?.position?.toFixed(1) ?? "—"}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        <PerfTable title="Top Queries" rows={data.topQueries ?? []} kind="query" />
        <PerfTable title="Top Pages" rows={data.topPages ?? []} kind="page" />
      </div>
    </>
  );
}

function PerfTable({ title, rows, kind }: { title: string; rows: PerfRow[]; kind: "query" | "page" }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-1.5">
          {rows.length === 0 ? (
            <div className="text-sm text-muted-foreground">No data in this window.</div>
          ) : (
            rows.map((r, i) => (
              <div key={i} className="flex items-center justify-between gap-2 rounded-md border p-2 text-xs" data-testid={`row-perf-${kind}-${i}`}>
                <span className="min-w-0 flex-1 truncate font-medium" title={r.key}>
                  {r.key}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {r.clicks} clk · {r.impressions} imp · {(r.ctr * 100).toFixed(1)}% · pos {r.position.toFixed(1)}
                </span>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Internal Linking (semantic similarity) ──────────────────────────────────

interface SuggestRow {
  id: string;
  slug: string;
  title: string;
  similarity: number;
}

interface PostStub {
  id: string;
  title: string;
  slug: string;
}

function InternalLinkingPanel() {
  const { toast } = useToast();
  const [selectedPostId, setSelectedPostId] = useState("");
  const [postSearch, setPostSearch] = useState("");
  const [suggestions, setSuggestions] = useState<SuggestRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [embeddingAll, setEmbeddingAll] = useState(false);

  const { data: stats, refetch: refetchStats } = useQuery<{ total: number; postsCovered: number; postsTotal: number }>({
    queryKey: ["/api/admin/seo/embedding-stats"],
    queryFn: async () => {
      const r = await fetch("/api/admin/seo/embedding-stats", { credentials: "include" });
      if (!r.ok) throw new Error("stats");
      return r.json();
    },
  });

  const { data: allPosts } = useQuery<PostStub[]>({
    queryKey: ["/api/admin/blog/posts-stubs"],
    queryFn: async () => {
      const r = await fetch("/api/admin/blog/posts", { credentials: "include" });
      if (!r.ok) throw new Error("posts");
      const rows = await r.json();
      return (rows as any[]).map((p: any) => ({
        id: String(p.id),
        title: p.title || "(untitled)",
        slug: p.slug || p.id,
      }));
    },
  });

  const filteredPosts = (allPosts ?? []).filter((p) =>
    p.title.toLowerCase().includes(postSearch.toLowerCase()) ||
    p.slug.toLowerCase().includes(postSearch.toLowerCase()),
  ).slice(0, 40);

  const selectedPost = (allPosts ?? []).find((p) => p.id === selectedPostId);

  async function runSuggest() {
    if (!selectedPostId.trim()) {
      toast({ title: "Select a blog post first" });
      return;
    }
    setLoading(true);
    try {
      const r = await fetch(
        `/api/admin/seo/internal-link-suggestions?postId=${encodeURIComponent(selectedPostId)}&topN=10`,
        { credentials: "include" },
      );
      const j = await r.json();
      if (!r.ok) {
        toast({ title: "Suggest failed", description: j?.message || "Unknown error" });
        setSuggestions([]);
      } else {
        setSuggestions(j.suggestions || []);
        if (!j.suggestions?.length) {
          toast({ title: "No suggestions", description: "Post may not have an embedding yet. Run 'Embed all' first." });
        }
      }
    } catch (err: any) {
      toast({ title: "Network error", description: err?.message });
    } finally {
      setLoading(false);
    }
  }

  async function embedAll() {
    const posts = allPosts ?? [];
    if (posts.length === 0) return;
    setEmbeddingAll(true);
    let done = 0;
    for (const p of posts) {
      try {
        await fetch("/api/admin/seo/embed-post", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ postId: p.id }),
        });
        done++;
      } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    setEmbeddingAll(false);
    refetchStats();
    toast({ title: "Embedding complete", description: `Processed ${done} posts.` });
  }

  function copyLink(s: SuggestRow) {
    const md = `[${s.title}](/blog/${s.slug})`;
    navigator.clipboard.writeText(md).then(() => {
      toast({ title: "Copied", description: md });
    });
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle>Internal Link Suggester</CardTitle>
              <CardDescription>
                Finds semantically-related blog posts via OpenAI embeddings. Add 2–3 contextual links per post for stronger topical authority.
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={embedAll}
              disabled={embeddingAll}
              data-testid="button-embed-all"
            >
              {embeddingAll ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
              Embed all posts
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" data-testid="badge-embedding-coverage">
              {stats ? `${stats.postsCovered} / ${stats.postsTotal} posts embedded` : "Loading…"}
            </Badge>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium">Select a blog post</div>
            <Input
              placeholder="Search by title or slug…"
              value={postSearch}
              onChange={(e) => setPostSearch(e.target.value)}
              className="max-w-md"
              data-testid="input-post-search"
            />
            {postSearch && filteredPosts.length > 0 && (
              <div className="max-h-52 overflow-y-auto rounded-md border" data-testid="list-post-results">
                {filteredPosts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`w-full px-3 py-2 text-left text-sm hover-elevate ${selectedPostId === p.id ? "bg-accent text-accent-foreground" : ""}`}
                    onClick={() => {
                      setSelectedPostId(p.id);
                      setPostSearch("");
                      setSuggestions([]);
                    }}
                    data-testid={`option-post-${p.id}`}
                  >
                    <div className="font-medium truncate">{p.title}</div>
                    <div className="text-xs text-muted-foreground truncate">/blog/{p.slug}</div>
                  </button>
                ))}
              </div>
            )}
            {selectedPost && (
              <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2" data-testid="selected-post-display">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{selectedPost.title}</div>
                  <div className="text-xs text-muted-foreground">/blog/{selectedPost.slug}</div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => { setSelectedPostId(""); setSuggestions([]); }}
                  data-testid="button-clear-post"
                >
                  ×
                </Button>
              </div>
            )}
          </div>

          <Button
            onClick={runSuggest}
            disabled={loading || !selectedPostId}
            data-testid="button-suggest-related"
          >
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            Find related posts
          </Button>

          {suggestions.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs text-muted-foreground uppercase tracking-wide">
                {suggestions.length} suggestions — click copy to get a ready-to-paste markdown link
              </div>
              {suggestions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm"
                  data-testid={`row-suggest-${s.id}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{s.title}</div>
                    <div className="truncate text-xs text-muted-foreground">/blog/{s.slug}</div>
                  </div>
                  <Badge variant="secondary">{(s.similarity * 100).toFixed(1)}%</Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyLink(s)}
                    data-testid={`button-suggest-copy-${s.id}`}
                    title="Copy markdown link"
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                  <Button asChild size="sm" variant="outline" data-testid={`button-suggest-open-${s.id}`}>
                    <a href={`/blog/${s.slug}`} target="_blank" rel="noreferrer">
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

// ─── Schema Validator ─────────────────────────────────────────────────────────

interface SchemaNodeResult {
  type: string | string[];
  id?: string;
  pass: boolean;
  missing: string[];
  warnings: string[];
}

interface SchemaValidationResult {
  path: string;
  nodeCount: number;
  passCount: number;
  failCount: number;
  warnCount: number;
  results: SchemaNodeResult[];
}

function SchemaValidatorPanel() {
  const { toast } = useToast();
  const [validatePath, setValidatePath] = useState("/sitescore");
  const [validating, setValidating] = useState(false);
  const [result, setResult] = useState<SchemaValidationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runValidation() {
    if (!validatePath.startsWith("/")) {
      toast({ title: "Path must start with /", variant: "destructive" });
      return;
    }
    setValidating(true);
    setError(null);
    setResult(null);
    try {
      const r = await fetch(
        `/api/admin/seo/validate-schema?path=${encodeURIComponent(validatePath)}`,
        { credentials: "include" },
      );
      const j = await r.json();
      if (!r.ok) {
        setError(j?.message || j?.error || "Validation failed");
      } else {
        setResult(j);
      }
    } catch (err: any) {
      setError(err?.message || "Network error");
    } finally {
      setValidating(false);
    }
  }

  const typeLabel = (type: string | string[]) =>
    Array.isArray(type) ? type.join(" + ") : type;

  return (
    <Card>
      <CardHeader>
        <CardTitle>JSON-LD Schema Validator</CardTitle>
        <CardDescription>
          Checks every node in a page's @graph against schema.org required fields. Catches missing <code>author</code>,{" "}
          <code>datePublished</code>, <code>thumbnailUrl</code>, and more before Google flags them.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Input
            className="flex-1 min-w-[260px]"
            placeholder="/path-to-validate"
            value={validatePath}
            onChange={(e) => setValidatePath(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && runValidation()}
            data-testid="input-validate-path"
          />
          <Button onClick={runValidation} disabled={validating} data-testid="button-validate-schema">
            {validating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Code2 className="mr-2 h-4 w-4" />}
            Validate
          </Button>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-md border border-destructive p-3 text-sm text-destructive" data-testid="text-validate-error">
            <XCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {result && (
          <div className="space-y-3" data-testid="result-schema-validation">
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="rounded-md border p-3">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">Nodes</div>
                <div className="mt-1 text-2xl font-bold" data-testid="text-schema-node-count">{result.nodeCount}</div>
              </div>
              <div className="rounded-md border p-3">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">Passing</div>
                <div className="mt-1 text-2xl font-bold text-green-600 dark:text-green-400" data-testid="text-schema-pass-count">{result.passCount}</div>
              </div>
              <div className="rounded-md border p-3">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">Failing</div>
                <div className={`mt-1 text-2xl font-bold ${result.failCount > 0 ? "text-destructive" : "text-green-600 dark:text-green-400"}`} data-testid="text-schema-fail-count">
                  {result.failCount}
                </div>
              </div>
            </div>

            {result.failCount === 0 && result.warnCount === 0 ? (
              <div className="flex items-center gap-2 rounded-md border border-dashed p-3 text-sm text-green-600 dark:text-green-400" data-testid="text-schema-all-pass">
                <CheckCircle2 className="h-4 w-4" />
                All schema nodes pass required-field checks.
              </div>
            ) : null}

            <div className="space-y-2">
              {result.results.map((node, i) => (
                <div
                  key={i}
                  className={`rounded-md border p-3 space-y-1.5 ${!node.pass ? "border-destructive/50 bg-destructive/5" : node.warnings.length > 0 ? "border-amber-400/50 bg-amber-50/30 dark:bg-amber-900/10" : ""}`}
                  data-testid={`row-schema-node-${i}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {node.pass ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-destructive" />
                    )}
                    <Badge variant={node.pass ? "secondary" : "destructive"} data-testid={`badge-schema-type-${i}`}>
                      {typeLabel(node.type)}
                    </Badge>
                    {node.id && (
                      <code className="text-xs text-muted-foreground truncate max-w-xs">{node.id}</code>
                    )}
                  </div>

                  {node.missing.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-destructive uppercase tracking-wide">Missing required fields</div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {node.missing.map((f) => (
                          <Badge key={f} variant="destructive" data-testid={`badge-missing-${i}-${f}`}>{f}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {node.warnings.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide">Recommended fields missing</div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {node.warnings.map((f) => (
                          <Badge key={f} variant="outline" className="border-amber-400 text-amber-700 dark:text-amber-400" data-testid={`badge-warn-${i}-${f}`}>{f}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
