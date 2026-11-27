import {
  Hotel, Building2, Heart, GraduationCap, Shield, Flame,
  Dumbbell, Scissors, Trophy, Tent, UtensilsCrossed, Home,
  Award, Wrench, Zap, ThumbsUp, Clock, DollarSign, Globe,
  CheckCircle2, ShieldCheck, Droplets, Thermometer, Gauge,
  Factory, Users
} from "lucide-react";
import type { OPLIndustryConfig } from "./opl-industry-page";

export const HOTEL_CONFIG: OPLIndustryConfig = {
  title: "Hotels & Resorts",
  slug: "hotel-laundry-equipment",
  icon: Hotel,
  heroTitle: "Commercial Laundry Equipment",
  heroSubtitle: "for Hotels & Resorts",
  description: "As a customer-centric industry, your brand is everything. Hospitality is a fast-paced environment requiring top-notch service and superior guest experiences. First impressions can make the difference between a five-star rating and a scathing review. You can't afford to have laundry that does not meet the level of cleanliness your guests expect. Make your guests more comfortable and your staff more efficient with industrial-strength Dexter and Continental Girbau on-premises laundry equipment (OPL).",
  dailyVolume: "500\u20135,000+ lbs/day",
  typicalInvestment: "$50,000\u2013$500,000+",
  roiTimeline: "12\u201318 months",
  savingsVsOutsource: "30\u201350% savings",
  color: "from-blue-600 to-cyan-600",
  equipmentNeeds: [
    {
      title: "Dexter On-Premise Washers",
      items: [
        "Dexter T-900 (60 lb) \u2014 Heavy-duty with 100 G-force extraction, automatic chemical injection, 10-year warranty",
        "Dexter T-975 Express Plus (60 lb) \u2014 O-Series controls with 100 fully customizable cycles, DexterLive remote monitoring",
        "Dexter T-450 SWD (20, 30, 50 lb) \u2014 Space-saving stackable design with 6-cycle controls, ideal for limited space",
        "Dexter C-Series 200G Express \u2014 Available in 20lb to 90lb capacities, high-speed extraction reduces drying time"
      ]
    },
    {
      title: "Continental Girbau Washers",
      items: [
        "Continental E-Series Soft-Mount \u2014 High-speed extraction, no special foundation needed, reduces installation costs",
        "Continental G-Flex Hard-Mount \u2014 Versatile with programmable options for different fabric types and soil levels",
        "Continental RMG Series \u2014 Industrial-strength for high-volume hotel operations, 70+ lb capacity options"
      ]
    },
    {
      title: "Dryers & Finishing",
      items: [
        "Dexter T80 Express Dryer \u2014 Balanced radial airflow, moisture detection, fire response system, anti-wrinkle feature",
        "Dexter Express Stack Dryers \u2014 Space-saving stacked configuration, 30lb to 80lb capacities",
        "Continental Pro-Series II Dryers \u2014 Fast drying times, high efficiency, stackable configurations",
        "ArtiClean Ozone Systems \u2014 99.999% disinfection rate, reduces cleaning time, gas, and water usage"
      ]
    },
    {
      title: "Control & Technology",
      items: [
        "O-Series Controls \u2014 100+ fully customizable cycles at 20 stages per cycle, large display, multi-language",
        "6-Cycle Controls \u2014 Simple programmable cycles for straightforward operations",
        "DexterLive Network \u2014 Remote monitoring, real-time cycle status, audit data export",
        "Moisture Detection System \u2014 Patented wireless technology stops cycle at desired dryness, saves energy and extends linen life"
      ]
    }
  ],
  keyBenefits: [
    { icon: ThumbsUp, title: "Guest Satisfaction", description: "Impeccably clean sheets, towels, robes, and table linens create five-star guest experiences. In-house laundry ensures your standards are met every time." },
    { icon: DollarSign, title: "30\u201350% Cost Savings", description: "Eliminate outsourced linen service costs. Most hotels recoup their OPL investment within 12\u201318 months while reducing per-pound processing costs dramatically." },
    { icon: Clock, title: "Same-Day Turnaround", description: "Process guest linens, restaurant tablecloths, spa towels, and staff uniforms on your schedule. No waiting for delivery trucks or dealing with linen shortages." },
    { icon: Shield, title: "Quality Control", description: "Full control over washing temperatures, chemical concentrations, and fabric care. No more complaints about scratchy sheets or dingy towels from third-party services." },
    { icon: Wrench, title: "10-Year Warranty", description: "Every Dexter washer is engineered to pass a 1,000-hour test at maximum extract with extreme out-of-balance loads. Industry-leading 10-year warranty on frame, tub, cylinder, shaft, seals, and bearings." },
    { icon: Zap, title: "Energy Efficient", description: "High-speed extraction (100\u2013400 G-force) removes more water, reducing dryer time and energy costs. Variable frequency drives minimize power consumption peaks." }
  ],
  whyOPL: [
    "Eliminate outsourced linen service fees that typically cost $0.75\u2013$1.50 per pound \u2014 OPL reduces this to $0.25\u2013$0.50 per pound",
    "Control quality standards for sheets, towels, robes, table linens, and uniforms",
    "Same-day processing ensures you never run short during peak occupancy",
    "Customizable wash cycles for different fabric types \u2014 delicate guest robes vs. heavy kitchen towels",
    "Automatic chemical injection ensures consistent cleaning results and protects staff from harmful substances",
    "Process restaurant linens, spa towels, pool towels, and staff uniforms all in-house",
    "Remote monitoring via DexterLive lets managers track machine status from anywhere",
    "Flexible installation \u2014 Dexter washers fit through standard 36-inch doorways"
  ],
  faqItems: [
    { question: "What size commercial washers do hotels need?", answer: "Hotel size determines washer capacity. Small boutique hotels (under 50 rooms) typically need 20\u201330 lb washers. Mid-size hotels (50\u2013150 rooms) benefit from 40\u201360 lb Dexter T-900 or Continental E-Series washers. Large resorts (150+ rooms) require multiple 60\u201380 lb machines or industrial 90+ lb units. AAdvantage Laundry Systems will design a custom equipment package based on your room count, occupancy rate, and linen inventory." },
    { question: "How much can a hotel save with on-premise laundry?", answer: "Most hotels save 30\u201350% compared to outsourced linen services. A 100-room hotel spending $75,000/year on linen service can typically reduce costs to $35,000\u2013$50,000/year with OPL equipment, saving $25,000\u2013$40,000 annually. The equipment investment is typically recouped within 12\u201318 months." },
    { question: "What equipment brands are recommended for hotels?", answer: "AAdvantage Laundry Systems carries Dexter Laundry (employee-owned, made in the USA since 1894), Continental Girbau (high-efficiency softmount washers), Maytag Commercial, Whirlpool, LG Commercial, and B&C Technologies. Dexter and Continental Girbau are the most popular choices for hotel OPL due to their reliability, advanced controls, and extensive warranty coverage." },
    { question: "Does hotel laundry equipment require special installation?", answer: "Continental Girbau soft-mount washers require no special foundation, reducing installation costs. Dexter washers fit through standard 36-inch doorways with adjustable extract speeds. AAdvantage provides complete turn-key installation including design, layout planning, plumbing and electrical consultation, equipment delivery, and staff training." },
    { question: "Can hotel laundry equipment handle restaurant linens too?", answer: "Absolutely. The O-Series controls on Dexter machines offer 100+ fully customizable cycles, so you can create specific programs for guest sheets, bath towels, restaurant tablecloths, kitchen towels, spa robes, pool towels, and staff uniforms \u2014 all on the same equipment with optimized settings for each fabric type." }
  ],
  seoKeywords: ["hotel laundry equipment", "commercial laundry for hotels", "hotel OPL equipment", "on-premise laundry hotel", "Dexter hotel washer", "Continental Girbau hotel", "hotel linen processing", "resort laundry equipment", "hospitality laundry solutions", "commercial washers for hotels", "AAdvantage hotel equipment"]
};

