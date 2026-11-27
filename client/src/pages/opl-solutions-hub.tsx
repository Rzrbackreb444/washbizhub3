import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import {
  ArrowRight, Building2, Hotel, Heart, GraduationCap, Shield, Flame,
  Dumbbell, Scissors, Trophy, Tent, UtensilsCrossed, Home, Star,
  CheckCircle2, Phone, MapPin, Wrench, Award, Globe
} from "lucide-react";

const AFFILIATE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const OPL_INDUSTRIES = [
  {
    title: "Hotels & Resorts",
    slug: "hotel-laundry-equipment",
    icon: Hotel,
    description: "High-capacity washers and dryers for guest linens, towels, robes, and restaurant tablecloths. Process 500+ lbs/day with energy-efficient Dexter and Continental Girbau equipment.",
    dailyVolume: "500\u20135,000+ lbs/day",
    highlight: "Most requested",
    keyBenefits: ["Guest satisfaction", "Cost vs. outsourcing savings", "Same-day turnaround"],
    color: "from-blue-600 to-cyan-600",
  },
  {
    title: "Motels & Extended Stay",
    slug: "motel-laundry-equipment",
    icon: Building2,
    description: "Right-sized on-premise laundry for budget-conscious properties. Compact footprint machines that deliver commercial-grade cleaning for sheets, towels, and guest amenities.",
    dailyVolume: "200\u20131,500 lbs/day",
    highlight: null,
    keyBenefits: ["Compact footprint", "Lower utility costs", "Quick ROI"],
    color: "from-indigo-600 to-blue-600",
  },
  {
    title: "Hospitals & Healthcare",
    slug: "healthcare-laundry-equipment",
    icon: Heart,
    description: "Medical-grade washers with automatic chemical injection and superior sanitization for patient gowns, surgical linens, and bedding. HLAC and Joint Commission compliance ready.",
    dailyVolume: "1,000\u201310,000+ lbs/day",
    highlight: "Critical compliance",
    keyBenefits: ["Infection control", "HLAC compliance", "Chemical injection"],
    color: "from-red-600 to-pink-600",
  },
  {
    title: "Schools & Universities",
    slug: "school-laundry-equipment",
    icon: GraduationCap,
    description: "Durable, tamper-resistant laundry equipment for dormitories, athletics, and campus facilities. Card-operated and mobile-pay options for student convenience.",
    dailyVolume: "300\u20133,000 lbs/day",
    highlight: null,
    keyBenefits: ["Student self-service", "Athletic uniforms", "Dorm convenience"],
    color: "from-[#C8A661] to-[#C8A661]",
  },
  {
    title: "Correctional Facilities",
    slug: "correctional-facility-laundry-equipment",
    icon: Shield,
    description: "Heavy-duty, tamper-proof laundry systems with lockout controls to prevent program tampering. Automatic chemical injection keeps dangerous chemicals secured while processing inmate clothing and facility linens.",
    dailyVolume: "2,000\u201320,000+ lbs/day",
    highlight: "High security",
    keyBenefits: ["Tamper-proof controls", "Secured chemicals", "Industrial capacity"],
    color: "from-gray-600 to-slate-600",
  },
  {
    title: "Fire Departments",
    slug: "fire-department-laundry-equipment",
    icon: Flame,
    description: "Specialized extractors and washers for turnout gear decontamination. Proper removal of carcinogens, smoke, and biological toxins to protect firefighter health and extend gear life.",
    dailyVolume: "50\u2013500 lbs/day",
    highlight: "Safety critical",
    keyBenefits: ["Carcinogen removal", "Gear longevity", "NFPA 1851 compliance"],
    color: "from-[#C8A661] to-[#C8A661]",
  },
  {
    title: "Government & Military",
    slug: "military-laundry-equipment",
    icon: Award,
    description: "Built for the toughest environments \u2014 bases, ships, submarines, and barracks worldwide. Heavy-duty construction handles extreme laundry loads for uniforms, bedding, and tactical gear.",
    dailyVolume: "1,000\u201350,000+ lbs/day",
    highlight: "Mission ready",
    keyBenefits: ["MIL-spec durability", "Global deployment", "GSA contract eligible"],
    color: "from-green-700 to-emerald-700",
  },
  {
    title: "Veterinary & Animal Care",
    slug: "veterinary-laundry-equipment",
    icon: Heart,
    description: "Industrial-strength extractors for veterinary clinics, animal shelters, dairy farms, and boarding facilities. Superior stain and contaminant removal from heavily soiled loads.",
    dailyVolume: "100\u20131,000 lbs/day",
    highlight: null,
    keyBenefits: ["Heavy soil removal", "Odor elimination", "Durable construction"],
    color: "from-teal-600 to-green-600",
  },
  {
    title: "Spas & Salons",
    slug: "spa-salon-laundry-equipment",
    icon: Scissors,
    description: "Compact on-premise machines with flexible wash cycles and automatic chemical injection to remove oils, dyes, and chemicals from towels, robes, and capes without residue.",
    dailyVolume: "50\u2013500 lbs/day",
    highlight: null,
    keyBenefits: ["Oil & chemical removal", "Soft finish", "Compact design"],
    color: "from-purple-600 to-pink-600",
  },
  {
    title: "Sports & Athletics",
    slug: "sports-athletics-laundry-equipment",
    icon: Trophy,
    description: "Heavy-duty cleaning power for uniforms, towels, and athletic gear. Available in a large range of sizes to fit limited locker room or training facility spaces with simple controls for staff operation.",
    dailyVolume: "200\u20132,000 lbs/day",
    highlight: null,
    keyBenefits: ["Odor elimination", "Quick turnaround", "Space-efficient"],
    color: "from-sky-600 to-blue-600",
  },
  {
    title: "Campgrounds & RV Parks",
    slug: "rv-park-laundry-equipment",
    icon: Tent,
    description: "Coin and mobile-pay laundry equipment for campgrounds, RV parks, and marinas. SEI soft-mount washers with simple installation, high-speed extract, and superior programmability for guest use.",
    dailyVolume: "100\u20131,000 lbs/day",
    highlight: "Revenue generator",
    keyBenefits: ["Guest amenity", "Revenue stream", "Easy installation"],
    color: "from-emerald-600 to-teal-600",
  },
  {
    title: "Restaurants & Food Service",
    slug: "restaurant-laundry-equipment",
    icon: UtensilsCrossed,
    description: "On-premise laundry for tablecloths, napkins, chef uniforms, aprons, and kitchen towels. Eliminate outsourced linen service costs with in-house processing that meets health department standards.",
    dailyVolume: "50\u2013800 lbs/day",
    highlight: null,
    keyBenefits: ["Health code ready", "Eliminate linen service", "Same-day turnaround"],
    color: "from-[#C8A661] to-[#C8A661]",
  },
  {
    title: "Apartments & Multi-Housing",
    slug: "apartment-laundry-equipment",
    icon: Home,
    description: "Revenue-generating common-area laundry rooms for apartment complexes, condos, and senior living communities. Card-operated and app-pay systems with remote monitoring.",
    dailyVolume: "Tenant self-service",
    highlight: "Passive income",
    keyBenefits: ["Tenant retention", "Passive revenue", "Remote monitoring"],
    color: "from-violet-600 to-purple-600",
  },
];

