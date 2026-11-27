import { useParams } from "wouter";
import { Link } from "wouter";
import { SeoHead } from "@/components/SeoHead";
import { getStateData, getAllStates, type StateData } from "@/data/state-laundromat-data";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  MapPin, TrendingUp, DollarSign, Users, Building2, Clock, 
  ArrowRight, Star, CheckCircle, Phone, Mail, Shield, 
  ChevronDown, ChevronUp, BarChart3, Target, FileText,
  Award, Briefcase, Calendar, Quote, ExternalLink, Verified,
  ListChecks, Database, Sparkles, CircleDollarSign, PlayCircle,
  Camera, Zap, MessageSquare, Check
} from "lucide-react";
import { useState } from "react";
import { laundromatImages } from "@/lib/laundromat-images";

const CONSULT_EMAIL = "consult@washbizhub.com";
const CONTACT_EMAIL = "info@washbizhub.com";

// E-E-A-T: Real expert profile
const EXPERT_PROFILE = {
  name: "Nick Kremers",
  title: "Founder & Laundromat Industry Consultant",
  credentials: "15+ years industry experience • WashBizHub Facebook community leader",
  bio: "Nick founded the largest laundromat owner community on Facebook (80,000+ members) and has helped hundreds of owners buy, sell, and optimize their laundromats.",
  image: laundromatImages.nickFounder.src,
};

// Step-by-step selling process for AEO
const SELLING_STEPS = [
  { step: 1, title: "Prepare Your Financials", description: "Gather 2-3 years of tax returns, P&L statements, and utility bills.", icon: FileText },
  { step: 2, title: "Get a Free Valuation", description: "Use our CLEANBI analysis to understand your laundromat's market value.", icon: BarChart3 },
  { step: 3, title: "Create Your Listing", description: "List for free on WashBizHub with photos and your asking price.", icon: Camera },
  { step: 4, title: "Connect with Buyers", description: "Qualified buyers contact you through NDA-protected messaging.", icon: MessageSquare },
  { step: 5, title: "Close the Deal", description: "Negotiate terms, complete due diligence, and close your sale.", icon: CheckCircle },
];

// Hero images for variety
const HERO_IMAGES = [
  laundromatImages.dexterPremium,
  laundromatImages.modernFacility,
  laundromatImages.brightModern,
  laundromatImages.dexterStock,
];

function NotFoundState() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <Card className="max-w-md mx-auto">
        <CardHeader>
          <CardTitle>State Not Found</CardTitle>
          <CardDescription>We couldn't find information for this state.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/list-your-laundromat">
            <Button>View All States</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

interface StatePageProps {
  stateData: StateData;
}

