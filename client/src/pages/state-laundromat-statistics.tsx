import { useRoute, Link } from "wouter";
import { SEO } from "@/components/SEO";
import { SocialShare } from "@/components/SocialShare";
import { ArrowRight, TrendingUp, Building2, DollarSign, Users, MapPin, BarChart3, ChevronRight } from "lucide-react";
import { STATE_STATS, getStateStats, toTitleCase, ALL_STATE_SLUGS } from "@/data/state-stats-data";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EEATAuthorBlock } from "@/components/content/EEATAuthorBlock";
import { AEOAnswerBox } from "@/components/content/AEOAnswerBox";
import { PremiumFAQSection } from "@/components/content/PremiumFAQSection";
import { InternalLinkCluster, DEFAULT_LINK_CLUSTERS } from "@/components/content/InternalLinkCluster";

const GRADE_COLORS: Record<string, string> = {
  High: "text-green-400",
  Medium: "text-yellow-400",
  Low: "text-blue-400",
  Growing: "text-green-400",
  Stable: "text-yellow-400",
  Emerging: "text-blue-400",
};

function StatCard({ icon: Icon, label, value, sub }: { icon: React.ElementType; label: string; value: string; sub?: string }) {
  return (
    <Card className="bg-[#0A1628] border-[#C8A661]/20">
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-md bg-[#C8A661]/10 shrink-0">
            <Icon className="h-5 w-5 text-[#C8A661]" />
          </div>
          <div>
            <p className="text-xs text-white/50 uppercase tracking-wider mb-1">{label}</p>
            <p className="text-xl font-bold text-white">{value}</p>
            {sub && <p className="text-xs text-white/40 mt-0.5">{sub}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function StateLaundromatStatistics() {
  const [, params] = useRoute("/laundromat-statistics/:state");
  const stateSlug = params?.state ?? "";
  const data = getStateStats(stateSlug);

  if (!data) {
    return (
      <div className="min-h-screen bg-[#09152B] flex flex-col items-center justify-center text-white">
        <h1 className="text-2xl font-bold mb-4">State Not Found</h1>
        <p className="text-white/60 mb-6">We couldn't find statistics for that state.</p>
        <Link href="/laundromat-industry-statistics">
          <Button>View National Statistics</Button>
        </Link>
      </div>
    );
  }

  const OG_IMAGE = `https://washbizhub.com/og-image.png`;

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://washbizhub.com/#website",
        "name": "WashBizHub",
        "url": "https://washbizhub.com",
        "potentialAction": { "@type": "SearchAction", "target": "https://washbizhub.com/blog?search={search_term_string}", "query-input": "required name=search_term_string" }
      },
      {
        "@type": "Organization",
        "@id": "https://washbizhub.com/#organization",
        "name": "WashBizHub",
        "url": "https://washbizhub.com",
        "logo": { "@type": "ImageObject", "url": "https://washbizhub.com/washbizhub-logo.png", "width": 400, "height": 60 },
        "founder": { "@type": "Person", "name": "Nick Kremers", "url": "https://washbizhub.com/about-us", "jobTitle": "Founder & Third-Generation Laundromat Professional", "sameAs": ["https://www.facebook.com/groups/thelaundromat"] },
        "sameAs": ["https://www.facebook.com/groups/thelaundromat"]
      },
      {
        "@type": "Dataset",
        "name": `${data.state} Laundromat Industry Statistics 2026`,
        "description": `Market data for the ${data.state} laundromat industry: ${data.estimatedLocations.toLocaleString()} estimated locations, average sale price ${data.avgSalePrice}, average annual revenue ${data.avgAnnualRevenue}.`,
        "url": `https://washbizhub.com/laundromat-statistics/${data.slug}`,
        "creator": { "@type": "Organization", "name": "WashBizHub", "url": "https://washbizhub.com" },
        "dateModified": "2026-01-01",
        "variableMeasured": ["Estimated Locations", "Average Sale Price", "Average Annual Revenue", "Renter Rate", "Market Trend"],
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
          { "@type": "ListItem", "position": 2, "name": "Laundromat Statistics", "item": "https://washbizhub.com/laundromat-industry-statistics" },
          { "@type": "ListItem", "position": 3, "name": `${data.state} Statistics`, "item": `https://washbizhub.com/laundromat-statistics/${data.slug}` },
        ],
      },
      {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": `How many laundromats are in ${data.state}?`,
            "acceptedAnswer": { "@type": "Answer", "text": `${data.state} has an estimated ${data.estimatedLocations.toLocaleString()} laundromat locations as of 2026. The primary markets are ${data.topCities.slice(0, 3).join(", ")}.` },
          },
          {
            "@type": "Question",
            "name": `What is the average laundromat sale price in ${data.state}?`,
            "acceptedAnswer": { "@type": "Answer", "text": `The average laundromat sale price in ${data.state} is ${data.avgSalePrice}. Average annual revenue is ${data.avgAnnualRevenue} with an average ROI of ${data.avgROI}.` },
          },
          {
            "@type": "Question",
            "name": `Is the ${data.state} laundromat market growing?`,
            "acceptedAnswer": { "@type": "Answer", "text": `The ${data.state} laundromat market is ${data.marketTrend.toLowerCase()}. ${data.trendNote}` },
          },
        ],
      },
    ],
  };

  return (
    <>
      <SEO
        title={`Laundromat Industry Statistics ${data.state} 2026`}
        description={`${data.state} laundromat industry data 2026: ${data.estimatedLocations.toLocaleString()} locations, avg sale price ${data.avgSalePrice}, avg revenue ${data.avgAnnualRevenue}. Market trend: ${data.marketTrend}. Top cities: ${data.topCities.slice(0, 3).join(", ")}.`}
        canonicalUrl={`/laundromat-statistics/${data.slug}`}
        ogType="article"
        ogImage={OG_IMAGE}
        keywords={[`${data.state} laundromat statistics`, `laundromat market ${data.state}`, `laundromat for sale ${data.state}`, `laundromat industry data ${data.state} 2026`, `coin laundry ${data.state}`, "laundromat market data", "laundromat investment"]}
        structuredData={structuredData}
        datePublished="2026-01-01"
        dateModified={new Date().toISOString().split('T')[0]}
        articleSection="Laundromat Industry Statistics"
        author={{ name: "Nick Kremers", expertise: "Founder & Laundromat Industry Expert", credentials: "Third-generation laundromat professional, WashBizHub founder, WashBizHub community leader" }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Laundromat Statistics", url: "/laundromat-industry-statistics" },
          { name: `${data.state} Statistics`, url: `/laundromat-statistics/${data.slug}` }
        ]}
        faqs={[
          { question: `How many laundromats are in ${data.state}?`, answer: `${data.state} has an estimated ${data.estimatedLocations.toLocaleString()} laundromat locations as of 2026. The primary markets are ${data.topCities.slice(0, 3).join(", ")}.` },
          { question: `What is the average laundromat sale price in ${data.state}?`, answer: `The average laundromat sale price in ${data.state} is ${data.avgSalePrice}. Average annual revenue is ${data.avgAnnualRevenue} with an average ROI of ${data.avgROI}.` },
          { question: `Is the ${data.state} laundromat market growing?`, answer: `The ${data.state} laundromat market is ${data.marketTrend.toLowerCase()}. ${data.trendNote}` }
        ]}
      />

      <div className="min-h-screen bg-[#09152B]">
        {/* Hero */}
        <div className="bg-gradient-to-b from-[#0A1628] to-[#09152B] border-b border-[#C8A661]/20 py-12 px-4">
          <div className="max-w-5xl mx-auto">
            <nav className="flex items-center gap-2 text-xs text-white/40 mb-6">
              <Link href="/" className="hover:text-white/60">Home</Link>
              <ChevronRight className="h-3 w-3" />
              <Link href="/laundromat-industry-statistics" className="hover:text-white/60">Laundromat Statistics</Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-white/70">{data.state}</span>
            </nav>

            <div className="flex flex-wrap items-center gap-3 mb-4">
              <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 text-xs">
                {data.stateCode}
              </Badge>
              <Badge className={`text-xs border-transparent bg-transparent ${GRADE_COLORS[data.marketTrend]}`}>
                ● {data.marketTrend} Market
              </Badge>
              <Badge className="bg-white/10 text-white/60 border-transparent text-xs">
                {data.competitionLevel} Competition
              </Badge>
            </div>

            <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              {data.state} Laundromat Industry Statistics 2026
            </h1>
            <p className="text-white/60 text-base max-w-3xl leading-relaxed mb-4">
              Market intelligence for laundromat investors, operators, and buyers in {data.state}. Data sourced from industry surveys, broker transactions, and WashBizHub's proprietary deal database.
            </p>
            <SocialShare
              url={`/laundromat-statistics/${data.slug}`}
              title={`${data.state} Laundromat Industry Statistics 2026`}
              description={`Market data for the ${data.state} laundromat industry: ${data.estimatedLocations.toLocaleString()} locations, avg sale price ${data.avgSalePrice}.`}
              buttonVariant="outline"
              buttonSize="sm"
              className="border-[#C8A661]/30 text-[#C8A661]"
            />
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 py-10">

          {/* AEO Answer Box — featured snippet / AI search optimization — TOP PLACEMENT */}
          <AEOAnswerBox
            primaryQuestion={`How many laundromats are in ${data.state} and what is the average sale price?`}
            directAnswer={`${data.state} has an estimated ${data.estimatedLocations.toLocaleString()} laundromat locations as of 2026. The average sale price is ${data.avgSalePrice}, with average annual revenue of ${data.avgAnnualRevenue}. The market trend is currently ${data.marketTrend.toLowerCase()}.`}
            additionalContext={`Top markets include ${data.topCities.slice(0, 3).join(", ")}. The renter rate is ${data.renterRate}%, which is a key driver of laundromat demand in ${data.state}.`}
            className="mb-8"
          />

          {/* Key Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            <StatCard icon={Building2} label="Est. Locations" value={data.estimatedLocations.toLocaleString()} sub="Active laundromats" />
            <StatCard icon={DollarSign} label="Avg Sale Price" value={data.avgSalePrice} sub="Median business price" />
            <StatCard icon={BarChart3} label="Avg Annual Revenue" value={data.avgAnnualRevenue} sub="Per-store average" />
            <StatCard icon={TrendingUp} label="Avg ROI" value={data.avgROI} sub="Year 1 return" />
          </div>

          {/* Market Overview */}
          <div className="grid md:grid-cols-2 gap-6 mb-10">
            <Card className="bg-[#0A1628] border-[#C8A661]/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-[#C8A661] text-base flex items-center gap-2">
                  <MapPin className="h-4 w-4" /> Top Markets in {data.state}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {data.topCities.map((city, i) => (
                    <div key={city} className="flex items-center gap-3">
                      <span className="w-5 h-5 rounded-full bg-[#C8A661]/20 text-[#C8A661] text-xs flex items-center justify-center font-bold shrink-0">
                        {i + 1}
                      </span>
                      <Link href={`/laundromats-for-sale/${data.slug}/${city.toLowerCase().replace(/[\s.]+/g, "-")}`}
                        className="text-white/80 hover:text-white text-sm transition-colors">
                        {city}
                      </Link>
                      <ArrowRight className="h-3 w-3 text-white/30 ml-auto" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#0A1628] border-[#C8A661]/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-[#C8A661] text-base flex items-center gap-2">
                  <Users className="h-4 w-4" /> Market Demographics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-white/60 text-sm">Renter-Occupied Housing</span>
                  <span className="text-white font-semibold">{data.renterRate}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-[#C8A661] rounded-full" style={{ width: `${data.renterRate}%` }} />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white/60 text-sm">Median Household Income</span>
                  <span className="text-white font-semibold">${data.medianHouseholdIncome.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white/60 text-sm">Population Density</span>
                  <span className={`font-semibold text-sm ${GRADE_COLORS[data.populationDensity]}`}>{data.populationDensity}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white/60 text-sm">Dominant Equipment Brand</span>
                  <Link href={`/equipment/${data.dominantEquipment.toLowerCase().replace(/ /g, "-")}`} className="text-[#C8A661] text-sm hover:underline">
                    {data.dominantEquipment}
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Market Intelligence */}
          <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-10">
            <CardHeader>
              <CardTitle className="text-white text-lg">{data.state} Laundromat Market Intelligence</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white/70 leading-relaxed mb-4">{data.industryNote}</p>
              <div className="bg-white/5 rounded-md p-4 border border-[#C8A661]/15">
                <p className="text-[#C8A661] text-sm font-semibold mb-1">Market Trend: {data.marketTrend}</p>
                <p className="text-white/60 text-sm">{data.trendNote}</p>
              </div>
            </CardContent>
          </Card>

          {/* Operational Data */}
          <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-10">
            <CardHeader>
              <CardTitle className="text-white text-lg">Operational Benchmarks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { label: "Average Store Size", value: `${data.avgLaundromatSqft.toLocaleString()} sq ft` },
                  { label: "Average Sale Price", value: data.avgSalePrice },
                  { label: "Average Annual Revenue", value: data.avgAnnualRevenue },
                  { label: "Average ROI", value: data.avgROI },
                  { label: "Market Competition", value: `${data.competitionLevel} Competition` },
                  { label: "Market Trend", value: data.marketTrend },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-white/5 rounded-md p-3">
                    <p className="text-white/40 text-xs mb-1">{label}</p>
                    <p className="text-white font-semibold text-sm">{value}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Premium FAQ — schema-marked, accordion, PAA-optimized */}
          <PremiumFAQSection
            faqs={[
              { question: `How many laundromats are in ${data.state}?`, answer: `${data.state} has an estimated ${data.estimatedLocations.toLocaleString()} laundromat locations as of 2026. The primary markets are ${data.topCities.slice(0, 3).join(", ")}.` },
              { question: `What is the average laundromat sale price in ${data.state}?`, answer: `The average sale price for a laundromat in ${data.state} is ${data.avgSalePrice}, based on recent transactions and broker listings. This varies significantly by location, equipment age, and store revenues.` },
              { question: `Is ${data.state} a good state to buy a laundromat?`, answer: `${data.state} is rated as a ${data.marketTrend} market for laundromats. With a renter rate of ${data.renterRate} and ${data.estimatedLocations.toLocaleString()} locations, the market has ${data.growthRate > 0 ? "positive growth trends" : "stable characteristics"}. Use the CLEANBI Explorer to score specific addresses before investing.` },
              { question: `What is the average annual revenue for a laundromat in ${data.state}?`, answer: `The average laundromat in ${data.state} generates ${data.avgAnnualRevenue} in annual revenue. Top-performing stores in high-density urban areas often exceed this figure significantly.` },
              { question: `What are the best cities for laundromats in ${data.state}?`, answer: `The top cities for laundromat investment in ${data.state} are: ${data.topCities.join(", ")}. These markets offer high renter density, strong foot traffic, and established coin-laundry demand.` },
            ]}
            title={`Laundromat Industry FAQs — ${data.state}`}
            className="mb-8"
          />

          {/* EEAT Author Block */}
          <EEATAuthorBlock
            author={{
              publishedAt: "2026-01-01",
              updatedAt: new Date().toISOString(),
              sourceCount: 5,
              showConsultCTA: true,
            }}
            className="mb-8"
          />

          {/* Internal Links */}
          <InternalLinkCluster
            links={DEFAULT_LINK_CLUSTERS.statistics}
            title="Related Tools & Market Intelligence"
            className="mb-8"
          />

          {/* CTA */}
          <div className="bg-gradient-to-r from-[#0A1628] to-[#0d1f3c] border border-[#C8A661]/30 rounded-md p-6 flex flex-wrap gap-4 items-center justify-between">
            <div>
              <h3 className="text-white font-bold text-lg mb-1">Ready to Find Laundromats for Sale in {data.state}?</h3>
              <p className="text-white/60 text-sm">Use CLEANBI Explorer to score any {data.state} address and find deals before they go public.</p>
            </div>
            <div className="flex gap-3 flex-wrap">
              <Link href="/laundromats-for-sale">
                <Button variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">
                  View {data.state} Listings
                </Button>
              </Link>
              <Link href="/cleanbi-explorer">
                <Button className="bg-[#C8A661] text-[#0A1628] font-bold hover:bg-[#d4b472]">
                  Score an Address Free
                </Button>
              </Link>
            </div>
          </div>

          {/* Other States */}
          <div className="mt-12">
            <h2 className="text-white font-bold text-lg mb-4">Explore Other State Markets</h2>
            <div className="flex flex-wrap gap-2">
              {ALL_STATE_SLUGS.filter(s => s !== stateSlug).slice(0, 20).map(s => (
                <Link key={s} href={`/laundromat-statistics/${s}`}>
                  <Badge className="bg-white/10 text-white/70 border-white/10 hover:bg-white/15 cursor-pointer text-xs">
                    {STATE_STATS[s].state}
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
