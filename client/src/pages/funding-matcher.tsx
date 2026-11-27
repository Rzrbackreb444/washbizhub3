import { useState, useMemo, lazy, Suspense } from "react";
import { markLeadCaptured, getClientId } from "@/lib/analytics";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useToast } from "@/hooks/use-toast";
import { SEO } from "@/components/SEO";
import { PremiumChart } from "@/components/PremiumChart";
import { 
  DollarSign, CheckCircle2, Building2, Zap, Clock, Shield, 
  ArrowRight, Star, TrendingUp, ExternalLink, Phone, Mail,
  CreditCard, Loader2, Users, Award, Target, Truck, Factory,
  Briefcase, PiggyBank, FileText, Calculator, ChevronDown,
  HelpCircle, Wrench, Receipt, Landmark, BadgeCheck, Eye, EyeOff
} from "lucide-react";
import fundingHeroImg from "@assets/WBH FUNDING MATCHER SEARCH IMAGE_1763780009740.png";

const AADVANTAGE_URL = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";
const SOUTH_END_URL = "https://southendcapital.com/?rp=RP020811&sub_id=Laundromat";
const PFG_URL = "https://preferredfundinggroup.wufoo.com/forms/m13ntdpn1knxetg/";
interface FundingPartner {
  id: string;
  name: string;
  logo?: string;
  type: string;
  description: string;
  products: string[];
  minLoan: number;
  maxLoan: number;
  minCredit: number;
  minTimeInBusiness: number;
  approvalSpeed: string;
  fundingSpeed: string;
  rates: string;
  bestFor: string[];
  loanPurposes: string[];
  affiliateUrl: string;
  isRealEstate?: boolean;
  specialFeatures: string[];
  matchScore?: number;
}

const FUNDING_PARTNERS: FundingPartner[] = [
  {
    id: "aadvantage",
    name: "AAdvantage Laundry Systems",
    type: "Equipment Financing & Store Design",
    description: "Nationwide equipment partner. Factory-direct Dexter equipment, flexible financing through Dexter Financial, complete store design and buildout.",
    products: ["Equipment Financing", "Dexter Financial Programs", "Store Design & Layout", "Equipment Sales", "Turnkey Buildout Packages"],
    minLoan: 50000,
    maxLoan: 5000000,
    minCredit: 600,
    minTimeInBusiness: 0,
    approvalSpeed: "Days",
    fundingSpeed: "1-2 weeks",
    rates: "Competitive Dexter Financial rates",
    bestFor: ["Equipment purchases", "New store buildouts", "Retooling existing stores", "Turnkey packages"],
    loanPurposes: ["equipment"],
    affiliateUrl: AADVANTAGE_URL,
    specialFeatures: ["Factory-direct Dexter equipment", "Dexter Financial terms", "Store design & layout", "Nationwide coverage", "Turnkey packages"]
  },
  {
    id: "south-end-capital",
    name: "South End Capital",
    type: "SBA Loans",
    description: "SBA 7(a) and 504 loan specialists for laundromat acquisitions and expansions. Best rates and longest terms available.",
    products: ["SBA 7(a) Loans", "SBA 504 Loans", "Acquisition Financing", "Expansion Loans"],
    minLoan: 50000,
    maxLoan: 5000000,
    minCredit: 680,
    minTimeInBusiness: 0,
    approvalSpeed: "30-90 days",
    fundingSpeed: "30-90 days",
    rates: "Prime + 2.25% to Prime + 2.75%",
    bestFor: ["Laundromat acquisitions", "Business expansion", "Real estate + business combined", "Large-scale purchases"],
    loanPurposes: ["business-acquisition", "real-estate"],
    affiliateUrl: SOUTH_END_URL,
    specialFeatures: ["10% down payments", "Up to 25-year terms", "Government-backed rates", "Pre-qualification available"]
  },
  {
    id: "preferred-funding-group",
    name: "Preferred Funding Group",
    type: "Startup Capital (Personal Credit)",
    description: "Startup funding that leverages personal credit. Designed for first-time laundromat buyers with no business history required.",
    products: ["Startup Capital", "Personal Credit Programs", "First-Time Buyer Financing"],
    minLoan: 25000,
    maxLoan: 500000,
    minCredit: 650,
    minTimeInBusiness: 0,
    approvalSpeed: "Days",
    fundingSpeed: "1-2 weeks",
    rates: "Varies by credit profile",
    bestFor: ["First-time laundromat buyers", "Startup capital needs", "No business history situations"],
    loanPurposes: ["startup"],
    affiliateUrl: PFG_URL,
    specialFeatures: ["Personal credit-based", "No business history required", "First-time buyer friendly", "Fast approval"]
  },
];

const SEO_KEYWORDS = [
  "laundromat financing",
  "laundromat loan",
  "laundromat business loan",
  "SBA loan for laundromat",
  "SBA 7a laundromat",
  "commercial real estate loan laundromat",
  "laundromat equipment financing",
  "coin laundry financing",
  "laundromat acquisition loan",
  "buy a laundromat loan",
  "laundromat startup loan",
  "small business loan laundromat",
  "term loan laundromat",
  "working capital laundromat",
  "laundromat business acquisition financing",
  "commercial washer dryer financing",
  "laundromat equipment loan",
  "self service laundry financing",
  "washateria financing",
  "laundromat bridge loan",
  "dexter financial laundromat",
  "dexter equipment financing",
  "laundromat line of credit",
  "aadvantage laundry systems",
  "startup laundromat financing",
  "laundromat refinance",
  "DSCR loan laundromat",
  "laundromat investor loan",
  "coin op laundry loan"
];