export const MOTEL_CONFIG: OPLIndustryConfig = {
  title: "Motels & Extended Stay",
  slug: "motel-laundry-equipment",
  icon: Building2,
  heroTitle: "Commercial Laundry Equipment",
  heroSubtitle: "for Motels & Extended Stay Properties",
  description: "Budget-conscious properties need right-sized on-premise laundry that delivers commercial-grade cleaning without the commercial-grade price tag. Dexter and Continental Girbau offer compact-footprint machines perfect for motels, extended stay hotels, bed & breakfasts, and smaller hospitality properties. Eliminate outsourced linen costs and take control of your laundry with equipment built to last decades.",
  dailyVolume: "200\u20131,500 lbs/day",
  typicalInvestment: "$25,000\u2013$150,000",
  roiTimeline: "10\u201314 months",
  savingsVsOutsource: "35\u201355% savings",
  color: "from-indigo-600 to-blue-600",
  equipmentNeeds: [
    {
      title: "Compact Commercial Washers",
      items: [
        "Dexter T-300 Express (20 lb) \u2014 Perfect for smaller properties, efficient and fast",
        "Dexter T-400 Express (25 lb) \u2014 Mid-range capacity for moderate daily loads",
        "Dexter T-450 SWD Stack Washer/Dryer \u2014 Space-saving combination unit, ideal for limited laundry rooms",
        "Continental E-Series 20\u201330 lb Soft-Mount \u2014 High-speed extraction, no special foundation needed"
      ]
    },
    {
      title: "Efficient Dryers",
      items: [
        "Dexter DL2X30 Express Stack Dryer \u2014 Dual-pocket stacked design saves floor space",
        "Dexter T80 Express Dryer \u2014 Moisture detection stops cycle at desired dryness level",
        "Continental Pro-Series II Dryers \u2014 Available in compact configurations for smaller properties"
      ]
    },
    {
      title: "Payment & Controls",
      items: [
        "Coin-operated, card, and mobile payment options for guest-accessible laundry rooms",
        "6-Cycle programmable controls for simple staff operation",
        "DexterLive remote monitoring for multi-property management"
      ]
    }
  ],
  keyBenefits: [
    { icon: DollarSign, title: "Lowest Cost Entry", description: "Start with a single washer/dryer stack for under $25,000. Scale up as your property grows. Financing and leasing options available." },
    { icon: Zap, title: "Compact Footprint", description: "Dexter T-450 SWD stack units maximize capacity in minimal floor space. Perfect for converted closets and small utility rooms." },
    { icon: Clock, title: "Quick ROI", description: "Smaller properties often see the fastest payback \u2014 10\u201314 months is typical when replacing outsourced linen service." },
    { icon: ThumbsUp, title: "Guest Laundry Revenue", description: "Add coin or card-operated machines for guest self-service laundry. Creates an additional revenue stream while improving guest amenities." },
    { icon: Wrench, title: "Easy Maintenance", description: "Single gas, electrical, and exhaust connections simplify installation. Extra-large lint screens are easy to clean. Parts stocked locally by AAdvantage." },
    { icon: Shield, title: "Reliable Equipment", description: "Dexter's 10-year warranty and Continental Girbau's commercial-grade construction ensure years of trouble-free operation." }
  ],
  whyOPL: [
    "Motels paying $0.75\u2013$1.50/lb for linen service can drop to $0.20\u2013$0.40/lb with OPL",
    "Process sheets and towels between checkout and check-in for same-day room turnover",
    "Guest self-service laundry generates additional revenue for extended-stay properties",
    "Compact stack units fit in closet-sized laundry rooms",
    "Simple 6-cycle controls require minimal staff training",
    "Financing and leasing options keep upfront costs manageable",
    "Multi-property managers can monitor all machines remotely via DexterLive"
  ],
  faqItems: [
    { question: "What's the smallest commercial laundry setup for a motel?", answer: "A single Dexter T-450 SWD stack washer/dryer can handle a 20\u201340 room motel. For 40\u201380 rooms, a pair of 30 lb washers and dryers is typically sufficient. AAdvantage will design the right setup based on your room count and turnover rate." },
    { question: "Can I offer guest self-service laundry at my motel?", answer: "Yes. Dexter T-Series vended equipment supports coin drops, programmable coin drops, integrated card systems, and mobile payment. Guest laundry rooms are a proven revenue generator for extended-stay properties and can pay for the equipment on their own." },
    { question: "How much space do I need for a motel laundry room?", answer: "As little as 60\u201380 square feet for a basic setup. Stack washer/dryer units like the Dexter T-450 SWD are specifically designed for space-constrained properties. AAdvantage provides free layout design consultation." }
  ],
  seoKeywords: ["motel laundry equipment", "extended stay laundry", "small hotel commercial washer", "bed and breakfast laundry", "compact commercial laundry", "budget hotel OPL", "motel on-premise laundry"]
};

export const HEALTHCARE_CONFIG: OPLIndustryConfig = {
  title: "Hospitals & Healthcare",
  slug: "healthcare-laundry-equipment",
  icon: Heart,
  heroTitle: "Medical-Grade Laundry Equipment",
  heroSubtitle: "for Hospitals & Healthcare Facilities",
  description: "Laundry is a critical task for hospitals and nursing homes. Healthcare facilities must clean bed pads, sheets, towels, scrubs, and gowns daily using CDC-mandated protocols: chlorine bleach for microorganism destruction, high extract speeds, and hot water washing at 160\u00b0F minimum for 25 minutes. There is little room for error when purchasing healthcare laundry equipment. AAdvantage Laundry Systems features equipment with microprocessor systems that deliver flexible programming to meet all healthcare requirements.",
  dailyVolume: "1,000\u201310,000+ lbs/day",
  typicalInvestment: "$75,000\u2013$750,000+",
  roiTimeline: "12\u201324 months",
  savingsVsOutsource: "30\u201345% savings",
  color: "from-red-600 to-pink-600",
  complianceNotes: [
    "CDC hot water washing: 160\u00b0F minimum for 25 minutes",
    "HLAC (Healthcare Laundry Accreditation Council) compliance ready",
    "Joint Commission infection control standards",
    "Automatic chemical injection for chlorine bleach protocols"
  ],
  equipmentNeeds: [
    {
      title: "Dexter Healthcare Washers",
      items: [
        "Dexter T-900 (60 lb) \u2014 Heavy-duty with automatic chemical injection, 100 G-force extraction, welded steel spider and shaft, perforated cylinders",
        "Dexter T-975 Express Plus (60 lb) \u2014 O-Series controls with 100+ customizable cycles for different linen types and soil levels",
        "Dexter T-450 SWD (20, 30, 50 lb) \u2014 Stackable for satellite laundry rooms within departments",
        "Dexter 400G T975 \u2014 Extracts 34% more water than major competitors, reducing drying time and energy costs"
      ]
    },
    {
      title: "Continental Girbau Healthcare",
      items: [
        "Continental E-Series Soft-Mount Washers \u2014 High-speed extraction, programmable controls, easy installation without special foundations",
        "Continental Pro-Series II Dryers \u2014 High-efficiency drying, robust construction for high-demand healthcare environments",
        "Continental RMG 70 (70 lb) \u2014 Industrial-strength for high-volume hospital laundry operations"
      ]
    },
    {
      title: "Sanitization Systems",
      items: [
        "ArtiClean Ozone Laundry System \u2014 99.999% disinfection rate against bacteria, viruses, and germs",
        "Eliminates need for harsh chemicals like bleach while extending linen life",
        "Automatic chemical injection \u2014 Protects staff from handling dangerous chemicals",
        "CDC-compliant temperature controls \u2014 160\u00b0F minimum hot water washing"
      ]
    },
    {
      title: "Safety & Monitoring",
      items: [
        "Moisture Detection System \u2014 Patented wireless technology, extends linen life, reduces energy costs",
        "Fire Response System \u2014 Monitors drum temperature continuously, multi-level fire response activation",
        "DexterLive remote monitoring \u2014 Track all machines from nursing station or facilities office",
        "Key-lock programming access \u2014 Prevents unauthorized cycle changes"
      ]
    }
  ],
  keyBenefits: [
    { icon: ShieldCheck, title: "Infection Control", description: "Properly laundered linens dramatically reduce healthcare-acquired infections. Automatic chemical injection and CDC-compliant wash programs ensure thorough disinfection of all patient linens, gowns, and surgical drapes." },
    { icon: Thermometer, title: "CDC Compliance", description: "Equipment programmed for 160\u00b0F minimum hot water washing for 25 minutes as required by CDC guidelines. Chlorine bleach injection cycles destroy dangerous microorganisms including MRSA, C. diff, and other healthcare-associated pathogens." },
    { icon: Droplets, title: "99.999% Disinfection", description: "ArtiClean Ozone Laundry System achieves 99.999% disinfection rate against common bacteria, viruses, and germs. Reduces cleaning time, gas and water usage, and extends linen life by eliminating harsh chemical damage." },
    { icon: DollarSign, title: "Cost Reduction", description: "Hospitals spending $150,000+/year on outsourced linen service can reduce costs 30\u201345% with on-premise equipment. Per-pound processing drops from $0.90\u2013$1.50 to $0.30\u2013$0.60." },
    { icon: Factory, title: "High Volume Capacity", description: "Process 1,000\u201310,000+ lbs daily with Dexter T-900 and Continental RMG 70 industrial washers. Multiple machines can be networked for coordinated operation." },
    { icon: Wrench, title: "Lifetime Support", description: "10-year warranty on every Dexter washer (frame, tub, cylinder, shaft, seals, bearings). 3-year parts warranty. Lifetime technical support. AAdvantage maintains locally stocked parts for fast service." }
  ],
  whyOPL: [
    "Disinfected bed linens dramatically reduce risks of healthcare-acquired infections",
    "Full control over washing temperatures, chemical concentrations, and contact times",
    "CDC-compliant hot water washing at 160\u00b0F for 25 minutes with chlorine bleach injection",
    "Soiled linen can be processed immediately rather than accumulating for pickup",
    "Eliminates risk of cross-contamination from third-party linen services",
    "Properly handling soiled linens protects healthcare staff from contracting and spreading infections",
    "ArtiClean ozone system extends linen life while achieving 99.999% disinfection",
    "Satellite laundry rooms within departments reduce linen transport through patient areas"
  ],
  faqItems: [
    { question: "What CDC requirements apply to healthcare laundry?", answer: "The CDC requires hot water washing at a minimum of 160\u00b0F for at least 25 minutes to destroy dangerous microorganisms. Chlorine bleach is recommended for regular use. All soiled linen should be bagged and transported by cart (preferred over chutes to prevent microorganism spread). Linen must be properly sorted and kept separated before use. AAdvantage equipment meets all CDC and Joint Commission requirements." },
    { question: "What washers are recommended for hospitals?", answer: "The Dexter T-900 (60 lb capacity) with automatic chemical injection is the most popular choice for hospitals. For higher volume, the Dexter 400G T975 extracts 34% more water than competitors. Continental Girbau E-Series soft-mount washers are excellent alternatives with easy installation. The ArtiClean Ozone system provides 99.999% disinfection without harsh chemicals." },
    { question: "How does ozone laundry work for healthcare?", answer: "The ArtiClean Ozone Laundry System injects ozone into wash water, achieving 99.999% disinfection against bacteria, viruses, and germs. Ozone breaks down organic particles including soil, mold, and grease containing disease-causing microbes. It eliminates the need for harsh chemicals like bleach, extends linen life, reduces water and gas usage, and lowers overall operational costs." },
    { question: "What about fire safety in hospital laundry rooms?", answer: "Dexter O-Series dryers include the Fire Response System which continuously monitors drum temperature even after cycles complete. If an unexpected temperature increase occurs, the multi-level Fire Response System automatically activates to control the fire and protect equipment and the facility. This is critical for Joint Commission compliance." }
  ],
  seoKeywords: ["hospital laundry equipment", "healthcare laundry machines", "medical grade washer", "CDC compliant laundry", "hospital OPL equipment", "nursing home laundry", "healthcare linen processing", "infection control laundry", "HLAC compliant equipment", "medical facility washer dryer"]
};

