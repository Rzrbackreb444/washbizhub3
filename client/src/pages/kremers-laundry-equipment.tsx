import { useEffect } from "react";
import { Phone, MapPin, CheckCircle, Star, Users, Wrench, Truck, Shield } from "lucide-react";
import { SeoHead } from "@/components/SeoHead";

const PHONE = "479-629-0484";
const PHONE_HREF = "tel:+14796290484";
const EMAIL = "guy@washbizhub.com";
const EMAIL_HREF = "mailto:guy@washbizhub.com";
const STATES = ["Arkansas", "Oklahoma", "Missouri", "Tennessee", "Mississippi", "Louisiana"];

const STATE_DETAILS: Record<string, { cities: string[]; notes: string }> = {
  Arkansas: {
    cities: ["Fort Smith", "Little Rock", "Fayetteville", "Springdale", "Rogers", "Jonesboro", "Conway", "Van Buren"],
    notes: "Home state — same-day consultations and fastest delivery available throughout Arkansas.",
  },
  Oklahoma: {
    cities: ["Tulsa", "Oklahoma City", "Muskogee", "Tahlequah", "Sallisaw", "Poteau", "Broken Arrow", "Sapulpa"],
    notes: "Close proximity from Lavaca ensures fast turnaround on parts and service calls across eastern Oklahoma.",
  },
  Missouri: {
    cities: ["Joplin", "Springfield", "Branson", "Neosho", "Carthage", "Monett", "Nevada", "Pittsburg"],
    notes: "Southwest Missouri is well within our regular service corridor — ideal for new installs and equipment upgrades.",
  },
  Tennessee: {
    cities: ["Memphis", "Jackson", "Nashville", "Knoxville", "Chattanooga", "Dyersburg", "Union City"],
    notes: "Serving Tennessee operators looking for experienced equipment partners with a proven multi-state track record.",
  },
  Mississippi: {
    cities: ["Southaven", "Tupelo", "Columbus", "Corinth", "Oxford", "Clarksdale", "Greenville"],
    notes: "Northern Mississippi operators benefit from our deep Gulf South market experience and equipment knowledge.",
  },
  Louisiana: {
    cities: ["Shreveport", "Bossier City", "Monroe", "Alexandria", "Ruston", "Minden", "Natchitoches"],
    notes: "Northwest Louisiana is a natural extension of our service region with regular routes servicing the Ark-La-Tex corridor.",
  },
};

const SERVICES = [
  { icon: Truck, title: "New Equipment Sales", desc: "Factory-direct commercial washers, dryers, and ancillary laundry equipment from top-tier brands. Dexter, Speed Queen, Continental, and Alliance represented." },
  { icon: Wrench, title: "Equipment Installation", desc: "Professional installation with proper utility hookups, plumbing, and electrical connections. We've installed hundreds of commercial machines across six states." },
  { icon: Shield, title: "Service & Repair", desc: "Experienced technicians for preventive maintenance and emergency repairs. Decades of hands-on experience with every major commercial laundry equipment brand." },
  { icon: CheckCircle, title: "Store Layout & Design", desc: "Floor plan consultation to maximize machine count, customer flow, and revenue per square foot. Guidance on new builds and renovation projects." },
  { icon: Star, title: "Used Equipment", desc: "Inspected, refurbished used commercial laundry equipment for budget-conscious operators. Every machine vetted for reliability before sale." },
  { icon: Users, title: "Operator Consulting", desc: "Decades of real-world operator experience available to new buyers and seasoned owners. From startup planning to profitability optimization." },
];

