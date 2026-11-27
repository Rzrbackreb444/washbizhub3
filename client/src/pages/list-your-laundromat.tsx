import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { SEO } from "@/components/SEO";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import {
  Building2, DollarSign, MapPin, TrendingUp, Shield, Users, Star,
  CheckCircle2, ArrowRight, Phone, Mail, Clock, Zap, Check,
  WashingMachine, Home, ChevronDown, ChevronRight, Award, Briefcase,
  FileText, Lock, Globe, BarChart3, Target, CircleDollarSign, BadgeCheck
} from "lucide-react";

const listingFormSchema = z.object({
  listingType: z.enum(["owner", "broker"]),
  businessName: z.string().min(2, "Business name is required"),
  address: z.string().min(5, "Address is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  zipCode: z.string().min(5, "ZIP code is required"),
  askingPrice: z.string().min(1, "Asking price is required"),
  monthlyRevenue: z.string().optional(),
  squareFootage: z.string().optional(),
  numberOfMachines: z.string().optional(),
  yearEstablished: z.string().optional(),
  leaseRemaining: z.string().optional(),
  ownerName: z.string().min(2, "Your name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(10, "Phone number is required"),
  description: z.string().min(20, "Please describe your laundromat"),
  sellingReason: z.string().optional(),
  includesRealEstate: z.string().optional(),
  isAttended: z.string().optional(),
  brokerLicense: z.string().optional(),
  brokerFirm: z.string().optional(),
});

type ListingFormData = z.infer<typeof listingFormSchema>;

const US_STATES = [
  "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut",
  "Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa",
  "Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan",
  "Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire",
  "New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio",
  "Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota",
  "Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia",
  "Wisconsin","Wyoming"
];

const STEPS = [
  { id: 1, title: "Your Role", icon: Users, description: "Owner or broker?" },
  { id: 2, title: "Location", icon: MapPin, description: "Where is it located?" },
  { id: 3, title: "Business Details", icon: Building2, description: "Financials & operations" },
  { id: 4, title: "Contact Info", icon: Mail, description: "How buyers reach you" },
];

const TRUST_STATS = [
  { value: "35K+", label: "Locations mapped", icon: Users },
  { value: "100%", label: "Free to list", icon: Zap },
  { value: "90 days", label: "Free listing period", icon: Clock },
  { value: "$0", label: "No commission taken", icon: CircleDollarSign },
];

const WHY_LIST = [
  {
    icon: Globe,
    title: "Largest Laundry Community Online",
    body: "Your listing reaches laundromat buyers, investors, and brokers nationwide — the industry's most focused buyer pool on a dedicated platform."
  },
  {
    icon: Target,
    title: "CLEANBI Score Drives Buyer Confidence",
    body: "Every listing can receive a CLEANBI™ location intelligence score — the industry's only 17-factor property analysis. Buyers trust scored listings more."
  },
  {
    icon: Shield,
    title: "NDA Protection & Confidential Listings",
    body: "Your exact address and financials are protected until you choose to share them. Buyers must request contact before seeing sensitive details."
  },
  {
    icon: BarChart3,
    title: "Real Buyer Analytics",
    body: "See how many views, saves, and inquiries your listing receives in real time. Know exactly how much interest you're generating."
  },
  {
    icon: BadgeCheck,
    title: "Verified & Trusted Platform",
    body: "WashBizHub is the dedicated platform built for laundromat professionals — not a generic business marketplace where you compete with car washes and dry cleaners."
  },
  {
    icon: Briefcase,
    title: "Broker-Friendly & Commission-Free",
    body: "Brokers list at no cost. No referral fees, no commissions, no platform cuts. We make money on Pro memberships — not on your deals."
  },
];

const LISTING_TIERS = [
  {
    name: "Free",
    price: "$0",
    duration: "90 days",
    features: ["Public listing with full contact info", "CLEANBI grade eligible", "90-day active window", "Email inquiry notifications", "Renewal option"],
    highlight: false,
    badge: null,
    cta: "Start Free",
  },
  {
    name: "Showcase",
    price: "$99/mo",
    duration: "Ongoing",
    features: ["Featured placement above free listings", "Priority search ranking", "Listing analytics dashboard", "Custom listing description", "Direct phone & email display"],
    highlight: true,
    badge: "Most Popular",
    cta: "Get Featured",
  },
  {
    name: "Diamond VIP",
    price: "$299/mo",
    duration: "Ongoing",
    features: ["Top-of-category placement", "Homepage carousel eligible", "Social media promotion", "Dedicated listing support", "Full CLEANBI report included"],
    highlight: false,
    badge: "Best Visibility",
    cta: "Go Diamond",
  },
];

const FAQS = [
  {
    q: "How much does it cost to list my laundromat for sale on WashBizHub?",
    a: "Listing your laundromat is completely free for the first 90 days. You create an account, submit your listing details, and your business goes live within 24 hours. There are no commissions, no success fees, and no hidden charges. Optional paid tiers (Showcase and Diamond VIP) offer enhanced placement and visibility."
  },
  {
    q: "Do I need to disclose my exact address or financials publicly?",
    a: "No. Your listing can be published without the exact street address or detailed P&L until you choose to share them. Buyers submit an inquiry, and you decide whether to respond with sensitive details. You remain in control of your confidential information throughout the process."
  },
  {
    q: "Can brokers list laundromats on WashBizHub?",
    a: "Yes — brokers are welcome and list for free just like owner-sellers. Select 'Broker' when creating your listing to include your license number and firm name. WashBizHub does not charge referral fees or take any commission from broker transactions."
  },
  {
    q: "Will buyers see my contact information?",
    a: "Yes. Your name, email address, and phone number are displayed directly on your listing so qualified buyers can contact you immediately without any gatekeeping. This direct-contact model means faster transactions and no middleman friction."
  },
  {
    q: "How long will my listing stay active?",
    a: "Free listings are active for 90 days. You'll receive email reminders at 14 days and 3 days before expiration with a one-click renewal option. Showcase and Diamond VIP listings remain active indefinitely for a monthly fee."
  },
  {
    q: "What is a CLEANBI score and will my listing get one?",
    a: "CLEANBI is WashBizHub's proprietary 17-factor location intelligence score that rates laundromat properties on demographics, competition density, traffic, walkability, and income level. Listings with a real address can receive a CLEANBI grade (A through C) at no extra charge. This score helps buyers evaluate the location objectively and increases buyer confidence."
  },
  {
    q: "How do I price my laundromat for sale?",
    a: "Most laundromats sell between 2x–5x EBITDA (Earnings Before Interest, Taxes, Depreciation, and Amortization). Key factors include annual net cash flow, equipment age and condition, lease terms, location quality (CLEANBI score), and whether real estate is included. Use WashBizHub's free Valuation Calculator to estimate your market value before listing."
  },
  {
    q: "What information should I include in my listing?",
    a: "The more detail you provide, the faster your listing sells. Key fields: asking price, annual revenue, monthly net income, square footage, number of machines, lease expiration date, reason for selling, and whether real estate is included. A high-quality description and photos significantly increase buyer inquiries."
  },
];

function FAQItem({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border last:border-0" data-testid={`faq-${index}`}>
      <button
        className="w-full flex items-center justify-between gap-4 py-4 text-left"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <span className="font-semibold text-foreground text-sm sm:text-base pr-2">{q}</span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="pb-4 text-sm text-muted-foreground leading-relaxed">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ListYourLaundromat() {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);

  const form = useForm<ListingFormData>({
    resolver: zodResolver(listingFormSchema),
    defaultValues: {
      listingType: "owner",
      businessName: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      askingPrice: "",
      monthlyRevenue: "",
      squareFootage: "",
      numberOfMachines: "",
      yearEstablished: "",
      leaseRemaining: "",
      ownerName: "",
      email: "",
      phone: "",
      description: "",
      sellingReason: "",
      includesRealEstate: "no",
      isAttended: "no",
      brokerLicense: "",
      brokerFirm: "",
    },
  });

  const listingType = form.watch("listingType");

  const submitMutation = useMutation({
    mutationFn: async (data: ListingFormData) => {
      return apiRequest("POST", "/api/listing-submissions", data);
    },
    onSuccess: () => {
      setSubmitted(true);
      toast({ title: "Listing Submitted!", description: "We'll review your submission and publish within 24 hours." });
    },
    onError: () => {
      toast({ title: "Submission Error", description: "Please try again or email us at listings@washbizhub.com", variant: "destructive" });
    },
  });

  const nextStep = async () => {
    let fields: (keyof ListingFormData)[] = [];
    if (currentStep === 1) fields = ["listingType"];
    else if (currentStep === 2) fields = ["businessName", "address", "city", "state", "zipCode"];
    else if (currentStep === 3) fields = ["askingPrice", "description"];
    const valid = await form.trigger(fields);
    if (valid) setCurrentStep(p => Math.min(p + 1, 4));
  };

  const prevStep = () => setCurrentStep(p => Math.max(p - 1, 1));

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#09152B]">
        <SEO title="Listing Submitted — You're Live" description="Your laundromat listing is now live on WashBizHub. Qualified buyers, investors, and brokers can see it. No commission, no hidden fees." canonicalUrl="/list-your-laundromat" />
        <div className="max-w-2xl mx-auto px-4 py-20 text-center" data-testid="success-container">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-green-500/30">
            <CheckCircle2 className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-3">Listing Submitted!</h1>
          <p className="text-white/70 text-lg mb-10 leading-relaxed max-w-lg mx-auto">
            Our team reviews every listing within 24 hours. You'll receive a confirmation email once you're live, along with a link to manage your listing.
          </p>
          <Card className="bg-white/5 border-white/10 text-left mb-6">
            <CardContent className="p-6 space-y-3">
              <h3 className="text-white font-semibold mb-1">What happens next:</h3>
              {[
                "We verify your business information and contact details",
                "Your listing goes live in the WashBizHub marketplace",
                "Buyer inquiries are sent directly to your email and phone",
                "You receive a CLEANBI location grade if you provided an address",
              ].map((step, i) => (
                <div key={i} className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-green-400 mt-0.5 shrink-0" />
                  <span className="text-white/70 text-sm">{step}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/laundromat-listings">
              <Button variant="outline" className="border-white/20 text-white" data-testid="button-view-listings">
                View All Listings
              </Button>
            </Link>
            <Link href="/cleanbi-explorer">
              <Button className="bg-[#C8A661] text-[#09152B] font-bold" data-testid="button-cleanbi">
                Get CLEANBI Score <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <SEO
        title="List Your Laundromat for Sale — 100% Free"
        description="List your laundromat in under 5 minutes — no commission, no listing fees. Reach qualified buyers, investors, and brokers nationwide. CLEANBI grade included."
        canonicalUrl="/list-your-laundromat"
        ogType="website"
        keywords={[
          "sell my laundromat",
          "sell laundromat for free",
          "list laundromat for sale",
          "laundromat for sale by owner",
          "how to sell a laundromat",
          "sell laundromat no commission",
          "free laundromat listing",
          "sell coin laundry",
          "laundromat marketplace",
          "laundromat broker listing",
          "coin laundry for sale listing",
          "sell laundromat online free",
        ]}
        author={{
          name: "Nick Kremers",
          expertise: "Founder, WashBizHub | Third-Generation Laundromat Professional",
          credentials: "Founder of WashBizHub, third-generation laundromat professional. Laundromat investor and operator with 15+ years of industry experience.",
        }}
        faqs={FAQS.map(f => ({ question: f.q, answer: f.a }))}
        howTo={{
          name: "How to List Your Laundromat For Sale on WashBizHub",
          description: "A step-by-step guide to listing your laundromat for sale on WashBizHub, the dedicated marketplace for the laundromat industry.",
          totalTime: "PT10M",
          steps: [
            { name: "Select your role", text: "Choose whether you are listing as the laundromat owner or as a licensed real estate or business broker." },
            { name: "Enter location details", text: "Provide your business name, address, city, state, and ZIP code. Your exact address is kept confidential until you share it with interested buyers." },
            { name: "Add business details", text: "Enter your asking price, monthly revenue, number of machines, square footage, and a compelling description of your laundromat's strengths." },
            { name: "Submit contact information", text: "Provide your name, email address, and phone number. This information is displayed on your listing so buyers can contact you directly." },
          ],
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Marketplace", url: "/laundromat-listings" },
          { name: "List Your Laundromat", url: "/list-your-laundromat" },
        ]}
      />

      <div className="min-h-screen bg-background">

        {/* ── Hero ── */}
        <section
          className="relative overflow-hidden text-white"
          style={{ background: "linear-gradient(135deg, #09152B 0%, #0d1f3c 60%, #16213e 100%)" }}
        >
          <div
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage: "radial-gradient(circle at 20% 50%, #C8A661 0%, transparent 50%), radial-gradient(circle at 80% 50%, #184788 0%, transparent 50%)",
            }}
          />
          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#C8A661]/15 border border-[#C8A661]/30 mb-6">
                <Zap className="h-3.5 w-3.5 text-[#C8A661]" />
                <span className="text-[#C8A661] text-xs font-bold tracking-wider uppercase">100% Free to List — No Commission</span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-tight tracking-tight mb-6" data-testid="heading-hero">
                Sell Your Laundromat or Equipment<br />
                <span className="text-[#C8A661]">to the Right Buyers — Faster.</span>
              </h1>
              <p className="text-xl text-white/75 leading-relaxed mb-4 max-w-2xl" data-testid="text-hero-subtitle">
                Tired of your laundromat sitting on the market with tire-kickers and lowball offers? Or have washers, dryers, or a full equipment package ready to move?
              </p>
              <p className="text-lg text-white/65 leading-relaxed mb-8 max-w-2xl">
                WashBizHub is built for serious sellers who want serious results — a dedicated marketplace, not a generic business-for-sale site. List free, show your contact info, connect directly. Brokers welcome.
              </p>
              <div className="flex flex-wrap gap-3 mb-10">
                <a href="#listing-form">
                  <Button
                    size="lg"
                    className="font-bold text-base"
                    style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                    data-testid="button-hero-cta"
                  >
                    List Your Laundromat <ArrowRight className="h-5 w-5 ml-2" />
                  </Button>
                </a>
                <Link href="/list-equipment">
                  <Button size="lg" variant="outline" className="border-white/30 text-white font-semibold backdrop-blur-sm" data-testid="button-hero-equipment">
                    List Your Equipment
                  </Button>
                </Link>
                <Link href="/laundromat-listings">
                  <Button size="lg" variant="ghost" className="text-white/80 hover:text-white font-semibold">
                    Browse Active Listings
                  </Button>
                </Link>
              </div>
              {/* Trust stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {TRUST_STATS.map(({ value, label, icon: Icon }) => (
                  <div key={label} className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#C8A661]/15 border border-[#C8A661]/20 flex items-center justify-center shrink-0">
                      <Icon className="h-4 w-4 text-[#C8A661]" />
                    </div>
                    <div>
                      <div className="font-black text-white text-lg leading-tight">{value}</div>
                      <div className="text-white/50 text-xs leading-tight">{label}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Broker Banner ── */}
        <section className="bg-[#184788] text-white py-4 px-4">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Briefcase className="h-5 w-5 text-[#C8A661] shrink-0" />
              <span className="font-bold text-sm">Brokers Welcome</span>
              <span className="text-white/60 text-sm hidden sm:inline">— Licensed brokers list for free. Display your firm, license number, and full contact details.</span>
            </div>
            <a href="#listing-form">
              <Button size="sm" variant="outline" className="border-white/30 text-white font-semibold">
                List as Broker <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </a>
          </div>
        </section>

        {/* ── Why WashBizHub (E-E-A-T content) ── */}
        <section className="py-16 sm:py-20 bg-background">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl sm:text-4xl font-black text-foreground mb-3">
                Why List on WashBizHub?
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Built by laundromat professionals, for laundromat professionals. Not a generic business-for-sale site.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {WHY_LIST.map((item, i) => (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.07 }}
                >
                  <Card className="h-full">
                    <CardContent className="p-6">
                      <div className="w-10 h-10 rounded-lg bg-[#C8A661]/12 flex items-center justify-center mb-4">
                        <item.icon className="h-5 w-5 text-[#C8A661]" />
                      </div>
                      <h3 className="font-bold text-foreground mb-2">{item.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Two Paths: Laundromat or Equipment ── */}
        <section className="py-12 bg-muted/30">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 grid sm:grid-cols-2 gap-5">
            <Card className="border-[#C8A661]/30">
              <CardContent className="p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Building2 className="h-5 w-5 text-[#C8A661]" />
                  <h3 className="font-bold text-foreground">List Your Laundromat</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                  Get instant exposure to motivated investors and multi-store operators who use WashBizHub daily. Every listing automatically receives a CLEANBI Score and appears in CLEANBI Explorer — the search tool buyers rely on to evaluate locations on real data: renter density, income, competition, foot traffic, growth potential.
                </p>
                <a href="#listing-form" className="inline-flex items-center gap-1 text-sm font-semibold text-[#C8A661]" data-testid="link-path-laundromat">
                  Start your listing <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </CardContent>
            </Card>
            <Card className="border-[#C8A661]/30">
              <CardContent className="p-6">
                <div className="flex items-center gap-2 mb-3">
                  <WashingMachine className="h-5 w-5 text-[#C8A661]" />
                  <h3 className="font-bold text-foreground">List Your Equipment</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                  Selling machines, parts, or an entire fleet? Post in the Equipment marketplace where technicians and operators actively search for deals. Pair your listing with our Service Guy AI tools so buyers know exactly what they're getting and how to maintain it.
                </p>
                <Link href="/list-equipment" className="inline-flex items-center gap-1 text-sm font-semibold text-[#C8A661]" data-testid="link-path-equipment">
                  List equipment now <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* ── Real Seller Quote ── */}
        <section className="py-10 bg-background">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <Card className="bg-[#09152B] text-white border-[#C8A661]/30">
              <CardContent className="p-6 sm:p-8">
                <div className="flex items-start gap-4">
                  <Star className="h-6 w-6 text-[#C8A661] shrink-0 mt-1 fill-[#C8A661]" />
                  <div>
                    <p className="text-base sm:text-lg leading-relaxed text-white/90 italic mb-3" data-testid="text-testimonial">
                      "Just bought my first location, in need of some improvements but has some regulars. It's graded a B on that site."
                    </p>
                    <p className="text-sm text-[#C8A661] font-semibold">— Brad D., laundromat owner (Laundromat Business Strategies group)</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* ── How It Works ── */}
        <section className="py-16 sm:py-20" style={{ background: "linear-gradient(135deg, #09152B 0%, #16213e 100%)" }}>
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl sm:text-4xl font-black text-white mb-3">How to List in 4 Simple Steps</h2>
              <p className="text-white/60 text-lg">Takes about 10 minutes. Your listing goes live within 24 hours.</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { step: "01", title: "Select Your Role", desc: "Owner selling directly, or licensed broker representing a client.", icon: Users },
                { step: "02", title: "Enter Location", desc: "Business name, city, state. Exact address kept confidential until you share it.", icon: MapPin },
                { step: "03", title: "Add Financials", desc: "Asking price, revenue, machine count. More detail = faster sale.", icon: DollarSign },
                { step: "04", title: "Go Live", desc: "Your name, email, and phone display on the listing. Buyers contact you directly.", icon: Globe },
              ].map(({ step, title, desc, icon: Icon }, i) => (
                <motion.div
                  key={step}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="text-center"
                  data-testid={`step-${step}`}
                >
                  <div className="relative inline-flex mb-5">
                    <div className="w-16 h-16 rounded-2xl bg-[#C8A661]/15 border border-[#C8A661]/25 flex items-center justify-center">
                      <Icon className="h-7 w-7 text-[#C8A661]" />
                    </div>
                    <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#C8A661] flex items-center justify-center">
                      <span className="text-[#09152B] text-xs font-black">{i + 1}</span>
                    </div>
                  </div>
                  <h3 className="text-white font-bold mb-2">{title}</h3>
                  <p className="text-white/55 text-sm leading-relaxed">{desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ── The Form ── */}
        <section id="listing-form" className="py-16 sm:py-20 bg-background">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">

            <div className="text-center mb-10">
              <Badge className="no-default-hover-elevate no-default-active-elevate bg-[#C8A661]/12 text-[#C8A661] border-[#C8A661]/20 mb-3">
                Free Listing
              </Badge>
              <h2 className="text-3xl font-black text-foreground mb-2">Create Your Listing</h2>
              <p className="text-muted-foreground">Your contact info is displayed publicly so buyers can reach you directly — no middleman.</p>
            </div>

            {/* Step indicator */}
            <div className="flex items-center gap-0 mb-8">
              {STEPS.map((step, i) => (
                <div key={step.id} className="flex items-center flex-1">
                  <div className="flex flex-col items-center" data-testid={`step-indicator-${step.id}`}>
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300"
                      style={{
                        backgroundColor: currentStep >= step.id ? "#C8A661" : undefined,
                        color: currentStep >= step.id ? "#09152B" : undefined,
                      }}
                      data-active={currentStep === step.id}
                    >
                      {currentStep > step.id ? <Check className="h-4 w-4" /> : step.id}
                    </div>
                    <span className="text-xs text-muted-foreground mt-1 hidden sm:block">{step.title}</span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div
                      className="flex-1 h-0.5 mx-2 transition-all duration-300"
                      style={{ backgroundColor: currentStep > step.id ? "#C8A661" : undefined }}
                    />
                  )}
                </div>
              ))}
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit((d) => submitMutation.mutate(d))}>
                <Card>
                  <CardContent className="p-6 sm:p-8">
                    <AnimatePresence mode="wait">

                      {/* Step 1: Role */}
                      {currentStep === 1 && (
                        <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                          <h3 className="font-bold text-foreground text-lg mb-4">Are you the owner or a licensed broker?</h3>
                          <FormField
                            control={form.control}
                            name="listingType"
                            render={({ field }) => (
                              <FormItem>
                                <div className="grid grid-cols-2 gap-4">
                                  {[
                                    { value: "owner", label: "Owner / Seller", desc: "I own this laundromat and am selling directly", icon: Home },
                                    { value: "broker", label: "Licensed Broker", desc: "I am a licensed broker representing the seller", icon: Briefcase },
                                  ].map(({ value, label, desc, icon: Icon }) => (
                                    <button
                                      key={value}
                                      type="button"
                                      onClick={() => field.onChange(value)}
                                      className={`p-5 rounded-lg border-2 text-left transition-all ${field.value === value ? "border-[#C8A661] bg-[#C8A661]/8" : "border-border hover-elevate"}`}
                                      data-testid={`role-${value}`}
                                    >
                                      <Icon className={`h-6 w-6 mb-3 ${field.value === value ? "text-[#C8A661]" : "text-muted-foreground"}`} />
                                      <div className="font-bold text-foreground text-sm mb-1">{label}</div>
                                      <div className="text-muted-foreground text-xs leading-relaxed">{desc}</div>
                                    </button>
                                  ))}
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          {listingType === "broker" && (
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="grid sm:grid-cols-2 gap-4 pt-2">
                              <FormField control={form.control} name="brokerFirm" render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Brokerage Firm</FormLabel>
                                  <FormControl><Input placeholder="e.g. Sunbelt Business Brokers" {...field} data-testid="input-broker-firm" /></FormControl>
                                </FormItem>
                              )} />
                              <FormField control={form.control} name="brokerLicense" render={({ field }) => (
                                <FormItem>
                                  <FormLabel>License Number (optional)</FormLabel>
                                  <FormControl><Input placeholder="e.g. BRE-12345678" {...field} data-testid="input-broker-license" /></FormControl>
                                </FormItem>
                              )} />
                            </motion.div>
                          )}

                          <div className="mt-6 p-4 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900">
                            <div className="flex items-start gap-3">
                              <Lock className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                              <div>
                                <p className="text-sm font-semibold text-blue-800 dark:text-blue-200">Your info is shown directly to buyers</p>
                                <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5 leading-relaxed">Unlike other platforms, WashBizHub displays your name, email, and phone on your listing so buyers can contact you without any gatekeeping or friction.</p>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {/* Step 2: Location */}
                      {currentStep === 2 && (
                        <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                          <h3 className="font-bold text-foreground text-lg mb-1">Where is the laundromat located?</h3>
                          <p className="text-sm text-muted-foreground mb-4">Your exact address is kept confidential and only shared with buyers you approve.</p>

                          <FormField control={form.control} name="businessName" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Business Name</FormLabel>
                              <FormControl><Input placeholder="e.g. Main Street Coin Laundry" {...field} data-testid="input-business-name" /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />

                          <FormField control={form.control} name="address" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Street Address</FormLabel>
                              <FormControl><Input placeholder="e.g. 1234 Main St" {...field} data-testid="input-address" /></FormControl>
                              <FormDescription>Used to generate your CLEANBI location score. Not displayed publicly.</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )} />

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            <FormField control={form.control} name="city" render={({ field }) => (
                              <FormItem className="col-span-2 sm:col-span-1">
                                <FormLabel>City</FormLabel>
                                <FormControl><Input placeholder="e.g. Austin" {...field} data-testid="input-city" /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="state" render={({ field }) => (
                              <FormItem>
                                <FormLabel>State</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger data-testid="select-state"><SelectValue placeholder="State" /></SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {US_STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="zipCode" render={({ field }) => (
                              <FormItem>
                                <FormLabel>ZIP Code</FormLabel>
                                <FormControl><Input placeholder="e.g. 78701" {...field} data-testid="input-zip" /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                        </motion.div>
                      )}

                      {/* Step 3: Business Details */}
                      {currentStep === 3 && (
                        <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                          <h3 className="font-bold text-foreground text-lg mb-1">Business details & financials</h3>
                          <p className="text-sm text-muted-foreground mb-4">More detail means more buyer interest. Revenue and cash flow are especially important.</p>

                          <div className="grid sm:grid-cols-2 gap-4">
                            <FormField control={form.control} name="askingPrice" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Asking Price <span className="text-red-500">*</span></FormLabel>
                                <FormControl><Input placeholder="e.g. 350000" type="number" {...field} data-testid="input-price" /></FormControl>
                                <FormDescription>Enter as a number (no commas)</FormDescription>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="monthlyRevenue" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Monthly Gross Revenue</FormLabel>
                                <FormControl><Input placeholder="e.g. 12000" type="number" {...field} data-testid="input-revenue" /></FormControl>
                                <FormDescription>Strongly recommended — increases buyer confidence</FormDescription>
                              </FormItem>
                            )} />
                          </div>

                          <div className="grid sm:grid-cols-3 gap-4">
                            <FormField control={form.control} name="squareFootage" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Square Footage</FormLabel>
                                <FormControl><Input placeholder="e.g. 2400" type="number" {...field} data-testid="input-sqft" /></FormControl>
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="numberOfMachines" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Machine Count</FormLabel>
                                <FormControl><Input placeholder="e.g. 24" type="number" {...field} data-testid="input-machines" /></FormControl>
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="yearEstablished" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Year Established</FormLabel>
                                <FormControl><Input placeholder="e.g. 2008" type="number" {...field} data-testid="input-year" /></FormControl>
                              </FormItem>
                            )} />
                          </div>

                          <div className="grid sm:grid-cols-2 gap-4">
                            <FormField control={form.control} name="includesRealEstate" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Includes Real Estate?</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl><SelectTrigger data-testid="select-real-estate"><SelectValue /></SelectTrigger></FormControl>
                                  <SelectContent>
                                    <SelectItem value="no">No (Lease only)</SelectItem>
                                    <SelectItem value="yes">Yes (Building included)</SelectItem>
                                    <SelectItem value="negotiable">Open to negotiation</SelectItem>
                                  </SelectContent>
                                </Select>
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="isAttended" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Attended or Unattended?</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl><SelectTrigger data-testid="select-attended"><SelectValue /></SelectTrigger></FormControl>
                                  <SelectContent>
                                    <SelectItem value="no">Unattended</SelectItem>
                                    <SelectItem value="yes">Attended</SelectItem>
                                    <SelectItem value="part">Part-time attended</SelectItem>
                                  </SelectContent>
                                </Select>
                              </FormItem>
                            )} />
                          </div>

                          <FormField control={form.control} name="leaseRemaining" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Lease Remaining (years)</FormLabel>
                              <FormControl><Input placeholder="e.g. 7 (with 2 x 5-year options)" {...field} data-testid="input-lease" /></FormControl>
                              <FormDescription>Include renewal options if applicable — this is a key buyer concern</FormDescription>
                            </FormItem>
                          )} />

                          <FormField control={form.control} name="description" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Listing Description <span className="text-red-500">*</span></FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="Describe your laundromat: location quality, customer base, equipment condition, lease terms, reason for selling, and what makes this a great opportunity..."
                                  className="min-h-[140px]"
                                  {...field}
                                  data-testid="input-description"
                                />
                              </FormControl>
                              <FormDescription>Be specific — listings with detailed descriptions receive 3x more inquiries</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )} />

                          <FormField control={form.control} name="sellingReason" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Reason for Selling (optional but recommended)</FormLabel>
                              <FormControl><Input placeholder="e.g. Retiring, relocating, portfolio consolidation" {...field} data-testid="input-reason" /></FormControl>
                              <FormDescription>Buyers always ask — answering upfront builds trust</FormDescription>
                            </FormItem>
                          )} />
                        </motion.div>
                      )}

                      {/* Step 4: Contact Info */}
                      {currentStep === 4 && (
                        <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                          <h3 className="font-bold text-foreground text-lg mb-1">Your contact information</h3>
                          <div className="p-4 rounded-lg bg-[#C8A661]/8 border border-[#C8A661]/20 mb-4">
                            <div className="flex items-start gap-3">
                              <Globe className="h-4 w-4 text-[#C8A661] mt-0.5 shrink-0" />
                              <div>
                                <p className="text-sm font-semibold text-foreground">This information is shown publicly on your listing</p>
                                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">Your name, email, and phone number display on your listing page so buyers can contact you directly. No gatekeeping, no middleman — real buyers, real contact.</p>
                              </div>
                            </div>
                          </div>

                          <FormField control={form.control} name="ownerName" render={({ field }) => (
                            <FormItem>
                              <FormLabel>{listingType === "broker" ? "Broker Name" : "Your Name"} <span className="text-red-500">*</span></FormLabel>
                              <FormControl><Input placeholder={listingType === "broker" ? "e.g. Jane Smith, CBB" : "e.g. John Doe"} {...field} data-testid="input-name" /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />

                          <div className="grid sm:grid-cols-2 gap-4">
                            <FormField control={form.control} name="email" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email Address <span className="text-red-500">*</span></FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input className="pl-10" type="email" placeholder="you@example.com" {...field} data-testid="input-email" />
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="phone" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Phone Number <span className="text-red-500">*</span></FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input className="pl-10" type="tel" placeholder="(555) 000-0000" {...field} data-testid="input-phone" />
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>

                          {/* Summary preview */}
                          <Separator />
                          <div className="space-y-2 text-sm">
                            <h4 className="font-semibold text-foreground">Listing Summary</h4>
                            <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-muted-foreground">
                              <span>Business: <span className="text-foreground font-medium">{form.watch("businessName") || "—"}</span></span>
                              <span>Location: <span className="text-foreground font-medium">{[form.watch("city"), form.watch("state")].filter(Boolean).join(", ") || "—"}</span></span>
                              <span>Asking Price: <span className="text-foreground font-medium">{form.watch("askingPrice") ? `$${parseInt(form.watch("askingPrice")).toLocaleString()}` : "—"}</span></span>
                              <span>Role: <span className="text-foreground font-medium capitalize">{form.watch("listingType")}</span></span>
                            </div>
                          </div>
                        </motion.div>
                      )}

                    </AnimatePresence>

                    {/* Navigation */}
                    <div className="flex gap-3 mt-8">
                      {currentStep > 1 && (
                        <Button type="button" variant="outline" onClick={prevStep} data-testid="button-prev">
                          Back
                        </Button>
                      )}
                      {currentStep < 4 ? (
                        <Button
                          type="button"
                          className="ml-auto font-semibold"
                          style={{ backgroundColor: "#184788", color: "#fff" }}
                          onClick={nextStep}
                          data-testid="button-next"
                        >
                          Continue <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      ) : (
                        <Button
                          type="submit"
                          className="ml-auto font-bold text-base px-8"
                          style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                          disabled={submitMutation.isPending}
                          data-testid="button-submit"
                        >
                          {submitMutation.isPending ? "Submitting..." : "Post My Free Listing"}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </form>
            </Form>

            <p className="text-center text-xs text-muted-foreground mt-4">
              By submitting, you agree to our{" "}
              <Link href="/terms" className="underline hover:text-foreground">Terms of Service</Link>.
              Your listing is reviewed within 24 hours. No credit card required.
            </p>
          </div>
        </section>

        {/* ── Listing Tiers ── */}
        <section className="py-16 sm:py-20 bg-muted/30">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-black text-foreground mb-3">Free Forever — Or Go Premium</h2>
              <p className="text-muted-foreground text-lg">Start with a free 90-day listing. Upgrade anytime for more visibility.</p>
            </div>
            <div className="grid sm:grid-cols-3 gap-6">
              {LISTING_TIERS.map((tier) => (
                <Card
                  key={tier.name}
                  className={tier.highlight ? "border-[#C8A661] shadow-xl shadow-[#C8A661]/10 relative" : ""}
                  data-testid={`tier-${tier.name.toLowerCase()}`}
                >
                  {tier.badge && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="no-default-hover-elevate no-default-active-elevate bg-[#C8A661] text-[#09152B] font-bold border-0">
                        {tier.badge}
                      </Badge>
                    </div>
                  )}
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <div className="font-black text-foreground text-xl">{tier.name}</div>
                      <div className="flex items-end gap-1 mt-1">
                        <span className="text-3xl font-black" style={{ color: tier.highlight ? "#C8A661" : undefined }}>{tier.price}</span>
                        <span className="text-muted-foreground text-sm mb-1">/ {tier.duration}</span>
                      </div>
                    </div>
                    <ul className="space-y-2.5 mb-6">
                      {tier.features.map(f => (
                        <li key={f} className="flex items-start gap-2 text-sm">
                          <Check className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                          <span className="text-muted-foreground">{f}</span>
                        </li>
                      ))}
                    </ul>
                    <a href="#listing-form">
                      <Button
                        className="w-full font-semibold"
                        style={tier.highlight ? { backgroundColor: "#C8A661", color: "#09152B" } : undefined}
                        variant={tier.highlight ? "default" : "outline"}
                        data-testid={`button-tier-${tier.name.toLowerCase()}`}
                      >
                        {tier.cta}
                      </Button>
                    </a>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section className="py-16 sm:py-20 bg-background">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-black text-foreground mb-3">Frequently Asked Questions</h2>
              <p className="text-muted-foreground">Everything sellers and brokers need to know before listing.</p>
            </div>
            <Card>
              <CardContent className="p-6">
                {FAQS.map((faq, i) => (
                  <FAQItem key={i} q={faq.q} a={faq.a} index={i} />
                ))}
              </CardContent>
            </Card>
          </div>
        </section>

        {/* ── E-E-A-T Expert Author ── */}
        <section style={{ background: "linear-gradient(135deg, #09152B 0%, #16213e 100%)" }} className="py-12 sm:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <Card className="bg-white/5 border-white/10">
              <CardContent className="p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row items-start gap-6">
                  <div className="w-16 h-16 rounded-full bg-[#C8A661]/20 border border-[#C8A661]/30 flex items-center justify-center shrink-0">
                    <Award className="h-8 w-8 text-[#C8A661]" />
                  </div>
                  <div>
                    <div className="text-xs font-bold tracking-widest uppercase text-[#C8A661] mb-1">About the Platform</div>
                    <h3 className="text-white font-black text-xl mb-2">Built by Nick Kremers — Third-Generation Laundromat Professional</h3>
                    <p className="text-white/65 text-sm leading-relaxed mb-4">
                      WashBizHub was created by Nick Kremers, a third-generation laundromat professional and founder of the WashBizHub Facebook group — Laundromat Owners, Techs, Investors & Pros (established 2015). Nick built WashBizHub specifically for the laundromat industry — not as a generic business marketplace, but as a dedicated platform where laundromat owners, investors, and brokers can transact with confidence.
                    </p>
                    <p className="text-white/65 text-sm leading-relaxed">
                      Every listing on WashBizHub reaches an audience of qualified buyers who are specifically looking for laundromat investment opportunities — not car washes, dry cleaners, or other businesses. This focused audience means faster sales and less time wasted on unqualified inquiries.
                    </p>
                    <div className="flex flex-wrap gap-3 mt-5">
                      {[
                        "Laundromat professionals nationwide",
                        "3rd generation operator",
                        "CLEANBI™ creator",
                        "Est. 2024"
                      ].map(tag => (
                        <Badge
                          key={tag}
                          className="no-default-hover-elevate no-default-active-elevate bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/25 text-xs"
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* ── Final CTA ── */}
        <section className="py-12 sm:py-16 bg-background border-t border-border">
          <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-3xl font-black text-foreground mb-3">Ready to List Your Laundromat?</h2>
            <p className="text-muted-foreground text-lg mb-8">It takes 10 minutes. It's completely free. Your contact info goes straight to buyers.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a href="#listing-form">
                <Button size="lg" className="font-bold" style={{ backgroundColor: "#C8A661", color: "#09152B" }} data-testid="button-final-cta">
                  Post Your Free Listing <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </a>
              <Link href="/valuation-calculator">
                <Button size="lg" variant="outline" data-testid="button-valuation">
                  <DollarSign className="h-5 w-5 mr-2" /> Estimate My Value First
                </Button>
              </Link>
            </div>
            <p className="text-xs text-muted-foreground mt-4">Questions? Email <a href="mailto:listings@washbizhub.com" className="underline">listings@washbizhub.com</a></p>
          </div>
        </section>

      </div>
    </>
  );
}
