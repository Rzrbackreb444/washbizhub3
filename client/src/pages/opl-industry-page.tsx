import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import {
  ArrowRight, Phone, CheckCircle2, Star, MapPin, Award, Wrench,
  Building2, Globe, DollarSign, Clock, Shield, Zap, ThumbsUp,
  type LucideIcon
} from "lucide-react";

const AFFILIATE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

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

export interface OPLIndustryConfig {
  title: string;
  slug: string;
  icon: LucideIcon;
  heroTitle: string;
  heroSubtitle: string;
  description: string;
  dailyVolume: string;
  typicalInvestment: string;
  roiTimeline: string;
  savingsVsOutsource: string;
  equipmentNeeds: {
    title: string;
    items: string[];
  }[];
  keyBenefits: {
    icon: LucideIcon;
    title: string;
    description: string;
  }[];
  whyOPL: string[];
  complianceNotes?: string[];
  faqItems: { question: string; answer: string }[];
  seoKeywords: string[];
  color: string;
}

export function OPLIndustryPage({ config }: { config: OPLIndustryConfig }) {
  const Icon = config.icon;

  const pageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": `${config.title} Laundry Equipment | Dexter & Continental Girbau \u2014 WashBizHub`,
    "description": config.description,
    "url": `https://washbizhub.com/on-premise-laundry/${config.slug}`,
    "publisher": {
      "@type": "Organization",
      "name": "WashBizHub",
      "url": "https://washbizhub.com"
    },
    "author": {
      "@type": "Person",
      "name": "Nick Kremers",
      "jobTitle": "WashBizHub Founder & Commercial Laundry Industry Expert"
    }
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": config.faqItems.map((faq) => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
  };

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": `${config.title} Commercial Laundry Equipment`,
    "description": config.description,
    "brand": [
      { "@type": "Brand", "name": "Dexter Laundry" },
      { "@type": "Brand", "name": "Continental Girbau" }
    ],
    "offers": {
      "@type": "AggregateOffer",
      "availability": "https://schema.org/InStock",
      "areaServed": { "@type": "Country", "name": "United States" },
      "seller": {
        "@type": "Organization",
        "name": "AAdvantage Laundry Systems",
        "telephone": "1-800-880-2138"
      }
    }
  };

  return (
    <>
      <SEO
        title={`${config.title} Laundry Equipment — Dexter & More`}
        description={`${config.description} Available nationwide from AAdvantage Laundry Systems. Free quotes, installation, financing, and ongoing service support.`}
        keywords={config.seoKeywords}
        canonicalUrl={`https://washbizhub.com/on-premise-laundry/${config.slug}`}
        ogType="website"
        structuredData={[pageSchema, faqSchema, productSchema]}
      />

      <div className="min-h-screen bg-gradient-to-br from-[#09152B] via-[#0d1f3c] to-[#09152B]">
        {/* Hero */}
        <section className="relative overflow-hidden py-16 md:py-24">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#d4af37]/10 via-transparent to-transparent" />
          <div className="max-w-6xl mx-auto px-4 relative z-10">
            <div className="text-center mb-12">
              <Link href="/on-premise-laundry">
                <span className="text-sm text-[#d4af37]/70 hover:underline cursor-pointer mb-4 inline-block" data-testid="link-back-opl">
                  &larr; All OPL Solutions
                </span>
              </Link>
              <div className={`w-16 h-16 rounded-md bg-gradient-to-br ${config.color} flex items-center justify-center mx-auto mb-4`}>
                <Icon className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 leading-tight" data-testid="heading-industry-title">
                {config.heroTitle}<br />
                <span className="text-[#d4af37]">{config.heroSubtitle}</span>
              </h1>
              <p className="text-lg md:text-xl text-white/70 max-w-3xl mx-auto mb-6" data-testid="text-industry-description">
                {config.description}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
                <Badge variant="outline" className="border-white/20 text-white/60 no-default-hover-elevate no-default-active-elevate">
                  <Zap className="w-3 h-3 mr-1" /> {config.dailyVolume}
                </Badge>
                <Badge variant="outline" className="border-white/20 text-white/60 no-default-hover-elevate no-default-active-elevate">
                  <DollarSign className="w-3 h-3 mr-1" /> {config.typicalInvestment}
                </Badge>
                <Badge variant="outline" className="border-white/20 text-white/60 no-default-hover-elevate no-default-active-elevate">
                  <Clock className="w-3 h-3 mr-1" /> ROI: {config.roiTimeline}
                </Badge>
              </div>
            </div>

            {/* CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button className="bg-[#d4af37] text-[#09152B] border-[#d4af37] font-semibold px-8" data-testid="button-hero-quote">
                  <Phone className="w-4 h-4 mr-2" />
                  Get Free {config.title} Equipment Quote
                </Button>
              </a>
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="border-[#d4af37]/40 text-[#d4af37] font-semibold px-8" data-testid="button-hero-call">
                  View Equipment Options
                </Button>
              </a>
            </div>

            {/* Brands */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="text-xs text-white/30">Equipment by:</span>
              {["Dexter Laundry", "Continental Girbau", "Maytag", "Whirlpool", "LG", "B&C Technologies"].map((brand) => (
                <Badge key={brand} variant="outline" className="border-white/10 text-white/40 text-xs no-default-hover-elevate no-default-active-elevate">
                  {brand}
                </Badge>
              ))}
            </div>
          </div>
        </section>

        {/* Why OPL for this Industry */}
        <section className="max-w-6xl mx-auto px-4 pb-16" data-testid="section-why-opl">
          <h2 className="text-2xl font-bold text-white mb-6 text-center">
            Why On-Premise Laundry for {config.title}?
          </h2>
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <Card className="bg-white/5 border-white/10">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Advantages of In-House Laundry</h3>
                <div className="space-y-3">
                  {config.whyOPL.map((reason) => (
                    <div key={reason} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#d4af37] mt-0.5 shrink-0" />
                      <span className="text-sm text-white/70">{reason}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/5 border-[#d4af37]/30">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Investment Overview</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-white/50">Typical Investment</span>
                    <span className="text-sm font-semibold text-white">{config.typicalInvestment}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-white/50">Daily Capacity</span>
                    <span className="text-sm font-semibold text-white">{config.dailyVolume}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-white/50">ROI Timeline</span>
                    <span className="text-sm font-semibold text-white">{config.roiTimeline}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-white/50">Savings vs. Outsourcing</span>
                    <span className="text-sm font-semibold text-[#d4af37]">{config.savingsVsOutsource}</span>
                  </div>
                  {config.complianceNotes && (
                    <div className="pt-3 border-t border-white/10">
                      <p className="text-xs text-white/40 mb-2">Compliance & Standards:</p>
                      {config.complianceNotes.map((note) => (
                        <div key={note} className="flex items-center gap-1.5 text-xs text-white/50">
                          <Shield className="w-3 h-3 text-[#d4af37]" />
                          <span>{note}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Key Benefits */}
        <section className="max-w-6xl mx-auto px-4 pb-16" data-testid="section-benefits">
          <h2 className="text-2xl font-bold text-white mb-6 text-center">Key Benefits</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {config.keyBenefits.map((benefit) => {
              const BIcon = benefit.icon;
              return (
                <Card key={benefit.title} className="bg-white/5 border-white/10" data-testid={`card-benefit-${benefit.title.toLowerCase().replace(/\s+/g, '-')}`}>
                  <CardContent className="p-5">
                    <BIcon className="w-6 h-6 text-[#d4af37] mb-3" />
                    <h3 className="text-sm font-semibold text-white mb-1">{benefit.title}</h3>
                    <p className="text-xs text-white/50">{benefit.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Equipment Needs */}
        <section className="border-t border-white/10 py-16" data-testid="section-equipment">
          <div className="max-w-6xl mx-auto px-4">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">
              Recommended Equipment for {config.title}
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {config.equipmentNeeds.map((category) => (
                <Card key={category.title} className="bg-white/5 border-white/10" data-testid={`card-equip-${category.title.toLowerCase().replace(/\s+/g, '-')}`}>
                  <CardContent className="p-5">
                    <h3 className="text-base font-semibold text-white mb-3">{category.title}</h3>
                    <div className="space-y-2">
                      {category.items.map((item) => (
                        <div key={item} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3 h-3 text-[#d4af37] mt-0.5 shrink-0" />
                          <span className="text-sm text-white/60">{item}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="text-center mt-8">
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button className="bg-[#d4af37] text-[#09152B] border-[#d4af37] font-semibold px-8" data-testid="button-equip-quote">
                  <Wrench className="w-4 h-4 mr-2" />
                  Get Custom Equipment Package Quote
                </Button>
              </a>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="border-t border-white/10 py-16" data-testid="section-faq">
          <div className="max-w-4xl mx-auto px-4">
            <h2 className="text-2xl font-bold text-white mb-8 text-center">
              Frequently Asked Questions: {config.title} Laundry
            </h2>
            <div className="space-y-4">
              {config.faqItems.map((faq, i) => (
                <Card key={i} className="bg-white/5 border-white/10" data-testid={`card-faq-${i}`}>
                  <CardContent className="p-5">
                    <h3 className="text-base font-semibold text-white mb-2">{faq.question}</h3>
                    <p className="text-sm text-white/60">{faq.answer}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Nationwide Coverage */}
        <section className="border-t border-white/10 py-16" data-testid="section-nationwide">
          <div className="max-w-6xl mx-auto px-4">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold text-white mb-2">
                {config.title} Laundry Equipment Available in All 50 States
              </h2>
              <p className="text-white/40 text-sm">
                Dexter & Continental Girbau equipment shipped, installed, and serviced nationwide
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-1 mb-6">
              {ALL_STATES.map((state) => (
                <Badge key={state} variant="outline" className="border-white/8 text-white/30 text-[9px] no-default-hover-elevate no-default-active-elevate">
                  {state}
                </Badge>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t border-white/10 py-16" data-testid="section-bottom-cta">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              Ready to Equip Your {config.title} Facility?
            </h2>
            <p className="text-white/60 mb-8 max-w-2xl mx-auto">
              Get a free, no-obligation quote for Dexter and Continental Girbau commercial laundry equipment 
              customized for your {config.title.toLowerCase()} operation. Includes design, installation, financing, and 24/7 service.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button className="bg-[#d4af37] text-[#09152B] border-[#d4af37] font-semibold px-8" data-testid="button-bottom-quote">
                  <Phone className="w-4 h-4 mr-2" />
                  Get Free Equipment Quote
                </Button>
              </a>
              <Link href="/on-premise-laundry">
                <Button variant="outline" className="border-[#d4af37]/40 text-[#d4af37] font-semibold px-8" data-testid="button-bottom-all-industries">
                  View All Industries
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
            <p className="text-xs text-white/40">
              Equipment by AAdvantage Laundry Systems, authorized Dexter & Continental Girbau distributor since 1996.
              Turn-key solutions for {config.title.toLowerCase()} facilities in all 50 states.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
