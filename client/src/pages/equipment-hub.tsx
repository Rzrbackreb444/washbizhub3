import { SEO } from "@/components/SEO";
import { Link } from "wouter";
import { 
  WashingMachine, Zap, Shield, Award, ArrowRight, CheckCircle2, 
  Building2, Hotel, GraduationCap, Church, Heart, Siren, Lock,
  Shirt, Trophy, Sparkles, Tent, Dog, UtensilsCrossed,
  Wrench, Settings, Cpu, Droplets, Flame, Wind, Coins, MapPin, Users,
  FileText, ExternalLink, ChevronRight,
  BadgeCheck, Factory, Globe, Truck, HeadphonesIcon, BookOpen, MessageCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { 
  AFFILIATE_LINK, PARTNER_NAME,
  brands, partCategories, faqs
} from "@/data/equipment-catalog";
import { equipmentBlogs } from "@/data/equipment-blogs";
import { trackPartnerClick } from "@/lib/track-click";

import dexterStackImg from "@assets/image_1765044323497.png";
import dexterEquipmentImg from "@assets/image_1765044343568.png";
import vendedSolutionsImg from "@assets/Vended_Central_Region_(1)_1765044577960.png";
import dexterCinematicImg from "@assets/image_1772279768937.jpeg";
import dexterLogoWhite from "@assets/image_1772385937988.png";
import girbauLogo from "@assets/image_1772502712783.png";

import dexterT350Img from "@assets/equipment/real/t-350-express.jpg";
import dexterT650Img from "@assets/equipment/real/t-650-express.jpg";
import dexterT900Img from "@assets/equipment/real/t-900-washer.jpg";
import dexterT1200Img from "@assets/equipment/real/t-1200-washer.jpg";
import dexterDryerImg from "@assets/equipment/real/t-50-dryer.jpg";
import dexterSwdImg from "@assets/equipment/real/dexter-swd-dryer.jpg";
import dexterStackDryerImg from "@assets/equipment/real/dexter-stack-dryer.jpg";
import girbauGeniusImg from "@assets/equipment/real/girbau-genius-washer.webp";
import girbauDryerImg from "@assets/equipment/real/girbau-dryer.webp";
import continentalWasherImg from "@assets/equipment/real/continental-girbau-washer.png";
import continentalBrandImg from "@assets/equipment/real/continental-girbau-brand.png";

const CSERIES_PHOTOS: Record<string, string> = {
  'T-300': dexterT350Img,
  'T-400': dexterT350Img,
  'T-600': dexterT650Img,
  'T-900': dexterT900Img,
  'T-1200': dexterT1200Img,
};

const equipmentPageSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Service",
      "@id": "https://washbizhub.com/equipment#service",
      "name": "Commercial Laundry Equipment Sales & Service",
      "provider": {
        "@type": "Organization",
        "name": "AAdvantage Laundry Systems",
        "telephone": "+1-800-880-2138",
        "url": "https://aadvantagelaundry.com",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "2510 National Drive",
          "addressLocality": "Garland",
          "addressRegion": "TX",
          "postalCode": "75041",
          "addressCountry": "US"
        }
      },
      "areaServed": { "@type": "Country", "name": "United States" },
      "serviceType": ["Equipment Sales", "Equipment Leasing", "Parts Supply", "Installation", "Maintenance"]
    },
    {
      "@type": "HowTo",
      "@id": "https://washbizhub.com/equipment#howto",
      "name": "How to Buy Commercial Laundry Equipment",
      "description": "Step-by-step guide to purchasing commercial laundry equipment for your business.",
      "step": [
        { "@type": "HowToStep", "position": 1, "name": "Assess Your Needs", "text": "Determine capacity requirements, space constraints, and budget for your laundry operation." },
        { "@type": "HowToStep", "position": 2, "name": "Choose Equipment Type", "text": "Select between vended (coin/card), on-premise (OPL), or industrial equipment based on your application." },
        { "@type": "HowToStep", "position": 3, "name": "Compare Brands", "text": "Compare Dexter (Made in USA, 10-year warranty) and Continental Girbau (400G extraction) for your needs." },
        { "@type": "HowToStep", "position": 4, "name": "Get a Quote", "text": "Contact an authorized distributor for equipment proposals and financing options." },
        { "@type": "HowToStep", "position": 5, "name": "Choose Financing", "text": "Select lease, purchase, or rental options that fit your budget and business model." },
        { "@type": "HowToStep", "position": 6, "name": "Schedule Installation", "text": "Professional installation ensures proper setup and optimal equipment performance." }
      ]
    }
  ]
};

const industryIcons: Record<string, any> = {
  'laundromats': WashingMachine,
  'hotels-motels': Hotel,
  'healthcare': Heart,
  'universities-schools': GraduationCap,
  'apartments-multi-housing': Building2,
  'churches-nonprofits': Church,
  'fire-departments': Siren,
  'correctional-facilities': Lock,
  'military-government': Shield,
  'dry-cleaners': Shirt,
  'sports-athletics': Trophy,
  'spas-salons': Sparkles,
  'rv-parks-campgrounds': Tent,
  'veterinary-animal': Dog,
  'restaurants-food-service': UtensilsCrossed
};

const partIcons: Record<string, any> = {
  'bearings-seals': Settings,
  'belts-pulleys': Settings,
  'motors-drives': Zap,
  'pumps-valves': Droplets,
  'controls-electronics': Cpu,
  'door-hardware': Settings,
  'coin-payment': Coins,
  'heating-elements': Flame,
  'filters-vents': Wind,
  'chemicals-supplies': Droplets
};

