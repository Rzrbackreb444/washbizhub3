import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, AlertTriangle, CheckCircle2, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PageAuditRow {
  url: string;
  status: number;
  title?: string | null;
  titleLength?: number;
  description?: string | null;
  descriptionLength?: number;
  h1?: string | null;
  h1Count: number;
  ogTitle?: string | null;
  ogImage?: string | null;
  canonical?: string | null;
  issues: string[];
  score: number;
}

interface AuditResult {
  ok: boolean;
  scanned: number;
  failed: number;
  averageScore: number;
  rows: PageAuditRow[];
}

export default function AdminSeoAuditPage() {
  const [sitemapUrl, setSitemapUrl] = useState("https://washbizhub.com/sitemap.xml");
  const [maxPages, setMaxPages] = useState(40);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [filter, setFilter] = useState<"all" | "issues">("all");
  const { toast } = useToast();

  const run = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/seo-audit/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sitemapUrl: sitemapUrl.trim(), maxPages: Number(maxPages) || 40 }),
      });
      const data: AuditResult = await res.json();
      if (!res.ok || !data.ok) throw new Error((data as any)?.error || "Audit failed");
      setResult(data);
    } catch (e: any) {
      toast({ title: "Audit failed", description: e?.message || "Try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const visibleRows = result?.rows.filter((r) => filter === "all" || r.issues.length > 0) || [];

  return (
    <div className="min-h-screen bg-[#0A1628] text-white">
      <header className="border-b border-white/10 px-4 sm:px-6 py-4">
        <div className="max-w-6xl mx-auto">
          <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-[#C8A661]/15 text-[#C8A661] mb-2">Admin Tool</Badge>
          <h1 className="text-2xl font-bold" style={{ fontFamily: "Bebas Neue, sans-serif", letterSpacing: 1 }}>SEO Auditor</h1>
          <p className="text-sm text-white/65">Crawl the sitemap, check title/meta/h1/og/canonical, surface issues.</p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        <Card className="bg-[#0d1e3a] border-[#C8A661]/30">
          <CardContent className="p-5">
            <div className="grid sm:grid-cols-[1fr_140px_auto] gap-3 items-end">
              <div>
                <label className="text-xs text-white/70">Sitemap URL</label>
                <Input value={sitemapUrl} onChange={(e) => setSitemapUrl(e.target.value)} className="bg-[#0A1628] border-white/20 text-white mt-1" data-testid="input-sitemap" />
              </div>
              <div>
                <label className="text-xs text-white/70">Max pages</label>
                <Input type="number" min={5} max={100} value={maxPages} onChange={(e) => setMaxPages(Number(e.target.value))} className="bg-[#0A1628] border-white/20 text-white mt-1" data-testid="input-maxpages" />
              </div>
              <Button onClick={run} disabled={loading} className="bg-[#C8A661] text-[#0A1628]" data-testid="button-run-audit">
                {loading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Search className="h-4 w-4 mr-1.5" />} Run Audit
              </Button>
            </div>
          </CardContent>
        </Card>

        {loading && (
          <div className="text-center py-10">
            <Loader2 className="h-8 w-8 animate-spin text-[#C8A661] mx-auto" />
            <p className="text-sm text-white/60 mt-2">Crawling pages…</p>
          </div>
        )}

        {result && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Stat label="Scanned" value={result.scanned} color="#2BB5B2" />
              <Stat label="Failed" value={result.failed} color={result.failed > 0 ? "#C8A661" : "#22C55E"} />
              <Stat label="With Issues" value={result.rows.filter((r) => r.issues.length > 0).length} color="#FBBF24" />
              <Stat label="Avg Score" value={`${Math.round(result.averageScore)}/100`} color={result.averageScore >= 85 ? "#22C55E" : result.averageScore >= 70 ? "#A3E635" : "#FBBF24"} />
            </div>

            <div className="flex items-center gap-2">
              <Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")} data-testid="filter-all">All ({result.rows.length})</Button>
              <Button size="sm" variant={filter === "issues" ? "default" : "outline"} onClick={() => setFilter("issues")} data-testid="filter-issues">Issues only ({result.rows.filter((r) => r.issues.length > 0).length})</Button>
            </div>

            <Card className="bg-[#0d1e3a] border-white/10">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#0A1628] sticky top-0">
                      <tr className="text-left text-white/60">
                        <th className="px-3 py-2 font-semibold">URL</th>
                        <th className="px-3 py-2 font-semibold w-16 text-center">Status</th>
                        <th className="px-3 py-2 font-semibold w-16 text-center">Score</th>
                        <th className="px-3 py-2 font-semibold">Title</th>
                        <th className="px-3 py-2 font-semibold">Description</th>
                        <th className="px-3 py-2 font-semibold w-12 text-center">H1</th>
                        <th className="px-3 py-2 font-semibold w-12 text-center">OG</th>
                        <th className="px-3 py-2 font-semibold w-12 text-center">Canon</th>
                        <th className="px-3 py-2 font-semibold">Issues</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRows.map((r, i) => (
                        <tr key={i} className="border-t border-white/5" data-testid={`row-audit-${i}`}>
                          <td className="px-3 py-2 max-w-[240px]">
                            <a href={r.url} target="_blank" rel="noopener" className="text-[#2BB5B2] truncate flex items-center gap-1">
                              <span className="truncate">{r.url.replace(/^https?:\/\/[^/]+/, "")}</span>
                              <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                            </a>
                          </td>
                          <td className="px-3 py-2 text-center">
                            <span className={r.status >= 200 && r.status < 300 ? "text-[#22C55E]" : "text-[#C8A661]"}>{r.status}</span>
                          </td>
                          <td className="px-3 py-2 text-center font-bold" style={{ color: r.score >= 85 ? "#22C55E" : r.score >= 70 ? "#A3E635" : r.score >= 55 ? "#FBBF24" : "#C8A661" }}>{r.score}</td>
                          <td className="px-3 py-2 text-white/80 max-w-[240px] truncate">{r.title || "—"} <span className="text-white/40">({r.titleLength || 0})</span></td>
                          <td className="px-3 py-2 text-white/70 max-w-[240px] truncate">{r.description || "—"} <span className="text-white/40">({r.descriptionLength || 0})</span></td>
                          <td className="px-3 py-2 text-center">{r.h1Count === 1 ? <CheckCircle2 className="h-4 w-4 text-[#22C55E] inline" /> : <AlertTriangle className="h-4 w-4 text-[#C8A661] inline" />}</td>
                          <td className="px-3 py-2 text-center">{r.ogImage ? <CheckCircle2 className="h-4 w-4 text-[#22C55E] inline" /> : <AlertTriangle className="h-4 w-4 text-[#C8A661] inline" />}</td>
                          <td className="px-3 py-2 text-center">{r.canonical ? <CheckCircle2 className="h-4 w-4 text-[#22C55E] inline" /> : <AlertTriangle className="h-4 w-4 text-[#C8A661] inline" />}</td>
                          <td className="px-3 py-2">
                            {r.issues.length === 0 ? (
                              <span className="text-[#22C55E]">Clean</span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {r.issues.map((iss, j) => (
                                  <span key={j} className="text-xs bg-[#C8A661]/15 text-[#C8A661] px-1.5 py-0.5 rounded">{iss}</span>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <Card className="bg-[#0d1e3a] border-white/10">
      <CardContent className="p-3 text-center">
        <div className="text-xs text-white/60 uppercase tracking-wider">{label}</div>
        <div className="text-2xl font-bold mt-1" style={{ color }}>{value}</div>
      </CardContent>
    </Card>
  );
}
