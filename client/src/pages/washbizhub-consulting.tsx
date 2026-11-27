import { useState, useEffect, useRef, useMemo } from "react";
import { DealSnapshotPanel } from "@/components/DealSnapshotPanel";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getStripe } from "@/lib/lazy-stripe";
import { useLocation, useSearch } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SEO } from "@/components/SEO";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  CheckCircle,
  Users,
  Zap,
  TrendingUp,
  AlertTriangle,
  Shield,
  Target,
  DollarSign,
  MapPin,
  Building2,
  Calculator,
  Clock,
  Star,
  ChevronRight,
  FileText,
  BarChart3,
  Bot,
  Loader2,
  ArrowRight,
  Crown,
  Sparkles,
  Globe,
  Lock,
  CreditCard,
  CheckCircle2,
  ChevronDown
} from "lucide-react";

interface ConsultationTier {
  id: string;
  name: string;
  price: number;
  popular?: boolean;
  features: string[];
  includes: Record<string, boolean | number>;
  turnaround: string;
}

interface ExpertAnalysis {
  expert: {
    name: string;
    title: string;
    expertise: string;
    icon: string;
  };
  analysis: string;
  keyFindings: string[];
  recommendation?: string;
  confidence?: number;
}

interface ConsultationResult {
  sessionId: string;
  address: string;
  timestamp: string;
  tier: ConsultationTier;
  calculatorResults: {
    cleanbi: { score: number; grade: string; factors: Record<string, number> };
    valuation: { estimatedValue: number; multiple: number };
    roi: { annualROI: number; monthlyROI: number };
    breakeven: { months: number; years: number };
  };
  expertAnalyses: ExpertAnalysis[];
  finalRecommendation: {
    verdict: string;
    confidence: number;
    summary: string;
    keyStrengths: string[];
    keyRisks: string[];
    actionItems: string[];
  };
  daveMenzReview?: {
    expert: { name: string; title: string; company: string };
    analysis: string;
  };
  larryLarsenReview?: {
    expert: { name: string; title: string; };
    analysis: string;
    cost: number;
  };
  perplexityResearch?: {
    research: string;
    cost: number;
  };
  competitionHeatmap?: {
    competitors: any[];
    marketSaturation: number;
  };
  pricingStrategy?: {
    recommendations: any[];
    projectedRevenueIncrease: number;
  };
  totalCost: number;
  dataSources?: string[];
}

const EXPERT_ICONS: Record<string, any> = {
  marketAnalyst: BarChart3,
  financialAnalyst: DollarSign,
  operationsExpert: Building2,
  riskAssessor: AlertTriangle,
  strategicAdvisor: Target,
  daveMenz: Crown,
};

const VERDICT_COLORS: Record<string, string> = {
  "STRONG BUY": "from-green-600 to-green-500",
  "BUY": "from-green-500 to-green-400",
  "HOLD": "from-[#C8A661] to-[#B8964E]",
  "CAUTION": "bg-[#C8A661]",
  "AVOID": "from-red-600 to-red-500",
};

const VERDICT_TEXT_LABELS: Record<string, string> = {
  "STRONG BUY": "Strong Buy",
  "BUY": "Buy",
  "HOLD": "Hold",
  "CAUTION": "Caution",
  "AVOID": "Avoid",
};

function getGradeColor(grade: string): string {
  const g = grade?.toUpperCase() || "";
  if (g === "A" || g === "A+") return "#22C55E";
  if (g === "B" || g === "B+" || g === "B-") return "#A3E635";
  if (g === "C" || g === "C+" || g === "C-") return "#FBBF24";
  return "#C8A661";
}

function getDisplayGrade(grade: string): string {
  const g = grade?.toUpperCase() || "";
  if (g === "D" || g === "D+" || g === "D-" || g === "F") return "Needs Work";
  return grade;
}

const DATA_SOURCES = [
  "Census Bureau",
  "Census Housing",
  "Walk Score",
  "Google Solar",
  "OpenEI",
  "CLEANBI 17-Factor",
  "Google Places",
];

const FORM_STORAGE_KEY = "consultation_form_data";
const TIER_STORAGE_KEY = "consultation_selected_tier";

// A realistic, fully-rendered example so prospects see the actual deliverable
// (not just marketing). Uses the exact ConsultationResult shape, so it renders
// through the same results view as a paid consultation — output always matches.
const SAMPLE_CONSULTATION: ConsultationResult = {
  sessionId: "SAMPLE-DEMO",
  address: "1420 W Irving Park Rd, Chicago, IL 60613",
  timestamp: new Date().toISOString(),
  tier: {
    id: "consultation",
    name: "WashBizHub Consultation",
    price: 399,
    features: [],
    includes: {},
    turnaround: "Instant",
  },
  calculatorResults: {
    cleanbi: {
      score: 82,
      grade: "B+",
      factors: {
        populationDensity: 88,
        medianIncome: 74,
        renterRatio: 91,
        competitionDensity: 63,
        trafficCount: 80,
        visibility: 77,
        parking: 58,
        walkability: 85,
        anchorTenants: 79,
        householdSize: 72,
        incomeGrowth: 68,
        marketSaturation: 61,
        crimeSafety: 70,
        utilityCost: 64,
        equipmentCondition: 75,
        leaseRisk: 66,
        demandIndex: 83,
      },
    },
    valuation: { estimatedValue: 612000, multiple: 3.4 },
    roi: { annualROI: 22.4, monthlyROI: 1.87 },
    breakeven: { months: 38, years: 3.2 },
  },
  expertAnalyses: [
    {
      expert: { name: "Market & Location", title: "Demographics, competition & demand", expertise: "market", icon: "marketAnalyst" },
      analysis:
        "The 3-mile trade area holds ~118,000 residents with a 91% renter ratio — the single strongest demand signal for a laundromat. Median household income of $61,400 sits in the sweet spot: high enough to support wash-dry-fold, low enough that in-unit laundry is uncommon. Four competitors fall within a mile, but two are aging card-only stores with weak reviews, leaving a clear opening for a modern, app-enabled operation.",
      keyFindings: ["91% renters within 3 mi", "118K population in trade area", "2 of 4 competitors are dated"],
      recommendation: "Position as the premium, app-enabled option against tired incumbents.",
      confidence: 86,
    },
    {
      expert: { name: "Financial & Valuation", title: "Valuation, ROI & cash flow", expertise: "financial", icon: "financialAnalyst" },
      analysis:
        "At the $585,000 asking price against ~$181,000 trailing net, the deal trades near a 3.2x multiple — fair-to-favorable for this revenue band. Our model projects a 22.4% annual cash-on-cash return with a ~38-month breakeven assuming a 20% SBA 7(a) down payment. The largest swing factor is the utility line: gas-heat dryers here run ~14% above the metro average, so verify the trailing 12 months of bills before close.",
      keyFindings: ["3.4x estimated value multiple", "22.4% projected annual ROI", "38-month breakeven"],
      recommendation: "Offer $560K subject to verified utility and revenue documentation.",
      confidence: 83,
    },
    {
      expert: { name: "Operations & Equipment", title: "Equipment, layout & efficiency", expertise: "operations", icon: "operationsExpert" },
      analysis:
        "Equipment mix is 30 washers / 25 dryers at an average age of 6 years — serviceable, with roughly 4–5 years of useful life before a meaningful retool. Turns-per-day sit around 3.1, below the 4.0+ that top quartile stores hit, signaling pricing and throughput upside. Adding 4 high-capacity 60lb washers would capture comforter and commercial WDF volume the current floor turns away.",
      keyFindings: ["Avg equipment age 6 yrs", "3.1 turns/day (upside to 4.0+)", "No 60lb high-capacity units"],
      recommendation: "Budget a phased $40–55K retool in year 2, lead with 60lb capacity.",
      confidence: 79,
    },
    {
      expert: { name: "Risk & Lease", title: "Lease terms, red flags & risk", expertise: "risk", icon: "riskAssessor" },
      analysis:
        "The remaining lease runs 6 years with two 5-year options — adequate for an SBA loan, but the 3.5% annual escalator outpaces projected revenue growth and compresses margin by year 7. CAM is uncapped, a common trap on strip-center deals. There is no exclusivity clause, so a competitor could open in the same center. These are negotiable, not deal-killers.",
      keyFindings: ["3.5% uncapped escalator", "Uncapped CAM", "No use-exclusivity clause"],
      recommendation: "Negotiate a CAM cap and a laundry-use exclusivity before signing.",
      confidence: 77,
    },
    {
      expert: { name: "Strategy & Next Steps", title: "Negotiation & action plan", expertise: "strategy", icon: "strategicAdvisor" },
      analysis:
        "This is a BUY at the right terms. The location fundamentals are strong and the incumbents are beatable; the value is created in the negotiation and the year-2 retool, not the day-one purchase. Lead your offer with the utility and CAM concerns as price-defensible facts, and tie a portion of the price to verified trailing revenue. Move quickly — clean B+ locations with this renter density do not sit long.",
      keyFindings: ["BUY conditional on terms", "Value in negotiation + retool", "Act before competitors note the gap"],
      recommendation: "Submit offer this week with documentation contingencies attached.",
      confidence: 85,
    },
  ],
  finalRecommendation: {
    verdict: "BUY",
    confidence: 84,
    summary:
      "1420 W Irving Park Rd is a strong acquisition candidate. A dense, heavily-renter trade area and beatable incumbents support durable demand, and the deal trades at a fair 3.2x multiple with a projected 22.4% annual return. The risks are real but standard and negotiable — an above-average utility load, an uncapped lease escalator and CAM, and equipment that will need a phased retool by year two. Buy it at the right terms: lead with the utility and lease concerns to defend a ~$560K price, attach documentation contingencies, and plan the 60lb-led retool now.",
    keyStrengths: [
      "91% renter ratio across a 118K-person trade area",
      "Fair 3.2x multiple with 22.4% projected annual ROI",
      "Two of four nearby competitors are dated and beatable",
      "Lease term long enough to qualify for SBA 7(a)",
    ],
    keyRisks: [
      "Utility (gas-heat dryer) load runs ~14% above metro average",
      "3.5% uncapped lease escalator and uncapped CAM",
      "Equipment averages 6 yrs — retool needed by year 2",
      "No use-exclusivity clause in the current lease",
    ],
    actionItems: [
      "Pull and verify the trailing 12 months of utility bills before offer",
      "Offer ~$560K subject to verified revenue and utility documentation",
      "Negotiate a CAM cap and laundry-use exclusivity into the lease",
      "Model a phased $40–55K year-2 retool led by 60lb high-capacity washers",
    ],
  },
  competitionHeatmap: {
    competitors: [{}, {}, {}, {}],
    marketSaturation: 61,
  },
  pricingStrategy: {
    recommendations: [
      { machineType: "Top-load washer", recommendedBase: 3.25, peakPrice: 3.75 },
      { machineType: "40lb front-load", recommendedBase: 6.5, peakPrice: 7.5 },
      { machineType: "Dryer (per cycle)", recommendedBase: 2.5, peakPrice: 3.0 },
    ],
    projectedRevenueIncrease: 14,
  },
  totalCost: 399,
  dataSources: DATA_SOURCES,
};

