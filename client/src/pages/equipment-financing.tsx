import heroFinancingBg from '@assets/Untitled_design_1772165390879.png';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, DollarSign, Zap, AlertCircle, ArrowRight, Shield, Globe, Wrench, Users, Phone, FileText, ClipboardCheck, Truck, Star, TrendingUp } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { AuthorExpertise, RelatedFundingPaths, FundingDisclaimer, ConsultationCTA } from "@/components/FundingEEAT";

const AFFILIATE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const EQUIPMENT_TYPES = [
  { name: 'Dexter T-300 Washer', range: '$6,500–$8,500 per unit', example: '20lb capacity — coin-op or card-ready' },
  { name: 'Dexter T-350 Express Washer', range: '$8,000–$10,500 per unit', example: '25lb capacity — fastest cycle times in the industry' },
  { name: 'Dexter T-400 Washer', range: '$9,500–$12,000 per unit', example: '30lb capacity — high-efficiency front-load' },
  { name: 'Dexter T-450 Express Washer', range: '$11,000–$14,000 per unit', example: '40lb capacity — express cycle technology' },
  { name: 'Dexter T-600 Washer', range: '$13,500–$17,000 per unit', example: '40lb capacity — high-extract for faster drying' },
  { name: 'Dexter T-900 Washer', range: '$18,000–$24,000 per unit', example: '60lb capacity — premium large-capacity washer' },
  { name: 'Dexter T-30x2 Stack Dryer', range: '$5,500–$7,500 per unit', example: 'Dual 30lb pockets — maximizes floor space' },
  { name: 'Dexter T-50 Dryer', range: '$5,000–$7,000 per unit', example: '50lb capacity — single-pocket commercial dryer' },
  { name: 'Dexter T-80 Dryer', range: '$7,500–$10,000 per unit', example: '80lb capacity — large commercial dryer' },
  { name: 'DexterLive Payment Systems', range: '$3,000–$8,000 per system', example: 'App-based payment, loyalty programs, remote monitoring' },
  { name: 'Folding Tables & Seating', range: '$500–$2,000 per set', example: 'Commercial-grade stainless steel' },
  { name: 'Water Heating & Plumbing', range: '$5,000–$20,000', example: 'High-efficiency commercial water heaters' },
];

const EQUIPMENT_FINANCING_KEYWORDS = [
  'laundromat equipment financing',
  'commercial laundry equipment financing',
  'dexter laundry financing',
  'dexter financial equipment loans',
  'washer dryer financing for laundromat',
  'laundromat equipment loan',
  'commercial washer financing',
  'commercial dryer financing',
  'laundry equipment lease vs buy',
  'equipment financing for laundromat business',
  'coin laundry equipment financing',
  'laundromat machine financing',
  'aadvantage laundry equipment',
  'dexter T-900 financing',
  'commercial laundry equipment loan rates',
  'laundromat equipment upgrade financing',
  'laundromat startup equipment package',
];

