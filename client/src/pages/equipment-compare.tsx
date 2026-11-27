import { useRoute, Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { ChevronRight, ArrowRight, GitCompareArrows, Check, Minus, Trophy, User, Scale } from "lucide-react";
import { getComparisonBySlug, ALL_COMPARISON_SLUGS, BRAND_COMPARISONS } from "@/data/equipment-comparisons";
import { EQUIPMENT_BRANDS, ALL_BRAND_SLUGS } from "@/data/equipment-brands";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EEATAuthorBlock } from "@/components/content/EEATAuthorBlock";
import { PremiumFAQSection } from "@/components/content/PremiumFAQSection";
import { InternalLinkCluster, DEFAULT_LINK_CLUSTERS } from "@/components/content/InternalLinkCluster";

const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const AADVANTAGE_BRAND_NAMES = new Set([
  "Dexter", "Continental Girbau", "Maytag Commercial", "Whirlpool",
  "LG Commercial", "Econ-O-Wash", "Econ-O-Dry", "B&C Technologies", "ArtiClean",
]);

export default function EquipmentComparePage() {
  const [, params] = useRoute("/equipment/compare/:slug");
  const slug = params?.slug ?? "";
  const comparison = getComparisonBySlug(slug);

  if (!comparison) {
    return (
      <div className="min-h-screen bg-[#09152B] flex flex-col items-center justify-center text-white">
        <h1 className="text-2xl font-bold mb-4">Comparison Not Found</h1>
        <p className="text-white/60 mb-6">We don't have that equipment comparison yet.</p>
        <Link href="/equipment">
          <Button data-testid="button-browse-equipment">Browse All Equipment</Button>
        </Link>
      </div>
    );
  }

  const brand1Data = Object.values(EQUIPMENT_BRANDS).find(b => b.name === comparison.brand1);
  const brand2Data = Object.values(EQUIPMENT_BRANDS).find(b => b.name === comparison.brand2);
  const brand1Wins = comparison.categories.filter(c => c.winner === "brand1").length;
  const brand2Wins = comparison.categories.filter(c => c.winner === "brand2").length;
  const ties = comparison.categories.filter(c => c.winner === "tie").length;

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "name": comparison.metaTitle,
        "description": comparison.metaDescription,
        "url": `https://washbizhub.com/equipment/compare/${comparison.slug}`,
        "isPartOf": { "@id": "https://washbizhub.com/#website" },
        "about": [
          { "@type": "Brand", "name": comparison.brand1 },
          { "@type": "Brand", "name": comparison.brand2 },
        ],
      },
      {
        "@type": "Article",
        "headline": comparison.metaTitle,
        "author": { "@type": "Person", "name": "Nick Kremers", "url": "https://washbizhub.com/about-us", "jobTitle": "Founder & Third-Generation Laundromat Professional" },
        "publisher": { "@type": "Organization", "name": "WashBizHub", "url": "https://washbizhub.com", "logo": { "@type": "ImageObject", "url": "https://washbizhub.com/washbizhub-logo.png" } },
        "datePublished": "2026-01-15T00:00:00Z",
        "dateModified": new Date().toISOString(),
        "mainEntityOfPage": `https://washbizhub.com/equipment/compare/${comparison.slug}`,
        "articleSection": "Equipment Comparison",
        "keywords": comparison.longTailKeywords.join(", "),
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
          { "@type": "ListItem", "position": 2, "name": "Equipment Hub", "item": "https://washbizhub.com/equipment" },
          { "@type": "ListItem", "position": 3, "name": "Compare", "item": "https://washbizhub.com/equipment/compare" },
          { "@type": "ListItem", "position": 4, "name": `${comparison.brand1} vs ${comparison.brand2}`, "item": `https://washbizhub.com/equipment/compare/${comparison.slug}` },
        ],
      },
      {
        "@type": "FAQPage",
        "mainEntity": comparison.faqs.map(f => ({
          "@type": "Question",
          "name": f.q,
          "acceptedAnswer": { "@type": "Answer", "text": f.a },
        })),
      },
      {
        "@type": "Dataset",
        "name": `${comparison.brand1} vs ${comparison.brand2} Commercial Laundry Equipment Comparison`,
        "description": `Side-by-side comparison data for ${comparison.brand1} and ${comparison.brand2} commercial washers and dryers including pricing, lifespan, efficiency, and service network ratings.`,
        "creator": { "@type": "Organization", "name": "WashBizHub" },
        "variableMeasured": comparison.categories.map(c => ({
          "@type": "PropertyValue",
          "name": c.name,
          "value": `${comparison.brand1}: ${c.brand1Value} | ${comparison.brand2}: ${c.brand2Value}`,
        })),
      },
      ...(brand1Data ? [{
        "@type": "Product",
        "name": `${brand1Data.name} Commercial Laundry Equipment`,
        "brand": { "@type": "Brand", "name": brand1Data.name },
        "description": brand1Data.description,
        "offers": { "@type": "AggregateOffer", "priceCurrency": "USD", "lowPrice": brand1Data.avgNewPrice.match(/\$([\d,]+)/)?.[1]?.replace(",", "") || "1000" },
      }] : []),
      ...(brand2Data ? [{
        "@type": "Product",
        "name": `${brand2Data.name} Commercial Laundry Equipment`,
        "brand": { "@type": "Brand", "name": brand2Data.name },
        "description": brand2Data.description,
        "offers": { "@type": "AggregateOffer", "priceCurrency": "USD", "lowPrice": brand2Data.avgNewPrice.match(/\$([\d,]+)/)?.[1]?.replace(",", "") || "1000" },
      }] : []),
    ],
  };

  return (
    <>
      <Helmet>
        <title>{comparison.metaTitle} | WashBizHub</title>
        <meta name="description" content={comparison.metaDescription} />
        <meta name="keywords" content={comparison.longTailKeywords.join(", ")} />
        <link rel="canonical" href={`https://washbizhub.com/equipment/compare/${comparison.slug}`} />
        <meta property="og:title" content={comparison.metaTitle} />
        <meta property="og:description" content={comparison.metaDescription} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={`https://washbizhub.com/equipment/compare/${comparison.slug}`} />
        <meta property="og:site_name" content="WashBizHub" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={comparison.metaTitle} />
        <meta name="twitter:description" content={comparison.metaDescription} />
        <meta name="article:author" content="Nick Kremers" />
        <meta name="article:section" content="Equipment Comparison" />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Helmet>

      <div className="min-h-screen bg-[#09152B]">
        {/* Hero */}
        <div className="bg-gradient-to-b from-[#0A1628] to-[#09152B] border-b border-[#C8A661]/20 py-12 px-4">
          <div className="max-w-5xl mx-auto">
            <nav className="flex items-center gap-2 text-xs text-white/40 mb-6 flex-wrap" data-testid="breadcrumb-compare">
              <Link href="/" className="hover:text-white/60">Home</Link>
              <ChevronRight className="h-3 w-3" />
              <Link href="/equipment" className="hover:text-white/60">Equipment Hub</Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-white/70">{comparison.brand1} vs {comparison.brand2}</span>
            </nav>

            <div className="flex items-center gap-3 mb-4">
              <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 text-xs">Head-to-Head</Badge>
              <Badge className="bg-white/10 text-white/60 border-transparent text-xs">2026 Comparison</Badge>
            </div>

            <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }} data-testid="text-comparison-title">
              {comparison.brand1} vs {comparison.brand2}
            </h1>
            <p className="text-white/60 text-base max-w-3xl leading-relaxed mb-6">{comparison.metaDescription}</p>

            {/* Above-the-fold Verdict Callout */}
            {(() => {
              const winner = brand1Wins > brand2Wins ? comparison.brand1 : brand2Wins > brand1Wins ? comparison.brand2 : null;
              const winColor = winner === comparison.brand1 ? "#C8A661" : "#2BB5B2";
              return (
                <div className="bg-gradient-to-r from-[#0A1628] to-[#0d2547] border-2 rounded-md p-5 mb-6" style={{ borderColor: winner ? `${winColor}80` : "rgba(255,255,255,0.15)" }} data-testid="callout-hero-verdict">
                  <div className="flex items-start gap-3">
                    <Trophy className="h-6 w-6 mt-0.5 flex-shrink-0" style={{ color: winner ? winColor : "#94a3b8" }} />
                    <div className="flex-1">
                      <p className="text-white/50 text-xs uppercase tracking-wider font-semibold mb-1">Expert Verdict</p>
                      <p className="text-white font-bold text-base sm:text-lg leading-snug" data-testid="text-hero-verdict">{comparison.verdict}</p>
                      {winner && (
                        <p className="text-white/60 text-sm mt-2">
                          <span className="font-bold" style={{ color: winColor }}>{winner}</span> wins {Math.max(brand1Wins, brand2Wins)} of {comparison.categories.length} categories
                          {ties > 0 && ` · ${ties} ${ties === 1 ? "tie" : "ties"}`}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Score Summary + Hero CTA */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:justify-between">
              <div className="flex items-center gap-6 flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                    <span className="text-[#C8A661] font-bold text-sm">{brand1Wins}</span>
                  </div>
                  <span className="text-white/70 text-sm">{comparison.brand1} wins</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                    <span className="text-white/70 font-bold text-sm">{ties}</span>
                  </div>
                  <span className="text-white/50 text-sm">Ties</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-[#2BB5B2]/20 flex items-center justify-center">
                    <span className="text-[#2BB5B2] font-bold text-sm">{brand2Wins}</span>
                  </div>
                  <span className="text-white/70 text-sm">{comparison.brand2} wins</span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <a href={AADVANTAGE_LINK} target="_blank" rel="noopener noreferrer" data-testid="button-hero-quote">
                  <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-bold whitespace-nowrap w-full sm:w-auto hover:bg-[#d4b572]">
                    Get Free Quote on Both Brands <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </a>
                <p className="text-white/40 text-xs text-center">Authorized dealer · Financing from $0 down</p>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 py-10">
          {/* Verdict */}
          <Card className="bg-[#0A1628] border-[#C8A661]/30 mb-8">
            <CardHeader>
              <CardTitle className="text-[#C8A661] text-lg flex items-center gap-2">
                <Trophy className="h-5 w-5" /> Expert Verdict
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white font-bold text-base mb-3" data-testid="text-verdict">{comparison.verdict}</p>
              <p className="text-white/60 text-sm leading-relaxed">{comparison.verdictDetail}</p>
            </CardContent>
          </Card>

          {/* Comparison Table */}
          <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-8 overflow-hidden">
            <CardHeader>
              <CardTitle className="text-white text-lg flex items-center gap-2">
                <Scale className="h-5 w-5 text-[#C8A661]" /> Category-by-Category Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {/* Table Header */}
              <div className="grid grid-cols-[1fr_1fr_1fr] sm:grid-cols-[1.2fr_1fr_1fr] bg-white/5 border-b border-white/10 p-3 gap-2">
                <div className="text-white/40 text-xs font-semibold uppercase">Category</div>
                <div className="text-[#C8A661] text-xs font-semibold text-center">{comparison.brand1}</div>
                <div className="text-[#2BB5B2] text-xs font-semibold text-center">{comparison.brand2}</div>
              </div>
              {comparison.categories.map((cat, i) => (
                <div key={cat.name} className={`grid grid-cols-[1fr_1fr_1fr] sm:grid-cols-[1.2fr_1fr_1fr] p-3 gap-2 ${i % 2 === 0 ? "bg-white/[0.02]" : ""} border-b border-white/5`} data-testid={`row-compare-${i}`}>
                  <div>
                    <p className="text-white text-sm font-semibold">{cat.name}</p>
                    <p className="text-white/40 text-xs mt-0.5 hidden sm:block">{cat.explanation}</p>
                  </div>
                  <div className={`text-center text-sm flex flex-col items-center justify-center gap-1 ${cat.winner === "brand1" ? "text-[#C8A661] font-bold" : "text-white/60"}`}>
                    {cat.brand1Value}
                    {cat.winner === "brand1" && <Check className="h-3.5 w-3.5 text-[#C8A661]" />}
                  </div>
                  <div className={`text-center text-sm flex flex-col items-center justify-center gap-1 ${cat.winner === "brand2" ? "text-[#2BB5B2] font-bold" : "text-white/60"}`}>
                    {cat.brand2Value}
                    {cat.winner === "brand2" && <Check className="h-3.5 w-3.5 text-[#2BB5B2]" />}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Buyer Profiles */}
          <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-8">
            <CardHeader>
              <CardTitle className="text-white text-lg flex items-center gap-2">
                <User className="h-5 w-5 text-[#C8A661]" /> Which Brand Is Right for You?
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {comparison.buyerProfiles.map((bp) => (
                  <div key={bp.profile} className="bg-white/5 border border-white/10 rounded-md p-4" data-testid={`profile-${bp.profile.toLowerCase().replace(/\s+/g, '-')}`}>
                    <div className="flex items-start justify-between gap-3 mb-2 flex-wrap">
                      <h3 className="text-white font-bold text-sm">{bp.profile}</h3>
                      <Badge className={bp.recommendation === comparison.brand1 ? "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30" : bp.recommendation === comparison.brand2 ? "bg-[#2BB5B2]/20 text-[#2BB5B2] border-[#2BB5B2]/30" : "bg-white/10 text-white/70 border-white/10"}>
                        {bp.recommendation}
                      </Badge>
                    </div>
                    <p className="text-white/60 text-sm">{bp.reason}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* AAdvantage CTA */}
          {(() => {
            const b1Carried = AADVANTAGE_BRAND_NAMES.has(comparison.brand1);
            const b2Carried = AADVANTAGE_BRAND_NAMES.has(comparison.brand2);
            const bothCarried = b1Carried && b2Carried;
            const eitherCarried = b1Carried || b2Carried;
            const carriedBrand = b1Carried ? comparison.brand1 : comparison.brand2;
            return (
              <div className="bg-gradient-to-r from-[#0A1628] to-[#0d1f3c] border border-[#C8A661]/30 rounded-md p-6 flex flex-wrap gap-4 items-center justify-between mb-10" data-testid="cta-aadvantage-compare">
                <div>
                  <h3 className="text-white font-bold text-lg mb-1">
                    {bothCarried
                      ? `Get Quotes on ${comparison.brand1} & ${comparison.brand2} Equipment`
                      : eitherCarried
                        ? `Get ${carriedBrand} Equipment Through AAdvantage`
                        : "Explore Commercial Laundry Equipment Options"}
                  </h3>
                  <p className="text-white/60 text-sm">
                    {bothCarried
                      ? "AAdvantage Laundry Systems is an authorized dealer for both brands — financing, professional installation, and ongoing service included."
                      : eitherCarried
                        ? `AAdvantage Laundry Systems is an authorized ${carriedBrand} dealer with financing, installation, and service. They also carry 8 other commercial brands for comparison.`
                        : "AAdvantage Laundry Systems carries 9 top commercial laundry brands including Dexter, Continental Girbau, and LG Commercial — with financing, installation, and service."}
                  </p>
                </div>
                <a href={AADVANTAGE_LINK} target="_blank" rel="noopener noreferrer">
                  <Button className="bg-[#C8A661] text-[#0A1628] font-bold" data-testid="button-compare-quote">
                    {bothCarried ? "Compare Both Brands" : eitherCarried ? `Get ${carriedBrand} Pricing` : "Explore AAdvantage Brands"}
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </a>
              </div>
            );
          })()}

          {/* FAQ */}
          <PremiumFAQSection
            faqs={comparison.faqs.map(f => ({ question: f.q, answer: f.a }))}
            title={`${comparison.brand1} vs ${comparison.brand2} — Frequently Asked Questions`}
            className="mb-8"
          />

          {/* EEAT */}
          <EEATAuthorBlock
            author={{
              publishedAt: "2026-01-15",
              updatedAt: new Date().toISOString(),
              sourceCount: 6,
              credentials: [
                "20+ years commercial equipment experience",
                "Evaluated 500+ laundromat equipment packages",
                "AAdvantage Laundry Systems partner",
                "Third-generation laundromat professional",
              ],
              showConsultCTA: true,
            }}
            className="mb-8"
          />

          {/* Internal Links */}
          <InternalLinkCluster
            links={DEFAULT_LINK_CLUSTERS.equipment}
            title="Equipment Resources & Tools"
            className="mb-8"
          />

          {/* Brand Detail Pages */}
          <div className="mb-8">
            <h2 className="text-white font-bold text-lg mb-4">Read Full Brand Guides</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {[comparison.brand1, comparison.brand2].map(name => {
                const brandData = Object.values(EQUIPMENT_BRANDS).find(b => b.name === name);
                if (!brandData) return null;
                return (
                  <Link key={brandData.slug} href={`/equipment/${brandData.slug}`}>
                    <Card className="bg-[#0A1628] border-white/10 hover:border-[#C8A661]/30 transition-colors cursor-pointer">
                      <CardContent className="p-4">
                        <h3 className="text-white font-bold text-sm mb-1">{brandData.name} Complete Guide</h3>
                        <p className="text-white/50 text-xs">{brandData.specialty} — Est. {brandData.founded}</p>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Other Comparisons */}
          <div>
            <h2 className="text-white font-bold text-lg mb-4">More Equipment Comparisons</h2>
            <div className="flex flex-wrap gap-2">
              {ALL_COMPARISON_SLUGS.filter(s => s !== slug).map(s => {
                const c = BRAND_COMPARISONS[s];
                return (
                  <Link key={s} href={`/equipment/compare/${s}`}>
                    <Badge className="bg-white/10 text-white/70 border-white/10 hover:bg-white/15 cursor-pointer text-sm">
                      {c.brand1} vs {c.brand2}
                    </Badge>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