const FAQ_DATA = [
  {
    question: "What is the best loan for buying a laundromat?",
    answer: "The best loan for buying a laundromat is typically an SBA 7(a) loan, which offers the lowest interest rates (Prime + 2.75%) and longest terms (up to 25 years for real estate). South End Capital specializes in SBA loans for laundromat acquisitions, while AAdvantage provides equipment financing through Dexter Financial."
  },
  {
    question: "Can I get a laundromat loan with bad credit?",
    answer: "Yes, laundromat financing is available for credit scores as low as 500. ROK Financial works with 75+ lenders and has no minimum FICO requirement. For equipment specifically, AAdvantage/Dexter Financial has competitive credit requirements."
  },
  {
    question: "How much down payment do I need to buy a laundromat?",
    answer: "Down payment requirements vary: SBA loans typically require 10-20% down, conventional commercial real estate loans require 20-30%, and some equipment financing requires 0-10% down. Each partner can help structure financing to minimize your upfront costs."
  },
  {
    question: "What is laundromat equipment financing?",
    answer: "Laundromat equipment financing allows you to purchase commercial washers, dryers, and related equipment with manageable terms. AAdvantage Laundry Systems provides factory-direct Dexter equipment with financing through Dexter Financial, offering competitive rates and flexible terms."
  },
  {
    question: "How long does it take to get a laundromat business loan?",
    answer: "Funding timelines vary by loan type: equipment financing through AAdvantage can be arranged within days, SBA loans through South End Capital typically take 45-90 days, and working capital through ROK Financial can fund in as little as 24 hours."
  },
  {
    question: "What is an SBA 7(a) loan for laundromat business?",
    answer: "An SBA 7(a) loan is a government-backed small business loan ideal for laundromat purchases, with up to $5 million available, 10-25 year terms, and competitive rates (Prime + 2.75%). South End Capital specializes in SBA loans for laundromat acquisitions."
  },
  {
    question: "Can I finance a laundromat with no experience?",
    answer: "Yes, financing options are available for first-time laundromat buyers. Preferred Funding Group specializes in startup capital using personal credit. AAdvantage provides equipment financing and store design. ROK Financial offers startup-friendly term loans through their lender network."
  },
  {
    question: "What equipment brands should I consider for my laundromat?",
    answer: "Dexter is one of the leading commercial laundry equipment manufacturers, known for durability and efficiency. AAdvantage Laundry Systems provides factory-direct Dexter equipment with professional store design and layout services to maximize your investment."
  },
  {
    question: "How do I qualify for commercial real estate loan for a laundromat?",
    answer: "Commercial real estate loans for laundromats typically require: 620+ credit score, 20-30% down payment, property as collateral, and demonstration of cash flow to cover debt payments (DSCR of 1.25+). ROK Financial connects you with 75+ CRE lenders to find the best fit."
  },
  {
    question: "What is included in a laundromat startup package?",
    answer: "A comprehensive startup package typically includes equipment selection and financing (through AAdvantage/Dexter Financial), store design and layout planning, and additional capital for buildout and working capital (through Preferred Funding Group or ROK Financial)."
  }
];

const FINANCING_TYPES = [
  {
    id: "sba-loans",
    title: "SBA Loans for Laundromats",
    icon: Landmark,
    description: "Government-backed loans with the lowest rates and longest terms. SBA 7(a) loans offer up to $5M with 10-25 year terms.",
    features: ["Prime + 2.75% rates", "Up to 25-year terms", "Low down payment", "South End Capital specialists"],
    bestFor: "Established operators buying or expanding laundromats"
  },
  {
    id: "equipment-financing",
    title: "Equipment Financing",
    icon: Wrench,
    description: "Finance factory-direct Dexter commercial washers, dryers, and laundromat equipment through Dexter Financial.",
    features: ["Factory-direct Dexter equipment", "Dexter Financial terms", "Competitive rates", "Preserve working capital"],
    bestFor: "Equipment upgrades, new machine installations"
  },
  {
    id: "commercial-real-estate",
    title: "Commercial Real Estate Loans",
    icon: Building2,
    description: "Purchase or refinance laundromat properties with competitive rates. DSCR and bridge loan options available.",
    features: ["Competitive LTV", "DSCR loans available", "Bridge financing", "ROK Financial 75+ lenders"],
    bestFor: "Property purchases, refinancing, investor portfolios"
  },
  {
    id: "term-loans",
    title: "Business Term Loans",
    icon: FileText,
    description: "Fixed-rate loans with predictable monthly payments for acquisitions and growth capital.",
    features: ["Flexible amounts", "Predictable terms", "Fixed payments", "Multiple options"],
    bestFor: "Business acquisitions, growth capital, major purchases"
  },
  {
    id: "working-capital",
    title: "Working Capital & Lines of Credit",
    icon: PiggyBank,
    description: "Flexible funding for operational expenses, payroll, inventory, and cash flow management.",
    features: ["Revolving credit", "Draw as needed", "Flexible terms", "Operations support"],
    bestFor: "Cash flow gaps, seasonal needs, operational expenses"
  },
  {
    id: "startup-financing",
    title: "Startup Laundromat Financing",
    icon: Target,
    description: "Startup funding through Preferred Funding Group (personal credit) plus equipment financing through AAdvantage/Dexter Financial.",
    features: ["No experience required", "Complete packages", "Store design included", "Dexter Financial options"],
    bestFor: "First-time buyers, career changers, new investors"
  },
  {
    id: "store-design",
    title: "Store Design & Buildout",
    icon: Factory,
    description: "Professional store design and layout services from AAdvantage to maximize your laundromat's efficiency and revenue.",
    features: ["Professional layouts", "Equipment placement", "Utility planning", "Revenue optimization"],
    bestFor: "New builds, retooling, store renovations"
  },
  {
    id: "dexter-equipment",
    title: "Factory-Direct Dexter Equipment",
    icon: Zap,
    description: "Access Dexter's full line of commercial washers and dryers at factory-direct pricing through AAdvantage.",
    features: ["Factory-direct pricing", "Full Dexter lineup", "Professional installation", "Nationwide service"],
    bestFor: "Equipment purchases, full store outfitting"
  }
];

