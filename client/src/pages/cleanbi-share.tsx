import { useEffect, useState } from "react";
import { useRoute, Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Loader2,
  AlertTriangle,
  Eye,
  MapPin,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Shield,
  Lock,
} from "lucide-react";

interface SharePayload {
  ok: boolean;
  shareSlug: string;
  address: string;
  score: number;
  grade: string;
  opportunityLevel?: string | null;
  snapshot: any;
  viewCount: number;
  createdAt: string;
  error?: string;
}

function getGradeColor(grade: string): string {
  const g = (grade || "").toUpperCase();
  if (g === "A") return "#22C55E";
  if (g === "B") return "#A3E635";
  if (g === "C") return "#FBBF24";
  return "#C8A661";
}

function getGradeLabel(grade: string): string {
  const g = (grade || "").toUpperCase();
  if (g === "A") return "Excellent Opportunity";
  if (g === "B") return "Good Opportunity";
  if (g === "C") return "Fair Opportunity";
  return "Needs Strategic Improvements";
}

export default function CleanbiSharePage() {
  const [, params] = useRoute("/r/:slug");
  const slug = params?.slug || "";

  const [data, setData] = useState<SharePayload | null>(null);
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [ctaAddress, setCtaAddress] = useState("");

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try {
        const res = await fetch(`/api/cleanbi/share/${encodeURIComponent(slug)}`);
        const json: SharePayload = await res.json();
        if (res.ok && json.ok) {
          setData(json);
          setStatus("loaded");
        } else {
          setErrorMsg(json.error || "Could not load this report.");
          setStatus("error");
        }
      } catch (e: any) {
        setErrorMsg(e?.message || "Network error.");
        setStatus("error");
      }
    })();
  }, [slug]);

  const handleGetMyGrade = () => {
    const target = ctaAddress.trim()
      ? `/cleanbi-explorer?address=${encodeURIComponent(ctaAddress.trim())}`
      : "/cleanbi-explorer";
    window.location.href = target;
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (status === "error" || !data) {
    return (
      <div className="min-h-screen bg-background py-16 px-4" data-testid="page-share-error">
        <Helmet>
          <title>Report Not Found | WashBizHub CLEANBI</title>
          <meta name="robots" content="noindex,nofollow" />
        </Helmet>
        <div className="max-w-md mx-auto">
          <Card className="border-destructive/40">
            <CardContent className="p-8 text-center">
              <AlertTriangle className="h-10 w-10 mx-auto mb-4 text-destructive" />
              <h2 className="text-xl font-semibold mb-2">Report Not Found</h2>
              <p className="text-sm text-muted-foreground mb-6">{errorMsg}</p>
              <Link href="/cleanbi-explorer">
                <Button data-testid="button-go-explorer">
                  Get a CLEANBI Grade <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const gradeColor = getGradeColor(data.grade);
  const gradeLabel = getGradeLabel(data.grade);
  const snap = (data.snapshot || {}) as any;

  const ogImageUrl = `https://washbizhub.com/api/cleanbi/share/${data.shareSlug}/og.png`;
  const shareUrl = `https://washbizhub.com/r/${data.shareSlug}`;

  return (
    <div className="min-h-screen bg-background pb-24" data-testid="page-share-view">
      <Helmet>
        <title>{`CLEANBI Grade ${data.grade.toUpperCase()} (${data.score}) — ${data.address} | WashBizHub`}</title>
        <meta
          name="description"
          content={`This U.S. laundromat location scored ${data.score} (Grade ${data.grade.toUpperCase()}) on the CLEANBI 17-factor analysis. ${gradeLabel}. View the breakdown.`}
        />
        <link rel="canonical" href={shareUrl} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={shareUrl} />
        <meta property="og:title" content={`CLEANBI Grade ${data.grade.toUpperCase()} — ${data.address}`} />
        <meta property="og:description" content={`Score: ${data.score} of 100. ${gradeLabel}. Powered by WashBizHub.`} />
        <meta property="og:image" content={ogImageUrl} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={`CLEANBI Grade ${data.grade.toUpperCase()} score card for ${data.address}`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`CLEANBI Grade ${data.grade.toUpperCase()} — ${data.address}`} />
        <meta name="twitter:description" content={`Score: ${data.score} of 100. ${gradeLabel}. Powered by WashBizHub.`} />
        <meta name="twitter:image" content={ogImageUrl} />
      </Helmet>

      {/* Hero — public, share-friendly */}
      <section className="relative overflow-hidden bg-[#0A1628] text-white border-b border-white/10">
        <div className="absolute inset-0 opacity-25" style={{
          background: `radial-gradient(circle at 50% 30%, ${gradeColor}, transparent 50%)`
        }} />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/10 border border-white/20 text-white/80 text-xs font-medium mb-4">
              <Sparkles className="h-3.5 w-3.5" style={{ color: "#C8A661" }} />
              CLEANBI™ Score Card
            </div>

            <p className="text-sm text-white/60 mb-2 flex items-center justify-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" /> {data.address}
            </p>

            <div className="my-6">
              <div
                className="inline-flex items-center justify-center text-7xl sm:text-8xl font-bold leading-none"
                style={{ color: gradeColor, fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}
              >
                {data.grade.toUpperCase() === "NEEDS WORK" ? "NW" : data.grade.toUpperCase()}
              </div>
              <div className="text-2xl font-semibold text-white/90 mt-2">
                {data.score} <span className="text-base text-white/50 font-normal">/ 100</span>
              </div>
              <div className="text-sm text-white/65 mt-2">{gradeLabel}</div>
              {data.opportunityLevel && (
                <div className="inline-block mt-3 px-3 py-1 rounded-md text-xs font-semibold"
                     style={{ backgroundColor: `${gradeColor}20`, color: gradeColor, border: `1px solid ${gradeColor}40` }}>
                  {data.opportunityLevel}
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-4 text-xs text-white/50 mt-4">
              <span className="flex items-center gap-1.5"><Eye className="h-3 w-3" /> {data.viewCount} views</span>
              <span>•</span>
              <span>Snapshot from {new Date(data.createdAt).toLocaleDateString()}</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* What's in the full report — paywalled tease */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <h2 className="text-2xl font-bold mb-2 text-center" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
          What's in the Full Report
        </h2>
        <p className="text-sm text-muted-foreground text-center mb-6 max-w-2xl mx-auto">
          This share is a grade preview. The full $79 17-factor analysis includes everything below.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { label: "All 17 weighted scoring factors", body: "See how this address scores on each factor — not just the overall grade." },
            { label: "1/3/5 mile demographics", body: "Population, income, renter share, and housing density at three radii from Census ACS." },
            { label: "Competitor map & threat scoring", body: "Every competing laundromat within 5 miles with rating, reviews, and saturation index." },
            { label: "Revenue projection", body: "Conservative / moderate / aggressive revenue scenarios based on demographic capacity." },
            { label: "BLS employment data", body: "Quarterly Census of Employment and Wages for the county — market sizing." },
            { label: "Lender-ready PDF export", body: "Drop into your SBA file or buyer's package with full source citations." },
          ].map((item, i) => (
            <Card key={i} className="border-border/60" data-testid={`card-tease-${i}`}>
              <CardContent className="p-4 flex items-start gap-3">
                <Lock className="h-4 w-4 mt-0.5 flex-shrink-0" style={{ color: "#C8A661" }} />
                <div>
                  <div className="font-semibold text-sm mb-1">{item.label}</div>
                  <div className="text-xs text-muted-foreground leading-relaxed">{item.body}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Methodology trust line */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-8">
        <Card className="border-border/60 bg-muted/30">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 mt-0.5 flex-shrink-0" style={{ color: "#2BB5B2" }} />
              <div className="text-sm text-muted-foreground leading-relaxed">
                <strong className="text-foreground">How this is calculated:</strong> 17 weighted factors across population density,
                income, competitor saturation, traffic, walkability, and rental demographics — sourced from
                U.S. Census Bureau ACS, Bureau of Labor Statistics, Google Places, and county property records.
                {" "}
                <Link href="/methodology#data-sources" className="underline text-foreground font-medium" data-testid="link-methodology">
                  See full methodology
                </Link>.
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Conversion CTA */}
      <section className="bg-[#0A1628] text-white py-12 sm:py-16">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
            Score any address — consultant-grade
          </h2>
          <p className="text-white/75 mb-5 max-w-xl mx-auto">
            Free instant grade letter for any U.S. address. Full 17-factor analysis — competitor map, demographics, revenue projection, lender-ready PDF — is $79 per address. Pro $149/mo for unlimited.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 mb-6 text-xs" data-testid="text-share-use-cases">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 border border-white/15 text-white/85" data-testid="badge-share-use-new">
              <Sparkles className="h-3 w-3" style={{ color: "#C8A661" }} /> New location scouting
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 border border-white/15 text-white/85" data-testid="badge-share-use-buy">
              <Shield className="h-3 w-3" style={{ color: "#C8A661" }} /> Pre-purchase due diligence
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 border border-white/15 text-white/85" data-testid="badge-share-use-existing">
              <MapPin className="h-3 w-3" style={{ color: "#C8A661" }} /> Score your current mat
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 max-w-xl mx-auto">
            <Input
              type="text"
              placeholder="Enter any U.S. street address or city"
              value={ctaAddress}
              onChange={(e) => setCtaAddress(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleGetMyGrade(); }}
              className="bg-white/10 border-white/20 text-white placeholder:text-white/40 flex-1"
              data-testid="input-cta-address"
            />
            <Button
              size="lg"
              onClick={handleGetMyGrade}
              className="font-semibold whitespace-nowrap"
              style={{ backgroundColor: "#C8A661", color: "#09152B" }}
              data-testid="button-cta-get-grade"
            >
              <span className="hidden sm:inline">Get My Grade — Free Preview · From $79</span>
              <span className="sm:hidden">Get My Grade · From $79</span>
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>

          <div className="flex items-center justify-center gap-x-5 gap-y-2 text-xs text-white/55 mt-5 flex-wrap">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3 w-3" style={{ color: "#2BB5B2" }} /> Free grade preview</span>{/* copy-guard-ok: share-page feature chip describing what the link shows */}
            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3 w-3" style={{ color: "#2BB5B2" }} /> Full report from $79</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3 w-3" style={{ color: "#2BB5B2" }} /> Replaces a $1,500 broker market study</span>
          </div>
        </div>
      </section>

      <footer className="text-center py-6 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground transition-colors" data-testid="link-footer-home">
          Powered by WashBizHub.com — Industry intelligence for laundromat owners and investors
        </Link>
      </footer>

      {/* Sticky bottom conversion bar — always visible, drives mobile conversions and stays in view as visitors scroll the report */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50 bg-[#0A1628]/95 backdrop-blur-sm border-t-2 border-[#C8A661]/40 px-3 py-2.5 sm:py-3"
        data-testid="bar-sticky-cta"
      >
        <div className="max-w-4xl mx-auto flex items-center gap-2">
          <div className="hidden md:block flex-shrink-0 pr-2">
            <div className="text-xs uppercase tracking-wider text-white/55 font-bold">Score Any Address</div>
            <div className="text-xs font-semibold text-white whitespace-nowrap">17-factor consultant report</div>
          </div>
          <Input
            type="text"
            placeholder="Your address..."
            value={ctaAddress}
            onChange={(e) => setCtaAddress(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleGetMyGrade(); }}
            className="bg-white/10 border-white/25 text-white placeholder:text-white/45 flex-1 h-10"
            data-testid="input-sticky-address"
          />
          <Button
            onClick={handleGetMyGrade}
            className="font-semibold whitespace-nowrap"
            style={{ backgroundColor: "#C8A661", color: "#09152B" }}
            data-testid="button-sticky-cta"
          >
            <span className="hidden sm:inline">Get My Full Report — $79</span>
            <span className="sm:hidden">Get Report $79</span>
            <ArrowRight className="h-4 w-4 ml-1.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
