import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured, getClientId } from "@/lib/analytics";
import { useToast } from "@/hooks/use-toast";
import {
  Calendar, Clock, DollarSign, CheckCircle, MessageSquare, TrendingUp,
  Phone, Star, Award, Crown, Zap, Shield, Users, Video,
  Quote, MapPin, Mail, BookOpen, AlertTriangle, BadgeCheck, Flame, ExternalLink
} from "lucide-react";
import { SEO } from "@/components/SEO";
import { Link } from "wouter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from "@/components/ui/accordion";
import larryLarsenPhoto from "@assets/image_1765341641648.png";

const CONSULT_EMAIL = "consult@washbizhub.com";

const CONSULTATION_PACKAGES = {
  quick_call: {
    name: 'Quick Call',
    duration: 30,
    price: 19700,
    priceDisplay: '$197',
    description: '30-minute focused advice session with Larry',
    popular: false,
    icon: Phone,
    features: [
      'Direct call with Larry Larsen',
      'Focused advice on a specific topic',
      'Quick questions answered by a 50-year veteran',
      'Email follow-up summary with key takeaways',
    ]
  },
  strategy_session: {
    name: 'Strategy Session',
    duration: 60,
    price: 39700,
    priceDisplay: '$397',
    description: '1-hour deep dive with Larry on your deal',
    popular: true,
    icon: MessageSquare,
    features: [
      'Full 1-hour session with Larry Larsen',
      'Comprehensive due diligence review',
      'Market & location analysis',
      'Equipment evaluation & recommendations',
      'Lease red flag identification',
      'Detailed email follow-up with action plan',
    ]
  },
  vip_annual: {
    name: 'VIP Annual',
    duration: 60,
    price: 199700,
    priceDisplay: '$1,997',
    period: '/year',
    description: 'Unlimited access to Larry for 12 months',
    popular: false,
    icon: Crown,
    features: [
      'Unlimited email questions all year',
      'Priority phone access to Larry',
      '4 one-hour strategy sessions included',
      'Quarterly business reviews',
      'Direct access — no gatekeepers',
    ]
  },
  enterprise: {
    name: 'Enterprise Retainer',
    duration: 60,
    price: 499700,
    priceDisplay: '$4,997',
    period: '/year',
    description: 'Full advisory relationship with Larry',
    popular: false,
    icon: Shield,
    features: [
      'Everything in VIP Annual',
      'Monthly 1-hour sessions',
      'Site visit (within California)',
      'Priority expert witness services',
      'Multi-store consultation',
      'Investment opportunity alerts',
    ]
  }
};