const ALL_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut",
  "Delaware", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa",
  "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan",
  "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire",
  "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio",
  "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota",
  "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia",
  "Wisconsin", "Wyoming"
];

const hubSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "name": "On-Premise Laundry (OPL) Solutions \u2014 Commercial Equipment for Every Industry",
  "description": "Complete on-premise laundry solutions for hotels, healthcare, schools, fire departments, military, correctional facilities, and more. Dexter and Continental Girbau equipment available nationwide through AAdvantage Laundry Systems.",
  "url": "https://washbizhub.com/on-premise-laundry",
  "publisher": {
    "@type": "Organization",
    "name": "WashBizHub",
    "url": "https://washbizhub.com"
  },
  "author": {
    "@type": "Person",
    "name": "Nick Kremers",
    "jobTitle": "WashBizHub Founder & Commercial Laundry Industry Expert",
    "url": "https://washbizhub.com/our-partnership"
  },
  "mainEntity": {
    "@type": "ItemList",
    "itemListElement": OPL_INDUSTRIES.map((ind, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "name": `${ind.title} Laundry Equipment`,
      "url": `https://washbizhub.com/on-premise-laundry/${ind.slug}`
    }))
  }
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What is on-premise laundry (OPL)?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "On-premise laundry (OPL) refers to commercial laundry equipment installed directly at your facility \u2014 hotels, hospitals, schools, fire stations, and more \u2014 so you process laundry in-house instead of outsourcing to a linen service. OPL reduces costs 30\u201350% compared to outsourced services, gives you full quality control, and provides same-day turnaround."
      }
    },
    {
      "@type": "Question",
      "name": "What brands of commercial laundry equipment are available?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "WashBizHub partners with AAdvantage Laundry Systems, one of the nation's largest volume distributors, offering Dexter Laundry (employee-owned, made in the USA since 1894), Continental Girbau (high-efficiency softmount washers), Maytag Commercial, Whirlpool, LG Commercial, and B&C Technologies. Equipment is available for both vended and on-premise applications."
      }
    },
    {
      "@type": "Question",
      "name": "How much does on-premise laundry equipment cost?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "On-premise laundry equipment costs range from $15,000\u2013$30,000 for a small spa or salon setup to $500,000+ for a hospital or correctional facility. Financing and leasing options are available through AAdvantage Laundry Systems. The ROI is typically 12\u201324 months when replacing an outsourced linen service."
      }
    },
    {
      "@type": "Question",
      "name": "Is on-premise laundry equipment available nationwide?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes. Through our partnership with AAdvantage Laundry Systems and the Dexter and Continental Girbau authorized distributor network, commercial laundry equipment is available for delivery, installation, and service in all 50 US states. AAdvantage has offices in Texas, Oklahoma, and North Carolina with nationwide shipping capabilities."
      }
    },
    {
      "@type": "Question",
      "name": "What services are included with equipment purchase?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "AAdvantage Laundry Systems provides turn-key solutions including design and layout planning, construction consultation, equipment delivery and professional installation, staff training, financing and leasing options, extended warranties, and 24/7 service support with locally stocked parts."
      }
    }
  ]
};