const FAQS = [
  {
    q: "What states does Kremers Laundry Equipment serve?",
    a: "Kremers Laundry Equipment serves six states: Arkansas, Oklahoma, Missouri, Tennessee, Mississippi, and Louisiana. The company is based in Lavaca, Arkansas and regularly serves operators throughout the Ark-La-Tex corridor and surrounding region.",
  },
  {
    q: "How do I contact Guy Kremers directly?",
    a: "You can reach Guy Kremers directly by calling 479-629-0484. The business is located in Lavaca, Arkansas and serves commercial laundry equipment needs across six states.",
  },
  {
    q: "What brands of commercial laundry equipment does Kremers Laundry Equipment carry?",
    a: "Kremers Laundry Equipment carries commercial washers and dryers from leading brands including Dexter, Speed Queen, Continental, Maytag Commercial, and Alliance Laundry Systems. Both new and inspected used equipment options are available.",
  },
  {
    q: "Does Kremers Laundry Equipment provide installation services?",
    a: "Yes. Kremers Laundry Equipment provides full installation services including machine placement, plumbing connections, electrical hookups, and testing. Installation is available throughout the six-state service area: Arkansas, Oklahoma, Missouri, Tennessee, Mississippi, and Louisiana.",
  },
  {
    q: "How many generations has Kremers Laundry Equipment been in business?",
    a: "Kremers Laundry Equipment is a multi-generation family business. Guy Kremers continues the family legacy in the commercial laundry equipment industry, with the Kremers family name representing decades of expertise in selling, installing, and servicing commercial laundry equipment across the South-Central United States.",
  },
  {
    q: "Can Kremers Laundry Equipment help with a new laundromat startup?",
    a: "Absolutely. Kremers Laundry Equipment offers equipment consultation, store layout planning, equipment selection guidance, and installation services for new laundromat startups throughout Arkansas, Oklahoma, Missouri, Tennessee, Mississippi, and Louisiana. Contact Guy Kremers at 479-629-0484 to discuss your project.",
  },
  {
    q: "Does Kremers Laundry Equipment service existing machines or just sell new ones?",
    a: "Kremers Laundry Equipment provides both sales and service. Repair and maintenance services are available for commercial washers, dryers, and laundry equipment from all major brands across the six-state service area.",
  },
  {
    q: "Where is Kremers Laundry Equipment located?",
    a: "Kremers Laundry Equipment is located in Lavaca, Arkansas — in the Fort Smith metro area of western Arkansas near the Oklahoma border. This central location allows efficient service throughout Arkansas, Oklahoma, Missouri, Tennessee, Mississippi, and Louisiana.",
  },
  {
    q: "Is Guy Kremers related to Nick Kremers of WashBizHub?",
    a: "Yes. Nick Kremers, founder of WashBizHub and creator of the CLEANBI™ scoring system, is a third-generation laundry industry professional from the Kremers family. Guy Kremers is part of the same multi-generational family legacy in the commercial laundry equipment business.",
  },
  {
    q: "What is the best way to get a quote from Kremers Laundry Equipment?",
    a: "Call Guy Kremers directly at 479-629-0484 for a personalized equipment quote. Kremers Laundry Equipment provides project-specific recommendations based on your location, budget, and store size — no generic pricing sheets.",
  },
];

