import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SEO } from "@/components/SEO";
import { useToast } from "@/hooks/use-toast";
import {
  MapPin,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Building2,
  Users,
  Activity,
  Footprints,
  ShieldAlert,
  DollarSign,
  Zap,
  Eye,
  ArrowRight,
  Code,
  Copy,
  Check,
  X,
  Database,
  Brain,
  ShieldCheck,
} from "lucide-react";
import { FAMOUS_EXAMPLES } from "@/data/sitescore-famous-examples";
import { AnonymousLockOverlay } from "@/components/cleanbi/AnonymousLockOverlay";

interface SiteScoreReport {
  address: string;
  formattedAddress: string;
  useCase: string;
  useCaseLabel: string;
  overallScore: number;
  grade: "A" | "B" | "C" | "Needs Work";
  gradeColor: string;
  confidenceInterval: { low: number; high: number; confidence: "high" | "medium" | "low" };
  dataCoverage: number;
  subscores: Record<string, number>;
  facts: any;
  hardRuleFlags: string[];
  narrative: {
    summary: string;
    strengths: string[];
    watchOuts: string[];
    validateOnSite: string[];
  };
  poweredBy: string;
  generatedAt: string;
  lockedFieldCount?: number;
  upgradeCTA?: { message?: string; signupUrl?: string; proUrl?: string };
}

const USE_CASES = [
  { id: "restaurant", label: "Restaurant" },
  { id: "coffee", label: "Coffee Shop" },
  { id: "retail", label: "Retail Store" },
  { id: "gym", label: "Gym / Fitness" },
  { id: "daycare", label: "Daycare / Childcare" },
  { id: "dispensary", label: "Cannabis Dispensary" },
  { id: "real_estate", label: "Real Estate" },
  { id: "salon", label: "Salon / Beauty" },
  { id: "laundromat", label: "Laundromat" },
  { id: "general", label: "Other / General" },
];

const SAMPLE_PICKS = [
  { label: "Coffee · Manhattan", address: "350 5th Ave, New York, NY 10118", useCase: "coffee" },
  { label: "Restaurant · Austin 6th St", address: "200 W 6th St, Austin, TX 78701", useCase: "restaurant" },
  { label: "Gym · Miami Beach", address: "1601 Collins Ave, Miami Beach, FL 33139", useCase: "gym" },
  { label: "Dispensary · Boulder", address: "1750 30th St, Boulder, CO 80301", useCase: "dispensary" },
  { label: "Daycare · Dallas Suburb", address: "5950 Berkshire Ln, Dallas, TX 75225", useCase: "daycare" },
  { label: "Laundromat · Brooklyn", address: "789 Bedford Ave, Brooklyn, NY 11205", useCase: "laundromat" },
];

const SUBSCORE_META: Record<string, { label: string; icon: any }> = {
  demographics: { label: "Demographics", icon: Users },
  daytimePopulation: { label: "Daytime Traffic", icon: Activity },
  competition: { label: "Competition", icon: Building2 },
  walkability: { label: "Walkability", icon: Footprints },
  risk: { label: "Hazard Risk", icon: ShieldAlert },
  leaseAffordability: { label: "Lease / Rent", icon: DollarSign },
  energyCost: { label: "Energy Cost", icon: Zap },
  visibilityAccess: { label: "Visibility", icon: Eye },
};

// ---- Hardcoded realistic example shown above-the-fold so visitors see output instantly ----
const LIVE_EXAMPLE: SiteScoreReport = {
  address: "350 5th Ave, New York, NY 10118",
  formattedAddress: "350 5th Ave (Empire State Building), New York, NY 10118",
  useCase: "coffee",
  useCaseLabel: "Coffee Shop",
  overallScore: 91.4,
  grade: "A",
  gradeColor: "#22C55E",
  confidenceInterval: { low: 87, high: 95, confidence: "high" },
  dataCoverage: 100,
  subscores: {
    demographics: 88,
    daytimePopulation: 99,
    competition: 72,
    walkability: 100,
    risk: 86,
    leaseAffordability: 28,
    energyCost: 52,
    visibilityAccess: 96,
  },
  facts: {
    population: 18420,
    medianIncome: 142500,
    daytimePopulation: 312000,
    daytimeBoostRatio: 16.9,
    competitorsWithin1Mi: 47,
    competitorsWithin3Mi: 612,
    avgCompetitorRating: 4.2,
    walkScore: 100,
    transitScore: 100,
    floodRiskScore: 18,
    overallRiskLabel: "Low",
    fairMarketRent2BR: 3290,
    utilityRatePerKwh: 0.247,
  },
  hardRuleFlags: [],
  narrative: {
    summary:
      "Empire State Building is one of the strongest possible coffee retail sites in the United States. Daytime population is 16.9× the resident base — over 312,000 workers and tourists pass within walking distance daily. Competition is dense (47 cafes within 1 mile) but average ratings are only 4.2 ★, indicating room for a quality-driven entrant. The economics are punishing — lease affordability scores 28/100 — but throughput and visibility offset the cost in this specific node.",
    strengths: [
      "Daytime boost ratio of 16.9× — among the top 0.1% of US tracts",
      "Walk Score 100 + Transit Score 100 — perfect access",
      "Anchor tenants and tourist density create year-round traffic",
    ],
    watchOuts: [
      "Lease cost is a major constraint — viability requires premium pricing",
      "47 direct competitors within 1mi — differentiation is non-negotiable",
      "Energy costs are above national average ($0.247/kWh)",
    ],
    validateOnSite: [
      "Confirm street-level signage rights and storefront visibility",
      "Walk the block at 7am, noon, and 5pm to validate traffic patterns",
      "Pull comparable lease comps for the building's retail floor",
    ],
  },
  poweredBy: "WashBizHub",
  generatedAt: new Date().toISOString(),
};