export default function OPLSolutionsHub() {
  return (
    <>
      <SEO
        title="On-Premise Laundry (OPL) — Hotels, Healthcare & Schools"
        description="Commercial laundry solutions for hotels, hospitals, schools, and facilities. Equipment, financing, installation, and ongoing support."
        keywords={["on-premise laundry", "OPL equipment", "commercial laundry equipment", "hotel laundry", "hospital laundry equipment", "Dexter laundry", "Continental Girbau", "AAdvantage Laundry Systems", "industrial laundry equipment", "on-site laundry solutions"]}
        canonicalUrl="https://washbizhub.com/on-premise-laundry"
        ogType="website"
        structuredData={[hubSchema, faqSchema]}
      />

      <div className="min-h-screen bg-gradient-to-br from-[#09152B] via-[#0d1f3c] to-[#09152B]">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-16 md:py-24">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#d4af37]/10 via-transparent to-transparent" />
          <div className="max-w-6xl mx-auto px-4 relative z-10">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 border-[#d4af37]/40 text-[#d4af37]" data-testid="badge-opl-hub">
                <Star className="w-3 h-3 mr-1" /> Vended + On-Premise Solutions
              </Badge>
              <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 leading-tight" data-testid="heading-opl-title">
                On-Premise Laundry Solutions<br />
                <span className="text-[#d4af37]">for Every Industry</span>
              </h1>
              <p className="text-lg md:text-xl text-white/70 max-w-3xl mx-auto mb-4" data-testid="text-opl-description">
                Commercial laundry equipment from Dexter and Continental Girbau for hotels, hospitals, schools, 
                fire departments, military bases, and more. Available nationwide through AAdvantage Laundry Systems.
              </p>
              <p className="text-sm text-white/50 mb-2" data-testid="text-opl-tagline">
                Turn-key solutions: Design, installation, financing, training & 24/7 service support
              </p>
              <p className="text-xs text-white/40">
                Equipment by Nick Kremers & WashBizHub \u2014 built for the WashBizHub WashBizHub community — Laundromat Owners, Techs, Investors & Pros
              </p>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
              <div className="bg-white/5 border border-white/10 rounded-md p-4 text-center" data-testid="stat-industries">
                <Building2 className="w-5 h-5 text-[#d4af37] mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">13+</div>
                <div className="text-xs text-white/50">Industries Served</div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-md p-4 text-center" data-testid="stat-states">
                <Globe className="w-5 h-5 text-[#d4af37] mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">50</div>
                <div className="text-xs text-white/50">States Covered</div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-md p-4 text-center" data-testid="stat-brands">
                <Award className="w-5 h-5 text-[#d4af37] mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">6+</div>
                <div className="text-xs text-white/50">Equipment Brands</div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-md p-4 text-center" data-testid="stat-savings">
                <CheckCircle2 className="w-5 h-5 text-[#d4af37] mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">30\u201350%</div>
                <div className="text-xs text-white/50">vs. Outsourced Linen</div>
              </div>
            </div>

            {/* Equipment Brands */}
            <div className="flex flex-wrap items-center justify-center gap-4 mb-12">
              {["Dexter Laundry", "Continental Girbau", "Maytag Commercial", "Whirlpool", "LG Commercial", "B&C Technologies"].map((brand) => (
                <a key={brand} href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                  <Badge variant="outline" className="border-white/20 text-white/70 text-xs" data-testid={`badge-brand-${brand.toLowerCase().replace(/\s+/g, '-')}`}>
                    {brand}
                  </Badge>
                </a>
              ))}
            </div>

            {/* CTA Row */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button className="bg-[#d4af37] text-[#09152B] border-[#d4af37] font-semibold px-8" data-testid="button-opl-quote">
                  <Phone className="w-4 h-4 mr-2" />
                  Get Free Equipment Quote
                </Button>
              </a>
              <Link href="/laundromat-startup-guides">
                <Button variant="outline" className="border-[#d4af37]/40 text-[#d4af37] font-semibold px-8" data-testid="button-vended-guides">
                  Vended Laundromat Guides
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Vended vs OPL Explanation */}
        <section className="max-w-6xl mx-auto px-4 pb-16" data-testid="section-vended-vs-opl">
          <div className="grid md:grid-cols-2 gap-6 mb-12">
            <Card className="bg-white/5 border-white/10" data-testid="card-vended-overview">
              <CardContent className="p-6">
                <Badge className="mb-3 bg-blue-600/20 text-blue-400 no-default-hover-elevate no-default-active-elevate">Vended / Coin Laundry</Badge>
                <h3 className="text-xl font-bold text-white mb-2">Customer-Operated Laundromats</h3>
                <p className="text-white/60 text-sm mb-4">
                  Self-service laundromats where customers pay per use. Coin-operated, card-operated, or app-pay machines 
                  generating revenue from the public. The classic laundromat business model.
                </p>
                <div className="space-y-2">
                  {["Public-facing storefronts", "Revenue from customer usage", "Coin, card & mobile payment", "Wash-dry-fold add-on services"].map((item) => (
                    <div key={item} className="flex items-center gap-2 text-sm text-white/70">
                      <CheckCircle2 className="w-3 h-3 text-blue-400 shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <Link href="/laundromat-startup-guides">
                    <span className="text-sm text-blue-400 font-medium hover:underline flex items-center gap-1 cursor-pointer">
                      View Vended Startup Guides <ArrowRight className="w-3 h-3" />
                    </span>
                  </Link>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/5 border-[#d4af37]/30" data-testid="card-opl-overview">
              <CardContent className="p-6">
                <Badge className="mb-3 bg-[#d4af37]/20 text-[#d4af37] no-default-hover-elevate no-default-active-elevate">On-Premise Laundry (OPL)</Badge>
                <h3 className="text-xl font-bold text-white mb-2">In-House Commercial Laundry</h3>
                <p className="text-white/60 text-sm mb-4">
                  Equipment installed at your facility so you process laundry in-house instead of outsourcing. 
                  Hotels, hospitals, schools, fire departments, military, and more save 30\u201350% vs. linen services.
                </p>
                <div className="space-y-2">
                  {["Installed at your facility", "Replace outsourced linen costs", "Full quality & schedule control", "12\u201324 month typical ROI"].map((item) => (
                    <div key={item} className="flex items-center gap-2 text-sm text-white/70">
                      <CheckCircle2 className="w-3 h-3 text-[#d4af37] shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                    <span className="text-sm text-[#d4af37] font-medium hover:underline flex items-center gap-1 cursor-pointer">
                      Get OPL Equipment Quote <ArrowRight className="w-3 h-3" />
                    </span>
                  </a>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Industry Grid */}
        <section className="max-w-6xl mx-auto px-4 pb-16" data-testid="section-industry-grid">
          <h2 className="text-2xl font-bold text-white mb-2 text-center">Choose Your Industry</h2>
          <p className="text-white/50 text-center mb-8 text-sm">Dexter & Continental Girbau equipment for every application</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {OPL_INDUSTRIES.map((industry) => {
              const Icon = industry.icon;
              return (
                <Link key={industry.slug} href={`/on-premise-laundry/${industry.slug}`}>
                  <Card className="bg-white/5 border-white/10 hover-elevate cursor-pointer group h-full" data-testid={`card-opl-${industry.slug}`}>
                    <CardContent className="p-5">
                      <div className="flex items-start gap-3 mb-3">
                        <div className={`w-10 h-10 rounded-md bg-gradient-to-br ${industry.color} flex items-center justify-center shrink-0`}>
                          <Icon className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-lg font-bold text-white">{industry.title}</h3>
                            {industry.highlight && (
                              <Badge className="bg-[#d4af37] text-[#09152B] text-xs no-default-hover-elevate no-default-active-elevate">
                                {industry.highlight}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-white/40 mt-0.5">{industry.dailyVolume}</p>
                        </div>
                      </div>
                      <p className="text-sm text-white/60 mb-3 line-clamp-3">{industry.description}</p>
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {industry.keyBenefits.map((b) => (
                          <Badge key={b} variant="outline" className="border-white/15 text-white/50 text-xs no-default-hover-elevate no-default-active-elevate">
                            {b}
                          </Badge>
                        ))}
                      </div>
                      <span className="text-sm text-[#d4af37] font-medium group-hover:underline flex items-center gap-1">
                        View Equipment Solutions <ArrowRight className="w-3 h-3" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Nationwide Coverage */}
        <section className="border-t border-white/10 py-16" data-testid="section-nationwide">
          <div className="max-w-6xl mx-auto px-4">
            <div className="text-center mb-8">
              <Badge variant="outline" className="mb-4 border-[#d4af37]/40 text-[#d4af37]" data-testid="badge-nationwide">
                <MapPin className="w-3 h-3 mr-1" /> Nationwide Coverage
              </Badge>
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
                Available in All 50 States
              </h2>
              <p className="text-white/50 max-w-2xl mx-auto text-sm">
                Dexter and Continental Girbau commercial laundry equipment delivered, installed, and serviced 
                anywhere in the United States through AAdvantage Laundry Systems and the authorized distributor network.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-1.5 mb-8">
              {ALL_STATES.map((state) => (
                <Badge key={state} variant="outline" className="border-white/10 text-white/40 text-xs no-default-hover-elevate no-default-active-elevate" data-testid={`badge-state-${state.toLowerCase().replace(/\s+/g, '-')}`}>
                  {state}
                </Badge>
              ))}
            </div>
            <div className="text-center">
              <p className="text-xs text-white/30 mb-4">
                AAdvantage Laundry Systems HQ: Garland, TX | Offices: Tulsa, OK &bull; Garner, NC
              </p>
            </div>
          </div>
        </section>

        {/* Turn-Key Services */}
        <section className="border-t border-white/10 py-16" data-testid="section-services">
          <div className="max-w-6xl mx-auto px-4">
            <h2 className="text-2xl font-bold text-white mb-8 text-center">Turn-Key Services Included</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { icon: Building2, title: "Design & Layout", desc: "Custom facility planning and equipment placement" },
                { icon: Wrench, title: "Installation & Training", desc: "Professional setup with on-site staff training" },
                { icon: Phone, title: "24/7 Service Support", desc: "Round-the-clock technical assistance" },
                { icon: Award, title: "Financing & Leasing", desc: "Flexible payment options for every budget" },
              ].map((service) => (
                <Card key={service.title} className="bg-white/5 border-white/10" data-testid={`card-service-${service.title.toLowerCase().replace(/\s+/g, '-')}`}>
                  <CardContent className="p-4 text-center">
                    <service.icon className="w-6 h-6 text-[#d4af37] mx-auto mb-2" />
                    <h3 className="text-sm font-semibold text-white mb-1">{service.title}</h3>
                    <p className="text-xs text-white/50">{service.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t border-white/10 py-16" data-testid="section-bottom-cta">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">Ready to Take Control of Your Laundry?</h2>
            <p className="text-white/60 mb-8 max-w-2xl mx-auto">
              Whether you run a hotel, hospital, school, or any facility that processes laundry, 
              AAdvantage Laundry Systems has the right Dexter and Continental Girbau equipment for your needs.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button className="bg-[#d4af37] text-[#09152B] border-[#d4af37] font-semibold px-8" data-testid="button-bottom-quote">
                  <Phone className="w-4 h-4 mr-2" />
                  Get Your Free Quote
                </Button>
              </a>
              <Link href="/aadvantage-equipment">
                <Button variant="outline" className="border-[#d4af37]/40 text-[#d4af37] font-semibold px-8" data-testid="button-bottom-aadvantage">
                  About AAdvantage Laundry
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
            <p className="text-xs text-white/40">
              Equipment distributed by AAdvantage Laundry Systems, authorized Dexter & Continental Girbau distributor since 1996.
              Serving all 50 states with turn-key installation, financing, and 24/7 support.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}

export { OPL_INDUSTRIES, AFFILIATE_LINK };
