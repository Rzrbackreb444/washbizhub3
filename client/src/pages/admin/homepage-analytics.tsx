import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { BarChart3, MousePointerClick, RefreshCw, AlertTriangle, UserCheck, UserX, UserPlus, Clock } from "lucide-react";

interface ToolRow {
  label: string;
  clicks: number;
  signedInClicks?: number;
  conversions?: number;
  anonymousConversions?: number;
  conversionRate?: number;
  signedInConversionRate?: number;
}
interface IdentityBreakdown {
  signedIn: number;
  anonymous: number;
  byTier?: Record<string, number>;
}
interface BucketReport {
  id: string;
  label: string;
  totalClicks: number;
  topTools: ToolRow[];
  identity?: IdentityBreakdown;
}
interface AnonLeadFunnelSourceRow {
  source: string;
  leads: number;
  // Median seconds between first anonymous click and the converting
  // lead, scoped to this source. Undefined when the server didn't
  // compute it (e.g. older response shape).
  medianSeconds?: number;
  // 90th percentile seconds between first anonymous click and the
  // converting lead, scoped to this source. Undefined when the server
  // didn't compute it (e.g. older response shape).
  p90Seconds?: number;
}
interface AnonLeadFunnelTimeToConvert {
  medianSeconds: number;
  p90Seconds: number;
  buckets: {
    underHour: number;
    oneToTwentyFourH: number;
    oneToSevenD: number;
    overSevenD: number;
  };
}
interface AnonLeadFunnel {
  anonymousVisitors: number;
  convertedLeads: number;
  conversionRate: number;
  bySource: AnonLeadFunnelSourceRow[];
  timeToConvert?: AnonLeadFunnelTimeToConvert;
  available: boolean;
  error?: string;
}

// Format a non-negative duration in seconds as a short human string:
//   45s · 12m · 3h 20m · 2d 4h · 12d
// Used by the time-to-convert stats so admins can read median/p90 at a
// glance without doing the arithmetic themselves.
function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  const s = Math.round(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const totalMin = Math.round(s / 60);
  const h = Math.floor(totalMin / 60);
  const mr = totalMin % 60;
  if (h < 24) return mr === 0 ? `${h}h` : `${h}h ${mr}m`;
  const totalH = Math.round(s / 3600);
  const d = Math.floor(totalH / 24);
  const hr = totalH % 24;
  if (d < 14) return hr === 0 ? `${d}d` : `${d}d ${hr}h`;
  return `${d}d`;
}
interface WindowReport {
  days: number;
  totalClicks: number;
  buckets: BucketReport[];
  identity?: IdentityBreakdown;
  conversionDef?: string;
  conversionsAvailable?: boolean;
  conversionError?: string;
  anonLeadFunnel?: AnonLeadFunnel;
}

// Stable, readable order for the per-tier breakdown chip row. Any tier
// returned by the server but not in this list is appended afterwards
// so we never silently drop a value (e.g. a future "growth" tier).
const TIER_ORDER = ["free", "basic", "pro", "business", "enterprise", "unknown"] as const;
function orderedTierEntries(byTier: Record<string, number>): Array<[string, number]> {
  const known: Array<[string, number]> = [];
  const seen = new Set<string>();
  for (const t of TIER_ORDER) {
    if (byTier[t] != null) {
      known.push([t, byTier[t]]);
      seen.add(t);
    }
  }
  const extras = Object.entries(byTier).filter(([t]) => !seen.has(t));
  return [...known, ...extras].filter(([, n]) => n > 0);
}
interface ResponseShape {
  configured: boolean;
  source?: "local";
  d7?: WindowReport;
  d30?: WindowReport;
  ga4?: { configured: boolean; d7?: WindowReport; d30?: WindowReport; error?: string; hint?: string };
  missing?: string[];
  hint?: string;
  error?: string;
  generatedAt: string;
}

function pct(n: number, total: number) {
  if (!total) return 0;
  return Math.round((n / total) * 1000) / 10;
}