function getCreditTierLabel(score: number): { label: string; color: string } {
  if (score >= 700) return { label: "Excellent", color: "text-green-400" };
  if (score >= 650) return { label: "Very Good", color: "text-lime-400" };
  if (score >= 600) return { label: "Good", color: "text-yellow-400" };
  if (score >= 550) return { label: "Fair", color: "text-[#C8A661]" };
  return { label: "Challenged", color: "text-red-400" };
}

function getCreditSliderColor(score: number): string {
  if (score >= 700) return "bg-green-500";
  if (score >= 650) return "bg-lime-500";
  if (score >= 600) return "bg-yellow-500";
  if (score >= 550) return "bg-[#C8A661]";
  return "bg-red-500";
}

function getFallbackSuggestion(_partner: FundingPartner, userCreditScore: number): string | null {
  if (userCreditScore < 550) {
    return "Credit below 550? ROK Financial works with all credit levels through 75+ lenders - contact them to discuss options.";
  }
  return null;
}

function getMatchReason(partner: FundingPartner, inputs: any, creditScore: number): string {
  if (partner.loanPurposes.includes(inputs.loanPurpose)) return `Ideal for: ${inputs.loanPurpose.replace(/-/g, ' ')}`;
  return partner.bestFor[0] || "Great match for your needs";
}

function calculateMatchScore(partner: FundingPartner, inputs: any, creditScoreNumeric?: number): number {
  let score = 85;
  
  const amount = parseFloat(inputs.loanAmount) || 0;
  if (amount >= partner.minLoan && amount <= partner.maxLoan) score += 10;
  
  if (partner.loanPurposes.includes(inputs.loanPurpose)) score += 5;
  
  return Math.max(0, Math.min(100, score));
}

function getGrade(score: number): { grade: string; color: string; label: string } {
  if (score >= 85) return { grade: "A", color: "bg-green-500", label: "Excellent Match" };
  if (score >= 70) return { grade: "B", color: "bg-lime-500", label: "Good Match" };
  if (score >= 55) return { grade: "C", color: "bg-[#FBBF24]", label: "Fair Match" };
  return { grade: "NW", color: "bg-yellow-600", label: "Needs Work" };
}

const structuredData = {
  "@context": "https://schema.org",
  "@type": "FinancialService",
  "name": "WashBizHub Laundromat Funding Matcher",
  "description": "Find laundromat financing through our vetted partner network. Equipment financing, SBA loans, startup capital, working capital, and commercial real estate.",
  "url": "https://washbizhub.com/funding-matcher",
  "areaServed": "United States",
  "serviceType": [
    "Equipment Financing",
    "SBA Loan Guidance",
    "Startup Packages",
    "Store Design",
    "Dexter Financial Programs"
  ],
  "provider": {
    "@type": "Organization",
    "name": "WashBizHub",
    "url": "https://washbizhub.com"
  },
  "offers": {
    "@type": "AggregateOffer",
    "lowPrice": "5000",
    "highPrice": "5000000",
    "priceCurrency": "USD",
    "offerCount": "1"
  }
};


