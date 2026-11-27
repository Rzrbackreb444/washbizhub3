import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured, getClientId } from "@/lib/analytics";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Loader2, CheckCircle2, Building2, DollarSign, MapPin, Users, Cog, Calculator, 
  MessageSquare, ArrowLeft, ArrowRight, ExternalLink, Mail, Upload, 
  ShieldCheck, Sparkles, Target, BarChart3, FileText, Wrench, Search,
  BookOpen, Phone, Zap, Award, TrendingUp, HelpCircle, X, Lock
} from "lucide-react";
import { Link, useSearch, useLocation } from "wouter";
import { SEO } from "@/components/SEO";
import { trackPartnerClick } from "@/lib/track-click";

interface LeadQualifierProps {
  preselectedNeed?: string;
}

// Section headers for premium structured feel
const SECTIONS = [
  { id: 1, label: "About You", icon: Users },
  { id: 2, label: "Your Goal", icon: Target },
  { id: 3, label: "Details", icon: FileText },
  { id: 4, label: "Next Steps", icon: Zap },
];

// Main journey paths - some have self-serve fast paths
const JOURNEY_PATHS = [
  { 
    value: "buying", 
    label: "Buying a Laundromat", 
    icon: Building2,
    description: "Find, analyze, and fund your acquisition",
    color: "from-blue-500/20 to-blue-600/10",
    selfServe: false, // Need details for funding routing
  },
  { 
    value: "owner", 
    label: "Existing Owner/Operator", 
    icon: Cog,
    description: "Optimize operations, equipment, and growth",
    color: "from-green-500/20 to-green-600/10",
    selfServe: true,
    route: "/my-laundromat",
  },
  { 
    value: "selling", 
    label: "Selling My Laundromat", 
    icon: DollarSign,
    description: "Get valued, listed, and connected with buyers",
    color: "from-[#C8A661]/20 to-[#C8A661]/10",
    selfServe: true,
    route: "/list-on-washbizhub",
  },
  { 
    value: "building", 
    label: "Building a New Store", 
    icon: Wrench,
    description: "Site selection, buildout, and equipment planning",
    color: "from-purple-500/20 to-purple-600/10",
    selfServe: false, // Need details for funding/location
  },
  { 
    value: "investing", 
    label: "Investor / Analyst", 
    icon: TrendingUp,
    description: "Portfolio analysis and due diligence tools",
    color: "from-cyan-500/20 to-cyan-600/10",
    selfServe: true,
    route: "/cleanbi-explorer",
  },
  { 
    value: "other", 
    label: "Something Else", 
    icon: HelpCircle,
    description: "Partners, vendors, service providers",
    color: "from-gray-500/20 to-gray-600/10",
    selfServe: false,
  },
];

// "What You Want Next" options
const NEXT_STEP_OPTIONS = [
  { value: "market-analysis", label: "Market Analysis", icon: BarChart3 },
  { value: "cleanbi", label: "CLEANBI Location Score", icon: MapPin },
  { value: "location-scout", label: "Location Scout", icon: Search },
  { value: "deal-evaluation", label: "Deal Evaluation", icon: Target },
  { value: "equipment-builder", label: "Equipment Builder", icon: Cog },
  { value: "funding-options", label: "Funding Options", icon: DollarSign },
  { value: "consultation", label: "Expert Consultation", icon: Users },
  { value: "full-report", label: "Full Analysis Report", icon: FileText },
  { value: "learning", label: "Education & Training", icon: BookOpen },
  { value: "guide-me", label: "Not Sure — Guide Me", icon: Sparkles },
];

const ALL_FUNDING_PARTNERS = [
  {
    id: "aadvantage",
    name: "AAdvantage Laundry Systems",
    description: "Nationwide equipment and financing partner with Dexter Financial terms, startup packages, and complete store design.",
    products: ["Factory-direct Dexter equipment", "Flexible financing", "Startup packages", "Store design"],
    creditMin: 500,
    amountRange: "$25K - $5M",
    bestFor: ["equipment", "startup"],
    link: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry",
    color: "#C8A661",
  },
  {
    id: "south-end-capital",
    name: "South End Capital",
    description: "$3.2B direct lender offering preferred SBA 7(a) financing up to $5M, commercial real estate loans, equipment financing, credit lines, and fast capital.",
    products: ["SBA 7(a) up to $5M", "Commercial real estate", "Equipment financing", "Credit lines", "Fast capital"],
    creditMin: 650,
    amountRange: "$20K - $5M",
    bestFor: ["sba", "cre", "general", "unsure"],
    link: "https://southendcapital.com/?rp=RP020811&sub_id=Laundromat",
    color: "#51B37F",
  },
  {
    id: "preferred-funding-group",
    name: "Preferred Funding Group",
    description: "Startup funding specialist — leverages personal credit to secure $50K-$500K+ for first-time laundromat owners with no business history required.",
    products: ["Personal credit programs", "Startup capital", "First-time buyer packages"],
    creditMin: 680,
    amountRange: "$50K - $500K+",
    bestFor: ["startup", "investor"],
    link: "https://preferredfundinggroup.wufoo.com/forms/m13ntdpn1knxetg/",
    color: "#8B5CF6",
  },
];

const FUNDING_TYPES = [
  { value: "sba", label: "SBA Loan (7a, 504, Express)" },
  { value: "equipment", label: "Equipment Financing" },
  { value: "working-capital", label: "Working Capital" },
  { value: "loc", label: "Line of Credit" },
  { value: "cre", label: "Commercial Real Estate" },
  { value: "investor", label: "Investor/Partner Capital" },
  { value: "startup", label: "Startup Funding (Personal Credit)" },
  { value: "unsure", label: "Not sure — help me decide" },
];