function IdentityRows({
  identity,
  total,
  testIdPrefix,
}: {
  identity: IdentityBreakdown;
  total: number;
  testIdPrefix: string;
}) {
  const signedShare = pct(identity.signedIn, total);
  const anonShare = pct(identity.anonymous, total);
  const tierEntries = identity.byTier ? orderedTierEntries(identity.byTier) : [];
  return (
    <div className="space-y-1.5 mt-3" data-testid={`${testIdPrefix}-identity`}>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <UserCheck className="h-3.5 w-3.5" /> Signed in
        </span>
        <span className="tabular-nums" data-testid={`${testIdPrefix}-identity-signed-in`}>
          <span className="font-medium text-foreground">{identity.signedIn.toLocaleString()}</span>
          <span className="text-muted-foreground"> · {signedShare}%</span>
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <UserX className="h-3.5 w-3.5" /> Anonymous
        </span>
        <span className="tabular-nums" data-testid={`${testIdPrefix}-identity-anonymous`}>
          <span className="font-medium text-foreground">{identity.anonymous.toLocaleString()}</span>
          <span className="text-muted-foreground"> · {anonShare}%</span>
        </span>
      </div>
      {tierEntries.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-1.5 pt-1"
          data-testid={`${testIdPrefix}-identity-tiers`}
        >
          <span className="text-xs text-muted-foreground mr-1">Signed in by tier:</span>
          {tierEntries.map(([tier, n]) => (
            <Badge
              key={tier}
              variant="secondary"
              data-testid={`${testIdPrefix}-identity-tier-${tier}`}
              title={`${n.toLocaleString()} signed-in clicks from ${tier} users`}
            >
              {tier}: {n.toLocaleString()}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

function BucketCard({ bucket, windowTotal }: { bucket: BucketReport; windowTotal: number }) {
  const share = pct(bucket.totalClicks, windowTotal);
  return (
    <Card data-testid={`card-bucket-${bucket.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <CardTitle className="text-base">{bucket.label}</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5 font-mono">{bucket.id}</p>
          </div>
          <Badge variant="secondary" data-testid={`badge-bucket-share-${bucket.id}`}>
            {share}% of clicks
          </Badge>
        </div>
        <div className="flex items-baseline gap-2 mt-2">
          <span className="text-3xl font-bold tabular-nums" data-testid={`text-bucket-total-${bucket.id}`}>
            {bucket.totalClicks.toLocaleString()}
          </span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider">clicks</span>
        </div>
        {bucket.identity && bucket.totalClicks > 0 && (
          <IdentityRows
            identity={bucket.identity}
            total={bucket.totalClicks}
            testIdPrefix={`bucket-${bucket.id}`}
          />
        )}
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-2 mb-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Top 5 tools
          </p>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Clicks → Conv (signed-in %)
          </p>
        </div>
        {bucket.topTools.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">No clicks recorded in this window.</p>
        ) : (
          <ul className="space-y-1.5">
            {bucket.topTools.map((t, i) => {
              const max = bucket.topTools[0].clicks || 1;
              const w = Math.max(4, Math.round((t.clicks / max) * 100));
              const hasConv = typeof t.conversionRate === "number";
              const signedInClicks = t.signedInClicks ?? 0;
              const conversions = t.conversions ?? 0;
              const anonConv = t.anonymousConversions ?? 0;
              const signedRate = t.signedInConversionRate ?? 0;
              const blendedRate = t.conversionRate ?? 0;
              const hasSignedIn = signedInClicks > 0;
              const tooltip = hasConv
                ? `${conversions} signed-in conversion${conversions === 1 ? "" : "s"} ` +
                  `from ${signedInClicks.toLocaleString()} signed-in click${signedInClicks === 1 ? "" : "s"}` +
                  (anonConv > 0
                    ? ` + ${anonConv.toLocaleString()} anonymous (email-matched) conversion${anonConv === 1 ? "" : "s"}`
                    : "") +
                  ` (of ${t.clicks.toLocaleString()} total clicks). ` +
                  `Blended rate across all clicks: ${blendedRate.toFixed(1)}%.`
                : "";
              return (
                <li key={`${t.label}-${i}`} className="text-sm" data-testid={`row-tool-${bucket.id}-${i}`}>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="truncate font-medium">{t.label}</span>
                    <span className="tabular-nums text-muted-foreground shrink-0 flex items-center gap-2">
                      <span data-testid={`text-tool-clicks-${bucket.id}-${i}`}>
                        {t.clicks.toLocaleString()}
                      </span>
                      {hasConv ? (
                        <span className="flex items-center gap-1.5" title={tooltip}>
                          <Badge
                            variant={signedRate > 0 ? "default" : "secondary"}
                            data-testid={`badge-tool-conversion-${bucket.id}-${i}`}
                          >
                            {hasSignedIn
                              ? `${conversions} · ${signedRate.toFixed(1)}%`
                              : `${conversions} · —`}
                          </Badge>
                          <span
                            className="text-xs text-muted-foreground"
                            data-testid={`text-tool-blended-${bucket.id}-${i}`}
                          >
                            {blendedRate.toFixed(1)}% blended
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${w}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function WindowGrid({ data }: { data: WindowReport }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid={`grid-window-${data.days}d`}>
      {data.buckets.map(b => (
        <BucketCard key={b.id} bucket={b} windowTotal={data.totalClicks} />
      ))}
    </div>
  );
}

export default function AdminHomepageAnalytics() {
  const [windowDays, setWindowDays] = useState<7 | 30>(7);
  const { data, isLoading, isFetching, refetch, error } = useQuery<ResponseShape>({
    queryKey: ["/api/admin/homepage-analytics"],
    staleTime: 60_000,
  });

  const current = windowDays === 7 ? data?.d7 : data?.d30;

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      <div className="flex items-start justify-between gap-3 flex-wrap mb-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2" data-testid="text-page-title">
            <BarChart3 className="h-7 w-7" /> Homepage Tool Clicks
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Which tool buckets and individual cards on the homepage are getting the most clicks. Source:{" "}
            <code className="text-xs">tool_bucket_click</code> events mirrored to our DB from <code className="text-xs">/</code>{" "}
            (sub-minute freshness, no GA4 setup required).
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          data-testid="button-refresh"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      )}

      {error && (
        <Alert variant="destructive" className="mt-6" data-testid="alert-fetch-error">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Could not load report</AlertTitle>
          <AlertDescription>{error instanceof Error ? error.message : "Unknown error"}</AlertDescription>
        </Alert>
      )}

      {data && data.configured && data.error && (
        <Alert variant="destructive" className="mt-6" data-testid="alert-fetch-error-server">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Could not load report</AlertTitle>
          <AlertDescription className="space-y-2">
            <p className="font-mono text-xs break-all">{data.error}</p>
          </AlertDescription>
        </Alert>
      )}

      {data?.ga4?.configured && data.ga4.error && (
        <Alert className="mt-6" data-testid="alert-ga4-error">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>GA4 cross-check unavailable</AlertTitle>
          <AlertDescription className="space-y-2">
            <p className="text-sm">The local report above is unaffected. GA4 returned:</p>
            <p className="font-mono text-xs break-all">{data.ga4.error}</p>
            {data.ga4.hint && <p className="text-sm">{data.ga4.hint}</p>}
          </AlertDescription>
        </Alert>
      )}

      {data?.configured && current && !data.error && (
        <>
          <div className="flex items-center justify-between gap-3 flex-wrap mt-6 mb-4">
            <div className="inline-flex rounded-md border border-border p-0.5 bg-card" data-testid="window-toggle">
              {([7, 30] as const).map(d => (
                <button
                  key={d}
                  onClick={() => setWindowDays(d)}
                  className={`px-3 py-1.5 text-sm font-medium rounded transition-colors ${
                    windowDays === d
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover-elevate"
                  }`}
                  data-testid={`button-window-${d}d`}
                >
                  Last {d} days
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground" data-testid="text-window-total">
              <MousePointerClick className="h-4 w-4" />
              <span className="tabular-nums font-semibold text-foreground">{current.totalClicks.toLocaleString()}</span>
              total bucket clicks
            </div>
          </div>

          {current.identity && current.totalClicks > 0 && (
            <Card className="mb-4" data-testid="card-window-identity">
              <CardContent className="pt-4">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                  Who's clicking (last {current.days} days)
                </p>
                <IdentityRows
                  identity={current.identity}
                  total={current.totalClicks}
                  testIdPrefix="window"
                />
              </CardContent>
            </Card>
          )}

          {current.anonLeadFunnel && (
            <Card className="mb-4" data-testid="card-anon-lead-funnel">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <UserPlus className="h-4 w-4" /> Anonymous → identified-lead funnel
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
                      Distinct anonymous visitors (by <code className="text-xs">wbh_cid</code>{" "}
                      cookie) who clicked a homepage tool card in the last {current.days} days vs.
                      how many of those same visitors <em>later</em> submitted a lead form (matched
                      on <code className="text-xs">leads.client_id</code>, only counted when{" "}
                      <code className="text-xs">leads.created_at</code> ≥ the visitor's first
                      anonymous click). Source breakdown uses{" "}
                      <strong>first-touch</strong> attribution — each converted visitor is credited
                      to the source of their <em>earliest</em> qualifying lead, so the per-source
                      counts always sum to the converted total. Time-to-convert (median, p90, and
                      the &lt;1h / 1–24h / 1–7d / 7d+ histogram) is the gap between each
                      visitor's first anonymous click and that earliest qualifying lead — a
                      tight median means the on-page CTAs are doing the work, a long tail means
                      newsletter / re-engagement is. Reconciles directly against{" "}
                      <code className="text-xs">homepage_tool_clicks</code> and{" "}
                      <code className="text-xs">leads</code>.
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                {!current.anonLeadFunnel.available ? (
                  <Alert variant="destructive" data-testid="alert-anon-funnel-error">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Funnel unavailable</AlertTitle>
                    <AlertDescription>
                      <p className="font-mono text-xs break-all">
                        {current.anonLeadFunnel.error ?? "unknown error"}
                      </p>
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div data-testid="stat-anon-visitors">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Anonymous visitors
                      </p>
                      <p className="text-3xl font-bold tabular-nums mt-1">
                        {current.anonLeadFunnel.anonymousVisitors.toLocaleString()}
                      </p>
                    </div>
                    <div data-testid="stat-converted-leads">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Became identified leads
                      </p>
                      <p className="text-3xl font-bold tabular-nums mt-1">
                        {current.anonLeadFunnel.convertedLeads.toLocaleString()}
                      </p>
                    </div>
                    <div data-testid="stat-conversion-rate">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Conversion rate
                      </p>
                      <p className="text-3xl font-bold tabular-nums mt-1">
                        {current.anonLeadFunnel.conversionRate.toFixed(1)}%
                      </p>
                    </div>
                    {current.anonLeadFunnel.timeToConvert && (
                      <div className="md:col-span-3" data-testid="block-time-to-convert">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" /> Time from first anonymous click to lead
                        </p>
                        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                          <div data-testid="stat-time-median">
                            <p className="text-xs text-muted-foreground uppercase tracking-wider">Median</p>
                            <p className="text-xl font-bold tabular-nums mt-0.5">
                              {formatDuration(current.anonLeadFunnel.timeToConvert.medianSeconds)}
                            </p>
                          </div>
                          <div data-testid="stat-time-p90">
                            <p className="text-xs text-muted-foreground uppercase tracking-wider">p90</p>
                            <p className="text-xl font-bold tabular-nums mt-0.5">
                              {formatDuration(current.anonLeadFunnel.timeToConvert.p90Seconds)}
                            </p>
                          </div>
                          {([
                            ["< 1h",    "underHour",         "stat-bucket-under-hour"],
                            ["1–24h",   "oneToTwentyFourH",  "stat-bucket-1-24h"],
                            ["1–7d",    "oneToSevenD",       "stat-bucket-1-7d"],
                            ["7d+",     "overSevenD",        "stat-bucket-over-7d"],
                          ] as const).map(([label, key, testId]) => {
                            const n = current.anonLeadFunnel!.timeToConvert!.buckets[key];
                            const share = pct(n, current.anonLeadFunnel!.convertedLeads);
                            return (
                              <div key={key} data-testid={testId}>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">{label}</p>
                                <p className="text-xl font-bold tabular-nums mt-0.5">
                                  {n.toLocaleString()}
                                  <span className="text-xs font-normal text-muted-foreground ml-1">· {share}%</span>
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    <div className="md:col-span-3">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                        Converted leads by capture source
                      </p>
                      {current.anonLeadFunnel.bySource.length === 0 ? (
                        <p
                          className="text-sm text-muted-foreground italic"
                          data-testid="text-anon-funnel-no-sources"
                        >
                          {current.anonLeadFunnel.anonymousVisitors === 0
                            ? "No anonymous visitors with a wbh_cid cookie in this window yet."
                            : "No anonymous visitors converted to leads in this window yet."}
                        </p>
                      ) : (
                        <ul className="space-y-1.5" data-testid="list-anon-funnel-sources">
                          {current.anonLeadFunnel.bySource.map((s, i) => {
                            const max = current.anonLeadFunnel!.bySource[0].leads || 1;
                            const w = Math.max(4, Math.round((s.leads / max) * 100));
                            const share = pct(s.leads, current.anonLeadFunnel!.convertedLeads);
                            return (
                              <li
                                key={`${s.source}-${i}`}
                                className="text-sm"
                                data-testid={`row-anon-funnel-source-${s.source}`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <span className="truncate font-medium font-mono text-xs">
                                    {s.source}
                                  </span>
                                  <span className="tabular-nums text-muted-foreground shrink-0 flex items-center gap-2">
                                    <span data-testid={`text-anon-funnel-source-leads-${s.source}`}>
                                      {s.leads.toLocaleString()}
                                    </span>
                                    <span className="text-xs">· {share}%</span>
                                    {s.medianSeconds != null && (
                                      <span
                                        className="text-xs"
                                        title="Median time between first anonymous homepage tool click and the converting lead, for this capture source."
                                        data-testid={`text-anon-funnel-source-median-${s.source}`}
                                      >
                                        · {formatDuration(s.medianSeconds)} median
                                      </span>
                                    )}
                                    {s.p90Seconds != null && (
                                      <span
                                        className="text-xs"
                                        title="90th percentile time between first anonymous homepage tool click and the converting lead, for this capture source. Long tail signal — when p90 is much larger than median, a meaningful slice of converts drag for hours/days."
                                        data-testid={`text-anon-funnel-source-p90-${s.source}`}
                                      >
                                        · {formatDuration(s.p90Seconds)} p90
                                      </span>
                                    )}
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                                  <div
                                    className="h-full bg-primary rounded-full"
                                    style={{ width: `${w}%` }}
                                  />
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <WindowGrid data={current} />

          {current.conversionDef && (
            <p
              className="text-xs text-muted-foreground mt-4 max-w-3xl"
              data-testid="text-conversion-def"
            >
              <span className="font-semibold text-foreground">Conversion %:</span>{" "}
              {current.conversionDef}
              {current.conversionsAvailable === false && current.conversionError && (
                <>
                  {" "}
                  <span className="text-destructive">
                    Conversions unavailable: {current.conversionError}
                  </span>
                </>
              )}
            </p>
          )}

          <p className="text-xs text-muted-foreground mt-6" data-testid="text-generated-at">
            Generated {new Date(data.generatedAt).toLocaleString()} · Source: local DB
            {data.ga4?.configured && !data.ga4.error ? " · GA4 cross-check available" : ""}
          </p>
        </>
      )}
    </div>
  );
}