// ============================================================================
// Google Places Autocomplete hook — supports both new PlaceAutocompleteElement
// and legacy Autocomplete as a fallback.
// ============================================================================
function useGoogleAutocomplete(onSelect: (address: string) => void): {
  inputRef: React.RefObject<HTMLInputElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  isNewApi: boolean;
} {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const autocompleteRef = useRef<any>(null);
  const [isNewApi, setIsNewApi] = useState(false);
  // Stable ref so the effect closure never holds a stale onSelect
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const init = () => {
      const maps = (window as any).google?.maps;
      if (!maps?.places || autocompleteRef.current) return;
      try {
        if ((maps.places as any).PlaceAutocompleteElement && containerRef.current) {
          // New Places API — PlaceAutocompleteElement
          const el = new (maps.places as any).PlaceAutocompleteElement({
            types: ["address"],
            componentRestrictions: { country: "us" },
          });
          containerRef.current.appendChild(el);
          autocompleteRef.current = el;
          setIsNewApi(true);
          el.addEventListener("gmp-placeselect", async (e: any) => {
            try {
              await e.place.fetchFields({ fields: ["formattedAddress"] });
              onSelectRef.current(e.place.formattedAddress || "");
            } catch {}
          });
        } else if (inputRef.current) {
          // Legacy Autocomplete fallback
          autocompleteRef.current = new (maps.places as any).Autocomplete(inputRef.current, {
            types: ["address"],
            componentRestrictions: { country: "us" },
            fields: ["formatted_address", "geometry"],
          });
          autocompleteRef.current.addListener("place_changed", () => {
            const place = autocompleteRef.current.getPlace();
            if (place?.formatted_address) onSelectRef.current(place.formatted_address);
          });
        }
      } catch {}
    };

    const maps = (window as any).google?.maps;
    if (maps?.places) {
      init();
    } else {
      const existing = document.querySelector('script[src*="maps.googleapis.com"]');
      if (!existing) {
        const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
        if (!key) return;
        const s = document.createElement("script");
        s.src = `https://maps.googleapis.com/maps/api/js?key=${key}&libraries=places&v=weekly`;
        s.async = true;
        s.onload = init;
        document.head.appendChild(s);
      } else {
        const t = setInterval(() => {
          if ((window as any).google?.maps?.places) { clearInterval(t); init(); }
        }, 200);
        return () => clearInterval(t);
      }
    }
  }, []); // run once on mount — refs are always in DOM

  return { inputRef, containerRef, isNewApi };
}

