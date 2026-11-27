/**
 * Deal Workspace — one acquisition target, its whole journey in one place.
 *
 * Renders the persistent `deal` spine: CLEANBI score, economics, simulator
 * verdict, memo + SBA status, and the SINGLE next action (server-computed via
 * /api/deals/:id/next-cta). Three entry modes share this view:
 *   - owned : /deals/:id          (auth, owner-scoped)
 *   - demo  : /deals/demo         (public showcase — 740 Myrtle Ave)
 *   - share : /deals/share/:token (public, tokenized)
 */
import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import type { NextCta } from "@shared/next-cta";
import {
  ArrowRight,
  Check,
  Lock,
  MapPin,
  Share2,
  Loader2,
  TrendingUp,
  FileText,
  Landmark,
  Trophy,
  Sparkles,
} from "lucide-react";

interface DealShape {
  id: number;
  address: string;
  name?: string | null;
  stage: string;
  status: string;
  cleanbiScore?: number | null;
  cleanbiGrade?: string | null;
  cleanbiData?: any;
  askingPrice?: number | null;
  monthlyRent?: number | null;
  annualRevenue?: number | null;
  simulatorData?: any;
  simulatedAt?: string | null;
  memoId?: number | null;
  memoSlug?: string | null;
  memoStatus?: string | null;
  hasSbaPack?: boolean | null;
  valuationLow?: number | null;
  valuationHigh?: number | null;
  valuationData?: any;
  valuedAt?: string | null;
  equipmentValue?: number | null;
  equipmentData?: any;
  equipmentAppraisedAt?: string | null;
  shareToken?: string | null;
  isShowcase?: boolean | null;
  kind?: string | null;
  consultationVerdict?: any;
  consultationData?: any;
  consultedAt?: string | null;
}

const KIND_LABELS: Record<string, string> = {
  acquisition: "Acquisition",
  "new-build": "New Build",
  retool: "Retool",
  lease: "Lease",
  operate: "Operate",
};

const money = (n?: number | null) =>
  n == null ? "—" : `$${Math.round(n).toLocaleString()}`;

const STAGES = [
  { key: "scored", label: "Scored", icon: MapPin, done: (d: DealShape) => d.cleanbiScore != null },
  { key: "simulated", label: "Simulated", icon: TrendingUp, done: (d: DealShape) => !!d.simulatedAt },
  { key: "memo", label: "Memo", icon: FileText, done: (d: DealShape) => !!d.memoId || !!d.memoSlug },
  { key: "sba", label: "SBA Pack", icon: Landmark, done: (d: DealShape) => !!d.hasSbaPack },
  { key: "closing", label: "Close", icon: Trophy, done: (d: DealShape) => ["closing", "owned"].includes(d.stage) },
];

interface Props {
  dealId?: string;
  token?: string;
  demo?: boolean;
}

