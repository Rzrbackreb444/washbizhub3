import { useRoute, Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Wrench, Star, AlertTriangle, Package, ArrowRight, ChevronRight, ExternalLink, Zap, GitCompareArrows } from "lucide-react";
import { getBrandBySlug, ALL_BRAND_SLUGS, EQUIPMENT_BRANDS } from "@/data/equipment-brands";
import { ALL_COMPARISON_SLUGS, BRAND_COMPARISONS } from "@/data/equipment-comparisons";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EEATAuthorBlock } from "@/components/content/EEATAuthorBlock";
import { AEOAnswerBox } from "@/components/content/AEOAnswerBox";
import { PremiumFAQSection } from "@/components/content/PremiumFAQSection";
import { InternalLinkCluster, DEFAULT_LINK_CLUSTERS } from "@/components/content/InternalLinkCluster";

const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const AADVANTAGE_BRANDS = new Set([
  "dexter", "continental-girbau", "maytag-commercial", "lg-commercial",
]);

interface AltBrandSuggestion {
  slug: string;
  name: string;
  strength: string;
  detail: string;
}

const BRAND_ALTERNATIVES: Record<string, { intro: string; suggestions: AltBrandSuggestion[] }> = {
  "speed-queen": {
    intro: "If reliability and long machine life are what drew you to Speed Queen, these brands deliver similar durability with additional advantages worth weighing.",
    suggestions: [
      { slug: "dexter", name: "Dexter", strength: "Similar durability, lower upfront cost", detail: "Dexter machines share Speed Queen's made-in-USA build quality with 12-18 year lifespans. DexterLive IoT gives you remote monitoring and revenue tracking. Hard-mount options reduce installation costs in older buildings." },
      { slug: "continental-girbau", name: "Continental Girbau", strength: "Premium efficiency, lower utility bills", detail: "Continental's SMART Touch washers deliver 15-25% lower utility costs per cycle through superior extraction. Ideal for operators who want to maximize per-load profit margins over the machine's lifetime." },
      { slug: "lg-commercial", name: "LG Commercial", strength: "Innovative motor technology, free IoT", detail: "LG's Inverter Direct Drive eliminates belts and pulleys entirely — fewer parts that can fail, quieter operation, and free ThinQ cloud monitoring with no subscription fee." },
    ],
  },
  "huebsch": {
    intro: "Huebsch and Speed Queen share the same Alliance parent company and parts network. If you're considering Huebsch for multi-housing or vended use, these options offer comparable value with distinct advantages.",
    suggestions: [
      { slug: "dexter", name: "Dexter", strength: "Strong value with IoT monitoring", detail: "Dexter offers competitive pricing in the same range as Huebsch, plus DexterLive remote monitoring for real-time machine status and revenue data across all your locations." },
      { slug: "maytag-commercial", name: "Maytag Commercial", strength: "Trusted brand at a similar price point", detail: "Maytag Commercial shares the Whirlpool parts network and offers coin, card, and app payment configurations at price points comparable to Huebsch for multi-housing setups." },
      { slug: "lg-commercial", name: "LG Commercial", strength: "Modern technology, competitive pricing", detail: "LG's GIANT C washers bring Inverter Direct Drive and free ThinQ IoT to the same price tier as Huebsch — a technology upgrade without a price premium." },
    ],
  },
  "wascomat": {
    intro: "Wascomat's high-extraction European engineering sets a high bar. If you value efficiency and build quality, these brands offer similar performance characteristics.",
    suggestions: [
      { slug: "continental-girbau", name: "Continental Girbau", strength: "European engineering, growing US network", detail: "Continental Girbau matches Wascomat's European build quality with SMART Touch IoT included at no extra cost. Their expanding US service network provides strong local support." },
      { slug: "dexter", name: "Dexter", strength: "Domestic parts, proven reliability", detail: "Dexter offers a stronger domestic parts network with faster delivery times. Their T-Series provides solid commercial performance at a more accessible price point." },
    ],
  },
  "adc": {
    intro: "ADC makes outstanding dryers. Since most laundromats pair ADC dryers with a washer brand, here are strong washer options to complement your ADC dryer lineup.",
    suggestions: [
      { slug: "dexter", name: "Dexter", strength: "Top washer pairing for ADC dryers", detail: "Dexter front-load washers are the most common pairing with ADC dryers in US laundromats. Both brands are American-made with domestic parts chains, simplifying service and maintenance." },
      { slug: "continental-girbau", name: "Continental Girbau", strength: "High-extraction washers maximize dryer efficiency", detail: "Continental's high G-force extraction pairs perfectly with ADC dryers — less moisture in the clothes means shorter dry cycles and lower gas costs per load." },
      { slug: "lg-commercial", name: "LG Commercial", strength: "Modern tech to complement reliable dryers", detail: "LG's quiet Inverter Direct Drive washers create a modern customer experience alongside ADC's proven drying performance. Free ThinQ monitoring covers both sides of your operation." },
    ],
  },
  "electrolux-professional": {
    intro: "Electrolux Professional excels in energy efficiency and hygiene certification. If those qualities matter to your operation, these brands offer comparable strengths.",
    suggestions: [
      { slug: "continental-girbau", name: "Continental Girbau", strength: "Similar European quality, competitive pricing", detail: "Continental Girbau delivers European engineering standards and SMART Touch connectivity at a lower price point than Electrolux Professional, with a growing US service infrastructure." },
      { slug: "dexter", name: "Dexter", strength: "Proven US market reliability", detail: "Dexter provides ENERGY STAR-certified efficiency with the advantage of a well-established US parts network and domestic manufacturing. Their DexterLive platform offers comparable IoT capabilities." },
    ],
  },
};