export const SCHOOL_CONFIG: OPLIndustryConfig = {
  title: "Schools & Universities",
  slug: "school-laundry-equipment",
  icon: GraduationCap,
  heroTitle: "Commercial Laundry Equipment",
  heroSubtitle: "for Schools & Universities",
  description: "Schools and universities need durable, tamper-resistant laundry equipment for dormitories, athletic departments, and campus facilities. From student self-service laundry rooms to athletic uniform processing, Dexter and Continental Girbau provide card-operated, mobile-pay, and coin-operated solutions that stand up to heavy institutional use while keeping operational costs low.",
  dailyVolume: "300\u20133,000 lbs/day",
  typicalInvestment: "$30,000\u2013$300,000",
  roiTimeline: "12\u201318 months",
  savingsVsOutsource: "40\u201360% savings",
  color: "from-amber-600 to-orange-600",
  equipmentNeeds: [
    {
      title: "Dormitory / Student Laundry",
      items: [
        "Dexter T-Series Vended Washers \u2014 Coin, card, and mobile payment ready, emergency stop button, networking capabilities",
        "Dexter Express Stack Dryers \u2014 Space-saving stacked configuration for dorm laundry rooms",
        "Maytag MAT Series \u2014 Compact, durable, energy-efficient with flexible payment options",
        "Whirlpool CSP Stack Washer/Dryer Combos \u2014 Space-efficient for smaller laundry rooms"
      ]
    },
    {
      title: "Athletic Department",
      items: [
        "Sports Laundry Systems (Continental Girbau brand) \u2014 Purpose-built for athletic gear with ozone-infused washing",
        "Continental E-Series with 400 G-force extraction \u2014 Kills 99.9% of pathogens including MRSA",
        "Pro-Series Drying Tumblers \u2014 30 to 175 lb capacities, prevents gear wear and tear",
        "NOCSAE-compliant in-house helmet and pad cleaning"
      ]
    },
    {
      title: "Facility Maintenance",
      items: [
        "Dexter C-Series Washer-Extractors \u2014 For custodial uniforms, cafeteria linens, and lab coats",
        "Continental G-Flex Hard-Mount \u2014 Versatile programming for different cleaning needs",
        "DexterLive network \u2014 Campus-wide monitoring from facilities management office"
      ]
    }
  ],
  keyBenefits: [
    { icon: Users, title: "Student Self-Service", description: "Card-operated and mobile-pay machines let students do their own laundry conveniently. Networking capabilities enable campus-wide monitoring and management." },
    { icon: Trophy, title: "Athletic Gear Protection", description: "Sports Laundry Systems with ozone disinfection kill 99.9% of pathogens (MRSA, COVID-19, hepatitis) while preventing gear wear and tear. Meets NOCSAE standards." },
    { icon: Shield, title: "Tamper-Resistant", description: "Lock-out controls prevent unauthorized program changes. Key-lock programming access for maintenance staff only." },
    { icon: DollarSign, title: "Revenue Generation", description: "Student laundry rooms generate revenue through vend pricing while providing essential campus amenities. Card and mobile payment systems simplify accounting." },
    { icon: Zap, title: "Energy Efficient", description: "Variable frequency drives reduce power consumption. High-speed extraction cuts drying time. Meets campus sustainability and green building goals." },
    { icon: Globe, title: "Campus-Wide Monitoring", description: "DexterLive enables real-time monitoring of all campus laundry equipment from a central facilities office. Track usage, status, and maintenance needs." }
  ],
  whyOPL: [
    "Student self-service laundry rooms are essential dormitory amenities that impact enrollment decisions",
    "Athletic gear requires specialized disinfection \u2014 ozone-infused washing kills 99.9% of MRSA, COVID-19, and other pathogens",
    "In-house athletic laundry meets NOCSAE guidelines for helmet and pad cleaning",
    "Card and mobile payment systems eliminate cash handling and simplify campus accounting",
    "Network monitoring lets facilities teams manage all campus laundry from one dashboard",
    "Sports Laundry Systems extract at 400 G-force, removing excess water to prevent mold and bacteria formation",
    "Pro-Series drying tumblers prevent uniform and equipment wear, reducing replacement costs"
  ],
  faqItems: [
    { question: "What laundry equipment do college dorms need?", answer: "Most dorms use Dexter T-Series vended washers and stack dryers with card and mobile payment systems. The typical dorm laundry room serves 40\u201380 students with 4\u20138 washer/dryer pairs. DexterLive networking enables campus-wide monitoring from facilities management." },
    { question: "How do Sports Laundry Systems work?", answer: "Sports Laundry Systems (a Continental Girbau brand) use ozone-infused water combined with high-speed washer-extractors at up to 400 G-force. Ozone kills 99.9% of pathogens by breaking down organic particles including soil, mold, and grease. Sensors prevent over-drying and reduce chemical usage, saving costs while extending equipment life." },
    { question: "Are there financing options for schools?", answer: "Yes. AAdvantage offers financing rates as low as 4.99% for up to 36 months, leasing programs with low monthly rates, and their RightRoute program which installs equipment with no capital outlay in exchange for revenue sharing." }
  ],
  seoKeywords: ["school laundry equipment", "university laundry machines", "dormitory washer dryer", "college dorm laundry", "athletic laundry equipment", "sports laundry systems", "campus laundry solutions", "school OPL equipment"]
};