const FUNDING_AMOUNTS = [
  { value: "under-50k", label: "Under $50,000" },
  { value: "50k-100k", label: "$50,000 - $100,000" },
  { value: "100k-250k", label: "$100,000 - $250,000" },
  { value: "250k-500k", label: "$250,000 - $500,000" },
  { value: "500k-1m", label: "$500,000 - $1,000,000" },
  { value: "over-1m", label: "$1,000,000+" },
];

const CREDIT_RANGES = [
  { value: "excellent", label: "Excellent (750+)", score: 750 },
  { value: "good", label: "Good (700-749)", score: 700 },
  { value: "fair", label: "Fair (650-699)", score: 650 },
  { value: "needs-work", label: "Needs Work (Below 650)", score: 600 },
  { value: "unsure", label: "Not Sure", score: 650 },
];

const TIMELINES = [
  { value: "asap", label: "ASAP / Urgent" },
  { value: "30-days", label: "Within 30 days" },
  { value: "1-3-months", label: "1-3 months" },
  { value: "3-6-months", label: "3-6 months" },
  { value: "exploring", label: "6+ months / Just exploring" },
];

const EXPERIENCE_LEVELS = [
  { value: "first-time", label: "First-time buyer" },
  { value: "1-2-years", label: "1-2 years in laundry" },
  { value: "3-5-years", label: "3-5 years experience" },
  { value: "5-plus", label: "5+ years / Multiple locations" },
];

// Map funding amounts to numeric values for partner matching
const AMOUNT_VALUES: Record<string, number> = {
  "under-50k": 25000,
  "50k-100k": 75000,
  "100k-250k": 175000,
  "250k-500k": 375000,
  "500k-1m": 750000,
  "over-1m": 1500000,
};

const AADVANTAGE_BRANDS = [
  "dexter", "continental girbau", "maytag commercial", "maytag", "whirlpool",
  "econ-o-wash", "econ-o-dry", "lg commercial", "lg", "b&c technologies",
  "b&c", "articlean",
];

function routeFundingPartners(fundingType: string, _creditScore: number, _amount: string, equipmentBrand?: string): typeof ALL_FUNDING_PARTNERS {
  const isAAdvantageBrand = equipmentBrand
    ? AADVANTAGE_BRANDS.some(b => equipmentBrand.toLowerCase().includes(b))
    : true;

  const primary: Record<string, string[]> = {
    "sba": ["south-end-capital", "aadvantage"],
    "equipment": isAAdvantageBrand
      ? ["aadvantage", "rok-financial"]
      : ["rok-financial", "south-end-capital"],
    "working-capital": ["advance-funds-network", "rok-financial"],
    "loc": ["advance-funds-network", "rok-financial"],
    "cre": ["rok-financial", "south-end-capital"],
    "investor": ["south-end-capital", "preferred-funding-group"],
    "startup": ["preferred-funding-group", "aadvantage"],
    "term-loan": ["rok-financial", "south-end-capital"],
    "unsure": ["south-end-capital", "aadvantage"],
  };
  const ids = primary[fundingType] || ["south-end-capital", "aadvantage"];
  const matched = ids.map(id => ALL_FUNDING_PARTNERS.find(p => p.id === id)).filter(Boolean) as typeof ALL_FUNDING_PARTNERS;
  return matched.length > 0 ? matched : [ALL_FUNDING_PARTNERS[0]];
}

