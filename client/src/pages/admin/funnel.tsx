import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { TrendingUp, Users, FileText, Crown, DollarSign, AlertTriangle, ShieldCheck, CheckCircle2, XCircle } from "lucide-react";

interface WindowStats {
  days: number;
  freeGrades: number;
  leadCaptured: number;
  memoPreviewLeads: number;
  reportsPaid: number;
  memosGenerated: number;
  proTrialsStarted: number;
  proPaid: number;
  revenueCents: number;
  leadCaptureRate: number;
  paywallToPaidRate: number;
  trialToPaidRate: number;
}

interface EventFunnelRow {
  product: string;
  clicked: number;
  sessions: number;
  completed: number;
  sessionToPaidRate: number;
}

interface CleanbiFunnelCounts {
  validated: number;
  paywallViewed: number;
  checkoutStarted: number;
  unlocked: number;
  purchased: number;
  refunded: number;
  revenueCents: number;
}

interface CleanbiGateFunnel {
  days: number;
  byOffer: Array<CleanbiFunnelCounts & { offerId: string }>;
  byGateMode: Array<CleanbiFunnelCounts & { gateMode: string }>;
}

interface FunnelData {
  d7: WindowStats;
  d30: WindowStats;
  d90: WindowStats;
  events7d?: EventFunnelRow[];
  events30d?: EventFunnelRow[];
  events90d?: EventFunnelRow[];
  cleanbi7d?: CleanbiGateFunnel;
  cleanbi30d?: CleanbiGateFunnel;
  cleanbi90d?: CleanbiGateFunnel;
  cleanbiGateMode?: string;
  generatedAt: string;
}

interface LaunchCheck {
  id: string;
  label: string;
  pass: boolean;
  detail: string;
}

interface LaunchChecklist {
  gateMode: string;
  environment: string;
  allPassed: boolean;
  checks: LaunchCheck[];
  generatedAt: string;
}