export const CORRECTIONAL_CONFIG: OPLIndustryConfig = {
  title: "Correctional Facilities",
  slug: "correctional-facility-laundry-equipment",
  icon: Shield,
  heroTitle: "Heavy-Duty Laundry Equipment",
  heroSubtitle: "for Correctional Facilities",
  description: "Correctional facilities handle large volumes of laundry for staff and inmates, including uniforms, bedding, and towels. The ability to process large amounts quickly and effectively minimizes illness spread, maximizes facility cleanliness, and is essential to smooth operation. AAdvantage Laundry Systems provides tamper-proof commercial laundry equipment with lockout controls, automatic chemical injection to keep dangerous chemicals secured, and industrial-strength capacity to process thousands of pounds daily.",
  dailyVolume: "2,000\u201320,000+ lbs/day",
  typicalInvestment: "$100,000\u2013$1,000,000+",
  roiTimeline: "18\u201336 months",
  savingsVsOutsource: "40\u201360% savings",
  color: "from-gray-600 to-slate-600",
  complianceNotes: [
    "Tamper-proof lockout controls prevent program manipulation",
    "Automatic chemical injection keeps hazardous chemicals secured",
    "Industrial-grade construction for institutional environments",
    "GSA contract eligible for government procurement"
  ],
  equipmentNeeds: [
    {
      title: "High-Capacity Washers",
      items: [
        "Continental RMG 70 (70 lb) \u2014 Freestanding industrial washer, high extraction speeds, 1,000-hour tested, built for continuous institutional use",
        "Dexter T-950 (60 lb) \u2014 200 G-force water extraction, 6-cycle controls, 10-year warranty, automatic chemical injection",
        "Dexter T-975 \u2014 Newest O-Series with customization to tackle the toughest stains, 100+ programmable cycles",
        "Dexter 400G (60\u201380 lb) \u2014 Next-generation 400 G-force extraction, programmable, energy efficient, exceptional performance"
      ]
    },
    {
      title: "Industrial Dryers",
      items: [
        "Continental KT075 (75 lb) \u2014 Precision engineered for high-volume operations, rapid drying cycles, robust construction",
        "Dexter T80 Express \u2014 Perforated tumblers, balanced radial airflow, anti-wrinkle feature, fire response system",
        "Stack configurations available for space optimization in existing facilities"
      ]
    },
    {
      title: "Security Features",
      items: [
        "Lockout controls prevent inmate tampering with wash programs",
        "Automatic chemical injection eliminates inmate access to cleaning chemicals",
        "Key-lock programming access for authorized maintenance staff only",
        "Heavy-duty construction withstands institutional abuse"
      ]
    }
  ],
  keyBenefits: [
    { icon: Shield, title: "Tamper-Proof Security", description: "Lockout controls prevent unauthorized program changes. Automatic chemical injection keeps dangerous cleaning chemicals fully secured and out of inmate reach." },
    { icon: Factory, title: "Industrial Capacity", description: "Continental RMG 70 and Dexter 400G washers handle 60\u201380+ lb loads continuously. Process 2,000\u201320,000+ lbs daily for large correctional populations." },
    { icon: Gauge, title: "200\u2013400 G-Force Extract", description: "High-speed extraction dramatically reduces drying time and energy costs. Dexter T-950 delivers 200 G-force; the 400G series extracts 34% more water than competitors." },
    { icon: DollarSign, title: "Lower Operating Costs", description: "No costly repairs with industrial-grade construction. Lower energy and water bills. Attractive finance options through AAdvantage." },
    { icon: Wrench, title: "1,000-Hour Tested", description: "Every machine is engineered to pass Dexter's 1,000-hour test operating at maximum extract with extreme out-of-balance loads. Built for the most demanding environments." },
    { icon: Clock, title: "Continuous Operation", description: "Equipment designed for multi-shift, 7-day continuous operation that correctional facilities require. Continental KT075 dryers provide rapid cycle completion." }
  ],
  whyOPL: [
    "Process inmate uniforms, bedding, and towels on-site without outsourcing security risks",
    "Lockout controls and chemical injection eliminate inmate access to hazardous materials",
    "Industrial 60\u201380+ lb capacity machines handle massive daily laundry volumes",
    "200\u2013400 G-force extraction dramatically reduces drying time and energy costs",
    "Tamper-resistant controls prevent manipulation of wash programs",
    "10-year warranty on Dexter washers reduces long-term maintenance costs",
    "GSA contract eligible for government procurement processes"
  ],
  faqItems: [
    { question: "What makes correctional facility laundry equipment different?", answer: "Correctional equipment features tamper-proof lockout controls that prevent inmates from altering wash programs, automatic chemical injection that keeps cleaning chemicals fully secured, and heavy-duty industrial construction built to withstand institutional environments. Models like the Dexter T-950 and Continental RMG 70 are purpose-built for continuous multi-shift operation." },
    { question: "What capacity do correctional facilities need?", answer: "Capacity depends on population. A 500-inmate facility typically processes 3,000\u20135,000 lbs/day and needs 3\u20135 industrial washers (60\u201380 lb each) with matching dryers. Larger facilities with 1,000+ inmates may need 6\u201310+ machines. AAdvantage designs complete laundry rooms based on your specific population and linen requirements." },
    { question: "Are there government purchasing options?", answer: "Yes. AAdvantage works with government procurement processes and offers GSA-eligible equipment. Financing options, leasing programs, and competitive pricing are available for correctional facilities at all levels \u2014 county, state, and federal." }
  ],
  seoKeywords: ["correctional facility laundry equipment", "prison laundry machines", "jail laundry equipment", "institutional laundry", "tamper-proof commercial washer", "correctional OPL", "government laundry equipment"]
};

export const FIRE_CONFIG: OPLIndustryConfig = {
  title: "Fire Departments",
  slug: "fire-department-laundry-equipment",
  icon: Flame,
  heroTitle: "Turnout Gear Laundry Equipment",
  heroSubtitle: "for Fire Departments",
  description: "Firefighters are continuously exposed to hazardous contaminants including polycyclic aromatic hydrocarbons (PAHs) that cause DNA mutations and cancer from smoke exposure. Without thoroughly cleaned gear, your department cannot meet safety and sanitation guidelines. AAdvantage Laundry Systems provides NFPA 1851-compliant washer-extractors and Circul-Air drying cabinets specifically designed for turnout gear decontamination, protecting firefighter health and extending gear life.",
  dailyVolume: "50\u2013500 lbs/day",
  typicalInvestment: "$20,000\u2013$100,000",
  roiTimeline: "Immediate safety ROI",
  savingsVsOutsource: "60\u201375% savings",
  color: "from-orange-600 to-red-600",
  complianceNotes: [
    "NFPA 1851 compliant \u2014 under 100 G-force extraction required",
    "NFPA 1850 Standards for firefighter PPE cleaning",
    "PAH and carcinogen removal protocols",
    "Biological toxin decontamination"
  ],
  equipmentNeeds: [
    {
      title: "Turnout Gear Washers",
      items: [
        "Dexter T-900 (60 lb) \u2014 Recommended for larger departments, NFPA 1851 compliant under-100-G extraction, automatic chemical injection",
        "Dexter T-400 (25 lb) \u2014 Perfect for smaller or remote stations, fits through standard doorways",
        "Dexter T-600 (40 lb) \u2014 Mid-range for moderate-size departments, 6-cycle programmable controls",
        "Continental Girbau 40\u201360 lb soft-mount washers \u2014 Alternative option for specific installation requirements"
      ]
    },
    {
      title: "Drying Solutions",
      items: [
        "Circul-Air Drying Cabinets (6-set) \u2014 Paired with Dexter T-900 for complete turnout gear sets",
        "Circul-Air Drying Cabinets (4-set and 2-set) \u2014 Paired with Dexter T-400 based on department size",
        "Gentle drying preserves protective fibers and thermal barriers without heat damage"
      ]
    },
    {
      title: "Decontamination Features",
      items: [
        "Automatic chemical injection removes carcinogens, smoke residue, and biological toxins",
        "Programmable cycles specifically designed for NFPA-compliant gear cleaning",
        "Extraction speeds kept under 100 G-force per NFPA 1851 Standards to protect gear integrity",
        "Key-lock programming ensures decontamination protocols cannot be accidentally altered"
      ]
    }
  ],
  keyBenefits: [
    { icon: ShieldCheck, title: "Carcinogen Removal", description: "PAHs (polycyclic aromatic hydrocarbons) from smoke cause DNA mutations and cancer. Proper in-station washing removes these contaminants, protecting firefighters and their families from exposure." },
    { icon: Shield, title: "NFPA 1851 Compliant", description: "Equipment programmed to stay under 100 G-force extraction as required by NFPA 1850/1851 Standards. Automatic chemical injection ensures proper decontamination without damaging protective fibers." },
    { icon: Heart, title: "Firefighter Health", description: "Firefighters are continuously exposed to chemicals, bodily fluids, and smoke-borne toxins absorbed through skin. In-station gear washing between calls reduces cumulative exposure and cancer risk." },
    { icon: Clock, title: "Same-Day Turnaround", description: "Wash and dry turnout gear between shifts. Circul-Air drying cabinets gently dry complete gear sets without heat damage to thermal barriers and moisture barriers." },
    { icon: DollarSign, title: "Gear Longevity", description: "Proper washing and gentle drying extends turnout gear life by years. At $3,000\u2013$5,000+ per set, this represents significant cost savings for departments." },
    { icon: Wrench, title: "Simple for Station Use", description: "6-cycle controls with key-lock programming let any firefighter run a wash cycle while ensuring decontamination protocols remain locked. Fits through standard 36-inch doorways." }
  ],
  whyOPL: [
    "Firefighters face elevated cancer risk from PAHs and smoke-borne carcinogens absorbed through gear",
    "NFPA 1851 requires regular cleaning and inspection of turnout gear \u2014 in-station washing makes compliance easy",
    "Circul-Air drying cabinets preserve protective fibers that conventional dryers can damage",
    "Same-day wash and dry means gear is always decontaminated and ready for the next call",
    "Automatic chemical injection removes biological toxins, chemicals, and smoke residue safely",
    "Extraction under 100 G-force protects gear integrity per NFPA Standards",
    "Eliminates cost and delay of sending gear to third-party cleaning services",
    "Protects firefighter families by removing carcinogens before gear goes home"
  ],
  faqItems: [
    { question: "What NFPA standards apply to firefighter gear washing?", answer: "NFPA 1851 and NFPA 1850 govern the cleaning of firefighter PPE. Key requirements include extraction speeds under 100 G-force to protect protective fibers, proper chemical agents for carcinogen removal, and documented cleaning records. AAdvantage configures Dexter washers to meet all NFPA standards." },
    { question: "What equipment do fire departments need?", answer: "For larger departments: Dexter T-900 (60 lb) washer paired with a 6-set Circul-Air drying cabinet. For smaller stations: Dexter T-400 (25 lb) with a 2 or 4-set drying cabinet. Continental Girbau 40\u201360 lb washers are available for specific installation needs." },
    { question: "Why can't fire departments use regular dryers for turnout gear?", answer: "Conventional dryers can damage the protective thermal barriers, moisture barriers, and outer shell of turnout gear. Circul-Air drying cabinets use gentle ambient airflow to dry complete gear sets without heat damage, preserving the protective properties that keep firefighters safe." },
    { question: "How often should turnout gear be washed?", answer: "NFPA 1851 recommends cleaning after every exposure to fire, hazardous materials, or bodily fluids. At minimum, an advanced cleaning should be performed every six months. In-station equipment makes it practical to wash gear after every call, dramatically reducing carcinogen exposure." }
  ],
  seoKeywords: ["fire department laundry equipment", "turnout gear washer", "NFPA 1851 washer", "firefighter PPE cleaning", "fire station laundry", "turnout gear decontamination", "Circul-Air drying cabinet", "firefighter cancer prevention equipment"]
};

