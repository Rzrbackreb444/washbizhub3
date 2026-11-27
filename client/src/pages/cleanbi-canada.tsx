import { useState } from "react";
import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { MapPin, Loader2, ArrowRight, Info, CheckCircle2, AlertTriangle, Star } from "lucide-react";

interface ScoreResult {
  ok: true;
  address: string;
  coordinates: { lat: number; lng: number };
  city: string | null;
  province: string | null;
  postalCode: string | null;
  cleanbiScore: number;
  grade: string;
  breakdown: { renter: number; income: number; density: number; competition: number };
  demographics: {
    medianHouseholdIncome: number;
    renterPercentage: number;
    populationDensity: number;
    medianAge: number;
    dataSource: 'city' | 'province';
    matchedRegion: string;
  };
  competition: {
    count: number;
    nearestDistanceMeters: number | null;
    competitors: Array<{ name: string; distanceMeters: number; rating: number; reviewCount: number }>;
  };
  recommendations: string[];
  coverageNote: string;
}

const GRADE_COLORS: Record<string, string> = {
  'A': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'B': 'bg-sky-500/20 text-sky-300 border-sky-500/30',
  'C': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'Needs Work': 'bg-red-500/20 text-red-300 border-red-500/30',
};

function fmtCurrency(n: number): string {
  return `CA$${n.toLocaleString()}`;
}
function fmtMeters(m: number | null): string {
  if (m == null) return '—';
  if (m < 1000) return `${m} m`;
  return `${(m / 1000).toFixed(2)} km`;
}

