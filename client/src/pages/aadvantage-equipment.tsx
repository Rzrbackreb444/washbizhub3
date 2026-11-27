import { useState } from "react";
import { Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SEO } from "@/components/SEO";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured, getClientId } from "@/lib/analytics";
import {
  Building2, MapPin, Mail, ArrowRight, CheckCircle, Star,
  Wrench, Award, ExternalLink,
  DollarSign, Truck, Hammer, Settings, HardHat,
  PenTool, ShoppingCart, HeartHandshake
} from "lucide-react";

import bigDexterImage from "@assets/big_dexter_laundromat_1767586475578.jpg";
import aadvantageMarketing from "@assets/Aadvantage_Marketing_Material_1765740594242.jpg";

const AFFILIATE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const EQUIPMENT_BRANDS = [
  { name: "Dexter", logo: "DX", description: "Industry-leading commercial washers and dryers with DexterLive remote management" },
  { name: "Continental Girbau", logo: "CG", description: "High-efficiency softmount washers with industry-best extraction" },
  { name: "Maytag Commercial", logo: "MY", description: "Reliable coin-operated and card-ready laundry equipment" },
  { name: "Whirlpool", logo: "WP", description: "Trusted commercial laundry solutions for multi-housing and OPL" },
  { name: "LG Commercial", logo: "LG", description: "Advanced technology washers with smart connectivity" },
  { name: "Econ-O-Wash", logo: "EW", description: "Cost-effective commercial washers for high-volume operations" },
  { name: "Econ-O-Dry", logo: "ED", description: "Efficient commercial dryers engineered for durability" },
  { name: "B&C Technologies", logo: "BC", description: "Industrial washers and dryers for on-premise laundry" },
  { name: "ArtiClean", logo: "AC", description: "Specialty laundry solutions for healthcare and hospitality" },
];

const US_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut",
  "Delaware", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa",
  "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan",
  "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire",
  "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio",
  "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota",
  "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia",
  "Wisconsin", "Wyoming"
];

const SERVICES = [
  {
    icon: ShoppingCart,
    title: "New Equipment",
    desc: "Factory-direct pricing on Dexter, Continental Girbau, Maytag, and 6 more top brands. Every machine backed by manufacturer warranty.",
  },
  {
    icon: Settings,
    title: "Used & Refurbished Equipment",
    desc: "Quality pre-owned commercial washers and dryers inspected and reconditioned by factory-trained technicians. Save 30\u201350% on proven machines.",
  },
  {
    icon: PenTool,
    title: "Store Design & Layout",
    desc: "Professional floor plans optimized for traffic flow, machine density, and revenue per square foot. From concept to CAD-ready blueprints.",
  },
  {
    icon: HardHat,
    title: "Full Builds & Construction",
    desc: "Ground-up laundromat construction from empty shell to grand opening. Plumbing, electrical, venting, flooring, and equipment installation \u2014 managed start to finish.",
  },
  {
    icon: Hammer,
    title: "Retool & Renovation",
    desc: "Replace aging equipment, modernize your layout, add card/app payment, and upgrade utilities. Phased plans available so you never close your doors.",
  },
  {
    icon: HeartHandshake,
    title: "Consultation",
    desc: "One-on-one guidance from industry professionals who have built and retooled hundreds of laundromats. Site selection, feasibility, equipment mix, and ROI projections.",
  },
  {
    icon: DollarSign,
    title: "Financing & Leasing",
    desc: "Equipment financing, SBA loan coordination, and lease-to-own programs. Competitive rates with terms tailored to laundromat cash flow cycles.",
  },
  {
    icon: Wrench,
    title: "Parts & Service",
    desc: "OEM replacement parts for every brand they carry. Factory-trained technicians in your territory for installation, preventive maintenance, and emergency repair.",
  },
  {
    icon: Truck,
    title: "Delivery & Installation",
    desc: "White-glove delivery, professional rigging, utility connections, machine leveling, and operator training. Your equipment arrives ready to earn.",
  },
];

const HOW_IT_WORKS = [
  { step: "1", title: "Fill Out One Form", desc: "Tell them what you need \u2014 new build, retool, parts, service, or just exploring. Takes 2 minutes." },
  { step: "2", title: "Get Matched Locally", desc: "Your inquiry is routed through the EVI Industries network to the right specialist in your territory. All 50 states covered." },
  { step: "3", title: "A Pro Reaches Out", desc: "A laundromat equipment professional contacts you directly \u2014 not a call center, not a chatbot. Someone who knows your market and your machines." },
];