export const MILITARY_CONFIG: OPLIndustryConfig = {
  title: "Government & Military",
  slug: "military-laundry-equipment",
  icon: Award,
  heroTitle: "Heavy-Duty Laundry Equipment",
  heroSubtitle: "for Government & Military Facilities",
  description: "In partnership with Dexter Laundry, our equipment is favored by government and military organizations globally due to its robust design and exceptional durability. Utilized extensively across bases, ships, submarines, and barracks worldwide, the equipment is engineered to consistently perform under the most demanding conditions, ready to manage your heaviest loads daily. All Dexter products are proudly manufactured in the USA, upholding the highest standards of quality and reliability.",
  dailyVolume: "1,000\u201350,000+ lbs/day",
  typicalInvestment: "$50,000\u2013$2,000,000+",
  roiTimeline: "24\u201336 months",
  savingsVsOutsource: "35\u201350% savings",
  color: "from-green-700 to-emerald-700",
  complianceNotes: [
    "GSA contract eligible",
    "Made in the USA (Dexter, since 1894)",
    "MIL-spec construction for extreme environments",
    "Deployed on bases, ships, and submarines worldwide"
  ],
  equipmentNeeds: [
    {
      title: "Heavy-Duty Washers",
      items: [
        "Dexter T-900/T-950 (60 lb) \u2014 100\u2013200 G-force extraction, automatic chemical injection, proven in military installations worldwide",
        "Dexter 400G T975 \u2014 400 G-force extraction removes 34% more water than competitors, 100+ programmable cycles",
        "Continental Girbau RMG Series \u2014 70+ lb industrial washers for high-volume base operations",
        "Multiple capacities from 20lb to 90lb available to match any facility requirement"
      ]
    },
    {
      title: "Industrial Dryers",
      items: [
        "Dexter T80 Express Dryer \u2014 Moisture detection, fire response system, heavy-duty bearing housings",
        "Continental Pro-Series II Dryers \u2014 High-volume, quick-cycle dryers for continuous operations",
        "Stack dryers available in 30lb to 80lb capacities for space-constrained installations"
      ]
    },
    {
      title: "Technology & Monitoring",
      items: [
        "O-Series Controls \u2014 100+ customizable cycles, multi-language interface, large display",
        "DexterLive network \u2014 Remote monitoring across multiple buildings or installations",
        "Moisture Detection System \u2014 Stops cycle at desired dryness, saves energy",
        "Fire Response System \u2014 Continuous temperature monitoring, automatic fire suppression activation"
      ]
    }
  ],
  keyBenefits: [
    { icon: Shield, title: "Unmatched Durability", description: "Dexter machines pass a 1,000-hour test operating at maximum extract with extreme out-of-balance loads. Built for the most demanding military environments from Arctic bases to tropical installations." },
    { icon: Globe, title: "Worldwide Deployment", description: "Found on bases, ships, submarines, and barracks across more than 50 countries. Equipment engineered for any climate, any location, any mission requirement." },
    { icon: Award, title: "Made in the USA", description: "All Dexter products are proudly manufactured in the United States since 1894. Employee-owned company committed to American quality and military standards." },
    { icon: Factory, title: "Massive Capacity", description: "Scale from a single 20 lb unit for a remote outpost to a complete 50,000+ lb/day industrial laundry facility. Equipment available in every capacity needed." },
    { icon: Wrench, title: "10-Year Warranty", description: "Industry-leading warranty covers frame, tub, cylinder, shaft, seals, and bearings. Lifetime technical support ensures equipment performs for decades." },
    { icon: DollarSign, title: "GSA Eligible", description: "Equipment available through government procurement channels. Strong alliances with various government sectors enable streamlined purchasing." }
  ],
  whyOPL: [
    "Dexter equipment deployed on military bases, ships, and submarines across 50+ countries",
    "All Dexter products manufactured in the USA \u2014 employee-owned since 1894",
    "Industrial construction withstands extreme environments and continuous multi-shift operation",
    "GSA contract eligible for streamlined government procurement",
    "Automatic chemical injection handles hazardous uniform decontamination",
    "Available in every capacity from 20lb to 90lb+ to match any installation size",
    "DexterLive remote monitoring enables multi-building, multi-base equipment management"
  ],
  faqItems: [
    { question: "Is Dexter equipment made in the USA?", answer: "Yes. Dexter Laundry has been manufacturing commercial laundry equipment in the USA since 1894. As an employee-owned company, their success depends on producing the highest quality equipment. All Dexter products meet or exceed US military specifications." },
    { question: "Can this equipment be deployed on ships and submarines?", answer: "Yes. Dexter equipment is used on US Navy ships and submarines worldwide. The equipment is engineered for extreme environments, vibration, and continuous operation. Multiple capacities and configurations are available for maritime installations." },
    { question: "How does government purchasing work?", answer: "AAdvantage Laundry Systems has strong alliances with various government sectors and supports GSA procurement processes. They offer competitive government pricing on heavy-duty washers, dryers, and complete laundry systems from Dexter, Continental Girbau, Maytag, and other approved brands." }
  ],
  seoKeywords: ["military laundry equipment", "government laundry machines", "base laundry equipment", "GSA laundry equipment", "military commercial washer", "government OPL", "Dexter military", "navy ship laundry"]
};

export const VET_CONFIG: OPLIndustryConfig = {
  title: "Veterinary & Animal Care",
  slug: "veterinary-laundry-equipment",
  icon: Heart,
  heroTitle: "Commercial Laundry Equipment",
  heroSubtitle: "for Veterinary Clinics & Animal Care",
  description: "Like any healthcare facility, veterinary clinics need hygienic conditions for staff and animals, making proper commercial laundry equipment essential. Standard residential machines cannot handle the constant use, heavily soiled garments, and pet hair challenges of animal care facilities. Dexter commercial washers provide the industrial strength needed for veterinary clinics, animal shelters, dairy farms, and boarding facilities with superior stain and contaminant removal.",
  dailyVolume: "100\u20131,000 lbs/day",
  typicalInvestment: "$15,000\u2013$80,000",
  roiTimeline: "8\u201314 months",
  savingsVsOutsource: "50\u201370% savings",
  color: "from-teal-600 to-green-600",
  equipmentNeeds: [
    {
      title: "Veterinary-Grade Washers",
      items: [
        "Dexter T-900 (60 lb) \u2014 Heavy-duty with automatic chemical injection, perforated cylinders for superior wash action, 10-year warranty",
        "Dexter T-975 Express Plus \u2014 O-Series controls with 100+ customizable cycles, DexterLive remote monitoring, moisture detection",
        "Dexter C-Series (20\u201340 lb) \u2014 Right-sized for smaller clinics, built for reliability and continuous daily use"
      ]
    },
    {
      title: "Heavy-Duty Dryers",
      items: [
        "Dexter T80 Express \u2014 Balanced radial airflow, moisture detection stops at desired dryness, fire response system",
        "O-Series dryer controls \u2014 Large display, multi-language, wireless moisture sensing technology",
        "Available in natural gas or liquid petroleum configurations"
      ]
    },
    {
      title: "Specialized Features",
      items: [
        "Automatic chemical injection for safe handling of strong cleaning agents",
        "High G-force extraction removes deeply embedded pet hair, dander, and contaminants",
        "Perforated cylinders and raised baffles create superior wash action for heavily soiled loads",
        "Efficient washer design saves water while providing thorough cleaning"
      ]
    }
  ],
  keyBenefits: [
    { icon: Droplets, title: "Heavy Soil Removal", description: "Commercial-grade wash action with perforated cylinders and raised baffles handles the heavily soiled materials common in veterinary and animal care \u2014 blood, feces, urine, and medical waste." },
    { icon: Zap, title: "Pet Hair Solution", description: "Residential washers clog and fail from pet hair. Commercial Dexter equipment handles continuous pet hair and dander loads without system damage. High-speed extraction removes embedded hair from fabrics." },
    { icon: Shield, title: "Infection Control", description: "Automatic chemical injection ensures proper disinfection of surgical drapes, exam table covers, and kennel bedding. Protects staff and animals from cross-contamination." },
    { icon: Clock, title: "Continuous Duty", description: "Unlike residential machines, commercial equipment is built for multiple daily cycles without overheating or wearing out. Dexter's 1,000-hour test proves extreme durability." },
    { icon: DollarSign, title: "Lease Options", description: "AAdvantage's CleanCare leasing program offers low monthly payments including delivery, installation, preventive maintenance, service calls, and labor \u2014 no hidden costs." },
    { icon: Wrench, title: "Easy Service", description: "AAdvantage maintains locally stocked parts. 10-year warranty on Dexter washers. Lifetime technical support. Monthly lease includes preventive maintenance and service calls." }
  ],
  whyOPL: [
    "Residential machines cannot handle constant use, heavy soiling, or pet hair without clogging and failing",
    "Commercial extraction removes embedded hair, dander, and contaminants that residential machines leave behind",
    "Automatic chemical injection safely handles strong disinfectants without staff exposure",
    "Process surgical drapes, exam covers, kennel bedding, and scrubs multiple times daily",
    "CleanCare leasing includes delivery, installation, maintenance, and service \u2014 no hidden costs",
    "Possible tax incentives on leased equipment for veterinary businesses",
    "Industrial construction handles the unique challenges of dairy farms, shelters, and boarding facilities"
  ],
  faqItems: [
    { question: "Why can't veterinary clinics use residential washers?", answer: "Residential machines fail in veterinary environments for three reasons: (1) They're not built for constant daily use and break down quickly. (2) They can't handle heavily soiled materials from medical procedures and animal waste. (3) Pet hair and dander clog residential systems, causing irreparable damage. Commercial equipment is specifically engineered for these challenges." },
    { question: "What size washer does a vet clinic need?", answer: "Small clinics (1\u20132 vets) typically need a 20\u201330 lb washer. Mid-size clinics and boarding facilities benefit from a 40 lb unit. Large animal hospitals and shelters may need 60 lb or multiple machines. AAdvantage will assess your daily laundry volume and recommend the right setup." },
    { question: "Is leasing available for veterinary equipment?", answer: "Yes. AAdvantage's CleanCare leasing program provides low monthly payments that include equipment, delivery, installation removal of old units, preventive maintenance, service calls, and labor. There are also possible tax incentives on leased equipment for veterinary businesses." }
  ],
  seoKeywords: ["veterinary laundry equipment", "vet clinic commercial washer", "animal hospital laundry", "pet grooming laundry equipment", "animal shelter washer dryer", "veterinary OPL equipment"]
};