const consultationSchema = z.object({
  packageType: z.string().min(1, "Please select a package"),
  consultationType: z.string().min(1, "Please select a consultation type"),
  businessStage: z.string().min(1, "Please select your business stage"),
  name: z.string().min(2, "Please enter your full name"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().optional(),
  location: z.string().optional(),
  budget: z.string().optional(),
  timeline: z.string().optional(),
  message: z.string().min(10, "Please tell us more about your needs"),
  preferredDate: z.string().optional(),
});

type ConsultationForm = z.infer<typeof consultationSchema>;

const consultationTypes = [
  { value: "site_selection", label: "Site Selection & Location Analysis", icon: TrendingUp },
  { value: "due_diligence", label: "Due Diligence & Pre-Purchase Review", icon: CheckCircle },
  { value: "business_plan", label: "Business Plan Development", icon: MessageSquare },
  { value: "equipment", label: "Equipment Selection & Layout", icon: Zap },
  { value: "operations", label: "Operations & Efficiency", icon: Clock },
  { value: "lease_analysis", label: "Lease Analysis & Negotiation", icon: Shield },
  { value: "marketing", label: "Marketing & Customer Acquisition", icon: Users },
  { value: "exit_strategy", label: "Exit Strategy & Business Sale", icon: DollarSign },
];

const businessStages = [
  { value: "researching", label: "Just Researching" },
  { value: "planning", label: "Planning to Start" },
  { value: "acquiring", label: "Acquiring a Laundromat" },
  { value: "operating", label: "Currently Operating" },
  { value: "expanding", label: "Expanding / Multi-Store" },
  { value: "selling", label: "Planning to Sell" },
];

export default function Consultation() {
  const { toast } = useToast();
  const [selectedPackage, setSelectedPackage] = useState<string>('strategy_session');
  const [submitted, setSubmitted] = useState(false);
  const [step, setStep] = useState<'packages' | 'form'>('packages');

  const form = useForm<ConsultationForm>({
    resolver: zodResolver(consultationSchema),
    defaultValues: {
      packageType: "strategy_session",
      consultationType: "",
      businessStage: "",
      name: "",
      email: "",
      phone: "",
      location: "",
      budget: "",
      timeline: "",
      message: "",
      preferredDate: "",
    },
    mode: "onTouched",
  });

  const submitMutation = useMutation({
    mutationFn: async (data: ConsultationForm) => {
      const pkg = CONSULTATION_PACKAGES[data.packageType as keyof typeof CONSULTATION_PACKAGES];
      
      const typeMap: Record<string, string> = {
        quick_call: "phone",
        strategy_session: "video",
        vip_annual: "deep-dive",
        enterprise: "vip-day"
      };
      const consultationType = typeMap[data.packageType] || "video";
      const scheduledAt = data.preferredDate 
        ? new Date(data.preferredDate).toISOString() 
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // Default to 1 week from now
      
      const response = await apiRequest("POST", "/api/larry/consultations/book", {
        clientName: data.name,
        clientEmail: data.email,
        clientPhone: data.phone,
        consultationType,
        scheduledAt,
        notes: data.message,
        source: "consultation-page",
        clientId: getClientId(),
      });
      const json = await response.json();
      if (data.email) markLeadCaptured(data.email);
      return json;
    },
    onSuccess: () => {
      setSubmitted(true);
      toast({
        title: "Consultation Request Submitted",
        description: "Larry will contact you within 24 hours to schedule your session",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Submission Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handlePackageSelect = (pkgKey: string) => {
    setSelectedPackage(pkgKey);
    form.setValue('packageType', pkgKey);
    setStep('form');
  };

  if (submitted) {
    const pkg = CONSULTATION_PACKAGES[selectedPackage as keyof typeof CONSULTATION_PACKAGES];
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <Card className="max-w-2xl w-full">
          <CardContent className="text-center py-12">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-500" />
            </div>
            <h2 className="text-3xl font-bold mb-4" data-testid="text-success-title">Request Received!</h2>
            <p className="text-lg text-muted-foreground mb-6">
              Thank you for booking the <span className="font-semibold text-foreground">{pkg.name}</span>.
              Larry will personally review your request and contact you within 24 hours.
            </p>
            <div className="bg-muted p-6 rounded-lg mb-6">
              <h3 className="font-semibold mb-4">What Happens Next:</h3>
              <ul className="text-left space-y-3 text-muted-foreground">
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Larry will call or email you within 24 hours to confirm your consultation</span>
                </li>
                <li className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-[#C8A661] mt-0.5 flex-shrink-0" />
                  <span>You'll receive a calendar invite with Google Meet video link</span>
                </li>
                <li className="flex items-start gap-3">
                  <DollarSign className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Secure payment link ({pkg.priceDisplay}) will be sent before your session</span>
                </li>
                <li className="flex items-start gap-3">
                  <Video className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
                  <span>Prepare your questions for your {pkg.duration}-minute session</span>
                </li>
              </ul>
            </div>
            <div className="flex gap-4 justify-center">
              <Button onClick={() => { setSubmitted(false); setStep('packages'); }} variant="outline" data-testid="button-book-another">
                Book Another Consultation
              </Button>
              <Link href="/larry-larsen">
                <Button variant="default" data-testid="link-meet-larry">
                  Meet Larry Larsen
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Book a Consultation with Larry Larsen — 50+ Years Exp."
        description="One-on-one expert consultation with Larry Larsen. Valuations, acquisitions, equipment selection, lease negotiation, and operational strategy."
        canonicalUrl="/consultation"
        keywords={[
          "laundromat consultation",
          "Larry Larsen consultant",
          "laundromat expert",
          "laundromat due diligence",
          "coin laundry consultant",
          "laundromat business advisor",
          "laundromat acquisition help",
          "laundromat industry expert"
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Services", url: "/resources" },
          { name: "Expert Consultation", url: "/consultation" }
        ]}
        faqs={[
          {
            question: "How much does a consultation with Larry Larsen cost?",
            answer: "Consultations with Larry Larsen start at $197 for a 30-minute Quick Call. The 1-hour Strategy Session is $397 (most popular). VIP Annual is $1,997/year for unlimited questions and 4 sessions. Enterprise Retainer is $4,997/year for full advisory. All inquiries go to consult@washbizhub.com."
          },
          {
            question: "What is Larry Larsen's background?",
            answer: "Larry 'Laundromat Larry' Larsen has over 50 years in the laundromat industry, has owned and operated 50+ laundromats, and designed/built 135+ stores. He's a recognized expert witness and trusted industry advisor based in Orange County, California."
          },
          {
            question: "What topics can I discuss during the consultation?",
            answer: "You can discuss site selection, due diligence, lease analysis, equipment selection, store design, operations optimization, marketing strategies, exit planning, and multi-store expansion."
          }
        ]}
        author={{
          name: "Larry 'Laundromat Larry' Larsen",
          expertise: "Laundromat Industry Expert - 50+ Years Experience",
          credentials: "50+ laundromats owned, 135+ stores designed, recognized expert witness"
        }}
        productOffers={Object.entries(CONSULTATION_PACKAGES).map(([key, pkg]) => ({
          name: pkg.name,
          description: pkg.description,
          price: (pkg.price / 100).toString(),
          priceCurrency: "USD",
          availability: "InStock"
        }))}
      />

      {/* ─── HERO: Larry-led, photo first ─────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0A1628] via-[#0d1d36] to-[#0A1628]">
        <div className="absolute inset-0 opacity-[0.04] bg-[radial-gradient(circle_at_30%_20%,#C8A661_0%,transparent_50%),radial-gradient(circle_at_80%_80%,#C8A661_0%,transparent_50%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="grid lg:grid-cols-[auto_1fr] gap-10 lg:gap-14 items-center">
            {/* Photo column */}
            <div className="flex justify-center lg:justify-start">
              <div className="relative">
                <div className="absolute -inset-1 bg-gradient-to-br from-[#C8A661] to-[#a8884b] rounded-full blur-md opacity-60" />
                <Avatar className="relative w-48 h-48 md:w-56 md:h-56 border-4 border-[#C8A661] shadow-2xl">
                  <AvatarImage src={larryLarsenPhoto} alt="Larry 'Laundromat Larry' Larsen" className="object-cover" />
                  <AvatarFallback className="bg-[#C8A661] text-[#0A1628] text-6xl font-bold">LL</AvatarFallback>
                </Avatar>
                <Badge className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-[#C8A661] text-[#0A1628] font-bold px-3 py-1 shadow-lg whitespace-nowrap">
                  <BadgeCheck className="w-3.5 h-3.5 mr-1" />
                  Verified Industry Partner
                </Badge>
              </div>
            </div>

            {/* Copy column */}
            <div className="text-center lg:text-left">
              <Badge variant="outline" className="border-[#C8A661]/50 text-[#C8A661] mb-4">
                <Flame className="w-3 h-3 mr-1.5" />
                Limited — Larry takes a max of 8 calls per week
              </Badge>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-[1.1] tracking-tight">
                Talk to the guy <span className="text-[#C8A661]">brokers and lenders</span> quietly call when a deal gets complicated.
              </h1>
              <p className="mt-5 text-lg md:text-xl text-white/80 leading-relaxed max-w-2xl">
                Larry "Laundromat Larry" Larsen — 50+ years in. 50+ stores owned. 135+ stores designed. 300+ deals brokered. One phone call, then you'll know whether to write the offer, renegotiate, or walk away.
              </p>

              {/* Stat strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8">
                {[
                  { v: "50+", l: "Years in" },
                  { v: "135+", l: "Stores designed" },
                  { v: "300+", l: "Deals brokered" },
                  { v: "$50K+", l: "Avg client savings" },
                ].map((s) => (
                  <div key={s.l} className="bg-white/[0.04] border border-[#C8A661]/20 rounded-md px-3 py-3 text-center lg:text-left">
                    <div className="text-2xl md:text-3xl font-bold text-[#C8A661]">{s.v}</div>
                    <div className="text-xs text-white/60 uppercase tracking-wide mt-0.5">{s.l}</div>
                  </div>
                ))}
              </div>

              {/* CTA row */}
              <div className="flex flex-col sm:flex-row gap-3 mt-8 justify-center lg:justify-start">
                <Button
                  size="lg"
                  className="bg-[#C8A661] hover:bg-[#C8A661] text-black font-bold"
                  onClick={() => {
                    document.getElementById("consultation-packages")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  data-testid="button-hero-book"
                >
                  Book a Session →
                </Button>
                <Link href="/larry-larsen">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white/30 bg-white/[0.06] text-white backdrop-blur-sm hover:bg-white/10"
                    data-testid="button-hero-meet-larry"
                  >
                    Meet Larry First
                  </Button>
                </Link>
              </div>

              {/* Risk reversal strip */}
              <div className="mt-6 flex items-center gap-2 text-sm text-white/60 justify-center lg:justify-start">
                <Shield className="w-4 h-4 text-[#C8A661]" />
                <span>100% money-back if you don't get 10× the call's value in actionable advice.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── "Why call Larry" 3-up trust strip ────────────────────────── */}
      <section className="bg-muted/40 border-y border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid md:grid-cols-3 gap-6">
          {[
            {
              icon: AlertTriangle,
              title: "Before you sign anything",
              body: "Most calls are 'I'm about to wire $400K — am I missing something?' Larry has reviewed 300+ deals. He'll tell you in 30 minutes.",
            },
            {
              icon: TrendingUp,
              title: "After you own it",
              body: "Margins flat? Vend pricing wrong? Lease about to expire? Bring the numbers, leave with a 90-day plan.",
            },
            {
              icon: Shield,
              title: "Expert witness",
              body: "Lender disputes, partner disputes, valuation disagreements. Larry has testified and the courts know his name.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex gap-4">
                <div className="w-11 h-11 rounded-full bg-[#C8A661]/10 border border-[#C8A661]/30 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-5 h-5 text-[#C8A661]" />
                </div>
                <div>
                  <div className="font-semibold text-foreground">{item.title}</div>
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{item.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div id="consultation-packages" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 scroll-mt-16">

        {step === 'packages' && (
          <>
            <div className="text-center mb-10">
              <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661] mb-3">
                Pricing
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-3">Pick your package</h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                A typical due-diligence consultant charges $2,500+ per address. Larry starts at $197.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
              {Object.entries(CONSULTATION_PACKAGES).map(([key, pkg]) => {
                const IconComponent = pkg.icon;
                return (
                  <Card 
                    key={key}
                    className={`relative cursor-pointer transition-all hover-elevate ${
                      selectedPackage === key ? 'ring-2 ring-[#C8A661]' : ''
                    } ${pkg.popular ? 'border-[#C8A661]' : ''}`}
                    onClick={() => handlePackageSelect(key)}
                    data-testid={`card-package-${key}`}
                  >
                    {pkg.popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge className="bg-[#C8A661] text-black font-semibold">
                          <Star className="w-3 h-3 mr-1" />
                          Most Popular
                        </Badge>
                      </div>
                    )}
                    <CardHeader className="text-center pb-2">
                      <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[#C8A661]/10 flex items-center justify-center">
                        <IconComponent className="w-6 h-6 text-[#C8A661]" />
                      </div>
                      <CardTitle className="text-lg">{pkg.name}</CardTitle>
                      <div className="mt-2">
                        <span className="text-3xl font-bold">{pkg.priceDisplay}</span>
                        {pkg.period && <span className="text-muted-foreground text-sm">{pkg.period}</span>}
                      </div>
                      <CardDescription className="mt-1">{pkg.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2 text-sm">
                        {pkg.features.map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                            <span className="text-muted-foreground">{feature}</span>
                          </li>
                        ))}
                      </ul>
                      <Button 
                        className="w-full mt-4" 
                        variant={pkg.popular ? "default" : "outline"}
                        data-testid={`button-select-${key}`}
                      >
                        Select Package
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}

        {step === 'form' && (
          <>
            <div className="flex items-center justify-between mb-6">
              <Button variant="ghost" onClick={() => setStep('packages')} data-testid="button-back">
                Back to Packages
              </Button>
              <Badge variant="outline" className="text-[#C8A661] border-[#C8A661]">
                {CONSULTATION_PACKAGES[selectedPackage as keyof typeof CONSULTATION_PACKAGES].name} - {CONSULTATION_PACKAGES[selectedPackage as keyof typeof CONSULTATION_PACKAGES].priceDisplay}
              </Badge>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Complete Your Booking</CardTitle>
                <CardDescription>
                  Fill out the form below and Larry will contact you within 24 hours to schedule your session
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit((data) => submitMutation.mutate(data))} className="space-y-6">
                    <input type="hidden" {...form.register('packageType')} />

                    <div className="grid md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="consultationType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>What would you like to discuss?</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-consultation-type">
                                  <SelectValue placeholder="Select topic" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {consultationTypes.map((type) => (
                                  <SelectItem key={type.value} value={type.value}>
                                    {type.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="businessStage"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Where are you in your journey?</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-business-stage">
                                  <SelectValue placeholder="Select stage" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {businessStages.map((stage) => (
                                  <SelectItem key={stage.value} value={stage.value}>
                                    {stage.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Full Name</FormLabel>
                            <FormControl>
                              <Input placeholder="John Doe" {...field} data-testid="input-name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="john@example.com" {...field} data-testid="input-email" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone</FormLabel>
                            <FormControl>
                              <Input placeholder="(555) 123-4567" {...field} data-testid="input-phone" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="location"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Location</FormLabel>
                            <FormControl>
                              <Input placeholder="City, State" {...field} data-testid="input-location" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid md:grid-cols-3 gap-6">
                      <FormField
                        control={form.control}
                        name="budget"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Investment Budget</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., $250K-500K" {...field} data-testid="input-budget" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="timeline"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Timeline</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., 3-6 months" {...field} data-testid="input-timeline" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="preferredDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Preferred Date</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} data-testid="input-preferred-date" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tell Larry about your situation</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Describe what you'd like to discuss - the more detail, the better Larry can prepare for your session..."
                              className="min-h-32"
                              {...field}
                              data-testid="textarea-message"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      disabled={submitMutation.isPending}
                      className="w-full bg-[#C8A661] hover:bg-[#C8A661] text-black font-semibold"
                      size="lg"
                      data-testid="button-submit"
                    >
                      {submitMutation.isPending ? "Submitting..." : `Request ${CONSULTATION_PACKAGES[selectedPackage as keyof typeof CONSULTATION_PACKAGES].name}`}
                    </Button>

                    <p className="text-center text-sm text-muted-foreground">
                      Payment will be collected after Larry confirms your appointment
                    </p>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </>
        )}

        {/* ─── What you actually walk away with ────────────────────── */}
        <div className="mt-16">
          <div className="text-center mb-8">
            <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661] mb-3">Deliverables</Badge>
            <h3 className="text-2xl md:text-3xl font-bold">What you walk away with</h3>
            <p className="text-muted-foreground mt-2 max-w-xl mx-auto">
              No fluff. No filler. Every call ends with a written summary so you can actually use what you heard.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: CheckCircle, title: "Yes / No / Renegotiate", body: "A clear verdict on the deal, lease, equipment, or strategy." },
              { icon: MessageSquare, title: "Written follow-up", body: "Email summary with the action items — Larry's words, not a transcript." },
              { icon: Shield, title: "Red-flag checklist", body: "The 3-5 things that would make Larry walk away from this deal." },
              { icon: TrendingUp, title: "90-day plan", body: "Operating clients leave with a concrete sequence to lift NOI." },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="border-[#C8A661]/15">
                  <CardContent className="p-5">
                    <div className="w-10 h-10 rounded-md bg-[#C8A661]/10 border border-[#C8A661]/20 flex items-center justify-center mb-3">
                      <Icon className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <div className="font-semibold mb-1">{item.title}</div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* ─── Testimonials ────────────────────────────────────────── */}
        <div className="mt-16">
          <div className="text-center mb-8">
            <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661] mb-3">From real calls</Badge>
            <h3 className="text-2xl md:text-3xl font-bold">What operators say after the call</h3>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                quote: "Larry spent 40 minutes asking me about the lease before he ever looked at the financials. Turned out the assignment clause would have killed any future sale. I walked. Best $397 I've spent.",
                name: "Mark D.",
                role: "First-time buyer · Texas",
              },
              {
                quote: "I'd been operating 6 years, margins flat. One call. Larry caught my vend pricing was wrong for the demographic and my dryer mix was upside down. Implemented in 30 days, NOI up 18%.",
                name: "Janet R.",
                role: "Operator · 2 stores · California",
              },
              {
                quote: "I hired Larry as expert witness in a partner dispute. The other side settled the moment they saw his CV. He doesn't just consult — he carries weight.",
                name: "David K.",
                role: "Multi-store operator · Florida",
              },
            ].map((t) => (
              <Card key={t.name} className="border-[#C8A661]/15">
                <CardContent className="p-6">
                  <Quote className="w-6 h-6 text-[#C8A661]/40 mb-3" />
                  <p className="text-sm text-muted-foreground leading-relaxed mb-4">"{t.quote}"</p>
                  <div className="flex items-center gap-1 text-[#C8A661] mb-2">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <div className="font-semibold text-sm">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.role}</div>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="text-center text-xs text-muted-foreground mt-4">
            Names changed where requested. Full case-study quotes available in the post-call follow-up.
          </p>
        </div>

        {/* ─── Larry — the substantial card (matches about-us treatment) ── */}
        <Card className="mt-16 overflow-hidden border-2 border-[#C8A661]/30">
          <div className="grid lg:grid-cols-[320px_1fr]">
            <div className="bg-[#0A1628] p-8 flex flex-col items-center text-center">
              <Avatar className="w-44 h-44 border-4 border-[#C8A661]/40 shadow-xl">
                <AvatarImage src={larryLarsenPhoto} alt="Larry 'Laundromat Larry' Larsen" className="object-cover" />
                <AvatarFallback className="bg-[#C8A661] text-[#0A1628] text-5xl font-bold">LL</AvatarFallback>
              </Avatar>
              <div className="mt-5">
                <div className="text-xl font-bold text-white">Larry Larsen</div>
                <div className="text-[#C8A661] font-medium text-sm">"Laundromat Larry" · Orange County, CA</div>
              </div>
              <div className="flex gap-1.5 mt-4 flex-wrap justify-center">
                <Badge className="bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30">50+ Years</Badge>
                <Badge className="bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30">Doctrine Co-Author</Badge>
                <Badge className="bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30">Expert Witness</Badge>
              </div>
              <div className="flex items-center justify-center gap-1 text-[#C8A661] mt-4">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-current" />
                ))}
              </div>
            </div>
            <CardContent className="p-7 lg:p-9 space-y-4">
              <p className="text-muted-foreground leading-relaxed">
                More than five decades in. <strong className="text-foreground">135+ stores built</strong>, <strong className="text-foreground">300+ deals brokered</strong>. Author of <em>Secrets of Buying & Selling a Laundromat</em>. Founder of Laundromat123.com. The person every serious broker, lender, and operator quietly calls when a deal gets complicated.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Larry isn't a hire. He's a partner — co-author of <strong className="text-foreground">The Laundromat Doctrine</strong> with Nick Kremers, and the reason WashBizHub's frameworks hold up under real-world deals.
              </p>
              <blockquote className="border-l-2 border-[#C8A661]/50 pl-4 text-sm text-muted-foreground italic">
                "If you can't assign the lease, you can't sell the business. Period." — Larry Larsen
              </blockquote>
              <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
                <MapPin className="w-3.5 h-3.5 text-[#C8A661]" />
                Orange County, CA
                <span className="mx-1">·</span>
                <Mail className="w-3.5 h-3.5 text-[#C8A661]" />
                {CONSULT_EMAIL}
              </div>
              <div className="flex gap-2 flex-wrap pt-1">
                <Link href="/larry-larsen">
                  <Button variant="outline" size="sm" className="border-[#C8A661]/40 text-[#C8A661] hover-elevate" data-testid="button-larry-full-profile">
                    <BookOpen className="w-3.5 h-3.5 mr-1.5" />
                    Full Profile & Methodology
                  </Button>
                </Link>
                <a href="https://laundromat123.com" target="_blank" rel="noopener noreferrer">
                  <Button variant="ghost" size="sm" className="text-muted-foreground hover-elevate" data-testid="button-larry-laundromat123">
                    Laundromat123.com
                    <ExternalLink className="w-3 h-3 ml-1.5" />
                  </Button>
                </a>
              </div>
            </CardContent>
          </div>
        </Card>

        {/* ─── FAQ (visible, not just SEO schema) ─────────────────── */}
        <div className="mt-16 max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661] mb-3">FAQ</Badge>
            <h3 className="text-2xl md:text-3xl font-bold">Common questions before you book</h3>
          </div>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="cost">
              <AccordionTrigger data-testid="faq-cost">How much does a consultation actually cost?</AccordionTrigger>
              <AccordionContent>
                $197 for a 30-minute Quick Call. $397 for the 1-hour Strategy Session (most popular). $1,997/year for VIP Annual (unlimited email + 4 sessions). $4,997/year for Enterprise Retainer (everything + monthly sessions + site visit). Payment is collected after Larry confirms — never before.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="who">
              <AccordionTrigger data-testid="faq-who">Who actually shows up on the call?</AccordionTrigger>
              <AccordionContent>
                Larry. Personally. No junior associate, no chatbot, no offshore team. If Larry isn't available the call doesn't happen. That's why slots are limited — eight calls a week is his hard cap.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="topics">
              <AccordionTrigger data-testid="faq-topics">What topics are fair game?</AccordionTrigger>
              <AccordionContent>
                Site selection, due diligence, lease analysis, equipment selection, store layout, vend pricing, ops optimization, marketing, exit planning, multi-store expansion, partner disputes, expert witness scoping. If it's a laundromat problem, Larry has probably seen it five times.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="prep">
              <AccordionTrigger data-testid="faq-prep">How should I prepare?</AccordionTrigger>
              <AccordionContent>
                Send the listing, the lease (if you have it), and the seller's P&L the day before. Have your top 3 questions written down. Larry preps for every call — the more you give him in advance, the more useful the hour becomes.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="guarantee">
              <AccordionTrigger data-testid="faq-guarantee">What if it isn't worth the money?</AccordionTrigger>
              <AccordionContent>
                100% money-back. If you don't walk away with at least 10× the call's price in actionable advice, email consult@washbizhub.com within 7 days and we refund the full amount. No questions, no hoops.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="vs-platform">
              <AccordionTrigger data-testid="faq-vs-platform">Why call Larry if I can run CLEANBI for free?</AccordionTrigger>
              <AccordionContent>
                CLEANBI is the location math. Larry is the human judgment on top of it — lease language, broker games, equipment age, owner motivation, neighborhood trajectory, and the 14 things the spreadsheet doesn't capture. Most serious buyers use both.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Lead Capture Section */}
        <LeadCaptureSection />
      </div>
    </div>
  );
}

function LeadCaptureSection() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");

  const leadMutation = useMutation({
    mutationFn: async (data: { email: string; firstName: string }) => {
      const response = await apiRequest("POST", "/api/larry/leads/subscribe", {
        name: data.firstName,
        email: data.email,
        source: "consultation-page-signup",
        clientId: getClientId(),
      });
      const json = await response.json();
      if (data.email) markLeadCaptured(data.email);
      return json;
    },
    onSuccess: () => {
      toast({
        title: "You're on the list!",
        description: "Check your inbox for Larry's free laundromat tips.",
      });
      setEmail("");
      setFirstName("");
    },
    onError: () => {
      toast({
        title: "Already subscribed",
        description: "You're already on our list!",
      });
    }
  });

  return (
    <Card className="mt-12 bg-gradient-to-r from-[#0A1628] to-[#1a2d45] border-[#C8A661]/20">
      <CardContent className="py-10">
        <div className="text-center max-w-2xl mx-auto">
          <h3 className="text-2xl font-bold text-white mb-3">Not Ready to Book Yet?</h3>
          <p className="text-white/70 mb-6">
            Get Larry's free weekly tips on buying, running, and selling laundromats. 
            Join 15,000+ industry professionals.
          </p>
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              if (email && firstName) {
                leadMutation.mutate({ email, firstName });
              }
            }}
            className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto"
          >
            <Input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="First name"
              required
              className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
              data-testid="input-lead-firstname"
            />
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email"
              required
              className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
              data-testid="input-lead-email"
            />
            <Button 
              type="submit"
              className="bg-[#C8A661] hover:bg-[#C8A661] text-black font-bold whitespace-nowrap"
              disabled={leadMutation.isPending}
              data-testid="button-subscribe-lead"
            >
              {leadMutation.isPending ? "..." : "Get Free Tips"}
            </Button>
          </form>
          <p className="text-xs text-white/40 mt-4">
            No spam. Unsubscribe anytime. We respect your privacy.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