const EQUIPMENT_FINANCING_FAQS = [
  {
    question: "How do I finance laundromat equipment through AAdvantage?",
    answer: "AAdvantage Laundry Systems offers a streamlined financing process. Start with a free consultation to discuss your needs, then work with their team to select the right Dexter equipment for your store. AAdvantage connects you with Dexter Financial for competitive equipment financing terms. You'll need a 600+ credit score, proof of business ownership, and recent bank statements. Most operators receive approval within 48–72 hours."
  },
  {
    question: "What are current Dexter Financial equipment loan rates?",
    answer: "Dexter Financial offers competitive equipment financing with rates that vary based on your credit profile, business history, and loan term. Typical terms range from 36 to 84 months. Strong operators with 2+ years of history and 700+ credit scores qualify for the best rates. Contact AAdvantage Laundry Systems for a personalized quote based on your specific equipment package and financial situation."
  },
  {
    question: "Should I lease or buy laundromat equipment?",
    answer: "Buying laundromat equipment through Dexter Financial is generally better for long-term ownership — you build equity and have no restrictions on usage. Leasing can work for new operators who want lower monthly payments and easier upgrade paths. AAdvantage Laundry Systems can help you evaluate both options based on your cash flow, tax situation, and long-term business plan."
  },
  {
    question: "What Dexter equipment can I finance?",
    answer: "Through AAdvantage Laundry Systems, you can finance the complete Dexter product line: T-300 through T-900 washers ($6,500–$24,000 each), T-30x2 stack dryers, T-50 and T-80 single-pocket dryers ($5,000–$10,000 each), DexterLive payment systems, water heating equipment, and ancillary items like folding tables and seating. Full store buildout packages are also available."
  },
  {
    question: "What credit score do I need for Dexter Financial equipment financing?",
    answer: "Most equipment financing through Dexter Financial requires a minimum personal FICO score of 600, though 650+ qualifies for better rates. Business credit history is also considered. AAdvantage Laundry Systems works with operators across a range of credit profiles and can help you find the right financing structure for your situation."
  },
  {
    question: "How much does a full laundromat equipment package cost?",
    answer: "A typical laundromat equipment package from AAdvantage ranges from $150,000 to $500,000+ depending on store size, equipment mix, and whether you choose express-cycle or standard models. A 2,000 sq ft store might need 15–20 washers and 15–20 dryers. AAdvantage provides detailed equipment plans with exact pricing during the consultation phase."
  },
  {
    question: "Why choose AAdvantage over other equipment distributors?",
    answer: "AAdvantage Laundry Systems is a factory-direct dealer for Dexter Laundry, Continental Girbau, Maytag Commercial, Whirlpool, Econ-O-Wash/Econ-O-Dry, LG Commercial, B&C Technologies, and ArtiClean. They offer professional store design, installation coordination, and financing options — all from one partner, eliminating the complexity of working with separate vendors."
  },
  {
    question: "Can I finance used laundromat equipment?",
    answer: "Yes, AAdvantage Laundry Systems can help you source and finance quality used Dexter equipment. Used equipment financing typically has shorter terms (24–60 months) and may require a larger down payment. However, new Dexter equipment often makes more economic sense due to warranty coverage, better efficiency, and the availability of longer financing terms."
  },
  {
    question: "How fast can I get approved for equipment financing?",
    answer: "Through AAdvantage and Dexter Financial, most equipment financing approvals happen within 48–72 hours. After approval, equipment orders typically ship within 2–4 weeks depending on inventory. AAdvantage coordinates the entire process from approval through installation, so you can focus on preparing your store for opening."
  },
  {
    question: "What documents do I need for laundromat equipment financing?",
    answer: "Required documents typically include: valid government ID, last 6 months of business bank statements, equipment quote from AAdvantage, proof of business ownership or lease agreement, and sometimes 2 years of personal tax returns. AAdvantage's team helps you prepare your application package to maximize approval chances."
  },
  {
    question: "Does AAdvantage help with store design and layout?",
    answer: "Yes. AAdvantage Laundry Systems provides professional store design services as part of their equipment package. They create optimized floor plans that maximize machine count, improve customer flow, and ensure proper utility connections. This design work is typically included when you purchase equipment through AAdvantage."
  },
];

const EQUIPMENT_FINANCING_HOWTO = {
  name: "How to Get Laundromat Equipment Financing Through AAdvantage",
  description: "Step-by-step guide to securing Dexter equipment financing through AAdvantage Laundry Systems. From initial consultation to equipment installation.",
  totalTime: "PT336H",
  steps: [
    {
      name: "Schedule a Free Consultation with AAdvantage",
      text: "Contact AAdvantage Laundry Systems for a free consultation. Discuss your store concept, location, budget, and timeline. Their team will assess your needs and recommend the right Dexter equipment mix for your business."
    },
    {
      name: "Select Your Dexter Equipment Package",
      text: "Work with AAdvantage to select the optimal equipment package. Choose from Dexter's full washer line (T-300 through T-900), dryers (T-30x2, T-50, T-80), DexterLive payment systems, and ancillary equipment. AAdvantage provides professional store layout design included with equipment orders."
    },
    {
      name: "Submit Your Financing Application",
      text: "AAdvantage connects you with Dexter Financial for equipment financing. Gather your documents — government ID, 6 months of bank statements, equipment quote, and proof of business ownership. Submit your application through AAdvantage for streamlined processing."
    },
    {
      name: "Receive Approval and Finalize Terms",
      text: "Most operators receive financing approval within 48–72 hours. Review your loan terms including interest rate, monthly payment, and term length. AAdvantage helps you understand all terms and negotiate the best structure for your cash flow."
    },
    {
      name: "Equipment Delivery and Installation",
      text: "Once financing is approved, AAdvantage coordinates equipment ordering, delivery scheduling, and professional installation. Their team ensures proper setup, utility connections, and DexterLive system configuration so your store opens smoothly."
    }
  ]
};

