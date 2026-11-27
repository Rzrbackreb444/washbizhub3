import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Loader2, MapPin, Star, Phone, Globe, Clock, Mail, AlertCircle,
  CheckCircle2, Building2, Sparkles
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured, getClientId } from "@/lib/analytics";

interface Competitor {
  placeId: string;
  name: string;
  address: string;
  lat?: number;
  lng?: number;
  rating?: number;
  reviewCount?: number;
  priceLevel?: number;
  businessStatus: string;
  phone?: string;
  website?: string;
  hoursWeekday?: string[];
  openNow?: boolean;
  photoUrl?: string;
  distanceMiles?: number;
}

interface HoodReport {
  zip: string;
  city?: string;
  state?: string;
  centroid: { lat: number; lng: number };
  competitors: Competitor[];
  summary: {
    total: number;
    operational: number;
    closed: number;
    avgRating: number;
    reviewSum: number;
    topRatedCount: number;
    weakRatedCount: number;
    avgPriceLevel: number;
    medianDistance: number;
    densityLabel: string;
  };
  generatedAt: string;
}

const PRICE_LABEL = (n?: number) => (n === undefined || n < 1) ? "—" : "$".repeat(Math.max(1, n));

function HoodSearchHero() {
  const [, setLocation] = useLocation();
  const [zipInput, setZipInput] = useState("");
  const { toast } = useToast();

  const go = () => {
    const z = zipInput.trim();
    if (!/^\d{5}$/.test(z)) {
      toast({ title: "Need a 5-digit ZIP", variant: "destructive" });
      return;
    }
    setLocation(`/hood/${z}`);
  };

  return (
    <div className="min-h-screen bg-[#0A1628] text-white">
      <Helmet>
        <title>Hood Report — Local Laundromat Market Pulse | WashBizHub</title>
        <meta name="description" content="Free weekly intelligence on the laundromat market in any US ZIP. Real competitor data, ratings, openings, and closures. No account needed." />
        <link rel="canonical" href="https://washbizhub.com/hood" />
      </Helmet>
      <section className="px-4 py-16 sm:py-24">
        <div className="max-w-2xl mx-auto text-center">
          <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-[#C8A661]/15 text-[#C8A661] mb-4">
            Free · Updated weekly
          </Badge>
          <h1 className="text-4xl sm:text-6xl font-bold mb-4" style={{ fontFamily: "Bebas Neue, sans-serif", letterSpacing: 1 }}>
            How's the <span className="text-[#C8A661]">hood</span> doing?
          </h1>
          <p className="text-base sm:text-lg text-white/70 mb-10 max-w-xl mx-auto">
            Real-time pulse on the laundromat market in any US ZIP — competitors, ratings, openings, closures, and what's working.
          </p>
          <div className="flex gap-2 max-w-md mx-auto">
            <Input
              value={zipInput}
              onChange={(e) => setZipInput(e.target.value.replace(/\D/g, '').slice(0, 5))}
              onKeyDown={(e) => e.key === 'Enter' && go()}
              placeholder="Enter a 5-digit ZIP"
              aria-label="Enter a 5-digit US ZIP code"
              inputMode="numeric"
              className="bg-white/5 border-white/20 text-white text-lg h-12"
              data-testid="input-hood-zip"
            />
            <Button
              onClick={go}
              size="lg"
              className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90"
              data-testid="button-hood-go"
            >
              See it
            </Button>
          </div>
          <p className="text-xs text-white/40 mt-4">No signup required. Get weekly updates by email if you want them.</p>
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: string }) {
  return (
    <Card className="bg-[#0d1e3a] border-white/10">
      <CardContent className="p-4">
        <div className="text-2xl sm:text-3xl font-bold" style={{ color: accent || "#fff", fontFamily: "Bebas Neue, sans-serif" }}>{value}</div>
        <div className="text-xs text-white/50 uppercase tracking-wider mt-0.5">{label}</div>
        {sub && <div className="text-xs text-white/40 mt-0.5">{sub}</div>}
      </CardContent>
    </Card>
  );
}

function CompetitorCard({ c }: { c: Competitor }) {
  const closed = c.businessStatus === "CLOSED_PERMANENTLY";
  const weak = !closed && (c.rating || 5) < 3.5;
  const strong = !closed && (c.rating || 0) >= 4.4;
  const accent = closed
    ? "border-white/5 opacity-60"
    : weak
    ? "border-red-500/30"
    : strong
    ? "border-emerald-500/30"
    : "border-white/10";

  return (
    <Card className={`bg-[#0d1e3a] ${accent}`}>
      <CardContent className="p-4">
        <div className="flex gap-4">
          {c.photoUrl && (
            <img
              src={c.photoUrl}
              alt={c.name}
              className="hidden sm:block w-24 h-24 object-cover rounded-md flex-shrink-0"
              loading="lazy"
            />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold truncate" data-testid={`text-comp-name-${c.placeId}`}>{c.name}</h3>
                  {closed && (
                    <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-red-500/20 text-red-400 text-xs">CLOSED</Badge>
                  )}
                  {!closed && c.openNow === true && (
                    <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-emerald-500/20 text-emerald-400 text-xs">OPEN NOW</Badge>
                  )}
                  {!closed && c.openNow === false && (
                    <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-white/10 text-white/60 text-xs">CLOSED NOW</Badge>
                  )}
                  {strong && !closed && (
                    <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-emerald-500/20 text-emerald-400 text-xs">TOP RATED</Badge>
                  )}
                  {weak && (
                    <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-red-500/20 text-red-400 text-xs">VULNERABLE</Badge>
                  )}
                </div>
                <div className="text-xs text-white/55 flex items-center gap-1.5 mt-0.5">
                  <MapPin className="h-3 w-3 flex-shrink-0" />
                  <span className="truncate">{c.address}</span>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                {c.rating !== undefined && (
                  <div className="flex items-center gap-1 justify-end">
                    <Star className="h-3.5 w-3.5 fill-[#FBBF24] text-[#FBBF24]" />
                    <span className="font-bold text-sm">{c.rating.toFixed(1)}</span>
                    {c.reviewCount !== undefined && (
                      <span className="text-xs text-white/40">({c.reviewCount.toLocaleString()})</span>
                    )}
                  </div>
                )}
                {c.distanceMiles !== undefined && (
                  <div className="text-xs text-white/50 mt-0.5">{c.distanceMiles.toFixed(2)} mi</div>
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/60">
              {c.priceLevel !== undefined && c.priceLevel >= 1 && (
                <span>
                  <span className="text-white/40">Price:</span>{" "}
                  <span className="text-emerald-400 font-mono">{PRICE_LABEL(c.priceLevel)}</span>
                </span>
              )}
              {c.phone && (
                <a href={`tel:${c.phone}`} className="flex items-center gap-1 hover:text-[#C8A661]" data-testid={`link-phone-${c.placeId}`}>
                  <Phone className="h-3 w-3" /> {c.phone}
                </a>
              )}
              {c.website && (
                <a
                  href={c.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-[#C8A661] truncate max-w-[200px]"
                  data-testid={`link-website-${c.placeId}`}
                >
                  <Globe className="h-3 w-3 flex-shrink-0" /> Website
                </a>
              )}
              {c.hoursWeekday && c.hoursWeekday.length > 0 && (
                <details className="cursor-pointer">
                  <summary className="flex items-center gap-1 hover:text-[#C8A661] list-none">
                    <Clock className="h-3 w-3" /> Hours
                  </summary>
                  <div className="mt-2 pl-4 text-xs text-white/50 space-y-0.5">
                    {c.hoursWeekday.map((h, i) => <div key={i}>{h}</div>)}
                  </div>
                </details>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function HoodReportView({ zip }: { zip: string }) {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const { data: payload, isLoading, error } = useQuery<{
    report: HoodReport;
    quota: { limit: number; remaining: number };
  }>({
    queryKey: ['/api/hood', zip],
    queryFn: async () => {
      const r = await fetch(`/api/hood/${zip}`);
      const limit = parseInt(r.headers.get("X-Hood-Weekly-Limit") || "-1", 10);
      const remaining = parseInt(r.headers.get("X-Hood-Weekly-Remaining") || "-1", 10);
      if (r.status === 429) {
        const j = await r.json().catch(() => ({}));
        const err: any = new Error(j?.message || "Hood Report weekly limit reached");
        err.status = 429;
        err.upgradeUrl = j?.upgradeUrl || "/pricing?utm_source=hood_quota";
        err.tier = j?.tier;
        throw err;
      }
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j?.error || 'Failed to load Hood Report');
      }
      const report = await r.json();
      return { report, quota: { limit, remaining } };
    },
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
  const data = payload?.report;
  const quota = payload?.quota;

  const subscribeMut = useMutation({
    mutationFn: async (em: string) => {
      const r = await apiRequest('POST', `/api/hood/${zip}/subscribe`, { email: em, clientId: getClientId() });
      const json = await r.json();
      markLeadCaptured(em);
      return json;
    },
    onSuccess: (d: any) => {
      setSubscribed(true);
      toast({
        title: d.alreadySubscribed ? "Already on the list" : "Subscribed",
        description: d.message,
      });
    },
    onError: (e: any) => {
      toast({ title: "Couldn't subscribe", description: e?.message || "Try again", variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0A1628] text-white flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-[#C8A661] mx-auto" />
          <p className="text-sm text-white/60 mt-3">Pulling the hood data for {zip}…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    const e: any = error;
    const isQuota = e?.status === 429;
    return (
      <div className="min-h-screen bg-[#0A1628] text-white flex items-center justify-center px-4">
        <Card className="bg-[#0d1e3a] border-white/10 max-w-md">
          <CardContent className="p-6 text-center">
            <AlertCircle className="h-10 w-10 text-[#C8A661] mx-auto mb-3" />
            <h2 className="text-xl font-bold mb-2">
              {isQuota ? "Weekly limit reached" : `Couldn't load ${zip}`}
            </h2>
            <p className="text-sm text-white/70 mb-4">{e?.message || "Try another ZIP."}</p>
            {isQuota && (
              <Button
                asChild
                className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90"
                data-testid="button-hood-upgrade"
              >
                <a href={e.upgradeUrl}>Unlock unlimited Hood Reports</a>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  const { summary, competitors } = data;
  const cityState = [data.city, data.state].filter(Boolean).join(", ");
  const densityColor = summary.total <= 2 ? "#22C55E" : summary.total <= 5 ? "#2BB5B2" : summary.total <= 10 ? "#FBBF24" : "#EF4444";
  const description = `Live laundromat market data for ZIP ${zip}${cityState ? ` (${cityState})` : ""}: ${summary.total} active competitors, ${summary.avgRating > 0 ? summary.avgRating.toFixed(1) + '-star' : 'unrated'} average, ${summary.weakRatedCount} weak operators. Free.`;

  return (
    <div className="min-h-screen bg-[#0A1628] text-white">
      <Helmet>
        <title>{`${zip} Laundromat Market — Hood Report${cityState ? ' for ' + cityState : ''} | WashBizHub`}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={`https://washbizhub.com/hood/${zip}`} />
        <meta property="og:title" content={`${zip} Hood Report — Laundromat Market${cityState ? ' for ' + cityState : ''}`} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={`https://washbizhub.com/hood/${zip}`} />
      </Helmet>

      {/* Hero */}
      <section className="border-b border-white/10 px-4 sm:px-6 py-8 sm:py-12">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-[#C8A661]/15 text-[#C8A661]">
                  Hood Report · Live data
                </Badge>
                {quota && quota.limit > 0 && quota.remaining >= 0 && (
                  <Badge
                    className="no-default-hover-elevate no-default-active-elevate border-0 bg-white/10 text-white/80"
                    data-testid="badge-hood-quota"
                  >
                    {quota.remaining} of {quota.limit} free ZIPs left this week
                  </Badge>
                )}
                {quota && quota.limit > 0 && quota.remaining === 0 && (
                  <a
                    href="/pricing?utm_source=hood_quota"
                    className="text-xs text-[#C8A661] underline"
                    data-testid="link-hood-upgrade-inline"
                  >
                    Last view — go Pro for unlimited
                  </a>
                )}
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold" style={{ fontFamily: "Bebas Neue, sans-serif", letterSpacing: 1 }}>
                {zip}
                {cityState && <span className="text-white/60 text-2xl sm:text-3xl"> — {cityState}</span>}
              </h1>
              <p className="text-sm text-white/60 mt-2">
                Laundromat market pulse · {summary.total} active competitor{summary.total === 1 ? "" : "s"}
              </p>
            </div>
            <Badge
              className="no-default-hover-elevate no-default-active-elevate border-0 text-base px-4 py-2"
              style={{ background: `${densityColor}25`, color: densityColor }}
              data-testid="badge-density"
            >
              {summary.densityLabel}
            </Badge>
          </div>
        </div>
      </section>

      {/* Stats grid */}
      <section className="px-4 sm:px-6 py-6">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard
            label="Active competitors"
            value={String(summary.total)}
            sub={summary.closed > 0 ? `+${summary.closed} permanently closed` : undefined}
          />
          <StatCard
            label="Avg Google rating"
            value={summary.avgRating > 0 ? summary.avgRating.toFixed(2) : "—"}
            sub={`${summary.reviewSum.toLocaleString()} reviews`}
          />
          <StatCard
            label="Top-rated (4.4★+)"
            value={String(summary.topRatedCount)}
            sub={summary.total > 0 ? `${Math.round((summary.topRatedCount / summary.total) * 100)}% of market` : undefined}
            accent="#22C55E"
          />
          <StatCard
            label="Vulnerable (<3.5★)"
            value={String(summary.weakRatedCount)}
            sub={summary.weakRatedCount > 0 ? "Share to take" : "Tough market"}
            accent={summary.weakRatedCount > 0 ? "#EF4444" : undefined}
          />
        </div>
      </section>

      {/* Email capture — stickiness driver */}
      <section className="px-4 sm:px-6 py-4">
        <div className="max-w-5xl mx-auto">
          <Card className="bg-gradient-to-r from-[#0d1e3a] to-[#0A1628] border-[#C8A661]/30">
            <CardContent className="p-5 flex items-center justify-between gap-4 flex-wrap">
              {subscribed ? (
                <div className="flex items-center gap-3 text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="text-sm">You're on the list. First {zip} digest goes out Monday morning.</span>
                </div>
              ) : (
                <>
                  <div>
                    <div className="text-sm font-bold text-[#C8A661] uppercase tracking-wider flex items-center gap-2">
                      <Mail className="h-4 w-4" /> Weekly {zip} Hood Report
                    </div>
                    <p className="text-xs text-white/70 mt-1">
                      Notified when something moves — new openings, rating drops, closures. One email a week. Unsubscribe anytime.
                    </p>
                  </div>
                  <div className="flex gap-2 flex-1 sm:max-w-sm min-w-[260px]">
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      aria-label={`Email address for ${zip} weekly Hood Report`}
                      className="bg-white/5 border-white/20 text-white"
                      data-testid="input-hood-email"
                    />
                    <Button
                      onClick={() => subscribeMut.mutate(email)}
                      disabled={subscribeMut.isPending || !email.includes("@")}
                      className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90"
                      data-testid="button-hood-subscribe"
                    >
                      {subscribeMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Subscribe"}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Competitor list */}
      <section className="px-4 sm:px-6 py-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#C8A661] mb-3 flex items-center gap-2">
            <Building2 className="h-4 w-4" /> All operators in {zip}
          </h2>
          <div className="grid gap-3">
            {competitors.length === 0 ? (
              <Card className="bg-[#0d1e3a] border-white/10">
                <CardContent className="p-6 text-center text-white/70">
                  <Sparkles className="h-8 w-8 text-[#C8A661] mx-auto mb-3" />
                  <p className="text-base font-semibold mb-1">No active laundromats found in {zip}</p>
                  <p className="text-sm text-white/60 mb-4">This could be a genuinely underserved area — worth a deeper look.</p>
                  <a href={`/cleanbi-explorer?zip=${zip}`}>
                    <Button className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90" data-testid="button-empty-cleanbi">
                      Run a CLEANBI report on {zip}
                    </Button>
                  </a>
                </CardContent>
              </Card>
            ) : competitors.map((c) => (
              <CompetitorCard key={c.placeId} c={c} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA — handoff to CLEANBI */}
      <section className="px-4 sm:px-6 py-8 border-t border-white/10">
        <div className="max-w-5xl mx-auto">
          <Card className="bg-gradient-to-br from-[#0d1e3a] to-[#0A1628] border-[#C8A661]/40">
            <CardContent className="p-6 text-center">
              <h3 className="text-2xl sm:text-3xl font-bold mb-2" style={{ fontFamily: "Bebas Neue, sans-serif", letterSpacing: 1 }}>
                Want a full A–F site score for an address in {zip}?
              </h3>
              <p className="text-sm text-white/70 mb-4 max-w-xl mx-auto">
                CLEANBI uses 17 weighted factors — demographics, competition, real revenue projection — to grade any specific address.
              </p>
              <a href={`/cleanbi-explorer?zip=${zip}`}>
                <Button className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90" data-testid="link-cleanbi-from-hood">
                  Run CLEANBI on a {zip} address
                </Button>
              </a>
            </CardContent>
          </Card>
        </div>
      </section>

      <footer className="px-4 sm:px-6 py-6 text-center text-xs text-white/40">
        Data: Google Places · Refreshed every 6 hours · Generated {new Date(data.generatedAt).toLocaleString()}
      </footer>
    </div>
  );
}

export default function HoodPage() {
  const params = useParams<{ zip?: string }>();
  const zip = params.zip;
  if (!zip || !/^\d{5}$/.test(zip)) return <HoodSearchHero />;
  return <HoodReportView zip={zip} />;
}