function fmtUsd(cents: number) {
  return `$${(cents / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

function FunnelStep({
  label, value, hint, icon: Icon, dimmed,
}: { label: string; value: string | number; hint?: string; icon: any; dimmed?: boolean }) {
  return (
    <div className={`p-4 rounded-md border ${dimmed ? "border-border/40 bg-muted/30" : "border-border bg-card"}`}
      data-testid={`funnel-step-${label.toLowerCase().replace(/\s+/g, "-")}`}>
      <div className="flex items-center gap-2 mb-1.5">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</span>
      </div>
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
    </div>
  );
}

function WindowCard({ window: w, title }: { window: WindowStats; title: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{title}</span>
          <Badge variant="outline" data-testid={`badge-revenue-${w.days}d`}>{fmtUsd(w.revenueCents)} rev</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <FunnelStep label="Free Grades" value={w.freeGrades.toLocaleString()} icon={TrendingUp} hint="CLEANBI letter + Hood + SiteScore" />{/* copy-guard-ok: admin-only funnel metric label, not user-visible copy */}
          <FunnelStep label="Leads" value={w.leadCaptured.toLocaleString()} icon={Users} hint={`${w.leadCaptureRate}% of grades → email`} />
          <FunnelStep label="Memo Preview Leads" value={w.memoPreviewLeads.toLocaleString()} icon={FileText} dimmed />
          <FunnelStep label="$49 Reports Paid" value={w.reportsPaid.toLocaleString()} icon={FileText} hint={`${w.paywallToPaidRate}% of leads → buyer`} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <FunnelStep label="Memos Generated" value={w.memosGenerated.toLocaleString()} icon={FileText} hint="$129 each (or Pro)" />
          <FunnelStep label="Pro Trials" value={w.proTrialsStarted.toLocaleString()} icon={Crown} />
          <FunnelStep label="Pro Paid" value={w.proPaid.toLocaleString()} icon={Crown} hint={`${w.trialToPaidRate}% trial → paid`} />
        </div>
      </CardContent>
    </Card>
  );
}

function EventFunnelTable({ rows }: { rows: EventFunnelRow[] }) {
  if (!rows || rows.length === 0) {
    return (
      <div className="text-sm text-muted-foreground py-4">
        No checkout events recorded in this window yet.
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-xs uppercase text-muted-foreground">
            <th className="text-left py-2 pr-3">Product</th>
            <th className="text-right py-2 px-3">Clicked</th>
            <th className="text-right py-2 px-3">Sessions</th>
            <th className="text-right py-2 px-3">Paid</th>
            <th className="text-right py-2 pl-3">Session → Paid</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.product} className="border-b last:border-0" data-testid={`row-event-${row.product}`}>
              <td className="py-2 pr-3 font-medium">{row.product}</td>
              <td className="text-right py-2 px-3 tabular-nums">{row.clicked.toLocaleString()}</td>
              <td className="text-right py-2 px-3 tabular-nums">{row.sessions.toLocaleString()}</td>
              <td className="text-right py-2 px-3 tabular-nums">{row.completed.toLocaleString()}</td>
              <td className="text-right py-2 pl-3 tabular-nums">{row.sessionToPaidRate}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const OFFER_LABELS: Record<string, string> = {
  cleanbi_quick_look: "Quick Look",
  cleanbi_full_report: "Full Buyer Report",
  cleanbi_sample: "Sample",
  acquisition_memo: "Acquisition Memo",
  buyer_bundle: "Buyer Bundle",
};

function CleanbiFunnelTable<K extends string>({
  rowsData, keyField, labelFor,
}: { rowsData: Array<CleanbiFunnelCounts & Record<K, string>>; keyField: K; labelFor?: (k: string) => string }) {
  if (!rowsData || rowsData.length === 0) {
    return <div className="text-sm text-muted-foreground py-4">No CLEANBI gate events in this window yet.</div>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-xs uppercase text-muted-foreground">
            <th className="text-left py-2 pr-3">{keyField === "offerId" ? "Offer" : "Gate Mode"}</th>
            <th className="text-right py-2 px-3">Validated</th>
            <th className="text-right py-2 px-3">Paywall</th>
            <th className="text-right py-2 px-3">Checkout</th>
            <th className="text-right py-2 px-3">Unlocked</th>
            <th className="text-right py-2 px-3">Paid</th>
            <th className="text-right py-2 px-3">Refunds</th>
            <th className="text-right py-2 pl-3">Revenue</th>
          </tr>
        </thead>
        <tbody>
          {rowsData.map((row) => (
            <tr key={row[keyField]} className="border-b last:border-0" data-testid={`row-cleanbi-${row[keyField]}`}>
              <td className="py-2 pr-3 font-medium">{labelFor ? labelFor(row[keyField]) : row[keyField]}</td>
              <td className="text-right py-2 px-3 tabular-nums">{row.validated.toLocaleString()}</td>
              <td className="text-right py-2 px-3 tabular-nums">{row.paywallViewed.toLocaleString()}</td>
              <td className="text-right py-2 px-3 tabular-nums">{row.checkoutStarted.toLocaleString()}</td>
              <td className="text-right py-2 px-3 tabular-nums">{row.unlocked.toLocaleString()}</td>
              <td className="text-right py-2 px-3 tabular-nums">{row.purchased.toLocaleString()}</td>
              <td className="text-right py-2 px-3 tabular-nums">{row.refunded.toLocaleString()}</td>
              <td className="text-right py-2 pl-3 tabular-nums">{fmtUsd(row.revenueCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LaunchChecklistCard() {
  const { data, isLoading } = useQuery<LaunchChecklist>({
    queryKey: ["/api/admin/cleanbi-launch-checklist"],
  });
  return (
    <Card data-testid="card-launch-checklist">
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-3 flex-wrap">
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#C8A661]" />
            CLEANBI Production Launch Checklist
          </span>
          {data && (
            <Badge variant={data.allPassed ? "default" : "destructive"} data-testid="badge-checklist-status">
              {data.allPassed ? "All checks pass" : "Action needed"}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-xs text-muted-foreground">
          Verify these before setting <code>CLEANBI_PAID_GATE_MODE=on</code> in production. Current mode:{" "}
          <Badge variant="outline">{data?.gateMode ?? "…"}</Badge> ({data?.environment})
        </p>
        {isLoading && <Skeleton className="h-32 w-full" />}
        {data?.checks.map((check) => (
          <div key={check.id} className="flex items-start gap-2 py-1.5 border-b last:border-0" data-testid={`check-${check.id}`}>
            {check.pass
              ? <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
              : <XCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />}
            <div className="min-w-0">
              <div className="text-sm font-medium">{check.label}</div>
              <div className="text-xs text-muted-foreground">{check.detail}</div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function AdminFunnelPage() {
  const [eventWindow, setEventWindow] = useState<"7d" | "30d" | "90d">("30d");
  const { data, isLoading, error } = useQuery<FunnelData>({
    queryKey: ["/api/admin/funnel-stats"],
    refetchInterval: 60_000,
  });

  return (
    <div className="container mx-auto py-8 px-4 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <DollarSign className="h-7 w-7 text-[#C8A661]" />
          Conversion Funnel
        </h1>
        <p className="text-sm text-muted-foreground">
          Real numbers from <code>usage_quotas</code>, <code>leads</code>, <code>report_purchases</code>, <code>acquisition_memos</code>, <code>users.subscription_*</code>. Refreshes every 60s. For pageview / source-of-traffic numbers see GA4 — this dashboard tracks <strong>revenue events</strong>, not impressions.
        </p>
      </div>

      {isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {error && (
        <Card className="border-destructive/50">
          <CardContent className="pt-6 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <span className="text-sm">Failed to load funnel stats. Are you signed in as admin?</span>
          </CardContent>
        </Card>
      )}

      {data && (
        <>
          <LaunchChecklistCard />
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-3 flex-wrap">
                <span>CLEANBI Paid Gate Funnel — by canonical offer</span>
                <span className="flex items-center gap-2">
                  <Badge variant="outline">gate: {data.cleanbiGateMode || "unknown"}</Badge>
                  <Badge variant="outline">no PII — fingerprints only</Badge>
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground mb-3">
                Address validated → paywall viewed → checkout started → report unlocked → completed purchase (Stripe-authoritative) → automatic refund. The gate-mode split compares shadow-mode traffic with paid-mode traffic.
              </div>
              <Tabs value={eventWindow} onValueChange={(v) => setEventWindow(v as any)}>
                <TabsList data-testid="tabs-cleanbi-window">
                  <TabsTrigger value="7d" data-testid="tab-cleanbi-7d">7 days</TabsTrigger>
                  <TabsTrigger value="30d" data-testid="tab-cleanbi-30d">30 days</TabsTrigger>
                  <TabsTrigger value="90d" data-testid="tab-cleanbi-90d">90 days</TabsTrigger>
                </TabsList>
                {(["7d", "30d", "90d"] as const).map((w) => {
                  const funnel = w === "7d" ? data.cleanbi7d : w === "30d" ? data.cleanbi30d : data.cleanbi90d;
                  return (
                    <TabsContent key={w} value={w} className="mt-3 space-y-5">
                      <CleanbiFunnelTable
                        rowsData={funnel?.byOffer || []}
                        keyField="offerId"
                        labelFor={(k) => OFFER_LABELS[k] || k}
                      />
                      <div>
                        <div className="text-xs uppercase text-muted-foreground font-medium mb-2">Shadow vs paid — by gate mode</div>
                        <CleanbiFunnelTable rowsData={funnel?.byGateMode || []} keyField="gateMode" />
                      </div>
                    </TabsContent>
                  );
                })}
              </Tabs>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-3 flex-wrap">
                <span>Live Checkout Funnel — by product</span>
                <Badge variant="outline">analytics_events</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground mb-3">
                Each click on a "Buy" / "Start trial" CTA → Stripe Checkout session created → webhook-confirmed purchase. Drop-off between Sessions and Paid is the Stripe-page abandonment rate (caught by abandoned-cart email).
              </div>
              <Tabs value={eventWindow} onValueChange={(v) => setEventWindow(v as any)}>
                <TabsList data-testid="tabs-event-window">
                  <TabsTrigger value="7d" data-testid="tab-event-7d">7 days</TabsTrigger>
                  <TabsTrigger value="30d" data-testid="tab-event-30d">30 days</TabsTrigger>
                  <TabsTrigger value="90d" data-testid="tab-event-90d">90 days</TabsTrigger>
                </TabsList>
                <TabsContent value="7d" className="mt-3">
                  <EventFunnelTable rows={data.events7d || []} />
                </TabsContent>
                <TabsContent value="30d" className="mt-3">
                  <EventFunnelTable rows={data.events30d || []} />
                </TabsContent>
                <TabsContent value="90d" className="mt-3">
                  <EventFunnelTable rows={data.events90d || []} />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          <WindowCard window={data.d7} title="Last 7 days" />
          <WindowCard window={data.d30} title="Last 30 days" />
          <WindowCard window={data.d90} title="Last 90 days" />
          <p className="text-xs text-muted-foreground text-center">
            Generated {new Date(data.generatedAt).toLocaleString()}
          </p>
        </>
      )}
    </div>
  );
}