export const SPA_CONFIG: OPLIndustryConfig = {
  title: "Spas & Salons",
  slug: "spa-salon-laundry-equipment",
  icon: Scissors,
  heroTitle: "Commercial Laundry Equipment",
  heroSubtitle: "for Spas, Salons & Day Spas",
  description: "Salons and day spas often struggle with residential washers that can't handle heavy soiling from lotions, oils, nail polishes, and hair dyes. Customers notice when linens are crisp, towels are white and fluffy, and robes are luxurious. Despite generating over $66 billion annually, many spas struggle financially \u2014 investing in commercial laundry equipment helps maintain clean, hygienic standards that drive client confidence and business success.",
  dailyVolume: "50\u2013500 lbs/day",
  typicalInvestment: "$12,000\u2013$60,000",
  roiTimeline: "6\u201312 months",
  savingsVsOutsource: "50\u201370% savings",
  color: "from-purple-600 to-pink-600",
  equipmentNeeds: [
    {
      title: "Dexter Salon Equipment",
      items: [
        "Dexter T-300 Express (20 lb) \u2014 Compact, efficient, perfect for smaller salons",
        "Dexter T-400 Express (25 lb) \u2014 Mid-range for busy spas processing towels and robes all day",
        "Dexter T-450 SWD Stack \u2014 Space-saving washer/dryer combo for tight utility closets",
        "Dexter C-Series Washer-Extractors \u2014 DexterLive network for remote monitoring and management"
      ]
    },
    {
      title: "Continental Girbau Options",
      items: [
        "Continental E-Series 20\u201330 lb Soft-Mount \u2014 High-speed extraction, energy efficient, no special foundation",
        "Continental G-Flex 20\u201330 lb Hard-Mount \u2014 Programmable for different fabric types and oil/chemical soil levels",
        "Continental Pro-Series II Dryers \u2014 Fast drying, stackable to save precious salon floor space"
      ]
    },
    {
      title: "Salon-Specific Features",
      items: [
        "Flexible wash cycles for removing oils, dyes, and chemicals from towels and robes",
        "Automatic chemical injection ensures consistent oil and residue removal",
        "High-speed extraction delivers fluffier, softer towels faster",
        "Space-saving stackable designs for small salon utility rooms"
      ]
    }
  ],
  keyBenefits: [
    { icon: Scissors, title: "Oil & Chemical Removal", description: "Flexible wash cycles and automatic chemical injection remove stubborn lotions, massage oils, nail polishes, hair dyes, and salon chemicals that destroy residential machines." },
    { icon: ThumbsUp, title: "Client Experience", description: "Crisp, bright white towels and luxurious robes create the premium experience clients expect. Quality linens drive five-star reviews, repeat visits, and referrals." },
    { icon: DollarSign, title: "Fastest ROI", description: "Spas see the fastest payback of any OPL category. Replace outsourced linen service or stop replacing destroyed residential machines and start saving within 6\u201312 months." },
    { icon: Zap, title: "Space-Efficient", description: "Dexter T-450 SWD stack washer/dryer is purpose-built for space-limited businesses. Process commercial volumes in a closet-sized space." },
    { icon: Droplets, title: "Sustainability", description: "Commercial equipment uses less water and electricity per load than residential machines, supporting eco-friendly business practices that 70% of customers prioritize." },
    { icon: Wrench, title: "Financing Available", description: "Leasing with low monthly rates, direct purchasing with flexible financing, or AAdvantage's CleanCare program. Over 40 years of experience helping spas and salons." }
  ],
  whyOPL: [
    "Residential washers cannot remove salon oils, dyes, and chemicals \u2014 commercial machines can",
    "Clients immediately notice the quality difference with commercially-laundered towels and robes",
    "Eliminate outsourced linen service costs and reduce per-pound processing by 50\u201370%",
    "Reduce inventory investment \u2014 faster processing means fewer towels and robes needed on hand",
    "Commercial equipment uses less water and electricity per load than residential machines",
    "Nearly 70% of clients prioritize businesses with sustainable practices",
    "AAdvantage has 40+ years of experience helping salons and spas choose the right equipment"
  ],
  faqItems: [
    { question: "What size equipment do salons need?", answer: "Most salons start with a 20\u201325 lb washer/dryer. Busy spas processing towels, robes, and sheets all day benefit from 30 lb units. The Dexter T-450 SWD stack washer/dryer fits in a closet-sized space and handles commercial volumes efficiently." },
    { question: "Can commercial washers remove massage oil and hair dye?", answer: "Yes. Commercial machines with automatic chemical injection and programmable wash cycles are specifically designed to remove oils, dyes, polishes, and chemicals that destroy residential machines. Flexible cycles let you create specific programs for heavily soiled items vs. regular towels." },
    { question: "Is commercial laundry equipment cost-effective for a small salon?", answer: "Absolutely. A basic Dexter T-300 setup starts around $12,000. When you factor in the cost of constantly replacing residential machines ($800\u2013$1,200 every 1\u20132 years), outsourced linen service fees, and the client experience improvement, most salons see ROI within 6\u201312 months." }
  ],
  seoKeywords: ["salon laundry equipment", "spa commercial washer", "day spa laundry", "salon towel washer", "spa OPL equipment", "beauty salon commercial dryer", "massage spa laundry"]
};

export const SPORTS_CONFIG: OPLIndustryConfig = {
  title: "Sports & Athletics",
  slug: "sports-athletics-laundry-equipment",
  icon: Trophy,
  heroTitle: "Sports Laundry Systems",
  heroSubtitle: "for Athletic Programs & Teams",
  description: "Your school has a reputation to uphold. Clean uniforms make an impact on the field, but it's not just about appearance \u2014 disinfecting athletic equipment is essential for health and safety. MRSA, COVID-19, hepatitis, and other pathogens thrive on unwashed gear. Sports Laundry Systems (SLS), a Continental Girbau brand, uses ozone-infused water at 400 G-force to kill 99.9% of all pathogens, protecting your athletes from workouts to game day.",
  dailyVolume: "200\u20132,000 lbs/day",
  typicalInvestment: "$30,000\u2013$250,000",
  roiTimeline: "12\u201324 months",
  savingsVsOutsource: "45\u201365% savings",
  color: "from-sky-600 to-blue-600",
  complianceNotes: [
    "NOCSAE standards for in-house helmet and pad cleaning",
    "99.9% pathogen elimination (MRSA, COVID-19, hepatitis)",
    "Ozone-infused washing for chemical-free disinfection"
  ],
  equipmentNeeds: [
    {
      title: "Sports Laundry Systems (SLS)",
      items: [
        "SLS Hard-Mount Washers \u2014 Available in 25, 33, 40, 55, and 70 lb capacities for different team sizes",
        "SLS Soft-Mount Washers \u2014 Available in 20, 30, 40, 60, 70, 80, 90, 130, and 255 lb capacities",
        "Ozone-infused water combined with high-speed 400 G-force extraction kills 99.9% of all pathogens",
        "Sensors prevent over-drying and over-chemicaling, reducing detergent and energy costs"
      ]
    },
    {
      title: "Pro-Series Drying Tumblers",
      items: [
        "Single-pocket tumblers: 30, 40, 60, 65, 85, 125, and 175 lb capacities",
        "Dual-pocket tumblers: 60 and 90 lb capacities for maximum throughput",
        "Programmable cycles, timed and auto-dry, moisture sensing, anti-wrinkle features",
        "Automatic lint screen reminders, extended tumble, and end-of-cycle alerts"
      ]
    },
    {
      title: "Disinfection Technology",
      items: [
        "Ozone combines with, breaks down, and diffuses organic particles (soil, mold, grease) containing disease-causing microbes",
        "400 G-force extraction removes excess water so mold and bacteria cannot form",
        "Reduces water, energy, and detergent usage compared to conventional commercial washers",
        "Meets NOCSAE recommendation for in-house helmet and pad cleaning"
      ]
    }
  ],
  keyBenefits: [
    { icon: ShieldCheck, title: "99.9% Pathogen Kill", description: "Ozone-infused washing eliminates 99.9% of MRSA, COVID-19, hepatitis, and other disease-causing pathogens. Protects athletes during workouts, practices, and game day." },
    { icon: Trophy, title: "Brand Presentation", description: "Clean, bright uniforms represent your program's brand. Commercial processing eliminates dingy gray uniforms and keeps colors vibrant season after season." },
    { icon: Gauge, title: "400 G-Force Extract", description: "Ultra-high-speed extraction removes excess water so mold, bacteria, and odors cannot form in stored gear. Dramatically reduces drying time and energy costs." },
    { icon: DollarSign, title: "Cost Savings", description: "Reduces water, energy, and detergent usage. Sensors prevent over-drying and over-chemicaling. Extends gear life, reducing annual replacement budgets." },
    { icon: Zap, title: "Versatile Sizing", description: "From a 20 lb unit for a small high school to a 255 lb machine for a Division I program. Equipment scales to match your team's size and sport requirements." },
    { icon: Shield, title: "Gear Protection", description: "Pro-Series tumblers are designed to prevent the wear and tear that conventional dryers cause. Programmable cycles, moisture sensing, and gentle tumble protect expensive athletic equipment." }
  ],
  whyOPL: [
    "NOCSAE recommends in-house helmet and pad cleaning to curb disease spread \u2014 SLS equipment is purpose-built for this",
    "Ozone-infused water kills 99.9% of MRSA, COVID-19, hepatitis and other pathogens without harsh chemicals",
    "400 G-force extraction prevents mold and bacteria formation in stored equipment",
    "Pro-Series tumblers prevent gear wear and tear that costs athletic programs thousands annually",
    "Available in capacities from 20 lb to 255 lb to match any team size",
    "Sensors prevent over-drying and reduce chemical and energy costs",
    "AAdvantage offers financing as low as 4.99% for up to 36 months"
  ],
  faqItems: [
    { question: "What makes Sports Laundry Systems different from regular commercial washers?", answer: "SLS machines use ozone-infused water combined with 400 G-force extraction specifically designed for athletic gear. Regular commercial washers may clean soiled uniforms but don't focus on killing germs. Ozone breaks down organic particles containing disease-causing microbes, achieving 99.9% pathogen elimination. Sensors prevent over-drying and chemical damage to expensive equipment." },
    { question: "What sizes are available for athletic programs?", answer: "Hard-mount washers: 25, 33, 40, 55, and 70 lb. Soft-mount washers: 20, 30, 40, 60, 70, 80, 90, 130, and 255 lb. Pro-Series drying tumblers: 30 to 175 lb single-pocket and 60\u201390 lb dual-pocket. A high school football program typically needs a 40\u201360 lb setup; a D1 program may need 130\u2013255 lb machines." },
    { question: "Does ozone laundry really prevent MRSA?", answer: "Yes. Ozone is proven to kill 99.9% of all pathogens including MRSA. The ozone combines with water to break down and diffuse organic particles (soil, mold, grease) that harbor disease-causing microbes. The 400 G-force extraction then removes excess water so remaining bacteria cannot multiply. Multiple studies and NOCSAE guidelines support in-house ozone washing." }
  ],
  seoKeywords: ["sports laundry equipment", "athletic laundry systems", "sports laundry systems SLS", "team uniform washer", "MRSA prevention laundry", "ozone athletic laundry", "college sports laundry", "NOCSAE laundry equipment"]
};

