import { useState, useMemo } from "react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { ArrowRight, Ruler, Building2, DollarSign, TrendingUp, Users, Star, CheckCircle2, BookOpen, Shield, MapPin, Wrench, BarChart3, FileText, Megaphone, Flame, Scale, Receipt, Search, Globe } from "lucide-react";
import { LazyImage } from "@/components/LazyImage";

import imgSmallNeighborhood from "@assets/image_1771825088436.png";
import imgStarter from "@assets/image_1771825065117.png";
import imgStandard from "@assets/image_1771825129128.png";
import imgMidSize from "@assets/image_1771825119967.png";
import imgFullService from "@assets/image_1771825206562.png";
import imgLarge from "@assets/image_1771825097710.png";
import imgEnterprise from "@assets/image_1771825108978.png";
import imgFlagship from "@assets/image_1771825172331.png";
import imgSuperCenter from "@assets/image_1771825192446.png";
import imgMega from "@assets/image_1771825076681.png";

const SIZE_GUIDES = [
  {
    title: "Under 1,500 sq ft",
    slug: "under-1500-sq-ft-laundromat-startup-guide",
    subtitle: "Small Neighborhood Laundromat",
    cost: "$200K\u2013$400K",
    machines: "12\u201318 machines",
    image: imgSmallNeighborhood,
    highlight: "Lowest startup cost",
  },
  {
    title: "1,500 sq ft",
    slug: "1500-sq-ft-laundromat-startup-guide",
    subtitle: "Starter Laundromat",
    cost: "$250K\u2013$500K",
    machines: "18\u201324 machines",
    image: imgStarter,
    highlight: "Most popular starter size",
  },
  {
    title: "2,000 sq ft",
    slug: "2000-sq-ft-laundromat-startup-guide",
    subtitle: "Standard Laundromat",
    cost: "$280K\u2013$580K",
    machines: "22\u201330 machines",
    image: imgStandard,
    highlight: "Best value per sq ft",
  },
  {
    title: "2,500 sq ft",
    slug: "2500-sq-ft-laundromat-startup-guide",
    subtitle: "Mid-Size Laundromat",
    cost: "$350K\u2013$700K",
    machines: "28\u201338 machines",
    image: imgMidSize,
    highlight: null,
  },
  {
    title: "3,000 sq ft",
    slug: "3000-sq-ft-laundromat-startup-guide",
    subtitle: "Full-Service Laundromat",
    cost: "$450K\u2013$850K",
    machines: "34\u201346 machines",
    image: imgFullService,
    highlight: "Sweet spot for ROI",
  },
  {
    title: "4,000 sq ft",
    slug: "4000-sq-ft-laundromat-startup-guide",
    subtitle: "Large Laundromat",
    cost: "$550K\u2013$1.1M",
    machines: "42\u201358 machines",
    image: imgLarge,
    highlight: null,
  },
  {
    title: "5,000 sq ft",
    slug: "5000-sq-ft-laundromat-startup-guide",
    subtitle: "Enterprise Laundromat",
    cost: "$750K\u2013$1.5M",
    machines: "50\u201370 machines",
    image: imgEnterprise,
    highlight: null,
  },
  {
    title: "6,000 sq ft",
    slug: "6000-sq-ft-laundromat-startup-guide",
    subtitle: "Flagship Laundromat",
    cost: "$900K\u2013$1.8M",
    machines: "60\u201380 machines",
    image: imgFlagship,
    highlight: null,
  },
  {
    title: "10,000 sq ft",
    slug: "10000-sq-ft-laundromat-startup-guide",
    subtitle: "Super-Center Laundromat",
    cost: "$1.5M\u2013$3M",
    machines: "90\u2013130 machines",
    image: imgSuperCenter,
    highlight: "Highest revenue potential",
  },
  {
    title: "15,000+ sq ft",
    slug: "15000-sq-ft-laundromat-startup-guide",
    subtitle: "Mega Laundromat",
    cost: "$1.8M\u2013$4M",
    machines: "120\u2013200+ machines",
    image: imgMega,
    highlight: "Franchise-level operation",
  },
];