const AADVANTAGE_INDUSTRIES = [
  { id: 'coin-laundry', icon: WashingMachine, label: 'Coin Laundry', highlight: true,
    desc: 'Vended washers and dryers built for maximum throughput, durability, and customer satisfaction. Coin, card, and mobile pay — all in one machine.' },
  { id: 'hotels-motels', icon: Hotel, label: 'Hotels & Motels', highlight: false,
    desc: 'High-capacity, durable equipment to process linens, towels, and uniforms fast — so your team stays focused on guests, not laundry.' },
  { id: 'healthcare', icon: Heart, label: 'Healthcare Facilities', highlight: false,
    desc: 'On-premise washers with automatic chemical injection and superior sanitization — designed to remove stains and contaminants with precision.' },
  { id: 'correctional', icon: Lock, label: 'Correctional Facilities', highlight: false,
    desc: 'Lock-out controls, tamper-resistant programming, and automatic chemical injection. Built to process laundry efficiently and safely.' },
  { id: 'fire-departments', icon: Siren, label: 'Fire Departments', highlight: false,
    desc: 'Specialized washers for turnout gear contaminated with chemicals, smoke, and biological toxins. Protect your crew with properly cleaned gear.' },
  { id: 'military-government', icon: Shield, label: 'Government & Military', highlight: false,
    desc: 'Heavy-duty equipment found on bases, ships, and submarines worldwide — built to handle the toughest loads under any conditions.' },
  { id: 'veterinary', icon: Dog, label: 'Vet Clinics', highlight: false,
    desc: 'Rugged machines that handle anything. High-speed extractors ensure proper removal of stains and contaminants from every load.' },
  { id: 'spas-salons', icon: Sparkles, label: 'Spas & Salons', highlight: false,
    desc: 'Flexible wash cycles and chemical injection for oils and treatment products. Process laundry fast so you can get back to your clients.' },
  { id: 'sports-athletics', icon: Trophy, label: 'Sports & Athletics', highlight: false,
    desc: 'High-capacity machines in a compact footprint. Simple controls make it easy for staff to keep uniforms and linens bright and clean.' },
  { id: 'rv-parks', icon: Tent, label: 'Camping & RV Parks', highlight: false,
    desc: 'Soft-mount washers for simple installation, high-speed extraction, and superior programmability — ideal for campground laundry rooms.' },
];