export const RV_CONFIG: OPLIndustryConfig = {
  title: "Campgrounds & RV Parks",
  slug: "rv-park-laundry-equipment",
  icon: Tent,
  heroTitle: "Commercial Laundry Equipment",
  heroSubtitle: "for Campgrounds, RV Parks & Marinas",
  description: "Campgrounds, RV parks, and marinas use commercial laundry equipment to provide essential amenities for guests while generating additional revenue. Dexter T-Series vended equipment supports coin, card, and mobile payment options with networking capabilities for easy multi-site management. SEI soft-mount washers allow for simple installation, high-speed extract, and superior programmability for guest use.",
  dailyVolume: "100\u20131,000 lbs/day",
  typicalInvestment: "$20,000\u2013$120,000",
  roiTimeline: "12\u201318 months",
  savingsVsOutsource: "Revenue generator",
  color: "from-emerald-600 to-teal-600",
  equipmentNeeds: [
    {
      title: "Vended Washers",
      items: [
        "Dexter T-Series Vended Washers \u2014 Coin drops, programmable coin drops, integrated card systems, mobile payment ready",
        "Variable frequency drives minimize energy peaks and reduce power consumption",
        "Emergency Stop Button for guest safety",
        "Infrared communications and Plus Cycle marketing tools"
      ]
    },
    {
      title: "Vended Dryers",
      items: [
        "Dexter T-Series Vended Dryers \u2014 30lb, 30lb stack, 50lb stack, 50lb, and 80lb capacities",
        "Fully perforated drums with optimal B.T.U. content for maximum efficiency",
        "Stainless steel doors with full-view glass and easy-grip handles",
        "Dual voltage motors for easy installation in various park configurations"
      ]
    },
    {
      title: "Payment & Management",
      items: [
        "Factory-prepped for compatibility with major card systems",
        "Mobile payment integration for modern guest expectations",
        "DexterLive networking \u2014 Program multiple machines, monitor status, export audit data",
        "Real-time cycle status monitoring for camp store or office management"
      ]
    }
  ],
  keyBenefits: [
    { icon: DollarSign, title: "Revenue Stream", description: "Guest laundry facilities generate consistent revenue from campers and RV guests. Premium wash cycles (Plus Cycle) increase per-use revenue." },
    { icon: ThumbsUp, title: "Guest Amenity", description: "Laundry facilities are a top-rated amenity for RV parks and campgrounds. Quality equipment drives positive reviews and repeat bookings." },
    { icon: Zap, title: "Easy Installation", description: "SEI soft-mount washers require no special foundation. Single gas, electrical, and exhaust connections simplify installation. Dual voltage motors accommodate various park electrical systems." },
    { icon: Globe, title: "Multi-Site Management", description: "DexterLive networking enables management of laundry facilities across multiple campground locations from a single dashboard." },
    { icon: Shield, title: "Durable Construction", description: "Heavy-duty bearing housings, welded steel frames, corrosion-resistant paint. Built to withstand outdoor-adjacent installations and seasonal temperature variations." },
    { icon: Clock, title: "Low Maintenance", description: "Extra-large lint screens, electronic spark ignition, programmable controls. Designed for minimal staff intervention in campground environments." }
  ],
  whyOPL: [
    "Guest laundry is consistently rated a top amenity for RV parks and campgrounds",
    "Revenue-generating equipment pays for itself through guest vend pricing",
    "Modern payment options (coin, card, mobile) meet diverse guest expectations",
    "DexterLive networking enables remote monitoring and multi-site management",
    "AAdvantage's RightRoute program installs equipment with no capital outlay \u2014 revenue sharing model",
    "Soft-mount washers simplify installation in existing park buildings",
    "Plus Cycle marketing tools increase per-use revenue"
  ],
  faqItems: [
    { question: "What is AAdvantage's RightRoute program?", answer: "RightRoute allows AAdvantage to install new coin/card operated equipment at your campground or RV park with no capital outlay and no service costs. AAdvantage maintains ownership and handles all repairs. Revenue is split between you and AAdvantage. You get lower utility bills, improved guest satisfaction, and guaranteed revenue with zero upfront investment." },
    { question: "What payment options can RV park guests use?", answer: "Dexter T-Series vended equipment is factory-prepped for coin drops, programmable coin drops, integrated card systems, and mobile payment. Guests can pay with quarters, laundry cards, or their smartphones \u2014 no need to carry coins." },
    { question: "How many washers and dryers does an RV park need?", answer: "For small parks (under 50 sites): 2\u20133 washer/dryer pairs. Medium parks (50\u2013150 sites): 3\u20136 pairs. Large resorts (150+ sites): 6\u201310+ pairs. AAdvantage will assess your site count, occupancy rates, and seasonal patterns to recommend the right setup." }
  ],
  seoKeywords: ["RV park laundry equipment", "campground washer dryer", "RV park vended laundry", "campground laundry amenity", "marina laundry equipment", "campground coin laundry"]
};

