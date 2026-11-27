import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SEO } from "@/components/SEO";
import {
  MapPin, ArrowRight, ChevronRight, Clock, Building2, DollarSign,
  FileText, Scale, Landmark, BookOpen, Wrench, Shield
} from "lucide-react";
import { defaultBlogImages, getBlogVarietyImage } from "@/lib/laundromat-images";

const STATE_NAMES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
  FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
  ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
  MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
  NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma",
  OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
  SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont",
  VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

const REGION_LABELS: Record<string, string> = {
  south: "Southern US", midwest: "Midwest", northeast: "Northeast",
  west: "Western US", southwest: "Southwest", pacific: "Pacific",
};

function calculateReadingTime(content: string): number {
  const text = (content || "").replace(/<[^>]*>/g, "").trim();
  return Math.max(1, Math.ceil(text.split(/\s+/).length / 225));
}

function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

export default function BlogStatePage() {
  const { state } = useParams<{ state: string }>();
  const stateUpper = state?.toUpperCase() || "";
  const stateName = STATE_NAMES[stateUpper] || stateUpper;

  const { data: posts = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/blog/states", stateUpper],
    queryFn: async () => {
      const res = await fetch(`/api/blog/states/${stateUpper}`);
      if (!res.ok) throw new Error("Failed to load guides");
      return res.json();
    },
    enabled: !!stateUpper,
  });

  const { data: allStates = [] } = useQuery<any[]>({
    queryKey: ["/api/blog/states"],
  });

  const currentRegion = posts[0]?.geo_region;
  const regionStates = allStates.filter(
    (s: any) => s.region === currentRegion && s.state !== stateUpper
  );

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `How to Start a Laundromat in ${stateName} — Complete Guide`,
    description: `City-by-city laundromat startup guides for ${stateName}. Zoning, permits, costs, financing, and CLEANBI location scores for every major metro.`,
    url: `https://washbizhub.com/blog/state/${stateUpper.toLowerCase()}`,
    publisher: {
      "@type": "Organization",
      name: "WashBizHub",
      url: "https://washbizhub.com",
    },
    author: {
      "@type": "Person",
      name: "Nick Kremers",
      jobTitle: "Founder & Third-Generation Laundromat Professional",
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: posts.length,
      itemListElement: posts.map((p: any, i: number) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Article",
          name: p.title,
          url: `https://washbizhub.com/blog/${p.slug}`,
          about: {
            "@type": "Place",
            name: `${p.geo_city}, ${stateName}`,
            address: {
              "@type": "PostalAddress",
              addressLocality: p.geo_city,
              addressRegion: stateUpper,
              addressCountry: "US",
            },
          },
        },
      })),
    },
  });

  return (
    <>
      <SEO
        title={`Start a Laundromat in ${stateName} — City Guides & Permits`}
        description={`Complete ${stateName} laundromat guides: zoning, permits, startup costs, financing, and competition for ${posts.length} cities. By Nick Kremers, third-generation laundromat professional.`}
        canonicalUrl={`https://washbizhub.com/blog/state/${stateUpper.toLowerCase()}`}
        keywords={[
          `how to start a laundromat in ${stateName}`,
          `${stateName} laundromat zoning`,
          `${stateName} laundromat permit`,
          `${stateName} laundromat startup cost`,
          `laundromat for sale ${stateName}`,
          `coin laundry ${stateName}`,
        ]}
        ogType="website"
        author={{
          name: "Nick Kremers",
          expertise: "Founder & Laundromat Industry Expert",
          credentials: "Third-generation laundromat professional, WashBizHub founder, WashBizHub community leader",
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Blog", url: "/blog" },
          { name: `${stateName} Guides`, url: `/blog/state/${stateUpper.toLowerCase()}` },
        ]}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <div className="min-h-screen bg-[#09152B]">
        <section className="relative overflow-hidden border-b border-white/10">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0d1f3c] via-[#09152B] to-[#071020]" />
          <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2240%22%20height%3D%2240%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M0%200h40v40H0z%22%20fill%3D%22none%22%2F%3E%3Cpath%20d%3D%22M0%2040L40%200%22%20stroke%3D%22rgba(200%2C166%2C97%2C0.03)%22%2F%3E%3C%2Fsvg%3E')] opacity-50" />

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
            <nav className="flex mb-6 text-sm text-white/50" aria-label="Breadcrumb" data-testid="nav-breadcrumb">
              <Link href="/"><span className="hover:text-white/70 cursor-pointer">Home</span></Link>
              <ChevronRight className="w-4 h-4 mx-2 mt-0.5" />
              <Link href="/blog"><span className="hover:text-white/70 cursor-pointer">Blog</span></Link>
              <ChevronRight className="w-4 h-4 mx-2 mt-0.5" />
              <span className="text-white/80">{stateName} Guides</span>
            </nav>

            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 text-xs font-bold uppercase tracking-widest no-default-active-elevate">
                {posts.length} City {posts.length === 1 ? "Guide" : "Guides"}
              </Badge>
              {currentRegion && (
                <Badge className="bg-white/10 text-white/70 border-white/20 text-xs no-default-active-elevate">
                  {REGION_LABELS[currentRegion] || currentRegion}
                </Badge>
              )}
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight mb-5" data-testid="text-state-title">
              How to Start a Laundromat in{" "}
              <span className="text-[#C8A661]">{stateName}</span>
            </h1>

            <p className="text-lg sm:text-xl text-white/70 max-w-3xl leading-relaxed mb-8">
              City-by-city startup guides covering zoning requirements, permit processes, startup costs,
              equipment recommendations, competition analysis, and financing options across {stateName}.
              Written by Nick Kremers, third-generation laundromat professional.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { icon: Scale, label: "Zoning & Permits", desc: "City-specific regulations" },
                { icon: DollarSign, label: "Startup Costs", desc: "Real cost breakdowns" },
                { icon: MapPin, label: "CLEANBI Scores", desc: "Location intelligence" },
                { icon: Wrench, label: "Equipment", desc: "Size & brand guidance" },
              ].map((item) => (
                <div key={item.label} className="bg-white/[0.04] border border-white/10 rounded-lg p-4" data-testid={`info-card-${item.label.toLowerCase().replace(/\s/g, '-')}`}>
                  <item.icon className="w-5 h-5 text-[#C8A661] mb-2" />
                  <div className="text-white text-sm font-semibold">{item.label}</div>
                  <div className="text-white/50 text-xs">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          {isLoading ? (
            <div className="grid md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-64 rounded-xl bg-white/5" />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-20">
              <MapPin className="w-12 h-12 text-white/20 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-white mb-2">No guides yet for {stateName}</h2>
              <p className="text-white/60">We're expanding coverage. Check back soon or browse other states.</p>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-white mb-6" data-testid="text-city-guides-heading">
                {stateName} City Guides
              </h2>

              <div className="grid md:grid-cols-2 gap-6 mb-12">
                {posts.map((post: any, idx: number) => (
                  <Link key={post.id} href={`/blog/${post.slug}`}>
                    <Card
                      className="bg-white/[0.04] border-white/10 overflow-hidden hover-elevate cursor-pointer group h-full"
                      data-testid={`card-guide-${post.geo_city?.toLowerCase().replace(/\s/g, '-')}`}
                    >
                      <div className="relative h-44 overflow-hidden bg-white/5">
                        <img
                          src={post.featured_image || getBlogVarietyImage(idx)}
                          alt={`Laundromat guide for ${post.geo_city}, ${stateName}`}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02] opacity-70 group-hover:opacity-90"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#09152B] via-[#09152B]/85 to-[#09152B]/50" />
                        <div className="absolute bottom-3 left-4 right-4">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-[#C8A661]" />
                            <span className="text-white font-bold text-lg">{post.geo_city}</span>
                          </div>
                        </div>
                      </div>
                      <CardContent className="p-5">
                        <h3 className="text-white font-semibold text-base leading-snug mb-2 group-hover:text-[#C8A661] transition-colors line-clamp-2">
                          {post.title}
                        </h3>
                        <p className="text-white/60 text-sm leading-relaxed line-clamp-3 mb-4">
                          {post.meta_description || post.excerpt || "Complete startup guide with zoning, costs, and competition analysis."}
                        </p>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-3 text-xs text-white/40">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {post.content ? `${calculateReadingTime(post.content)} min` : "5 min"}
                            </span>
                            <span className="flex items-center gap-1">
                              <FileText className="w-3 h-3" />
                              Guide
                            </span>
                          </div>
                          <span className="text-[#C8A661] text-xs font-semibold flex items-center gap-1">
                            Read Guide <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>

              <div className="bg-gradient-to-br from-[#C8A661]/10 to-[#C8A661]/5 border border-[#C8A661]/20 rounded-xl p-8 mb-12" data-testid="cta-equipment">
                <div className="flex flex-col md:flex-row items-center gap-6">
                  <div className="flex-1">
                    <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-2">
                      Trusted Equipment Partner
                    </p>
                    <h3 className="text-white text-xl font-bold mb-2">
                      Starting a Laundromat in {stateName}? Get Factory-Direct Equipment Pricing.
                    </h3>
                    <p className="text-white/70 text-sm leading-relaxed">
                      AAdvantage Laundry Systems provides Dexter equipment at factory-direct pricing,
                      free store layout design, professional installation, and lifetime service support.
                      Serving all {posts.length} {stateName} metros covered in our guides.
                    </p>
                  </div>
                  <a href={AADVANTAGE_LINK} target="_blank" rel="noopener noreferrer">
                    <Button className="bg-[#C8A661] text-[#09152B] font-bold px-8 whitespace-nowrap shrink-0" data-testid="button-aadvantage-cta">
                      Get {stateName} Equipment Quote
                    </Button>
                  </a>
                </div>
              </div>

              <div className="bg-white/[0.03] border border-white/10 rounded-xl p-8 mb-12" data-testid="section-state-overview">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-[#C8A661]" />
                  {stateName} Laundromat Industry Overview
                </h2>
                <div className="grid sm:grid-cols-2 gap-6 text-sm text-white/70 leading-relaxed">
                  <div>
                    <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
                      <Scale className="w-4 h-4 text-[#C8A661]" />
                      Zoning & Regulations
                    </h3>
                    <p>
                      Each city in {stateName} has unique zoning requirements for laundromats. Most classify
                      laundromats as retail/commercial (C-1 or C-2 zones), but water usage permits, signage
                      regulations, and ADA compliance requirements vary significantly. Our city guides
                      cover the specific regulations for each metro area.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-[#C8A661]" />
                      Permits & Licensing
                    </h3>
                    <p>
                      {stateName} requires a general business license at the state level, plus city-specific
                      permits for water discharge, fire safety, and commercial occupancy. Processing times
                      range from 2-8 weeks depending on the city. Each guide includes direct links
                      to the relevant permit offices.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-[#C8A661]" />
                      Startup Costs
                    </h3>
                    <p>
                      Startup costs across {stateName} vary by metro area. Factors include lease rates,
                      utility infrastructure costs, equipment choices, and local labor rates for buildout.
                      Our guides provide real cost ranges based on store size for each city.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#C8A661]" />
                      Market Opportunity
                    </h3>
                    <p>
                      {stateName} offers {posts.length} distinct metro markets, each with unique
                      demographics, competition levels, and growth trajectories. Use our CLEANBI scoring
                      system to evaluate any specific address within these markets for laundromat viability.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 mb-12">
                <Link href="/cleanbi-explorer">
                  <Card className="bg-white/[0.04] border-white/10 hover-elevate cursor-pointer h-full" data-testid="card-cta-cleanbi">
                    <CardContent className="p-5 flex flex-col items-start gap-3">
                      <MapPin className="w-6 h-6 text-emerald-400" />
                      <div>
                        <div className="text-white font-semibold text-sm mb-1">CLEANBI Location Score</div>
                        <div className="text-white/50 text-xs leading-relaxed">Score any {stateName} address with our 17-factor AI analysis</div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
                <Link href="/funding">
                  <Card className="bg-white/[0.04] border-white/10 hover-elevate cursor-pointer h-full" data-testid="card-cta-funding">
                    <CardContent className="p-5 flex flex-col items-start gap-3">
                      <DollarSign className="w-6 h-6 text-[#C8A661]" />
                      <div>
                        <div className="text-white font-semibold text-sm mb-1">Financing Options</div>
                        <div className="text-white/50 text-xs leading-relaxed">SBA loans, equipment financing, and startup funding</div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
                <Link href="/marketplace">
                  <Card className="bg-white/[0.04] border-white/10 hover-elevate cursor-pointer h-full" data-testid="card-cta-marketplace">
                    <CardContent className="p-5 flex flex-col items-start gap-3">
                      <Building2 className="w-6 h-6 text-blue-400" />
                      <div>
                        <div className="text-white font-semibold text-sm mb-1">Laundromats for Sale</div>
                        <div className="text-white/50 text-xs leading-relaxed">Browse verified {stateName} listings on our marketplace</div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </div>
            </>
          )}

          {regionStates.length > 0 && (
            <section className="border-t border-white/10 pt-10" data-testid="section-nearby-states">
              <h2 className="text-xl font-bold text-white mb-6">
                More {REGION_LABELS[currentRegion] || ""} Guides
              </h2>
              <div className="flex flex-wrap gap-3">
                {regionStates.map((s: any) => (
                  <Link key={s.state} href={`/blog/state/${s.state.toLowerCase()}`}>
                    <Badge
                      className="bg-white/10 text-white/80 border-white/20 cursor-pointer text-sm py-1.5 px-3"
                      data-testid={`badge-state-${s.state}`}
                    >
                      {STATE_NAMES[s.state] || s.state}
                      <span className="ml-1.5 text-white/40">({s.count})</span>
                    </Badge>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="border-t border-white/10 pt-10 mt-10" data-testid="section-all-states">
            <h2 className="text-xl font-bold text-white mb-6">All State Guides</h2>
            <div className="flex flex-wrap gap-2">
              {allStates.map((s: any) => (
                <Link key={s.state} href={`/blog/state/${s.state.toLowerCase()}`}>
                  <Badge
                    className={`cursor-pointer text-xs py-1 px-2.5 ${
                      s.state === stateUpper
                        ? "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30"
                        : "bg-white/5 text-white/60 border-white/10"
                    }`}
                    data-testid={`badge-all-state-${s.state}`}
                  >
                    {s.state}
                    <span className="ml-1 text-white/30">({s.count})</span>
                  </Badge>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