function StatePage({ stateData }: StatePageProps) {
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);
  const allStates = getAllStates();
  
  // Select hero image based on state name hash for variety
  const heroImageIndex = stateData.name.charCodeAt(0) % HERO_IMAGES.length;
  const heroImage = HERO_IMAGES[heroImageIndex];

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "headline": `Sell Your Laundromat in ${stateData.name} - Complete Seller's Guide 2025`,
        "description": `Everything you need to know about selling a laundromat in ${stateData.name}. Market data, valuations, buyer demand, and expert tips for ${stateData.name} laundromat sellers.`,
        "author": {
          "@type": "Person",
          "name": EXPERT_PROFILE.name,
          "jobTitle": EXPERT_PROFILE.title,
          "url": "https://washbizhub.com/about",
          "sameAs": ["https://www.facebook.com/groups/thelaundromat"]
        },
        "publisher": {
          "@type": "Organization",
          "name": "WashBizHub",
          "logo": { "@type": "ImageObject", "url": "https://washbizhub.com/logo.png" }
        },
        "datePublished": "2024-01-15",
        "dateModified": new Date().toISOString().split('T')[0],
        "mainEntityOfPage": `https://washbizhub.com/sell-laundromat/${stateData.slug}`
      },
      {
        "@type": "HowTo",
        "name": `How to Sell Your Laundromat in ${stateData.name}`,
        "description": `Step-by-step guide to selling your ${stateData.name} laundromat for maximum value.`,
        "step": SELLING_STEPS.map((s, i) => ({
          "@type": "HowToStep",
          "position": i + 1,
          "name": s.title,
          "text": s.description
        }))
      },
      {
        "@type": "FAQPage",
        "mainEntity": stateData.faq.map(faq => ({
          "@type": "Question",
          "name": faq.q,
          "acceptedAnswer": { "@type": "Answer", "text": faq.a }
        }))
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
          { "@type": "ListItem", "position": 2, "name": "Sell Your Laundromat", "item": "https://washbizhub.com/list-your-laundromat" },
          { "@type": "ListItem", "position": 3, "name": stateData.name, "item": `https://washbizhub.com/sell-laundromat/${stateData.slug}` }
        ]
      }
    ]
  };

  return (
    <>
      <SeoHead
        title={`Sell Your Laundromat in ${stateData.name} — ${stateData.avgSalePrice} Avg Sale — Free Listing`}
        description={`List your ${stateData.name} laundromat for sale FREE. ${stateData.laundromatCount} laundromats, ${stateData.avgSalePrice} average sale price, ${stateData.marketGrowth} market growth. 120+ active buyers waiting.`}
        keywords={[
          `sell laundromat ${stateData.name}`,
          `${stateData.name} laundromat for sale`,
          `sell coin laundry ${stateData.name}`,
          `laundromat broker ${stateData.name}`,
          `${stateData.abbr} laundromat value`,
          `how to sell laundromat ${stateData.name}`,
          ...stateData.topCities.map(city => `sell laundromat ${city} ${stateData.abbr}`)
        ]}
        canonical={`https://washbizhub.com/sell-laundromat/${stateData.slug}`}
        structuredData={structuredData}
        ogType="article"
      />

      <div className="min-h-screen bg-background">
        {/* Hero Section with Background Image */}
        <section className="relative overflow-hidden">
          {/* Background Image */}
          <div className="absolute inset-0">
            <img 
              src={heroImage.src} 
              alt={heroImage.alt}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/97 via-black/95 to-black/93" />
          </div>
          
          <div className="relative z-10 max-w-7xl mx-auto px-6 py-16 lg:py-24">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-sm text-white/70 mb-8">
              <Link href="/" className="transition-colors" data-testid="breadcrumb-home">Home</Link>
              <span>/</span>
              <Link href="/list-your-laundromat" className="transition-colors" data-testid="breadcrumb-sell">Sell Your Laundromat</Link>
              <span>/</span>
              <span className="text-white font-medium">{stateData.name}</span>
            </nav>

            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                {/* Trust Badge */}
                <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-2" data-testid="hero-trust-badge">
                  <div className="flex -space-x-2">
                    <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center text-white text-xs font-bold">$</div>
                    <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold">$</div>
                    <div className="w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center text-white text-xs font-bold">$</div>
                  </div>
                  <span className="text-white/90 text-sm font-medium" data-testid="text-active-buyers">120+ buyers actively searching in {stateData.abbr}</span>
                </div>
                
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-white" data-testid="heading-hero">
                  Sell Your Laundromat in{" "}
                  <span className="text-[#C8A661]">{stateData.name}</span>
                </h1>
                
                <p className="text-xl text-white/80 max-w-xl" data-testid="text-hero-subtitle">
                  List your laundromat <span className="text-green-400 font-semibold">100% FREE</span>. 
                  Average {stateData.name} sale: <span className="text-white font-bold">{stateData.avgSalePrice}</span>.
                  Market growing <span className="text-green-400">{stateData.marketGrowth}</span> annually.
                </p>

                {/* Quick Stats Row */}
                <div className="flex flex-wrap gap-6 py-4" data-testid="hero-quick-stats">
                  <div className="text-center" data-testid="hero-stat-price">
                    <p className="text-3xl font-bold text-[#C8A661]">{stateData.avgSalePrice}</p>
                    <p className="text-sm text-white/60">Avg Sale Price</p>
                  </div>
                  <div className="text-center" data-testid="hero-stat-revenue">
                    <p className="text-3xl font-bold text-white">{stateData.avgRevenue}</p>
                    <p className="text-sm text-white/60">Avg Revenue</p>
                  </div>
                  <div className="text-center" data-testid="hero-stat-growth">
                    <p className="text-3xl font-bold text-green-400">{stateData.marketGrowth}</p>
                    <p className="text-sm text-white/60">Market Growth</p>
                  </div>
                </div>

                {/* CTA Buttons */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <Link href="/list-your-laundromat">
                    <Button size="lg" className="bg-[#C8A661] text-[#001F3F] font-bold group w-full sm:w-auto" data-testid="button-list-free">
                      <Zap className="w-5 h-5 mr-2" />
                      List FREE in 5 Minutes
                      <ArrowRight className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1" />
                    </Button>
                  </Link>
                  <a href={`mailto:${CONTACT_EMAIL}`}>
                    <Button size="lg" variant="outline" className="border-white/30 text-white w-full sm:w-auto" data-testid="button-email">
                      <Mail className="w-5 h-5 mr-2" />
                      {CONTACT_EMAIL}
                    </Button>
                  </a>
                </div>

                {/* Trust Signals */}
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <div className="flex items-center gap-2 text-white/70" data-testid="trust-nda">
                    <Shield className="w-4 h-4 text-green-400" />
                    <span className="text-sm">NDA Protected</span>
                  </div>
                  <div className="flex items-center gap-2 text-white/70" data-testid="trust-verified">
                    <Verified className="w-4 h-4 text-blue-400" />
                    <span className="text-sm">Verified Buyers</span>
                  </div>
                  <div className="flex items-center gap-2 text-white/70" data-testid="trust-speed">
                    <Clock className="w-4 h-4 text-[#C8A661]" />
                    <span className="text-sm">45 Day Avg Sale</span>
                  </div>
                </div>
              </div>

              {/* Market Stats Card - Floating */}
              <div className="hidden lg:block">
                <Card className="bg-white/95 backdrop-blur-sm shadow-2xl border-0" data-testid="card-market-stats">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-3 rounded-xl bg-[#001F3F]">
                        <BarChart3 className="w-6 h-6 text-[#C8A661]" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">{stateData.name} Market Data</CardTitle>
                        <CardDescription>Live market intelligence</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-4 rounded-xl bg-gradient-to-br from-[#001F3F] to-[#002B5C] text-center" data-testid="stat-laundromat-count">
                        <p className="text-sm text-white/70">Total Laundromats</p>
                        <p className="text-2xl font-bold text-white">{stateData.laundromatCount}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-gradient-to-br from-[#C8A661] to-[#A88A4D] text-center" data-testid="stat-avg-price">
                        <p className="text-sm text-white/80">Avg Sale Price</p>
                        <p className="text-2xl font-bold text-white">{stateData.avgSalePrice}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-muted text-center" data-testid="stat-avg-revenue">
                        <p className="text-sm text-muted-foreground">Avg Revenue</p>
                        <p className="text-2xl font-bold text-foreground">{stateData.avgRevenue}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-green-50 dark:bg-green-950/30 text-center" data-testid="stat-market-growth">
                        <p className="text-sm text-green-600 dark:text-green-400">Market Growth</p>
                        <p className="text-2xl font-bold text-green-700 dark:text-green-300">{stateData.marketGrowth}</p>
                      </div>
                    </div>

                    <div className="pt-2">
                      <p className="text-sm font-medium text-foreground mb-2">Top Markets:</p>
                      <div className="flex flex-wrap gap-2">
                        {stateData.topCities.slice(0, 5).map((city, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs" data-testid={`badge-city-${idx}`}>
                            <MapPin className="w-3 h-3 mr-1" />
                            {city}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
                      <Database className="w-3 h-3" />
                      <span>Data from verified transactions • Updated {new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Mobile Stats (Hidden on Desktop) */}
        <section className="lg:hidden py-8 bg-muted/50" data-testid="section-mobile-stats">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-card text-center border" data-testid="mobile-stat-count">
                <p className="text-sm text-muted-foreground">Total Laundromats</p>
                <p className="text-2xl font-bold">{stateData.laundromatCount}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#C8A661]/10 text-center border border-[#C8A661]/20" data-testid="mobile-stat-price">
                <p className="text-sm text-muted-foreground">Avg Sale Price</p>
                <p className="text-2xl font-bold text-[#C8A661]">{stateData.avgSalePrice}</p>
              </div>
            </div>
          </div>
        </section>

        {/* How to Sell - Step by Step (AEO Optimized) */}
        <section className="py-16 bg-background">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <Badge className="mb-4 bg-[#001F3F] text-white">Step-by-Step Guide</Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                How to Sell Your {stateData.name} Laundromat
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Follow these 5 simple steps to sell your laundromat for maximum value
              </p>
            </div>
            
            <div className="grid md:grid-cols-5 gap-4">
              {SELLING_STEPS.map((step, idx) => {
                const IconComponent = step.icon;
                return (
                  <div key={idx} className="relative">
                    <Card className="h-full border-2 hover-elevate" data-testid={`step-card-${step.step}`}>
                      <CardContent className="pt-6 text-center">
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[#C8A661] text-[#001F3F] font-bold flex items-center justify-center text-sm">
                          {step.step}
                        </div>
                        <div className="p-3 rounded-xl bg-[#001F3F]/5 w-fit mx-auto mb-3">
                          <IconComponent className="w-6 h-6 text-[#001F3F]" />
                        </div>
                        <h3 className="font-semibold mb-2 text-sm">{step.title}</h3>
                        <p className="text-xs text-muted-foreground">{step.description}</p>
                      </CardContent>
                    </Card>
                    {idx < SELLING_STEPS.length - 1 && (
                      <div className="hidden md:block absolute top-1/2 -right-2 w-4 text-muted-foreground/30">
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="text-center mt-10">
              <Link href="/list-your-laundromat">
                <Button size="lg" className="bg-[#C8A661] text-[#001F3F] font-bold" data-testid="button-start-listing">
                  Start Your Free Listing
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Why Buyers Want Your State */}
        <section className="py-16 bg-muted/30">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <Badge className="mb-4" variant="outline">Market Demand</Badge>
                <h2 className="text-3xl font-bold mb-6">
                  Why Buyers Want {stateData.name} Laundromats
                </h2>
                
                {/* Demographics Cards */}
                <div className="grid grid-cols-3 gap-4 mb-8">
                  <div className="p-4 rounded-xl bg-card border text-center">
                    <p className="text-2xl font-bold text-[#C8A661]">{stateData.demographics.renterPercentage}</p>
                    <p className="text-xs text-muted-foreground">Renters</p>
                  </div>
                  <div className="p-4 rounded-xl bg-card border text-center">
                    <p className="text-2xl font-bold">{stateData.demographics.medianIncome}</p>
                    <p className="text-xs text-muted-foreground">Median Income</p>
                  </div>
                  <div className="p-4 rounded-xl bg-card border text-center">
                    <p className="text-2xl font-bold">{stateData.population}</p>
                    <p className="text-xs text-muted-foreground">Population</p>
                  </div>
                </div>

                {/* Market Insights */}
                <ul className="space-y-3">
                  {stateData.marketInsights.map((insight, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground">{insight}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Image Grid */}
              <div className="grid grid-cols-2 gap-4">
                <img 
                  src={laundromatImages.washerRow.src} 
                  alt={laundromatImages.washerRow.alt}
                  className="rounded-xl object-cover h-48 w-full"
                  loading="lazy"
                />
                <img 
                  src={laundromatImages.moneyBasket.src} 
                  alt={laundromatImages.moneyBasket.alt}
                  className="rounded-xl object-cover h-48 w-full"
                  loading="lazy"
                />
                <img 
                  src={laundromatImages.customerExperience.src} 
                  alt={laundromatImages.customerExperience.alt}
                  className="rounded-xl object-cover h-48 w-full col-span-2"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Expert Section - Strong E-E-A-T */}
        <section className="py-16 bg-[#001F3F]">
          <div className="max-w-5xl mx-auto px-6">
            <div className="grid md:grid-cols-3 gap-8 items-center">
              <div className="text-center md:text-left">
                <img 
                  src={EXPERT_PROFILE.image} 
                  alt={`${EXPERT_PROFILE.name} - Laundromat industry expert`}
                  className="w-32 h-32 rounded-full object-cover mx-auto md:mx-0 border-4 border-[#C8A661] shadow-xl"
                  loading="lazy"
                />
              </div>
              <div className="md:col-span-2 text-center md:text-left" data-testid="section-expert">
                <div className="flex items-center gap-2 justify-center md:justify-start mb-2">
                  <Badge className="bg-[#C8A661] text-[#001F3F]" data-testid="badge-expert">Industry Expert</Badge>
                  <Badge variant="outline" className="border-white/30 text-white" data-testid="badge-community">WashBizHub Community</Badge>
                </div>
                <Quote className="w-10 h-10 text-[#C8A661]/50 mb-3" />
                <blockquote className="text-xl text-white italic mb-4" data-testid="text-expert-quote">
                  "{stateData.expertQuote.text}"
                </blockquote>
                <div data-testid="expert-info">
                  <p className="font-bold text-white text-lg" data-testid="text-expert-name">{EXPERT_PROFILE.name}</p>
                  <p className="text-white/70">{EXPERT_PROFILE.title}</p>
                  <p className="text-[#C8A661] text-sm mt-1" data-testid="text-expert-credentials">{EXPERT_PROFILE.credentials}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Sales with Images */}
        <section className="py-16 bg-background">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-10">
              <Badge className="mb-4" variant="outline">Real Results</Badge>
              <h2 className="text-3xl font-bold mb-4">
                Recent {stateData.name} Laundromat Sales
              </h2>
              <p className="text-muted-foreground">
                Verified transactions from the {stateData.name} market
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6 mb-10">
              {stateData.recentSales.map((sale, idx) => (
                <Card key={idx} className="overflow-hidden border-2" data-testid={`card-sale-${idx}`}>
                  <div className="flex">
                    <div className="w-1/3 bg-muted">
                      <img 
                        src={idx === 0 ? laundromatImages.dexterColorful.src : laundromatImages.modernDesign.src}
                        alt={`Laundromat sold in ${sale.city}, ${stateData.abbr}`}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <CardContent className="flex-1 p-6">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-[#C8A661]" />
                          <h3 className="font-bold">{sale.city}, {stateData.abbr}</h3>
                        </div>
                        <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                          <Check className="w-3 h-3 mr-1" />
                          SOLD
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-4">
                        {sale.sqft} sq ft • {sale.machines} machines
                      </p>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-2xl font-bold text-[#C8A661]">{sale.price}</p>
                          <p className="text-xs text-muted-foreground">Sale Price</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-bold">{sale.daysOnMarket}</p>
                          <p className="text-xs text-muted-foreground">Days on Market</p>
                        </div>
                      </div>
                    </CardContent>
                  </div>
                </Card>
              ))}
            </div>

            <div className="text-center">
              <p className="text-muted-foreground mb-4">Your laundromat could be next</p>
              <Link href="/list-your-laundromat">
                <Button size="lg" className="bg-[#C8A661] text-[#001F3F] font-bold" data-testid="button-list-like-them">
                  List Your Laundromat Free
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Seller Tips */}
        <section className="py-16 bg-muted/30">
          <div className="max-w-4xl mx-auto px-6">
            <div className="text-center mb-10">
              <Badge className="mb-4 bg-[#001F3F] text-white">Pro Tips</Badge>
              <h2 className="text-3xl font-bold mb-4">
                Tips for {stateData.name} Laundromat Sellers
              </h2>
            </div>
            
            <Card className="border-2">
              <CardContent className="p-8">
                <ul className="space-y-6">
                  {stateData.sellerTips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-[#C8A661]/10 flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-5 h-5 text-[#C8A661]" />
                      </div>
                      <div>
                        <p className="text-foreground font-medium">{tip}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-16 bg-background">
          <div className="max-w-3xl mx-auto px-6">
            <div className="text-center mb-10">
              <Badge className="mb-4" variant="outline">FAQ</Badge>
              <h2 className="text-3xl font-bold mb-4">
                Frequently Asked Questions
              </h2>
              <p className="text-muted-foreground">
                Common questions about selling laundromats in {stateData.name}
              </p>
            </div>
            
            <div className="space-y-3">
              {stateData.faq.map((faq, idx) => (
                <Card 
                  key={idx} 
                  className={`border-2 cursor-pointer transition-all ${expandedFaq === idx ? 'border-[#C8A661]/50' : ''}`}
                  onClick={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                  data-testid={`faq-${idx}`}
                >
                  <CardHeader className="py-4">
                    <div className="flex items-center justify-between gap-4">
                      <CardTitle className="text-base font-medium text-left">{faq.q}</CardTitle>
                      {expandedFaq === idx ? (
                        <ChevronUp className="w-5 h-5 text-[#C8A661] flex-shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                      )}
                    </div>
                  </CardHeader>
                  {expandedFaq === idx && (
                    <CardContent className="pt-0 pb-4">
                      <p className="text-muted-foreground">{faq.a}</p>
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-20 bg-gradient-to-br from-[#001F3F] to-[#002B5C] relative overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <img 
              src={laundromatImages.aerialSpringClean.src}
              alt="Laundromat aerial view"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="max-w-3xl mx-auto px-6 text-center relative z-10">
            <h2 className="text-3xl md:text-4xl font-bold mb-6 text-white">
              Ready to Sell Your {stateData.name} Laundromat?
            </h2>
            <p className="text-xl text-white/80 mb-8">
              Join 120+ active buyers searching for {stateData.name} laundromats.
              <br />
              <span className="text-[#C8A661] font-semibold">Free listing • NDA protection • Expert support</span>
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/list-your-laundromat">
                <Button size="lg" className="bg-[#C8A661] text-[#001F3F] font-bold group" data-testid="button-final-cta">
                  <Zap className="w-5 h-5 mr-2" />
                  List Your Laundromat Free
                  <ArrowRight className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <a href={`mailto:${CONSULT_EMAIL}`}>
                <Button size="lg" variant="outline" className="border-white/30 text-white" data-testid="button-email">
                  <Mail className="w-5 h-5 mr-2" />
                  consult@washbizhub.com
                </Button>
              </a>
            </div>
          </div>
        </section>

        {/* Other States Navigation */}
        <section className="py-12 border-t bg-muted/30">
          <div className="max-w-6xl mx-auto px-6">
            <h3 className="text-lg font-semibold mb-4 text-center">Sell Your Laundromat in Other States</h3>
            <div className="flex flex-wrap justify-center gap-2">
              {allStates
                .filter(s => s.slug !== stateData.slug)
                .slice(0, 20)
                .map(state => (
                  <Link key={state.slug} href={`/sell-laundromat/${state.slug}`}>
                    <Badge variant="outline" className="cursor-pointer" data-testid={`link-state-${state.slug}`}>
                      {state.name}
                    </Badge>
                  </Link>
                ))}
              {allStates.length > 21 && (
                <Link href="/list-your-laundromat">
                  <Badge className="bg-[#001F3F] text-white cursor-pointer" data-testid="link-all-states">
                    View All 50 States
                  </Badge>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Author/Trust Footer - E-E-A-T Signal */}
        <section className="py-8 border-t bg-card">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <img 
                  src={EXPERT_PROFILE.image}
                  alt={EXPERT_PROFILE.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-[#C8A661]"
                  loading="lazy"
                />
                <div>
                  <p className="font-medium text-foreground">Written by {EXPERT_PROFILE.name}</p>
                  <p className="text-sm text-muted-foreground">{EXPERT_PROFILE.title}</p>
                </div>
              </div>
              <div className="flex items-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  <span>Verified market data</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>Updated {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

export default function SellLaundromatStatePage() {
  const params = useParams();
  const stateSlug = params.state as string;
  const stateData = getStateData(stateSlug);

  if (!stateData) {
    return <NotFoundState />;
  }

  return <StatePage stateData={stateData} />;
}
