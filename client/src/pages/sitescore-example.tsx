import { useEffect, useState } from "react";
import { useRoute, Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SEO } from "@/components/SEO";
import { ArrowLeft, Loader2, MapPin, TrendingUp } from "lucide-react";
import { getFamousExample, FAMOUS_EXAMPLES } from "@/data/sitescore-famous-examples";
import { ReportCard } from "@/pages/sitescore";
import { AnonymousLockOverlay } from "@/components/cleanbi/AnonymousLockOverlay";
import NotFound from "@/pages/not-found";

export default function SiteScoreExamplePage() {
  const [, params] = useRoute("/sitescore/example/:slug");
  const slug = params?.slug;
  const example = slug ? getFamousExample(slug) : undefined;
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!example) return;
    setLoading(true);
    setError(null);
    fetch("/api/sitescore/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: example.address, useCase: example.useCase }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.ok && data.report) setReport(data.report);
        else setError(data.error || "Could not generate this example score.");
      })
      .catch((e) => setError(e?.message || "Network error."))
      .finally(() => setLoading(false));
  }, [example?.slug]);

  if (!example) return <NotFound />;

  const others = FAMOUS_EXAMPLES.filter((e) => e.slug !== example.slug).slice(0, 6);

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title={`SiteScore Example: ${example.hook} | WashBizHub`}
        description={`Real SiteScore for ${example.useCaseLabel} at ${example.address}. Live grade, subscores, AI investor narrative, and key data points — all from public Census, FEMA, HUD, BLS data.`}
        canonicalUrl={`/sitescore/example/${example.slug}`}
      />

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#0A1628] to-[#0A1628]/95 text-white py-12 px-6">
        <div className="max-w-5xl mx-auto">
          <Link href="/sitescore">
            <Button variant="ghost" size="sm" className="text-white/70 hover:text-white hover:bg-white/10 mb-4" data-testid="link-back">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back to SiteScore
            </Button>
          </Link>
          <Badge variant="outline" className="mb-3 border-[#C8A661] text-[#C8A661] bg-[#C8A661]/10">
            SiteScore Example
          </Badge>
          <h1 className="text-3xl md:text-5xl font-bold mb-3 tracking-tight">{example.hook}</h1>
          <div className="flex items-center gap-2 text-white/70">
            <MapPin className="w-4 h-4" />
            <span data-testid="text-example-address">{example.address}</span>
            <span className="text-white/40 mx-1">·</span>
            <span>{example.useCaseLabel}</span>
          </div>
        </div>
      </section>

      {/* Report */}
      <section className="max-w-5xl mx-auto px-6 py-10">
        {loading && (
          <Card>
            <CardContent className="p-12 text-center space-y-3">
              <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#C8A661]" />
              <div className="text-sm text-muted-foreground">
                Pulling 9 data sources for {example.city}...
              </div>
            </CardContent>
          </Card>
        )}
        {error && !loading && (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="p-6 text-center space-y-3">
              <div className="text-destructive font-medium">Could not load this example</div>
              <div className="text-sm text-muted-foreground">{error}</div>
              <Link href="/sitescore">
                <Button variant="outline" size="sm">Try a different address</Button>
              </Link>
            </CardContent>
          </Card>
        )}
        {report && !loading && (
          <div className="space-y-6">
            <ReportCard report={report} />
            {typeof report.lockedFieldCount === "number" && report.lockedFieldCount > 0 && (
              <AnonymousLockOverlay
                lockedFieldCount={report.lockedFieldCount}
                subCopy="Sign up free, or get Pro ($149/mo, 30-day money-back) to unlock the trade-area population, daytime workers, top competitors, anchor tenants, BLS wages, lease estimates, and the rest of the SiteScore intel."
                minHeight={260}
                data-testid="sitescore-example-anon-lock"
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
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="bg-muted/30 py-12 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-3">Score your own address</h2>
          <p className="text-muted-foreground mb-6">
            Same engine, same data sources, your address. Free, no signup, 30 seconds.
          </p>
          <Link href="/sitescore">
            <Button size="lg" className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661] font-semibold" data-testid="button-cta-score">
              <TrendingUp className="w-4 h-4 mr-2" />
              Get My SiteScore
            </Button>
          </Link>
        </div>
      </section>

      {/* More examples */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <h2 className="text-2xl font-bold mb-6">More famous addresses, scored</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {others.map((ex) => (
            <Link key={ex.slug} href={`/sitescore/example/${ex.slug}`}>
              <Card className="hover-elevate cursor-pointer h-full" data-testid={`other-example-${ex.slug}`}>
                <CardContent className="p-5 space-y-2">
                  <Badge variant="outline" className="text-xs">{ex.useCaseLabel}</Badge>
                  <div className="font-semibold">{ex.hook}</div>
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
    </div>
  );
}
