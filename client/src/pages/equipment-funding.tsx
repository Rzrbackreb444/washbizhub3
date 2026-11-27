import { Link } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2, DollarSign, ArrowRight, Clock, Shield,
  FileText, ChevronRight, Wrench, Zap, Star, Phone
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import heroBg from '@assets/Untitled_design_1772165390879.png';

const AFFILIATE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const EQUIPMENT_TYPES = [
  { name: "Commercial Front-Load Washers", note: "Dexter T-300, T-350, T-400, T-450, T-600, T-900" },
  { name: "Stack Washer-Dryers", note: "Space-efficient Dexter combo units" },
  { name: "Commercial Gas & Electric Dryers", note: "Dexter T-30x2, T-50, T-80 high-capacity dryers" },
  { name: "Coin & Card Payment Systems", note: "CCI, Setomatic, ESD" },
  { name: "Water Heating Systems", note: "Tank & tankless, solar" },
  { name: "Complete Store Build-Outs", note: "Full turn-key equipment packages via AAdvantage" },
];

const FAQS = [
  {
    q: "What credit score do I need for equipment financing?",
    a: "AAdvantage Laundry Systems works with multiple financing options through Dexter Financial and other lending programs. Most equipment financing programs accept credit scores of 600+, with flexible terms available for qualified applicants."
  },
  {
    q: "Can I finance a complete laundromat build-out?",
    a: "Yes. AAdvantage Laundry Systems specializes in complete turn-key packages — Dexter washers, dryers, payment systems, water heaters, and full store design — bundled into a single financing solution. They handle equipment, layout, and funding all in one place."
  },
  {
    q: "How fast can I get equipment funded?",
    a: "Dexter Financial and AAdvantage's lending partners offer fast approvals, often within 24–48 hours for qualified applicants. Having your equipment quote and financial documents ready speeds up the process significantly."
  },
  {
    q: "Do I need a down payment?",
    a: "Many equipment financing programs offer low or no down payment for qualified applicants. Dexter Financial offers competitive terms, and AAdvantage can help you find the best structure for your situation."
  },
  {
    q: "Can I finance used laundromat equipment?",
    a: "Yes. Most lenders finance quality used commercial laundry equipment that is in good working condition and has remaining useful life equal to or greater than the loan term. AAdvantage can also help you evaluate whether new Dexter equipment may be more cost-effective long-term."
  }
];