const PILLAR_GUIDES = [
  {
    title: "How Much Does It Cost to Start a Laundromat?",
    slug: "laundromat-startup-costs-complete-guide-2026",
    description: "Complete 2026 cost breakdown: equipment, build-out, permits, and working capital",
    icon: DollarSign,
    tag: "Most Popular",
  },
  {
    title: "Is a Laundromat a Good Investment?",
    slug: "is-a-laundromat-a-good-investment-2026",
    description: "Expert ROI analysis with real numbers, risk factors, and market outlook",
    icon: TrendingUp,
    tag: null,
  },
  {
    title: "How Much Do Laundromat Owners Make?",
    slug: "how-much-do-laundromat-owners-make-2026",
    description: "2026 income and salary data by store size, location, and business model",
    icon: BarChart3,
    tag: null,
  },
  {
    title: "Laundromat Financing & Loans Guide",
    slug: "laundromat-financing-loans-guide-2026",
    description: "SBA 7(a), equipment financing, seller financing, and alternative funding",
    icon: FileText,
    tag: null,
  },
  {
    title: "Due Diligence: Complete Buyer's Checklist",
    slug: "laundromat-due-diligence-checklist-2026",
    description: "Financial review, equipment inspection, lease analysis, and red flags",
    icon: CheckCircle2,
    tag: null,
  },
  {
    title: "15 Proven Marketing Strategies",
    slug: "laundromat-marketing-strategies-2026",
    description: "Google Business Profile, local SEO, loyalty programs, and community outreach",
    icon: Megaphone,
    tag: null,
  },
  {
    title: "Water Heating Systems: Gas vs Electric vs Solar",
    slug: "commercial-laundry-water-heating-guide-2026",
    description: "BTU calculations, energy costs, and ROI on efficiency upgrades",
    icon: Flame,
    tag: null,
  },
  {
    title: "Lease Negotiation: What Every Owner Must Know",
    slug: "laundromat-lease-negotiation-guide-2026",
    description: "NNN vs gross leases, key clauses, rent ratios, and negotiation tactics",
    icon: Scale,
    tag: null,
  },
  {
    title: "Insurance: Complete Coverage Guide",
    slug: "laundromat-insurance-guide-2026",
    description: "General liability, property, workers comp, and cost breakdown by store size",
    icon: Shield,
    tag: null,
  },
  {
    title: "Complete Equipment Guide 2026",
    slug: "laundromat-equipment-guide-2026",
    description: "Washers, dryers, brand comparisons, costs by store size, and ROI timelines",
    icon: Wrench,
    tag: "New",
  },
  {
    title: "Financing: Every Option Explained",
    slug: "laundromat-financing-complete-guide-2026",
    description: "SBA 7(a), SBA 504, equipment financing, seller financing, and ROBS",
    icon: Receipt,
    tag: "New",
  },
  {
    title: "Valuation Methods: 5 Proven Approaches",
    slug: "laundromat-valuation-methods-2026",
    description: "Cap rate, SDE multiples, DCF, asset-based, and market comps with real examples",
    icon: BarChart3,
    tag: "New",
  },
  {
    title: "Operations & Management Playbook",
    slug: "laundromat-operations-management-guide-2026",
    description: "Attended vs unattended models, staffing, revenue optimization, and tech stack",
    icon: Building2,
    tag: "New",
  },
  {
    title: "Wash-Dry-Fold: Complete Startup Guide",
    slug: "wash-dry-fold-service-guide-2026",
    description: "Pricing models, equipment, workflow, marketing, and pickup-delivery expansion",
    icon: Star,
    tag: "New",
  },
];

const hubSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "name": "Laundromat Startup Guides by Size \u2014 Complete 2026 Equipment & Cost Breakdown",
  "description": "Find the perfect laundromat size for your budget. Complete 2026 startup guides from under 1,500 sq ft to 15,000+ sq ft with Dexter equipment recommendations, layouts, costs, and ROI projections from AAdvantage Laundry Systems.",
  "url": "https://washbizhub.com/laundromat-startup-guides",
  "publisher": {
    "@type": "Organization",
    "name": "WashBizHub",
    "url": "https://washbizhub.com"
  },
  "author": {
    "@type": "Person",
    "name": "Nick Kremers",
    "jobTitle": "WashBizHub Founder & Laundromat Industry Expert",
    "url": "https://washbizhub.com/our-partnership"
  },
  "mainEntity": {
    "@type": "ItemList",
    "itemListElement": [
      ...SIZE_GUIDES.map((guide, i) => ({
        "@type": "ListItem",
        "position": i + 1,
        "name": `${guide.title} Laundromat Startup Guide 2026`,
        "url": `https://washbizhub.com/blog/${guide.slug}`
      })),
      ...PILLAR_GUIDES.map((guide, i) => ({
        "@type": "ListItem",
        "position": SIZE_GUIDES.length + i + 1,
        "name": guide.title,
        "url": `https://washbizhub.com/blog/${guide.slug}`
      })),
    ]
  }
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What size laundromat is most profitable?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "A 3,000\u20135,000 sq ft laundromat typically offers the best ROI, balancing equipment capacity with manageable overhead. However, profitability depends on location demographics, competition, and equipment efficiency. Use our CLEANBI Score to analyze any location before investing."
      }
    },
    {
      "@type": "Question",
      "name": "How much does it cost to start a laundromat?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Startup costs range from $200K\u2013$400K for a small under-1,500 sq ft location to $1.8M\u2013$4M for a 15,000+ sq ft mega laundromat. The biggest cost factors are equipment (40\u201360% of budget), build-out, and lease deposits. AAdvantage Laundry Systems offers competitive Dexter equipment packages for every size."
      }
    },
    {
      "@type": "Question",
      "name": "What equipment do I need for a new laundromat?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Every laundromat needs a mix of top-load and front-load washers, stack dryers, and commercial water heating systems. Dexter Laundry equipment is the industry standard for reliability and efficiency. Contact AAdvantage Laundry Systems for a custom equipment package tailored to your space and budget."
      }
    },
    {
      "@type": "Question",
      "name": "What is the average ROI for a laundromat?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Well-run laundromats typically generate 20\u201335% annual cash-on-cash returns. ROI depends on location quality, equipment efficiency, pricing strategy, and ancillary services like wash-dry-fold. Our size guides include detailed financial projections for each laundromat size category."
      }
    }
  ]
};