export const RESTAURANT_CONFIG: OPLIndustryConfig = {
  title: "Restaurants & Food Service",
  slug: "restaurant-laundry-equipment",
  icon: UtensilsCrossed,
  heroTitle: "Commercial Laundry Equipment",
  heroSubtitle: "for Restaurants & Food Service",
  description: "Restaurants and food service operations process tablecloths, napkins, chef uniforms, aprons, and kitchen towels daily. Outsourced linen service costs add up fast \u2014 a mid-size restaurant can spend $15,000\u2013$30,000 annually on linen rental. On-premise laundry equipment from Dexter and Continental Girbau eliminates these recurring costs while giving you full control over quality, schedule, and health department compliance.",
  dailyVolume: "50\u2013800 lbs/day",
  typicalInvestment: "$15,000\u2013$80,000",
  roiTimeline: "8\u201314 months",
  savingsVsOutsource: "55\u201375% savings",
  color: "from-yellow-600 to-amber-600",
  equipmentNeeds: [
    {
      title: "Restaurant-Ready Washers",
      items: [
        "Dexter T-300 Express (20 lb) \u2014 Compact for single-location restaurants, handles tablecloths, napkins, and uniforms",
        "Dexter T-400 Express (25 lb) \u2014 For higher-volume restaurants and catering operations",
        "Continental E-Series 20\u201330 lb \u2014 Soft-mount, no special foundation, high-speed extraction",
        "Automatic chemical injection for grease, food stain, and sanitizer cycles"
      ]
    },
    {
      title: "Efficient Dryers",
      items: [
        "Dexter Express Stack Dryers \u2014 Space-saving for restaurant utility areas",
        "Dexter T80 Express \u2014 Moisture detection, anti-wrinkle for crisp tablecloths",
        "Continental Pro-Series II \u2014 Fast drying times for quick turnaround between services"
      ]
    },
    {
      title: "Health & Safety",
      items: [
        "Programmable high-temperature cycles meet health department standards",
        "Automatic chemical injection ensures consistent sanitization of food-contact linens",
        "DexterLive monitoring tracks wash completion for health code documentation"
      ]
    }
  ],
  keyBenefits: [
    { icon: DollarSign, title: "Eliminate Linen Service", description: "A mid-size restaurant spending $15,000\u2013$30,000/year on linen rental can reduce costs 55\u201375% with on-premise equipment. Most restaurants see ROI in 8\u201314 months." },
    { icon: ShieldCheck, title: "Health Code Ready", description: "Programmable high-temperature wash cycles and automatic chemical injection meet health department sanitization requirements for food-contact linens." },
    { icon: Clock, title: "Same-Day Turnaround", description: "Process tablecloths, napkins, and uniforms between lunch and dinner service. No more waiting for weekly linen delivery or dealing with shortages." },
    { icon: ThumbsUp, title: "Quality Control", description: "Control starch levels, softness, and cleanliness standards. No more complaints about scratchy napkins or stained tablecloths from third-party services." },
    { icon: Zap, title: "Compact Footprint", description: "Dexter T-450 SWD stack washer/dryer fits in a utility closet. Process commercial volumes without dedicating significant floor space." },
    { icon: Wrench, title: "Grease & Stain Removal", description: "Commercial wash action and automatic chemical injection handle restaurant-grade grease, food stains, and cooking oil that destroy residential machines." }
  ],
  whyOPL: [
    "Eliminate $15,000\u2013$30,000+ annual linen service costs for mid-size restaurants",
    "Process tablecloths and napkins between service periods for same-day availability",
    "Health department compliant wash cycles with documented sanitization",
    "Full control over starch, softness, and quality standards",
    "Commercial wash action handles grease, food stains, and cooking oil",
    "Compact stack units fit in existing utility closets without renovation",
    "Financing available \u2014 monthly payments often less than monthly linen rental"
  ],
  faqItems: [
    { question: "How much do restaurants spend on linen service?", answer: "A mid-size restaurant typically spends $15,000\u2013$30,000 annually on outsourced linen rental. Upscale restaurants with tablecloths, cloth napkins, and staff uniforms can spend $40,000\u2013$60,000+. On-premise equipment reduces per-item costs by 55\u201375%, and monthly financing payments are often less than monthly linen rental fees." },
    { question: "Can restaurant equipment handle grease stains?", answer: "Yes. Commercial Dexter and Continental Girbau washers with automatic chemical injection are specifically designed for heavy grease and food stain removal. Programmable cycles allow you to create specific programs for tablecloths, kitchen towels (heavy grease), chef whites, and delicate napkins." },
    { question: "What about health department requirements?", answer: "Commercial equipment provides programmable high-temperature wash cycles that meet health department sanitization standards for food-contact linens. Automatic chemical injection ensures consistent sanitizer concentrations. DexterLive monitoring can provide documentation of wash completion for health code compliance." }
  ],
  seoKeywords: ["restaurant laundry equipment", "food service commercial washer", "restaurant linen washer", "commercial kitchen laundry", "restaurant OPL equipment", "food service laundry solutions"]
};

export const APARTMENT_CONFIG: OPLIndustryConfig = {
  title: "Apartments & Multi-Housing",
  slug: "apartment-laundry-equipment",
  icon: Home,
  heroTitle: "Revenue-Generating Laundry Equipment",
  heroSubtitle: "for Apartments & Multi-Housing",
  description: "Revenue-generating common-area laundry rooms for apartment complexes, condominiums, senior living communities, and student housing. Dexter and Maytag vended equipment with card-operated and mobile-pay systems creates a passive income stream while improving tenant satisfaction and retention. AAdvantage's RightRoute program can even install equipment with zero capital outlay through a revenue-sharing model.",
  dailyVolume: "Tenant self-service",
  typicalInvestment: "$0\u2013$150,000",
  roiTimeline: "Immediate (RightRoute) or 12\u201318 months",
  savingsVsOutsource: "Passive revenue",
  color: "from-violet-600 to-purple-600",
  equipmentNeeds: [
    {
      title: "Vended Washers",
      items: [
        "Dexter T-Series \u2014 Coin, card, and mobile payment, variable frequency drives, emergency stop button",
        "Maytag MAT Series \u2014 Compact (2.7\u20133.1 cu ft), durable, energy-efficient, flexible payment options",
        "Whirlpool CAE/CHW Series \u2014 High-efficiency, automatic load balancing, programmable controls",
        "Factory-prepped for major card systems and mobile payment integration"
      ]
    },
    {
      title: "Vended Dryers",
      items: [
        "Dexter Express Stack Dryers \u2014 Maximize drying capacity in minimal floor space",
        "Maytag Vended Dryers \u2014 Reliable, simple controls, excellent for tenant use",
        "Whirlpool CED/CGD Series (7.4 cu ft) \u2014 Gas or electric options, automatic dryness control",
        "Stack washer/dryer combos (Whirlpool CSP) for ultra-compact laundry rooms"
      ]
    },
    {
      title: "Revenue Management",
      items: [
        "DexterLive networking \u2014 Remote monitoring, usage reports, audit data export across all properties",
        "Plus Cycle marketing tools \u2014 Premium wash options increase per-use revenue",
        "Real-time cycle status monitoring for property management",
        "AAdvantage RightRoute program \u2014 Zero capital outlay, revenue sharing, no service costs"
      ]
    }
  ],
  keyBenefits: [
    { icon: DollarSign, title: "Passive Revenue", description: "Common-area laundry generates consistent monthly revenue with minimal management. Premium cycles and modern payment options increase per-use revenue." },
    { icon: Users, title: "Tenant Retention", description: "Quality laundry amenities are among the top factors in tenant satisfaction surveys. Modern, reliable equipment reduces complaints and improves lease renewal rates." },
    { icon: Globe, title: "Multi-Property Management", description: "DexterLive networking enables property managers to monitor all laundry rooms across all properties from a single dashboard. Track usage, revenue, and maintenance needs remotely." },
    { icon: ThumbsUp, title: "Zero Capital Option", description: "AAdvantage's RightRoute program installs and maintains equipment with no capital outlay. Revenue is shared, and all service and maintenance are included." },
    { icon: Zap, title: "Modern Payment", description: "Coin, card, and mobile payment options meet tenant expectations. No more coin-only frustrations that drive negative reviews." },
    { icon: Shield, title: "Durable for Tenants", description: "Commercial-grade equipment withstands heavy tenant use. Dexter's 10-year warranty and Maytag's commercial-grade build ensure years of trouble-free operation." }
  ],
  whyOPL: [
    "Laundry rooms generate passive monthly revenue with minimal property management involvement",
    "AAdvantage's RightRoute program provides equipment, installation, and maintenance with zero capital outlay",
    "Modern payment options (coin, card, mobile) eliminate tenant complaints about coin-only machines",
    "DexterLive enables multi-property management from a single dashboard",
    "Quality laundry amenities improve tenant satisfaction scores and lease renewal rates",
    "Revenue-sharing through RightRoute lowers water and utility bills while providing equipment at no cost",
    "Stack units and compact configurations maximize capacity in small common-area laundry rooms"
  ],
  faqItems: [
    { question: "What is the RightRoute program?", answer: "AAdvantage's RightRoute installs new coin/card operated laundry equipment in your apartment common areas with no capital outlay and no service costs. AAdvantage maintains ownership and handles all repairs and maintenance. Revenue from tenant use is split between the property and AAdvantage. You get lower utility bills, improved tenant satisfaction, and guaranteed revenue with zero upfront investment." },
    { question: "How many machines does an apartment complex need?", answer: "General guideline: 1 washer/dryer pair per 10\u201315 units. A 50-unit complex typically needs 3\u20135 washer/dryer pairs. A 200-unit complex may need 12\u201318 machines. AAdvantage will assess your unit count, demographics, and available space to recommend the optimal setup." },
    { question: "What payment systems work best for apartments?", answer: "Modern tenants expect card and mobile payment options. Dexter T-Series equipment is factory-prepped for coin drops, programmable coin drops, integrated card systems, and mobile payment. Most property managers are transitioning to card/mobile-only to reduce coin collection and vandalism." }
  ],
  seoKeywords: ["apartment laundry equipment", "multi-housing laundry", "apartment vended laundry", "property management laundry", "tenant laundry equipment", "apartment coin laundry", "senior living laundry"]
};

export const ALL_OPL_CONFIGS = [
  HOTEL_CONFIG,
  MOTEL_CONFIG,
  HEALTHCARE_CONFIG,
  SCHOOL_CONFIG,
  CORRECTIONAL_CONFIG,
  FIRE_CONFIG,
  MILITARY_CONFIG,
  VET_CONFIG,
  SPA_CONFIG,
  SPORTS_CONFIG,
  RV_CONFIG,
  RESTAURANT_CONFIG,
  APARTMENT_CONFIG,
];
