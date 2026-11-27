import { useParams, Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, TrendingUp, Users, DollarSign, Building2, Search, BarChart3, ArrowRight, ChevronRight, Thermometer, Star } from "lucide-react";
import { CITY_FOR_SALE_DATA, getCitiesByState, type CityForSaleData } from "@/data/city-for-sale-data";

function getTemperatureColor(temp: string) {
  switch (temp) {
    case "hot": return "text-red-500";
    case "warm": return "text-orange-500";
    case "moderate": return "text-yellow-500";
    case "cool": return "text-blue-500";
    default: return "text-muted-foreground";
  }
}

function getTemperatureLabel(temp: string) {
  switch (temp) {
    case "hot": return "Hot Market";
    case "warm": return "Warm Market";
    case "moderate": return "Moderate Market";
    case "cool": return "Emerging Market";
    default: return "";
  }
}

function CityPage({ data }: { data: CityForSaleData }) {
  const faqItems = [
    { q: `How much does a laundromat cost in ${data.city}?`, a: `Laundromats for sale in ${data.city}, ${data.stateCode} typically list for ${data.avgListingPrice}. Prices vary based on equipment age, location, lease terms, and revenue. Average annual revenue for mid-size stores is ${data.avgRevenue}. Use CLEANBI Explorer to score specific addresses and get revenue projections.` },
    { q: `Is ${data.city} a good market for buying a laundromat?`, a: `${data.city} has a ${data.renterPercent}% renter population and approximately ${data.estimatedLaundromats.toLocaleString()} laundromats serving ${data.population.toLocaleString()} residents. ${data.marketInsight}` },
    { q: `How do I find laundromats for sale in ${data.city}?`, a: `Search the WashBizHub Marketplace for verified listings, check BizBuySell, contact local laundry brokers, and drive neighborhoods looking for aging stores. The best deals are often found through direct owner outreach — walk in and ask. Score any address with CLEANBI to verify the location before making offers.` },
    { q: `What should I look for when buying a laundromat in ${data.city}?`, a: `Key factors for ${data.city}: lease terms (minimum 10 years remaining), equipment age (under 10 years ideal), utility costs (20-28% of revenue target), neighborhood renter density, parking availability, and competitive proximity. Run every location through CLEANBI's 17-factor analysis before committing capital.` },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "name": `Laundromats for Sale in ${data.city}, ${data.stateCode}`,
        "description": `Find laundromats for sale in ${data.city}, ${data.stateCode}. Average listing price ${data.avgListingPrice}. ${data.estimatedLaundromats}+ laundromats, ${data.renterPercent}% renter population.`,
        "url": `https://washbizhub.com/laundromats-for-sale/${data.slug}`,
      },
      {
        "@type": "FAQPage",
        "mainEntity": faqItems.map(faq => ({
          "@type": "Question",
          "name": faq.q,
          "acceptedAnswer": { "@type": "Answer", "text": faq.a }
        }))
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
          { "@type": "ListItem", "position": 2, "name": "Laundromats for Sale", "item": "https://washbizhub.com/laundromats-for-sale" },
          { "@type": "ListItem", "position": 3, "name": `${data.city}, ${data.stateCode}`, "item": `https://washbizhub.com/laundromats-for-sale/${data.slug}` },
        ]
      }
    ]
  };

  return (
    <>
      <Helmet>
        <title>Laundromats for Sale in {data.city}, {data.stateCode} — {new Date().getFullYear()} Listings & Market Data | WashBizHub</title>
        <meta name="description" content={`Find laundromats for sale in ${data.city}, ${data.stateCode}. Average listing price ${data.avgListingPrice}. ${data.estimatedLaundromats.toLocaleString()} laundromats serving ${data.population.toLocaleString()} residents. ${data.renterPercent}% renter population. Free CLEANBI location analysis.`} />
        <link rel="canonical" href={`https://washbizhub.com/laundromats-for-sale/${data.slug}`} />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
        <meta name="geo.region" content={`US-${data.stateCode}`} />
        <meta name="geo.placename" content={`${data.city}, ${data.state}`} />
        <meta property="og:title" content={`Laundromats for Sale in ${data.city}, ${data.stateCode} — WashBizHub`} />
        <meta property="og:description" content={`Find and analyze laundromats for sale in ${data.city}. Market data, CLEANBI location scoring, and verified listings.`} />
        <meta property="og:url" content={`https://washbizhub.com/laundromats-for-sale/${data.slug}`} />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <div className="min-h-screen bg-background">
        <div className="relative bg-[#0A1628] text-white py-16 md:py-24">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0A1628] via-[#0A1628]/95 to-[#1a2d4a]" />
          <div className="relative max-w-6xl mx-auto px-4">
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#C8A661] mb-4">
              <Link href="/" data-testid="link-home">
                <span className="hover:underline cursor-pointer">Home</span>
              </Link>
              <ChevronRight className="w-3 h-3" />
              <Link href="/laundromats-for-sale" data-testid="link-for-sale-hub">
                <span className="hover:underline cursor-pointer">Laundromats for Sale</span>
              </Link>
              <ChevronRight className="w-3 h-3" />
              <span>{data.city}, {data.stateCode}</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-bold mb-4" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              Laundromats for Sale in {data.city}, {data.stateCode}
            </h1>
            <p className="text-lg md:text-xl text-gray-300 max-w-3xl mb-8">
              {data.marketInsight}
            </p>

            <div className="flex flex-wrap gap-3">
              <Link href="/cleanbi">
                <Button className="bg-[#C8A661] text-[#0A1628] border-[#C8A661]" data-testid="button-analyze-location">
                  <Search className="w-4 h-4 mr-2" />
                  Analyze a {data.city} Location
                </Button>
              </Link>
              <Link href="/marketplace">
                <Button variant="outline" className="border-white/30 text-white backdrop-blur-sm" data-testid="button-view-listings">
                  <Building2 className="w-4 h-4 mr-2" />
                  View Marketplace Listings
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
            <Card data-testid="stat-population">
              <CardContent className="p-4 text-center">
                <Users className="w-5 h-5 mx-auto mb-2 text-[#2BB5B2]" />
                <div className="text-2xl font-bold">{data.population.toLocaleString()}</div>
                <div className="text-sm text-muted-foreground">Population</div>
              </CardContent>
            </Card>
            <Card data-testid="stat-income">
              <CardContent className="p-4 text-center">
                <DollarSign className="w-5 h-5 mx-auto mb-2 text-[#C8A661]" />
                <div className="text-2xl font-bold">${data.medianIncome.toLocaleString()}</div>
                <div className="text-sm text-muted-foreground">Median Income</div>
              </CardContent>
            </Card>
            <Card data-testid="stat-renters">
              <CardContent className="p-4 text-center">
                <Building2 className="w-5 h-5 mx-auto mb-2 text-[#2BB5B2]" />
                <div className="text-2xl font-bold">{data.renterPercent}%</div>
                <div className="text-sm text-muted-foreground">Renter Population</div>
              </CardContent>
            </Card>
            <Card data-testid="stat-market">
              <CardContent className="p-4 text-center">
                <Thermometer className={`w-5 h-5 mx-auto mb-2 ${getTemperatureColor(data.marketTemperature)}`} />
                <div className="text-2xl font-bold">{getTemperatureLabel(data.marketTemperature)}</div>
                <div className="text-sm text-muted-foreground">Market Activity</div>
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <div className="md:col-span-2 space-y-8">
              <section>
                <h2 className="text-2xl font-bold mb-4" data-testid="heading-market-overview">
                  {data.city} Laundromat Market Overview
                </h2>
                <p className="text-muted-foreground mb-4">
                  {data.city}, {data.stateCode} has approximately <strong>{data.estimatedLaundromats.toLocaleString()} laundromats</strong> serving
                  a population of {data.population.toLocaleString()} residents. With a <strong>{data.renterPercent}% renter population</strong> and
                  median household income of <strong>${data.medianIncome.toLocaleString()}</strong>, {data.city} presents
                  {data.marketTemperature === "hot" ? " strong " : data.marketTemperature === "warm" ? " solid " : " steady "}
                  demand for laundromat services.
                </p>
                <p className="text-muted-foreground">
                  Average laundromat listing prices in {data.city} range from <strong>{data.avgListingPrice}</strong>,
                  with annual revenues typically between <strong>{data.avgRevenue}</strong>. Before purchasing any laundromat
                  in {data.city}, run the specific address through CLEANBI Explorer to get a detailed 17-factor location analysis
                  including demographic breakdown, competitor mapping, and revenue projections.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4" data-testid="heading-neighborhoods">
                  Best Neighborhoods to Buy a Laundromat in {data.city}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.topNeighborhoods.map((hood, i) => (
                    <Card key={hood} className="hover-elevate" data-testid={`card-neighborhood-${i}`}>
                      <CardContent className="p-4 flex items-center gap-3">
                        <MapPin className="w-4 h-4 text-[#C8A661] shrink-0" />
                        <div>
                          <div className="font-medium">{hood}</div>
                          <div className="text-xs text-muted-foreground">Analyze with CLEANBI</div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4" data-testid="heading-faq">
                  Frequently Asked Questions: Buying a Laundromat in {data.city}
                </h2>
                <div className="space-y-4">
                  {faqItems.map((faq, i) => (
                    <Card key={i} data-testid={`faq-item-${i}`}>
                      <CardContent className="p-5">
                        <h3 className="font-semibold mb-2">{faq.q}</h3>
                        <p className="text-sm text-muted-foreground">{faq.a}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            </div>

            <div className="space-y-6">
              <Card className="border-[#C8A661]/30 bg-[#0A1628] text-white" data-testid="card-cleanbi-cta">
                <CardContent className="p-6">
                  <BarChart3 className="w-8 h-8 text-[#C8A661] mb-3" />
                  <h3 className="text-lg font-bold mb-2" style={{ color: "#C8A661" }}>Score Any {data.city} Address</h3>
                  <p className="text-sm text-gray-300 mb-4">
                    CLEANBI's 17-factor AI analysis grades any location for laundromat viability — demographics, competition, revenue projections. Free grade preview, full report $49 per address.{/* copy-guard-ok: landing-page marketing copy, reviewed */}
                  </p>
                  <Link href="/cleanbi">
                    <Button className="w-full bg-[#C8A661] text-[#0A1628] border-[#C8A661]" data-testid="button-cleanbi-sidebar">
                      Analyze a Location
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card className="border-[#2BB5B2]/30" data-testid="card-equipment-cta">
                <CardContent className="p-6">
                  <Star className="w-8 h-8 text-[#2BB5B2] mb-3" />
                  <h3 className="text-lg font-bold mb-2">Need Equipment?</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    AAdvantage Laundry Systems offers factory-direct Dexter pricing with $0-down financing. Save $15K-$45K vs retail.
                  </p>
                  <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" className="w-full border-[#2BB5B2] text-[#2BB5B2]" data-testid="button-aadvantage-sidebar">
                      Get Equipment Quote
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </a>
                </CardContent>
              </Card>

              <Card data-testid="card-market-stats">
                <CardContent className="p-6">
                  <TrendingUp className="w-8 h-8 text-[#C8A661] mb-3" />
                  <h3 className="text-lg font-bold mb-3">{data.city} Market Stats</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Laundromats</span>
                      <span className="font-medium">{data.estimatedLaundromats.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Avg Listing Price</span>
                      <span className="font-medium">{data.avgListingPrice}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Avg Revenue</span>
                      <span className="font-medium">{data.avgRevenue}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Market Temp</span>
                      <Badge variant="secondary" className={getTemperatureColor(data.marketTemperature)}>
                        {getTemperatureLabel(data.marketTemperature)}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-resources">
                <CardContent className="p-6">
                  <h3 className="text-lg font-bold mb-3">Buyer Resources</h3>
                  <div className="space-y-2">
                    <Link href="/blog/are-laundromats-profitable-real-numbers-2026">
                      <div className="text-sm text-[#2BB5B2] hover:underline cursor-pointer flex items-center gap-1" data-testid="link-profitable">
                        <ChevronRight className="w-3 h-3" /> Are Laundromats Profitable?
                      </div>
                    </Link>
                    <Link href="/blog/how-to-start-a-laundromat-business-complete-guide-2026">
                      <div className="text-sm text-[#2BB5B2] hover:underline cursor-pointer flex items-center gap-1" data-testid="link-start-guide">
                        <ChevronRight className="w-3 h-3" /> How to Start a Laundromat
                      </div>
                    </Link>
                    <Link href="/blog/laundromat-for-sale-how-to-find-best-deals-2026">
                      <div className="text-sm text-[#2BB5B2] hover:underline cursor-pointer flex items-center gap-1" data-testid="link-find-deals">
                        <ChevronRight className="w-3 h-3" /> How to Find the Best Deals
                      </div>
                    </Link>
                    <Link href="/blog/biggest-laundromat-mistakes-avoid-2026">
                      <div className="text-sm text-[#2BB5B2] hover:underline cursor-pointer flex items-center gap-1" data-testid="link-mistakes">
                        <ChevronRight className="w-3 h-3" /> 12 Mistakes to Avoid
                      </div>
                    </Link>
                    <Link href="/sba-readiness">
                      <div className="text-sm text-[#2BB5B2] hover:underline cursor-pointer flex items-center gap-1" data-testid="link-sba">
                        <ChevronRight className="w-3 h-3" /> SBA Readiness Quiz
                      </div>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export function LaundromatForSaleHubPage() {
  const citiesByState = getCitiesByState();
  const stateNames: Record<string, string> = {};
  for (const data of Object.values(CITY_FOR_SALE_DATA)) {
    stateNames[data.stateCode.toLowerCase()] = data.state;
  }
  const sortedStates = Object.keys(citiesByState).sort((a, b) =>
    (stateNames[a] || a).localeCompare(stateNames[b] || b)
  );

  const totalCities = Object.keys(CITY_FOR_SALE_DATA).length;

  return (
    <>
      <Helmet>
        <title>Laundromats for Sale — Browse by City | Market Data & CLEANBI Analysis — WashBizHub</title>
        <meta name="description" content={`Find laundromats for sale across ${totalCities}+ major US cities. Market data, listing prices, demographic analysis, and free CLEANBI location scoring. Updated for ${new Date().getFullYear()}.`} />
        <link rel="canonical" href="https://washbizhub.com/laundromats-for-sale" />
        <meta name="robots" content="index, follow" />
      </Helmet>

      <div className="min-h-screen bg-background">
        <div className="relative bg-[#0A1628] text-white py-16 md:py-20">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0A1628] via-[#0A1628]/95 to-[#1a2d4a]" />
          <div className="relative max-w-6xl mx-auto px-4 text-center">
            <h1 className="text-3xl md:text-5xl font-bold mb-4" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              Laundromats for Sale Across America
            </h1>
            <p className="text-lg text-gray-300 max-w-2xl mx-auto mb-8">
              Market data, listing prices, and CLEANBI location analysis for {totalCities}+ major US cities. Find your next investment.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/cleanbi">
                <Button className="bg-[#C8A661] text-[#0A1628] border-[#C8A661]" data-testid="button-analyze-hub">
                  <Search className="w-4 h-4 mr-2" /> Analyze Any Location
                </Button>
              </Link>
              <Link href="/marketplace">
                <Button variant="outline" className="border-white/30 text-white backdrop-blur-sm" data-testid="button-marketplace-hub">
                  <Building2 className="w-4 h-4 mr-2" /> Browse Marketplace
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-12">
          {sortedStates.map(stateCode => (
            <div key={stateCode} className="mb-8">
              <h2 className="text-xl font-bold mb-3 border-b pb-2" data-testid={`heading-state-${stateCode}`}>
                {stateNames[stateCode]}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {citiesByState[stateCode].map(city => (
                  <Link key={city.slug} href={`/laundromats-for-sale/${city.slug}`}>
                    <Card className="hover-elevate cursor-pointer" data-testid={`card-city-${city.slug}`}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-medium">{city.city}</div>
                            <div className="text-xs text-muted-foreground">{city.estimatedLaundromats} laundromats</div>
                          </div>
                          <Badge variant="secondary" className={`text-xs ${getTemperatureColor(city.marketTemperature)}`}>
                            {city.marketTemperature}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default function LaundromatForSaleCityPage() {
  const { slug } = useParams<{ slug: string }>();

  if (!slug) {
    return <LaundromatForSaleHubPage />;
  }

  const data = CITY_FOR_SALE_DATA[slug];
  if (!data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <h1 className="text-2xl font-bold mb-4">City Not Found</h1>
            <p className="text-muted-foreground mb-6">We don't have market data for this city yet.</p>
            <Link href="/laundromats-for-sale">
              <Button data-testid="button-back-hub">Browse All Cities</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <CityPage data={data} />;
}