export default function AAdvantageEquipment() {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    businessName: "",
    state: "",
    projectType: "",
    equipmentNeeds: "",
    message: "",
  });

  const submitMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await apiRequest("POST", "/api/leads/equipment-quote", { ...data, clientId: getClientId() });
      const json = await res.json();
      if (data.email) markLeadCaptured(data.email);
      return json;
    },
    onSuccess: () => {
      toast({
        title: "Request Submitted",
        description: "A laundromat equipment professional in your area will reach out shortly.",
      });
      setFormData({
        name: "",
        email: "",
        phone: "",
        businessName: "",
        state: "",
        projectType: "",
        equipmentNeeds: "",
        message: "",
      });
    },
    onError: () => {
      toast({
        title: "Submission Error",
        description: "Please try again or contact us directly.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.phone) {
      toast({
        title: "Required Fields",
        description: "Please fill in your name, email, and phone number.",
        variant: "destructive",
      });
      return;
    }
    submitMutation.mutate(formData);
  };

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      "name": "AAdvantage Laundry Systems",
      "description": "Full-service commercial laundry partner covering all 50 US states through the EVI Industries network. New and used equipment, store design, full builds, retools, consultation, financing, parts, and service for laundromats of every size.",
      "areaServed": { "@type": "Country", "name": "United States" },
      "makesOffer": [
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "New Commercial Laundry Equipment Sales", "description": "Factory-direct pricing on Dexter, Continental Girbau, Maytag, and 6 more commercial laundry brands" } },
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Used & Refurbished Laundromat Equipment", "description": "Inspected and reconditioned commercial washers and dryers at 30-50% savings" } },
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Laundromat Design & Layout", "description": "Professional floor plans optimized for traffic flow and revenue per square foot" } },
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Turnkey Laundromat Construction", "description": "Ground-up laundromat builds from empty shell to grand opening" } },
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Laundromat Retool & Renovation", "description": "Equipment replacement, layout modernization, and payment system upgrades" } },
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Laundromat Equipment Financing", "description": "Equipment financing, SBA loan coordination, and lease-to-own programs" } },
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Commercial Laundry Parts & Service", "description": "OEM parts and factory-trained technicians for preventive maintenance and emergency repair" } },
      ],
      "hasOfferCatalog": {
        "@type": "OfferCatalog",
        "name": "Commercial Laundry Equipment Brands",
        "itemListElement": EQUIPMENT_BRANDS.map(brand => ({
          "@type": "Offer",
          "itemOffered": { "@type": "Product", "name": brand.name, "description": brand.description }
        }))
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "What services does AAdvantage Laundry Systems provide?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "AAdvantage is a full-service laundromat partner offering: new and used commercial laundry equipment, store design and floor plans, turnkey laundromat construction (ground-up builds), retool and renovation projects, equipment financing and SBA loan coordination, OEM parts, preventive maintenance, emergency repair, delivery, installation, and operator training. They serve all 50 US states through the EVI Industries distribution network."
          }
        },
        {
          "@type": "Question",
          "name": "What states does AAdvantage Laundry Systems serve?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "AAdvantage Laundry Systems serves all 50 US states. When you submit an inquiry, it is routed through the EVI Industries network to a laundromat equipment professional in your specific territory who knows your local market."
          }
        },
        {
          "@type": "Question",
          "name": "What commercial laundry equipment brands does AAdvantage carry?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "AAdvantage is an authorized dealer for 9 commercial laundry brands: Dexter, Continental Girbau, Maytag Commercial, Whirlpool, LG Commercial, Econ-O-Wash, Econ-O-Dry, B&C Technologies, and ArtiClean. They sell both new and quality used/refurbished equipment."
          }
        },
        {
          "@type": "Question",
          "name": "Can AAdvantage help me build a laundromat from scratch?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes. AAdvantage handles turnkey laundromat construction from empty shell to grand opening, including store design and layout, plumbing, electrical, venting, flooring, equipment selection, delivery, installation, and operator training. They also coordinate financing for the entire project."
          }
        },
        {
          "@type": "Question",
          "name": "Does AAdvantage sell used laundromat equipment?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes. AAdvantage offers quality pre-owned and refurbished commercial washers and dryers that have been inspected and reconditioned by factory-trained technicians. Used equipment typically costs 30-50% less than new while still providing reliable performance."
          }
        },
        {
          "@type": "Question",
          "name": "Does AAdvantage offer laundromat equipment financing?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes. AAdvantage offers equipment financing, SBA loan coordination, and lease-to-own programs with competitive rates. Terms are structured around laundromat cash flow cycles, and they can help with financing for new builds, retools, and equipment upgrades."
          }
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="AAdvantage Laundry Systems — Equipment, Builds, Retools, Financing & Service | All 50 States"
        description="Full-service laundromat partner: new & used equipment, store design, turnkey builds, retools, financing, parts & service. Dexter, Continental Girbau & 7 more brands. All 50 states through the EVI Industries network."
        canonicalUrl="/aadvantage-equipment"
        ogType="website"
        keywords={[
          "commercial laundry equipment",
          "laundromat equipment supplier",
          "Dexter laundry equipment",
          "Continental Girbau distributor",
          "laundromat equipment financing",
          "laundromat design and layout",
          "turnkey laundromat build",
          "laundromat retool",
          "used laundromat equipment",
          "laundromat construction",
          "commercial washer dryer",
          "laundromat parts and service",
          "AAdvantage laundry systems",
          "EVI Industries laundry",
          "laundromat floor plan design",
          "laundromat renovation",
          "laundromat equipment near me"
        ]}
        structuredData={structuredData}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Equipment", url: "/equipment-hub" },
          { name: "AAdvantage Laundry Systems", url: "/aadvantage-equipment" }
        ]}
        author={{
          name: "AAdvantage Laundry Systems",
          expertise: "Full-Service Commercial Laundry Partner",
          credentials: "Nationwide coverage through EVI Industries. Authorized for Dexter, Continental Girbau, Maytag, Whirlpool, LG, B&C Technologies, ArtiClean. New builds, retools, design, financing, parts & service."
        }}
      />

      {/* Hero Section */}
      <section
        className="relative pt-20 pb-24 overflow-hidden"
        style={{
          backgroundImage: `linear-gradient(to right, rgba(10,22,40,0.97) 0%, rgba(10,22,40,0.85) 40%, rgba(10,22,40,0.6) 100%), url(${bigDexterImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
        data-testid="section-aadvantage-hero"
      >
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            <div>
              <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
                <Star className="w-3 h-3 mr-1" />
                WashBizHub Preferred Partner
              </Badge>
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight" data-testid="text-hero-title">
                Your Full-Service
                <span className="text-[#C8A661]"> Laundromat Partner</span>
              </h1>
              <p className="text-lg text-gray-300 mb-3">
                Not just equipment. AAdvantage Laundry Systems handles everything: new and used equipment, store design, 
                turnkey builds, retools, financing, parts, and service.
              </p>
              <p className="text-base text-gray-400 mb-8">
                All 50 states covered through the EVI Industries network. Fill out one form, and a laundromat professional 
                in your territory reaches out directly.
              </p>

              <div className="flex flex-wrap gap-4 mb-8">
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                  <Button size="lg" className="bg-[#C8A661] border-[#C8A661] text-[#0A1628] font-semibold" data-testid="button-get-started">
                    <Building2 className="w-5 h-5 mr-2" />
                    Get Started — It's Free
                    <ExternalLink className="w-4 h-4 ml-2" />
                  </Button>
                </a>
                <a href="#quote-form">
                  <Button variant="outline" size="lg" className="border-white/30 text-white" data-testid="button-scroll-form">
                    <Mail className="w-5 h-5 mr-2" />
                    Request a Callback
                  </Button>
                </a>
              </div>

              <div className="flex flex-wrap gap-2">
                <Badge className="bg-white/10 text-white/80 border-white/10 text-xs">
                  <MapPin className="w-3 h-3 mr-1" /> All 50 States
                </Badge>
                <Badge className="bg-white/10 text-white/80 border-white/10 text-xs">
                  <ShoppingCart className="w-3 h-3 mr-1" /> New & Used Equipment
                </Badge>
                <Badge className="bg-white/10 text-white/80 border-white/10 text-xs">
                  <PenTool className="w-3 h-3 mr-1" /> Design & Layout
                </Badge>
                <Badge className="bg-white/10 text-white/80 border-white/10 text-xs">
                  <HardHat className="w-3 h-3 mr-1" /> Full Builds
                </Badge>
                <Badge className="bg-white/10 text-white/80 border-white/10 text-xs">
                  <Hammer className="w-3 h-3 mr-1" /> Retools
                </Badge>
                <Badge className="bg-white/10 text-white/80 border-white/10 text-xs">
                  <DollarSign className="w-3 h-3 mr-1" /> Financing
                </Badge>
                <Badge className="bg-white/10 text-white/80 border-white/10 text-xs">
                  <Wrench className="w-3 h-3 mr-1" /> Parts & Service
                </Badge>
              </div>
            </div>

            {/* Quote Form */}
            <Card id="quote-form" className="bg-white/95 backdrop-blur-sm border-0 shadow-2xl" data-testid="card-quote-form">
              <CardHeader className="bg-[#0A1628] text-white rounded-t-lg">
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#C8A661]" />
                  Tell Us What You Need
                </CardTitle>
                <p className="text-sm text-gray-300">A local pro will reach out — not a call center</p>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="John Smith"
                        required
                        data-testid="input-name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">Phone *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="(555) 123-4567"
                        required
                        data-testid="input-phone"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="john@example.com"
                      required
                      data-testid="input-email"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="state">State</Label>
                      <Select value={formData.state} onValueChange={(v) => setFormData({ ...formData, state: v })}>
                        <SelectTrigger data-testid="select-state">
                          <SelectValue placeholder="Select state" />
                        </SelectTrigger>
                        <SelectContent className="max-h-60">
                          {US_STATES.map((state) => (
                            <SelectItem key={state} value={state}>{state}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="projectType">What Do You Need?</Label>
                      <Select value={formData.projectType} onValueChange={(v) => setFormData({ ...formData, projectType: v })}>
                        <SelectTrigger data-testid="select-project">
                          <SelectValue placeholder="Select one" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="new-build">New Laundromat Build</SelectItem>
                          <SelectItem value="retool">Retool / Renovation</SelectItem>
                          <SelectItem value="new-equipment">New Equipment</SelectItem>
                          <SelectItem value="used-equipment">Used / Refurbished Equipment</SelectItem>
                          <SelectItem value="design-layout">Store Design & Layout</SelectItem>
                          <SelectItem value="financing">Financing / Leasing</SelectItem>
                          <SelectItem value="parts-service">Parts & Service</SelectItem>
                          <SelectItem value="consultation">Consultation / Advice</SelectItem>
                          <SelectItem value="other">Something Else</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="message">Tell us about your project</Label>
                    <Textarea
                      id="message"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Number of machines, square footage, timeline, budget range, questions you have..."
                      rows={3}
                      data-testid="textarea-message"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-[#C8A661] border-[#C8A661] text-[#0A1628] font-semibold"
                    disabled={submitMutation.isPending}
                    data-testid="button-submit-quote"
                  >
                    {submitMutation.isPending ? "Submitting..." : "Submit \u2014 A Pro Will Reach Out"}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>

                  <p className="text-xs text-center text-muted-foreground">
                    Your inquiry goes to a laundromat equipment professional in your area. Free, no obligation.
                  </p>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 bg-muted/30" data-testid="section-how-it-works">
        <div className="max-w-5xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-3">One Form. Your Territory. A Real Pro.</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              AAdvantage is backed by the EVI Industries distribution network \u2014 the largest commercial laundry distributor in North America.
              Your inquiry gets routed to the right person in your area who actually knows laundromats.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((item, i) => (
              <div key={i} className="text-center" data-testid={`step-${i}`}>
                <div className="w-14 h-14 rounded-full bg-[#C8A661] text-[#0A1628] flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                  {item.step}
                </div>
                <h3 className="font-bold text-lg mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Full Services Grid */}
      <section className="py-16" data-testid="section-services">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-12">
            <Badge className="mb-3 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
              Full-Service Partner
            </Badge>
            <h2 className="text-3xl font-bold mb-3">Everything You Need Under One Roof</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Whether you're buying your first washer or building a 10,000 sq ft store from the ground up, 
              AAdvantage handles it. Equipment is just the beginning.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((service, i) => (
              <Card key={i} className="hover-elevate" data-testid={`card-service-${i}`}>
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-lg bg-[#C8A661]/10 flex items-center justify-center mb-4">
                    <service.icon className="w-6 h-6 text-[#C8A661]" />
                  </div>
                  <h3 className="font-bold mb-2">{service.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{service.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="text-center mt-10">
            <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
              <Button size="lg" className="bg-[#C8A661] border-[#C8A661] text-[#0A1628] font-semibold" data-testid="button-services-cta">
                Tell Us What You Need
                <ExternalLink className="w-4 h-4 ml-2" />
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Brands Section */}
      <section className="py-16 bg-muted/30" data-testid="section-brands">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-3">9 Authorized Equipment Brands</h2>
          <p className="text-center text-muted-foreground mb-10 max-w-2xl mx-auto">
            Factory-authorized for the industry's most trusted names \u2014 new and used inventory available
          </p>
          <div className="grid grid-cols-3 md:grid-cols-3 lg:grid-cols-9 gap-3">
            {EQUIPMENT_BRANDS.map((brand) => (
              <Card key={brand.name} className="text-center hover-elevate" data-testid={`card-brand-${brand.logo}`}>
                <CardContent className="py-4 px-2">
                  <div className="w-12 h-12 rounded-full bg-[#0A1628] flex items-center justify-center mx-auto mb-2">
                    <span className="text-lg font-bold text-[#C8A661]">{brand.logo}</span>
                  </div>
                  <h3 className="font-bold text-xs leading-tight">{brand.name}</h3>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Who This Is For */}
      <section className="py-16 bg-[#0A1628]" data-testid="section-who-for">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
                Built for Every Stage
              </Badge>
              <h2 className="text-3xl font-bold text-white mb-6">Whether You're Starting, Growing, or Upgrading</h2>
              <div className="space-y-4 mb-8">
                {[
                  { label: "First-time buyers", desc: "Need help figuring out what to buy, how to lay it out, and how to pay for it? That's exactly what they do." },
                  { label: "Owners retooling", desc: "Replace aging equipment, add card readers, optimize your layout \u2014 they build phased plans so you never close your doors." },
                  { label: "Investors building new", desc: "From empty shell to grand opening. Site design, equipment, construction, financing \u2014 the whole project managed." },
                  { label: "Multi-location operators", desc: "Bulk pricing, fleet management, standardized builds across locations, and dedicated account reps." },
                  { label: "Anyone who needs parts or service", desc: "OEM parts for every brand they carry. Factory-trained techs in your territory for maintenance and emergency repair." },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-[#C8A661] mt-0.5 shrink-0" />
                    <div>
                      <span className="text-white font-semibold">{item.label}:</span>
                      <span className="text-gray-400 ml-1">{item.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="bg-[#C8A661] border-[#C8A661] text-[#0A1628] font-semibold" data-testid="button-who-cta">
                  Get Started \u2014 Free, No Obligation
                  <ExternalLink className="w-4 h-4 ml-2" />
                </Button>
              </a>
            </div>
            <div className="relative">
              <img
                src={aadvantageMarketing}
                alt="AAdvantage Laundry Systems \u2014 Full-Service Laundromat Partner"
                className="rounded-xl shadow-2xl w-full"
                loading="lazy"
              />
              <div className="absolute bottom-4 left-4 right-4 bg-black/70 backdrop-blur-sm rounded-lg px-4 py-3 flex items-center gap-3">
                <Award className="w-5 h-5 text-[#C8A661] shrink-0" />
                <p className="text-white text-sm font-medium">Backed by EVI Industries \u2014 the largest commercial laundry distributor in North America</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Budget Alternative — Blue Whale cross-link */}
      <section className="py-12 bg-muted/30" data-testid="section-blue-whale-alt">
        <div className="max-w-5xl mx-auto px-6 lg:px-8">
          <Card className="overflow-hidden border-2 border-[#042A71]/20">
            <div className="grid md:grid-cols-5 gap-0">
              <div className="md:col-span-2 bg-[#042A71] text-white p-6 md:p-8 flex flex-col justify-center">
                <Badge className="bg-[#FF1418] hover:bg-[#FF1418] text-white border-0 self-start mb-3 rounded-full font-bold">BUDGET OPTION</Badge>
                <h3 className="text-2xl font-bold mb-2">On a tighter budget?</h3>
                <p className="text-blue-100 text-sm">Larry's Blue Whale line is the equipment-only alternative with published prices.</p>
              </div>
              <div className="md:col-span-3 p-6 md:p-8">
                <div className="grid grid-cols-3 gap-3 mb-5">
                  <div className="text-center"><div className="text-2xl font-bold text-foreground tabular-nums">$3,895</div><div className="text-xs text-muted-foreground">30-LB washer</div></div>
                  <div className="text-center"><div className="text-2xl font-bold text-foreground tabular-nums">$4,433</div><div className="text-xs text-muted-foreground">40-LB washer</div></div>
                  <div className="text-center"><div className="text-2xl font-bold text-foreground tabular-nums">$5,312</div><div className="text-xs text-muted-foreground">60-LB washer</div></div>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  200g hard-mount washers, stainless stack dryers, 95% Speed Queen parts compatibility. Equipment only — no design, install, or financing. Many WashBizHub buyers run both: AAdvantage for the flagship store, Blue Whale for budget retools.
                </p>
                <Button className="rounded-full bg-[#042A71] hover:bg-[#031f55] text-white font-semibold" asChild data-testid="button-see-blue-whale">
                  <Link href="/bluewhaleusa">See Blue Whale USA Pricing<ArrowRight className="ml-2 h-4 w-4" /></Link>
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Related Resources */}
      <section className="py-16" data-testid="section-resources">
        <div className="max-w-5xl mx-auto px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-3">Learn Before You Buy</h2>
          <p className="text-center text-muted-foreground mb-10 max-w-2xl mx-auto">
            Free guides from WashBizHub to help you make smarter equipment and business decisions
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { href: "/blog/how-to-start-laundromat-business-2025-complete-guide", label: "How to Start a Laundromat (2026)", desc: "Complete startup guide covering costs, equipment, location, and financing" },
              { href: "/blog/laundromat-equipment-retool-guide-2026", label: "Complete Retool Guide", desc: "When to retool, what it costs, and how to do it without closing" },
              { href: "/blog/how-to-plan-and-build-a-new-laundromat-from-scratch", label: "Build a Laundromat From Scratch", desc: "Ground-up construction guide from site selection to grand opening" },
              { href: "/retool-calculator", label: "Retool ROI Calculator", desc: "Compare old vs. new equipment economics with financing scenarios" },
              { href: "/equipment-hub", label: "Equipment Hub", desc: "Compare brands, specs, and pricing for commercial washers and dryers" },
              { href: "/blog/laundromat-equipment-financing-guide-2026", label: "Equipment Financing Guide", desc: "Every financing option, rate, and strategy for 2026" },
            ].map((link, i) => (
              <Link key={i} href={link.href}>
                <Card className="hover-elevate h-full" data-testid={`card-resource-${i}`}>
                  <CardContent className="pt-5 pb-4">
                    <h3 className="font-bold text-sm mb-1">{link.label}</h3>
                    <p className="text-xs text-muted-foreground mb-2">{link.desc}</p>
                    <span className="text-[#C8A661] text-xs font-medium flex items-center gap-1">
                      Read Guide <ArrowRight className="h-3 w-3" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 bg-gradient-to-r from-[#C8A661] to-[#B8964F]" data-testid="section-cta">
        <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-[#0A1628] mb-4">Ready to Talk to a Laundromat Pro?</h2>
          <p className="text-[#0A1628]/80 mb-3 text-lg">
            Equipment, design, builds, retools, financing, parts, service \u2014 whatever you need.
          </p>
          <p className="text-[#0A1628]/60 mb-8">
            One form. All 50 states. A real professional in your territory will reach out.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
              <Button size="lg" className="bg-[#0A1628] border-[#0A1628] text-white" data-testid="button-final-cta">
                Get Started Free
                <ExternalLink className="w-4 h-4 ml-2" />
              </Button>
            </a>
            <Link href="/equipment-hub">
              <Button size="lg" variant="outline" className="border-[#0A1628] text-[#0A1628]" data-testid="button-browse-guides">
                Browse Equipment Guides
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