export default function LeadQualifier({ preselectedNeed }: LeadQualifierProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const urlParams = new URLSearchParams(searchString);
  const resumeToken = urlParams.get("resume");
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [currentSection, setCurrentSection] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [submittedData, setSubmittedData] = useState<any>(null);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [matchedPartners, setMatchedPartners] = useState<typeof ALL_FUNDING_PARTNERS>([]);
  
  const [formData, setFormData] = useState({
    // Section 1: About You
    name: "",
    email: "",
    phone: "",
    company: "",
    // Section 2: Your Goal
    journeyPath: preselectedNeed || "",
    experience: "",
    timeline: "",
    // Section 3: Details (conditional)
    budget: "",
    markets: "",
    fundingType: "",
    fundingAmount: "",
    creditRange: "",
    storeCount: "",
    revenue: "",
    painPoints: "",
    equipmentAge: "",
    squareFootage: "",
    constructionTimeline: "",
    // Section 4: Next Steps
    nextSteps: [] as string[],
    wantsConsultation: false,
    additionalNotes: "",
    consent: false,
  });

  // Calculate progress percentage
  const totalSteps = 4;
  const progressPercent = (currentSection / totalSteps) * 100;

  // Fetch resumed data if token present
  const { data: resumedData, isLoading: isLoadingResume, error: resumeError } = useQuery({
    queryKey: ['/api/lead-qualifier/resume', resumeToken],
    queryFn: async () => {
      if (!resumeToken) return null;
      const res = await fetch(`/api/lead-qualifier/resume/${resumeToken}`);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Resume link expired or not found");
      }
      return res.json();
    },
    enabled: !!resumeToken,
    retry: false,
  });

  // Restore form data from resume
  useEffect(() => {
    if (resumedData?.success && resumedData.data) {
      const { currentStep, formData: savedFormData } = resumedData.data;
      if (currentStep) setCurrentSection(currentStep);
      if (savedFormData) {
        setFormData(prev => ({ ...prev, ...savedFormData }));
      }
      toast({
        title: "Welcome back!",
        description: "Your progress has been restored.",
      });
    }
  }, [resumedData, toast]);

  useEffect(() => {
    if (preselectedNeed) {
      setFormData(prev => ({ ...prev, journeyPath: preselectedNeed }));
    }
  }, [preselectedNeed]);

  // Update matched funding partners when relevant fields change
  useEffect(() => {
    if (formData.fundingType && formData.creditRange) {
      const creditScore = CREDIT_RANGES.find(c => c.value === formData.creditRange)?.score || 650;
      const partners = routeFundingPartners(formData.fundingType, creditScore, formData.fundingAmount);
      setMatchedPartners(partners);
    }
  }, [formData.fundingType, formData.creditRange, formData.fundingAmount]);

  const submitMutation = useMutation({
    mutationFn: async (data: typeof formData & { resumeToken?: string | null; matchedPartners?: string[] }) => {
      const response = await apiRequest("POST", "/api/lead-qualifier/submit", { ...data, clientId: getClientId() });
      return response.json();
    },
    onSuccess: () => {
      if (formData.email) markLeadCaptured(formData.email);
      setSubmittedData({ ...formData, matchedPartners: matchedPartners.map(p => p.name) });
      setSubmitted(true);
      toast({
        title: "You're In!",
        description: "Your information has been routed to the right tools and experts.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Submission Failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/lead-qualifier/save", {
        email: formData.email,
        name: formData.name,
        currentStep: currentSection,
        formData,
        clientId: getClientId(),
      });
      return response.json();
    },
    onSuccess: () => {
      if (formData.email) markLeadCaptured(formData.email);
      setSaved(true);
      toast({
        title: "Progress Saved!",
        description: "Check your email for a link to continue later.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Save Failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveForLater = () => {
    if (!formData.email) {
      toast({
        title: "Email Required",
        description: "Please enter your email to save progress.",
        variant: "destructive",
      });
      return;
    }
    saveMutation.mutate();
  };

  const handleNext = () => {
    // Validation for each section
    if (currentSection === 1) {
      if (!formData.name || !formData.email) {
        toast({
          title: "Required Fields",
          description: "Please enter your name and email.",
          variant: "destructive",
        });
        return;
      }
    }
    if (currentSection === 2) {
      if (!formData.journeyPath) {
        toast({
          title: "Please Select",
          description: "Tell us where you are in your laundromat journey.",
          variant: "destructive",
        });
        return;
      }
    }
    setCurrentSection(prev => Math.min(prev + 1, 4));
  };

  const handleBack = () => {
    setCurrentSection(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.consent) {
      toast({
        title: "Consent Required",
        description: "Please agree to be contacted.",
        variant: "destructive",
      });
      return;
    }
    submitMutation.mutate({ 
      ...formData, 
      resumeToken,
      matchedPartners: matchedPartners.map(p => p.id),
    });
  };

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleNextStep = (value: string) => {
    setFormData(prev => {
      const arr = prev.nextSteps;
      if (arr.includes(value)) {
        return { ...prev, nextSteps: arr.filter(v => v !== value) };
      }
      return { ...prev, nextSteps: [...arr, value] };
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      setUploadedFiles(prev => [...prev, ...Array.from(files)]);
      toast({
        title: "Files Added",
        description: `${files.length} file(s) ready for upload.`,
      });
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Loading state
  if (isLoadingResume) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#1a2744] to-[#0a1628] flex items-center justify-center p-4">
        <Card className="max-w-lg w-full bg-[#1a2744]/90 border-[#c8a661]/30">
          <CardContent className="pt-8 pb-8 text-center">
            <Loader2 className="w-12 h-12 text-[#c8a661] mx-auto mb-4 animate-spin" />
            <h2 className="text-xl font-bold text-white mb-2">Loading Your Progress...</h2>
            <p className="text-gray-400">Please wait while we restore your saved information.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state for resume
  if (resumeError && resumeToken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#1a2744] to-[#0a1628] flex items-center justify-center p-4">
        <Card className="max-w-lg w-full bg-[#1a2744]/90 border-[#c8a661]/30">
          <CardContent className="pt-8 pb-8 text-center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="w-8 h-8 text-red-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Resume Link Expired</h2>
            <p className="text-gray-400 mb-6">{(resumeError as Error).message}</p>
            <Link href="/qualifier">
              <Button className="bg-[#c8a661] text-[#0a1628] font-semibold" data-testid="button-start-fresh">
                Start Fresh
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Saved confirmation
  if (saved) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#1a2744] to-[#0a1628] flex items-center justify-center p-4">
        <Card className="max-w-lg w-full bg-[#1a2744]/90 border-[#c8a661]/30">
          <CardContent className="pt-8 pb-8 text-center">
            <Mail className="w-16 h-16 text-[#c8a661] mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Progress Saved!</h2>
            <p className="text-gray-300 mb-4">
              We've sent a link to <span className="text-white font-medium">{formData.email}</span>
            </p>
            <p className="text-gray-400 text-sm mb-6">The link expires in 7 days.</p>
            <Button onClick={() => setSaved(false)} variant="outline" className="border-[#c8a661]/50 text-[#c8a661]" data-testid="button-continue">
              Or Continue Now
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Enhanced Confirmation Page (Feature #7)
  if (submitted) {
    const journeyLabel = JOURNEY_PATHS.find(j => j.value === formData.journeyPath)?.label || "";
    const recommendedModules = formData.nextSteps.map(s => NEXT_STEP_OPTIONS.find(o => o.value === s)).filter(Boolean);
    
    return (
      <>
        <SEO 
          title="Thank You — Your Results Are Ready"
          description="Your information has been received. We'll connect you with the right laundromat tools, resources, and expert recommendations based on your answers."
        />
        <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#1a2744] to-[#0a1628] py-8 px-4">
          <div className="max-w-2xl mx-auto">
            <Card className="bg-[#1a2744]/90 border-[#c8a661]/30 overflow-hidden">
              {/* Success Header */}
              <div className="bg-gradient-to-r from-green-600/20 to-emerald-600/20 border-b border-green-500/30 p-6 text-center">
                <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-10 h-10 text-green-400" />
                </div>
                <h1 className="text-3xl font-bold text-white mb-2">You're In.</h1>
                <p className="text-gray-300">
                  Your information has been routed to the correct tools and experts.
                </p>
              </div>
              
              <CardContent className="p-6 space-y-6">
                {/* What's Next */}
                <div className="bg-[#0a1628]/50 rounded-md p-4 border border-[#c8a661]/20">
                  <h3 className="text-[#c8a661] font-semibold mb-2 flex items-center gap-2">
                    <Mail className="w-4 h-4" /> Expect an email shortly
                  </h3>
                  <p className="text-gray-400 text-sm">
                    We're preparing your personalized next steps based on your {journeyLabel} journey.
                  </p>
                </div>
                
                {/* Matched Funding Partners */}
                {matchedPartners.length > 0 && (formData.journeyPath === "buying" || formData.journeyPath === "building") && (
                  <div className="space-y-3">
                    <h3 className="text-white font-semibold flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-[#c8a661]" /> Your Matched Funding Partner{matchedPartners.length > 1 ? "s" : ""}
                    </h3>
                    {matchedPartners.map((partner) => (
                      <div key={partner.id} className="bg-[#0a1628]/50 rounded-md p-4 border border-[#c8a661]/20">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-md flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${partner.color}20` }}>
                            <Award className="w-5 h-5" style={{ color: partner.color }} />
                          </div>
                          <div className="flex-1">
                            <p className="text-white font-semibold">{partner.name}</p>
                            <p className="text-gray-400 text-xs mt-1">{partner.description}</p>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {partner.products.map(feature => (
                                <Badge key={feature} variant="outline" className="text-xs" style={{ borderColor: `${partner.color}40`, color: partner.color }}>{feature}</Badge>
                              ))}
                            </div>
                            <a 
                              href={partner.link} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 mt-3"
                              data-testid={`link-partner-${partner.id}`}
                              onClick={() => trackPartnerClick(partner.id, "qualifier-results")}
                            >
                              <Button size="sm" className="font-semibold" style={{ backgroundColor: partner.color, color: "#0a1628" }}>
                                Get Started with {partner.name.split(" ")[0]} <ExternalLink className="w-3 h-3 ml-1" />
                              </Button>
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Recommended Modules */}
                {recommendedModules.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-white font-semibold flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#c8a661]" /> Recommended For You
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {recommendedModules.map(mod => mod && (
                        <Link 
                          key={mod.value} 
                          href={mod.value === "cleanbi" ? "/cleanbi-explorer" : mod.value === "consultation" ? "/consult" : `/${mod.value}`}
                          data-testid={`link-module-${mod.value}`}
                        >
                          <div className="bg-[#0a1628]/50 rounded-md p-3 border border-[#c8a661]/20 hover-elevate transition-colors cursor-pointer">
                            <mod.icon className="w-5 h-5 text-[#c8a661] mb-1" />
                            <p className="text-white text-sm font-medium">{mod.label}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Quick Actions */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <Link href="/cleanbi-explorer">
                    <Button variant="outline" className="w-full border-[#c8a661]/50 text-[#c8a661]" data-testid="button-cleanbi">
                      <MapPin className="w-4 h-4 mr-2" /> Try CLEANBI Free
                    </Button>
                  </Link>
                  <Link href="/consult">
                    <Button variant="outline" className="w-full border-[#c8a661]/50 text-[#c8a661]" data-testid="button-ask-washbizhub">
                      <Users className="w-4 h-4 mr-2" /> Ask WashBizHub AI
                    </Button>
                  </Link>
                </div>
                
                {/* Upload More Documents */}
                <div className="text-center pt-2">
                  <Button variant="ghost" className="text-gray-400 text-sm" data-testid="button-upload-more">
                    <Upload className="w-4 h-4 mr-2" /> Upload Additional Documents
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            {/* Confidence Statement (Feature #8) */}
            <div className="mt-6 text-center">
              <div className="inline-flex items-center gap-2 text-gray-400 text-sm">
                <ShieldCheck className="w-4 h-4 text-[#c8a661]" />
                <span>WashBizHub is the industry's leading intelligence platform for laundromat professionals.</span>
              </div>
              <p className="text-gray-500 text-xs mt-2">
                Your information is used only to deliver personalized insights and recommendations.
              </p>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEO 
        title="Quick Qualifier — Personalized Recommendations"
        description="Tell us about your laundromat journey and unlock personalized tools, insights, and expert consultations tailored to where you are in the process."
      />
      <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#1a2744] to-[#0a1628] py-8 px-4">
        <div className="max-w-2xl mx-auto">
          
          {/* Premium Intro Block (Feature #1) */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 bg-[#c8a661]/20 text-[#c8a661] px-4 py-1.5 rounded-full text-sm font-medium mb-4">
              <Sparkles className="w-4 h-4" />
              WashBizHub Intelligence
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-3">
              Where Are You in Your Laundromat Journey?
            </h1>
            <p className="text-gray-400 max-w-lg mx-auto">
              Your answers unlock personalized recommendations, analysis modules, and optional expert consultations tailored to your goals.
            </p>
          </div>
          
          {/* Progress Bar (Feature #5) */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              {SECTIONS.map((section, idx) => {
                const Icon = section.icon;
                const isActive = currentSection >= section.id;
                const isCurrent = currentSection === section.id;
                return (
                  <div 
                    key={section.id}
                    className={`flex items-center gap-1.5 text-xs ${
                      isActive ? 'text-[#c8a661]' : 'text-gray-500'
                    } ${isCurrent ? 'font-semibold' : ''}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{section.label}</span>
                  </div>
                );
              })}
            </div>
            <Progress value={progressPercent} className="h-1.5 bg-[#0a1628]" />
          </div>

          <form onSubmit={handleSubmit}>
            {/* Section 1: About You */}
            {currentSection === 1 && (
              <Card className="bg-[#1a2744]/90 border-[#c8a661]/30">
                <CardHeader className="pb-4">
                  <CardTitle className="text-white text-lg flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#c8a661]" /> About You
                  </CardTitle>
                  <CardDescription className="text-gray-400">
                    We use this to personalize your experience and connect you with the right resources.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-gray-300">Name *</Label>
                      <Input
                        required
                        value={formData.name}
                        onChange={e => updateField("name", e.target.value)}
                        placeholder="Your name"
                        className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1"
                        data-testid="input-name"
                      />
                      <p className="text-xs text-gray-500 mt-1">So we know how to address you</p>
                    </div>
                    <div>
                      <Label className="text-gray-300">Email *</Label>
                      <Input
                        required
                        type="email"
                        value={formData.email}
                        onChange={e => updateField("email", e.target.value)}
                        placeholder="you@email.com"
                        className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1"
                        data-testid="input-email"
                      />
                      <p className="text-xs text-gray-500 mt-1">For your personalized recommendations</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-gray-300">Phone (optional)</Label>
                      <Input
                        type="tel"
                        value={formData.phone}
                        onChange={e => updateField("phone", e.target.value)}
                        placeholder="(555) 123-4567"
                        className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1"
                        data-testid="input-phone"
                      />
                      <p className="text-xs text-gray-500 mt-1">Only if you prefer a call</p>
                    </div>
                    <div>
                      <Label className="text-gray-300">Company (optional)</Label>
                      <Input
                        value={formData.company}
                        onChange={e => updateField("company", e.target.value)}
                        placeholder="Your company or laundromat name"
                        className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1"
                        data-testid="input-company"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Section 2: Your Goal */}
            {currentSection === 2 && (
              <Card className="bg-[#1a2744]/90 border-[#c8a661]/30">
                <CardHeader className="pb-4">
                  <CardTitle className="text-white text-lg flex items-center gap-2">
                    <Target className="w-5 h-5 text-[#c8a661]" /> Your Goal
                  </CardTitle>
                  <CardDescription className="text-gray-400">
                    This helps us determine which analysis modules and tools to activate for you.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  {/* Journey Path Selection */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {JOURNEY_PATHS.map(path => {
                      const Icon = path.icon;
                      const isSelected = formData.journeyPath === path.value;
                      const isSelfServe = path.selfServe && path.route;
                      return (
                        <div
                          key={path.value}
                          onClick={() => {
                            if (isSelfServe && path.route) {
                              toast({
                                title: "Taking you there...",
                                description: path.label,
                              });
                              setLocation(path.route);
                            } else {
                              updateField("journeyPath", path.value);
                            }
                          }}
                          className={`p-4 rounded-md border cursor-pointer transition-all ${
                            isSelected
                              ? 'border-[#c8a661] bg-[#c8a661]/10'
                              : 'border-[#c8a661]/20 bg-[#0a1628]/50 hover-elevate'
                          }`}
                          data-testid={`card-journey-${path.value}`}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`w-10 h-10 rounded-md flex items-center justify-center bg-gradient-to-br ${path.color}`}>
                              <Icon className={`w-5 h-5 ${isSelected ? 'text-[#c8a661]' : 'text-white/70'}`} />
                            </div>
                            <div className="flex-1">
                              <p className={`font-medium text-sm ${isSelected ? 'text-[#c8a661]' : 'text-white'}`}>
                                {path.label}
                              </p>
                              <p className="text-xs text-gray-400 mt-0.5">{path.description}</p>
                              {isSelfServe && (
                                <p className="text-xs text-green-400 mt-1 flex items-center gap-1">
                                  <ArrowRight className="w-3 h-3" /> Click to go
                                </p>
                              )}
                            </div>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-[#c8a661] flex-shrink-0" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Conditional: Experience & Timeline for buyers */}
                  {(formData.journeyPath === "buying" || formData.journeyPath === "building") && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div>
                        <Label className="text-gray-300">Experience Level</Label>
                        <Select value={formData.experience} onValueChange={v => updateField("experience", v)}>
                          <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="select-experience">
                            <SelectValue placeholder="Select..." />
                          </SelectTrigger>
                          <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                            {EXPERIENCE_LEVELS.map(exp => (
                              <SelectItem key={exp.value} value={exp.value} className="text-white hover:bg-[#c8a661]/20">{exp.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-500 mt-1">Helps us tailor recommendations</p>
                      </div>
                      <div>
                        <Label className="text-gray-300">Timeline</Label>
                        <Select value={formData.timeline} onValueChange={v => updateField("timeline", v)}>
                          <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="select-timeline">
                            <SelectValue placeholder="Select..." />
                          </SelectTrigger>
                          <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                            {TIMELINES.map(t => (
                              <SelectItem key={t.value} value={t.value} className="text-white hover:bg-[#c8a661]/20">{t.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Section 3: Details (Conditional Logic - Feature #3) */}
            {currentSection === 3 && (
              <Card className="bg-[#1a2744]/90 border-[#c8a661]/30">
                <CardHeader className="pb-4">
                  <CardTitle className="text-white text-lg flex items-center gap-2">
                    <FileText className="w-5 h-5 text-[#c8a661]" /> 
                    {formData.journeyPath === "buying" ? "Deal & Funding Details" : 
                     formData.journeyPath === "owner" ? "Your Store Details" :
                     formData.journeyPath === "selling" ? "Selling Details" :
                     formData.journeyPath === "building" ? "Build-Out Details" : "More Details"}
                  </CardTitle>
                  <CardDescription className="text-gray-400">
                    The more we know, the better we can match you with the right resources.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  
                  {/* Buying a laundromat */}
                  {formData.journeyPath === "buying" && (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-gray-300">Target Budget</Label>
                          <Select value={formData.budget} onValueChange={v => updateField("budget", v)}>
                            <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="select-budget">
                              <SelectValue placeholder="Select budget range..." />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                              {FUNDING_AMOUNTS.map(a => (
                                <SelectItem key={a.value} value={a.value} className="text-white hover:bg-[#c8a661]/20">{a.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-gray-300">Target Markets</Label>
                          <Input
                            value={formData.markets}
                            onChange={e => updateField("markets", e.target.value)}
                            placeholder="e.g., Phoenix AZ, Los Angeles..."
                            className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1"
                            data-testid="input-markets"
                          />
                        </div>
                      </div>
                      
                      {/* Funding Details */}
                      <div className="pt-2 border-t border-[#c8a661]/10">
                        <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                          <DollarSign className="w-4 h-4 text-[#c8a661]" /> Need Funding?
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-gray-300">Funding Type</Label>
                            <Select value={formData.fundingType} onValueChange={v => updateField("fundingType", v)}>
                              <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="select-funding-type">
                                <SelectValue placeholder="Select type..." />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                                {FUNDING_TYPES.map(t => (
                                  <SelectItem key={t.value} value={t.value} className="text-white hover:bg-[#c8a661]/20">{t.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-gray-500 mt-1">We'll match you with the right lenders</p>
                          </div>
                          <div>
                            <Label className="text-gray-300">Credit Score Range</Label>
                            <Select value={formData.creditRange} onValueChange={v => updateField("creditRange", v)}>
                              <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="select-credit">
                                <SelectValue placeholder="Select range..." />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                                {CREDIT_RANGES.map(c => (
                                  <SelectItem key={c.value} value={c.value} className="text-white hover:bg-[#c8a661]/20">{c.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-gray-500 mt-1">Helps us match you with the right financing options</p>
                          </div>
                        </div>
                        
                        {matchedPartners.length > 0 && (
                          <div className="mt-4 space-y-2">
                            {matchedPartners.map((p) => (
                              <div key={p.id} className="p-3 rounded-md" style={{ backgroundColor: `${p.color}10`, borderWidth: 1, borderColor: `${p.color}30` }}>
                                <p className="text-sm font-medium flex items-center gap-2" style={{ color: p.color }}>
                                  <CheckCircle2 className="w-4 h-4" />
                                  {p.name} matched for {formData.fundingType || "your funding need"}
                                </p>
                                <p className="text-gray-400 text-xs mt-1">{p.amountRange} &middot; {p.products.slice(0, 3).join(", ")}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                  
                  {/* Existing owner */}
                  {formData.journeyPath === "owner" && (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-gray-300">Number of Locations</Label>
                          <Select value={formData.storeCount} onValueChange={v => updateField("storeCount", v)}>
                            <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="select-stores">
                              <SelectValue placeholder="Select..." />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                              <SelectItem value="1" className="text-white hover:bg-[#c8a661]/20">1 location</SelectItem>
                              <SelectItem value="2-3" className="text-white hover:bg-[#c8a661]/20">2-3 locations</SelectItem>
                              <SelectItem value="4-10" className="text-white hover:bg-[#c8a661]/20">4-10 locations</SelectItem>
                              <SelectItem value="10+" className="text-white hover:bg-[#c8a661]/20">10+ locations</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-gray-300">Equipment Age</Label>
                          <Select value={formData.equipmentAge} onValueChange={v => updateField("equipmentAge", v)}>
                            <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="select-equipment-age">
                              <SelectValue placeholder="Select..." />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                              <SelectItem value="new" className="text-white hover:bg-[#c8a661]/20">Less than 3 years</SelectItem>
                              <SelectItem value="mid" className="text-white hover:bg-[#c8a661]/20">3-7 years</SelectItem>
                              <SelectItem value="old" className="text-white hover:bg-[#c8a661]/20">7-12 years</SelectItem>
                              <SelectItem value="retool" className="text-white hover:bg-[#c8a661]/20">12+ years (retool needed)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div>
                        <Label className="text-gray-300">Biggest Challenge Right Now</Label>
                        <Textarea
                          value={formData.painPoints}
                          onChange={e => updateField("painPoints", e.target.value)}
                          placeholder="Revenue, equipment issues, marketing, staffing, pricing..."
                          className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1 min-h-[80px]"
                          data-testid="textarea-challenges"
                        />
                        <p className="text-xs text-gray-500 mt-1">We'll recommend the right tools for your situation</p>
                      </div>
                    </>
                  )}
                  
                  {/* Building new store */}
                  {formData.journeyPath === "building" && (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-gray-300">Target Square Footage</Label>
                          <Input
                            value={formData.squareFootage}
                            onChange={e => updateField("squareFootage", e.target.value)}
                            placeholder="e.g., 2,500 sq ft"
                            className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1"
                            data-testid="input-sqft"
                          />
                        </div>
                        <div>
                          <Label className="text-gray-300">Construction Timeline</Label>
                          <Select value={formData.constructionTimeline} onValueChange={v => updateField("constructionTimeline", v)}>
                            <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="select-construction">
                              <SelectValue placeholder="Select..." />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                              <SelectItem value="6-months" className="text-white hover:bg-[#c8a661]/20">Within 6 months</SelectItem>
                              <SelectItem value="6-12-months" className="text-white hover:bg-[#c8a661]/20">6-12 months</SelectItem>
                              <SelectItem value="12-plus" className="text-white hover:bg-[#c8a661]/20">12+ months</SelectItem>
                              <SelectItem value="planning" className="text-white hover:bg-[#c8a661]/20">Still planning</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div>
                        <Label className="text-gray-300">Target Location/Market</Label>
                        <Input
                          value={formData.markets}
                          onChange={e => updateField("markets", e.target.value)}
                          placeholder="City, state, or specific address..."
                          className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1"
                          data-testid="input-location"
                        />
                      </div>
                      
                      {/* Funding Details for Building */}
                      <div className="pt-4 border-t border-[#c8a661]/10">
                        <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                          <DollarSign className="w-4 h-4 text-[#c8a661]" /> Need Funding?
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-gray-300">Funding Type</Label>
                            <Select value={formData.fundingType} onValueChange={v => updateField("fundingType", v)}>
                              <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="select-build-funding-type">
                                <SelectValue placeholder="Select type..." />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                                {FUNDING_TYPES.map(t => (
                                  <SelectItem key={t.value} value={t.value} className="text-white hover:bg-[#c8a661]/20">{t.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-gray-300">Credit Score Range</Label>
                            <Select value={formData.creditRange} onValueChange={v => updateField("creditRange", v)}>
                              <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="select-build-credit">
                                <SelectValue placeholder="Select range..." />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                                {CREDIT_RANGES.map(c => (
                                  <SelectItem key={c.value} value={c.value} className="text-white hover:bg-[#c8a661]/20">{c.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        
                        {matchedPartners.length > 0 && (
                          <div className="mt-4 space-y-2">
                            {matchedPartners.map((p) => (
                              <div key={p.id} className="p-3 rounded-md" style={{ backgroundColor: `${p.color}10`, borderWidth: 1, borderColor: `${p.color}30` }}>
                                <p className="text-sm font-medium flex items-center gap-2" style={{ color: p.color }}>
                                  <CheckCircle2 className="w-4 h-4" />
                                  {p.name} matched for {formData.fundingType || "your funding need"}
                                </p>
                                <p className="text-gray-400 text-xs mt-1">{p.amountRange} &middot; {p.products.slice(0, 3).join(", ")}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                  
                  {/* Selling */}
                  {formData.journeyPath === "selling" && (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-gray-300">Approximate Monthly Revenue</Label>
                          <Select value={formData.revenue} onValueChange={v => updateField("revenue", v)}>
                            <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="select-revenue">
                              <SelectValue placeholder="Select range..." />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                              <SelectItem value="under-10k" className="text-white hover:bg-[#c8a661]/20">Under $10,000/mo</SelectItem>
                              <SelectItem value="10k-25k" className="text-white hover:bg-[#c8a661]/20">$10,000 - $25,000/mo</SelectItem>
                              <SelectItem value="25k-50k" className="text-white hover:bg-[#c8a661]/20">$25,000 - $50,000/mo</SelectItem>
                              <SelectItem value="50k-plus" className="text-white hover:bg-[#c8a661]/20">$50,000+/mo</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-gray-300">Selling Timeline</Label>
                          <Select value={formData.timeline} onValueChange={v => updateField("timeline", v)}>
                            <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="select-sell-timeline">
                              <SelectValue placeholder="Select..." />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                              {TIMELINES.map(t => (
                                <SelectItem key={t.value} value={t.value} className="text-white hover:bg-[#c8a661]/20">{t.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </>
                  )}
                  
                  {/* Upload Fields (Feature #6) */}
                  <div className="pt-4 border-t border-[#c8a661]/10">
                    <Label className="text-gray-300 flex items-center gap-2">
                      <Upload className="w-4 h-4" /> Upload Documents (optional)
                    </Label>
                    <p className="text-xs text-gray-500 mb-3">
                      Upload only if you want a deeper review. Your files are never shared without permission.
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                      onChange={handleFileUpload}
                      className="hidden"
                      data-testid="input-file-upload"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="border-dashed border-[#c8a661]/30 text-gray-400 w-full"
                      data-testid="button-upload"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {formData.journeyPath === "buying" ? "Upload listing, P&L, or demographics" :
                       formData.journeyPath === "selling" ? "Upload P&L, equipment list, or photos" :
                       "Upload relevant documents"}
                    </Button>
                    {uploadedFiles.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {uploadedFiles.map((file, idx) => (
                          <div key={idx} className="flex items-center justify-between bg-[#0a1628]/50 rounded-md px-3 py-2">
                            <span className="text-sm text-gray-300 truncate">{file.name}</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeFile(idx)}
                              className="text-gray-500 hover:text-red-400 h-6 w-6 p-0"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Section 4: Next Steps (Feature #4) */}
            {currentSection === 4 && (
              <Card className="bg-[#1a2744]/90 border-[#c8a661]/30">
                <CardHeader className="pb-4">
                  <CardTitle className="text-white text-lg flex items-center gap-2">
                    <Zap className="w-5 h-5 text-[#c8a661]" /> What Would You Like Help With?
                  </CardTitle>
                  <CardDescription className="text-gray-400">
                    Select all that apply. This is where your routing engine gets its power.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  {/* Multi-select grid */}
                  <div className="grid grid-cols-2 gap-2">
                    {NEXT_STEP_OPTIONS.map(option => {
                      const Icon = option.icon;
                      const isSelected = formData.nextSteps.includes(option.value);
                      return (
                        <div
                          key={option.value}
                          onClick={() => toggleNextStep(option.value)}
                          className={`p-3 rounded-md border cursor-pointer transition-all flex items-center gap-2 ${
                            isSelected
                              ? 'border-[#c8a661] bg-[#c8a661]/10'
                              : 'border-[#c8a661]/20 bg-[#0a1628]/50 hover-elevate'
                          }`}
                          data-testid={`option-${option.value}`}
                        >
                          <Checkbox
                            checked={isSelected}
                            className="border-[#c8a661]/50 pointer-events-none"
                          />
                          <Icon className={`w-4 h-4 ${isSelected ? 'text-[#c8a661]' : 'text-gray-400'}`} />
                          <span className={`text-sm ${isSelected ? 'text-white' : 'text-gray-300'}`}>
                            {option.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Larry consultation option */}
                  <div 
                    onClick={() => updateField("wantsConsultation", !formData.wantsConsultation)}
                    className={`p-4 rounded-md border cursor-pointer transition-all ${
                      formData.wantsConsultation
                        ? 'border-[#c8a661] bg-gradient-to-r from-[#c8a661]/20 to-[#c8a661]/10'
                        : 'border-[#c8a661]/30 bg-[#0a1628]/50 hover-elevate'
                    }`}
                    data-testid="option-larry-consultation"
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={formData.wantsConsultation}
                        className="border-[#c8a661]/50 mt-0.5 pointer-events-none"
                      />
                      <div>
                        <p className={`font-medium ${formData.wantsConsultation ? 'text-[#c8a661]' : 'text-white'}`}>
                          Book a Consultation with Larry Larsen
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          1-on-1 expert guidance from a 30+ year industry veteran
                        </p>
                      </div>
                      <Badge variant="outline" className="border-[#c8a661]/50 text-[#c8a661] text-xs ml-auto">
                        Popular
                      </Badge>
                    </div>
                  </div>
                  
                  {/* Additional notes */}
                  <div>
                    <Label className="text-gray-300">Anything else we should know? (optional)</Label>
                    <Textarea
                      value={formData.additionalNotes}
                      onChange={e => updateField("additionalNotes", e.target.value)}
                      placeholder="Questions, specific requirements, or context..."
                      className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1 min-h-[80px]"
                      data-testid="textarea-notes"
                    />
                  </div>
                  
                  {/* Consent */}
                  <div className="flex items-start gap-3 pt-2">
                    <Checkbox
                      id="consent"
                      checked={formData.consent}
                      onCheckedChange={(checked) => updateField("consent", checked)}
                      className="border-[#c8a661]/50 mt-0.5"
                      data-testid="checkbox-consent"
                    />
                    <label htmlFor="consent" className="text-xs text-gray-400 cursor-pointer">
                      I consent to be contacted by WashBizHub with personalized insights and recommendations. *
                    </label>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between mt-6 gap-4">
              <div className="flex items-center gap-2">
                {currentSection > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleBack}
                    className="border-[#c8a661]/50 text-[#c8a661]"
                    data-testid="button-back"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                  </Button>
                )}
                {formData.email && currentSection < 4 && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleSaveForLater}
                    disabled={saveMutation.isPending}
                    className="text-gray-400 text-sm"
                    data-testid="button-save"
                  >
                    {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
                    Save for Later
                  </Button>
                )}
              </div>
              
              {currentSection < 4 ? (
                <Button
                  type="button"
                  onClick={handleNext}
                  className="bg-[#c8a661] text-[#0a1628] font-semibold px-6"
                  data-testid="button-next"
                >
                  Continue <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={!formData.consent || submitMutation.isPending}
                  className="bg-[#c8a661] text-[#0a1628] font-semibold px-8"
                  data-testid="button-submit"
                >
                  {submitMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                  )}
                  Submit & Get My Recommendations
                </Button>
              )}
            </div>
          </form>
          
          {/* Confidence Statement (Feature #8) */}
          <div className="mt-8 text-center">
            <div className="inline-flex items-center gap-2 text-gray-500 text-xs">
              <Lock className="w-3.5 h-3.5" />
              <span>Your information is never shared without your permission.</span>
            </div>
            <p className="text-gray-600 text-xs mt-1">
              WashBizHub is the industry's leading intelligence platform for laundromat buyers, owners, and operators.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