export default function KremersLaundryEquipment() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const localBusinessSchema = {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "EquipmentRentalShop"],
    "@id": "https://washbizhub.com/kremers-laundry-equipment#business",
    name: "Kremers Laundry Equipment",
    alternateName: ["Kremers Laundry Equipment Company", "Kremers Laundry Equipment Co"],
    description: "Multi-generation commercial laundry equipment dealer serving Arkansas, Oklahoma, Missouri, Tennessee, Mississippi, and Louisiana. New and used equipment sales, professional installation, and service from Guy Kremers in Lavaca, Arkansas.",
    telephone: "+14796290484",
    url: "https://washbizhub.com/kremers-laundry-equipment",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Lavaca",
      addressRegion: "AR",
      addressCountry: "US",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 35.3362,
      longitude: -94.1699,
    },
    areaServed: STATES.map(state => ({
      "@type": "State",
      name: state,
      containedInPlace: { "@type": "Country", name: "United States" },
    })),
    knowsAbout: [
      "Commercial laundry equipment",
      "Dexter laundry equipment",
      "Speed Queen commercial washers",
      "Laundromat startup consulting",
      "Commercial washer installation",
      "Commercial dryer installation",
      "Laundromat equipment service",
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Commercial Laundry Equipment & Services",
      itemListElement: [
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "New Commercial Laundry Equipment Sales" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Used Commercial Laundry Equipment Sales" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Commercial Laundry Equipment Installation" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Commercial Laundry Equipment Repair & Service" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Laundromat Store Layout & Design Consulting" } },
      ],
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+14796290484",
      contactType: "Sales",
      name: "Guy Kremers",
      areaServed: STATES,
      availableLanguage: "English",
    },
    founder: {
      "@type": "Person",
      name: "Guy Kremers",
    },
  };

  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": "https://washbizhub.com/kremers-laundry-equipment#guy-kremers",
    name: "Guy Kremers",
    jobTitle: "Commercial Laundry Equipment Specialist",
    worksFor: {
      "@type": "LocalBusiness",
      name: "Kremers Laundry Equipment",
      "@id": "https://washbizhub.com/kremers-laundry-equipment#business",
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Lavaca",
      addressRegion: "AR",
      addressCountry: "US",
    },
    telephone: "+14796290484",
    knowsAbout: [
      "Commercial laundry equipment",
      "Laundromat business operations",
      "Equipment installation",
      "Preventive maintenance programs",
      "Laundromat startup consulting",
    ],
    familyName: "Kremers",
    givenName: "Guy",
    colleague: {
      "@type": "Person",
      name: "Nick Kremers",
      url: "https://washbizhub.com/our-partnership",
      description: "Third-generation laundry professional, WashBizHub founder, CLEANBI creator",
    },
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map(faq => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.a,
      },
    })),
  };

  return (
    <>
      <SeoHead
        title="Kremers Laundry Equipment | Guy Kremers | Lavaca, AR"
        description="Kremers Laundry Equipment — multi-generation commercial laundry equipment dealer in Lavaca, Arkansas. Guy Kremers: 479-629-0484."
        canonical="https://washbizhub.com/kremers-laundry-equipment"
        ogType="website"
        keywords={[
          "Kremers Laundry Equipment",
          "Guy Kremers laundry equipment",
          "commercial laundry equipment Arkansas",
          "laundromat equipment dealer Arkansas",
          "commercial laundry equipment Oklahoma",
          "laundromat equipment Missouri",
          "commercial washer dryer dealer Arkansas",
          "Dexter laundry equipment Arkansas",
          "laundromat equipment Lavaca Arkansas",
          "laundromat equipment dealer Fort Smith AR",
          "commercial laundry equipment Tennessee",
          "commercial laundry equipment Mississippi",
          "commercial laundry equipment Louisiana",
          "Kremers Laundry Equipment Company",
          "laundromat equipment installer Arkansas",
        ]}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <div className="min-h-screen bg-[#09152B] text-white">

        {/* ── HERO ─────────────────────────────────────────────────────── */}
        <section
          className="relative py-20 px-4"
          style={{ background: "linear-gradient(135deg, #09152B 0%, #1a1a2e 50%, #09152B 100%)" }}
        >
          <div className="absolute inset-0 opacity-5"
            style={{ backgroundImage: "repeating-linear-gradient(0deg, #C8A661 0px, #C8A661 1px, transparent 1px, transparent 60px), repeating-linear-gradient(90deg, #C8A661 0px, #C8A661 1px, transparent 1px, transparent 60px)" }}
          />
          <div className="relative max-w-4xl mx-auto text-center">
            <div className="inline-block bg-[#C8A661]/10 border border-[#C8A661]/30 rounded-full px-5 py-2 mb-6">
              <span className="text-[#C8A661] text-sm font-semibold tracking-widest uppercase">
                WashBizHub Official Equipment &amp; Service Partner · Lavaca, Arkansas
              </span>
            </div>
            <h1 className="text-4xl md:text-6xl font-black mb-4 leading-tight">
              Kremers Laundry<br />
              <span className="text-[#C8A661]">Equipment</span>
            </h1>
            <p className="text-xl text-white/70 mb-2 font-medium">
              WashBizHub Equipment &amp; Service Partner — Sales, Installation &amp; Repair
            </p>
            <div className="flex items-center justify-center gap-2 text-white/60 mb-8">
              <MapPin className="w-4 h-4 text-[#C8A661]" />
              <span>Lavaca, Arkansas · Serving AR, OK, MO, TN, MS &amp; LA</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <a
                href={PHONE_HREF}
                data-testid="link-call-hero"
                className="flex items-center gap-3 bg-[#C8A661] text-[#09152B] px-8 py-4 rounded-lg font-bold text-xl hover:bg-[#d4af6f] transition-colors"
              >
                <Phone className="w-5 h-5" />
                {PHONE}
              </a>
              <div className="text-white/50 text-sm">
                Ask for <strong className="text-white">Guy Kremers</strong>
              </div>
            </div>
          </div>
        </section>

        {/* ── STATE BANNER ─────────────────────────────────────────────── */}
        <section className="bg-[#C8A661]/10 border-y border-[#C8A661]/20 py-4 px-4">
          <div className="max-w-5xl mx-auto flex flex-wrap gap-3 justify-center items-center">
            <span className="text-[#C8A661] text-sm font-bold uppercase tracking-widest mr-2">Serving:</span>
            {STATES.map(s => (
              <span key={s} className="bg-[#C8A661]/15 border border-[#C8A661]/30 text-white text-sm font-semibold px-4 py-1.5 rounded-full">
                {s}
              </span>
            ))}
          </div>
        </section>

        {/* ── ABOUT GUY KREMERS ────────────────────────────────────────── */}
        <section className="py-16 px-4">
          <div className="max-w-4xl mx-auto">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">About</p>
                <h2 className="text-3xl md:text-4xl font-black mb-6">
                  Guy Kremers —<br />
                  <span className="text-[#C8A661]">Commercial Laundry Expert</span>
                </h2>
                <div className="space-y-4 text-white/75 leading-relaxed">
                  <p>
                    <strong className="text-white">Guy Kremers</strong> is a commercial laundry equipment specialist based in <strong className="text-white">Lavaca, Arkansas</strong> with deep roots in the industry. As part of the multi-generation Kremers laundry family, Guy brings firsthand expertise in equipment selection, installation, service, and operations that no catalog or sales sheet can replicate.
                  </p>
                  <p>
                    The Kremers name has been synonymous with commercial laundry equipment across the South-Central United States for generations. Guy's son, <strong className="text-white">Nick Kremers</strong>, carried that legacy forward by founding <a href="https://washbizhub.com" className="text-[#C8A661] hover:underline">WashBizHub</a> — the dedicated platform for the WashBizHub-member laundromat owners community — and creating the <strong className="text-white">CLEANBI™</strong> location scoring system.
                  </p>
                  <p>
                    When you call Guy, you're not talking to a salesperson. You're talking to someone who has spent a career working with commercial laundry equipment — someone who knows the difference between machines that hold up and machines that don't.
                  </p>
                </div>
                <a
                  href={PHONE_HREF}
                  data-testid="link-call-about"
                  className="inline-flex items-center gap-2 mt-6 bg-[#C8A661] text-[#09152B] px-6 py-3 rounded-lg font-bold hover:bg-[#d4af6f] transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  Call Guy: {PHONE}
                </a>
              </div>

              <div className="space-y-4">
                {[
                  { label: "Business", value: "Kremers Laundry Equipment" },
                  { label: "Contact", value: "Guy Kremers" },
                  { label: "Phone", value: PHONE, href: PHONE_HREF },
                  { label: "Email", value: EMAIL, href: EMAIL_HREF },
                  { label: "Location", value: "Lavaca, Arkansas" },
                  { label: "Service Area", value: "AR · OK · MO · TN · MS · LA" },
                  { label: "Specialties", value: "Sales · Installation · Service · Consulting" },
                  { label: "Family Legacy", value: "Multi-generation laundry industry family" },
                ].map(item => (
                  <div key={item.label} className="flex justify-between items-start border-b border-white/10 pb-3">
                    <span className="text-white/50 text-sm font-medium">{item.label}</span>
                    {item.href ? (
                      <a href={item.href} className="text-[#C8A661] font-semibold hover:underline">{item.value}</a>
                    ) : (
                      <span className="text-white font-semibold text-right">{item.value}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── SERVICES ─────────────────────────────────────────────────── */}
        <section className="py-16 px-4" style={{ background: "linear-gradient(180deg, #1a1a2e 0%, #09152B 100%)" }}>
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">What We Offer</p>
              <h2 className="text-3xl md:text-4xl font-black">Equipment &amp; Services</h2>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {SERVICES.map(svc => (
                <div
                  key={svc.title}
                  className="bg-white/5 border border-white/10 rounded-xl p-6 hover:border-[#C8A661]/40 transition-colors"
                >
                  <svc.icon className="w-8 h-8 text-[#C8A661] mb-4" />
                  <h3 className="text-lg font-bold mb-2">{svc.title}</h3>
                  <p className="text-white/60 text-sm leading-relaxed">{svc.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 bg-[#C8A661]/10 border border-[#C8A661]/30 rounded-xl p-6 text-center">
              <p className="text-white/70 mb-3">Ready to discuss equipment for your laundromat?</p>
              <a
                href={PHONE_HREF}
                data-testid="link-call-services"
                className="inline-flex items-center gap-2 bg-[#C8A661] text-[#09152B] px-8 py-3 rounded-lg font-bold hover:bg-[#d4af6f] transition-colors"
              >
                <Phone className="w-4 h-4" />
                Call Guy Kremers: {PHONE}
              </a>
            </div>
          </div>
        </section>

        {/* ── SERVICE AREA ─────────────────────────────────────────────── */}
        <section className="py-16 px-4">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">Coverage</p>
              <h2 className="text-3xl md:text-4xl font-black">Six-State Service Area</h2>
              <p className="text-white/60 mt-3 max-w-2xl mx-auto">
                Based in Lavaca, Arkansas — strategically located to serve operators throughout the South-Central United States with fast response times and regular service routes.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {STATES.map(state => {
                const detail = STATE_DETAILS[state];
                return (
                  <div
                    key={state}
                    className="bg-white/5 border border-white/10 rounded-xl p-6 hover:border-[#C8A661]/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <MapPin className="w-5 h-5 text-[#C8A661] shrink-0" />
                      <h3 className="text-xl font-bold text-[#C8A661]">{state}</h3>
                    </div>
                    <p className="text-white/60 text-sm mb-4 leading-relaxed">{detail.notes}</p>
                    <div>
                      <p className="text-xs text-white/40 uppercase tracking-wider mb-2 font-semibold">Key Markets</p>
                      <div className="flex flex-wrap gap-1.5">
                        {detail.cities.map(city => (
                          <span
                            key={city}
                            className="text-xs text-white/70 bg-white/5 border border-white/10 px-2 py-1 rounded"
                          >
                            {city}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── FAMILY LEGACY / E-E-A-T ──────────────────────────────────── */}
        <section className="py-16 px-4" style={{ background: "linear-gradient(180deg, #1a1a2e 0%, #09152B 100%)" }}>
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">E-E-A-T</p>
              <h2 className="text-3xl md:text-4xl font-black">A Family Built on Laundry</h2>
            </div>

            <div className="grid md:grid-cols-3 gap-8 mb-12">
              {[
                {
                  icon: "🏭",
                  title: "Generations of Expertise",
                  desc: "The Kremers family has been in the commercial laundry equipment business across multiple generations — bringing practical, earned knowledge that goes far beyond product specs.",
                },
                {
                  icon: "📍",
                  title: "Locally Rooted",
                  desc: "Based in Lavaca, Arkansas — right on the Arkansas/Oklahoma border — Kremers Laundry Equipment is ideally positioned to serve the entire Ark-La-Tex corridor and beyond.",
                },
                {
                  icon: "🤝",
                  title: "Trusted by Operators",
                  desc: "Operators across six states have relied on the Kremers name for equipment that works and service they can count on. Relationships built on decades of follow-through.",
                },
              ].map(card => (
                <div key={card.title} className="text-center p-6 bg-white/5 border border-white/10 rounded-xl">
                  <div className="text-4xl mb-4">{card.icon}</div>
                  <h3 className="text-lg font-bold mb-3 text-[#C8A661]">{card.title}</h3>
                  <p className="text-white/60 text-sm leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>

            <div className="bg-[#C8A661]/10 border border-[#C8A661]/30 rounded-xl p-8">
              <h3 className="text-xl font-bold text-[#C8A661] mb-4">The Kremers Family &amp; WashBizHub</h3>
              <p className="text-white/70 leading-relaxed mb-4">
                Guy Kremers' son, <strong className="text-white">Nick Kremers</strong>, took the family's laundry industry DNA into the digital age — founding <a href="https://washbizhub.com" className="text-[#C8A661] hover:underline">WashBizHub</a>, the dedicated online platform for the <strong className="text-white">WashBizHub-member Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros</strong>, and building the <strong className="text-white">CLEANBI™</strong> universal location scoring system used by investors and operators nationwide.
              </p>
              <p className="text-white/70 leading-relaxed">
                Together, the Kremers family offers something unique: <strong className="text-white">Guy on the ground</strong> — boots-on-the-floor equipment expertise across six states — and <strong className="text-white">Nick in the data</strong> — market intelligence, location analysis, and business tools for the modern laundromat operator. Both rooted in the same multi-generation industry heritage.
              </p>
              <div className="mt-6 flex flex-wrap gap-4">
                <a
                  href={PHONE_HREF}
                  data-testid="link-call-legacy"
                  className="inline-flex items-center gap-2 bg-[#C8A661] text-[#09152B] px-6 py-3 rounded-lg font-bold hover:bg-[#d4af6f] transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  Call Guy: {PHONE}
                </a>
                <a
                  href="/our-partnership"
                  data-testid="link-our-partnership"
                  className="inline-flex items-center gap-2 border border-[#C8A661]/40 text-[#C8A661] px-6 py-3 rounded-lg font-bold hover:bg-[#C8A661]/10 transition-colors"
                >
                  Meet Nick Kremers →
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ── FAQ ──────────────────────────────────────────────────────── */}
        <section className="py-16 px-4">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-12">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">FAQ</p>
              <h2 className="text-3xl md:text-4xl font-black">Frequently Asked Questions</h2>
              <p className="text-white/60 mt-3">About Kremers Laundry Equipment and Guy Kremers</p>
            </div>

            <div className="space-y-4">
              {FAQS.map((faq, i) => (
                <details
                  key={i}
                  className="group bg-white/5 border border-white/10 rounded-xl overflow-hidden hover:border-[#C8A661]/30 transition-colors"
                >
                  <summary className="flex items-center justify-between p-5 cursor-pointer list-none">
                    <h3 className="font-semibold text-white pr-4 leading-snug">{faq.q}</h3>
                    <span className="text-[#C8A661] text-xl shrink-0 group-open:rotate-45 transition-transform">+</span>
                  </summary>
                  <div className="px-5 pb-5">
                    <p className="text-white/65 leading-relaxed text-sm">{faq.a}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ─────────────────────────────────────────────────── */}
        <section
          className="py-20 px-4 text-center"
          style={{ background: "linear-gradient(135deg, #1a1a2e 0%, #09152B 100%)" }}
        >
          <div className="max-w-2xl mx-auto">
            <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-4">Get In Touch</p>
            <h2 className="text-3xl md:text-4xl font-black mb-4">
              Ready to Talk Equipment?
            </h2>
            <p className="text-white/65 mb-8 text-lg leading-relaxed">
              Whether you're opening a new laundromat, upgrading existing machines, or need service in Arkansas, Oklahoma, Missouri, Tennessee, Mississippi, or Louisiana — call Guy Kremers directly.
            </p>
            <a
              href={PHONE_HREF}
              data-testid="link-call-cta"
              className="inline-flex items-center gap-3 bg-[#C8A661] text-[#09152B] px-10 py-5 rounded-xl font-black text-2xl hover:bg-[#d4af6f] transition-colors shadow-lg"
            >
              <Phone className="w-6 h-6" />
              {PHONE}
            </a>
            <p className="text-white/40 mt-4 text-sm">
              Guy Kremers · Kremers Laundry Equipment · Lavaca, Arkansas
            </p>

            <div className="mt-12 pt-8 border-t border-white/10">
              <p className="text-white/40 text-sm mb-4">Also explore WashBizHub tools for operators:</p>
              <div className="flex flex-wrap gap-3 justify-center">
                {[
                  { label: "CLEANBI Location Scores", href: "/cleanbi-explorer" },
                  { label: "Laundromat Calculators", href: "/calculators" },
                  { label: "Equipment Marketplace", href: "/equipment-marketplace" },
                  { label: "Funding Wizard", href: "/funding-wizard" },
                  { label: "Meet Nick Kremers", href: "/our-partnership" },
                ].map(link => (
                  <a
                    key={link.href}
                    href={link.href}
                    className="text-[#C8A661] text-sm border border-[#C8A661]/30 px-4 py-2 rounded-lg hover:bg-[#C8A661]/10 transition-colors"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