export default function FundingMatcher() {
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [matchedPartners, setMatchedPartners] = useState<FundingPartner[]>([]);
  const [creditScoreNumeric, setCreditScoreNumeric] = useState(650);
  const [showPreview, setShowPreview] = useState(true);
  
  const [inputs, setInputs] = useState({
    loanAmount: "",
    loanPurpose: "",
    creditScore: "",
    timeInBusiness: "",
    urgency: "",
    annualRevenue: "",
    hasCollateral: "",
    email: "",
    name: "",
    phone: "",
  });

  const liveMatches = useMemo(() => {
    if (!inputs.loanAmount || !inputs.loanPurpose) return [];
    return FUNDING_PARTNERS.map(partner => ({
      ...partner,
      matchScore: calculateMatchScore(partner, inputs, creditScoreNumeric)
    }));
  }, [inputs.loanAmount, inputs.loanPurpose, inputs.urgency, creditScoreNumeric, inputs.timeInBusiness, inputs.annualRevenue]);

  const handleMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!inputs.email || !inputs.name) {
      toast({ title: "Please enter your name and email to see your matches", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    
    try {
      const leadRes = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: inputs.email,
          name: inputs.name,
          phone: inputs.phone,
          source: "funding-matcher",
          clientId: getClientId(),
          data: {
            loanAmount: inputs.loanAmount,
            loanPurpose: inputs.loanPurpose,
            creditScore: creditScoreNumeric,
            timeInBusiness: inputs.timeInBusiness,
            urgency: inputs.urgency,
            annualRevenue: inputs.annualRevenue,
          }
        }),
      });

      if (leadRes.ok && inputs.email) markLeadCaptured(inputs.email);

      const scored = FUNDING_PARTNERS.map(partner => ({
        ...partner,
        matchScore: calculateMatchScore(partner, inputs, creditScoreNumeric)
      })).sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

      setMatchedPartners(scored);
      setShowResults(true);
      
      const topMatch = scored[0];
      toast({ title: "Match found!", description: `${topMatch.name} is your top recommended financing partner.` });
    } catch (error) {
      console.error("Error submitting:", error);
      toast({ title: "Something went wrong", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePartnerClick = (partner: FundingPartner) => {
    fetch("/api/affiliate-click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partnerId: partner.id,
        partnerName: partner.name,
        creditScore: getCreditTierLabel(creditScoreNumeric),
        loanAmount: inputs.loanAmount,
        loanPurpose: inputs.loanPurpose
      }),
    }).catch(err => console.error("Affiliate click tracking error:", err));

    window.open(partner.affiliateUrl, "_blank", "noopener,noreferrer");
  };

  const renderResults = () => {
    const partner = matchedPartners[0] || FUNDING_PARTNERS[0];
    const score = partner.matchScore || 95;
    const grade = getGrade(score);
    const fallbackSuggestion = getFallbackSuggestion(partner, creditScoreNumeric);
    
    return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <Badge className="bg-green-500/20 text-green-400 border-green-500/30 mb-2">
          <CheckCircle2 className="h-3 w-3 mr-1" /> Match Found
        </Badge>
        <h2 className="text-2xl font-bold text-white">Your Recommended Financing Partner</h2>
        <p className="text-white/60 mt-2">
          ${parseFloat(inputs.loanAmount).toLocaleString()} for {inputs.loanPurpose.replace(/-/g, ' ')}
        </p>
      </div>

      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4">
          <h4 className="text-white font-semibold text-sm mb-2 text-center">Match Score</h4>
          <PremiumChart
            type="d3-gauge"
            title="Best Match"
            data={[{ label: "Best Match", value: score }]}
            height={180}
            formatValue={(v) => `${v}%`}
          />
          <div className="text-center mt-2">
            <Badge className={`${grade.color} text-white`}>
              Grade {grade.grade} - {grade.label}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card 
        className="bg-white/5 border-white/10 overflow-hidden ring-2 ring-accent"
        data-testid="card-partner-aadvantage"
      >
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <div className="flex items-center gap-3 sm:flex-col sm:items-center sm:w-20 flex-shrink-0">
              <div className={`w-12 h-12 ${grade.color} rounded-xl flex items-center justify-center font-black text-white text-xl`}>
                {grade.grade}
              </div>
              <div className="text-white/60 text-xs text-center hidden sm:block">
                {score}% Match
              </div>
              <Badge className="sm:hidden bg-white/10 text-white/80 text-xs">
                {score}%
              </Badge>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h3 className="text-lg font-bold text-white">{partner.name}</h3>
                <Badge className="bg-accent/20 text-accent text-xs">Top Match</Badge>
              </div>
              <p className="text-white/50 text-sm mb-2">{partner.type}</p>
              <p className="text-white/70 text-sm mb-2">{partner.description}</p>
              
              {fallbackSuggestion && (
                <p className="text-xs text-[#C8A661]/80 mb-3 flex items-center gap-1">
                  <HelpCircle className="h-3 w-3" />
                  {fallbackSuggestion}
                </p>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4 text-xs">
                <div className="bg-white/5 rounded p-2">
                  <div className="text-white/50">Amount</div>
                  <div className="text-white font-medium">$5K - $5M</div>
                </div>
                <div className="bg-white/5 rounded p-2">
                  <div className="text-white/50">Min Credit</div>
                  <div className="text-white font-medium">500</div>
                </div>
                <div className="bg-white/5 rounded p-2">
                  <div className="text-white/50">Programs</div>
                  <div className="text-white font-medium">Multiple</div>
                </div>
                <div className="bg-white/5 rounded p-2">
                  <div className="text-white/50">Coverage</div>
                  <div className="text-white font-medium">Nationwide</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1 mb-4">
                {partner.specialFeatures.map((feature, i) => (
                  <Badge key={i} variant="outline" className="text-white/60 border-white/20 text-xs">
                    {feature}
                  </Badge>
                ))}
              </div>

              <a 
                href={partner.affiliateUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                data-testid="button-apply-partner"
              >
                <Button 
                  className="w-full sm:w-auto bg-accent hover:bg-accent/90 text-accent-foreground font-bold"
                >
                  Get Started with {partner.name} <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              </a>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-r from-accent/20 to-accent/10 border-accent/30">
        <CardContent className="p-6 text-center">
          <Factory className="h-10 w-10 text-accent mx-auto mb-3" />
          <h3 className="text-white font-bold text-lg mb-2">Why {partner.name}?</h3>
          <p className="text-white/70 text-sm mb-4">
            {partner.description}
          </p>
          <a href={partner.affiliateUrl} target="_blank" rel="noopener noreferrer">
            <Button className="bg-accent hover:bg-accent/90 text-accent-foreground font-bold">
              Learn More <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </a>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 border-blue-500/30">
        <CardContent className="p-6 text-center">
          <Mail className="h-10 w-10 text-blue-400 mx-auto mb-3" />
          <h3 className="text-white font-bold text-lg mb-2">Need Expert Guidance?</h3>
          <p className="text-white/70 text-sm mb-4">
            Have questions about financing your laundromat? Reach out and we'll help connect you with the right resources.
          </p>
          <a href="mailto:consult@washbizhub.com?subject=Funding%20Inquiry%20-%20WashBizHub&body=Hi,%0A%0AI%20used%20the%20Funding%20Matcher%20and%20would%20like%20to%20learn%20more%20about%20financing%20options.%0A%0AMy%20details:%0A-%20Loan%20Amount%20Needed:%20%0A-%20Purpose:%20%0A-%20Timeline:%20%0A-%20Credit%20Score%20Range:%20%0A%0AThanks!">
            <Button className="bg-[#C8A661] text-[#0A1628] font-bold">
              <Mail className="mr-2 h-4 w-4" />
              Email Me Directly
            </Button>
          </a>
          <p className="text-white/50 text-xs mt-3">consult@washbizhub.com</p>
        </CardContent>
      </Card>

      <Button 
        variant="outline" 
        onClick={() => { setShowResults(false); setStep(1); }}
        className="w-full border-white/30 text-white hover:bg-white/10"
      >
        Start Over
      </Button>
    </div>
    );
  };

  const renderQuestionnaire = () => (
    <form onSubmit={handleMatch} className="space-y-6">
      {step === 1 && (
        <div className="space-y-6">
          <div className="text-center mb-6">
            <Badge className="bg-accent/20 text-accent border-accent/30 mb-2">Step 1 of 3</Badge>
            <h3 className="text-xl font-bold text-white">Funding Requirements</h3>
          </div>

          <div>
            <Label className="text-white/90 font-medium">How much funding do you need?</Label>
            <Input
              type="number"
              placeholder="e.g., 250000"
              value={inputs.loanAmount}
              onChange={(e) => setInputs({ ...inputs, loanAmount: e.target.value })}
              className="bg-white/10 border-white/20 text-white placeholder-white/40 mt-2"
              required
              data-testid="input-loan-amount"
            />
          </div>

          <div>
            <Label className="text-white/90 font-medium">Primary purpose of funding?</Label>
            <Select value={inputs.loanPurpose} onValueChange={(val) => setInputs({ ...inputs, loanPurpose: val })}>
              <SelectTrigger className="bg-white/10 border-white/20 text-white mt-2" data-testid="select-loan-purpose">
                <SelectValue placeholder="Select purpose" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="business-acquisition">Buy Existing Laundromat</SelectItem>
                <SelectItem value="real-estate">Purchase Property / Real Estate</SelectItem>
                <SelectItem value="equipment">Equipment Purchase / Upgrade</SelectItem>
                <SelectItem value="working-capital">Working Capital / Operations</SelectItem>
                <SelectItem value="startup">New Laundromat Startup</SelectItem>
                <SelectItem value="ar-financing">Accounts Receivable / Invoice Financing</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-white/90 font-medium">How urgent is your funding need?</Label>
            <Select value={inputs.urgency} onValueChange={(val) => setInputs({ ...inputs, urgency: val })}>
              <SelectTrigger className="bg-white/10 border-white/20 text-white mt-2" data-testid="select-urgency">
                <SelectValue placeholder="Select urgency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="asap">ASAP (Within 1-2 weeks)</SelectItem>
                <SelectItem value="30days">Within 30 days</SelectItem>
                <SelectItem value="60days">Within 60 days</SelectItem>
                <SelectItem value="exploring">Just exploring options</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button 
            type="button" 
            onClick={() => setStep(2)}
            className="w-full bg-accent hover:bg-accent/90 text-accent-foreground font-bold"
            disabled={!inputs.loanAmount || !inputs.loanPurpose}
            data-testid="button-next-step-1"
          >
            Continue <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <div className="text-center mb-6">
            <Badge className="bg-accent/20 text-accent border-accent/30 mb-2">Step 2 of 3</Badge>
            <h3 className="text-xl font-bold text-white">Your Profile</h3>
          </div>

          <div>
            <Label className="text-white/90 font-medium">Personal Credit Score</Label>
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`text-4xl font-bold ${getCreditTierLabel(creditScoreNumeric).color}`}>
                    {creditScoreNumeric}
                  </span>
                  <Badge className={`${getCreditSliderColor(creditScoreNumeric)} text-white`}>
                    {getCreditTierLabel(creditScoreNumeric).label}
                  </Badge>
                </div>
              </div>
              
              <div className="relative">
                <div className="absolute top-0 left-0 right-0 h-2 rounded-full overflow-hidden flex">
                  <div className="bg-red-500 flex-1" />
                  <div className="bg-[#C8A661] flex-1" />
                  <div className="bg-yellow-500 flex-1" />
                  <div className="bg-lime-500 flex-1" />
                  <div className="bg-green-500 flex-1" />
                  <div className="bg-green-600 flex-1" />
                </div>
                <Slider
                  value={[creditScoreNumeric]}
                  onValueChange={(val) => setCreditScoreNumeric(val[0])}
                  min={500}
                  max={800}
                  step={10}
                  className="w-full relative z-10"
                  data-testid="slider-credit-score"
                />
              </div>
              
              <div className="flex justify-between text-xs text-white/40">
                {[500, 550, 600, 650, 700, 750, 800].map(mark => (
                  <span key={mark} className={creditScoreNumeric === mark ? 'text-accent font-bold' : ''}>
                    {mark}
                  </span>
                ))}
              </div>
              
              <div className="grid grid-cols-5 gap-1 text-center text-xs">
                <div className="text-red-400">Challenged</div>
                <div className="text-[#C8A661]">Fair</div>
                <div className="text-yellow-400">Good</div>
                <div className="text-lime-400">Very Good</div>
                <div className="text-green-400 col-span-1">Excellent</div>
              </div>
            </div>
          </div>

          <div>
            <Label className="text-white/90 font-medium">Time in Business / Industry Experience</Label>
            <Select value={inputs.timeInBusiness} onValueChange={(val) => setInputs({ ...inputs, timeInBusiness: val })}>
              <SelectTrigger className="bg-white/10 border-white/20 text-white mt-2" data-testid="select-time-in-business">
                <SelectValue placeholder="Select experience" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="startup">New / First-time Buyer</SelectItem>
                <SelectItem value="1year">Less than 1 year</SelectItem>
                <SelectItem value="2years">1-2 years</SelectItem>
                <SelectItem value="3plus">3+ years experience</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-white/90 font-medium">Annual Revenue (if existing business)</Label>
            <Select value={inputs.annualRevenue} onValueChange={(val) => setInputs({ ...inputs, annualRevenue: val })}>
              <SelectTrigger className="bg-white/10 border-white/20 text-white mt-2" data-testid="select-annual-revenue">
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pre-revenue">Pre-Revenue / Startup</SelectItem>
                <SelectItem value="under100k">Under $100,000</SelectItem>
                <SelectItem value="100k-250k">$100,000 - $250,000</SelectItem>
                <SelectItem value="250k-500k">$250,000 - $500,000</SelectItem>
                <SelectItem value="500k-1m">$500,000 - $1,000,000</SelectItem>
                <SelectItem value="over1m">Over $1,000,000</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-3">
            <Button 
              type="button" 
              variant="outline"
              onClick={() => setStep(1)}
              className="flex-1 border-white/30 text-white hover:bg-white/10"
              data-testid="button-back-step-2"
            >
              Back
            </Button>
            <Button 
              type="button" 
              onClick={() => setStep(3)}
              className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground font-bold"
              disabled={!inputs.timeInBusiness}
              data-testid="button-next-step-2"
            >
              Continue <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6">
          <div className="text-center mb-6">
            <Badge className="bg-accent/20 text-accent border-accent/30 mb-2">Step 3 of 3</Badge>
            <h3 className="text-xl font-bold text-white">Get Your Match</h3>
            <p className="text-white/60 text-sm mt-1">Enter your info to see your personalized funding recommendation</p>
          </div>

          <div>
            <Label className="text-white/90 font-medium">Full Name *</Label>
            <Input
              type="text"
              placeholder="John Smith"
              value={inputs.name}
              onChange={(e) => setInputs({ ...inputs, name: e.target.value })}
              className="bg-white/10 border-white/20 text-white placeholder-white/40 mt-2"
              required
              data-testid="input-name"
            />
          </div>

          <div>
            <Label className="text-white/90 font-medium">Email Address *</Label>
            <Input
              type="email"
              placeholder="john@example.com"
              value={inputs.email}
              onChange={(e) => setInputs({ ...inputs, email: e.target.value })}
              className="bg-white/10 border-white/20 text-white placeholder-white/40 mt-2"
              required
              data-testid="input-email"
            />
          </div>

          <div>
            <Label className="text-white/90 font-medium">Phone Number</Label>
            <Input
              type="tel"
              placeholder="(555) 123-4567"
              value={inputs.phone}
              onChange={(e) => setInputs({ ...inputs, phone: e.target.value })}
              className="bg-white/10 border-white/20 text-white placeholder-white/40 mt-2"
              data-testid="input-phone"
            />
          </div>

          <div className="flex gap-3">
            <Button 
              type="button" 
              variant="outline"
              onClick={() => setStep(2)}
              className="flex-1 border-white/30 text-white hover:bg-white/10"
              data-testid="button-back-step-3"
            >
              Back
            </Button>
            <Button 
              type="submit" 
              className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground font-bold"
              disabled={isSubmitting}
              data-testid="button-find-lenders"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Target className="h-4 w-4 mr-2" />}
              Find My Match
            </Button>
          </div>

          <p className="text-xs text-white/50 text-center">
            By submitting, you agree to receive communications about financing options. Your information is secure and never sold.
          </p>
        </div>
      )}
    </form>
  );

  const renderLivePreview = () => {
    if (liveMatches.length === 0) return null;
    
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-white font-semibold text-sm flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-accent" />
            Live Match Preview
          </h4>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setShowPreview(!showPreview)}
            className="text-white/60 hover:text-white h-6 px-2"
          >
            {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
        
        {showPreview && (
          <div className="space-y-2">
            {liveMatches.map((partner) => {
              const grade = getGrade(partner.matchScore || 0);
              const reason = getMatchReason(partner, inputs, creditScoreNumeric);
              return (
                <div 
                  key={partner.id}
                  className="bg-white/10 rounded-lg p-3 flex items-center gap-3"
                >
                  <div className={`w-10 h-10 ${grade.color} rounded-lg flex items-center justify-center font-bold text-white text-sm flex-shrink-0`}>
                    {partner.matchScore}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white font-medium text-sm truncate">{partner.name}</div>
                    <div className="text-white/50 text-xs truncate">{reason}</div>
                  </div>
                  <Badge className="bg-accent/20 text-accent text-xs flex-shrink-0">Top</Badge>
                </div>
              );
            })}
            <p className="text-white/40 text-xs text-center">
              Complete all steps to see full results
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <SEO
        title="Laundromat Funding Matcher — Compare Lenders"
        description="Get matched with the right laundromat lender. Compare equipment financing, SBA loans, working capital, and startup funding from vetted partners."
        keywords={SEO_KEYWORDS}
        canonicalUrl="/funding-matcher"
        ogType="website"
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Funding", url: "/funding" },
          { name: "Funding Matcher", url: "/funding-matcher" }
        ]}
        faqs={FAQ_DATA}
        howTo={{
          name: "How to Find Laundromat Financing in 60 Seconds",
          description: "Use WashBizHub's Funding Matcher to find the best financing from our vetted partner network.",
          totalTime: "PT2M",
          steps: [
            { name: "Enter Funding Requirements", text: "Specify how much funding you need, the purpose (acquisition, equipment, real estate), and your timeline." },
            { name: "Provide Your Profile", text: "Enter your credit score, time in business, and annual revenue to personalize your match." },
            { name: "Get Your Match", text: "Receive your personalized recommendation from our vetted funding partners matched to your profile." }
          ]
        }}
        structuredData={structuredData}
        productOffers={[
          {
            name: "Dexter Equipment Financing",
            description: "Factory-direct Dexter commercial laundry equipment with financing through Dexter Financial. Competitive rates and flexible terms.",
            price: "5000",
            priceCurrency: "USD",
            availability: "InStock",
            priceValidUntil: "2025-12-31"
          },
          {
            name: "SBA Loan Guidance",
            description: "Expert guidance on SBA 7(a) loans for laundromat purchases. Up to $5M with competitive rates.",
            price: "50000",
            priceCurrency: "USD",
            availability: "InStock",
            priceValidUntil: "2025-12-31"
          },
          {
            name: "Startup Laundromat Package",
            description: "Complete startup package including Dexter equipment, store design, layout planning, and Dexter Financial financing.",
            price: "100000",
            priceCurrency: "USD",
            availability: "InStock",
            priceValidUntil: "2025-12-31"
          }
        ]}
        author={{
          name: "WashBizHub",
          expertise: "Laundromat Industry Expert",
          credentials: "Leading laundromat resource platform with vetted funding partner network"
        }}
      />
      
      <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900">
        <div className="relative overflow-hidden py-16 sm:py-20">
          <div className="absolute inset-0 opacity-20">
            <img 
              src={fundingHeroImg} 
              alt="Find Laundromat Financing - WashBizHub Funding Matcher"
              className="w-full h-full object-cover"
              loading="eager"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-gray-900/80 via-gray-900/60 to-gray-900" />
          
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">
            <Badge className="bg-accent/20 text-accent border-accent/30 mb-4">
              Pre-Vetted Partner Network
            </Badge>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-4" data-testid="text-funding-title">
              Laundromat Financing & Equipment Solutions
            </h1>
            <p className="text-lg sm:text-xl text-white/70 max-w-2xl mx-auto" data-testid="text-funding-subtitle">
              Equipment financing, SBA loans, startup capital, working capital, and commercial real estate — matched to your needs
            </p>
            
            <div className="flex flex-wrap justify-center gap-4 mt-8">
              <div className="flex items-center gap-2 text-white/80">
                <Shield className="h-5 w-5 text-green-400" />
                <span className="text-sm">Trusted Partner</span>
              </div>
              <div className="flex items-center gap-2 text-white/80">
                <Zap className="h-5 w-5 text-yellow-400" />
                <span className="text-sm">60-Second Match</span>
              </div>
              <div className="flex items-center gap-2 text-white/80">
                <DollarSign className="h-5 w-5 text-accent" />
                <span className="text-sm">Up to $5M</span>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 -mt-8">
          {!showResults && (step === 1 || step === 2) && liveMatches.length > 0 ? (
            <div className="grid lg:grid-cols-5 gap-6">
              <Card className="lg:col-span-3 bg-gray-800/80 backdrop-blur border-white/10 shadow-2xl">
                <CardContent className="p-6 sm:p-8">
                  {renderQuestionnaire()}
                </CardContent>
              </Card>
              
              <div className="lg:col-span-2">
                <div className="hidden lg:block sticky top-20">
                  <Card className="bg-gray-800/80 backdrop-blur border-white/10 shadow-2xl">
                    <CardContent className="p-4">
                      {renderLivePreview()}
                    </CardContent>
                  </Card>
                </div>
                
                <div className="lg:hidden">
                  <Collapsible defaultOpen={true}>
                    <Card className="bg-gray-800/80 backdrop-blur border-white/10 shadow-xl">
                      <CardContent className="p-4">
                        <CollapsibleTrigger asChild>
                          <Button 
                            variant="ghost" 
                            className="w-full flex items-center justify-between text-white/80 hover:text-white p-0 h-auto"
                          >
                            <span className="flex items-center gap-2 text-sm font-semibold">
                              <TrendingUp className="h-4 w-4 text-accent" />
                              Live Match Preview
                            </span>
                            <ChevronDown className="h-4 w-4" />
                          </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-4">
                          {renderLivePreview()}
                        </CollapsibleContent>
                      </CardContent>
                    </Card>
                  </Collapsible>
                </div>
              </div>
            </div>
          ) : (
            <Card className="max-w-4xl mx-auto bg-gray-800/80 backdrop-blur border-white/10 shadow-2xl">
              <CardContent className="p-6 sm:p-8">
                {showResults ? renderResults() : renderQuestionnaire()}
              </CardContent>
            </Card>
          )}

          {!showResults && (
            <>
              <section className="mt-16" aria-labelledby="financing-types-heading">
                <h2 id="financing-types-heading" className="text-2xl font-bold text-white text-center mb-8">
                  Laundromat Financing & Equipment Options
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {FINANCING_TYPES.map((type) => {
                    const Icon = type.icon;
                    return (
                      <Card key={type.id} className="bg-white/5 border-white/10 hover-elevate">
                        <CardContent className="p-4">
                          <Icon className="h-8 w-8 text-accent mb-3" />
                          <h3 className="text-white font-bold text-sm mb-2">{type.title}</h3>
                          <p className="text-white/60 text-xs mb-3">{type.description}</p>
                          <ul className="space-y-1">
                            {type.features.slice(0, 3).map((feature, i) => (
                              <li key={i} className="flex items-center gap-1 text-xs text-white/50">
                                <CheckCircle2 className="h-3 w-3 text-green-400 flex-shrink-0" />
                                {feature}
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </section>

              <section className="mt-12">
                <div className="grid sm:grid-cols-3 gap-6">
                  <Card className="bg-white/5 border-white/10">
                    <CardContent className="p-6 text-center">
                      <Factory className="h-10 w-10 text-accent mx-auto mb-3" />
                      <h3 className="text-white font-bold mb-2">Equipment Financing</h3>
                      <p className="text-white/60 text-sm">Factory-direct Dexter equipment through AAdvantage with financing via Dexter Financial</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-white/5 border-white/10">
                    <CardContent className="p-6 text-center">
                      <DollarSign className="h-10 w-10 text-accent mx-auto mb-3" />
                      <h3 className="text-white font-bold mb-2">SBA & Business Loans</h3>
                      <p className="text-white/60 text-sm">South End Capital for SBA loans, ROK Financial for working capital, CRE, and term loans</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-white/5 border-white/10">
                    <CardContent className="p-6 text-center">
                      <Building2 className="h-10 w-10 text-accent mx-auto mb-3" />
                      <h3 className="text-white font-bold mb-2">Startup Capital</h3>
                      <p className="text-white/60 text-sm">Preferred Funding Group leverages personal credit for first-time laundromat buyers nationwide</p>
                    </CardContent>
                  </Card>
                </div>
              </section>
            </>
          )}
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-8">
          <Card className="bg-white/5 border-white/10">
            <CardContent className="p-6">
              <h3 className="text-white font-bold mb-4 text-center">Our Funding Partners</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {FUNDING_PARTNERS.map((p) => (
                  <a key={p.id} href={p.affiliateUrl} target="_blank" rel="noopener noreferrer" className="block">
                    <div className="text-center p-5 rounded-lg bg-white/5 hover-elevate">
                      <div className="text-white font-semibold text-base">{p.name}</div>
                      <div className="text-accent text-sm mt-1">{p.type}</div>
                      <div className="text-white/50 text-xs mt-2 line-clamp-2">{p.description}</div>
                      <Button className="mt-3 bg-accent hover:bg-accent/90 text-accent-foreground font-bold" size="sm">
                        Get Started <ExternalLink className="ml-2 h-3 w-3" />
                      </Button>
                    </div>
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-12" aria-labelledby="faq-heading">
          <Card className="bg-white/5 border-white/10">
            <CardContent className="p-6 sm:p-8">
              <div className="flex items-center gap-2 justify-center mb-6">
                <HelpCircle className="h-6 w-6 text-accent" />
                <h2 id="faq-heading" className="text-xl font-bold text-white">
                  Frequently Asked Questions About Laundromat Financing
                </h2>
              </div>
              
              <Accordion type="single" collapsible className="space-y-2">
                {FAQ_DATA.map((faq, idx) => (
                  <AccordionItem 
                    key={idx} 
                    value={`faq-${idx}`}
                    className="border border-white/10 rounded-lg overflow-hidden bg-white/5"
                  >
                    <AccordionTrigger className="px-4 py-3 text-white hover:no-underline hover:bg-white/5 text-left text-sm font-medium">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="px-4 pb-4 text-white/70 text-sm">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </section>

        <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-12" aria-labelledby="seo-content-heading">
          <div className="prose prose-invert prose-sm max-w-none">
            <h2 id="seo-content-heading" className="text-xl font-bold text-white mb-4">
              Complete Guide to Laundromat Business Financing
            </h2>
            
            <div className="grid md:grid-cols-2 gap-6 text-white/70 text-sm">
              <div>
                <h3 className="text-white font-semibold text-base mb-2">SBA Loans for Laundromats</h3>
                <p className="mb-4">
                  SBA 7(a) loans are the gold standard for laundromat financing, offering the lowest interest rates 
                  (Prime + 2.75%) and longest repayment terms (up to 25 years for real estate). South End Capital 
                  specializes in SBA loans for laundromat acquisitions and expansions.
                </p>
                
                <h3 className="text-white font-semibold text-base mb-2">Equipment Financing</h3>
                <p className="mb-4">
                  Finance factory-direct Dexter commercial washers and dryers through AAdvantage Laundry Systems and Dexter Financial. 
                  Competitive rates and flexible terms let you upgrade your laundromat without depleting 
                  working capital. Available for both new builds and retooling projects.
                </p>
              </div>
              
              <div>
                <h3 className="text-white font-semibold text-base mb-2">Working Capital & Real Estate</h3>
                <p className="mb-4">
                  ROK Financial connects you with 75+ commercial lenders for working capital, commercial real estate, 
                  bridge loans, and term loans. Same-day pre-approval with no minimum FICO requirement. Ideal for 
                  property purchases, expansions, and fast funding needs.
                </p>
                
                <h3 className="text-white font-semibold text-base mb-2">Startup Capital</h3>
                <p className="mb-4">
                  First-time laundromat buyers can access startup funding through Preferred Funding Group using personal credit 
                  with no business history required. Combine with AAdvantage for equipment and ROK Financial for 
                  real estate to build a complete financing package.
                </p>
              </div>
            </div>
            
            <div className="mt-6 p-4 bg-white/5 rounded-lg border border-white/10">
              <h3 className="text-white font-semibold text-base mb-2">Why Use WashBizHub Funding Matcher?</h3>
              <ul className="text-white/70 text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <BadgeCheck className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                  <span><strong className="text-white">Pre-Vetted Partners:</strong> Each funding partner is hand-picked and specialized for the laundromat industry</span>
                </li>
                <li className="flex items-start gap-2">
                  <BadgeCheck className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                  <span><strong className="text-white">Right Partner, Right Need:</strong> Equipment, SBA, startup, working capital, and CRE each route to the best-fit lender</span>
                </li>
                <li className="flex items-start gap-2">
                  <BadgeCheck className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                  <span><strong className="text-white">All Credit Levels:</strong> Partners available for credit scores from 500+ through our diverse lender network</span>
                </li>
                <li className="flex items-start gap-2">
                  <BadgeCheck className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                  <span><strong className="text-white">Nationwide Coverage:</strong> All partners serve laundromat owners across the entire United States</span>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}