import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Clock, Cog, ArrowRight, Search, AlertCircle } from "lucide-react";
import { Helmet } from "react-helmet-async";

interface CityLocation {
  id: string;
  name: string;
  slug: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  washer_count?: number | null;
  dryer_count?: number | null;
  equipment_brand?: string | null;
  is_24_hours?: boolean;
}

interface CityData {
  state: string;
  stateName: string;
  city: string;
  stateSlug: string;
  citySlug: string;
  totalCount: number;
  locations: CityLocation[];
  stats: {
    avgWashers: number | null;
    avgDryers: number | null;
    open24h: number;
    withMachineData: number;
  };
}

export default function LaundromatCityPage() {
  const params = useParams<{ state: string; city: string }>();
  const stateSlug = params.state || "";
  const citySlug = params.city || "";

  const { data, isLoading, error } = useQuery<CityData>({
    queryKey: ["/api/public/laundromats", stateSlug, citySlug],
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <Skeleton className="h-12 w-2/3 mb-4" />
        <Skeleton className="h-6 w-1/2 mb-8" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-2xl text-center">
        <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h1 className="text-2xl font-bold mb-2">City not found</h1>
        <p className="text-muted-foreground mb-6">We don't have laundromats indexed for that location yet.</p>
        <Link href="/cleanbi-map"><Button data-testid="link-back-to-map">Browse the full map →</Button></Link>
      </div>
    );
  }

  const titleH1 = `Laundromats in ${data.city}, ${data.state}`;
  const seoTitle = `${data.totalCount} Laundromats in ${data.city}, ${data.state} — Hours, Equipment & Score Each Location`;
  const seoDesc = `Browse ${data.totalCount} laundromats in ${data.city}, ${data.stateName}. See machine counts, equipment brand, hours, and run a free 17-factor CLEANBI location grade on any address.`;
  const canonical = `https://washbizhub.com/laundromats/${data.stateSlug}/${data.citySlug}`;

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl" data-testid="page-laundromat-city">
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDesc} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDesc} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ItemList",
          "name": titleH1,
          "numberOfItems": data.totalCount,
          "itemListElement": data.locations.slice(0, 10).map((loc, i) => ({
            "@type": "ListItem",
            "position": i + 1,
            "item": {
              "@type": "LocalBusiness",
              "name": loc.name,
              "address": {
                "@type": "PostalAddress",
                "streetAddress": loc.address,
                "addressLocality": loc.city,
                "addressRegion": loc.state,
                "postalCode": loc.zip_code,
              },
            },
          })),
        })}</script>
      </Helmet>

      <nav className="text-xs text-muted-foreground mb-4" aria-label="Breadcrumb">
        <Link href="/cleanbi-map" className="hover:underline">All Cities</Link>
        <span className="mx-1.5">›</span>
        <span>{data.stateName}</span>
        <span className="mx-1.5">›</span>
        <span className="text-foreground">{data.city}</span>
      </nav>

      <h1 className="text-3xl sm:text-4xl font-bold mb-2" data-testid="text-city-h1">{titleH1}</h1>
      <p className="text-muted-foreground mb-6">
        {data.totalCount.toLocaleString()} indexed locations · {data.stats.open24h} open 24 hours
        {data.stats.avgWashers ? ` · avg ${data.stats.avgWashers} washers / ${data.stats.avgDryers ?? "?"} dryers per store` : ""}
      </p>

      <Card className="mb-8 bg-[#0A1628] text-white border-[#C8A661]/30">
        <CardContent className="pt-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex-1">
            <div className="text-sm text-[#C8A661] font-bold uppercase tracking-wider mb-1">Buying or building in {data.city}?</div>
            <div className="text-base text-white/90">Score any address in {data.city} on 17 demographic, traffic & competition factors. Free, 30 seconds, no signup.</div>
          </div>
          <Link href={`/cleanbi-explorer?address=${encodeURIComponent(data.city + ", " + data.state)}`}>
            <Button className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 font-bold" data-testid="cta-grade-address">
              <Search className="h-4 w-4 mr-2" /> Grade an Address
            </Button>
          </Link>
        </CardContent>
      </Card>

      <h2 className="text-xl font-bold mb-4">Top {Math.min(20, data.locations.length)} laundromats</h2>
      <div className="space-y-3">
        {data.locations.map((loc) => (
          <Card key={loc.id} className="hover-elevate" data-testid={`card-location-${loc.id}`}>
            <CardContent className="pt-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-base mb-1">{loc.name}</h3>
                  <div className="text-sm text-muted-foreground flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{loc.address}, {loc.city}, {loc.state} {loc.zip_code}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {loc.is_24_hours && <Badge variant="secondary" className="gap-1"><Clock className="h-3 w-3" /> 24 hours</Badge>}
                    {loc.washer_count != null && <Badge variant="outline">{loc.washer_count} washers</Badge>}
                    {loc.dryer_count != null && <Badge variant="outline">{loc.dryer_count} dryers</Badge>}
                    {loc.equipment_brand && <Badge variant="outline" className="gap-1"><Cog className="h-3 w-3" /> {loc.equipment_brand}</Badge>}
                  </div>
                </div>
                <Link href={`/cleanbi-explorer?address=${encodeURIComponent(loc.address + ", " + loc.city + ", " + loc.state)}`}>
                  <Button variant="outline" size="sm" data-testid={`button-score-${loc.id}`}>
                    Score this <ArrowRight className="h-3 w-3 ml-1" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {data.totalCount > data.locations.length && (
        <p className="text-center text-sm text-muted-foreground mt-6">
          Showing top {data.locations.length} of {data.totalCount.toLocaleString()} indexed in {data.city}.
        </p>
      )}

      <div className="mt-12 pt-8 border-t text-center">
        <h3 className="text-lg font-bold mb-2">Looking to buy a laundromat in {data.city}?</h3>
        <p className="text-sm text-muted-foreground mb-4">Generate an investment-grade Acquisition Memo for any deal — $129 once, or 5 included with Pro.</p>
        <Link href={`/acquisition-memo-landing?city=${encodeURIComponent(data.city)}&state=${data.state}`}>
          <Button variant="default" data-testid="cta-acquisition-memo">See an Acquisition Memo →</Button>
        </Link>
      </div>
    </div>
  );
}