const ANALYSIS_PILLARS = [
  {
    id: "market",
    title: "Market & Location",
    specialty: "Demographics, competition & demand",
    bio: "Grades the address with CLEANBI's 17-factor model — demographics, competition density, traffic and demand signals.",
    icon: BarChart3,
  },
  {
    id: "financial",
    title: "Financial & Valuation",
    specialty: "Valuation, ROI & cash flow",
    bio: "Models valuation, ROI, breakeven and financing so the price and projected returns are pressure-tested.",
    icon: DollarSign,
  },
  {
    id: "operations",
    title: "Operations & Equipment",
    specialty: "Equipment, layout & efficiency",
    bio: "Reviews equipment mix, age and utilization to flag retool needs and operational upside.",
    icon: Building2,
  },
  {
    id: "risk",
    title: "Risk & Lease",
    specialty: "Lease terms, red flags & risk",
    bio: "Surfaces lease, utility and market risks before they become six-figure mistakes.",
    icon: AlertTriangle,
  },
  {
    id: "strategy",
    title: "Strategy & Next Steps",
    specialty: "Negotiation & action plan",
    bio: "Turns the verdict into a negotiation and next-step playbook tailored to your project.",
    icon: Target,
  },
];

export default function WashBizHubConsultation() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const [selectedTier, setSelectedTier] = useState<string>("consultation");
  const [step, setStep] = useState<"select" | "input" | "processing" | "results">("select");
  const [consultationResult, setConsultationResult] = useState<ConsultationResult | null>(null);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [paymentVerified, setPaymentVerified] = useState(false);
  const [isSampleMode, setIsSampleMode] = useState(false);

  const viewSample = () => {
    setConsultationResult(SAMPLE_CONSULTATION);
    setIsSampleMode(true);
    setStep("results");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const exitSample = () => {
    setIsSampleMode(false);
    setConsultationResult(null);
    setStep("select");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Derive handoff banner visibility directly from URL params each render so it
  // disappears the moment params are stripped (e.g., Stripe cancel navigate-replace).
  const handoff = useMemo(() => {
    const p = new URLSearchParams(searchString);
    const grade = (p.get("grade") || "").toUpperCase();
    const score = p.get("score") || "";
    if (!grade && !score) return null;
    return { grade, score };
  }, [searchString]);

  const [formData, setFormData] = useState({
    address: "",
    lat: "",
    lng: "",
    population: "",
    medianIncome: "",
    competitors: "",
    rentPerSqFt: "",
    squareFootage: "",
    walkScore: "",
    trafficCount: "",
    monthlyRevenue: "",
    monthlyRent: "",
    monthlyExpenses: "",
    askingPrice: "",
    downPaymentPercent: "20",
    loanRate: "7.5",
    loanTerm: "10",
    washers: "",
    dryers: "",
    equipmentAge: "",
    additionalContext: "",
  });

  const { data: tiers, isLoading: tiersLoading } = useQuery<ConsultationTier[]>({
    queryKey: ["/api/consultation-council/tiers"],
  });

  // Warm handoff from CLEANBI Explorer: read ?address, ?grade, ?score, ?cleanbiId
  // and prefill the form + auto-suggest a tier so buyers land on a relevant tier
  // (low grades → Quick 2nd opinion; A/B → Full Pro; C → Deep Dive).
  useEffect(() => {
    const p = new URLSearchParams(searchString);
    const handoffAddress = p.get("address");
    const handoffGrade = (p.get("grade") || "").toUpperCase();
    if (handoffAddress) {
      setFormData(prev => ({ ...prev, address: prev.address || handoffAddress }));
    }
    if (handoffGrade) {
      // Tier IDs from server/consultation-tiers.ts: consultation ($399, included with Pro).
      // Every project starts with The WashBizHub Consultation regardless of grade.
      setSelectedTier("consultation");
    }
    if (handoffAddress) {
      setStep("input");
    }
  }, [searchString]);

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const sessionId = params.get("session_id");
    const success = params.get("success");

    if (sessionId && success === "true" && !paymentVerified) {
      setPaymentVerified(true);

      const savedFormData = sessionStorage.getItem(FORM_STORAGE_KEY);
      const savedTier = sessionStorage.getItem(TIER_STORAGE_KEY);

      if (savedFormData && savedTier) {
        const parsedFormData = JSON.parse(savedFormData);
        setFormData(parsedFormData);
        setSelectedTier(savedTier);
        setStep("processing");
        setProcessingProgress(0);

        toast({
          title: "Payment Successful",
          description: "Starting your WashBizHub Pro Consulting analysis...",
        });

        const progressInterval = setInterval(() => {
          setProcessingProgress((prev) => {
            if (prev >= 90) {
              clearInterval(progressInterval);
              return 90;
            }
            return prev + Math.random() * 15;
          });
        }, 500);

        consultationMutation.mutate({ ...parsedFormData, tier: savedTier, sessionId: sessionId || undefined });

        sessionStorage.removeItem(FORM_STORAGE_KEY);
        sessionStorage.removeItem(TIER_STORAGE_KEY);

        navigate("/washbizhub-consulting", { replace: true });
      } else {
        toast({
          title: "Session Expired",
          description: "Please fill in your property details again.",
          variant: "destructive",
        });
        setStep("select");
      }
    }

    if (params.get("canceled") === "true" || params.get("cancelled") === "true") {
      toast({
        title: "Payment Canceled",
        description: "Your consultation was not purchased.",
        variant: "destructive",
      });
      const savedTier = sessionStorage.getItem(TIER_STORAGE_KEY);
      if (savedTier) setSelectedTier(savedTier);
      setStep("input");
      navigate("/washbizhub-consulting", { replace: true });
    }
  }, [searchString, paymentVerified, navigate, toast]);

  const consultationMutation = useMutation({
    mutationFn: async (data: typeof formData & { tier: string; sessionId?: string }) => {
      const response = await apiRequest("POST", "/api/consultation-council/tiered", {
        tier: data.tier,
        sessionId: data.sessionId,
        address: data.address,
        lat: parseFloat(data.lat) || undefined,
        lng: parseFloat(data.lng) || undefined,
        population: parseInt(data.population) || undefined,
        medianIncome: parseInt(data.medianIncome) || undefined,
        competitors: parseInt(data.competitors) || undefined,
        rentPerSqFt: parseFloat(data.rentPerSqFt) || undefined,
        squareFootage: parseInt(data.squareFootage) || undefined,
        walkScore: parseInt(data.walkScore) || undefined,
        trafficCount: parseInt(data.trafficCount) || undefined,
        monthlyRevenue: parseInt(data.monthlyRevenue) || undefined,
        monthlyRent: parseInt(data.monthlyRent) || undefined,
        monthlyExpenses: parseInt(data.monthlyExpenses) || undefined,
        askingPrice: parseInt(data.askingPrice) || undefined,
        downPaymentPercent: parseInt(data.downPaymentPercent) || undefined,
        loanRate: parseFloat(data.loanRate) || undefined,
        loanTerm: parseInt(data.loanTerm) || undefined,
        washers: parseInt(data.washers) || undefined,
        dryers: parseInt(data.dryers) || undefined,
        equipmentAge: parseInt(data.equipmentAge) || undefined,
        additionalContext: data.additionalContext || undefined,
      });
      return response.json();
    },
    onSuccess: (result) => {
      setConsultationResult(result);
      setStep("results");
      toast({
        title: "Analysis Complete",
        description: `Your ${result.tier.name} consultation is ready!`,
      });
    },
    onError: (error: Error) => {
      setStep("input");
      toast({
        title: "Analysis Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async (tierId: string) => {
      const response = await apiRequest("POST", "/api/consultation-council/checkout", {
        tierId,
        address: formData.address,
      });
      return response.json();
    },
    onSuccess: async (data) => {
      if (data.included) {
        setStep("processing");
        setProcessingProgress(0);
        toast({
          title: "Included with Pro",
          description: "Starting your WashBizHub Consultation...",
        });
        const progressInterval = setInterval(() => {
          setProcessingProgress((prev) => {
            if (prev >= 90) {
              clearInterval(progressInterval);
              return 90;
            }
            return prev + Math.random() * 15;
          });
        }, 500);
        consultationMutation.mutate({ ...formData, tier: selectedTier });
        return;
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else if (data.sessionId) {
        const stripe = await getStripe();
        if (stripe) {
          const { error } = await stripe.redirectToCheckout({ sessionId: data.sessionId });
          if (error) {
            toast({ title: "Payment Error", description: error.message, variant: "destructive" });
          }
        } else {
          toast({
            title: "Payment Configuration Error",
            description: "Stripe is not configured correctly. Please contact support.",
            variant: "destructive",
          });
        }
      }
    },
    onError: (error: Error) => {
      toast({ title: "Checkout Failed", description: error.message, variant: "destructive" });
    },
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleStartAnalysis = () => {
    if (!formData.address) {
      toast({ title: "Address Required", description: "Please enter the property address", variant: "destructive" });
      return;
    }

    setStep("processing");
    setProcessingProgress(0);

    const progressInterval = setInterval(() => {
      setProcessingProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + Math.random() * 15;
      });
    }, 500);

    consultationMutation.mutate({ ...formData, tier: selectedTier });
  };

  const handlePurchase = (tierId: string) => {
    setSelectedTier(tierId);
    setStep("input");
  };

  const handleProceedToCheckout = () => {
    if (!formData.address) {
      toast({ title: "Address Required", description: "Please enter the property address", variant: "destructive" });
      return;
    }

    const tier = tiers?.find(t => t.id === selectedTier);
    if (tier && tier.price > 0) {
      sessionStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(formData));
      sessionStorage.setItem(TIER_STORAGE_KEY, selectedTier);
      checkoutMutation.mutate(selectedTier);
    } else {
      handleStartAnalysis();
    }
  };

  const selectedTierData = tiers?.find(t => t.id === selectedTier);

  const serviceStructuredData = {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "The WashBizHub Consultation",
    "description": "One authoritative AI advisor delivers a BUY / HOLD / CAUTION / AVOID verdict on any laundromat project — acquisition, new build, retool, lease or operate — grounded in CLEANBI scoring, valuation, and real property-record, utility-rate and walkability data.",
    "provider": {
      "@type": "Organization",
      "name": "WashBizHub",
      "url": "https://washbizhub.com"
    },
    "offers": [
      {
        "@type": "Offer",
        "name": "The WashBizHub Consultation",
        "price": "399",
        "priceCurrency": "USD",
        "description": "One authoritative verdict with full CLEANBI breakdown, valuation context, and a negotiation playbook. Included with WashBizHub Pro."
      }
    ],
    "areaServed": "Worldwide",
    "serviceType": "Business Consulting"
  };

  const faqItems = [
    {
      question: "What is The WashBizHub Consultation?",
      answer: "The WashBizHub Consultation is a single authoritative AI advisor that delivers one clear verdict — BUY, HOLD, CAUTION, or AVOID — on your laundromat project. It synthesizes CLEANBI scoring, valuation, financial projections, market, operations, and risk into one decision, grounded in real property records, local utility rates, walkability and demographic data — not generic AI guesses."
    },
    {
      question: "How is this different from traditional consulting?",
      answer: "Traditional consulting costs $5,000-$10,000 and takes weeks. The WashBizHub Consultation is $399 per project (included with WashBizHub Pro) and delivers a complete verdict in minutes — the same authoritative analysis, automated."
    },
    {
      question: "What is the CLEANBI Score?",
      answer: "CLEANBI is our proprietary 17-factor scoring system that analyzes any property address globally, evaluating demographics, competition, traffic, income levels, and market saturation to give you a grade from A to F."
    },
    {
      question: "What kinds of projects can it evaluate?",
      answer: "The WashBizHub Consultation spans the full laundromat lifecycle — acquisition, new build, retool, lease, and operate. It works for laundromats for sale, new location scouting, competitor analysis, or evaluating your own business in 220+ countries worldwide."
    },
  ];

  return (
    <>
        <SEO
        title="The WashBizHub Consultation — One Authoritative Laundromat Verdict"
        description="One authoritative AI advisor delivers a BUY / HOLD / CAUTION / AVOID verdict on any laundromat project — acquisition, new build, retool, lease or operate — grounded in CLEANBI scoring, valuation, and real property-record, utility-rate and walkability data."
        canonicalUrl="/washbizhub-consulting"
        keywords={[
          "laundromat consultation",
          "AI laundromat analysis",
          "CLEANBI score",
          "laundromat valuation",
          "laundromat advisor",
          "laundromat business analysis",
          "buy laundromat",
          "laundromat investment",
          "laundromat ROI calculator",
          "laundromat due diligence"
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Plan", url: "/plan" },
          { name: "The WashBizHub Consultation", url: "/washbizhub-consulting" }
        ]}
        structuredData={[serviceStructuredData]}
        faqs={faqItems}
        ogType="website"
        author={{
          name: "The WashBizHub Consultation",
          expertise: "Laundromat Business Intelligence",
          credentials: "One authoritative advisor powered by Google Gemini, grounded in the WashBizHub data platform"
        }}
      />

      <div className="min-h-screen bg-background">
        {step === "select" && (
          <div className="relative">
            {/* Premium Hero Section */}
            <section className="relative overflow-hidden bg-gradient-to-br from-[#001428] via-[#001F3F] to-[#002B5C] py-20 lg:py-32">
              {/* Animated floating orbs */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-20 left-[10%] w-64 h-64 bg-teal-500/10 rounded-full blur-3xl animate-pulse" />
                <div className="absolute top-40 right-[15%] w-80 h-80 bg-[#C8A661]/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />
                <div className="absolute bottom-20 left-[30%] w-72 h-72 bg-blue-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "2s" }} />
                <div className="absolute top-10 right-[40%] w-48 h-48 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "0.5s" }} />
              </div>

              <div className="relative max-w-7xl mx-auto px-4">
                <div className="text-center">
                  {/* Premium badge */}
                  <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 rounded-full bg-gradient-to-r bg-[#C8A661]/20 border border-[#C8A661]/30" data-testid="badge-premium">
                    <Sparkles className="w-4 h-4 text-[#C8A661]" />
                    <span className="text-[#C8A661] font-medium text-sm">Creating Millionaires One Customer at a Time</span>
                  </div>

                  {/* Main headline */}
                  <h1 className="text-4xl sm:text-5xl lg:text-7xl font-black text-white mb-6 tracking-tight" data-testid="text-page-title">
                    WashBizHub
                    <span className="block bg-gradient-to-r from-teal-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
                      Pro Consulting
                    </span>
                  </h1>

                  {/* Subheadline */}
                  <p className="text-xl sm:text-2xl text-white/80 max-w-3xl mx-auto mb-4 leading-relaxed">
                    The same number-crunching a $500–$2,000 consultant runs — 
                    <span className="text-teal-400 font-semibold"> in 60 seconds, for a fraction of the price.</span>
                  </p>
                  <p className="text-base sm:text-lg text-white/60 max-w-2xl mx-auto mb-8">
                    One authoritative advisor delivers a single clear verdict — BUY, HOLD, CAUTION or AVOID — across the full laundromat lifecycle: acquisition, new build, retool, lease and operate. Grounded in CLEANBI, valuation, and live property-record, utility-rate, walkability and demographic data — not generic AI guesses — analyzed and delivered instantly.
                  </p>

                  {/* Trust badges row */}
                  <div className="flex flex-wrap items-center justify-center gap-6 mb-10" data-testid="trust-badges">
                    <div className="flex items-center gap-2 text-white/70">
                      <Users className="w-5 h-5 text-teal-400" />
                      <span className="font-medium">80,000+ Community</span>
                    </div>
                    <div className="flex items-center gap-2 text-white/70">
                      <Globe className="w-5 h-5 text-teal-400" />
                      <span className="font-medium">220+ Countries</span>
                    </div>
                    <div className="flex items-center gap-2 text-white/70">
                      <Lock className="w-5 h-5 text-teal-400" />
                      <span className="font-medium">Secure Payments</span>
                    </div>
                  </div>

                  {/* Premium price comparison box */}
                  <div className="inline-block" data-testid="price-comparison-box">
                    <div className="relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 max-w-xl">
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge className="bg-[#C8A661] text-[#0A1628] font-bold px-4" variant="secondary">
                          SAVE $9,000+
                        </Badge>
                      </div>
                      <div className="space-y-3 mt-2">
                        <p className="text-white/60 text-lg">
                          Traditional consulting:
                          <span className="line-through ml-2 text-white/40">$5,000 - $10,000</span>
                        </p>
                        <p className="text-3xl sm:text-4xl font-black">
                          <span className="text-white">The WashBizHub Consultation: </span>
                          <span className="text-[#C8A661]">$399</span>
                        </p>
                        <p className="text-white/50 text-sm">
                          One authoritative verdict — included with WashBizHub Pro, delivered in minutes not weeks
                        </p>
                      </div>
                      <div className="flex items-center justify-center gap-4 mt-6 pt-6 border-t border-white/10">
                        <CreditCard className="w-5 h-5 text-white/40" />
                        <span className="text-white/40 text-sm">Powered by Stripe</span>
                      </div>
                    </div>
                  </div>

                  {/* See the actual deliverable, not just marketing */}
                  <div className="mt-10 flex flex-col items-center gap-3">
                    <Button
                      size="lg"
                      onClick={viewSample}
                      className="bg-[#C8A661] text-[#09152B] font-bold"
                      data-testid="button-view-sample"
                    >
                      <FileText className="w-5 h-5 mr-2" />
                      See a real sample report
                    </Button>
                    <p className="text-white/50 text-sm">
                      Walk through an actual verdict — no signup, no payment
                    </p>
                  </div>

                  {/* Scroll indicator */}
                  <div className="mt-12 animate-bounce">
                    <ChevronDown className="w-8 h-8 text-white/40 mx-auto" />
                  </div>
                </div>
              </div>
            </section>

            {/* ── Quick Deal Check ──────────────────────────────────────── */}
            <section className="py-14 px-4" style={{ background: "#060f1e", borderBottom: "1px solid rgba(200,166,97,0.15)" }} data-testid="section-fb-deal-hook">
              <div className="max-w-3xl mx-auto">
                <div className="text-center mb-8">
                  <div className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full text-xs font-semibold"
                    style={{ background: "rgba(200,166,97,0.12)", border: "1px solid rgba(200,166,97,0.3)", color: "#C8A661" }}>
                    <Bot className="w-3.5 h-3.5" />
                    Free AI Deal Check
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-white mb-3">
                    Have a Deal You Want to Analyze?
                  </h2>
                  <p className="text-white/60 max-w-xl mx-auto">
                    Drop your numbers below and get a free AI verdict in 30 seconds — then decide if it's worth a full Pro Consulting.
                  </p>
                </div>
                <DealSnapshotPanel standalone={true} />
                <p className="text-center text-xs text-white/30 mt-4">
                  Free · Powered by Gemini AI · No account required · Nick Kremers reviews escalated consultations
                </p>
              </div>
            </section>

            {/* Visual Process Flow Section */}
            <section className="py-20 bg-background border-b" data-testid="section-process-flow">
              <div className="max-w-5xl mx-auto px-4">
                <div className="text-center mb-12">
                  <h2 className="text-3xl sm:text-4xl font-bold mb-4">How It Works</h2>
                  <p className="text-muted-foreground text-lg">Three simple steps to professional-grade analysis</p>
                </div>

                <div className="relative">
                  {/* Connecting line */}
                  <div className="hidden md:block absolute top-16 left-[16.5%] right-[16.5%] h-0.5 bg-gradient-to-r from-teal-500 via-[#C8A661] to-green-500" />

                  <div className="grid md:grid-cols-3 gap-8">
                    {/* Step 1 */}
                    <div className="relative text-center" data-testid="process-step-1">
                      <div className="relative z-10 w-32 h-32 mx-auto mb-6 rounded-full bg-gradient-to-br from-teal-500/20 to-teal-600/20 border-2 border-teal-500/30 flex items-center justify-center">
                        <MapPin className="w-12 h-12 text-teal-500" />
                        <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-teal-500 text-white font-bold flex items-center justify-center text-sm">1</div>
                      </div>
                      <h3 className="text-xl font-bold mb-2">Enter Address</h3>
                      <p className="text-muted-foreground">Provide the property address and any available financial details</p>
                    </div>

                    {/* Step 2 */}
                    <div className="relative text-center" data-testid="process-step-2">
                      <div className="relative z-10 w-32 h-32 mx-auto mb-6 rounded-full bg-gradient-to-br bg-[#C8A661]/20 border-2 border-[#C8A661]/30 flex items-center justify-center">
                        <Bot className="w-12 h-12 text-[#C8A661]" />
                        <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-[#C8A661] text-black font-bold flex items-center justify-center text-sm">2</div>
                      </div>
                      <h3 className="text-xl font-bold mb-2">AI Analysis</h3>
                      <p className="text-muted-foreground">Your advisor analyzes 17+ data points and weighs the full picture in minutes</p>
                    </div>

                    {/* Step 3 */}
                    <div className="relative text-center" data-testid="process-step-3">
                      <div className="relative z-10 w-32 h-32 mx-auto mb-6 rounded-full bg-gradient-to-br from-green-500/20 to-green-600/20 border-2 border-green-500/30 flex items-center justify-center">
                        <FileText className="w-12 h-12 text-green-500" />
                        <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-green-500 text-white font-bold flex items-center justify-center text-sm">3</div>
                      </div>
                      <h3 className="text-xl font-bold mb-2">Get Report</h3>
                      <p className="text-muted-foreground">Receive comprehensive analysis with actionable recommendations</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Premium Tier Cards Section */}
            <section className="py-20 bg-muted/30" data-testid="section-tiers">
              <div className="max-w-7xl mx-auto px-4">
                <div className="text-center mb-12">
                  <h2 className="text-3xl sm:text-4xl font-bold mb-4">One Consultation, Two Ways to Get It</h2>
                  <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                    The WashBizHub Consultation is $399 per project — included with WashBizHub Pro.
                  </p>
                </div>

                <div className="grid md:grid-cols-1 gap-6 max-w-md mx-auto">
                  {tiersLoading ? (
                    Array(1).fill(0).map((_, i) => (
                      <Card key={i} className="animate-pulse">
                        <CardHeader className="h-32 bg-muted" />
                        <CardContent className="h-48 bg-muted/50" />
                      </Card>
                    ))
                  ) : (
                    tiers?.map((tier) => {
                      const isPopular = tier.popular;
                      const isPremium = tier.id === "founder" || tier.name.toLowerCase().includes("founder");

                      return (
                        <Card
                          key={tier.id}
                          className={`relative flex flex-col transition-all duration-300 hover-elevate ${
                            selectedTier === tier.id ? "ring-2 ring-accent" : ""
                          } ${isPopular ? "ring-2 ring-teal-500/50 shadow-lg shadow-teal-500/10" : ""} ${
                            isPremium ? "border-[#C8A661]/30" : ""
                          }`}
                          data-testid={`card-tier-${tier.id}`}
                        >
                          {/* Premium tier gold header */}
                          {isPremium && (
                            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#C8A661] via-[#E2CC93] to-[#C8A661] rounded-t-lg" />
                          )}

                          {isPopular && (
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                              <Badge className="bg-teal-500 text-white font-bold shadow-lg">
                                <Star className="w-3 h-3 mr-1" />
                                Most Popular
                              </Badge>
                            </div>
                          )}

                          <CardHeader className={`pt-8 ${isPremium ? "pt-10" : ""}`}>
                            <CardTitle className="flex items-center gap-2">
                              {isPremium && <Crown className="w-5 h-5 text-[#C8A661]" />}
                              {tier.name}
                            </CardTitle>
                            <div className="flex items-baseline gap-2 mt-2">
                              <span className="text-4xl font-black">${tier.price}</span>
                              <Badge variant="outline" className="text-xs">one-time</Badge>
                            </div>
                          </CardHeader>

                          <CardContent className="flex-1">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4 pb-4 border-b">
                              <Clock className="w-4 h-4" />
                              <span>Delivery: {tier.turnaround}</span>
                            </div>
                            <ul className="space-y-3">
                              {tier.features.map((feature, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm">
                                  <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                                  <span>{feature}</span>
                                </li>
                              ))}
                            </ul>
                          </CardContent>

                          <CardFooter>
                            <Button
                              className={`w-full gap-2 ${
                                isPremium
                                  ? "bg-[#C8A661] text-[#09152B] font-bold border border-[#C8A661]"
                                  : isPopular
                                  ? "bg-teal-500 text-white border border-teal-500"
                                  : ""
                              }`}
                              variant={isPopular || isPremium ? "default" : "outline"}
                              onClick={() => handlePurchase(tier.id)}
                              data-testid={`button-select-${tier.id}`}
                            >
                              {tier.price === 0 ? "Start Free Analysis" : `Get ${tier.name}`}
                              <ArrowRight className="w-4 h-4" />
                            </Button>
                          </CardFooter>
                        </Card>
                      );
                    })
                  )}
                </div>
              </div>
            </section>

            {/* What The Consultation Covers Section */}
            <section className="py-20 bg-gradient-to-br from-[#001428] via-[#001F3F] to-[#002B5C]" data-testid="section-coverage">
              <div className="max-w-7xl mx-auto px-4">
                <div className="text-center mb-12">
                  <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">What The WashBizHub Consultation Covers</h2>
                  <p className="text-white/60 text-lg max-w-2xl mx-auto">
                    One authoritative advisor weighs every angle of your project — then delivers a single clear verdict, grounded in real property, utility-rate, walkability and demographic data, not generic AI guesses.
                  </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {ANALYSIS_PILLARS.map((pillar) => (
                    <div
                      key={pillar.id}
                      className="relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 transition-all duration-300 hover:bg-white/10 hover:border-white/20"
                      data-testid={`card-pillar-${pillar.id}`}
                    >
                      <div className="flex items-start gap-4 mt-2">
                        <div className="w-16 h-16 rounded-xl flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-teal-500/20 to-cyan-500/20 border border-teal-500/20">
                          <pillar.icon className="w-8 h-8 text-teal-400" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-bold text-white truncate">{pillar.title}</h3>
                          <p className="text-sm font-medium text-teal-400">{pillar.specialty}</p>
                        </div>
                      </div>

                      <p className="text-white/60 text-sm mt-4 leading-relaxed">{pillar.bio}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* FAQ Section */}
            <section className="py-20 bg-background" data-testid="section-faq">
              <div className="max-w-4xl mx-auto px-4">
                <div className="text-center mb-12">
                  <h2 className="text-3xl sm:text-4xl font-bold mb-4" data-testid="text-faq-heading">
                    Frequently Asked Questions
                  </h2>
                  <p className="text-muted-foreground text-lg">Everything you need to know about the WashBizHub Pro Consulting</p>
                </div>

                <div className="space-y-4">
                  {faqItems.map((faq, index) => (
                    <Card key={index} className="overflow-hidden" data-testid={`card-faq-${index}`}>
                      <Accordion type="single" collapsible>
                        <AccordionItem value={`faq-${index}`} className="border-none">
                          <AccordionTrigger className="px-6 py-4 text-left hover:no-underline" data-testid={`accordion-faq-${index}`}>
                            <span className="text-base font-semibold">{faq.question}</span>
                          </AccordionTrigger>
                          <AccordionContent className="px-6 pb-4">
                            <p className="text-muted-foreground leading-relaxed">{faq.answer}</p>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    </Card>
                  ))}
                </div>
              </div>
            </section>

            {/* Trust Footer Section */}
            <section className="py-16 bg-gradient-to-br from-[#001428] via-[#001F3F] to-[#002B5C]" data-testid="section-trust-footer">
              <div className="max-w-5xl mx-auto px-4">
                <div className="grid md:grid-cols-3 gap-8 text-center">
                  {/* Security */}
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 rounded-full bg-teal-500/20 flex items-center justify-center mb-4">
                      <Shield className="w-8 h-8 text-teal-400" />
                    </div>
                    <h3 className="text-white font-bold mb-2">Secure Platform</h3>
                    <p className="text-white/50 text-sm">Your data and transactions are protected with industry-standard security</p>
                  </div>

                  {/* Secure Payments */}
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 rounded-full bg-[#C8A661]/20 flex items-center justify-center mb-4">
                      <CreditCard className="w-8 h-8 text-[#C8A661]" />
                    </div>
                    <h3 className="text-white font-bold mb-2">Powered by Stripe</h3>
                    <p className="text-white/50 text-sm">Secure payment processing trusted by millions of businesses</p>
                  </div>

                  {/* Guarantee */}
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mb-4">
                      <CheckCircle className="w-8 h-8 text-green-400" />
                    </div>
                    <h3 className="text-white font-bold mb-2">Satisfaction Guaranteed</h3>
                    <p className="text-white/50 text-sm">100% money-back guarantee if you're not satisfied with your analysis</p>
                  </div>
                </div>

                {/* Partner logos placeholder */}
                <div className="mt-12 pt-8 border-t border-white/10 text-center">
                  <p className="text-white/30 text-sm mb-4">Trusted Technology Partners</p>
                  <div className="flex items-center justify-center gap-8 text-white/20">
                    <span className="text-sm font-medium">OpenAI</span>
                    <span className="text-sm font-medium">Anthropic</span>
                    <span className="text-sm font-medium">Google Gemini</span>
                    <span className="text-sm font-medium">Stripe</span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {step === "input" && (
          <div className="max-w-4xl mx-auto px-4 py-12">
            <Button
              variant="ghost"
              onClick={() => setStep("select")}
              className="mb-6"
              data-testid="button-back-to-tiers"
            >
              <ChevronRight className="w-4 h-4 rotate-180 mr-2" />
              Back to tier selection
            </Button>

            {handoff && (handoff.grade || handoff.score) && (
              <div
                className="mb-6 rounded-md border border-[#C8A661]/40 bg-gradient-to-br from-[#0A1628] to-[#102444] p-4"
                data-testid="banner-cleanbi-handoff"
              >
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#C8A661] mb-1">
                  Continuing from CLEANBI Explorer
                </p>
                <p className="text-sm text-white leading-snug">
                  {handoff.grade && handoff.score
                    ? `Your ${handoff.grade.charAt(0)}-grade location scored ${handoff.score}/100. Let's get your advisor's verdict on what to do about it.`
                    : handoff.grade
                    ? `Grade ${handoff.grade.charAt(0)} location handed off. We'll dig into the specifics below.`
                    : `Score ${handoff.score}/100 location handed off. We'll dig into the specifics below.`}
                </p>
              </div>
            )}

            <Card className="relative overflow-hidden border-[#C8A661]/25 bg-gradient-to-br from-[#0A1628] via-[#09152B] to-[#0A1628] text-white shadow-xl">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C8A661]/60 to-transparent" />
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <CardTitle className="text-2xl text-white">Tell us about the deal</CardTitle>
                    <CardDescription className="text-[#C8A661]">
                      {selectedTierData?.name} — ${selectedTierData?.price}
                    </CardDescription>
                  </div>
                  <Badge className="border-[#C8A661]/30 bg-[#C8A661]/15 text-[#C8A661]">
                    <Clock className="w-3 h-3 mr-1" />
                    {selectedTierData?.turnaround}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 [&_label]:text-white/70 [&_input]:bg-white/5 [&_input]:border-white/15 [&_input]:text-white [&_input]:placeholder:text-white/35 [&_textarea]:bg-white/5 [&_textarea]:border-white/15 [&_textarea]:text-white [&_textarea]:placeholder:text-white/35">
                <div className="grid gap-4">
                  <div>
                    <Label htmlFor="address" className="text-base font-medium">
                      Property Address <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="address"
                      placeholder="123 Main Street, City, State 12345"
                      value={formData.address}
                      onChange={(e) => handleInputChange("address", e.target.value)}
                      className="mt-1"
                      data-testid="input-address"
                    />
                  </div>
                </div>

                <Accordion type="single" collapsible className="w-full [&_button]:text-white [&>div]:border-white/10">
                  <AccordionItem value="financial">
                    <AccordionTrigger>
                      <span className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Financial Information
                      </span>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid md:grid-cols-2 gap-4 pt-4">
                        <div>
                          <Label htmlFor="askingPrice">Asking Price ($)</Label>
                          <Input
                            id="askingPrice"
                            type="number"
                            placeholder="500000"
                            value={formData.askingPrice}
                            onChange={(e) => handleInputChange("askingPrice", e.target.value)}
                            data-testid="input-asking-price"
                          />
                        </div>
                        <div>
                          <Label htmlFor="monthlyRevenue">Monthly Revenue ($)</Label>
                          <Input
                            id="monthlyRevenue"
                            type="number"
                            placeholder="25000"
                            value={formData.monthlyRevenue}
                            onChange={(e) => handleInputChange("monthlyRevenue", e.target.value)}
                            data-testid="input-monthly-revenue"
                          />
                        </div>
                        <div>
                          <Label htmlFor="monthlyRent">Monthly Rent ($)</Label>
                          <Input
                            id="monthlyRent"
                            type="number"
                            placeholder="4500"
                            value={formData.monthlyRent}
                            onChange={(e) => handleInputChange("monthlyRent", e.target.value)}
                            data-testid="input-monthly-rent"
                          />
                        </div>
                        <div>
                          <Label htmlFor="monthlyExpenses">Monthly Expenses ($)</Label>
                          <Input
                            id="monthlyExpenses"
                            type="number"
                            placeholder="8000"
                            value={formData.monthlyExpenses}
                            onChange={(e) => handleInputChange("monthlyExpenses", e.target.value)}
                            data-testid="input-monthly-expenses"
                          />
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="equipment">
                    <AccordionTrigger>
                      <span className="flex items-center gap-2">
                        <Building2 className="w-4 h-4" />
                        Equipment & Property
                      </span>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid md:grid-cols-3 gap-4 pt-4">
                        <div>
                          <Label htmlFor="washers">Number of Washers</Label>
                          <Input
                            id="washers"
                            type="number"
                            placeholder="30"
                            value={formData.washers}
                            onChange={(e) => handleInputChange("washers", e.target.value)}
                            data-testid="input-washers"
                          />
                        </div>
                        <div>
                          <Label htmlFor="dryers">Number of Dryers</Label>
                          <Input
                            id="dryers"
                            type="number"
                            placeholder="25"
                            value={formData.dryers}
                            onChange={(e) => handleInputChange("dryers", e.target.value)}
                            data-testid="input-dryers"
                          />
                        </div>
                        <div>
                          <Label htmlFor="equipmentAge">Equipment Age (years)</Label>
                          <Input
                            id="equipmentAge"
                            type="number"
                            placeholder="5"
                            value={formData.equipmentAge}
                            onChange={(e) => handleInputChange("equipmentAge", e.target.value)}
                            data-testid="input-equipment-age"
                          />
                        </div>
                        <div>
                          <Label htmlFor="squareFootage">Square Footage</Label>
                          <Input
                            id="squareFootage"
                            type="number"
                            placeholder="2500"
                            value={formData.squareFootage}
                            onChange={(e) => handleInputChange("squareFootage", e.target.value)}
                            data-testid="input-square-footage"
                          />
                        </div>
                        <div>
                          <Label htmlFor="rentPerSqFt">Rent per Sq Ft ($)</Label>
                          <Input
                            id="rentPerSqFt"
                            type="number"
                            step="0.01"
                            placeholder="15.00"
                            value={formData.rentPerSqFt}
                            onChange={(e) => handleInputChange("rentPerSqFt", e.target.value)}
                            data-testid="input-rent-per-sqft"
                          />
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="location">
                    <AccordionTrigger>
                      <span className="flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        Location & Demographics
                      </span>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid md:grid-cols-3 gap-4 pt-4">
                        <div>
                          <Label htmlFor="population">Population (within 3 mi)</Label>
                          <Input
                            id="population"
                            type="number"
                            placeholder="45000"
                            value={formData.population}
                            onChange={(e) => handleInputChange("population", e.target.value)}
                            data-testid="input-population"
                          />
                        </div>
                        <div>
                          <Label htmlFor="medianIncome">Median Household Income ($)</Label>
                          <Input
                            id="medianIncome"
                            type="number"
                            placeholder="55000"
                            value={formData.medianIncome}
                            onChange={(e) => handleInputChange("medianIncome", e.target.value)}
                            data-testid="input-median-income"
                          />
                        </div>
                        <div>
                          <Label htmlFor="competitors">Competitors within 1 mi</Label>
                          <Input
                            id="competitors"
                            type="number"
                            placeholder="2"
                            value={formData.competitors}
                            onChange={(e) => handleInputChange("competitors", e.target.value)}
                            data-testid="input-competitors"
                          />
                        </div>
                        <div>
                          <Label htmlFor="walkScore">Walk Score (0-100)</Label>
                          <Input
                            id="walkScore"
                            type="number"
                            placeholder="70"
                            value={formData.walkScore}
                            onChange={(e) => handleInputChange("walkScore", e.target.value)}
                            data-testid="input-walk-score"
                          />
                        </div>
                        <div>
                          <Label htmlFor="trafficCount">Daily Traffic Count</Label>
                          <Input
                            id="trafficCount"
                            type="number"
                            placeholder="15000"
                            value={formData.trafficCount}
                            onChange={(e) => handleInputChange("trafficCount", e.target.value)}
                            data-testid="input-traffic-count"
                          />
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="additional">
                    <AccordionTrigger>
                      <span className="flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Additional Context
                      </span>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="pt-4">
                        <Label htmlFor="additionalContext">Tell us more about this deal</Label>
                        <Textarea
                          id="additionalContext"
                          placeholder="Owner retiring, lease terms, unique features, concerns, etc."
                          value={formData.additionalContext}
                          onChange={(e) => handleInputChange("additionalContext", e.target.value)}
                          className="mt-2 min-h-24"
                          data-testid="textarea-additional-context"
                        />
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>

                <Button
                  size="lg"
                  className="w-full gap-2 bg-[#C8A661] text-[#09152B] font-semibold border border-[#C8A661]"
                  onClick={handleProceedToCheckout}
                  disabled={!formData.address || consultationMutation.isPending || checkoutMutation.isPending}
                  data-testid="button-start-analysis"
                >
                  {consultationMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : checkoutMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Redirecting to Checkout...
                    </>
                  ) : selectedTierData && selectedTierData.price > 0 ? (
                    <>
                      <DollarSign className="w-4 h-4" />
                      Proceed to Checkout (${selectedTierData.price})
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Start Free Analysis
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {step === "processing" && (
          <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-[#0A1628] via-[#09152B] to-[#0A1628]">
            <Card className="relative max-w-lg w-full overflow-hidden border-[#C8A661]/25 bg-white/5 text-white shadow-xl">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C8A661]/60 to-transparent" />
              <CardContent className="py-12 text-center">
                <div className="w-20 h-20 rounded-full bg-[#C8A661]/15 border border-[#C8A661]/30 flex items-center justify-center mx-auto mb-6">
                  <Bot className="w-10 h-10 text-[#C8A661] animate-pulse" />
                </div>
                <h2 className="text-2xl font-bold mb-2 text-white">Building your consultation…</h2>
                <p className="text-white/60 mb-6">
                  Your WashBizHub advisor is reviewing your deal
                </p>
                <Progress value={processingProgress} className="mb-4" />
                <div className="space-y-2 text-sm text-white/55">
                  {processingProgress > 10 && <p className="animate-fade-in">Calculating CLEANBI Score...</p>}
                  {processingProgress > 30 && <p className="animate-fade-in">Running financial projections...</p>}
                  {processingProgress > 50 && <p className="animate-fade-in">Analyzing competition...</p>}
                  {processingProgress > 70 && <p className="animate-fade-in">Synthesizing the verdict...</p>}
                  {processingProgress > 85 && <p className="animate-fade-in">Generating recommendations...</p>}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {step === "results" && consultationResult && (() => {
          const verdict = consultationResult.finalRecommendation?.verdict ?? "HOLD";
          const confidence = consultationResult.finalRecommendation?.confidence ?? 0;
          const cleanbiScore = consultationResult.calculatorResults?.cleanbi?.score ?? 0;
          const cleanbiGrade = consultationResult.calculatorResults?.cleanbi?.grade ?? "N/A";
          const factors = consultationResult.calculatorResults?.cleanbi?.factors || {};

          return (
          <div className="min-h-screen bg-background">
            {isSampleMode && (
              <div className="sticky top-0 z-50 bg-[#C8A661] text-[#09152B]" data-testid="banner-sample-mode">
                <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between flex-wrap gap-3">
                  <p className="font-bold text-sm sm:text-base flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    Sample report — this is exactly what you receive for your own address.
                  </p>
                  <Button
                    onClick={exitSample}
                    className="bg-[#09152B] text-white font-bold"
                    data-testid="button-start-own-consultation"
                  >
                    Run mine
                  </Button>
                </div>
              </div>
            )}
            <div className="bg-gradient-to-br from-[#0A1628] via-[#09152B] to-[#0A1628] text-white py-10 px-4" data-testid="verdict-banner">
              <div className="max-w-5xl mx-auto">
                <div className="flex items-center justify-between flex-wrap gap-4 mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                      <Crown className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <div>
                      <p className="text-[#C8A661] font-semibold text-sm tracking-widest uppercase">The WashBizHub Consultation Report</p>
                      <p className="text-white/60 text-sm">{consultationResult.address}</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    className="border-white/20 text-white bg-white/5"
                    onClick={() => {
                      setStep("select");
                      setConsultationResult(null);
                      setIsSampleMode(false);
                    }}
                    data-testid="button-new-consultation"
                  >
                    {isSampleMode ? "Run my own" : "New Consultation"}
                  </Button>
                </div>

                <div className="text-center mb-8">
                  <p className="text-white/50 text-sm uppercase tracking-wider mb-2">The WashBizHub Consultation Verdict</p>
                  <div className={`inline-block px-8 py-4 rounded-md bg-gradient-to-r ${VERDICT_COLORS[verdict] || VERDICT_COLORS["HOLD"]}`}>
                    <p className="text-4xl sm:text-5xl font-black tracking-tight" data-testid="text-verdict">
                      {VERDICT_TEXT_LABELS[verdict] || verdict}
                    </p>
                  </div>
                  <div className="max-w-md mx-auto mt-6">
                    <div className="flex items-center justify-between gap-4 mb-2">
                      <span className="text-white/60 text-sm">Confidence Level</span>
                      <span className="text-white font-bold text-lg">{confidence}%</span>
                    </div>
                    <Progress value={confidence} className="h-2" />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="bg-white/5 border border-white/10 rounded-md p-5 text-center">
                    <p className="text-white/50 text-xs uppercase tracking-wider mb-1">CLEANBI Score</p>
                    <p className="text-3xl font-black" style={{ color: getGradeColor(cleanbiGrade) }} data-testid="text-cleanbi-score">
                      {cleanbiScore}/100
                    </p>
                    <p className="text-sm mt-1" style={{ color: getGradeColor(cleanbiGrade) }}>
                      Grade: {getDisplayGrade(cleanbiGrade)}
                    </p>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-md p-5 text-center">
                    <p className="text-white/50 text-xs uppercase tracking-wider mb-1">Projected ROI</p>
                    <p className="text-3xl font-black text-white" data-testid="text-roi">
                      {consultationResult.calculatorResults?.roi?.annualROI?.toFixed(1) ?? "N/A"}%
                    </p>
                    <p className="text-white/60 text-sm mt-1">Annual Return</p>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-md p-5 text-center">
                    <p className="text-white/50 text-xs uppercase tracking-wider mb-1">Breakeven</p>
                    <p className="text-3xl font-black text-white">
                      {consultationResult.calculatorResults?.breakeven?.months ?? "N/A"}
                    </p>
                    <p className="text-white/60 text-sm mt-1">Months</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 mt-6" data-testid="data-sources">
                  <span className="text-white/40 text-xs mr-1">Data Sources:</span>
                  {DATA_SOURCES.map((src) => (
                    <Badge key={src} variant="outline" className="text-xs border-white/20 text-white/70 bg-white/5">
                      {src}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
              <div className="bg-gradient-to-br from-[#0A1628] to-[#09152B] rounded-md p-6 sm:p-8" data-testid="executive-summary">
                <h3 className="text-xl font-bold text-[#C8A661] mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Executive Summary
                </h3>
                <p className="text-white/80 leading-relaxed mb-6">
                  {consultationResult.finalRecommendation?.summary ?? "Analysis in progress..."}
                </p>

                <div className="grid md:grid-cols-3 gap-6">
                  <div>
                    <h4 className="font-semibold flex items-center gap-2 mb-3 text-green-400">
                      <CheckCircle className="w-4 h-4" />
                      Key Strengths
                    </h4>
                    <ul className="space-y-2">
                      {(consultationResult.finalRecommendation?.keyStrengths ?? []).map((strength, i) => (
                        <li key={i} className="text-sm text-white/70 flex items-start gap-2">
                          <span className="text-green-400 mt-0.5">+</span>
                          {strength}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-semibold flex items-center gap-2 mb-3 text-[#C8A661]">
                      <AlertTriangle className="w-4 h-4" />
                      Key Risks
                    </h4>
                    <ul className="space-y-2">
                      {(consultationResult.finalRecommendation?.keyRisks ?? []).map((risk, i) => (
                        <li key={i} className="text-sm text-white/70 flex items-start gap-2">
                          <span className="text-[#C8A661] mt-0.5">!</span>
                          {risk}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-semibold flex items-center gap-2 mb-3 text-[#C8A661]">
                      <Target className="w-4 h-4" />
                      Action Items
                    </h4>
                    <ol className="space-y-2">
                      {(consultationResult.finalRecommendation?.actionItems ?? []).map((item, i) => (
                        <li key={i} className="text-sm text-white/70 flex items-start gap-2">
                          <span className="font-medium text-[#C8A661]">{i + 1}.</span>
                          {item}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>

              <Card data-testid="cleanbi-factors">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    CLEANBI Factor Breakdown
                  </CardTitle>
                  <CardDescription>All 17 scoring factors analyzed for this location</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
                    {Object.entries(factors).map(([key, value]) => {
                      const numValue = typeof value === "number" ? value : 0;
                      return (
                        <div key={key}>
                          <div className="flex items-center justify-between gap-4 mb-1">
                            <span className="text-sm capitalize">
                              {key.replace(/([A-Z])/g, " $1").trim()}
                            </span>
                            <span className="text-sm font-semibold">{numValue.toFixed(0)}</span>
                          </div>
                          <Progress value={numValue} className="h-2" />
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calculator className="w-5 h-5" />
                    Financial Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="text-center">
                      <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Estimated Value</p>
                      <p className="text-2xl font-bold">
                        ${(consultationResult.calculatorResults?.valuation?.estimatedValue ?? 0).toLocaleString()}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {(consultationResult.calculatorResults?.valuation?.multiple ?? 0).toFixed(1)}x Multiple
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Annual ROI</p>
                      <p className="text-2xl font-bold">
                        {(consultationResult.calculatorResults?.roi?.annualROI ?? 0).toFixed(1)}%
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {(consultationResult.calculatorResults?.roi?.monthlyROI ?? 0).toFixed(2)}% Monthly
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Breakeven</p>
                      <p className="text-2xl font-bold">
                        {consultationResult.calculatorResults?.breakeven?.months ?? "N/A"} mo
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {(consultationResult.calculatorResults?.breakeven?.years ?? 0).toFixed(1)} years
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">CLEANBI Grade</p>
                      <p className="text-2xl font-bold" style={{ color: getGradeColor(cleanbiGrade) }}>
                        {getDisplayGrade(cleanbiGrade)}
                      </p>
                      <p className="text-sm text-muted-foreground">{cleanbiScore}/100 Score</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {(consultationResult.daveMenzReview || consultationResult.larryLarsenReview) && (() => {
                const reviewData = consultationResult.larryLarsenReview || consultationResult.daveMenzReview;
                const analysisText = reviewData?.analysis || "";
                return (
                <Card className="border-[#C8A661]/50" data-testid="founder-review">
                  <CardHeader>
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-full bg-[#C8A661]/15 flex items-center justify-center border-2 border-[#C8A661]/30">
                        <Crown className="w-7 h-7 text-[#C8A661]" />
                      </div>
                      <div>
                        <CardTitle className="flex items-center gap-2 flex-wrap">
                          <span>Founder's Verdict</span>
                          <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">
                            WashBizHub
                          </Badge>
                        </CardTitle>
                        <CardDescription className="text-[#C8A661]/70">
                          A live 1-on-1 verdict from the founder, a 3rd-generation operator
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="border-l-2 border-[#C8A661]/30 pl-4">
                      <ScrollArea className="h-64">
                        <div className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap">
                          {analysisText}
                        </div>
                      </ScrollArea>
                    </div>
                  </CardContent>
                </Card>
                );
              })()}

              {consultationResult.perplexityResearch && (
                <Card className="border-blue-500/30" data-testid="live-market-research">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-500/15 flex items-center justify-center border border-blue-500/30">
                        <Globe className="w-5 h-5 text-blue-400" />
                      </div>
                      <div>
                        <CardTitle className="flex items-center gap-2 flex-wrap">
                          Live Market Intelligence
                          <Badge variant="outline" className="border-blue-500/40 text-blue-400 text-xs">
                            Real-Time Research
                          </Badge>
                        </CardTitle>
                        <CardDescription>Current market conditions via Perplexity AI</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-64">
                      <div className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap text-muted-foreground">
                        {consultationResult.perplexityResearch.research}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              )}

              <Card data-testid="consultation-breakdown">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Consultation Breakdown
                  </CardTitle>
                  <CardDescription>Section-by-section detail behind your advisor's verdict</CardDescription>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    {(consultationResult.expertAnalyses ?? []).map((expertAnalysis, i) => {
                      const expertId = expertAnalysis.expert.icon || "";
                      const FinalIcon = EXPERT_ICONS[expertId] || Users;

                      return (
                        <AccordionItem key={i} value={`expert-${i}`}>
                          <AccordionTrigger className="hover:no-underline">
                            <div className="flex items-center gap-3 text-left">
                              <div className="w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                                <FinalIcon className="w-4 h-4 text-accent" />
                              </div>
                              <div>
                                <p className="font-semibold text-sm">{expertAnalysis.expert.name}</p>
                                <p className="text-xs text-muted-foreground">{expertAnalysis.expert.title}</p>
                              </div>
                              {expertAnalysis.confidence != null && (
                                <Badge variant="outline" className="ml-auto mr-2 text-xs">
                                  {expertAnalysis.confidence}% Confident
                                </Badge>
                              )}
                            </div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="pl-12 space-y-4">
                              <div className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap text-muted-foreground">
                                {expertAnalysis.analysis}
                              </div>

                              {expertAnalysis.keyFindings && expertAnalysis.keyFindings.length > 0 && (
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Key Findings</p>
                                  <div className="flex flex-wrap gap-2">
                                    {expertAnalysis.keyFindings.map((finding, j) => (
                                      <Badge key={j} variant="secondary" className="text-xs">
                                        {finding}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {expertAnalysis.recommendation && (
                                <div className="bg-accent/5 border border-accent/10 rounded-md p-3">
                                  <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-1">Recommendation</p>
                                  <p className="text-sm text-muted-foreground">{expertAnalysis.recommendation}</p>
                                </div>
                              )}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                </CardContent>
              </Card>

              {(consultationResult.competitionHeatmap || consultationResult.pricingStrategy) && (
                <div className="grid md:grid-cols-2 gap-6">
                  {consultationResult.competitionHeatmap && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          Competition Analysis
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Competitors Found</span>
                            <Badge variant="secondary">
                              {consultationResult.competitionHeatmap.competitors?.length || 0}
                            </Badge>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Market Saturation</span>
                            <Badge
                              variant={
                                consultationResult.competitionHeatmap.marketSaturation > 80
                                  ? "destructive"
                                  : consultationResult.competitionHeatmap.marketSaturation > 50
                                  ? "secondary"
                                  : "default"
                              }
                            >
                              {consultationResult.competitionHeatmap.marketSaturation}%
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {consultationResult.pricingStrategy && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <DollarSign className="w-4 h-4" />
                          Dynamic Pricing
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {(consultationResult.pricingStrategy?.recommendations ?? []).slice(0, 3).map((rec: any, i: number) => (
                            <div key={i} className="flex justify-between text-sm">
                              <span className="text-muted-foreground">{rec?.machineType ?? "N/A"}</span>
                              <span>
                                ${rec?.recommendedBase ?? 0} (Peak: ${rec?.peakPrice ?? 0})
                              </span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              <div className="text-center py-6 border-t space-y-3">
                <div className="flex items-center justify-center gap-1.5">
                  {["D", "R", "Y"].map((letter, i) => (
                    <div
                      key={letter}
                      className="w-6 h-6 rounded flex items-center justify-center text-xs font-black bg-[#C8A661]/10 text-[#C8A661]/70"
                    >
                      {letter}
                    </div>
                  ))}
                  <span className="text-[9px] text-muted-foreground/40 ml-2 uppercase tracking-wider">Due Diligence Protocol</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Generated: {consultationResult.timestamp ? new Date(consultationResult.timestamp).toLocaleString() : "Just now"}
                  {" | "}Session: {consultationResult.sessionId}
                </p>
                <p className="text-xs text-[#C8A661] font-medium tracking-wider uppercase">
                  Powered by CLEANBI™ 17-Factor Analysis | Kremers Doctrine
                </p>
              </div>
            </div>
          </div>
          );
        })()}
      </div>
    </>
  );
}