const CITY_GUIDES = [
  { city: "New York City", state: "NY", slug: "how-to-start-laundromat-new-york-city-2026", region: "Northeast", population: "8.3M", startupCost: "$450K-$1.2M", avgLease: "$25-$50/sqft" },
  { city: "Los Angeles", state: "CA", slug: "how-to-start-laundromat-los-angeles-california-2026", region: "West", population: "3.9M", startupCost: "$400K-$950K", avgLease: "$22-$42/sqft" },
  { city: "Chicago", state: "IL", slug: "how-to-start-laundromat-chicago-illinois-2026", region: "Midwest", population: "2.7M", startupCost: "$350K-$850K", avgLease: "$16-$32/sqft" },
  { city: "Houston", state: "TX", slug: "how-to-start-laundromat-houston-texas-2026", region: "South", population: "2.3M", startupCost: "$300K-$750K", avgLease: "$12-$24/sqft" },
  { city: "Phoenix", state: "AZ", slug: "how-to-start-laundromat-phoenix-arizona-2026", region: "Southwest", population: "1.6M", startupCost: "$280K-$700K", avgLease: "$14-$26/sqft" },
  { city: "Philadelphia", state: "PA", slug: "how-to-start-laundromat-philadelphia-pennsylvania-2026", region: "Northeast", population: "1.6M", startupCost: "$350K-$850K", avgLease: "$14-$28/sqft" },
  { city: "San Antonio", state: "TX", slug: "how-to-start-laundromat-san-antonio-texas-2026", region: "South", population: "1.5M", startupCost: "$275K-$630K", avgLease: "$8-$18/sqft" },
  { city: "San Diego", state: "CA", slug: "how-to-start-laundromat-san-diego-california-2026", region: "West", population: "1.4M", startupCost: "$375K-$900K", avgLease: "$20-$38/sqft" },
  { city: "Dallas", state: "TX", slug: "how-to-start-laundromat-dallas-texas-2026", region: "South", population: "1.3M", startupCost: "$300K-$750K", avgLease: "$14-$28/sqft" },
  { city: "San Jose", state: "CA", slug: "how-to-start-laundromat-san-jose-california-2026", region: "West", population: "1.0M", startupCost: "$400K-$1M", avgLease: "$24-$45/sqft" },
  { city: "Austin", state: "TX", slug: "how-to-start-laundromat-austin-texas-2026", region: "South", population: "1.0M", startupCost: "$300K-$750K", avgLease: "$16-$30/sqft" },
  { city: "Jacksonville", state: "FL", slug: "how-to-start-laundromat-jacksonville-florida-2026", region: "South", population: "950K", startupCost: "$275K-$650K", avgLease: "$12-$22/sqft" },
  { city: "Fort Worth", state: "TX", slug: "how-to-start-laundromat-fort-worth-texas-2026", region: "South", population: "935K", startupCost: "$280K-$680K", avgLease: "$12-$24/sqft" },
  { city: "Columbus", state: "OH", slug: "how-to-start-laundromat-columbus-ohio-2026", region: "Midwest", population: "905K", startupCost: "$275K-$650K", avgLease: "$12-$22/sqft" },
  { city: "Charlotte", state: "NC", slug: "how-to-start-laundromat-charlotte-north-carolina-2026", region: "South", population: "875K", startupCost: "$300K-$700K", avgLease: "$14-$26/sqft" },
  { city: "Indianapolis", state: "IN", slug: "how-to-start-laundromat-indianapolis-indiana-2026", region: "Midwest", population: "870K", startupCost: "$260K-$620K", avgLease: "$10-$20/sqft" },
  { city: "San Francisco", state: "CA", slug: "how-to-start-laundromat-san-francisco-california-2026", region: "West", population: "808K", startupCost: "$500K-$1.3M", avgLease: "$30-$60/sqft" },
  { city: "Seattle", state: "WA", slug: "how-to-start-laundromat-seattle-washington-2026", region: "Pacific", population: "737K", startupCost: "$375K-$900K", avgLease: "$22-$40/sqft" },
  { city: "Denver", state: "CO", slug: "how-to-start-laundromat-denver-colorado-2026", region: "West", population: "713K", startupCost: "$325K-$800K", avgLease: "$16-$30/sqft" },
  { city: "Washington", state: "DC", slug: "how-to-start-laundromat-washington-dc-2026", region: "Northeast", population: "689K", startupCost: "$400K-$950K", avgLease: "$25-$45/sqft" },
  { city: "Nashville", state: "TN", slug: "how-to-start-laundromat-nashville-tennessee-2026", region: "South", population: "684K", startupCost: "$300K-$720K", avgLease: "$16-$28/sqft" },
  { city: "Oklahoma City", state: "OK", slug: "how-to-start-laundromat-oklahoma-city-oklahoma-2026", region: "South", population: "681K", startupCost: "$250K-$580K", avgLease: "$8-$16/sqft" },
  { city: "El Paso", state: "TX", slug: "how-to-start-laundromat-el-paso-texas-2026", region: "South", population: "6WashBizHub", startupCost: "$250K-$580K", avgLease: "$8-$16/sqft" },
  { city: "Las Vegas", state: "NV", slug: "how-to-start-laundromat-las-vegas-nevada-2026", region: "West", population: "641K", startupCost: "$300K-$720K", avgLease: "$14-$26/sqft" },
  { city: "Portland", state: "OR", slug: "how-to-start-laundromat-portland-oregon-2026", region: "Pacific", population: "635K", startupCost: "$350K-$850K", avgLease: "$18-$34/sqft" },
  { city: "Detroit", state: "MI", slug: "how-to-start-laundromat-detroit-michigan-2026", region: "Midwest", population: "633K", startupCost: "$250K-$600K", avgLease: "$8-$18/sqft" },
  { city: "Memphis", state: "TN", slug: "how-to-start-laundromat-memphis-tennessee-2026", region: "South", population: "628K", startupCost: "$240K-$560K", avgLease: "$8-$16/sqft" },
  { city: "Louisville", state: "KY", slug: "how-to-start-laundromat-louisville-kentucky-2026", region: "South", population: "625K", startupCost: "$260K-$620K", avgLease: "$10-$20/sqft" },
  { city: "Baltimore", state: "MD", slug: "how-to-start-laundromat-baltimore-maryland-2026", region: "Northeast", population: "576K", startupCost: "$325K-$780K", avgLease: "$14-$26/sqft" },
  { city: "Milwaukee", state: "WI", slug: "how-to-start-laundromat-milwaukee-wisconsin-2026", region: "Midwest", population: "563K", startupCost: "$275K-$650K", avgLease: "$10-$20/sqft" },
  { city: "Albuquerque", state: "NM", slug: "how-to-start-laundromat-albuquerque-new-mexico-2026", region: "Southwest", population: "560K", startupCost: "$250K-$580K", avgLease: "$10-$20/sqft" },
  { city: "Tucson", state: "AZ", slug: "how-to-start-laundromat-tucson-arizona-2026", region: "Southwest", population: "542K", startupCost: "$240K-$560K", avgLease: "$10-$20/sqft" },
  { city: "Raleigh", state: "NC", slug: "how-to-start-laundromat-raleigh-north-carolina-2026", region: "South", population: "467K", startupCost: "$300K-$700K", avgLease: "$14-$26/sqft" },
  { city: "Sacramento", state: "CA", slug: "how-to-start-laundromat-sacramento-california-2026", region: "West", population: "524K", startupCost: "$325K-$780K", avgLease: "$16-$30/sqft" },
  { city: "Kansas City", state: "MO", slug: "how-to-start-laundromat-kansas-city-missouri-2026", region: "Midwest", population: "508K", startupCost: "$260K-$620K", avgLease: "$10-$20/sqft" },
  { city: "Atlanta", state: "GA", slug: "how-to-start-laundromat-atlanta-georgia-2026", region: "South", population: "499K", startupCost: "$325K-$780K", avgLease: "$16-$30/sqft" },
  { city: "Omaha", state: "NE", slug: "how-to-start-laundromat-omaha-nebraska-2026", region: "Midwest", population: "486K", startupCost: "$250K-$580K", avgLease: "$10-$20/sqft" },
  { city: "Miami", state: "FL", slug: "how-to-start-laundromat-miami-florida-2026", region: "South", population: "442K", startupCost: "$375K-$900K", avgLease: "$22-$40/sqft" },
  { city: "Cleveland", state: "OH", slug: "how-to-start-laundromat-cleveland-ohio-2026", region: "Midwest", population: "362K", startupCost: "$250K-$580K", avgLease: "$8-$16/sqft" },
  { city: "Tampa", state: "FL", slug: "how-to-start-laundromat-tampa-florida-2026", region: "South", population: "384K", startupCost: "$300K-$720K", avgLease: "$14-$26/sqft" },
  { city: "Orlando", state: "FL", slug: "how-to-start-laundromat-orlando-florida-2026", region: "South", population: "307K", startupCost: "$300K-$700K", avgLease: "$14-$26/sqft" },
  { city: "St. Louis", state: "MO", slug: "how-to-start-laundromat-st-louis-missouri-2026", region: "Midwest", population: "293K", startupCost: "$260K-$620K", avgLease: "$10-$20/sqft" },
  { city: "Pittsburgh", state: "PA", slug: "how-to-start-laundromat-pittsburgh-pennsylvania-2026", region: "Northeast", population: "302K", startupCost: "$275K-$660K", avgLease: "$12-$22/sqft" },
  { city: "Cincinnati", state: "OH", slug: "how-to-start-laundromat-cincinnati-ohio-2026", region: "Midwest", population: "309K", startupCost: "$260K-$620K", avgLease: "$10-$20/sqft" },
  { city: "Minneapolis", state: "MN", slug: "how-to-start-laundromat-minneapolis-minnesota-2026", region: "Midwest", population: "429K", startupCost: "$300K-$720K", avgLease: "$14-$26/sqft" },
  { city: "Virginia Beach", state: "VA", slug: "how-to-start-laundromat-virginia-beach-virginia-2026", region: "South", population: "459K", startupCost: "$300K-$700K", avgLease: "$14-$24/sqft" },
  { city: "New Orleans", state: "LA", slug: "how-to-start-laundromat-new-orleans-louisiana-2026", region: "South", population: "369K", startupCost: "$300K-$720K", avgLease: "$12-$24/sqft" },
  { city: "Honolulu", state: "HI", slug: "how-to-start-laundromat-honolulu-hawaii-2026", region: "Pacific", population: "345K", startupCost: "$450K-$1.1M", avgLease: "$28-$50/sqft" },
  { city: "Salt Lake City", state: "UT", slug: "how-to-start-laundromat-salt-lake-city-utah-2026", region: "West", population: "200K", startupCost: "$280K-$660K", avgLease: "$14-$24/sqft" },
  { city: "Boise", state: "ID", slug: "how-to-start-laundromat-boise-idaho-2026", region: "West", population: "235K", startupCost: "$260K-$620K", avgLease: "$12-$22/sqft" },
];