export default function EquipmentFunding() {
  return (
    <>
      <SEO
        title="Equipment Financing — AAdvantage + Dexter Financial"
        description="Finance commercial laundry equipment through AAdvantage Laundry Systems and Dexter Financial. Application takes 5 minutes. All 50 states."
        canonicalUrl="/equipment-funding"
        keywords={[
          'laundromat equipment financing',
          'commercial washer dryer financing',
          'laundromat equipment loan',
          'coin laundry equipment financing',
          'dexter laundromat financing',
          'dexter financial laundromat',
          'aadvantage laundry systems financing',
          'equipment lease laundromat'
        ]}
        faqs={FAQS.map(f => ({ question: f.q, answer: f.a }))}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Funding", url: "/funding" },
          { name: "Equipment Financing", url: "/equipment-funding" }
        ]}
      />

      <div className="min-h-screen bg-background">

        <section className="relative min-h-[500px] flex items-center overflow-hidden">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${heroBg})` }} />
          <div className="absolute inset-0 bg-[#09152B]/90" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09152B] via-transparent to-[#09152B]/60" />
          <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8 py-20 w-full">
            <div className="max-w-2xl">
              <Badge className="mb-6 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/40">
                <Wrench className="w-3 h-3 mr-1.5" />
                AAdvantage Laundry Systems + Dexter Financial
              </Badge>
              <h1 className="text-5xl md:text-6xl font-black text-white mb-4 leading-tight tracking-tight uppercase" style={{ fontFamily: 'Bebas Neue, Impact, sans-serif' }}>
                Equipment Financing<br />
                <span className="text-[#C8A661]">Done Right</span>
              </h1>
              <p className="text-xl text-gray-200 mb-8 max-w-xl">
                Finance Dexter washers, dryers, and complete build-outs through AAdvantage Laundry Systems. Factory-direct pricing with flexible financing terms. Equipment serves as collateral — easier approval than unsecured loans.
              </p>
              <div className="flex flex-wrap gap-3 mb-8">
                {["Factory-Direct Pricing", "Flexible Financing Terms", "Nationwide Coverage"].map(t => (
                  <div key={t} className="flex items-center gap-2 text-white text-sm bg-white/10 backdrop-blur-sm rounded-md px-3 py-2">
                    <CheckCircle2 className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                    {t}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-4">
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                  <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-bold text-base px-8" data-testid="button-hero-apply">
                    Get Equipment Financing
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </a>
                <Link href="/funding">
                  <Button size="lg" variant="outline" className="border-white/50 text-white backdrop-blur-sm">
                    All Funding Types
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className="bg-[#09152B] border-b border-[#C8A661]/20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8 py-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { value: "Nationwide", label: "Coverage Area" },
                { value: "Factory-Direct", label: "Dexter Pricing" },
                { value: "Flexible", label: "Financing Terms" },
                { value: "One-Stop", label: "Equipment + Funding + Design" }
              ].map((s, i) => (
                <div key={i} className="text-center py-2">
                  <div className="text-xl font-bold text-[#C8A661]">{s.value}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <section className="py-14 bg-muted/30">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold mb-2">What Can Be Financed</h2>
              <p className="text-muted-foreground">If it goes in a laundromat, AAdvantage can finance it.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {EQUIPMENT_TYPES.map((eq, i) => (
                <div key={i} className="bg-card border rounded-lg p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#C8A661] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm text-foreground">{eq.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{eq.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 md:py-20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 text-[#C8A661] border-[#C8A661]/40">Your Equipment Partner</Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-3">Why Finance Through AAdvantage</h2>
              <p className="text-muted-foreground text-lg">Factory-direct Dexter equipment with built-in financing — everything under one roof.</p>
            </div>

            <div className="space-y-6">
              <Card className="overflow-visible border-2 border-[#C8A661]/60">
                <CardContent className="p-6 md:p-8">
                  <div className="flex flex-col md:flex-row md:items-start gap-6">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3 flex-wrap">
                        <Badge className="bg-[#C8A661] text-[#09152B] font-bold">Authorized Dexter Distributor</Badge>
                        <Badge variant="outline">Nationwide Coverage</Badge>
                      </div>
                      <h3 className="text-2xl font-bold mb-1">AAdvantage Laundry Systems + Dexter Financial</h3>
                      <p className="text-muted-foreground text-sm mb-4">AAdvantage is an authorized Dexter distributor offering factory-direct pricing on commercial laundry equipment. Combined with Dexter Financial's flexible lending programs, you get equipment, financing, and store design all from one trusted partner.</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        {[
                          { label: "Equipment", value: "Dexter Factory-Direct" },
                          { label: "Financing", value: "Flexible Terms" },
                          { label: "Design", value: "Full Store Layout" },
                          { label: "Support", value: "Nationwide Service" }
                        ].map((d, i) => (
                          <div key={i} className="bg-muted/40 rounded-lg p-3 text-center">
                            <div className="text-sm font-bold text-[#C8A661]">{d.value}</div>
                            <div className="text-xs text-muted-foreground mt-0.5">{d.label}</div>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-1.5">
                        {[
                          "Factory-direct pricing on all Dexter equipment",
                          "Dexter Financial lending programs with competitive rates",
                          "Complete turn-key store build-out packages",
                          "Professional store design and equipment layout",
                          "Ongoing service and maintenance support"
                        ].map((r, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                            <span>{r}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="md:w-52 flex-shrink-0">
                      <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                        <Button className="w-full bg-[#C8A661] text-[#09152B] font-bold mb-3" size="lg" data-testid="button-apply-aadvantage">
                          Talk to AAdvantage
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </a>
                      <p className="text-xs text-muted-foreground text-center">Free consultation · No obligation</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="py-16 bg-muted/30">
          <div className="max-w-4xl mx-auto px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-center mb-10">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {FAQS.map((faq, i) => (
                <Card key={i} className="bg-card" data-testid={`card-faq-${i}`}>
                  <CardContent className="p-6">
                    <h3 className="font-bold text-foreground mb-2 flex items-start gap-2">
                      <ChevronRight className="w-4 h-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                      {faq.q}
                    </h3>
                    <p className="text-muted-foreground text-sm pl-6">{faq.a}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 bg-[#09152B]">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Ready to Get Your Equipment Funded?</h2>
            <p className="text-gray-300 text-lg mb-8 max-w-2xl mx-auto">
              AAdvantage Laundry Systems offers factory-direct Dexter equipment with flexible financing through Dexter Financial. Get a free consultation and equipment quote today.
            </p>
            <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
              <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-bold px-10 text-base" data-testid="button-bottom-apply">
                Get Equipment Financing Now
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </a>
            <p className="text-gray-500 text-xs mt-4">WashBizHub earns a referral fee from partner links. All lending decisions made by the lender. Not a guarantee of approval.</p>
          </div>
        </section>

        <section className="py-12 border-t">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <p className="text-center text-muted-foreground text-sm mb-6 font-medium uppercase tracking-wider">Other Funding Types</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Startup Funding", href: "/startup-funding" },
                { label: "Acquisitions & SBA", href: "/acquisitions-funding" },
                { label: "Commercial Real Estate", href: "/real-estate-funding" },
                { label: "Fast Cash / Working Capital", href: "/fast-cash-funding" },
              ].map((item, i) => (
                <Link key={i} href={item.href}>
                  <Button variant="outline" className="w-full justify-between" data-testid={`link-funding-type-${i}`}>
                    {item.label}
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