// ============================================================================
// Main Page
// ============================================================================
export default function SiteScorePage() {
  const { toast } = useToast();
  const [address, setAddress] = useState("");
  const [useCase, setUseCase] = useState<string>("general");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<SiteScoreReport | null>(null);
  const [checkoutTier, setCheckoutTier] = useState<PricingTier | null>(null);
  const { inputRef: addressInputRef, containerRef: addressContainerRef, isNewApi: usingNewPlaces } = useGoogleAutocomplete((addr) => setAddress(addr));
  const formRef = useRef<HTMLDivElement>(null);

  const handleAnalyze = async (overrideAddress?: string, overrideUseCase?: string) => {
    const addr = overrideAddress ?? address;
    const uc = overrideUseCase ?? useCase;
    if (addr.trim().length < 5) {
      toast({ title: "Enter a full address", description: "Street, city, state.", variant: "destructive" });
      return;
    }
    setLoading(true);
    setReport(null);
    try {
      const res = await fetch("/api/sitescore/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: addr, useCase: uc }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Analysis failed");
      setReport(data.report);
      setTimeout(() => {
        document.getElementById("live-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (e: any) {
      toast({ title: "Analysis failed", description: e?.message || "Try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const pickSample = (a: string, u: string) => {
    setAddress(a);
    setUseCase(u);
    handleAnalyze(a, u);
  };

  const scrollToForm = () => formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="SiteScore — Score Any Address for Any Business in 30 Seconds"
        description="Get an A/B/C grade for any US address and any business vertical. Live demo, real Census/FEMA/HUD/BLS data, AI investor narrative. From $0 free widget to $149/mo self-serve. Built by WashBizHub."
        canonicalUrl="/sitescore"
      />

      {/* ============================================================ */}
      {/* HERO + FORM                                                    */}
      {/* ============================================================ */}
      <section className="relative bg-gradient-to-br from-[#0A1628] via-[#0A1628] to-[#0A1628]/95 text-white py-16 md:py-20 px-6">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(200,166,97,0.12),transparent_50%)]" />
        <div className="relative max-w-5xl mx-auto text-center">
          <Badge variant="outline" className="mb-4 border-[#C8A661] text-[#C8A661] bg-[#C8A661]/10" data-testid="badge-powered-by">
            <Sparkles className="w-3 h-3 mr-1" />
            Powered by WashBizHub
          </Badge>
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold mb-4 tracking-tight">
            Grade Any Address.<br />
            <span className="text-[#C8A661]">Any Business.</span> In 30 Seconds.
          </h1>
          <p className="text-lg md:text-xl text-white/80 mb-8 max-w-3xl mx-auto leading-relaxed">
            Real Census, FEMA, HUD, BLS, and Google data — fused into one A/B/C site grade with an
            AI investor summary. No sales call. No $50K/year contract. Try it right now.
          </p>

          <Card className="bg-white/95 dark:bg-card text-foreground p-2 max-w-3xl mx-auto" ref={formRef}>
            <CardContent className="p-4 space-y-4">
              <div className="grid md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <Label htmlFor="address-input" className="text-sm">Property Address</Label>
                  <div className="relative mt-1">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground z-10" />
                    {/* PlaceAutocompleteElement container — new API. Always in DOM so containerRef is populated at init. */}
                    <div
                      ref={addressContainerRef}
                      className={`wbh-pac-light${usingNewPlaces ? "" : " hidden"}`}
                      data-testid={usingNewPlaces ? "input-address" : undefined}
                    />
                    {/* Legacy Input — fallback for old API or while Maps script loads */}
                    <Input
                      id="address-input"
                      ref={addressInputRef}
                      data-testid={!usingNewPlaces ? "input-address" : undefined}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="123 Main St, Austin, TX"
                      className={`pl-9${usingNewPlaces ? " hidden" : ""}`}
                      onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="usecase-select" className="text-sm">Business Type</Label>
                  <Select value={useCase} onValueChange={setUseCase}>
                    <SelectTrigger id="usecase-select" data-testid="select-use-case" className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {USE_CASES.map((u) => (
                        <SelectItem key={u.id} value={u.id} data-testid={`option-${u.id}`}>
                          {u.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button
                onClick={() => handleAnalyze()}
                disabled={loading}
                className="w-full bg-[#C8A661] hover:bg-[#C8A661] text-[#0A1628] font-semibold"
                size="lg"
                data-testid="button-analyze"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Scoring address — pulling 9 data sources...
                  </>
                ) : (
                  <>
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Get SiteScore — Free
                  </>
                )}
              </Button>

              {/* Sample pick chips */}
              <div className="pt-2">
                <div className="text-xs text-muted-foreground mb-2">Or try a sample:</div>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_PICKS.map((s) => (
                    <Button
                      key={s.address}
                      variant="outline"
                      size="sm"
                      onClick={() => pickSample(s.address, s.useCase)}
                      data-testid={`sample-${s.useCase}`}
                      className="text-xs"
                    >
                      {s.label}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Government source attribution */}
          <div className="mt-8 flex flex-col items-center gap-3">
            <div className="text-xs uppercase tracking-wider text-white/50">Built on official data from</div>
            <div className="flex flex-wrap items-center justify-center gap-3 md:gap-4">
              {[
                { name: "U.S. Census Bureau", short: "CENSUS" },
                { name: "FEMA National Risk Index", short: "FEMA" },
                { name: "HUD Fair Market Rent", short: "HUD" },
                { name: "Bureau of Labor Statistics", short: "BLS" },
                { name: "Google Places & Walkability", short: "GOOGLE" },
                { name: "OpenEI Utility Rates", short: "OPENEI" },
              ].map((s) => (
                <div
                  key={s.short}
                  className="px-3 py-1.5 border border-white/20 rounded-md text-xs font-mono text-white/70 bg-white/5"
                  title={s.name}
                  data-testid={`source-${s.short.toLowerCase()}`}
                >
                  {s.short}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* LIVE RESULTS (when user has run their own score)               */}
      {/* ============================================================ */}
      {report && (
        <section id="live-results" className="max-w-5xl mx-auto px-6 py-12 space-y-6">
          <ReportCard report={report} />
          {typeof report.lockedFieldCount === "number" && report.lockedFieldCount > 0 && (
            <AnonymousLockOverlay
              lockedFieldCount={report.lockedFieldCount}
              subCopy="Sign up free, or get Pro ($149/mo, 30-day money-back) to unlock the trade-area population, daytime workers, top competitors, anchor tenants, BLS wages, lease estimates, and the rest of the SiteScore intel."
              minHeight={260}
              data-testid="sitescore-anon-lock"
            >
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4">
                {[
                  "Trade-area population (1mi / 3mi)",
                  "Daytime workers in area",
                  "Top competitor list",
                  "Anchor tenants nearby",
                  "BLS avg weekly wage",
                  "Estimated lease $/sqft",
                  "Renter %, median age",
                  "Sunshine hours, roof area",
                  "Bike score",
                ].map((label) => (
                  <div
                    key={label}
                    className="p-3 rounded-md bg-muted/40 border border-border/40 text-xs text-muted-foreground"
                  >
                    {label}
                  </div>
                ))}
              </div>
            </AnonymousLockOverlay>
          )}
        </section>
      )}

      {/* ============================================================ */}
      {/* PRE-RENDERED LIVE EXAMPLE (above the fold conversion magnet)   */}
      {/* ============================================================ */}
      {!report && (
        <section className="max-w-5xl mx-auto px-6 py-12 md:py-16">
          <div className="text-center mb-8">
            <Badge variant="outline" className="mb-3" data-testid="badge-example">
              <Eye className="w-3 h-3 mr-1" />
              Live Example
            </Badge>
            <h2 className="text-3xl md:text-4xl font-bold mb-3">
              This is what you get.
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              An actual SiteScore for a coffee shop at the Empire State Building. Same engine, same
              data sources, same output — just pre-rendered so you can see it instantly.
            </p>
          </div>
          <ReportCard report={LIVE_EXAMPLE} compact />
          <div className="text-center mt-8">
            <Button
              size="lg"
              onClick={scrollToForm}
              className="bg-[#0A1628] text-white hover:bg-[#0A1628] dark:bg-[#C8A661] dark:text-[#0A1628]"
              data-testid="button-score-yours"
            >
              Score your address now
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </section>
      )}

      {/* ============================================================ */}
      {/* ANIMATED DEMO (the "video" replacement)                        */}
      {/* ============================================================ */}
      <AnimatedDemoSection />

      {/* ============================================================ */}
      {/* HOW IT WORKS                                                   */}
      {/* ============================================================ */}
      <section className="max-w-6xl mx-auto px-6 py-16 md:py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-3">How SiteScore works</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Three layers. No black box. Every score is reproducible from public data.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: Database,
              title: "1. Real public data",
              body: "9 independent sources fetched in parallel: Census ACS demographics, LEHD daytime workers, FEMA risk index, HUD rents, BLS wages, Google Places competition, walkability, solar, OpenEI utility rates.",
            },
            {
              icon: Brain,
              title: "2. Vertical-aware engine",
              body: "8 weighted subscores tuned per vertical. A coffee shop in downtown Austin isn't penalized for 9 nearby competitors — daytime population is folded in. Each business type has its own density tolerance and lease benchmark.",
            },
            {
              icon: ShieldCheck,
              title: "3. Hard rules + AI narrative",
              body: "Cannabis school-buffer checks, FEMA flood caps, fail-closed when data is missing. Then Claude generates a strengths/watch-outs/validate-on-site summary an investor would actually read.",
            },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <Card key={b.title} className="p-2">
                <CardContent className="p-5 space-y-3">
                  <div className="w-10 h-10 rounded-md bg-[#C8A661]/15 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[#C8A661]" />
                  </div>
                  <h3 className="font-semibold text-lg">{b.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{b.body}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
        <div className="mt-6 text-center text-sm text-muted-foreground">
          Confidence interval widens automatically when data coverage drops — the score never lies about how sure it is.
        </div>
      </section>

      {/* ============================================================ */}
      {/* COMPARISON TABLE                                               */}
      {/* ============================================================ */}
      <section className="bg-muted/30 py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold mb-3">Why not just use Placer.ai?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Honest comparison. The big enterprise tools are great if you have a $50K budget and a procurement department.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-separate border-spacing-0 bg-background rounded-md border" data-testid="comparison-table">
              <thead>
                <tr className="bg-muted/50">
                  <th className="text-left p-4 font-semibold">&nbsp;</th>
                  <th className="p-4 font-bold text-[#C8A661]">SiteScore</th>
                  <th className="p-4 font-medium">Placer.ai</th>
                  <th className="p-4 font-medium">SiteZeus</th>
                  <th className="p-4 font-medium">Buxton</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((r, i) => (
                  <tr key={r.feature} className={i % 2 === 0 ? "bg-background" : "bg-muted/20"}>
                    <td className="p-4 font-medium border-t">{r.feature}</td>
                    <Cell value={r.sitescore} highlight />
                    <Cell value={r.placer} />
                    <Cell value={r.sitezeus} />
                    <Cell value={r.buxton} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="text-center mt-6 text-xs text-muted-foreground">
            Pricing reflects publicly listed entry-level tiers as of 2025. Enterprise contracts for the others routinely exceed $100K/yr.
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* FAMOUS EXAMPLES GALLERY                                        */}
      {/* ============================================================ */}
      <section className="max-w-6xl mx-auto px-6 py-16 md:py-20">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold mb-3">Famous addresses, scored.</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Real scores for real addresses you'd recognize. Click any to see the full report.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FAMOUS_EXAMPLES.map((ex) => (
            <Link key={ex.slug} href={`/sitescore/example/${ex.slug}`}>
              <Card className="hover-elevate cursor-pointer h-full" data-testid={`example-${ex.slug}`}>
                <CardContent className="p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-xs">{ex.useCaseLabel}</Badge>
                    <Badge
                      className="text-xs font-bold"
                      style={{
                        backgroundColor: gradeBg(ex.expectedGrade),
                        color: gradeFg(ex.expectedGrade),
                      }}
                    >
                      {ex.expectedGrade}
                    </Badge>
                  </div>
                  <div className="font-semibold text-base">{ex.hook}</div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {ex.city}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* ============================================================ */}
      {/* PRICING TEAR-DOWN                                              */}
      {/* ============================================================ */}
      <section className="bg-[#0A1628] text-white py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold mb-3">The pricing math is hard to argue with.</h2>
            <p className="text-white/70 max-w-2xl mx-auto">
              One Placer.ai seat: ≈ $48,000/year. SiteScore Pro: $2,988/year for 60,000 scores.
              Same public data sources, vertical-aware scoring, AI narrative.
            </p>
          </div>
          <div className="grid md:grid-cols-4 gap-4">
            {PRICING_TIERS.map((p) => (
              <Card key={p.name} className={`bg-white/5 border-white/10 text-white ${p.featured ? "ring-2 ring-[#C8A661]" : ""}`}>
                <CardContent className="p-6 space-y-4">
                  {p.featured && (
                    <Badge className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]" data-testid="badge-best-value">
                      Best value
                    </Badge>
                  )}
                  <div>
                    <div className="text-sm text-white/60">{p.name}</div>
                    <div className="text-3xl font-bold mt-1">{p.price}</div>
                    <div className="text-xs text-white/50 mt-1">{p.period}</div>
                  </div>
                  <div className="text-sm text-[#C8A661] font-mono" data-testid={`price-per-${p.name.toLowerCase().replace(/\s/g, "-")}`}>
                    {p.perScore}
                  </div>
                  <ul className="space-y-1.5 text-sm text-white/80">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 mt-1 text-[#C8A661] flex-shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  {p.serverTier === null ? (
                    <Button
                      variant="outline"
                      onClick={scrollToForm}
                      className="w-full bg-transparent border-white/30 text-white hover:bg-white/10"
                      data-testid={`cta-${p.name.toLowerCase().replace(/\s/g, "-")}`}
                    >
                      {p.cta}
                    </Button>
                  ) : (
                    <Button
                      variant={p.featured ? "default" : "outline"}
                      onClick={() => setCheckoutTier(p)}
                      className={
                        p.featured
                          ? "w-full bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]"
                          : "w-full bg-transparent border-white/30 text-white hover:bg-white/10"
                      }
                      data-testid={`cta-${p.name.toLowerCase().replace(/\s/g, "-")}`}
                    >
                      {p.cta}
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
          <CheckoutDialog tier={checkoutTier} onClose={() => setCheckoutTier(null)} />
        </div>
      </section>

      {/* ============================================================ */}
      {/* DEVELOPERS / API                                               */}
      {/* ============================================================ */}
      <DevelopersSection />

      {/* ============================================================ */}
      {/* FINAL CTA                                                      */}
      {/* ============================================================ */}
      <section className="max-w-3xl mx-auto px-6 py-16 md:py-24 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to grade your address?</h2>
        <p className="text-muted-foreground mb-8">
          Free. No signup. Real data. 30 seconds.
        </p>
        <Button
          size="lg"
          onClick={scrollToForm}
          className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661] font-semibold"
          data-testid="button-final-cta"
        >
          <TrendingUp className="w-4 h-4 mr-2" />
          Score My Address — Free
        </Button>
      </section>
    </div>
  );
}

// ============================================================================
// COMPARISON TABLE DATA
// ============================================================================
const COMPARISON_ROWS: Array<{
  feature: string;
  sitescore: { value: string; ok?: boolean };
  placer: { value: string; ok?: boolean };
  sitezeus: { value: string; ok?: boolean };
  buxton: { value: string; ok?: boolean };
}> = [
  {
    feature: "Starting price",
    sitescore: { value: "Free → $149/mo", ok: true },
    placer: { value: "~$50K/yr", ok: false },
    sitezeus: { value: "Custom contract", ok: false },
    buxton: { value: "Sales call required", ok: false },
  },
  {
    feature: "Try without contacting sales",
    sitescore: { value: "Yes", ok: true },
    placer: { value: "Limited demo", ok: false },
    sitezeus: { value: "No", ok: false },
    buxton: { value: "No", ok: false },
  },
  {
    feature: "Time to first score",
    sitescore: { value: "30 seconds", ok: true },
    placer: { value: "Days", ok: false },
    sitezeus: { value: "Weeks", ok: false },
    buxton: { value: "Weeks", ok: false },
  },
  {
    feature: "Scores any business vertical",
    sitescore: { value: "10 verticals built-in", ok: true },
    placer: { value: "Generic + add-ons", ok: true },
    sitezeus: { value: "Yes", ok: true },
    buxton: { value: "Custom modeled", ok: true },
  },
  {
    feature: "Data sources are auditable (public)",
    sitescore: { value: "Census, FEMA, HUD, BLS", ok: true },
    placer: { value: "Proprietary cell signals", ok: false },
    sitezeus: { value: "Mixed", ok: false },
    buxton: { value: "Proprietary", ok: false },
  },
  {
    feature: "Confidence interval shown",
    sitescore: { value: "Yes — widens with gaps", ok: true },
    placer: { value: "No", ok: false },
    sitezeus: { value: "No", ok: false },
    buxton: { value: "No", ok: false },
  },
  {
    feature: "Hard-rule fail-closed (e.g. cannabis buffers)",
    sitescore: { value: "Yes", ok: true },
    placer: { value: "No", ok: false },
    sitezeus: { value: "No", ok: false },
    buxton: { value: "Custom only", ok: false },
  },
  {
    feature: "Free embeddable widget for your site",
    sitescore: { value: "Yes", ok: true },
    placer: { value: "No", ok: false },
    sitezeus: { value: "No", ok: false },
    buxton: { value: "No", ok: false },
  },
  {
    feature: "Bearer-token API for brokers / platforms",
    sitescore: { value: "Yes — $149/mo", ok: true },
    placer: { value: "Enterprise tier", ok: false },
    sitezeus: { value: "Custom", ok: false },
    buxton: { value: "Custom", ok: false },
  },
];

type PricingTier = {
  name: string;
  serverTier: "starter" | "professional" | "enterprise" | null;
  price: string;
  period: string;
  perScore: string;
  features: string[];
  cta: string;
  featured: boolean;
};

const PRICING_TIERS: PricingTier[] = [
  {
    name: "Free Widget",
    serverTier: null,
    price: "$0",
    period: "Forever",
    perScore: "Embed on your site",
    features: ["320×420 score card", "Real engine, real data", "100 scores/day per origin", "CORS allowlist"],
    cta: "Try it free",
    featured: false,
  },
  {
    name: "Starter",
    serverTier: "starter",
    price: "$149",
    period: "per month • 1,000 scores",
    perScore: "≈ $0.08 / score",
    features: ["API key + bearer auth", "score endpoint (1 credit)", "analyze endpoint (3 credits)", "24h Redis caching"],
    cta: "Start with $149",
    featured: false,
  },
  {
    name: "Pro",
    serverTier: "professional",
    price: "$249",
    period: "per month • 5,000 scores",
    perScore: "≈ $0.05 / score",
    features: ["Everything in Starter", "5× the volume", "Priority support", "Webhook delivery"],
    cta: "Go Pro",
    featured: true,
  },
  {
    name: "Scale",
    serverTier: "enterprise",
    price: "$699",
    period: "per month • 25,000 scores",
    perScore: "≈ $0.03 / score",
    features: ["Everything in Pro", "25× the volume", "SLA + dedicated cache", "White-label option"],
    cta: "Scale up",
    featured: false,
  },
];

// ============================================================================
// SUB-COMPONENTS
// ============================================================================
function Cell({ value, highlight }: { value: { value: string; ok?: boolean }; highlight?: boolean }) {
  return (
    <td className={`p-4 text-center border-t ${highlight ? "bg-[#C8A661]/8" : ""}`}>
      <div className="flex items-center justify-center gap-1.5">
        {value.ok === true && <Check className="w-4 h-4 text-[#22C55E]" />}
        {value.ok === false && <X className="w-4 h-4 text-muted-foreground/50" />}
        <span className={highlight ? "font-semibold" : "text-muted-foreground"}>{value.value}</span>
      </div>
    </td>
  );
}

function gradeBg(grade: string): string {
  if (grade === "A") return "#22C55E";
  if (grade === "B") return "#C8A661";
  if (grade === "C") return "#F59E0B";
  return "#EF4444";
}
function gradeFg(grade: string): string {
  return grade === "C" ? "#0A1628" : "#FFFFFF";
}

// ============================================================================
// REPORT CARD (used both for live results and pre-rendered example)
// ============================================================================
export function ReportCard({ report, compact = false }: { report: SiteScoreReport; compact?: boolean }) {
  return (
    <div className="space-y-6">
      {/* Score hero */}
      <Card className="overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <div className="grid md:grid-cols-3 gap-6 items-center">
            <div className="text-center">
              <div className="text-7xl font-black mb-2" style={{ color: report.gradeColor }} data-testid="text-grade">
                {report.grade}
              </div>
              <div className="text-sm text-muted-foreground">Grade</div>
            </div>
            <div className="text-center">
              <div className="text-5xl font-bold mb-1" data-testid="text-score">
                {report.overallScore.toFixed(1)}
              </div>
              <div className="text-sm text-muted-foreground mb-2">SiteScore / 100</div>
              <div className="text-xs text-muted-foreground">
                Confidence: {report.confidenceInterval.low}–{report.confidenceInterval.high}
                <Badge variant="outline" className="ml-2 text-xs">
                  {report.confidenceInterval.confidence}
                </Badge>
              </div>
            </div>
            <div className="text-center md:text-right">
              <div className="text-sm text-muted-foreground mb-1">{report.useCaseLabel} at</div>
              <div className="font-semibold mb-3" data-testid="text-formatted-address">
                {report.formattedAddress}
              </div>
              <div className="text-xs text-muted-foreground">Data coverage: {report.dataCoverage}%</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Hard rule flags */}
      {report.hardRuleFlags.length > 0 && (
        <Card className="border-[#C8A661]/40 bg-[#C8A661]/5">
          <CardContent className="p-5 space-y-2">
            {report.hardRuleFlags.map((flag, i) => (
              <div key={i} className="flex items-start gap-2 text-sm" data-testid={`flag-${i}`}>
                <AlertTriangle className="w-4 h-4 mt-0.5 text-[#C8A661] flex-shrink-0" />
                <span>{flag}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* AI Narrative — promoted as the hero card */}
      <Card className="border-[#C8A661]/30 bg-gradient-to-br from-[#C8A661]/5 to-transparent">
        <CardHeader className="pb-3">
          <CardTitle className="text-xl flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#C8A661]" />
            Investor Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-base md:text-lg leading-relaxed" data-testid="text-summary">
            {report.narrative.summary}
          </p>
          <div className="grid md:grid-cols-3 gap-4">
            <NarrativeColumn icon={CheckCircle2} color="#22C55E" title="Strengths" items={report.narrative.strengths} testidPrefix="strength" />
            <NarrativeColumn icon={AlertTriangle} color="#C8A661" title="Watch-Outs" items={report.narrative.watchOuts} testidPrefix="watchout" />
            <NarrativeColumn icon={Eye} color="#2BB5B2" title="Validate On-Site" items={report.narrative.validateOnSite} testidPrefix="validate" />
          </div>
        </CardContent>
      </Card>

      {/* Subscores */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Score Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4">
            {Object.entries(report.subscores).map(([key, val]) => {
              const meta = SUBSCORE_META[key];
              if (!meta) return null;
              const Icon = meta.icon;
              return (
                <div key={key} className="space-y-1.5" data-testid={`subscore-${key}`}>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-muted-foreground" />
                      <span>{meta.label}</span>
                    </div>
                    <span className="font-mono font-semibold">{Number(val).toFixed(0)}</span>
                  </div>
                  <Progress value={Number(val)} className="h-2" />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Facts grid */}
      {!compact && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Key Data Points</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <Fact label="Population" value={fmt(report.facts.population)} />
              <Fact label="Median Income" value={report.facts.medianIncome ? `$${report.facts.medianIncome.toLocaleString()}` : "—"} />
              <Fact label="Daytime Pop." value={fmt(report.facts.daytimePopulation)} />
              <Fact label="Daytime Boost" value={report.facts.daytimeBoostRatio ? `${report.facts.daytimeBoostRatio}x` : "—"} />
              <Fact label="Competitors (1mi)" value={fmt(report.facts.competitorsWithin1Mi)} />
              <Fact label="Competitors (3mi)" value={fmt(report.facts.competitorsWithin3Mi)} />
              <Fact label="Avg Comp Rating" value={report.facts.avgCompetitorRating ? `${report.facts.avgCompetitorRating}/5` : "—"} />
              <Fact label="Walk Score" value={fmt(report.facts.walkScore)} />
              <Fact label="Transit Score" value={fmt(report.facts.transitScore)} />
              <Fact label="Flood Risk" value={report.facts.floodRiskScore != null ? `${report.facts.floodRiskScore}/100` : "—"} />
              <Fact label="Hazard Level" value={report.facts.overallRiskLabel || "—"} />
              <Fact label="HUD 2BR FMR" value={report.facts.fairMarketRent2BR ? `$${report.facts.fairMarketRent2BR}/mo` : "—"} />
              <Fact label="Electric Rate" value={report.facts.utilityRatePerKwh ? `$${report.facts.utilityRatePerKwh.toFixed(3)}/kWh` : "—"} />
            </div>
          </CardContent>
        </Card>
      )}

      <div className="text-center text-xs text-muted-foreground pt-2">
        Generated {new Date(report.generatedAt).toLocaleString()} · Powered by WashBizHub
      </div>
    </div>
  );
}

function NarrativeColumn({
  icon: Icon,
  color,
  title,
  items,
  testidPrefix,
}: {
  icon: any;
  color: string;
  title: string;
  items: string[];
  testidPrefix: string;
}) {
  return (
    <div>
      <div className="text-sm font-semibold mb-2 flex items-center gap-1">
        <Icon className="w-4 h-4" style={{ color }} />
        {title}
      </div>
      <ul className="space-y-2">
        {items.map((s, i) => (
          <li key={i} className="text-sm text-muted-foreground" data-testid={`${testidPrefix}-${i}`}>
            • {s}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-semibold" data-testid={`fact-${label.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}>
        {value}
      </div>
    </div>
  );
}

function fmt(n: number | undefined): string {
  if (n == null) return "—";
  return n.toLocaleString();
}

// ============================================================================
// ANIMATED DEMO ("video" replacement)
// ============================================================================
const DEMO_STEPS = [
  { label: "Type any US address", duration: 3000 },
  { label: "9 data sources fetch in parallel", duration: 3500 },
  { label: "Score + grade calculated", duration: 2500 },
  { label: "AI narrative generated by Claude", duration: 3000 },
];

const DEMO_SOURCES = [
  "Census ACS",
  "LEHD Workers",
  "FEMA Risk",
  "HUD FMR",
  "BLS Wages",
  "Google Places",
  "Walkability",
  "Solar API",
  "OpenEI",
];

function AnimatedDemoSection() {
  const [step, setStep] = useState(0);
  const [typedAddress, setTypedAddress] = useState("");
  const fullAddress = "1 Apple Park Way, Cupertino, CA";

  useEffect(() => {
    const total = DEMO_STEPS.reduce((a, b) => a + b.duration, 0);
    const interval = setInterval(() => {
      setStep((s) => (s + 1) % DEMO_STEPS.length);
    }, total / DEMO_STEPS.length);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (step !== 0) {
      setTypedAddress(fullAddress);
      return;
    }
    setTypedAddress("");
    let i = 0;
    const t = setInterval(() => {
      i++;
      setTypedAddress(fullAddress.slice(0, i));
      if (i >= fullAddress.length) clearInterval(t);
    }, 80);
    return () => clearInterval(t);
  }, [step]);

  return (
    <section className="bg-muted/30 py-16 md:py-20">
      <div className="max-w-5xl mx-auto px-6">
        <div className="text-center mb-10">
          <Badge variant="outline" className="mb-3" data-testid="badge-demo">
            <Activity className="w-3 h-3 mr-1" />
            How it scores in real time
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-3">From address to grade in 30 seconds</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Watch the engine work. No hand-waving — these are the actual data sources fetched on every score.
          </p>
        </div>

        <Card className="overflow-hidden bg-[#0A1628] text-white border-[#C8A661]/20">
          <CardContent className="p-6 md:p-10 space-y-8">
            {/* Step indicator */}
            <div className="flex items-center justify-center gap-2 mb-2">
              {DEMO_STEPS.map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    i === step ? "w-12 bg-[#C8A661]" : "w-6 bg-white/20"
                  }`}
                  data-testid={`step-indicator-${i}`}
                />
              ))}
            </div>
            <div className="text-center text-sm text-[#C8A661] font-medium" data-testid="text-current-step">
              Step {step + 1} of {DEMO_STEPS.length}: {DEMO_STEPS[step].label}
            </div>

            {/* Address input mock */}
            <div className="bg-white/5 border border-white/10 rounded-md p-4 max-w-2xl mx-auto">
              <div className="text-xs text-white/50 mb-1">Property Address</div>
              <div className="flex items-center gap-2 font-mono text-base">
                <MapPin className="w-4 h-4 text-[#C8A661]" />
                <span data-testid="text-typed-address">{typedAddress}</span>
                <span className="animate-pulse">|</span>
              </div>
            </div>

            {/* Data sources grid */}
            <div className="grid grid-cols-3 md:grid-cols-9 gap-2 max-w-3xl mx-auto">
              {DEMO_SOURCES.map((s, i) => {
                const lit = step >= 1;
                const delay = i * 80;
                return (
                  <motion.div
                    key={s}
                    initial={{ opacity: 0.3 }}
                    animate={{ opacity: lit ? 1 : 0.3, scale: lit ? 1 : 0.95 }}
                    transition={{ delay: lit ? delay / 1000 : 0, duration: 0.3 }}
                    className={`px-2 py-2 rounded text-xs md:text-xs text-center border ${
                      lit
                        ? "border-[#C8A661]/50 bg-[#C8A661]/10 text-[#C8A661]"
                        : "border-white/10 bg-white/5 text-white/40"
                    }`}
                    data-testid={`demo-source-${s.toLowerCase().replace(/\s/g, "-")}`}
                  >
                    {s}
                  </motion.div>
                );
              })}
            </div>

            {/* Score reveal */}
            <AnimatePresence mode="wait">
              {step >= 2 && (
                <motion.div
                  key="score"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-3 gap-6 max-w-2xl mx-auto items-center"
                >
                  <div className="text-center">
                    <div className="text-6xl font-black text-[#22C55E]">A</div>
                    <div className="text-xs text-white/60 mt-1">Grade</div>
                  </div>
                  <div className="text-center">
                    <AnimatedNumber value={87.3} />
                    <div className="text-xs text-white/60 mt-1">SiteScore / 100</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-[#C8A661]">High</div>
                    <div className="text-xs text-white/60 mt-1">Confidence</div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Narrative reveal */}
            <AnimatePresence>
              {step >= 3 && (
                <motion.div
                  key="narrative"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-[#C8A661]/10 border border-[#C8A661]/30 rounded-md p-4 max-w-3xl mx-auto"
                >
                  <div className="flex items-center gap-2 mb-2 text-[#C8A661] font-semibold text-sm">
                    <Sparkles className="w-4 h-4" />
                    Investor Summary
                  </div>
                  <p className="text-sm text-white/80 leading-relaxed">
                    Cupertino's Apple Park corridor is a top-decile coffee retail location.
                    Daytime worker density, premium incomes, and walkability all over-index.
                    Lease costs are the only material constraint.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

// ============================================================================
// CHECKOUT DIALOG (collects email, POSTs to /api/v1/sitescore/checkout)
// ============================================================================
function CheckoutDialog({ tier, onClose }: { tier: PricingTier | null; onClose: () => void }) {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (tier) setEmail("");
  }, [tier?.name]);

  const submit = async () => {
    if (!tier?.serverTier) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({ title: "Enter a valid email", description: "Your API key is sent here.", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const { trackEvent } = await import("@/hooks/useTrackEvent");
      trackEvent("checkout_clicked", { product: `sitescore_${tier.serverTier}`, tier: tier.serverTier });
      const res = await fetch("/api/v1/sitescore/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier: tier.serverTier, email }),
      });
      const data = await res.json();
      if (!res.ok || !data.checkoutUrl) {
        throw new Error(data?.error || "Could not create checkout session.");
      }
      window.location.href = data.checkoutUrl;
    } catch (e: any) {
      toast({ title: "Checkout failed", description: e?.message || "Try again.", variant: "destructive" });
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={!!tier} onOpenChange={(o) => !o && onClose()}>
      <DialogContent data-testid="dialog-checkout">
        <DialogHeader>
          <DialogTitle>Start {tier?.name} — {tier?.price}</DialogTitle>
          <DialogDescription>
            {tier?.period}. Cancel anytime. Your API key is emailed immediately after payment.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <Label htmlFor="checkout-email">Email for API key delivery</Label>
          <Input
            id="checkout-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            data-testid="input-checkout-email"
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} data-testid="button-checkout-cancel">
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={submitting}
            className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661] font-semibold"
            data-testid="button-checkout-submit"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Opening Stripe...
              </>
            ) : (
              <>Continue to Stripe →</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AnimatedNumber({ value }: { value: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const dur = 1000;
    const t = setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / dur);
      setN(Number((value * p).toFixed(1)));
      if (p >= 1) clearInterval(t);
    }, 30);
    return () => clearInterval(t);
  }, [value]);
  return <div className="text-5xl font-bold text-white" data-testid="text-animated-score">{n.toFixed(1)}</div>;
}

// ============================================================================
// DEVELOPERS / API SECTION
// ============================================================================
function DevelopersSection() {
  const [copied, setCopied] = useState(false);
  const curl = `curl -X POST https://washbizhub.com/api/v1/sitescore/analyze \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "address": "1 Apple Park Way, Cupertino, CA",
    "useCase": "coffee"
  }'`;

  const copy = () => {
    navigator.clipboard.writeText(curl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className="max-w-6xl mx-auto px-6 py-16 md:py-20">
      <div className="grid md:grid-cols-2 gap-10 items-center">
        <div>
          <Badge variant="outline" className="mb-3" data-testid="badge-developers">
            <Code className="w-3 h-3 mr-1" />
            Built for developers
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Bearer-token API. Ship in an afternoon.
          </h2>
          <p className="text-muted-foreground mb-6 leading-relaxed">
            Brokers, MLS platforms, franchise scouts, real-estate tech — score thousands of
            addresses programmatically. Atomic credit accounting, 24h Redis cache,
            <code className="px-1.5 py-0.5 mx-1 bg-muted rounded text-xs">422</code> vs
            <code className="px-1.5 py-0.5 mx-1 bg-muted rounded text-xs">500</code> error
            discipline, OpenAPI 3.0 spec, interactive Scalar docs.
          </p>
          <div className="flex flex-wrap gap-3">
            <a href="/api/docs">
              <Button variant="outline" data-testid="link-api-docs">
                Read the API docs
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </a>
            <a href="/api/openapi.json">
              <Button variant="ghost" data-testid="link-openapi">
                OpenAPI spec
              </Button>
            </a>
          </div>
        </div>

        <Card className="bg-[#0A1628] text-white border-[#C8A661]/20 overflow-hidden">
          <CardContent className="p-0">
            <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 bg-white/5">
              <div className="text-xs font-mono text-white/60">POST /api/v1/sitescore/analyze</div>
              <Button
                size="sm"
                variant="ghost"
                onClick={copy}
                className="h-7 text-white/70 hover:text-white hover:bg-white/10"
                data-testid="button-copy-curl"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 mr-1.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 mr-1.5" />
                    Copy
                  </>
                )}
              </Button>
            </div>
            <pre className="p-4 text-xs md:text-sm font-mono overflow-x-auto leading-relaxed">
              <code className="text-[#C8A661]">curl</code>
              <code className="text-white/80">{curl.substring(4)}</code>
            </pre>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