export default function CleanBICanadaPage() {
  const { toast } = useToast();
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScoreResult | null>(null);

  async function handleScore(e?: React.FormEvent) {
    e?.preventDefault();
    if (!address.trim() || address.length < 5) {
      toast({ title: 'Address too short', description: 'Include city + province (e.g. "123 King St W, Toronto, ON").', variant: 'destructive' });
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/cleanbi-canada/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast({ title: 'Could not score that address', description: data.error || 'Try including the city and province.', variant: 'destructive' });
        return;
      }
      setResult(data);
    } catch {
      toast({ title: 'Network error', description: 'Try again in a moment.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <SEO
        title="CLEANBI Canada — Free Laundromat Location Grade for Canadian Addresses"
        description="Score any Canadian laundromat address free. StatsCan 2021 Census demographics + Google Places competitor density. Toronto, Vancouver, Montreal, Calgary, Edmonton — full national coverage."
        canonicalUrl="https://washbizhub.com/cleanbi-canada"
        keywords={["cleanbi canada", "canadian laundromat location score", "laundromat canada demographics", "buy a laundromat canada", "toronto laundromat location", "vancouver laundromat", "montreal laundromat"]}
      />
      <div className="min-h-screen bg-[#09152B]">
        {/* HERO */}
        <section className="relative">
          <div className="absolute inset-0 bg-gradient-to-b from-[#0A1628] via-[#09152B] to-[#09152B]" />
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 pt-12 pb-8">
            <div className="flex items-center gap-2 mb-4">
              <Badge className="bg-red-500/20 text-red-300 border-red-500/30 text-xs font-bold tracking-widest no-default-active-elevate">CANADA · LITE V0.1</Badge>
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-xs font-bold tracking-widest no-default-active-elevate">FREE · NO SIGNUP</Badge>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold text-white leading-tight mb-4" data-testid="text-hero-title">
              Score a <span className="text-[#C8A661]">Canadian</span> laundromat address
            </h1>
            <p className="text-lg text-white/70 max-w-2xl leading-relaxed mb-2">
              Real StatsCan 2021 Census demographics, real Google Places competitor scan,
              same scoring math we use for 35,000+ US locations.
            </p>
            <p className="text-sm text-white/50 mb-8">
              Buying or operating in Canada? Drop an address — get a grade in 5 seconds. No card, no signup.
            </p>

            <form onSubmit={handleScore} className="flex flex-col sm:flex-row gap-2 mb-3" data-testid="form-score">
              <div className="flex-1 relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40 pointer-events-none" />
                <Input
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder='e.g. "123 King St W, Toronto, ON" or "M5V 3J7"'
                  className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-white/40 h-12 text-base"
                  data-testid="input-address"
                />
              </div>
              <Button
                type="submit"
                size="lg"
                disabled={loading}
                className="bg-[#C8A661] text-[#0A1628] hover:bg-[#b8975a] font-bold shrink-0"
                data-testid="button-score"
              >
                {loading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Scoring…</>) : (<>Score it<ArrowRight className="w-4 h-4 ml-2" /></>)}
              </Button>
            </form>

            <p className="text-xs text-white/40 flex items-start gap-2 max-w-2xl">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>
                Lite v0.1 covers the 4 location factors that work cross-border (renter %, income, density,
                competition). Full 17-factor scoring + Acquisition Memos for Canada arriving Q3 — drop a real
                address now and your result will be re-scored automatically when we ship the upgrade.
              </span>
            </p>
          </div>
        </section>

        {/* RESULT */}
        {result && (
          <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-16">
            <Card className="bg-white/[0.04] border-white/10 p-6 sm:p-8 mb-6" data-testid="card-result">
              <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
                <div className="flex-1 min-w-[240px]">
                  <p className="text-xs text-white/50 mb-1">CLEANBI Canada · Lite</p>
                  <h2 className="text-xl font-bold text-white mb-1" data-testid="text-result-address">{result.address}</h2>
                  <p className="text-xs text-white/40">{result.coverageNote}</p>
                </div>
                <div className="text-right">
                  <Badge className={`${GRADE_COLORS[result.grade] || GRADE_COLORS['C']} text-2xl font-bold px-4 py-2 no-default-active-elevate`} data-testid="badge-grade">
                    {result.grade}
                  </Badge>
                  <p className="text-3xl font-bold text-white mt-2" data-testid="text-score">{result.cleanbiScore}<span className="text-base text-white/40">/100</span></p>
                </div>
              </div>

              {/* Factor breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                {([
                  { key: 'renter', label: 'Renter %', value: `${result.demographics.renterPercentage}%`, score: result.breakdown.renter },
                  { key: 'income', label: 'Median Income', value: fmtCurrency(result.demographics.medianHouseholdIncome), score: result.breakdown.income },
                  { key: 'density', label: 'Density', value: `${result.demographics.populationDensity.toLocaleString()}/km²`, score: result.breakdown.density },
                  { key: 'competition', label: 'Competitors (1mi)', value: String(result.competition.count), score: result.breakdown.competition },
                ] as const).map(f => (
                  <div key={f.key} className="bg-white/[0.03] border border-white/10 rounded-lg p-3" data-testid={`factor-${f.key}`}>
                    <p className="text-xs text-white/50 uppercase tracking-wider font-semibold mb-1">{f.label}</p>
                    <p className="text-base font-bold text-white mb-1">{f.value}</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-white/10 rounded overflow-hidden">
                        <div className={`h-full ${f.score >= 70 ? 'bg-emerald-400' : f.score >= 50 ? 'bg-amber-400' : 'bg-red-400'}`} style={{ width: `${f.score}%` }} />
                      </div>
                      <span className="text-xs text-white/60 font-mono">{f.score}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recommendations */}
              {result.recommendations.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-sm font-bold text-white/80 uppercase tracking-wider mb-3">What this means</h3>
                  <ul className="space-y-2">
                    {result.recommendations.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-white/70 leading-relaxed" data-testid={`recommendation-${i}`}>
                        {r.toLowerCase().includes('caution') || r.toLowerCase().includes('saturat')
                          ? <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-400" />
                          : <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />}
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Competitors list */}
              {result.competition.competitors.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-white/80 uppercase tracking-wider mb-3">
                    {result.competition.count} competing laundromats within 1 mile
                  </h3>
                  <div className="space-y-2">
                    {result.competition.competitors.map((c, i) => (
                      <div key={i} className="flex items-center justify-between gap-3 p-3 bg-white/[0.03] border border-white/10 rounded-lg" data-testid={`competitor-${i}`}>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-white truncate">{c.name}</p>
                          <p className="text-xs text-white/40">{fmtMeters(c.distanceMeters)} away</p>
                        </div>
                        {c.rating > 0 && (
                          <div className="flex items-center gap-1 shrink-0 text-xs text-white/60">
                            <Star className="w-3.5 h-3.5 fill-[#C8A661] text-[#C8A661]" />
                            <span className="font-semibold text-white/80">{c.rating.toFixed(1)}</span>
                            <span className="text-white/40">({c.reviewCount})</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            <Card className="bg-gradient-to-br from-[#0A1628] to-[#0e2240] border-[#C8A661]/30 p-6" data-testid="card-roadmap">
              <p className="text-xs text-[#C8A661] font-bold uppercase tracking-widest mb-2">Coming for Canada</p>
              <h3 className="text-lg font-bold text-white mb-2">Full 17-factor + Acquisition Memos</h3>
              <p className="text-sm text-white/70 leading-relaxed mb-4">
                Property data, traffic, anchor tenants, dwelling-area-level demographics, plus the
                $129 15-section investment memo — all coming for Canada in Q3. US version is live today.
              </p>
              <div className="flex gap-3 flex-wrap">
                <Link href="/acquisition-memo-demo">
                  <Button variant="outline" className="border-[#C8A661]/50 text-white" data-testid="button-see-us-memo">See a US memo example</Button>
                </Link>
                <Link href="/cleanbi-explorer">
                  <Button variant="ghost" className="text-white/60" data-testid="button-us-cleanbi">US CLEANBI →</Button>
                </Link>
              </div>
            </Card>
          </section>
        )}

        {/* FOOTER NOTE */}
        {!result && (
          <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-16">
            <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6">
              <h3 className="text-sm font-bold text-white/80 uppercase tracking-wider mb-3">What's in Lite v0.1</h3>
              <div className="grid sm:grid-cols-2 gap-4 text-sm text-white/70">
                <div>
                  <p className="font-semibold text-white mb-1">✓ Real data, no estimates</p>
                  <ul className="space-y-1 text-white/60 text-xs leading-relaxed">
                    <li>• StatsCan 2021 Census demographics (top 50 metros + provincial fallback)</li>
                    <li>• Live Google Places competitor scan (1 mile radius)</li>
                    <li>• Same scoring formulas as 35,000+ US locations</li>
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-white mb-1">⏳ Coming Q3</p>
                  <ul className="space-y-1 text-white/60 text-xs leading-relaxed">
                    <li>• Dissemination-area precision (vs city-level)</li>
                    <li>• Provincial property + traffic data</li>
                    <li>• Canadian Acquisition Memos (15-section, $129)</li>
                  </ul>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
