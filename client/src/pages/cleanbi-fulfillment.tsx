// /cleanbi/fulfillment/:sessionId — post-checkout polling page.
// Replaces the legacy `/location-reports?session_id=...&success=true` landing
// so paid buyers see clear progress + ETA while their CLEANBI PDF generates,
// instead of a static "thanks" screen that leaves them refreshing manually.
//
// Polls GET /api/cleanbi/reports/session/:sessionId every 4s up to ~5 min.
// On `status === "completed"` swaps to a success card with the PDF link and
// upsell into Pro (matches report-success.tsx cross-sell).
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Loader2, CheckCircle2, FileText, MapPin, AlertCircle, ArrowRight } from "lucide-react";

interface CleanbiSessionStatus {
  id: string;
  status: "pending" | "processing" | "completed" | "failed" | string;
  address?: string;
  reportType?: string;
  cleanbiScore?: number | null;
  cleanbiGrade?: string | null;
  pdfUrl?: string | null;
  createdAt?: string;
  completedAt?: string | null;
}

const POLL_INTERVAL_MS = 4000;
const MAX_POLL_MS = 5 * 60 * 1000; // 5 minutes
const EXPECTED_GENERATION_MS = 90 * 1000; // 90 s typical

export default function CleanbiFulfillmentPage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const [startedAt] = useState(() => Date.now());

  const { data, error, isLoading } = useQuery<CleanbiSessionStatus>({
    queryKey: ["/api/cleanbi/reports/session", sessionId],
    queryFn: async () => {
      const res = await fetch(`/api/cleanbi/reports/session/${sessionId}`, { credentials: "include" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },
    enabled: !!sessionId,
    refetchInterval: (query) => {
      const s = query.state.data?.status;
      if (s === "completed" || s === "failed") return false;
      if (Date.now() - startedAt > MAX_POLL_MS) return false;
      return POLL_INTERVAL_MS;
    },
    staleTime: 0,
  });

  const elapsedMs = Date.now() - startedAt;
  const progressPct = useMemo(() => {
    if (data?.status === "completed") return 100;
    if (data?.status === "failed") return 100;
    const pct = Math.min(95, Math.round((elapsedMs / EXPECTED_GENERATION_MS) * 90));
    return Math.max(8, pct);
  }, [data?.status, elapsedMs]);

  // Force re-render every 2s so progress bar animates while polling
  const [, setTick] = useState(0);
  useEffect(() => {
    if (data?.status === "completed" || data?.status === "failed") return;
    const id = setInterval(() => setTick((t) => t + 1), 2000);
    return () => clearInterval(id);
  }, [data?.status]);

  // Auto-redirect to the PDF the instant the report is ready. Uses an in-tab
  // `window.location.assign` (not `window.open`) because the latter is
  // commonly blocked by popup protections when fired outside a direct user
  // gesture. One-shot via a ref so re-renders during the grace window don't
  // re-fire it. We show a "Opening your report…" line so the user has a
  // visible explanation for the navigation. The success card stays available
  // via browser back if they want the upsell again.
  const [autoRedirecting, setAutoRedirecting] = useState(false);
  const autoRedirectRanRef = useRef(false);
  useEffect(() => {
    if (autoRedirectRanRef.current) return;
    if (data?.status !== "completed" || !data?.pdfUrl) return;
    autoRedirectRanRef.current = true;
    setAutoRedirecting(true);
    // brief delay so the user sees the success state flash before navigating
    const id = setTimeout(() => {
      try { window.location.assign(data.pdfUrl as string); } catch { /* noop */ }
    }, 1200);
    return () => clearTimeout(id);
  }, [data?.status, data?.pdfUrl]);

  const timedOut = elapsedMs > MAX_POLL_MS && data?.status !== "completed" && data?.status !== "failed";

  if (!sessionId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full" data-testid="card-error-no-session">
          <CardHeader>
            <CardTitle>Missing session</CardTitle>
            <CardDescription>This page needs a checkout session id in the URL.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/cleanbi-explorer"><Button data-testid="button-explorer">Back to CLEANBI</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full" data-testid="card-error-fetch">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" />
              <CardTitle>We couldn't find that report</CardTitle>
            </div>
            <CardDescription>
              If you just paid, give it a minute and refresh. Your purchase is recorded — you'll also get the PDF by email.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-2 flex-wrap">
            <Button onClick={() => window.location.reload()} data-testid="button-retry">Refresh</Button>
            <Link href="/account/my-reports"><Button variant="outline" data-testid="button-my-reports">My Reports</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isDone = data?.status === "completed";
  const isFailed = data?.status === "failed";

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <Card data-testid="card-fulfillment">
          <CardHeader>
            <div className="flex items-start gap-3">
              {isDone ? (
                <CheckCircle2 className="w-8 h-8 text-green-500 flex-shrink-0" />
              ) : isFailed ? (
                <AlertCircle className="w-8 h-8 text-destructive flex-shrink-0" />
              ) : (
                <Loader2 className="w-8 h-8 animate-spin text-primary flex-shrink-0" />
              )}
              <div>
                <CardTitle data-testid="text-status-title">
                  {isDone ? "Your CLEANBI report is ready" : isFailed ? "Generation failed" : "Generating your CLEANBI report…"}
                </CardTitle>
                <CardDescription className="mt-1" data-testid="text-status-subtitle">
                  {isDone
                    ? "Download the PDF below — we also emailed you a copy."
                    : isFailed
                    ? "Something went wrong. We've been notified and you have not been charged twice."
                    : timedOut
                    ? "This is taking longer than usual. We'll email you the PDF as soon as it's ready."
                    : "We're crunching 17 factors against your address. Usually 60-90 seconds."}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {data?.address && (
              <div className="flex items-start gap-2 text-sm" data-testid="text-address">
                <MapPin className="w-4 h-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                <span className="font-medium">{data.address}</span>
              </div>
            )}

            {!isDone && !isFailed && (
              <div>
                <Progress value={progressPct} data-testid="progress-generation" />
                <p className="text-xs text-muted-foreground mt-2">
                  {progressPct >= 95
                    ? "Almost there…"
                    : `Step ${Math.min(17, Math.ceil(progressPct / 6))} of 17 — scoring competitors, demographics, traffic & demand`}
                </p>
              </div>
            )}

            {isDone && autoRedirecting && (
              <p className="text-sm text-muted-foreground" data-testid="text-auto-redirect">
                Opening your report now… if nothing happens, use the download button below.
              </p>
            )}

            {isDone && (
              <div className="space-y-3">
                {data?.cleanbiScore != null && (
                  <div className="rounded-md border p-4 bg-card" data-testid="card-score">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">CLEANBI Score</p>
                    <p className="text-3xl font-bold">
                      {data.cleanbiScore}{data.cleanbiGrade ? <span className="text-muted-foreground text-base ml-2">Grade {data.cleanbiGrade}</span> : null}
                    </p>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {data?.pdfUrl && (
                    <a href={data.pdfUrl} target="_blank" rel="noopener">
                      <Button data-testid="button-download-pdf" className="gap-2">
                        <FileText className="w-4 h-4" />
                        Download PDF
                      </Button>
                    </a>
                  )}
                  <Link href="/account/my-reports">
                    <Button variant="outline" data-testid="button-all-reports">All my reports</Button>
                  </Link>
                </div>
              </div>
            )}

            {isFailed && (
              <div className="flex flex-wrap gap-2">
                <Link href="/account/my-reports">
                  <Button variant="outline" data-testid="button-my-reports-failed">My Reports</Button>
                </Link>
                <a href="mailto:support@washbizhub.com?subject=CLEANBI%20report%20failed">
                  <Button data-testid="button-contact-support">Contact support</Button>
                </a>
              </div>
            )}
          </CardContent>
        </Card>

        {isDone && (
          <Card className="mt-6" data-testid="card-upsell-pro">
            <CardHeader>
              <CardTitle className="text-lg">Looking at more than one deal?</CardTitle>
              <CardDescription>
                Pro is unlimited CLEANBI runs + 5 Acquisition Memos a month ($495 value). $149/mo with a 30-day money-back guarantee.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/pricing?intent=cleanbi_success">
                <Button variant="default" className="gap-2" data-testid="button-upgrade-pro">
                  See Pro <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {isLoading && !data && (
          <p className="text-center text-sm text-muted-foreground mt-4">Loading status…</p>
        )}
      </div>
    </div>
  );
}
