import { useEffect, useMemo, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import {
  Loader2, Download, AlertTriangle, CheckCircle2, ExternalLink, Share2,
  Zap, FileText, Building2, Wrench, ShieldCheck, ChevronLeft, Mail,
  Gauge, Landmark, BarChart3, Printer, Lock, ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { LAUNDROMAT_PLAN_PRICE_DOLLARS, LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH } from "@shared/subscription-tiers";

const AADVANTAGE_URL = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

interface PlanResponse {
  id: number;
  slug: string;
  address: string;
  status: "pending_payment" | "pending" | "generating" | "ready" | "failed";
  input: any | null;
  computed: any | null;
  sections: any | null;
  pdfUrl: string | null;
  isShowcase?: boolean;
  generatedAt: string | null;
  createdAt: string | null;
  errorMessage?: string | null;
}

function formatCurrency(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function formatNumber(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
}

export default function LaundromatPlanViewer() {
  const [, params] = useRoute<{ slug: string }>("/laundromat-plan/:slug");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const slug = params?.slug;

  // share token from query string for anonymous owners
  const shareToken = useMemo(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("t");
  }, []);

  const queryUrl = shareToken
    ? `/api/laundromat-plan/${slug}?t=${encodeURIComponent(shareToken)}`
    : `/api/laundromat-plan/${slug}`;

  const { data, isLoading, error } = useQuery<PlanResponse>({
    queryKey: ["/api/laundromat-plan", slug, shareToken],
    queryFn: async () => {
      const res = await fetch(queryUrl, { credentials: "include" });
      if (!res.ok) {
        // Mark hard errors so the polling loop terminates immediately.
        const err: any = new Error(`HTTP ${res.status}`);
        err.status = res.status;
        throw err;
      }
      return res.json();
    },
    enabled: !!slug,
    retry: (failureCount, err: any) => {
      // Stop retrying on auth/not-found — only retry transient errors a couple of times.
      if (err?.status === 403 || err?.status === 404) return false;
      return failureCount < 2;
    },
    refetchInterval: (query) => {
      // Stop polling on terminal data states or on any query error.
      if (query.state.error) return false;
      const status = query.state.data?.status;
      if (status === "ready" || status === "failed") return false;
      return 4000; // poll every 4s while generating
    },
  });

  const handleShare = async () => {
    // Only meaningful for owners who have the token (anon-buyer flow). For
    // logged-in owners viewing without a token, the recipient would 403 — so
    // surface that and skip silent failure.
    if (!shareToken) {
      toast({
        title: "Share link not available",
        description: "Open this plan from the share link in your purchase email to copy a recipient-safe link.",
        variant: "destructive",
      });
      return;
    }
    const url = `${window.location.origin}/laundromat-plan/${slug}?t=${shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied", description: "Share this with your banker, contractor, or partner." });
    } catch {
      toast({ title: "Copy failed", description: url, variant: "destructive" });
    }
  };

  if (!slug) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <p className="text-muted-foreground">Invalid plan link.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#C8A661]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center space-y-3">
            <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
            <h2 className="text-lg font-bold">Plan not found</h2>
            <p className="text-sm text-muted-foreground">
              This plan link is invalid or you don't have access. If you just paid, check your email — the link there is good.
            </p>
            <Button variant="outline" onClick={() => setLocation("/laundromat-planner")}>
              Back to Planner
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // pending_payment, pending, generating → show progress UI
  if (data.status !== "ready" && data.status !== "failed") {
    const pretty =
      data.status === "pending_payment" ? "Waiting for payment confirmation"
      : data.status === "generating" ? "Generating your engineering plan"
      : "Queued for generation";
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-[#C8A661] mx-auto" />
            <div>
              <h2 className="text-lg font-bold mb-1">{pretty}…</h2>
              <p className="text-sm text-muted-foreground">
                {data.address}
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              This page will refresh automatically. The full plan typically takes 30–60 seconds.
              You'll also receive an email with the PDF when it's ready.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (data.status === "failed") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center space-y-3">
            <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
            <h2 className="text-lg font-bold">Generation failed</h2>
            <p className="text-sm text-muted-foreground">
              {data.errorMessage || "Something went wrong. Our team has been notified — your purchase is safe and you'll get an email shortly."}
            </p>
            <Button variant="outline" onClick={() => setLocation("/contact")}>
              Contact Support
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // status === "ready"
  // Field names mirror server/laundromat-plan/types.ts — keep in sync.
  const sections = data.sections || {};
  const computed = data.computed || {};
  const utilityLoad: any = computed.utilityLoad || {};
  const buildCost: any = computed.buildCost || {};
  // server returns projection as ProjectionRow[] — {year, revenue, opex, noi, cumulativeCashFlow}
  const projectionRows: Array<{ year: number; revenue: number; opex: number; noi: number; cumulativeCashFlow?: number }> =
    Array.isArray(computed.projection) ? computed.projection : [];

  return (
    <div className="min-h-screen bg-background print:bg-white">
      <Helmet>
        <title>New Build Plan — {data.address} | WashBizHub</title>
        <meta name="description" content={`Engineering-grade new build plan for ${data.address}. Utility load, MEP narrative, permits, build cost, and 3-year projection.`} />
      </Helmet>

      {/* Header bar */}
      <div className="border-b bg-card sticky top-0 z-40 print:hidden">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={() => setLocation("/laundromat-planner")} className="gap-1" data-testid="button-back-planner">
            <ChevronLeft className="h-4 w-4" /> Planner
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleShare} className="gap-1" data-testid="button-share">
              <Share2 className="h-4 w-4" /> Share
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1" data-testid="button-print">
              <Printer className="h-4 w-4" /> Print
            </Button>
            {data.pdfUrl && (
              <Button asChild size="sm" className="bg-[#C8A661] border-[#C8A661] text-white gap-1" data-testid="button-download-pdf">
                <a href={data.pdfUrl} target="_blank" rel="noopener noreferrer" download>
                  <Download className="h-4 w-4" /> PDF
                </a>
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 md:py-10 space-y-6">
        {/* Title block */}
        <div className="text-center space-y-2">
          <Badge variant="outline" className="text-[#C8A661] border-[#C8A661]/40">
            <FileText className="h-3 w-3 mr-1" /> Engineering-Grade Plan · ${LAUNDROMAT_PLAN_PRICE_DOLLARS} value
          </Badge>
          <h1 className="text-3xl md:text-4xl font-bold" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            New Build Plan
          </h1>
          <p className="text-muted-foreground">{data.address}</p>
          {data.generatedAt && (
            <p className="text-xs text-muted-foreground">Generated {new Date(data.generatedAt).toLocaleDateString()}</p>
          )}
        </div>

        {/* Executive Summary */}
        {sections.executiveSummary && (
          <Card data-testid="section-executive">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Zap className="h-4 w-4 text-[#C8A661]" /> Executive Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm">
                {typeof sections.executiveSummary === "string"
                  ? sections.executiveSummary
                  : sections.executiveSummary.summary || sections.executiveSummary.text || JSON.stringify(sections.executiveSummary)}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Engineering Utility Load */}
        <Card data-testid="section-utility-load">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Gauge className="h-4 w-4 text-[#2BB5B2]" /> Engineering Utility Load
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Peak Gas Demand", value: utilityLoad.peakGasBtuPerHour ? `${formatNumber(utilityLoad.peakGasBtuPerHour)} BTU/hr` : "—", note: "Sized for all gas dryers at full load" },
                { label: "Electrical Service", value: utilityLoad.peakElectricalAmps ? `${formatNumber(utilityLoad.peakElectricalAmps)} A` : "—", note: "208/120V 3-phase typical" },
                { label: "Water Demand", value: utilityLoad.peakWaterGpm ? `${formatNumber(utilityLoad.peakWaterGpm)} GPM` : "—", note: utilityLoad.dailyHotWaterGallons ? `${formatNumber(utilityLoad.dailyHotWaterGallons)} gal/day hot water` : "Peak simultaneous fill" },
                { label: "Sewer Load", value: utilityLoad.sewerDfu ? `${formatNumber(utilityLoad.sewerDfu)} DFU` : "—", note: "Drainage Fixture Units" },
              ].map(item => (
                <div key={item.label} className="p-3 rounded-md bg-muted/30">
                  <p className="text-xl font-bold text-[#2BB5B2]">{item.value}</p>
                  <p className="text-xs font-medium mt-1">{item.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.note}</p>
                </div>
              ))}
            </div>
            {utilityLoad.notes && (
              <p className="text-xs text-muted-foreground italic mt-3">{utilityLoad.notes}</p>
            )}
          </CardContent>
        </Card>

        {/* MEP Narrative */}
        {sections.mepNarrative && (
          <Card data-testid="section-mep">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#C8A661]" /> MEP Narrative
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {Array.isArray(sections.mepNarrative)
                ? sections.mepNarrative.map((para: any, i: number) => (
                    <div key={i}>
                      {para.heading && <h4 className="font-bold mb-1">{para.heading}</h4>}
                      <p className="text-muted-foreground whitespace-pre-wrap">
                        {typeof para === "string" ? para : para.text || para.body || ""}
                      </p>
                    </div>
                  ))
                : typeof sections.mepNarrative === "object"
                ? Object.entries(sections.mepNarrative).map(([key, val]) => (
                    <div key={key}>
                      <h4 className="font-bold mb-1 capitalize">{key.replace(/([A-Z])/g, " $1").trim()}</h4>
                      <p className="text-muted-foreground whitespace-pre-wrap">{String(val)}</p>
                    </div>
                  ))
                : <p className="text-muted-foreground whitespace-pre-wrap">{String(sections.mepNarrative)}</p>}
            </CardContent>
          </Card>
        )}

        {/* Permit Checklist */}
        {sections.permitChecklist && Array.isArray(sections.permitChecklist) && sections.permitChecklist.length > 0 && (
          <Card data-testid="section-permits">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Landmark className="h-4 w-4 text-[#C8A661]" /> Permit Checklist
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm" data-testid="table-permits">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-2 pr-2 font-medium">Permit</th>
                      <th className="text-left py-2 px-2 font-medium">Authority</th>
                      <th className="text-right py-2 px-2 font-medium">Cost</th>
                      <th className="text-right py-2 pl-2 font-medium">Timeline</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sections.permitChecklist.map((p: any, i: number) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="py-2 pr-2 font-medium">{p.permit || p.name || `Permit ${i + 1}`}</td>
                        <td className="py-2 px-2 text-muted-foreground">{p.authority || "Local"}</td>
                        <td className="text-right py-2 px-2">{p.estCost ?? (p.cost != null ? formatCurrency(p.cost) : "—")}</td>
                        <td className="text-right py-2 pl-2 text-muted-foreground">{p.timeline || p.timelineDays || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Build Cost Breakdown */}
        {Object.keys(buildCost).length > 0 && (
          <Card data-testid="section-build-cost">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#C8A661]" /> Build Cost Roll-Up
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1.5 text-sm">
                {[
                  ["Equipment", buildCost.equipmentTotal],
                  ["Build-Out", buildCost.buildOut],
                  ["Plumbing & Electrical", buildCost.plumbingElectrical],
                  ["Permits & Fees", buildCost.permits],
                  ["Signage", buildCost.signage],
                  ["Security Deposit", buildCost.securityDeposit],
                  ["Working Capital", buildCost.workingCapital],
                  ["Contingency (15%)", buildCost.contingency],
                  ["Real Estate", buildCost.realEstate],
                ].filter(([, v]) => v != null && (v as number) > 0).map(([label, v]) => (
                  <div key={label as string} className="flex justify-between">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-medium">{formatCurrency(v as number)}</span>
                  </div>
                ))}
                {buildCost.totalInvestment != null && (
                  <div className="flex justify-between pt-2 mt-2 border-t font-bold">
                    <span>Total Project Cost</span>
                    <span className="text-[#C8A661]">{formatCurrency(buildCost.totalInvestment)}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 3-Year Projection */}
        {projectionRows.length > 0 && (
          <Card data-testid="section-projection">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#22C55E]" /> 3-Year Projection
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground mb-3">
                Conservative ramp curve: ~65% of stabilized revenue in Year 1, ~90% in Year 2, ~100% by Year 3.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm" data-testid="table-projection">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-2 pr-2 font-medium">Year</th>
                      <th className="text-right py-2 px-2 font-medium">Revenue</th>
                      <th className="text-right py-2 px-2 font-medium">OPEX</th>
                      <th className="text-right py-2 px-2 font-medium">NOI</th>
                      <th className="text-right py-2 pl-2 font-medium">Cumulative</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projectionRows.map(yr => (
                      <tr key={yr.year} className="border-b last:border-0">
                        <td className="py-2 pr-2 font-medium">Year {yr.year}</td>
                        <td className="text-right py-2 px-2">{formatCurrency(yr.revenue)}</td>
                        <td className="text-right py-2 px-2 text-muted-foreground">-{formatCurrency(yr.opex)}</td>
                        <td className={`text-right py-2 px-2 font-medium ${yr.noi >= 0 ? "text-[#22C55E]" : "text-destructive"}`}>
                          {formatCurrency(yr.noi)}
                        </td>
                        <td className={`text-right py-2 pl-2 ${(yr.cumulativeCashFlow ?? 0) >= 0 ? "text-[#22C55E]" : "text-destructive"}`}>
                          {yr.cumulativeCashFlow != null ? formatCurrency(yr.cumulativeCashFlow) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Risk Register */}
        {sections.riskRegister && Array.isArray(sections.riskRegister) && sections.riskRegister.length > 0 && (
          <Card data-testid="section-risks">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#FBBF24]" /> Risk Register
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {sections.riskRegister.map((r: any, i: number) => {
                  const sev = (r.severity || r.level || "M").toString().toUpperCase();
                  const sevColor = sev === "H" || sev === "HIGH" ? "#EF4444" : sev === "L" || sev === "LOW" ? "#22C55E" : "#FBBF24";
                  return (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-md bg-muted/30">
                      <Badge variant="outline" style={{ borderColor: `${sevColor}66`, color: sevColor }} className="font-mono">
                        {sev}
                      </Badge>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{r.risk || r.name || r.title || "Risk"}</p>
                        {r.mitigation && <p className="text-xs text-muted-foreground mt-1">Mitigation: {r.mitigation}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Banker Summary */}
        {sections.bankerSummary && (
          <Card data-testid="section-banker">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Landmark className="h-4 w-4 text-[#3B82F6]" /> Banker Summary (SBA-Ready)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm">
                {typeof sections.bankerSummary === "string"
                  ? sections.bankerSummary
                  : sections.bankerSummary.summary || sections.bankerSummary.text || JSON.stringify(sections.bankerSummary, null, 2)}
              </div>
            </CardContent>
          </Card>
        )}

        {/* AAdvantage CTA */}
        <Card className="border-[#C8A661] bg-gradient-to-r from-[#C8A661]/5 to-[#C8A661]/10 print:hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="h-5 w-5 text-[#C8A661]" />
              <h4 className="font-bold text-lg">Get a Real Equipment Quote — AAdvantage Laundry Systems</h4>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              This plan is sized for the equipment list you specified. AAdvantage will quote your exact build,
              source factory-direct from Dexter / Continental Girbau / Speed Queen, and coordinate financing,
              installation, and store design. Serving all 50 states.
            </p>
            <Button asChild className="bg-[#C8A661] border-[#C8A661] text-white gap-2" data-testid="cta-aadvantage">
              <a href={AADVANTAGE_URL} target="_blank" rel="noopener noreferrer">
                Get Your Equipment Quote <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          </CardContent>
        </Card>

        {/* Pro upsell */}
        <Card className="border-[#2BB5B2]/30 print:hidden">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <Lock className="h-5 w-5 text-[#2BB5B2]" />
              <h4 className="font-bold">Building more than one? Go Pro.</h4>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              WashBizHub Pro includes {LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH} New Build Plans every month
              (${LAUNDROMAT_PLAN_PRICE_DOLLARS * LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH} value), unlimited CLEANBI scoring,
              5 Acquisition Memos, and Deal Alerts on new listings — for $149/mo.
            </p>
            <Button asChild variant="outline" className="gap-2" data-testid="cta-upgrade-pro">
              <a href="/pricing">
                See Pro Plans <ArrowRight className="h-4 w-4" />
              </a>
            </Button>
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground text-center italic mt-4">
          Estimates are based on industry benchmarks and your provided inputs. Final loads, permits, and costs must
          be confirmed by a licensed MEP engineer and AHJ-stamped drawings before construction.
        </p>
      </div>
    </div>
  );
}