const EQUIPMENT_FINANCING_BREADCRUMBS = [
  { name: "Home", url: "/" },
  { name: "Funding", url: "/funding" },
  { name: "Equipment Financing", url: "/equipment-financing" }
];

const FINANCIAL_SERVICE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FinancialService",
  "name": "Laundromat Equipment Financing — AAdvantage + Dexter Financial — WashBizHub",
  "description": "Finance Dexter commercial washers, dryers, and complete laundromat equipment packages through AAdvantage Laundry Systems and Dexter Financial. Factory-direct pricing, professional store design, and flexible financing terms.",
  "url": "https://washbizhub.com/equipment-financing",
  "serviceType": "Equipment Financing",
  "provider": {
    "@type": "Organization",
    "name": "WashBizHub",
    "url": "https://washbizhub.com"
  },
  "areaServed": {
    "@type": "Country",
    "name": "United States"
  },
  "hasOfferCatalog": {
    "@type": "OfferCatalog",
    "name": "Dexter Equipment Financing Options",
    "itemListElement": [
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "FinancialProduct",
          "name": "Dexter Commercial Washer Financing",
          "description": "Finance Dexter T-300 through T-900 commercial washers for your laundromat"
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "FinancialProduct",
          "name": "Dexter Commercial Dryer Financing",
          "description": "Finance Dexter T-30x2 stack dryers and T-50/T-80 single-pocket dryers"
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "FinancialProduct",
          "name": "DexterLive Payment System Financing",
          "description": "Finance DexterLive app-based payment and monitoring systems"
        }
      }
    ]
  },
  "termsOfService": "https://washbizhub.com/terms",
  "feesAndCommissionsSpecification": "Equipment financing for Dexter commercial laundry equipment. Rates and terms vary by credit profile and business history."
};

const FINANCING_OPTIONS = [
  {
    type: "Equipment Loan",
    term: "36–84 months",
    downPayment: "0–20%",
    bestFor: "Established operators upgrading or expanding",
    details: "Fixed monthly payments, equipment serves as collateral. Build equity from day one."
  },
  {
    type: "Equipment Lease",
    term: "24–60 months",
    downPayment: "First & last month",
    bestFor: "New operators wanting lower monthly payments",
    details: "Lower payments, potential tax advantages. Option to buy at lease end."
  },
  {
    type: "SBA 7(a) Loan",
    term: "Up to 10 years for equipment",
    downPayment: "10–20%",
    bestFor: "Startups and acquisitions bundling equipment",
    details: "Government-backed, best rates available. Longer approval timeline (30–90 days)."
  },
  {
    type: "Startup Package",
    term: "Custom terms",
    downPayment: "Varies",
    bestFor: "First-time laundromat owners building from scratch",
    details: "Bundled equipment + design + financing through AAdvantage. One application, one partner."
  },
];