export default function EquipmentBrandPage() {
  const [, params] = useRoute("/equipment/:brand");
  const brandSlug = params?.brand ?? "";
  const brand = getBrandBySlug(brandSlug);

  if (!brand) {
    return (
      <div className="min-h-screen bg-[#09152B] flex flex-col items-center justify-center text-white">
        <h1 className="text-2xl font-bold mb-4">Brand Not Found</h1>
        <p className="text-white/60 mb-6">We don't have detailed data on that equipment brand yet.</p>
        <Link href="/equipment">
          <Button>Browse All Equipment</Button>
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
        "founder": { "@type": "Person", "name": "Nick Kremers", "url": "https://washbizhub.com/about-us", "jobTitle": "Founder & Third-Generation Laundromat Professional" }
      },
      {
        "@type": "Brand",
        "name": brand.name,
        "description": brand.description,
        "foundingDate": brand.founded.toString(),
        "foundingLocation": brand.headquarters,
        "url": `https://washbizhub.com/equipment/${brand.slug}`,
      },
      {
        "@type": "Product",
        "name": `${brand.name} Commercial Laundry Equipment`,
        "brand": { "@type": "Brand", "name": brand.name },
        "description": brand.description,
        "category": "Commercial Laundry Equipment",
        "offers": {
          "@type": "AggregateOffer",
          "priceCurrency": "USD",
          "lowPrice": brand.avgNewPrice.match(/\$([\d,]+)/)?.[1]?.replace(",", "") || "1000",
          "highPrice": brand.avgNewPrice.match(/\$([\d,]+)$/)?.[0]?.replace(/[$,]/g, "") || "8000",
          "offerCount": brand.topModels.length,
          "availability": "https://schema.org/InStock",
          "seller": { "@type": "Organization", "name": "AAdvantage Laundry Systems" }
        },
        "review": {
          "@type": "Review",
          "author": { "@type": "Person", "name": "Nick Kremers", "jobTitle": "Third-Generation Laundromat Professional" },
          "reviewBody": brand.description,
          "reviewRating": { "@type": "Rating", "ratingValue": brand.prosForOwners.length >= 5 ? "4.5" : "4", "bestRating": "5" }
        },
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
          { "@type": "ListItem", "position": 2, "name": "Equipment Hub", "item": "https://washbizhub.com/equipment" },
          { "@type": "ListItem", "position": 3, "name": brand.name, "item": `https://washbizhub.com/equipment/${brand.slug}` },
        ],
      },
      {
        "@type": "FAQPage",
        "mainEntity": brand.faqs.map(f => ({
          "@type": "Question",
          "name": f.q,
          "acceptedAnswer": { "@type": "Answer", "text": f.a },
        })),
      },
      {
        "@type": "Dataset",
        "name": `${brand.name} Commercial Laundry Equipment Specifications`,
        "description": `Technical specifications, pricing, and performance data for ${brand.name} commercial washers and dryers used in laundromats.`,
        "creator": { "@type": "Organization", "name": "WashBizHub" },
        "variableMeasured": [
          { "@type": "PropertyValue", "name": "Average New Price", "value": brand.avgNewPrice },
          { "@type": "PropertyValue", "name": "Average Used Price", "value": brand.avgUsedPrice },
          { "@type": "PropertyValue", "name": "Machine Lifespan", "value": brand.avgMachineLife },
          { "@type": "PropertyValue", "name": "US Market Share", "value": brand.marketShare },
        ]
      },
      {
        "@type": "Article",
        "headline": `${brand.name} Commercial Laundry Equipment — Complete Guide 2026`,
        "author": { "@type": "Person", "name": "Nick Kremers", "url": "https://washbizhub.com/about-us", "jobTitle": "Founder & Third-Generation Laundromat Professional" },
        "publisher": { "@type": "Organization", "name": "WashBizHub", "url": "https://washbizhub.com" },
        "datePublished": "2026-01-01T00:00:00Z",
        "dateModified": new Date().toISOString(),
        "mainEntityOfPage": `https://washbizhub.com/equipment/${brand.slug}`,
      },
    ],
  };

  return (
    <>
      <Helmet>
        <title>{brand.name} Commercial Laundry Equipment — Laundromat Guide 2026 — WashBizHub</title>
        <meta name="description" content={`${brand.name} commercial laundry equipment for laundromats: models, pricing (${brand.avgNewPrice}), common issues, error codes, and buyer's guide. ${brand.marketShare}. Expert review by Nick Kremers.`} />
        <meta name="keywords" content={`${brand.name} commercial laundry, ${brand.name} laundromat equipment, ${brand.name.toLowerCase()} washer dryer, commercial laundry equipment 2026, best laundromat equipment brand`} />
        <link rel="canonical" href={`https://washbizhub.com/equipment/${brand.slug}`} />
        <meta property="og:title" content={`${brand.name} Commercial Laundry Equipment — Buyer's Guide 2026 — WashBizHub`} />
        <meta property="og:description" content={`${brand.name}: ${brand.specialty}. Models, pricing (${brand.avgNewPrice}), common issues, error codes, and expert buyer's guide for laundromat owners.`} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={`https://washbizhub.com/equipment/${brand.slug}`} />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:site_name" content="WashBizHub" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${brand.name} Commercial Laundry — Complete Guide 2026`} />
        <meta name="twitter:description" content={`${brand.name}: ${brand.marketShare}. Models, pricing, error codes, pros/cons. Expert laundromat equipment guide.`} />
        <meta name="twitter:image" content={OG_IMAGE} />
        <meta name="article:published_time" content="2026-01-01T00:00:00Z" />
        <meta name="article:modified_time" content={new Date().toISOString()} />
        <meta name="article:author" content="Nick Kremers" />
        <meta name="article:section" content="Commercial Laundry Equipment" />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Helmet>

      <div className="min-h-screen bg-[#09152B]">
        {/* Hero */}
        <div className="bg-gradient-to-b from-[#0A1628] to-[#09152B] border-b border-[#C8A661]/20 py-12 px-4">
          <div className="max-w-5xl mx-auto">
            <nav className="flex items-center gap-2 text-xs text-white/40 mb-6">
              <Link href="/" className="hover:text-white/60">Home</Link>
              <ChevronRight className="h-3 w-3" />
              <Link href="/equipment" className="hover:text-white/60">Equipment Hub</Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-white/70">{brand.name}</span>
            </nav>

            <div className="flex flex-wrap gap-2 mb-4">
              <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 text-xs">Est. {brand.founded}</Badge>
              <Badge className="bg-white/10 text-white/60 border-transparent text-xs">{brand.headquarters}</Badge>
              <Badge className="bg-green-500/15 text-green-400 border-transparent text-xs">{brand.marketShare}</Badge>
            </div>

            <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              {brand.name} Commercial Laundry Equipment
            </h1>
            <p className="text-white/60 text-base max-w-3xl leading-relaxed">{brand.tagline} — {brand.specialty}</p>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 py-10">
          {/* Brand Overview */}
          <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-8">
            <CardHeader>
              <CardTitle className="text-white text-lg">{brand.fullName} Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white/70 leading-relaxed mb-6">{brand.description}</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Founded", value: brand.founded.toString() },
                  { label: "Headquarters", value: brand.headquarters.split(",")[0] },
                  { label: "New Machine Price", value: brand.avgNewPrice },
                  { label: "Machine Lifespan", value: brand.avgMachineLife },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-white/5 rounded-md p-3">
                    <p className="text-white/40 text-xs mb-1">{label}</p>
                    <p className="text-white font-semibold text-sm">{value}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Pricing */}
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <Card className="bg-[#0A1628] border-[#C8A661]/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-[#C8A661] text-base flex items-center gap-2">
                  <Star className="h-4 w-4" /> Pros for Laundromat Owners
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {brand.prosForOwners.map((pro) => (
                    <li key={pro} className="flex items-start gap-2 text-sm text-white/70">
                      <span className="text-green-400 mt-0.5 shrink-0">✓</span>
                      {pro}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="bg-[#0A1628] border-[#C8A661]/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-white/80 text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-400" /> Considerations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {brand.consForOwners.map((con) => (
                    <li key={con} className="flex items-start gap-2 text-sm text-white/60">
                      <span className="text-yellow-400 mt-0.5 shrink-0">!</span>
                      {con}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Top Models */}
          <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-8">
            <CardHeader>
              <CardTitle className="text-white text-lg flex items-center gap-2">
                <Package className="h-5 w-5 text-[#C8A661]" /> Top {brand.name} Models for Laundromats
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-3">
                {brand.topModels.map((model) => (
                  <div key={model.name} className="bg-white/5 border border-white/10 rounded-md p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-white font-bold text-sm">{model.name}</h3>
                      <Badge className="bg-[#C8A661]/15 text-[#C8A661] border-transparent text-xs shrink-0">{model.capacity}</Badge>
                    </div>
                    <p className="text-white/50 text-xs mb-1">{model.type}</p>
                    <p className="text-white/60 text-xs">{model.desc}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Common Issues */}
          <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-8">
            <CardHeader>
              <CardTitle className="text-white text-lg flex items-center gap-2">
                <Wrench className="h-5 w-5 text-[#C8A661]" /> Common {brand.name} Issues & Error Codes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 mb-5">
                {brand.commonIssues.map((issue) => (
                  <li key={issue} className="flex items-start gap-2 text-sm text-white/70">
                    <AlertTriangle className="h-3.5 w-3.5 text-yellow-400 mt-0.5 shrink-0" />
                    {issue}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3">
                <Link href="/service-guy">
                  <Button className="bg-[#C8A661] text-[#0A1628] font-bold">
                    <Zap className="h-4 w-4 mr-2" />
                    Diagnose with Service Guy AI
                  </Button>
                </Link>
                {brand.errorCodePrefix && (
                  <Link href={`/error-codes?brand=${brand.errorCodePrefix}`}>
                    <Button variant="outline" className="border-white/20 text-white/80">
                      View Error Code Library
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Certifications */}
          <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-8">
            <CardHeader className="pb-3">
              <CardTitle className="text-white/80 text-base">Certifications & Compliance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {brand.certifications.map(cert => (
                  <Badge key={cert} className="bg-green-500/15 text-green-400 border-green-500/20 text-xs">{cert}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* CTA */}
          <div className="bg-gradient-to-r from-[#0A1628] to-[#0d1f3c] border border-[#C8A661]/30 rounded-md p-6 flex flex-wrap gap-4 items-center justify-between mb-10" data-testid="cta-aadvantage-equipment">
            <div>
              <h3 className="text-white font-bold text-lg mb-1">Get {brand.name} Equipment Through AAdvantage Laundry Systems</h3>
              <p className="text-white/60 text-sm">WashBizHub members get preferred pricing, financing, installation, and service on {brand.name} commercial equipment.</p>
            </div>
            <div className="flex gap-3 flex-wrap">
              <Link href="/equipment">
                <Button variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Equipment Hub
                </Button>
              </Link>
              <a href={AADVANTAGE_LINK} target="_blank" rel="noopener noreferrer">
                <Button className="bg-[#C8A661] text-[#0A1628] font-bold" data-testid="button-get-quote">
                  Get Equipment Quote
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </a>
            </div>
          </div>

          {/* Also Worth Exploring — only shown for non-AAdvantage brands */}
          {!AADVANTAGE_BRANDS.has(brandSlug) && BRAND_ALTERNATIVES[brandSlug] && (() => {
            const alt = BRAND_ALTERNATIVES[brandSlug];
            return (
              <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-8" data-testid="section-also-explore">
                <CardHeader>
                  <CardTitle className="text-white text-lg flex items-center gap-2">
                    <GitCompareArrows className="h-5 w-5 text-[#C8A661]" />
                    Also Worth Exploring
                  </CardTitle>
                  <p className="text-white/60 text-sm mt-1">{alt.intro}</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {alt.suggestions.map((s) => (
                      <div key={s.slug} className="bg-white/5 border border-white/10 rounded-md p-4">
                        <div className="flex items-start justify-between gap-3 mb-2 flex-wrap">
                          <Link href={`/equipment/${s.slug}`}>
                            <h3 className="text-[#C8A661] font-bold text-sm hover:underline cursor-pointer">{s.name}</h3>
                          </Link>
                          <Badge className="bg-[#2BB5B2]/15 text-[#2BB5B2] border-[#2BB5B2]/20 text-xs shrink-0">{s.strength}</Badge>
                        </div>
                        <p className="text-white/60 text-sm leading-relaxed mb-3">{s.detail}</p>
                        <div className="flex gap-2 flex-wrap">
                          <Link href={`/equipment/${s.slug}`}>
                            <Button variant="outline" className="border-white/20 text-white/70 text-xs" size="sm">
                              View {s.name} Guide
                              <ArrowRight className="h-3 w-3 ml-1" />
                            </Button>
                          </Link>
                          <a href={AADVANTAGE_LINK} target="_blank" rel="noopener noreferrer">
                            <Button className="bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/20 text-xs" size="sm">
                              Get {s.name} Pricing
                            </Button>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })()}

          {/* AEO Answer Box */}
          <AEOAnswerBox
            primaryQuestion={`Is ${brand.name} a good brand for commercial laundromat equipment?`}
            directAnswer={`${brand.name} is a ${brand.specialty} manufacturer with ${brand.marketShare}. Founded in ${brand.founded} and headquartered in ${brand.headquarters}, they are one of the leading commercial laundry equipment brands in North America. Average new equipment cost is ${brand.avgNewPrice} per machine.`}
            className="mb-8"
          />

          {/* FAQ */}
          <PremiumFAQSection
            faqs={brand.faqs.map(f => ({ question: f.q, answer: f.a }))}
            title={`${brand.name} Equipment — Frequently Asked Questions`}
            className="mb-8"
          />

          {/* EEAT */}
          <EEATAuthorBlock
            author={{
              publishedAt: "2026-01-01",
              updatedAt: new Date().toISOString(),
              sourceCount: 4,
              credentials: [
                "20+ years commercial equipment experience",
                "Multi-brand procurement specialist",
                "AAdvantage Laundry Systems partner",
                "CLEANBI™ equipment scoring methodology",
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

          {/* Head-to-Head Comparisons */}
          {(() => {
            const relevantComparisons = ALL_COMPARISON_SLUGS.filter(s => {
              const c = BRAND_COMPARISONS[s];
              return c.brand1.toLowerCase().includes(brand.name.toLowerCase()) || c.brand2.toLowerCase().includes(brand.name.toLowerCase());
            });
            if (relevantComparisons.length === 0) return null;
            return (
              <div className="mb-8">
                <h2 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
                  <GitCompareArrows className="h-5 w-5 text-[#C8A661]" />
                  {brand.name} Head-to-Head Comparisons
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {relevantComparisons.map(s => {
                    const c = BRAND_COMPARISONS[s];
                    return (
                      <Link key={s} href={`/equipment/compare/${s}`}>
                        <Card className="bg-[#0A1628] border-white/10 hover:border-[#C8A661]/30 transition-colors cursor-pointer">
                          <CardContent className="p-4">
                            <h3 className="text-white font-bold text-sm mb-1">{c.brand1} vs {c.brand2}</h3>
                            <p className="text-white/50 text-xs line-clamp-2">{c.verdict}</p>
                          </CardContent>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Other Brands */}
          <div>
            <h2 className="text-white font-bold text-lg mb-4">All Equipment Brands</h2>
            <div className="flex flex-wrap gap-2">
              {ALL_BRAND_SLUGS.filter(s => s !== brandSlug).map(s => (
                <Link key={s} href={`/equipment/${s}`}>
                  <Badge className="bg-white/10 text-white/70 border-white/10 hover:bg-white/15 cursor-pointer text-sm">
                    {EQUIPMENT_BRANDS[s].name}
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