export default function DealWorkspace({ dealId, token, demo }: Props) {
  const { toast } = useToast();
  const isPublic = demo || !!token;
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const queryKey = demo
    ? ["/api/deals/demo"]
    : token
    ? ["/api/deals/share", token]
    : ["/api/deals", dealId];

  const { data: deal, isLoading, error } = useQuery<DealShape>({
    queryKey,
    retry: false,
  });

  // Owner-only: server-computed single next step for THIS deal.
  const { data: ctaResp } = useQuery<{ cta: NextCta | null }>({
    queryKey: ["/api/deals", dealId, "next-cta"],
    enabled: !isPublic && !!dealId,
    retry: false,
  });

  const shareMut = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/deals/${dealId}/share`, {});
      return (await res.json()) as { shareToken: string };
    },
    onSuccess: (data) => {
      const url = `${window.location.origin}/deals/share/${data.shareToken}`;
      setShareUrl(url);
      navigator.clipboard?.writeText(url).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ["/api/deals", dealId] });
      toast({ title: "Share link copied", description: url });
    },
    onError: () =>
      toast({ title: "Couldn't create share link", variant: "destructive" }),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#07101F]">
        <Loader2 className="h-6 w-6 animate-spin text-[#C8A661]" />
      </div>
    );
  }

  if (error || !deal) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#07101F] px-6 text-center">
        <p className="text-lg font-semibold text-white">This deal isn't available.</p>
        <p className="text-sm text-white/60">It may be private, archived, or the link expired.</p>
        <Link href="/cleanbi">
          <Button className="bg-[#C8A661] text-[#0A1628] font-bold" data-testid="button-start-analysis">
            Score an address <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </div>
    );
  }

  const cta = ctaResp?.cta;
  const sim = deal.simulatorData || {};

  return (
    <div className="min-h-screen bg-[#07101F] text-white">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C8A661]">
              {isPublic
                ? "Sample deal — end to end"
                : deal.kind && KIND_LABELS[deal.kind]
                ? `${KIND_LABELS[deal.kind]} project`
                : "Your target"}
            </p>
            <h1 className="mt-1 text-2xl font-bold leading-tight" data-testid="text-deal-name">
              {deal.name || deal.address}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/60">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {deal.address}
            </p>
          </div>
          {!isPublic && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => shareMut.mutate()}
              disabled={shareMut.isPending}
              className="border-[#C8A661]/40 bg-transparent text-white hover:bg-white/5"
              data-testid="button-share-deal"
            >
              {shareMut.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Share2 className="mr-2 h-4 w-4" />
              )}
              Share
            </Button>
          )}
        </div>

        {/* Stage tracker */}
        <div className="mt-6 flex items-center gap-1 overflow-x-auto pb-1">
          {STAGES.map((s, i) => {
            const done = s.done(deal);
            const Icon = s.icon;
            return (
              <div key={s.key} className="flex items-center gap-1 shrink-0">
                <div
                  className={`flex items-center gap-2 rounded-md px-3 py-2 ${
                    done ? "bg-[#C8A661]/15 text-[#C8A661]" : "bg-white/5 text-white/40"
                  }`}
                  data-testid={`stage-${s.key}`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                  <span className="text-xs font-semibold">{s.label}</span>
                </div>
                {i < STAGES.length - 1 && (
                  <ArrowRight className="h-3 w-3 text-white/20" />
                )}
              </div>
            );
          })}
        </div>

        {/* CLEANBI + economics */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Card className="border-[#C8A661]/20 bg-[#0A1628] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C8A661]">
              CLEANBI Score
            </p>
            <div className="mt-2 flex items-end gap-3">
              <span className="text-4xl font-bold tabular-nums" data-testid="text-cleanbi-score">
                {deal.cleanbiScore ?? "—"}
              </span>
              {deal.cleanbiGrade && (
                <Badge className="mb-1.5 bg-[#C8A661] text-[#0A1628]">{deal.cleanbiGrade}</Badge>
              )}
            </div>
            {deal.cleanbiData?.summary && (
              <p className="mt-3 text-sm leading-relaxed text-white/70">
                {deal.cleanbiData.summary}
              </p>
            )}
          </Card>

          <Card className="border-white/10 bg-[#0A1628] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-white/50">
              Deal economics
            </p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-white/60">Asking price</dt>
                <dd className="font-semibold tabular-nums" data-testid="text-asking-price">{money(deal.askingPrice)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-white/60">Annual revenue</dt>
                <dd className="font-semibold tabular-nums">{money(deal.annualRevenue)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-white/60">Monthly rent</dt>
                <dd className="font-semibold tabular-nums">{money(deal.monthlyRent)}</dd>
              </div>
            </dl>
          </Card>
        </div>

        {/* Supplemental value — business valuation + equipment (not gauntlet stages) */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {/* Business valuation */}
          <Card className="border-white/10 bg-[#0A1628] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-white/50">
              Business valuation
            </p>
            {deal.valuationLow != null || deal.valuationHigh != null ? (
              <>
                <p className="mt-2 text-2xl font-bold tabular-nums text-[#C8A661]" data-testid="text-valuation-range">
                  {money(deal.valuationLow)} – {money(deal.valuationHigh)}
                </p>
                {deal.valuationData?.ebitdaMultiple != null && (
                  <p className="mt-2 text-sm text-white/60">
                    {deal.valuationData.ebitdaMultiple}x EBITDA
                    {deal.valuationData.ebitda != null ? ` · ${money(deal.valuationData.ebitda)} EBITDA` : ""}
                  </p>
                )}
                {!isPublic && (
                  <Link href={`/valuation-calculator?dealId=${deal.id}&address=${encodeURIComponent(deal.address)}`}>
                    <Button size="sm" variant="outline" className="mt-3 border-white/20 bg-transparent text-white hover:bg-white/5" data-testid="link-update-valuation">
                      Update valuation <ArrowRight className="ml-2 h-3.5 w-3.5" />
                    </Button>
                  </Link>
                )}
              </>
            ) : !isPublic ? (
              <>
                <p className="mt-2 text-sm leading-relaxed text-white/60">
                  Get an EBITDA-multiple business value calibrated to this location's CLEANBI score.
                </p>
                <Link href={`/valuation-calculator?dealId=${deal.id}&address=${encodeURIComponent(deal.address)}`}>
                  <Button size="sm" className="mt-3 bg-[#C8A661] font-bold text-[#0A1628]" data-testid="link-run-valuation">
                    Run a valuation <ArrowRight className="ml-2 h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            ) : (
              <p className="mt-2 text-sm text-white/40">Not yet valued.</p>
            )}
          </Card>

          {/* Equipment value */}
          <Card className="border-white/10 bg-[#0A1628] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-white/50">
              Equipment value
            </p>
            {deal.equipmentValue != null ? (
              <>
                <div className="mt-2 flex items-end gap-2">
                  <span className="text-2xl font-bold tabular-nums text-[#C8A661]" data-testid="text-equipment-value">
                    {money(deal.equipmentValue)}
                  </span>
                  {Array.isArray(deal.equipmentData?.items) && (
                    <span className="mb-1 text-xs text-white/50">
                      {deal.equipmentData.items.length} machine{deal.equipmentData.items.length === 1 ? "" : "s"}
                    </span>
                  )}
                </div>
                {!isPublic && (
                  <Link href={`/machine-scanner?dealId=${deal.id}`}>
                    <Button size="sm" variant="outline" className="mt-3 border-white/20 bg-transparent text-white hover:bg-white/5" data-testid="link-update-equipment">
                      Appraise more <ArrowRight className="ml-2 h-3.5 w-3.5" />
                    </Button>
                  </Link>
                )}
              </>
            ) : !isPublic ? (
              <>
                <p className="mt-2 text-sm leading-relaxed text-white/60">
                  Snap photos of the machines — fair-market value across 71 models.
                </p>
                <Link href={`/machine-scanner?dealId=${deal.id}`}>
                  <Button size="sm" className="mt-3 bg-[#C8A661] font-bold text-[#0A1628]" data-testid="link-appraise-equipment">
                    Appraise equipment <ArrowRight className="ml-2 h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            ) : (
              <p className="mt-2 text-sm text-white/40">Not yet appraised.</p>
            )}
          </Card>
        </div>

        {/* Simulator verdict */}
        {deal.simulatedAt && (
          <Card className="mt-4 border-white/10 bg-[#0A1628] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-white/50">
              Simulator verdict
            </p>
            <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Metric label="NOI yr 1" value={money(sim.noiYear1)} />
              <Metric label="SDE" value={money(sim.sde)} />
              <Metric label="DSCR" value={sim.dscr != null ? `${sim.dscr}x` : "—"} />
              <Metric
                label="Cash-on-cash"
                value={sim.cashOnCash != null ? `${Math.round(sim.cashOnCash * 100)}%` : "—"}
              />
            </div>
            {sim.verdict && (
              <p className="mt-3 text-sm leading-relaxed text-white/70">{sim.verdict}</p>
            )}
          </Card>
        )}

        {/* Memo status */}
        {(deal.memoId || deal.memoSlug) && (
          <Card className="mt-4 flex flex-wrap items-center justify-between gap-3 border-white/10 bg-[#0A1628] p-5">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-[#C8A661]" />
              <div>
                <p className="text-sm font-semibold">Acquisition Memo</p>
                <p className="text-xs text-white/50">
                  {deal.memoStatus === "ready" ? "Ready to read" : "Generating…"}
                </p>
              </div>
            </div>
            {deal.memoSlug && !isPublic && (
              <Link href={`/acquisition-memo/${deal.memoSlug}`}>
                <Button size="sm" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/5" data-testid="link-open-memo">
                  Open memo <ArrowRight className="ml-2 h-3.5 w-3.5" />
                </Button>
              </Link>
            )}
          </Card>
        )}

        {/* Consultation verdict — the authoritative advisory call */}
        {deal.consultedAt && (() => {
          const v = deal.consultationVerdict || {};
          const rec = v.recommendation || v.verdict || v.call;
          const headline = v.headline || v.title;
          const summary = v.summary || v.overview || v.bottomLine;
          const recTone =
            typeof rec === "string" && /buy|go|proceed|strong/i.test(rec)
              ? "border-emerald-500/40 text-emerald-300"
              : typeof rec === "string" && /avoid|pass|no|walk/i.test(rec)
              ? "border-red-500/40 text-red-300"
              : "border-[#C8A661]/40 text-[#C8A661]";
          return (
            <Card className="mt-4 border-white/10 bg-[#0A1628] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/50">
                  <Sparkles className="h-4 w-4 text-[#C8A661]" />
                  WashBizHub Consultation
                </p>
                {rec && (
                  <Badge variant="outline" className={`bg-transparent ${recTone}`} data-testid="badge-consultation-verdict">
                    {String(rec)}
                  </Badge>
                )}
              </div>
              {headline && (
                <p className="mt-3 text-base font-bold leading-snug" data-testid="text-consultation-headline">
                  {headline}
                </p>
              )}
              {summary && (
                <p className="mt-2 text-sm leading-relaxed text-white/70" data-testid="text-consultation-summary">
                  {summary}
                </p>
              )}
              {!isPublic && (
                <Link href={`/washbizhub-consulting?dealId=${deal.id}&address=${encodeURIComponent(deal.address)}`}>
                  <Button size="sm" variant="outline" className="mt-4 border-white/20 bg-transparent text-white hover:bg-white/5" data-testid="link-open-consultation">
                    Open the full consultation <ArrowRight className="ml-2 h-3.5 w-3.5" />
                  </Button>
                </Link>
              )}
            </Card>
          );
        })()}

        {/* Next action */}
        {!isPublic && cta && (
          <Card className="mt-6 border-[#C8A661]/40 bg-gradient-to-br from-[#0A1628] to-[#07101F] p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C8A661]">Next step</p>
            <p className="mt-1 text-lg font-bold">{cta.headline}</p>
            <p className="mt-1 text-sm leading-relaxed text-white/70">{cta.sub}</p>
            <Link href={cta.href}>
              <Button className="mt-4 bg-[#C8A661] font-bold text-[#0A1628]" data-testid={`button-deal-next-${cta.id}`}>
                {cta.cta} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </Card>
        )}

        {/* Public CTA — drive cold visitors into the funnel */}
        {isPublic && (
          <Card className="mt-6 border-[#C8A661]/40 bg-gradient-to-br from-[#0A1628] to-[#07101F] p-6 text-center">
            <Lock className="mx-auto h-5 w-5 text-[#C8A661]" />
            <p className="mt-2 text-lg font-bold">Run this on your own target</p>
            <p className="mt-1 text-sm leading-relaxed text-white/70">
              Score any address free, then carry it all the way to a bank-ready deal.
            </p>
            <Link href="/cleanbi">
              <Button className="mt-4 bg-[#C8A661] font-bold text-[#0A1628]" data-testid="button-public-start">
                Score my address — free <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </Card>
        )}

        {shareUrl && (
          <p className="mt-4 break-all text-center text-xs text-white/40">{shareUrl}</p>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-white/50">{label}</p>
      <p className="text-lg font-bold tabular-nums">{value}</p>
    </div>
  );
}
