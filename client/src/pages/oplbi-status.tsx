/**
 * Status / viewer page for an OPL Valuation. Polls until ready, then renders
 * the executive summary + score + value range and offers PDF download.
 */
import { useEffect, useState } from "react";
import { Link, useRoute, useLocation } from "wouter";
import { Helmet } from "react-helmet-async";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Download, FileText, ArrowLeft, AlertTriangle } from "lucide-react";

export default function OplbiStatus() {
  const [matched, params] = useRoute<{ slug: string }>("/oplbi/:slug");
  const [, qsLoc] = useLocation();
  const slug = params?.slug || new URLSearchParams(typeof window !== "undefined" ? window.location.search : "").get("slug") || "";
  const t = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("t") : null;

  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    let attempts = 0;
    const tick = async () => {
      attempts++;
      try {
        const url = `/api/opl-valuation/${encodeURIComponent(slug)}${t ? `?t=${encodeURIComponent(t)}` : ""}`;
        const res = await fetch(url);
        if (res.status === 403) { setError("This report requires a private share link to view. Check your delivery email."); return; }
        if (!res.ok) throw new Error("not found");
        const json = await res.json();
        if (cancelled) return;
        setData(json);
        if (json.status === "ready" || json.status === "failed") return;
        if (attempts < 60) setTimeout(tick, 5000);
      } catch (e: any) {
        if (attempts < 5) setTimeout(tick, 3000);
        else setError("Could not load report");
      }
    };
    tick();
    return () => { cancelled = true; };
  }, [slug, t]);

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-6 text-center">
          <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
          <h1 className="text-xl font-bold mb-2">{error}</h1>
          <Link href="/oplbi"><Button variant="outline" className="mt-4">Back to OPL BI</Button></Link>
        </Card>
      </div>
    );
  }
  if (!data) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-[#C8A661]" /></div>;
  }

  const ready = data.status === "ready";
  const failed = data.status === "failed";
  const sections = data.sections || {};
  const cover = sections.cover || {};

  return (
    <div className="min-h-screen bg-background">
      <Helmet><title>{data.plantName ? `${data.plantName} — OPL Valuation` : "OPL Valuation"}</title></Helmet>
      <div className="bg-[#0A1628] text-white">
        <div className="container mx-auto max-w-5xl px-4 py-10">
          <Link href="/oplbi"><Button variant="ghost" className="text-white/70 mb-3"><ArrowLeft className="h-4 w-4 mr-2" />OPL BI</Button></Link>
          <Badge className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661] mb-3">{(data.tier || "").toUpperCase().replace("_", " ")}</Badge>
          <h1 className="text-3xl md:text-4xl font-bold mb-1" data-testid="text-status-plant-name">{data.plantName || "OPL Plant"}</h1>
          {data.plantAddress && <p className="text-white/70 mb-4">{data.plantAddress}</p>}

          {!ready && !failed && (
            <Card className="bg-white/10 border-white/20 text-white p-6 mt-6">
              <div className="flex items-center gap-3"><Loader2 className="h-6 w-6 animate-spin text-[#C8A661]" />
                <div>
                  <p className="font-semibold">Building your report…</p>
                  <p className="text-sm text-white/70">We'll email you when it's done. This page will refresh automatically.</p>
                </div>
              </div>
            </Card>
          )}

          {failed && (
            <Card className="bg-red-500/10 border-red-500/30 text-white p-6 mt-6">
              <p className="font-semibold mb-1">Report build failed</p>
              <p className="text-sm text-white/80">Reply to your delivery email and we'll get this sorted within 1 business day.</p>
            </Card>
          )}

          {ready && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
              <Card className="bg-white/10 border-white/20 text-white p-4">
                <p className="text-xs text-white/60 uppercase tracking-wider mb-1">OPL Score</p>
                <p className="text-3xl font-bold" data-testid="text-status-score">{data.oplScore}<span className="text-sm text-[#C8A661]">/100</span></p>
              </Card>
              <Card className="bg-white/10 border-white/20 text-white p-4">
                <p className="text-xs text-white/60 uppercase tracking-wider mb-1">Grade</p>
                <p className="text-3xl font-bold text-[#C8A661]" data-testid="text-status-grade">{data.grade}</p>
              </Card>
              <Card className="bg-white/10 border-white/20 text-white p-4">
                <p className="text-xs text-white/60 uppercase tracking-wider mb-1">Value Range</p>
                <p className="text-lg font-bold" data-testid="text-status-value">${(data.estimatedValueLow || 0).toLocaleString()} – ${(data.estimatedValueHigh || 0).toLocaleString()}</p>
                <p className="text-xs text-[#C8A661]">mid ${(data.estimatedValueMid || 0).toLocaleString()}</p>
              </Card>
            </div>
          )}
        </div>
      </div>

      {ready && (
        <div className="container mx-auto max-w-5xl px-4 py-10 space-y-6">
          {sections.executiveSummary && (
            <Card className="p-6">
              <h2 className="text-xs uppercase tracking-wider text-[#C8A661] font-bold mb-2">Executive Summary</h2>
              <p className="text-lg font-semibold mb-3">{sections.executiveSummary.headline}</p>
              <ul className="space-y-2 text-sm">
                {sections.executiveSummary.bullets?.map((b: string, i: number) => (
                  <li key={i} className="flex gap-2"><span className="text-[#C8A661]">•</span><span>{b}</span></li>
                ))}
              </ul>
              {sections.executiveSummary.bottomLine && (
                <p className="mt-4 text-sm font-medium text-foreground/90 border-t pt-4">{sections.executiveSummary.bottomLine}</p>
              )}
            </Card>
          )}

          {sections.recommendation && (
            <Card className="p-6 border-[#C8A661] border-2">
              <h2 className="text-xs uppercase tracking-wider text-[#C8A661] font-bold mb-2">Recommendation</h2>
              <p className="text-lg font-semibold mb-3">${sections.recommendation.valueLow?.toLocaleString()} – ${sections.recommendation.valueHigh?.toLocaleString()} (mid ${sections.recommendation.valueMid?.toLocaleString()})</p>
              <p className="text-sm text-muted-foreground mb-4">{sections.recommendation.rationale}</p>
              <p className="text-xs uppercase tracking-wider text-[#C8A661] font-bold mb-2">Next Steps</p>
              <ul className="space-y-1.5 text-sm">
                {sections.recommendation.nextSteps?.map((s: string, i: number) => (<li key={i} className="flex gap-2"><span className="text-[#C8A661]">→</span>{s}</li>))}
              </ul>
            </Card>
          )}

          <div className="flex justify-center pt-4">
            <a href={`/api/opl-valuation/${encodeURIComponent(slug)}/pdf${t ? `?t=${encodeURIComponent(t)}` : ""}`} target="_blank" rel="noreferrer">
              <Button size="lg" className="bg-[#C8A661] text-[#0A1628] hover:bg-[#b59550]" data-testid="button-download-pdf">
                <Download className="h-4 w-4 mr-2" />Download Full PDF
              </Button>
            </a>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            <FileText className="h-3 w-3 inline mr-1" />
            Educational use only — not financial, legal, or investment advice. Verify all numbers against operator-supplied documentation.
          </p>
        </div>
      )}
    </div>
  );
}