export default function EquipmentFinancing() {
  return (
    <>
      <SEO
        title="Laundromat Equipment Financing — Dexter & AAdvantage"
        description="Finance Dexter washers and dryers through AAdvantage Laundry Systems. Competitive rates, flexible terms, and fast approval for laundromats."
        canonicalUrl="/equipment-financing"
        keywords={EQUIPMENT_FINANCING_KEYWORDS}
        faqs={EQUIPMENT_FINANCING_FAQS}
        howTo={EQUIPMENT_FINANCING_HOWTO}
        breadcrumbs={EQUIPMENT_FINANCING_BREADCRUMBS}
        structuredData={FINANCIAL_SERVICE_SCHEMA}
        author={{
          name: "Nicholas Kremers",
          expertise: "Laundromat Industry Advisor",
          credentials: "Founder of WashBizHub, helping entrepreneurs secure laundromat equipment financing"
        }}
        productOffers={[
          {
            name: "Dexter Commercial Washer Financing",
            description: "Finance Dexter T-300 through T-900 commercial washers. Factory-direct pricing through AAdvantage Laundry Systems.",
            price: "6500",
            priceCurrency: "USD",
            availability: "InStock",
            priceValidUntil: "2025-12-31"
          },
          {
            name: "Dexter Commercial Dryer Financing",
            description: "Finance Dexter stack dryers and single-pocket dryers with flexible terms through Dexter Financial.",
            price: "5000",
            priceCurrency: "USD",
            availability: "InStock",
            priceValidUntil: "2025-12-31"
          },
          {
            name: "DexterLive Payment System",
            description: "Finance DexterLive app-based payment, loyalty, and remote monitoring systems for your laundromat.",
            price: "3000",
            priceCurrency: "USD",
            availability: "InStock",
            priceValidUntil: "2025-12-31"
          },
          {
            name: "Full Equipment Package Financing",
            description: "Finance complete Dexter laundromat equipment packages. Washers, dryers, payment systems, and store design bundled through AAdvantage.",
            price: "150000",
            priceCurrency: "USD",
            availability: "InStock",
            priceValidUntil: "2025-12-31"
          }
        ]}
      />

      <div className="min-h-screen bg-background">
        {/* Hero Section */}
        <div className="relative text-white py-20 border-b border-white/10 overflow-hidden">
          <div className="absolute inset-0 bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${heroFinancingBg})` }} />
          <div className="absolute inset-0 bg-[#09152B]/90" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09152B] via-transparent to-[#09152B]/60" />
          <div className="max-w-4xl mx-auto px-6 relative z-10">
            <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30" data-testid="badge-partner">
              <CheckCircle className="w-4 h-4 mr-2" />
              AAdvantage Laundry Systems + Dexter Financial
            </Badge>
            <h1 className="text-5xl md:text-6xl font-bold mb-4" style={{ fontFamily: "'Bebas Neue', sans-serif" }} data-testid="text-hero-heading">
              The Definitive Guide to Laundromat Equipment Financing
            </h1>
            <p className="text-xl text-white/80 mb-6 max-w-3xl" data-testid="text-hero-subtitle">
              Finance Dexter commercial washers and dryers with factory-direct pricing, professional store design, and flexible terms — all through one trusted partner.
            </p>
            <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
              <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-bold" data-testid="button-hero-cta">
                Get Your Free Equipment Consultation
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </a>
          </div>
        </div>

        {/* Trust Signals */}
        <div className="max-w-6xl mx-auto px-6 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4" data-testid="section-trust-signals">
            {[
              { icon: Globe, label: "Nationwide Coverage", value: "All 50 States" },
              { icon: Shield, label: "Authorized Dealer", value: "Dexter Certified" },
              { icon: TrendingUp, label: "Flexible Terms", value: "36–84 Months" },
              { icon: Phone, label: "Expert Consultation", value: "Free & No Obligation" },
            ].map((signal, i) => (
              <div key={i} className="flex flex-col items-center p-4 bg-muted/50 rounded-lg border text-center" data-testid={`trust-signal-${i}`}>
                <signal.icon className="w-6 h-6 text-[#C8A661] mb-2" />
                <p className="font-bold text-lg">{signal.value}</p>
                <p className="text-xs text-muted-foreground">{signal.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-6 py-16 space-y-16">

          {/* Equipment Cost Breakdown */}
          <section data-testid="section-equipment-costs">
            <h2 className="text-3xl font-bold mb-3">Dexter Equipment Cost Breakdown</h2>
            <p className="text-muted-foreground mb-8">Factory-direct pricing through AAdvantage Laundry Systems. All models available for financing through Dexter Financial.</p>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {EQUIPMENT_TYPES.map((eq, idx) => (
                <Card key={idx} data-testid={`card-equipment-${idx}`}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <CheckCircle className="w-5 h-5 text-[#2BB5B2] flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="font-semibold">{eq.name}</h4>
                        <p className="text-sm font-medium text-[#C8A661]">{eq.range}</p>
                        <p className="text-xs text-muted-foreground mt-1">{eq.example}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="mt-6 text-center">
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button className="bg-[#09152B] dark:bg-white dark:text-[#09152B]" data-testid="button-equipment-cta">
                  Get a Custom Equipment Quote
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </a>
            </div>
          </section>

          {/* Why Finance Through AAdvantage */}
          <section data-testid="section-why-aadvantage">
            <h2 className="text-3xl font-bold mb-3">Why Finance Through AAdvantage Laundry Systems</h2>
            <p className="text-muted-foreground mb-8">One partner for equipment, design, financing, and installation — no middlemen, no markups.</p>
            <div className="grid md:grid-cols-2 gap-6">
              {[
                {
                  icon: DollarSign,
                  title: "Factory-Direct Pricing",
                  desc: "As an authorized Dexter distributor, AAdvantage offers factory-direct pricing on all Dexter equipment. No broker markups or third-party fees."
                },
                {
                  icon: Star,
                  title: "Dexter Financial Terms",
                  desc: "Access competitive financing through Dexter Financial — the manufacturer's own lending arm. Purpose-built terms for commercial laundry equipment."
                },
                {
                  icon: Wrench,
                  title: "One-Stop-Shop",
                  desc: "Equipment selection, professional store design, financing, delivery, and installation — all coordinated through a single partner. One point of contact from start to finish."
                },
                {
                  icon: Users,
                  title: "Expert Consultation",
                  desc: "AAdvantage's team has decades of laundromat industry experience. They help you select the right equipment mix, optimize your floor plan, and structure financing for maximum ROI."
                },
              ].map((item, idx) => (
                <Card key={idx} data-testid={`card-why-${idx}`}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-[#C8A661]/10 flex items-center justify-center flex-shrink-0">
                        <item.icon className="w-5 h-5 text-[#C8A661]" />
                      </div>
                      <div>
                        <h4 className="font-semibold mb-1">{item.title}</h4>
                        <p className="text-sm text-muted-foreground">{item.desc}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* Financing Options Comparison */}
          <section data-testid="section-financing-options">
            <h2 className="text-3xl font-bold mb-3">Financing Options Comparison</h2>
            <p className="text-muted-foreground mb-8">Choose the financing structure that fits your business. AAdvantage helps you evaluate all options.</p>
            <div className="space-y-4">
              {FINANCING_OPTIONS.map((option, idx) => (
                <Card key={idx} data-testid={`card-financing-option-${idx}`}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <CardTitle className="text-lg">{option.type}</CardTitle>
                      <Badge variant="secondary">{option.term}</Badge>
                    </div>
                    <CardDescription>{option.bestFor}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-semibold">Down Payment:</span>
                        <p className="text-muted-foreground">{option.downPayment}</p>
                      </div>
                      <div>
                        <span className="font-semibold">Details:</span>
                        <p className="text-muted-foreground">{option.details}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* How to Get Financed — Step by Step */}
          <section data-testid="section-how-to">
            <h2 className="text-3xl font-bold mb-3">How to Get Financed — 5 Steps</h2>
            <p className="text-muted-foreground mb-8">From initial consultation to equipment installation, AAdvantage handles the entire process.</p>
            <div className="space-y-4">
              {EQUIPMENT_FINANCING_HOWTO.steps.map((step, idx) => (
                <div key={idx} className="flex items-start gap-4" data-testid={`step-${idx}`}>
                  <div className="w-10 h-10 rounded-full bg-[#09152B] dark:bg-[#C8A661] flex items-center justify-center flex-shrink-0">
                    <span className="text-white dark:text-[#09152B] font-bold text-sm">{idx + 1}</span>
                  </div>
                  <div className="flex-1 pb-4 border-b last:border-b-0">
                    <h4 className="font-semibold mb-1">{step.name}</h4>
                    <p className="text-sm text-muted-foreground">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-8 text-center">
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-bold" data-testid="button-steps-cta">
                  Start Step 1 — Free Consultation
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </a>
            </div>
          </section>

          {/* Real-World Financing Scenarios */}
          <section data-testid="section-scenarios">
            <h2 className="text-3xl font-bold mb-3">Real-World Financing Scenarios</h2>
            <p className="text-muted-foreground mb-8">See how operators use AAdvantage equipment financing to grow their businesses.</p>
            <div className="space-y-4">
              <Card data-testid="card-scenario-0">
                <CardHeader>
                  <CardTitle className="text-lg">Scenario 1: Full Equipment Upgrade</CardTitle>
                  <CardDescription>Aging machines need replacement to stay competitive</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-3">
                    "I've got 32 machines averaging 8 years old. Revenue dropped 15% as customers move to newer locations. Need to upgrade to Dexter equipment to stay competitive."
                  </p>
                  <div className="bg-muted/50 p-4 rounded-md text-sm space-y-2">
                    <div><span className="font-semibold">Financing Need:</span> $185,000</div>
                    <div><span className="font-semibold">Equipment:</span> 16 Dexter T-400 washers + 16 Dexter T-30x2 stack dryers</div>
                    <div><span className="font-semibold">Solution:</span> 60-month equipment loan through Dexter Financial at ~$3,800/month</div>
                    <div><span className="font-semibold">ROI:</span> 25% revenue increase projected from faster cycles and modern payment</div>
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-scenario-1">
                <CardHeader>
                  <CardTitle className="text-lg">Scenario 2: Payment System Modernization</CardTitle>
                  <CardDescription>Upgrade to DexterLive app-based payment</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-3">
                    "Post-COVID, customers expect mobile pay. Our coin-only systems are losing traffic to competitors with app-based payment and loyalty programs."
                  </p>
                  <div className="bg-muted/50 p-4 rounded-md text-sm space-y-2">
                    <div><span className="font-semibold">Financing Need:</span> $25,000</div>
                    <div><span className="font-semibold">Equipment:</span> DexterLive payment system + loyalty program setup</div>
                    <div><span className="font-semibold">Solution:</span> 36-month term at ~$750/month</div>
                    <div><span className="font-semibold">Payback:</span> 8–12 months through volume increase and reduced coin handling costs</div>
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-scenario-2">
                <CardHeader>
                  <CardTitle className="text-lg">Scenario 3: New Store Buildout</CardTitle>
                  <CardDescription>First-time owner opening a new laundromat</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-3">
                    "I've secured a lease on a 2,500 sq ft space in a high-traffic area. Need a complete equipment package — washers, dryers, payment systems, and store design."
                  </p>
                  <div className="bg-muted/50 p-4 rounded-md text-sm space-y-2">
                    <div><span className="font-semibold">Financing Need:</span> $350,000</div>
                    <div><span className="font-semibold">Equipment:</span> 20 Dexter washers (mixed sizes) + 20 dryers + DexterLive + fixtures</div>
                    <div><span className="font-semibold">Solution:</span> AAdvantage startup package with Dexter Financial — equipment + design + installation</div>
                    <div><span className="font-semibold">Advantage:</span> One application, one partner, one monthly payment. Store design included.</div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* Requirements */}
          <section data-testid="section-requirements">
            <h2 className="text-3xl font-bold mb-8">Minimum Requirements</h2>
            <div className="grid md:grid-cols-2 gap-6">
              <Card data-testid="card-business-requirements">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    Business Requirements
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="text-sm">
                    <p className="font-semibold mb-1">Minimum:</p>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>Active laundromat or signed lease (for startups)</li>
                      <li>Valid business license</li>
                      <li>Proof of ownership/management</li>
                    </ul>
                  </div>
                  <div className="text-sm mt-4">
                    <p className="font-semibold mb-1">Preferred:</p>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>2+ years business history</li>
                      <li>Multiple locations acceptable</li>
                      <li>Personal guarantee required</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-financial-requirements">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <DollarSign className="w-5 h-5" />
                    Financial Requirements
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="text-sm">
                    <p className="font-semibold mb-1">Credit:</p>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>Personal FICO: 600+ minimum</li>
                      <li>Business credit score considered</li>
                      <li>Startup-friendly options available</li>
                    </ul>
                  </div>
                  <div className="text-sm mt-4">
                    <p className="font-semibold mb-1">Documentation:</p>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>Last 6 months bank statements</li>
                      <li>Equipment quote from AAdvantage</li>
                      <li>2 years personal tax returns (if applicable)</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* FAQ Section */}
          <section data-testid="section-faqs">
            <h2 className="text-3xl font-bold mb-8">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {EQUIPMENT_FINANCING_FAQS.map((faq, idx) => (
                <Card key={idx} data-testid={`card-faq-${idx}`}>
                  <CardHeader>
                    <CardTitle className="text-base">{faq.question}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    <p>{faq.answer}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* CTA Banner */}
          <section data-testid="section-cta-banner">
            <div className="rounded-xl overflow-hidden border border-[#C8A661]/20" style={{ background: "linear-gradient(135deg, #09152B 0%, #0d1f3d 50%, #1a3052 100%)" }}>
              <div className="p-8 md:p-12 text-center">
                <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 text-xs font-bold tracking-widest uppercase">
                  Your Equipment Partner
                </Badge>
                <h2 className="text-2xl md:text-4xl font-bold text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  Ready to Equip Your Laundromat?
                </h2>
                <p className="text-white/70 mb-8 max-w-2xl mx-auto">
                  AAdvantage Laundry Systems provides factory-direct Dexter equipment, professional store design, and competitive financing — all from one trusted partner. Start with a free, no-obligation consultation.
                </p>
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                  <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-bold text-lg" data-testid="button-cta-banner">
                    Talk to AAdvantage — Free Consultation
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </a>
                <p className="text-white/30 text-xs mt-6">WashBizHub earns a referral commission. All financing decisions made by Dexter Financial.</p>
              </div>
            </div>
          </section>

          <AuthorExpertise variant="full" />

          <RelatedFundingPaths currentPath="/equipment-financing" />

          <ConsultationCTA />

          <FundingDisclaimer />
        </div>
      </div>
    </>
  );
}
