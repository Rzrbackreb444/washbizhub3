import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { Loader2, Radar, Building2, Lightbulb, AlertTriangle, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Competitor {
  name: string;
  address: string;
  rating?: number;
  ratingCount?: number;
  distanceMiles?: number;
}
interface RadarResult {
  ok: boolean;
  competitors: Competitor[];
  marketDensity: string;
  positioningRecommendations: string[];
  gaps: string[];
  threats: string[];
}

export default function CompetitorRadarPage() {
  const [address, setAddress] = useState("");
  const [radius, setRadius] = useState(2);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RadarResult | null>(null);
  const { toast } = useToast();

  const run = async () => {
    if (!address.trim()) {
      toast({ title: "Add an address", description: "Enter the address you'd open or operate at.", variant: "destructive" });
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/competitor-radar/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: address.trim(), radiusMiles: radius }),
      });
      const data: RadarResult = await res.json();
      if (!res.ok || !data.ok) throw new Error((data as any)?.error || "Analysis failed");
      setResult(data);
    } catch (e: any) {
      toast({ title: "Could not run radar", description: e?.message || "Try again in a moment.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A1628] text-white">
      <SEO
        title="Competitor Radar — Free Laundromat Competition Map | WashBizHub"
        description="Free tool — see who you're competing against within 2-5 miles, plus AI-generated positioning, gaps, and threats."
        canonicalUrl="https://washbizhub.com/competitor-radar"
      />

      <section className="border-b border-[#C8A661]/30 px-4 sm:px-6 py-10">
        <div className="max-w-3xl mx-auto text-center">
          <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-[#C8A661]/15 text-[#C8A661] mb-3">
            Free Tool
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold mb-2" style={{ fontFamily: "Bebas Neue, sans-serif", letterSpacing: 1 }}>
            Competitor Radar
          </h1>
          <p className="text-sm sm:text-base text-white/70 max-w-2xl mx-auto">
            Plug in any address. Get every nearby laundromat, plus AI-generated positioning recommendations, market gaps, and the threats you'd be walking into.
          </p>
        </div>
      </section>

      <section className="py-8 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-[#0d1e3a] border-[#C8A661]/30 mb-6">
            <CardContent className="p-5">
              <div className="grid sm:grid-cols-[1fr_140px_auto] gap-3 items-end">
                <div>
                  <label className="text-xs text-white/70">Address</label>
                  <Input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="123 Main St, Austin, TX 78701"
                    className="bg-[#0A1628] border-white/20 text-white mt-1"
                    data-testid="input-address"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/70">Radius (mi)</label>
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={radius}
                    onChange={(e) => setRadius(Number(e.target.value) || 2)}
                    className="bg-[#0A1628] border-white/20 text-white mt-1"
                    data-testid="input-radius"
                  />
                </div>
                <Button
                  onClick={run}
                  disabled={loading}
                  className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90"
                  data-testid="button-run-radar"
                >
                  {loading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Radar className="h-4 w-4 mr-1.5" />}
                  Run Radar
                </Button>
              </div>
            </CardContent>
          </Card>

          {loading && (
            <div className="text-center py-12">
              <Loader2 className="h-10 w-10 animate-spin text-[#C8A661] mx-auto" />
              <p className="text-sm text-white/60 mt-3">Scanning the competitive landscape…</p>
            </div>
          )}

          {result && (
            <div className="space-y-4">
              <Card className="bg-[#0d1e3a] border-white/10">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[#C8A661] flex items-center gap-2">
                      <Building2 className="h-4 w-4" /> Competitors Found ({result.competitors.length})
                    </h2>
                    <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-[#2BB5B2]/15 text-[#2BB5B2]">
                      {result.marketDensity}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {result.competitors.length === 0 ? (
                      <p className="text-sm text-white/60">No nearby laundromats found in this radius — possible underserved area.</p>
                    ) : (
                      result.competitors.map((c, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-3 py-2 border-b border-white/5" data-testid={`competitor-${idx}`}>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold truncate">{c.name}</div>
                            <div className="text-xs text-white/55 flex items-center gap-1.5 truncate">
                              <MapPin className="h-3 w-3 shrink-0" />
                              {c.address}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            {c.rating != null && (
                              <div className="text-xs">
                                <span className="font-bold text-[#FBBF24]">{c.rating.toFixed(1)}</span>
                                <span className="text-white/50">/5</span>
                                {c.ratingCount != null && <span className="text-xs text-white/40 ml-1">({c.ratingCount})</span>}
                              </div>
                            )}
                            {c.distanceMiles != null && <div className="text-xs text-white/50">{c.distanceMiles.toFixed(2)} mi</div>}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              <div className="grid md:grid-cols-2 gap-4">
                <Card className="bg-[#0d1e3a] border-[#22C55E]/20">
                  <CardContent className="p-5">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#22C55E] mb-3 flex items-center gap-2">
                      <Lightbulb className="h-4 w-4" /> Positioning Plays
                    </h3>
                    <ul className="space-y-2">
                      {result.positioningRecommendations.map((r, i) => (
                        <li key={i} className="text-sm text-white/85 flex gap-2" data-testid={`positioning-${i}`}>
                          <span className="text-[#22C55E] font-bold shrink-0">{i + 1}.</span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-[#0d1e3a] border-[#2BB5B2]/20">
                  <CardContent className="p-5">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#2BB5B2] mb-3 flex items-center gap-2">
                      <Lightbulb className="h-4 w-4" /> Market Gaps
                    </h3>
                    <ul className="space-y-2">
                      {result.gaps.map((r, i) => (
                        <li key={i} className="text-sm text-white/85 flex gap-2" data-testid={`gap-${i}`}>
                          <span className="text-[#2BB5B2] font-bold shrink-0">·</span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>

              {result.threats.length > 0 && (
                <Card className="bg-[#0d1e3a] border-[#C8A661]/30">
                  <CardContent className="p-5">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#C8A661] mb-3 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" /> Threats
                    </h3>
                    <ul className="space-y-2">
                      {result.threats.map((r, i) => (
                        <li key={i} className="text-sm text-white/85 flex gap-2" data-testid={`threat-${i}`}>
                          <span className="text-[#C8A661] font-bold shrink-0">!</span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              <Card className="bg-gradient-to-br from-[#0d1e3a] to-[#0A1628] border-[#C8A661]/40">
                <CardContent className="p-5 flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <div className="text-sm font-bold text-[#C8A661] uppercase tracking-wider">Want the full picture?</div>
                    <p className="text-xs text-white/70 mt-1">CLEANBI gives you 17-factor scoring, demographics, and revenue projections.</p>
                  </div>
                  <a href={`/cleanbi-explorer?address=${encodeURIComponent(address)}`}>
                    <Button className="bg-[#C8A661] text-[#0A1628]" data-testid="link-cleanbi-handoff">Run CLEANBI on this address</Button>
                  </a>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