export default function EquipmentHub() {
  const dexterBrand = brands.find(b => b.id === 'dexter');
  const continentalBrand = brands.find(b => b.id === 'continental-girbau');

  return (
    <>
      <SEO
        title="Commercial Laundry Equipment — Top Brands"
        description="Factory-direct Dexter and Continental Girbau washers and dryers for laundromats. All 50 states. Free quotes and custom floor plans from AAdvantage."
        canonicalUrl="/equipment"
        ogType="website"
        keywords={["commercial laundry equipment", "Dexter washer", "Continental Girbau", "laundromat equipment", "commercial washer price", "coin operated washer", "laundromat dryer", "commercial laundry machines", "laundromat equipment financing"]}
        author={{ name: "Nick Kremers", expertise: "Founder & Equipment Expert", credentials: "Third-generation laundromat professional with hands-on experience across all major equipment brands" }}
        structuredData={equipmentPageSchema}
      />

      <div className="min-h-screen bg-background">

        {/* ─── HERO: solid navy left / photo right ─── */}
        <section className="bg-[#09152B] text-white">
          <div className="container mx-auto px-6">
            <div className="grid lg:grid-cols-2 min-h-[580px] items-stretch">

              {/* Left — text content on solid dark background */}
              <div className="flex flex-col justify-center py-20 pr-0 lg:pr-16 space-y-7">
                <p className="text-[#C8A661] text-xs font-bold uppercase tracking-[0.2em]">
                  Authorized Dexter &amp; Continental Girbau Distributor
                </p>

                <h1 style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", fontSize: 'clamp(3rem, 6vw, 5.5rem)', lineHeight: 1 }}>
                  BUILT BETTER.<br />
                  <span className="text-[#C8A661]">SERVICED FASTER.</span>
                </h1>

                <p className="text-gray-300 text-lg leading-relaxed max-w-md">
                  Commercial laundry equipment backed by industry-leading warranties,
                  200+ master technicians, and flexible financing across all 50 states.
                </p>

                <div className="flex flex-wrap gap-3">
                  <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-bold px-8" asChild data-testid="button-hero-quote">
                    <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                      Get Equipment Quote <ArrowRight className="ml-2 h-5 w-5" />
                    </a>
                  </Button>
                  <Button size="lg" variant="outline" className="border-white/30 text-white" asChild data-testid="button-hero-parts">
                    <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                      <Wrench className="mr-2 h-5 w-5" /> Order Parts
                    </a>
                  </Button>
                </div>

                <div className="flex flex-wrap gap-x-10 gap-y-4 pt-2 border-t border-white/10">
                  {[['125+','Years Experience'],['200+','Technicians'],['10-yr','Warranty'],['USA','Made Here']].map(([val, label]) => (
                    <div key={label}>
                      <div className="text-2xl font-bold text-[#C8A661] leading-none">{val}</div>
                      <div className="text-xs text-gray-400 mt-1">{label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right — cinematic Dexter shot, flush edge */}
              <div className="hidden lg:block relative -mr-6 bg-black">
                <img
                  src={dexterCinematicImg}
                  alt="Dexter T-650 commercial washer and stack dryer"
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#09152B] via-transparent to-transparent" />
              </div>
            </div>
          </div>
        </section>

        {/* ─── CREDENTIAL BAR ─── */}
        <div className="bg-[#0A1628] border-y border-white/10 py-3">
          <div className="container mx-auto px-6">
            <div className="flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-gray-300">
              {[
                [BadgeCheck, 'Authorized Dexter Distributor'],
                [Factory, 'Made in USA'],
                [Shield, '10-Year Warranty'],
                [Truck, 'Financing Available'],
                [HeadphonesIcon, 'Lifetime Tech Support'],
              ].map(([Icon, label]: any) => (
                <span key={label} className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-[#C8A661]" /> {label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ─── BRAND SHOWCASE ─── */}
        <section className="py-20 bg-background">
          <div className="container mx-auto px-6">
            <div className="text-center mb-14">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">Authorized Dealer</p>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Two Brands. One Standard of Excellence.</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                We carry only what we believe in — Dexter and Continental Girbau — the most proven equipment in the industry.
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Dexter */}
              <div className="rounded-xl overflow-hidden border bg-card">
                <div className="bg-[#09152B] p-8 flex items-center gap-6">
                  <img src={dexterT650Img} alt="Dexter T-650 Express commercial washer" className="h-36 object-contain flex-shrink-0 rounded-lg" />
                  <div>
                    <Badge className="bg-[#C8A661] text-[#0A1628] mb-3">Made in USA — Since 1894</Badge>
                    <img
                      src={dexterLogoWhite}
                      alt="Dexter Laundry"
                      className="h-7 object-contain mb-1"
                      loading="lazy"
                    />
                    <p className="text-gray-300 text-sm">{dexterBrand?.tagline}</p>
                  </div>
                </div>
                <div className="p-8 space-y-5">
                  <p className="text-muted-foreground">{dexterBrand?.description}</p>
                  <div className="grid grid-cols-2 gap-3">
                    {['200G Express Extraction','10-Year Warranty','DexterLive Remote Monitor','DexterPay QR Payments','Moisture Sensor (–13% dry)','Fire Response System'].map(feat => (
                      <div key={feat} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-3 pt-2">
                    <Button className="flex-1 bg-[#C8A661] text-[#0A1628] font-semibold" asChild data-testid="button-dexter-quote">
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">Get Dexter Quote</a>
                    </Button>
                    <Button variant="outline" size="icon" asChild aria-label="a">
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer" aria-label="Get Dexter Quote">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                </div>
              </div>

              {/* Continental Girbau */}
              <div className="rounded-xl overflow-hidden border bg-card">
                <div className="bg-[#09152B] p-8 flex items-center gap-6">
                  <div className="flex-shrink-0 w-36 h-36 rounded-lg overflow-hidden bg-white/5">
                    <img
                      src={girbauGeniusImg}
                      alt="Continental Girbau Genius commercial washer"
                      className="w-full h-full object-contain p-2"
                      loading="lazy"
                    />
                  </div>
                  <div>
                    <Badge className="bg-[#C8A661] text-[#0A1628] mb-3">405 G-Force Leader</Badge>
                    <div className="inline-block bg-white rounded px-2 py-1 mb-1">
                      <img
                        src={girbauLogo}
                        alt="Girbau North America"
                        className="h-5 object-contain"
                        loading="lazy"
                      />
                    </div>
                    <p className="text-gray-300 text-sm">{continentalBrand?.tagline}</p>
                  </div>
                </div>
                <div className="p-8 space-y-5">
                  <p className="text-muted-foreground">{continentalBrand?.description}</p>
                  <div className="grid grid-cols-2 gap-3">
                    {['400–405G Extraction','ProfitPlus Controls','Soft-Mount Design','65% Less Dry Time'].map(feat => (
                      <div key={feat} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-3 pt-2">
                    <Button className="flex-1 bg-[#C8A661] text-[#0A1628] font-semibold" asChild data-testid="button-continental-quote">
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">Get Continental Quote</a>
                    </Button>
                    <Button variant="outline" size="icon" asChild aria-label="a">
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer" aria-label="Get Continental Girbau Quote">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
              <span className="text-sm text-muted-foreground mr-2">Also service &amp; parts for:</span>
              {brands.filter(b => !b.isPrimary).map(brand => (
                <Badge key={brand.id} variant="secondary">{brand.name}</Badge>
              ))}
            </div>
          </div>
        </section>

        {/* ─── CONTINENTAL GIRBAU PRODUCT SHOWCASE ─── */}
        <section className="py-20 bg-[#09152B] text-white">
          <div className="container mx-auto px-6">
            <div className="text-center mb-12">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">Continental Girbau by Girbau Group</p>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                360° Laundry Solutions — <span className="text-[#C8A661]">Maximum Extraction</span>
              </h2>
              <p className="text-gray-300 text-lg max-w-2xl mx-auto">
                Continental Girbau's ExpressWash technology achieves 400–405G extraction — cutting dry times by up to 65% and dramatically reducing utility costs for every load.
              </p>
            </div>

            {/* Genius Washer Hero + Products */}
            <div className="grid lg:grid-cols-2 gap-6 mb-8">
              {/* Genius Hero */}
              <div className="rounded-xl overflow-hidden border border-white/10 bg-white/5">
                <div className="p-6 bg-[#007481]/20 border-b border-white/10 flex items-center gap-4">
                  <div className="flex-1">
                    <Badge className="bg-[#007481] text-white mb-2 text-xs">FEATURED PRODUCT</Badge>
                    <h3 className="text-xl font-bold text-white">Genius Commercial Washer</h3>
                    <p className="text-gray-300 text-sm mt-1">Record-breaking efficiency, full connectivity, and award-winning design</p>
                  </div>
                </div>
                <div className="grid grid-cols-2">
                  <div className="bg-white/5 flex items-center justify-center p-4 min-h-[220px]">
                    <img
                      src={girbauGeniusImg}
                      alt="Girbau Genius Commercial Washer — front view"
                      className="h-52 object-contain"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-5 space-y-3">
                    <div className="space-y-2.5">
                      {['400–405G Extraction','Award-Winning Design','Full IoT Connectivity','EcoVadis Gold Certified','Soft-Mount — No Anchoring','65% Less Dry Time'].map(f => (
                        <div key={f} className="flex items-center gap-2 text-sm text-gray-200">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#C8A661] flex-shrink-0" />{f}
                        </div>
                      ))}
                    </div>
                    <Button size="sm" className="w-full bg-[#C8A661] text-[#0A1628] font-bold mt-2" asChild data-testid="button-genius-quote">
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">Get Quote via AAdvantage</a>
                    </Button>
                  </div>
                </div>
              </div>

              {/* ED Dryers + Sortech */}
              <div className="space-y-4">
                {/* ED Dryers */}
                <div className="rounded-xl overflow-hidden border border-white/10 bg-white/5 flex">
                  <div className="w-32 bg-white/5 flex-shrink-0 flex items-center justify-center p-3">
                    <img
                      src={girbauDryerImg}
                      alt="Girbau ED Commercial Dryers"
                      className="h-24 w-full object-contain"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4 flex flex-col justify-between flex-1">
                    <div>
                      <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-1">Commercial Dryers</p>
                      <h3 className="text-white font-bold text-base">ED Commercial Dryers</h3>
                      <p className="text-gray-400 text-xs mt-1">Professional drying with maximum efficiency and fabric care</p>
                    </div>
                    <Button size="sm" variant="outline" className="border-white/20 text-white mt-3 w-full text-xs" asChild>
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">Request Quote</a>
                    </Button>
                  </div>
                </div>

                {/* Sortech */}
                <div className="rounded-xl overflow-hidden border border-white/10 bg-white/5 flex">
                  <div className="w-32 bg-white/5 flex-shrink-0 flex items-center justify-center p-3">
                    <img
                      src="https://www.girbau.com/wp-content/uploads/2025/12/sortech-laundry-sorting-system-industrial-automated-sorter-scaled.webp"
                      alt="Girbau Sortech RFID Laundry Sorting System"
                      className="h-24 w-full object-contain"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4 flex flex-col justify-between flex-1">
                    <div>
                      <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-1">Industrial / OPL</p>
                      <h3 className="text-white font-bold text-base">Sortech Sorting System</h3>
                      <p className="text-gray-400 text-xs mt-1">RFID automation and full traceability for industrial laundries</p>
                    </div>
                    <Button size="sm" variant="outline" className="border-white/20 text-white mt-3 w-full text-xs" asChild>
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">Request Quote</a>
                    </Button>
                  </div>
                </div>

                {/* Digital Services */}
                <div className="rounded-xl overflow-hidden border border-white/10 bg-white/5 flex">
                  <div className="w-32 bg-white/5 flex-shrink-0 flex items-center justify-center p-3 overflow-hidden">
                    <img
                      src="https://www.girbau.com/wp-content/uploads/2025/12/girbau-digital-laundry-services-smart-connectivity-banner-768x450.webp"
                      alt="Girbau digital laundry services smart connectivity"
                      className="h-24 w-full object-cover rounded"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4 flex flex-col justify-between flex-1">
                    <div>
                      <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-1">Smart Technology</p>
                      <h3 className="text-white font-bold text-base">Digital Laundry Services</h3>
                      <p className="text-gray-400 text-xs mt-1">IoT connectivity, remote monitoring, and smart operations</p>
                    </div>
                    <Button size="sm" variant="outline" className="border-white/20 text-white mt-3 w-full text-xs" asChild>
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">Request Quote</a>
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Girbau stats bar */}
            <div className="rounded-xl bg-white/5 border border-white/10 px-8 py-6 flex flex-wrap items-center justify-between gap-6">
              <div className="flex flex-wrap gap-10">
                {[['140+','Countries Served'],['20+ yrs','Avg. Machine Life'],['EcoVadis Gold','Sustainability Award'],['400G','Peak Extraction']].map(([val, label]) => (
                  <div key={label}>
                    <div className="text-2xl font-bold text-[#C8A661] leading-none">{val}</div>
                    <div className="text-xs text-gray-400 mt-1">{label}</div>
                  </div>
                ))}
              </div>
              <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-bold flex-shrink-0" asChild data-testid="button-girbau-cta">
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                  Get Continental Girbau Quote <ArrowRight className="ml-2 h-5 w-5" />
                </a>
              </Button>
            </div>
          </div>
        </section>

        {/* ─── AMERICA'S MACHINE ─── */}
        <section className="py-0 bg-black">
          <a
            href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="link-americas-machine"
            className="block relative overflow-hidden"
            style={{ minHeight: '480px' }}
            onClick={() => trackPartnerClick('aadvantage', 'equipment-hub-americas-machine')}
          >
            {/* Background image */}
            <img
              src="https://www.aadvantagelaundry.com/wp-content/uploads/2024/12/Commercial-Washers-Dryers.jpg"
              alt="Dexter commercial laundry equipment — Made in the USA"
              className="absolute inset-0 w-full h-full object-cover opacity-25"
            />
            {/* Dark gradient overlay */}
            <div className="absolute inset-0 bg-[#09152B]/90" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09152B] via-transparent to-[#09152B]/60" />

            <div className="relative z-10 container mx-auto px-6 py-20 grid lg:grid-cols-2 gap-12 items-center">
              {/* Left: messaging */}
              <div className="space-y-6">
                <div>
                  <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-2">AAdvantage Distributes</p>
                  <h2 className="text-5xl md:text-6xl font-black text-white leading-none mb-1"
                    style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", letterSpacing: '0.04em' }}>
                    AMERICA'S MACHINE
                  </h2>
                  <p className="text-[#C8A661] text-lg font-semibold tracking-wide">MADE IN THE USA. BUILT IN NEWTON, IOWA.</p>
                </div>
                <p className="text-gray-300 text-lg leading-relaxed max-w-lg">
                  Dexter machines are manufactured in Newton, Iowa and stocked locally — helping you avoid long lead times, shipping delays, and costly downtime. Whether replacing equipment or outfitting a new facility, Dexter delivers the performance operators trust.
                </p>
                <div className="space-y-3">
                  {[
                    'Dexter equipment built in the U.S. and stocked for quicker delivery',
                    'Fast, reliable lead times backed by real inventory',
                    'Install coordination that fits your schedule',
                    'A team that knows your business and stands behind your equipment',
                  ].map(point => (
                    <div key={point} className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-[#C8A661] flex-shrink-0 mt-0.5" />
                      <span className="text-gray-200 text-sm">{point}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-4 pt-2">
                  <div className="inline-flex items-center gap-3 bg-[#C8A661] text-[#0A1628] font-bold px-7 py-3.5 rounded-md text-base">
                    <div className="w-8 h-8 rounded-full bg-[#0A1628]/20 flex items-center justify-center flex-shrink-0">
                      <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-[#0A1628] border-b-[6px] border-b-transparent ml-0.5" />
                    </div>
                    Watch the Video + Get Your Quote
                  </div>
                </div>
              </div>

              {/* Right: stat cards */}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { stat: '1894', label: 'Year Founded', sub: '130+ years of innovation' },
                  { stat: '200+', label: 'Certified Techs', sub: 'Nationwide service network' },
                  { stat: '10-yr', label: 'Warranty', sub: 'Industry-leading coverage' },
                  { stat: '50 States', label: 'Coverage', sub: 'One form routes anywhere' },
                ].map(({ stat, label, sub }) => (
                  <div key={label} className="rounded-xl border border-white/10 bg-white/5 p-5 text-center">
                    <div className="text-2xl font-black text-[#C8A661] mb-1"
                      style={{ fontFamily: "'Bebas Neue', Impact, sans-serif" }}>{stat}</div>
                    <div className="text-white text-sm font-semibold">{label}</div>
                    <div className="text-gray-400 text-xs mt-1">{sub}</div>
                  </div>
                ))}
              </div>
            </div>
          </a>
        </section>

        {/* ─── DEXTER C-SERIES WASHERS ─── */}
        <section className="py-20 bg-muted/40">
          <div className="container mx-auto px-6">
            <div className="text-center mb-10">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">Dexter Vended Washers</p>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Dexter Commercial Washer Lineup</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                The C-Series delivers variable frequency drives, high-speed extraction, and integrated card system compatibility — engineered for maximum uptime and profitability.
              </p>
            </div>

            {/* C-Series Feature Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
              {[
                { icon: Shield, title: 'Emergency Stop Button', desc: 'Featured prominently on every front panel — lets users interrupt a cycle and open the door immediately.' },
                { icon: Cpu, title: 'Integrated Card Systems', desc: 'Factory-prepped for all major card systems. Accept coins, mobile pay, or card — your choice.' },
                { icon: Globe, title: 'Networking & Remote Access', desc: 'Program groups of machines, gather real-time cycle data, and export audit reports — without touching a machine.' },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="bg-card border rounded-xl p-5 flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-lg bg-[#09152B] flex items-center justify-center flex-shrink-0">
                    <Icon className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">{title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* T-Series Model Grid */}
            <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { model: 'T-300', capacity: '20 lb', vend: 'Small store staple',    gForce: '100G', cycles: '4–6 min', water: '14 gal/cycle', motor: '1/3 HP',  warranty: '10-yr cylinder' },
                { model: 'T-400', capacity: '30 lb', vend: 'High-traffic workhorse', gForce: '130G', cycles: '4–6 min', water: '18 gal/cycle', motor: '1/2 HP',  warranty: '10-yr cylinder' },
                { model: 'T-600', capacity: '40 lb', vend: 'Mid-capacity favorite',  gForce: '160G', cycles: '5–7 min', water: '22 gal/cycle', motor: '3/4 HP',  warranty: '10-yr cylinder' },
                { model: 'T-900', capacity: '55 lb', vend: 'Large-load leader',      gForce: '200G', cycles: '5–8 min', water: '30 gal/cycle', motor: '1 HP',    warranty: '10-yr cylinder' },
                { model: 'T-1200', capacity: '75 lb', vend: 'Maximum capacity',      gForce: '200G', cycles: '6–9 min', water: '40 gal/cycle', motor: '1.5 HP',  warranty: '10-yr cylinder' },
              ].map(({ model, capacity, vend, gForce, cycles, water, motor, warranty }) => (
                <div key={model} className="bg-card border rounded-xl overflow-hidden flex flex-col" data-testid={`card-equipment-${model}`}>
                  <div className="bg-[#09152B] px-4 py-4 text-center">
                    <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-1">Dexter</p>
                    <h3 className="text-white text-2xl font-bold" style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", letterSpacing: '0.05em' }}>{model}</h3>
                    <Badge className="bg-white/10 text-white border-0 text-xs mt-1">{capacity}</Badge>
                  </div>
                  <div className="bg-muted/30 flex items-center justify-center p-3">
                    <img
                      src={CSERIES_PHOTOS[model]}
                      alt={`Dexter ${model} commercial washer`}
                      className="h-28 object-contain"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4 flex flex-col flex-1 gap-3">
                    <p className="text-xs text-muted-foreground text-center font-medium">{vend}</p>
                    {/* Inline specs — no external links needed */}
                    <div className="space-y-1.5 flex-1 text-xs border rounded-lg p-2.5 bg-muted/40">
                      <div className="flex justify-between"><span className="text-muted-foreground">G-Force</span><span className="font-semibold text-[#C8A661]">{gForce}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Cycle Time</span><span className="font-semibold">{cycles}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Water/Cycle</span><span className="font-semibold">{water}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Motor</span><span className="font-semibold">{motor}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Warranty</span><span className="font-semibold">{warranty}</span></div>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      {['VFD (Variable Freq. Drive)','Card & mobile pay ready','Network & remote access','Emergency stop button'].map(f => (
                        <div key={f} className="flex items-center gap-1.5 text-muted-foreground">
                          <CheckCircle2 className="h-3 w-3 text-[#C8A661] flex-shrink-0" />{f}
                        </div>
                      ))}
                    </div>
                    <Button size="sm" className="w-full bg-[#C8A661] text-[#0A1628] font-bold mt-auto" asChild data-testid={`button-quote-${model}`}>
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                        Get {model} Quote
                      </a>
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* "Built Better" bar */}
            <div className="mt-10 rounded-xl bg-[#09152B] text-white px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div>
                <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-1">Dexter Laundry — Since 1894</p>
                <p className="text-xl font-bold" style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", letterSpacing: '0.04em' }}>
                  BUILT BETTER. SERVICED QUICKER. MADE IN AMERICA.
                </p>
                <p className="text-gray-300 text-sm mt-1">Employee-owned. Lifetime technical support. Industry-leading 10-year warranty.</p>
              </div>
              <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-bold flex-shrink-0" asChild data-testid="button-dexter-cta">
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                  Get a Free Quote <ArrowRight className="ml-2 h-5 w-5" />
                </a>
              </Button>
            </div>
          </div>
        </section>

        {/* ─── INDUSTRIES ─── */}
        <section className="py-20 bg-background">
          <div className="container mx-auto px-6">
            <div className="text-center mb-14">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">Who We Serve</p>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Commercial Laundry Equipment for Every Industry</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                From coin laundromats to military installations — AAdvantage provides turn-key commercial laundry solutions across 10 industries with equipment from Dexter and Continental Girbau.
              </p>
            </div>

            {/* Coin Laundry — featured hero card */}
            <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer" data-testid="link-industry-coin-laundry"
              className="block mb-6 rounded-xl overflow-hidden border hover-elevate">
              <div className="grid md:grid-cols-2">
                <div className="bg-[#09152B] p-8 md:p-10 text-white">
                  <Badge className="bg-[#C8A661] text-[#0A1628] text-xs font-bold mb-4">PRIMARY MARKET</Badge>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-lg bg-[#C8A661]/15 flex items-center justify-center">
                      <WashingMachine className="h-6 w-6 text-[#C8A661]" />
                    </div>
                    <h3 className="text-2xl font-bold" style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", letterSpacing: '0.04em' }}>
                      COIN &amp; VENDED LAUNDRY
                    </h3>
                  </div>
                  <p className="text-gray-300 text-base leading-relaxed mb-6">
                    If you're looking for a great investment or expanding your business, AAdvantage delivers complete turn-key laundromat solutions — store design, equipment, installation, financing, and ongoing service from a single partner.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {['Coin, Card & Mobile Pay','High-Speed Extraction','DexterLive Monitoring','Flexible Financing'].map(f => (
                      <div key={f} className="flex items-center gap-2 text-sm text-gray-200">
                        <CheckCircle2 className="h-4 w-4 text-[#C8A661] flex-shrink-0" />{f}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bg-muted/50 p-8 md:p-10 flex flex-col justify-center">
                  <img src={dexterSwdImg} alt="Dexter vended laundry equipment — stack washer-dryer" className="rounded-lg w-full max-h-56 object-contain mb-6" loading="lazy" />
                  <div className="flex gap-3">
                    <Button className="flex-1 bg-[#09152B] text-white font-semibold" asChild>
                      <span>Get Laundromat Quote <ArrowRight className="ml-2 h-4 w-4 inline" /></span>
                    </Button>
                  </div>
                </div>
              </div>
            </a>

            {/* OPL Solutions — featured hero card */}
            <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer" data-testid="link-industry-opl"
              className="block mb-6 rounded-xl overflow-hidden border hover-elevate">
              <div className="grid md:grid-cols-2">
                <div className="bg-muted/50 p-8 md:p-10 flex flex-col justify-center order-2 md:order-1">
                  <img
                    src="https://www.aadvantagelaundry.com/wp-content/uploads/2020/08/Dexter-OPL-high-res.jpg"
                    alt="Dexter OPL commercial washer for hotels, healthcare, and on-premise laundry"
                    className="rounded-lg w-full max-h-56 object-cover mb-6"
                    loading="lazy"
                  />
                  <div className="flex gap-3">
                    <Button className="flex-1 bg-[#09152B] text-white font-semibold" asChild>
                      <span>Get OPL Quote <ArrowRight className="ml-2 h-4 w-4 inline" /></span>
                    </Button>
                  </div>
                </div>
                <div className="bg-[#09152B] p-8 md:p-10 text-white order-1 md:order-2">
                  <Badge className="bg-[#C8A661] text-[#0A1628] text-xs font-bold mb-4">OPL SOLUTIONS</Badge>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-lg bg-[#C8A661]/15 flex items-center justify-center">
                      <Building2 className="h-6 w-6 text-[#C8A661]" />
                    </div>
                    <h3 className="text-2xl font-bold" style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", letterSpacing: '0.04em' }}>
                      ON-PREMISE LAUNDRY (OPL)
                    </h3>
                  </div>
                  <p className="text-gray-300 text-base leading-relaxed mb-6">
                    OPL means laundry done inside your facility — not a laundromat. Hotels, hospitals, long-term care, military, correctional, and more. AAdvantage designs and installs complete OPL systems with Dexter and Continental Girbau equipment, sized and configured for your exact throughput requirements.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {['Barrier Washer Options','Chemical Injection Systems','HACCP-Compliant Cycles','High-G Extraction (400+ G)','Automatic Chemical Dosing','All 50 States Installation'].map(f => (
                      <div key={f} className="flex items-center gap-2 text-sm text-gray-200">
                        <CheckCircle2 className="h-4 w-4 text-[#C8A661] flex-shrink-0" />{f}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </a>

            {/* All other industries — 3-column grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {AADVANTAGE_INDUSTRIES.filter(i => i.id !== 'coin-laundry').map(({ id, icon: Icon, label, desc }) => (
                <a key={id} href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer"
                  className="group rounded-xl border bg-card p-6 hover-elevate flex gap-4"
                  data-testid={`link-industry-${id}`}>
                  <div className="w-11 h-11 rounded-lg bg-[#09152B] flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Icon className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm mb-1.5">{label}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                    <span className="text-xs text-[#C8A661] font-semibold mt-2 inline-flex items-center gap-1">
                      Learn More <ChevronRight className="h-3 w-3" />
                    </span>
                  </div>
                </a>
              ))}
            </div>

            <div className="mt-8 text-center">
              <p className="text-muted-foreground text-sm">Don't see your industry? <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer" className="font-semibold text-foreground hover:text-[#C8A661] transition-colors">Contact AAdvantage</a> — they serve virtually any commercial laundry application.</p>
            </div>
          </div>
        </section>

        {/* ─── PARTS & SERVICE (dark) ─── */}
        <section className="py-20 bg-[#09152B] text-white">
          <div className="container mx-auto px-6">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div className="space-y-6">
                <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest">Parts &amp; Service</p>
                <h2 className="text-3xl md:text-4xl font-bold">
                  National Parts Network<br />
                  <span className="text-[#C8A661]">All 50 States</span>
                </h2>
                <p className="text-gray-300 text-lg leading-relaxed">
                  Genuine OEM and quality aftermarket parts for Dexter, Continental Girbau, Maytag, Whirlpool, and more —
                  with 24-hour availability and 200+ certified technicians.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  {[[Truck,'24-Hr Parts Availability'],[Users,'200+ Technicians'],[MapPin,'50 States'],[HeadphonesIcon,'Lifetime Support']].map(([Icon, label]: any) => (
                    <div key={label} className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#C8A661]/15 flex items-center justify-center flex-shrink-0">
                        <Icon className="h-4 w-4 text-[#C8A661]" />
                      </div>
                      <span className="text-sm text-gray-200">{label}</span>
                    </div>
                  ))}
                </div>
                <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-bold" asChild data-testid="button-order-parts">
                  <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                    Order Parts Now <ArrowRight className="ml-2 h-5 w-5" />
                  </a>
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {partCategories.slice(0, 8).map(category => {
                  const Icon = partIcons[category.id] || Settings;
                  return (
                    <a key={category.id} href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer"
                      className="rounded-xl border border-white/10 bg-white/5 p-5 hover-elevate transition-colors"
                      data-testid={`link-parts-${category.id}`}>
                      <Icon className="h-7 w-7 text-[#C8A661] mb-3" />
                      <h3 className="font-semibold text-sm text-white">{category.name}</h3>
                      <p className="text-xs text-gray-400 mt-1 line-clamp-2">{category.description.slice(0, 55)}…</p>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ─── GUIDES ─── */}
        <section className="py-20 bg-muted/40">
          <div className="container mx-auto px-6">
            <div className="text-center mb-12">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">Expert Guides</p>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Equipment Buying Guides</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                In-depth analysis on costs, brand comparisons, and ROI to help you invest confidently.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {equipmentBlogs.slice(0, 3).map((blog, index) => (
                <div key={blog.slug} className="bg-card border rounded-xl overflow-hidden flex flex-col">
                  <div className="bg-[#09152B] px-5 py-3">
                    <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-0 text-xs">
                      {blog.subcategory === 'retool' ? 'Retool Guide' :
                       blog.subcategory === 'comparison' ? 'Brand Comparison' :
                       blog.subcategory === 'hospitality' ? 'Hospitality' :
                       blog.subcategory === 'pricing' ? 'Pricing Guide' : 'Regional'}
                    </Badge>
                  </div>
                  <div className="p-6 flex flex-col flex-1 gap-4">
                    <h3 className="font-bold text-base leading-snug">
                      <Link href={`/equipment/blog/${blog.slug}`} className="hover:text-[#C8A661] transition-colors" data-testid={`link-guide-${index}`}>
                        {blog.title}
                      </Link>
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-3 flex-1">{blog.excerpt}</p>
                    <Button asChild className="w-full bg-[#09152B] text-white mt-auto">
                      <Link href={`/equipment/blog/${blog.slug}`} data-testid={`button-read-guide-${index}`}>
                        Read Guide <ChevronRight className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="text-center mt-8">
              <Button variant="outline" size="lg" asChild>
                <Link href="/equipment/blog" data-testid="link-view-all-guides">
                  <BookOpen className="mr-2 h-5 w-5" /> View All Equipment Guides
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ─── FINANCING ─── */}
        <section className="py-20 bg-background">
          <div className="container mx-auto px-6">
            <div className="text-center mb-12">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">AAdvantage Financing Programs</p>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Three Convenient Ways to Acquire Equipment</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                AAdvantage provides three convenient programs to acquire new equipment — one for every budget and business model.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {/* CleanCare Lease */}
              <div className="bg-card border rounded-xl overflow-hidden flex flex-col">
                <div className="bg-[#09152B] px-6 py-5">
                  <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-0 mb-3 text-xs">LEASE</Badge>
                  <h3 className="text-white text-xl font-bold" style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", letterSpacing: '0.05em' }}>CleanCare</h3>
                  <p className="text-gray-300 text-sm mt-1">Best for new investors with limited capital</p>
                </div>
                <div className="p-6 flex flex-col flex-1 gap-4">
                  <ul className="space-y-2.5 flex-1">
                    {['NO Capital Outlay', 'LOWER Water & Utility Bills', 'LOW Monthly Rental Rates', 'TAX Incentives', 'Includes all Service and Parts', 'SUPERIOR Service'].map(b => (
                      <li key={b} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" />{b}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full bg-[#09152B] text-white mt-auto" asChild data-testid="button-financing-cleancare">
                    <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">Learn More &amp; Apply</a>
                  </Button>
                </div>
              </div>

              {/* Purchase */}
              <div className="bg-card border-2 border-[#C8A661] rounded-xl overflow-hidden flex flex-col relative">
                <div className="absolute top-3 right-3">
                  <Badge className="bg-[#C8A661] text-[#0A1628] text-xs font-bold">MOST POPULAR</Badge>
                </div>
                <div className="bg-[#09152B] px-6 py-5">
                  <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-0 mb-3 text-xs">BUY</Badge>
                  <h3 className="text-white text-xl font-bold" style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", letterSpacing: '0.05em' }}>Purchase</h3>
                  <p className="text-gray-300 text-sm mt-1">Own your equipment and keep 100% of revenue</p>
                </div>
                <div className="p-6 flex flex-col flex-1 gap-4">
                  <ul className="space-y-2.5 flex-1">
                    {['FLEXIBLE Financing', 'SUPERIOR Service & Maintenance Plans Available', 'YOU Keep 100% Of Revenue', 'EQUIPMENT Cost Includes Installation', 'Free AAdvantage Consultation', 'The BEST Equipment to Choose From'].map(b => (
                      <li key={b} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" />{b}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full bg-[#C8A661] text-[#0A1628] font-bold mt-auto" asChild data-testid="button-financing-purchase">
                    <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">Learn More &amp; Apply</a>
                  </Button>
                </div>
              </div>

              {/* RightRoute */}
              <div className="bg-card border rounded-xl overflow-hidden flex flex-col">
                <div className="bg-[#09152B] px-6 py-5">
                  <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-0 mb-3 text-xs">LEASE</Badge>
                  <h3 className="text-white text-xl font-bold" style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", letterSpacing: '0.05em' }}>RightRoute</h3>
                  <p className="text-gray-300 text-sm mt-1">Ideal for multi-housing & route operations</p>
                </div>
                <div className="p-6 flex flex-col flex-1 gap-4">
                  <ul className="space-y-2.5 flex-1">
                    {['NO Capital Outlay', 'FRIENDLY Lease Terms', 'LOWER Water & Utility Bills', 'INCREASED ROI', 'IMPROVED Resident Satisfaction', 'SUPERIOR Service'].map(b => (
                      <li key={b} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" />{b}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full bg-[#09152B] text-white mt-auto" asChild data-testid="button-financing-rightroute">
                    <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">Learn More &amp; Apply</a>
                  </Button>
                </div>
              </div>
            </div>

            <div className="mt-8 text-center">
              <p className="text-muted-foreground text-sm">Call AAdvantage toll-free: <a href="tel:+18008802138" className="font-semibold text-foreground hover:text-[#C8A661] transition-colors">1-800-880-2138</a> · Available 8AM–5PM</p>
            </div>
          </div>
        </section>

        {/* ─── WHY AADVANTAGE (photo left / text right) ─── */}
        <section className="py-20 bg-muted/40">
          <div className="container mx-auto px-6">
            <div className="grid lg:grid-cols-2 gap-14 items-center">
              <div className="relative rounded-xl overflow-hidden">
                <img
                  src="https://www.aadvantagelaundry.com/wp-content/uploads/2022/10/Commercial-Laundry-Equipment.jpg"
                  alt="AAdvantage Laundry Systems commercial equipment installation"
                  className="w-full object-cover rounded-xl"
                  loading="lazy"
                />
                <div className="absolute inset-0 rounded-xl ring-1 ring-inset ring-black/10 pointer-events-none" />
              </div>
              <div className="space-y-6">
                <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest">Founded 1996 · $30M+ Annual Revenue</p>
                <h2 className="text-3xl md:text-4xl font-bold">Why Choose {PARTNER_NAME}?</h2>
                <p className="text-muted-foreground text-lg leading-relaxed">
                  One of the largest volume distributors in the world — offering turn-key solutions including design, layout, financing, installation, construction consultation, business projections, and site demographics for vended, on-premise, and industrial laundries in all 50 states.
                </p>
                <div className="space-y-5">
                  {[
                    [Globe, 'Nationwide Service Network', '200+ certified technicians across all 50 states — fast repairs and emergency response.'],
                    [FileText, 'Complete Turn-Key Solutions', 'Design, layout, financing, construction consultation, business projections, and site demographics analysis.'],
                    [Shield, 'Industry-Leading Warranties', "Dexter's 10-year warranty on major components, lifetime tech support, and AAdvantage CleanCare lease with service included."],
                  ].map(([Icon, title, desc]: any) => (
                    <div key={title} className="flex items-start gap-4">
                      <div className="w-11 h-11 rounded-lg bg-[#09152B] flex items-center justify-center flex-shrink-0">
                        <Icon className="h-5 w-5 text-[#C8A661]" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{title}</h3>
                        <p className="text-muted-foreground text-sm mt-0.5">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Button size="lg" className="bg-[#09152B] text-white font-semibold" asChild data-testid="button-contact-partner">
                  <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                    Contact Us Today <ArrowRight className="ml-2 h-5 w-5" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* ─── TESTIMONIALS ─── */}
        <section className="py-20 bg-[#09152B] text-white">
          <div className="container mx-auto px-6">
            <div className="text-center mb-12">
              <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">What Operators Say</p>
              <h2 className="text-3xl md:text-4xl font-bold">
                Trusted by Laundry Professionals
              </h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  quote: "Tony is absolutely amazing! Whenever we have an issue or need service, he always makes us a priority and ensures everything is taken care of. His dedication and reliability are unmatched.",
                  name: "AAdvantage Customer",
                  role: "Laundromat Owner",
                  logo: dexterLogoWhite,
                  logoAlt: "Dexter Laundry"
                },
                {
                  quote: "I'm happy to report that the Genius washers remain the driving force of that store and have delivered a 31% increase in daily sales.",
                  name: "Art Jaeger",
                  role: "Simi Valley Laundry Center Owner",
                  logo: girbauLogo,
                  logoAlt: "Girbau North America"
                },
                {
                  quote: "At Arte D'Lavar, we value the robustness and reliability of Girbau machines, which allow us to operate 365 days a year. The support is always available to answer any question and resolve any issue.",
                  name: "João Pedro Santos",
                  role: "Self-Service Laundry Owner",
                  logo: girbauLogo,
                  logoAlt: "Girbau North America"
                }
              ].map(({ quote, name, role, logo, logoAlt }, i) => (
                <div key={i} className="rounded-xl bg-white/5 border border-white/10 p-6 flex flex-col gap-4">
                  <p className="text-gray-300 text-sm leading-relaxed flex-1">"{quote}"</p>
                  <div className="flex items-end justify-between gap-4 pt-3 border-t border-white/10">
                    <div>
                      <p className="text-white font-semibold text-sm">{name}</p>
                      <p className="text-gray-400 text-xs mt-0.5">{role}</p>
                    </div>
                    <img src={logo} alt={logoAlt} className={`h-5 object-contain flex-shrink-0 ${logoAlt === 'Girbau North America' ? 'opacity-90' : 'brightness-0 invert opacity-50'}`} loading="lazy" />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-10 text-center">
              <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-bold" asChild data-testid="button-testimonials-cta">
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                  Join Thousands of Satisfied Operators <ArrowRight className="ml-2 h-5 w-5" />
                </a>
              </Button>
            </div>
          </div>
        </section>

        {/* ─── FAQ ─── */}
        <section className="py-20 bg-background">
          <div className="container mx-auto px-6">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-12">
                <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-3">FAQ</p>
                <h2 className="text-3xl md:text-4xl font-bold mb-4">Frequently Asked Questions</h2>
                <p className="text-muted-foreground text-lg">Expert answers to common questions about commercial laundry equipment.</p>
              </div>
              <Accordion type="single" collapsible className="space-y-3">
                {faqs.slice(0, 12).map((faq, index) => (
                  <AccordionItem key={faq.id} value={faq.id} className="border rounded-xl px-6 bg-card">
                    <AccordionTrigger className="text-left hover:no-underline py-5" data-testid={`accordion-faq-${index}`}>
                      <span className="font-semibold pr-4">{faq.question}</span>
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground pb-5 leading-relaxed">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <div className="text-center mt-10">
                <p className="text-muted-foreground mb-4">Still have questions? Our equipment experts are ready to help.</p>
                <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-bold" asChild data-testid="button-faq-contact">
                  <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="mr-2 h-5 w-5" /> Ask an Expert
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* ─── FINAL CTA (dark) ─── */}
        <section className="py-20 bg-[#09152B] text-white">
          <div className="container mx-auto px-6 text-center max-w-3xl">
            <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-4">Get Started</p>
            <h2 style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", fontSize: 'clamp(2.5rem, 5vw, 4rem)', lineHeight: 1 }}>
              READY TO UPGRADE<br />
              <span className="text-[#C8A661]">YOUR OPERATION?</span>
            </h2>
            <p className="text-gray-300 text-lg mt-5 mb-8">
              Free consultation. Expert guidance. Flexible financing from $0 down.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button size="lg" className="bg-[#C8A661] text-[#0A1628] font-bold px-10" asChild data-testid="button-final-cta-quote">
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                  Get Free Quote <ArrowRight className="ml-2 h-5 w-5" />
                </a>
              </Button>
              <Button size="lg" variant="outline" className="border-white/30 text-white" asChild data-testid="button-final-cta-parts">
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                  <Wrench className="mr-2 h-5 w-5" /> Order Parts
                </a>
              </Button>
            </div>
            <div className="mt-14 pt-8 border-t border-white/10 flex flex-wrap justify-center items-center gap-8">
              <img
                src={dexterLogoWhite}
                alt="Dexter Laundry"
                className="h-8 object-contain"
                loading="lazy"
              />
              <img
                src={girbauLogo}
                alt="Girbau North America"
                className="h-7 object-contain opacity-90"
                loading="lazy"
              />
              <span className="text-gray-400 text-sm">Maytag</span>
              <span className="text-gray-400 text-sm">Whirlpool</span>
              <span className="text-gray-400 text-sm">LG</span>
            </div>
          </div>
        </section>

        {/* ─── SEO PROSE ─── */}
        <section className="py-14 bg-muted/30">
          <div className="container mx-auto px-6">
            <div className="prose prose-lg max-w-none dark:prose-invert">
              <h2>Commercial Laundry Equipment: The Complete Buyer's Guide</h2>
              <p>Whether you're starting a new laundromat, upgrading hotel laundry, or equipping a healthcare facility, the right commercial laundry equipment defines your ROI. WashBizHub partners with <strong>AAdvantage Laundry Systems</strong> — one of America's largest volume distributors — to connect you with <strong>Dexter Laundry</strong> and <strong>Continental Girbau</strong>.</p>
              <h3>Understanding G-Force in Commercial Washers</h3>
              <p>G-force measures centrifugal extraction during the spin cycle. Higher G-force removes more water, reducing drying time and utility costs. Dexter Express machines deliver 200G extraction; Continental Girbau's ExpressWash achieves 400–405G — cutting dry times by up to 65%.</p>
              <h3>Equipment for Every Commercial Application</h3>
              <p>Laundromats need durable, coin-operated equipment with fast cycles. Hotels require high-capacity OPL for linens. Healthcare facilities need barrier washers with sanitization. Fire departments need specialized turnout gear washers. We consult on the right match for every application.</p>
              <h3>Parts & Service</h3>
              <p>AAdvantage maintains a national parts network with 24-hour availability and 200+ certified technicians across all 50 states. Genuine OEM parts for Dexter, Continental Girbau, Maytag, Whirlpool, and all major brands.</p>
              <h3>Financing Your Investment</h3>
              <p>Options include the CleanCare lease (no capital outlay, service included), equipment purchase financing, and the RightRoute multi-housing lease. Contact AAdvantage for current rates and terms.</p>
            </div>
          </div>
        </section>

      </div>
    </>
  );
}