const REGIONS = ["All", "South", "West", "Midwest", "Northeast", "Southwest", "Pacific"];

function CityGuidesHub() {
  const [selectedRegion, setSelectedRegion] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCities = useMemo(() => {
    return CITY_GUIDES.filter(c => {
      const matchesRegion = selectedRegion === "All" || c.region === selectedRegion;
      const matchesSearch = searchQuery === "" || 
        c.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.state.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesRegion && matchesSearch;
    });
  }, [selectedRegion, searchQuery]);

  const regionCounts = useMemo(() => {
    const counts: Record<string, number> = { All: CITY_GUIDES.length };
    CITY_GUIDES.forEach(c => { counts[c.region] = (counts[c.region] || 0) + 1; });
    return counts;
  }, []);

  return (
    <section className="max-w-6xl mx-auto px-4 pb-16" data-testid="section-city-guides-hub">
      <div className="text-center mb-8">
        <Badge variant="outline" className="mb-3 border-[#d4af37]/40 text-[#d4af37]" data-testid="badge-city-guides">
          <Globe className="w-3 h-3 mr-1" /> 50 City Guides
        </Badge>
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">City-by-City Startup Guides</h2>
        <p className="text-white/50 text-sm max-w-2xl mx-auto">
          10,000+ word deep-dive guides for every major US market. Real zoning codes, utility rates, neighborhood strategy, startup costs, and equipment recommendations.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-3 mb-6">
        <div className="relative flex-1 w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <input
            type="text"
            placeholder="Search cities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-md pl-9 pr-4 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#d4af37]/50"
            data-testid="input-city-search"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {REGIONS.map(r => (
            <button
              key={r}
              onClick={() => setSelectedRegion(r)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                selectedRegion === r
                  ? "bg-[#d4af37] text-[#09152B]"
                  : "bg-white/5 text-white/60 hover:bg-white/10"
              }`}
              data-testid={`button-region-${r.toLowerCase().replace(/\s/g, '-')}`}
            >
              {r} ({regionCounts[r] || 0})
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm" data-testid="table-city-guides">
          <thead>
            <tr className="border-b border-white/10">
              <th className="text-left py-3 px-3 text-white/50 font-medium">City</th>
              <th className="text-left py-3 px-3 text-white/50 font-medium hidden sm:table-cell">Population</th>
              <th className="text-left py-3 px-3 text-white/50 font-medium">Startup Cost</th>
              <th className="text-left py-3 px-3 text-white/50 font-medium hidden md:table-cell">Avg Lease</th>
              <th className="text-left py-3 px-3 text-white/50 font-medium hidden md:table-cell">Region</th>
              <th className="text-right py-3 px-3 text-white/50 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {filteredCities.map((guide) => (
              <tr key={guide.slug} className="border-b border-white/5 hover:bg-white/5 transition-colors group">
                <td className="py-3 px-3">
                  <Link href={`/blog/${guide.slug}`}>
                    <span className="text-white font-medium group-hover:text-[#d4af37] transition-colors cursor-pointer" data-testid={`link-city-${guide.slug}`}>
                      <MapPin className="w-3 h-3 inline mr-1.5 text-[#d4af37]" />
                      {guide.city}, {guide.state}
                    </span>
                  </Link>
                </td>
                <td className="py-3 px-3 text-white/60 hidden sm:table-cell">{guide.population}</td>
                <td className="py-3 px-3 text-white/60">{guide.startupCost}</td>
                <td className="py-3 px-3 text-white/60 hidden md:table-cell">{guide.avgLease}</td>
                <td className="py-3 px-3 hidden md:table-cell">
                  <Badge variant="outline" className="text-xs border-white/20 text-white/50 no-default-hover-elevate no-default-active-elevate">
                    {guide.region}
                  </Badge>
                </td>
                <td className="py-3 px-3 text-right">
                  <Link href={`/blog/${guide.slug}`}>
                    <span className="text-[#d4af37] text-xs font-medium cursor-pointer hover:underline flex items-center justify-end gap-1">
                      Read <ArrowRight className="w-3 h-3" />
                    </span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredCities.length === 0 && (
        <div className="text-center py-8 text-white/40 text-sm">No cities found matching your search.</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 mb-6">
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-[#d4af37]">50</div>
            <div className="text-xs text-white/50">City Guides</div>
          </CardContent>
        </Card>
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-[#d4af37]">500K+</div>
            <div className="text-xs text-white/50">Words of Research</div>
          </CardContent>
        </Card>
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-[#d4af37]">6</div>
            <div className="text-xs text-white/50">US Regions Covered</div>
          </CardContent>
        </Card>
      </div>

      <div className="text-center">
        <Link href="/blog?tag=city-guide">
          <Button variant="outline" className="border-[#d4af37]/40 text-[#d4af37]" data-testid="button-browse-all-city-guides">
            Browse All City Guides on Blog <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
      </div>
    </section>
  );
}

export default function SizeGuidesHub() {
  return (
    <>
      <SEO
        title="Laundromat Startup Guides by Store Size"
        description="Equipment lists, costs, and ROI projections for every laundromat size. From 1,000 sq ft neighborhood shops to 5,000+ sq ft mega stores."
        keywords={["laundromat startup guide", "laundromat equipment", "Dexter laundry", "how much does a laundromat cost", "laundromat ROI", "laundromat business plan", "laundromat size guide", "coin laundry startup", "AAdvantage Laundry Systems", "commercial laundry equipment"]}
        canonicalUrl="https://washbizhub.com/laundromat-startup-guides"
        ogType="website"
        structuredData={[hubSchema, faqSchema]}
      />

      <div className="min-h-screen bg-gradient-to-br from-[#09152B] via-[#0d1f3c] to-[#09152B]">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-16 md:py-24">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#d4af37]/10 via-transparent to-transparent" />
          <div className="max-w-6xl mx-auto px-4 relative z-10">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 border-[#d4af37]/40 text-[#d4af37]" data-testid="badge-guide-series">
                <Star className="w-3 h-3 mr-1" /> Complete 2026 Guide Series
              </Badge>
              <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 leading-tight" data-testid="heading-hub-title">
                Laundromat Startup Guides<br />
                <span className="text-[#d4af37]">by Size</span>
              </h1>
              <p className="text-lg md:text-xl text-white/70 max-w-3xl mx-auto mb-6" data-testid="text-hub-description">
                Find the right laundromat size for your budget and market. Each guide includes Dexter equipment recommendations, 
                floor plans, realistic startup costs, monthly financials, and 20&ndash;35% ROI projections from AAdvantage Laundry Systems.
              </p>
              <p className="text-sm text-white/50" data-testid="text-community-badge">
                Built for the WashBizHub-member Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros
              </p>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
              <div className="bg-white/5 border border-white/10 rounded-md p-4 text-center" data-testid="stat-guides-count">
                <Ruler className="w-5 h-5 text-[#d4af37] mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">10</div>
                <div className="text-xs text-white/50">Size Guides</div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-md p-4 text-center" data-testid="stat-cost-range">
                <DollarSign className="w-5 h-5 text-[#d4af37] mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">$200K&ndash;$4M</div>
                <div className="text-xs text-white/50">Investment Range</div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-md p-4 text-center" data-testid="stat-roi">
                <TrendingUp className="w-5 h-5 text-[#d4af37] mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">20&ndash;35%</div>
                <div className="text-xs text-white/50">Annual ROI</div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-md p-4 text-center" data-testid="stat-community">
                <Users className="w-5 h-5 text-[#d4af37] mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">80,000+</div>
                <div className="text-xs text-white/50">Community Members</div>
              </div>
            </div>

            {/* CTA Row */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
              <Link href="/cleanbi-explorer">
                <Button className="bg-[#d4af37] text-[#09152B] border-[#d4af37] font-semibold px-8" data-testid="button-cleanbi-cta">
                  <Building2 className="w-4 h-4 mr-2" />
                  Analyze Your Location Free
                </Button>
              </Link>
              <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="border-[#d4af37]/40 text-[#d4af37] font-semibold px-8" data-testid="button-aadvantage-cta">
                  Get AAdvantage Equipment Quote
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </a>
            </div>
          </div>
        </section>

        {/* Size Guide Grid */}
        <section className="max-w-6xl mx-auto px-4 pb-16" data-testid="section-size-guides-grid">
          <h2 className="text-2xl font-bold text-white mb-8 text-center">Choose Your Laundromat Size</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SIZE_GUIDES.map((guide) => (
              <Link key={guide.slug} href={`/blog/${guide.slug}`}>
                <Card className="bg-white/5 border-white/10 hover-elevate cursor-pointer group h-full" data-testid={`card-guide-${guide.slug}`}>
                  <CardContent className="p-0">
                    <div className="relative overflow-hidden rounded-t-md">
                      <div className="aspect-[16/9]">
                        <LazyImage
                          src={guide.image}
                          alt={`${guide.title} laundromat equipment layout`}
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                          width={800}
                          height={450}
                        />
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4">
                        <h3 className="text-xl font-bold text-white">{guide.title}</h3>
                        <p className="text-sm text-white/70">{guide.subtitle}</p>
                      </div>
                      {guide.highlight && (
                        <Badge className="absolute top-3 right-3 bg-[#d4af37] text-[#09152B] text-xs no-default-hover-elevate no-default-active-elevate" data-testid={`badge-highlight-${guide.slug}`}>
                          {guide.highlight}
                        </Badge>
                      )}
                    </div>
                    <div className="p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 text-sm text-white/70">
                          <DollarSign className="w-3.5 h-3.5 text-[#d4af37]" />
                          <span>{guide.cost}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-sm text-white/70">
                          <Ruler className="w-3.5 h-3.5 text-[#d4af37]" />
                          <span>{guide.machines}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#d4af37]">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Dexter Equipment</span>
                        <span className="text-white/30">|</span>
                        <span>Layout Plans</span>
                        <span className="text-white/30">|</span>
                        <span>ROI Projections</span>
                      </div>
                      <div className="pt-2">
                        <span className="text-sm text-[#d4af37] font-medium group-hover:underline flex items-center gap-1">
                          Read Full Guide <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        {/* Topical Pillar Guides */}
        <section className="max-w-6xl mx-auto px-4 pb-16" data-testid="section-pillar-guides">
          <div className="text-center mb-8">
            <Badge variant="outline" className="mb-3 border-[#d4af37]/40 text-[#d4af37]" data-testid="badge-expert-guides">
              <BookOpen className="w-3 h-3 mr-1" /> Expert Guides
            </Badge>
            <h2 className="text-2xl font-bold text-white mb-2">Laundromat Business Guides</h2>
            <p className="text-white/50 text-sm max-w-2xl mx-auto">
              Deep-dive guides on every aspect of owning and operating a laundromat, from financing and due diligence to marketing and insurance.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PILLAR_GUIDES.map((guide) => {
              const IconComp = guide.icon;
              return (
                <Link key={guide.slug} href={`/blog/${guide.slug}`}>
                  <Card className="bg-white/5 border-white/10 hover-elevate cursor-pointer group h-full" data-testid={`card-pillar-${guide.slug}`}>
                    <CardContent className="p-5">
                      <div className="flex items-start gap-3 mb-3">
                        <div className="p-2 rounded-md bg-[#d4af37]/10 shrink-0">
                          <IconComp className="w-4 h-4 text-[#d4af37]" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <h3 className="text-sm font-semibold text-white leading-tight">{guide.title}</h3>
                            {guide.tag && (
                              <Badge className="bg-[#d4af37] text-[#09152B] text-xs no-default-hover-elevate no-default-active-elevate">
                                {guide.tag}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-white/50 line-clamp-2">{guide.description}</p>
                        </div>
                      </div>
                      <span className="text-xs text-[#d4af37] font-medium group-hover:underline flex items-center gap-1">
                        Read Guide <ArrowRight className="w-3 h-3" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 50-City Guide Hub */}
        <CityGuidesHub />

        {/* Bottom CTA Section */}
        <section className="border-t border-white/10 py-16" data-testid="section-bottom-cta">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">Not Sure Which Size Is Right for You?</h2>
            <p className="text-white/60 mb-8 max-w-2xl mx-auto">
              Use our CLEANBI tool to get a free basic grade for any address, 
              then match the ideal size to your market demographics and budget.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
              <Link href="/cleanbi-explorer">
                <Button className="bg-[#d4af37] text-[#09152B] border-[#d4af37] font-semibold px-8" data-testid="button-bottom-cleanbi">
                  <Building2 className="w-4 h-4 mr-2" />
                  Get Your CLEANBI Grade
                </Button>
              </Link>
              <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="border-[#d4af37]/40 text-[#d4af37] font-semibold px-8" data-testid="button-bottom-aadvantage">
                  Request Equipment Quote
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </a>
            </div>
            <p className="text-xs text-white/40">
              Equipment quotes provided by AAdvantage Laundry Systems, authorized Dexter distributor.
              All startup cost estimates are based on 2026 market data and may vary by region.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}