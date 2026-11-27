import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SEO } from "@/components/SEO";
import {
  ShoppingCart,
  Building2,
  DollarSign,
  Wrench,
  TrendingUp,
  MapPin,
  Calculator,
  Users,
  FileText,
  BarChart3,
  Store,
  Search,
  HelpCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Target,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";

type IntakeCategory =
  | "buying"
  | "selling"
  | "operating"
  | "investing"
  | "service"
  | "funding"
  | "analysis"
  | "other";

interface CategoryConfig {
  id: IntakeCategory;
  title: string;
  subtitle: string;
  icon: typeof ShoppingCart;
  questions: Question[];
  destinations: Destination[];
}

interface Question {
  id: string;
  label: string;
  type: "select" | "radio" | "text" | "textarea" | "number";
  options?: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
}

interface Destination {
  condition: (answers: Record<string, string>) => boolean;
  path: string;
  label: string;
  description: string;
  icon: typeof MapPin;
}

const CATEGORIES: CategoryConfig[] = [
  {
    id: "buying",
    title: "Buy a Laundromat",
    subtitle: "Find, analyze, and fund your acquisition",
    icon: ShoppingCart,
    questions: [
      {
        id: "stage",
        label: "Where are you in your buying journey?",
        type: "radio",
        options: [
          { value: "researching", label: "Just researching the industry" },
          { value: "searching", label: "Actively searching for deals" },
          { value: "found-deal", label: "I found a deal to analyze" },
          { value: "under-contract", label: "Under contract / LOI signed" },
        ],
        required: true,
      },
      {
        id: "budget",
        label: "What's your target acquisition budget?",
        type: "select",
        options: [
          { value: "under-100k", label: "Under $100,000" },
          { value: "100k-250k", label: "$100,000 - $250,000" },
          { value: "250k-500k", label: "$250,000 - $500,000" },
          { value: "500k-1m", label: "$500,000 - $1,000,000" },
          { value: "over-1m", label: "Over $1,000,000" },
        ],
        required: true,
      },
      {
        id: "funding-need",
        label: "Do you need funding assistance?",
        type: "radio",
        options: [
          { value: "yes", label: "Yes, I need financing" },
          { value: "partial", label: "Partial - I have some capital" },
          { value: "no", label: "No, I'm paying cash" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: (a) => a.stage === "researching",
        path: "/academy",
        label: "Forensic Investor Academy",
        description: "Learn the fundamentals of laundromat investing",
        icon: FileText,
      },
      {
        condition: (a) => a.stage === "searching",
        path: "/marketplace",
        label: "Deal Marketplace",
        description: "Browse verified laundromat listings for sale",
        icon: Search,
      },
      {
        condition: (a) => a.stage === "found-deal",
        path: "/cleanbi-explorer",
        label: "CLEANBI Location Analysis",
        description: "Analyze any address with our 8-category scoring system",
        icon: MapPin,
      },
      {
        condition: (a) => a.stage === "under-contract",
        path: "/vault/due-diligence",
        label: "Due Diligence Checklist",
        description: "Professional templates for deal verification",
        icon: CheckCircle2,
      },
      {
        condition: (a) => a["funding-need"] === "yes" || a["funding-need"] === "partial",
        path: "/funding-wizard",
        label: "Funding Wizard",
        description: "Match with lenders for your acquisition",
        icon: DollarSign,
      },
    ],
  },
  {
    id: "selling",
    title: "Sell My Laundromat",
    subtitle: "Get valued, listed, and connected with buyers",
    icon: Building2,
    questions: [
      {
        id: "timeline",
        label: "When are you looking to sell?",
        type: "radio",
        options: [
          { value: "asap", label: "As soon as possible" },
          { value: "3-6mo", label: "Within 3-6 months" },
          { value: "6-12mo", label: "Within 6-12 months" },
          { value: "exploring", label: "Just exploring options" },
        ],
        required: true,
      },
      {
        id: "valuation",
        label: "Have you gotten a professional valuation?",
        type: "radio",
        options: [
          { value: "yes", label: "Yes, I have a valuation" },
          { value: "no", label: "No, I need one" },
          { value: "unsure", label: "Not sure what it's worth" },
        ],
        required: true,
      },
      {
        id: "broker",
        label: "Are you working with a broker?",
        type: "radio",
        options: [
          { value: "yes", label: "Yes, already have a broker" },
          { value: "looking", label: "Looking for a broker" },
          { value: "self", label: "Planning to sell myself" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: (a) => a.valuation === "no" || a.valuation === "unsure",
        path: "/valuation-calculator",
        label: "Valuation Calculator",
        description: "Get an instant estimate of your business value",
        icon: Calculator,
      },
      {
        condition: (a) => a.broker === "looking",
        path: "/directory",
        label: "Broker Directory",
        description: "Find verified laundromat brokers in your area",
        icon: Users,
      },
      {
        condition: (a) => a.broker === "self",
        path: "/list-your-laundromat",
        label: "List Your Business",
        description: "Create a professional listing on our marketplace",
        icon: Target,
      },
      {
        condition: () => true,
        path: "/seller-dashboard",
        label: "Seller Dashboard",
        description: "Manage your selling process",
        icon: BarChart3,
      },
    ],
  },
  {
    id: "operating",
    title: "Optimize Operations",
    subtitle: "Tools for existing laundromat owners",
    icon: Store,
    questions: [
      {
        id: "locations",
        label: "How many locations do you operate?",
        type: "select",
        options: [
          { value: "1", label: "1 location" },
          { value: "2-3", label: "2-3 locations" },
          { value: "4-10", label: "4-10 locations" },
          { value: "10+", label: "10+ locations" },
        ],
        required: true,
      },
      {
        id: "challenge",
        label: "What's your biggest challenge right now?",
        type: "radio",
        options: [
          { value: "revenue", label: "Increasing revenue" },
          { value: "equipment", label: "Equipment maintenance/repairs" },
          { value: "marketing", label: "Marketing & customer acquisition" },
          { value: "pricing", label: "Pricing optimization" },
          { value: "staffing", label: "Staffing & operations" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: (a) => a.challenge === "equipment",
        path: "/service-guy-ai",
        label: "Service Guy AI",
        description: "AI-powered equipment diagnostics and repair guidance",
        icon: Wrench,
      },
      {
        condition: (a) => a.challenge === "revenue" || a.challenge === "pricing",
        path: "/calculators",
        label: "Calculator Suite",
        description: "ROI, pricing, and profitability calculators",
        icon: Calculator,
      },
      {
        condition: (a) => a.challenge === "marketing",
        path: "/marketing-loyalty",
        label: "Marketing & Loyalty",
        description: "Customer retention and marketing tools",
        icon: Target,
      },
      {
        condition: () => true,
        path: "/my-laundromat",
        label: "Operator Dashboard",
        description: "Your operational command center",
        icon: Store,
      },
    ],
  },
  {
    id: "investing",
    title: "Investor & Analyst",
    subtitle: "Evaluate deals and portfolio opportunities",
    icon: TrendingUp,
    questions: [
      {
        id: "type",
        label: "What type of investor are you?",
        type: "radio",
        options: [
          { value: "individual", label: "Individual investor" },
          { value: "fund", label: "Private equity / Fund" },
          { value: "family-office", label: "Family office" },
          { value: "analyst", label: "Business analyst / Broker" },
        ],
        required: true,
      },
      {
        id: "deal-flow",
        label: "What are you looking for?",
        type: "radio",
        options: [
          { value: "deals", label: "Access to deal flow" },
          { value: "analysis", label: "Analysis tools for due diligence" },
          { value: "data", label: "Market data and benchmarks" },
          { value: "all", label: "All of the above" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: (a) => a["deal-flow"] === "deals" || a["deal-flow"] === "all",
        path: "/marketplace",
        label: "Deal Marketplace",
        description: "Browse verified laundromat listings",
        icon: Search,
      },
      {
        condition: (a) => a["deal-flow"] === "analysis" || a["deal-flow"] === "all",
        path: "/cleanbi-explorer",
        label: "CLEANBI Explorer",
        description: "8-category location intelligence scoring",
        icon: MapPin,
      },
      {
        condition: (a) => a["deal-flow"] === "data" || a["deal-flow"] === "all",
        path: "/industry-benchmarks",
        label: "Industry Benchmarks",
        description: "Real-time market data and trends",
        icon: BarChart3,
      },
      {
        condition: (a) => a.type === "fund" || a.type === "family-office",
        path: "/enterprise-pricing",
        label: "Enterprise Solutions",
        description: "API access and white-label reports",
        icon: Building2,
      },
    ],
  },
  {
    id: "service",
    title: "Service Technician",
    subtitle: "Equipment diagnostics and repair resources",
    icon: Wrench,
    questions: [
      {
        id: "role",
        label: "What's your role?",
        type: "radio",
        options: [
          { value: "independent", label: "Independent technician" },
          { value: "distributor", label: "Distributor technician" },
          { value: "owner-operator", label: "Owner who does own repairs" },
        ],
        required: true,
      },
      {
        id: "brands",
        label: "Which brands do you primarily service?",
        type: "select",
        options: [
          { value: "speed-queen", label: "Speed Queen" },
          { value: "dexter", label: "Dexter" },
          { value: "huebsch", label: "Huebsch" },
          { value: "continental", label: "Continental" },
          { value: "multiple", label: "Multiple brands" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: () => true,
        path: "/service-guy-ai",
        label: "Service Guy AI",
        description: "AI-powered diagnostics with voice & photo input",
        icon: Wrench,
      },
      {
        condition: () => true,
        path: "/error-codes",
        label: "Error Code Database",
        description: "Searchable database of error codes by brand",
        icon: FileText,
      },
      {
        condition: (a) => a.role === "distributor",
        path: "/distributor-command-center",
        label: "Distributor Command Center",
        description: "Fleet management and technician dispatch",
        icon: Building2,
      },
    ],
  },
  {
    id: "funding",
    title: "Get Funding",
    subtitle: "SBA loans, equipment financing, working capital",
    icon: DollarSign,
    questions: [
      {
        id: "purpose",
        label: "What do you need funding for?",
        type: "radio",
        options: [
          { value: "acquisition", label: "Buying a laundromat" },
          { value: "equipment", label: "New equipment purchase" },
          { value: "renovation", label: "Renovation / Retool" },
          { value: "working-capital", label: "Working capital" },
          { value: "expansion", label: "Opening new location" },
        ],
        required: true,
      },
      {
        id: "amount",
        label: "Approximate amount needed?",
        type: "select",
        options: [
          { value: "under-50k", label: "Under $50,000" },
          { value: "50k-100k", label: "$50,000 - $100,000" },
          { value: "100k-250k", label: "$100,000 - $250,000" },
          { value: "250k-500k", label: "$250,000 - $500,000" },
          { value: "over-500k", label: "Over $500,000" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: () => true,
        path: "/funding-wizard",
        label: "Funding Wizard",
        description: "Get matched with the right lenders",
        icon: DollarSign,
      },
      {
        condition: (a) => a.purpose === "acquisition",
        path: "/sba-readiness",
        label: "SBA Readiness Checker",
        description: "See if you qualify for SBA financing",
        icon: CheckCircle2,
      },
      {
        condition: (a) => a.purpose === "equipment",
        path: "/equipment-funding",
        label: "Equipment Financing",
        description: "Specialized equipment lenders",
        icon: Wrench,
      },
    ],
  },
  {
    id: "analysis",
    title: "Location Analysis",
    subtitle: "Demographics, competition, foot traffic",
    icon: MapPin,
    questions: [
      {
        id: "reason",
        label: "Why do you need the analysis?",
        type: "radio",
        options: [
          { value: "buying", label: "Evaluating a purchase" },
          { value: "new-build", label: "Planning a new build" },
          { value: "relocation", label: "Considering relocation" },
          { value: "competition", label: "Understanding my competition" },
          { value: "valuation", label: "For a business valuation" },
        ],
        required: true,
      },
      {
        id: "address",
        label: "Do you have a specific address?",
        type: "radio",
        options: [
          { value: "yes", label: "Yes, I have an address" },
          { value: "area", label: "I have a general area in mind" },
          { value: "no", label: "No, I need help finding one" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: (a) => a.address === "yes",
        path: "/cleanbi-explorer",
        label: "CLEANBI Explorer",
        description: "Enter your address for instant analysis",
        icon: MapPin,
      },
      {
        condition: (a) => a.address === "area",
        path: "/smart-location-scout",
        label: "Smart Location Scout",
        description: "AI-powered site selection assistance",
        icon: Search,
      },
      {
        condition: (a) => a.reason === "competition",
        path: "/hood",
        label: "Competitor Intelligence",
        description: "Map and analyze nearby competition",
        icon: Target,
      },
      {
        condition: (a) => a.reason === "valuation",
        path: "/valuation-calculator",
        label: "Valuation Calculator",
        description: "Estimate business value with location data",
        icon: Calculator,
      },
    ],
  },
  {
    id: "other",
    title: "Explore Resources",
    subtitle: "Browse all available tools and features",
    icon: HelpCircle,
    questions: [
      {
        id: "interest",
        label: "What interests you most?",
        type: "radio",
        options: [
          { value: "tools", label: "Business tools & calculators" },
          { value: "learning", label: "Education & training" },
          { value: "community", label: "Community & networking" },
          { value: "browse", label: "Just browsing everything" },
        ],
        required: true,
      },
    ],
    destinations: [
      {
        condition: (a) => a.interest === "tools",
        path: "/calculators",
        label: "Calculator Suite",
        description: "Valuation, ROI, and financial calculators",
        icon: Calculator,
      },
      {
        condition: (a) => a.interest === "learning",
        path: "/academy",
        label: "Forensic Investor Academy",
        description: "Courses and training for laundromat investors",
        icon: FileText,
      },
      {
        condition: (a) => a.interest === "community",
        path: "/directory",
        label: "Industry Directory",
        description: "Connect with brokers and service providers",
        icon: Users,
      },
      {
        condition: () => true,
        path: "/products",
        label: "All Products & Tools",
        description: "Browse our complete suite of features",
        icon: Store,
      },
      {
        condition: () => true,
        path: "/",
        label: "Homepage",
        description: "Return to the main site",
        icon: Building2,
      },
    ],
  },
];

export default function IntakeQualifier() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<IntakeCategory | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showResults, setShowResults] = useState(false);

  const currentCategory = CATEGORIES.find((c) => c.id === selectedCategory);
  const totalSteps = 2;
  const progress = (step / totalSteps) * 100;

  const handleCategorySelect = (categoryId: IntakeCategory) => {
    setSelectedCategory(categoryId);
    setAnswers({});
    setStep(2);
  };

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleNext = () => {
    setShowResults(true);
  };

  const handleBack = () => {
    if (step === 1) return;
    if (showResults) {
      setShowResults(false);
    } else {
      setStep(step - 1);
      if (step === 2) {
        setSelectedCategory(null);
        setAnswers({});
      }
    }
  };

  const getMatchedDestinations = () => {
    if (!currentCategory) return [];
    return currentCategory.destinations.filter((d) => d.condition(answers));
  };

  const isStepValid = () => {
    if (step === 1) return true;
    if (step === 2 && currentCategory) {
      const requiredQuestions = currentCategory.questions.filter((q) => q.required);
      return requiredQuestions.every((q) => answers[q.id]);
    }
    return true;
  };

  const renderCategorySelection = () => (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {CATEGORIES.map((category) => {
        const Icon = category.icon;
        return (
          <Card
            key={category.id}
            className={cn(
              "cursor-pointer transition-all hover-elevate",
              "border-border hover:border-primary/50"
            )}
            onClick={() => handleCategorySelect(category.id)}
            data-testid={`button-category-${category.id}`}
          >
            <CardContent className="p-4 text-center">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground text-sm mb-1">
                {category.title}
              </h3>
              <p className="text-xs text-muted-foreground line-clamp-2">
                {category.subtitle}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );

  const renderQuestions = () => {
    if (!currentCategory) return null;

    return (
      <div className="space-y-6">
        {currentCategory.questions.map((question) => (
          <div key={question.id} className="space-y-3">
            <Label className="text-sm font-medium">{question.label}</Label>

            {question.type === "radio" && question.options && (
              <RadioGroup
                value={answers[question.id] || ""}
                onValueChange={(value) => handleAnswerChange(question.id, value)}
                className="space-y-2"
              >
                {question.options.map((option) => (
                  <div
                    key={option.value}
                    className="flex items-center space-x-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => handleAnswerChange(question.id, option.value)}
                  >
                    <RadioGroupItem
                      value={option.value}
                      id={`${question.id}-${option.value}`}
                    />
                    <Label
                      htmlFor={`${question.id}-${option.value}`}
                      className="cursor-pointer flex-1 text-sm"
                    >
                      {option.label}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            )}

            {question.type === "select" && question.options && (
              <Select
                value={answers[question.id] || ""}
                onValueChange={(value) => handleAnswerChange(question.id, value)}
              >
                <SelectTrigger data-testid={`select-${question.id}`}>
                  <SelectValue placeholder="Select an option" />
                </SelectTrigger>
                <SelectContent>
                  {question.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {question.type === "textarea" && (
              <Textarea
                value={answers[question.id] || ""}
                onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                placeholder={question.placeholder}
                className="min-h-[120px]"
                data-testid={`textarea-${question.id}`}
              />
            )}

            {question.type === "text" && (
              <Input
                value={answers[question.id] || ""}
                onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                placeholder={question.placeholder}
                data-testid={`input-${question.id}`}
              />
            )}

            {question.type === "number" && (
              <Input
                type="number"
                value={answers[question.id] || ""}
                onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                placeholder={question.placeholder}
                data-testid={`input-${question.id}`}
              />
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderResults = () => {
    const destinations = getMatchedDestinations();

    return (
      <div className="space-y-6">
        <div className="text-center">
          <Badge variant="secondary" className="mb-3">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Personalized Recommendations
          </Badge>
          <h3 className="text-xl font-semibold mb-2">
            Here's What We Recommend
          </h3>
          <p className="text-muted-foreground text-sm">
            Based on your responses, these tools will help you most
          </p>
        </div>

        <div className="space-y-3">
          {destinations.map((dest, idx) => {
            const Icon = dest.icon;
            return (
              <Card
                key={idx}
                className="cursor-pointer hover-elevate transition-all"
                onClick={() => setLocation(dest.path)}
                data-testid={`button-go-${dest.path.replace(/\//g, "-")}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm">{dest.label}</h4>
                      <p className="text-xs text-muted-foreground">
                        {dest.description}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="pt-4 border-t">
          <p className="text-center text-sm text-muted-foreground mb-3">
            Need personalized guidance?
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setStep(1);
                setSelectedCategory(null);
                setAnswers({});
                setShowResults(false);
              }}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Start Over
            </Button>
            <Button
              size="sm"
              onClick={() => setLocation("/consultation")}
            >
              <Phone className="w-4 h-4 mr-2" />
              Book a Call
            </Button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <SEO
        title="Get Started with WashBizHub — Quick Qualifier"
        description="Answer a few questions and we'll match you with the right tools and resources for your laundromat goals. Takes 60 seconds."
        canonicalUrl="/qualifier"
      />

      <div className="min-h-screen bg-background py-8 md:py-12">
        <div className="max-w-3xl mx-auto px-4">
          {!showResults && (
            <div className="mb-6">
              <Progress value={progress} className="h-1" />
              <div className="flex justify-between items-center mt-2 text-sm text-muted-foreground">
                <span>Step {step} of {totalSteps}</span>
                {step > 1 && (
                  <button
                    onClick={handleBack}
                    className="text-primary hover:underline flex items-center gap-1"
                    data-testid="button-back"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    Back
                  </button>
                )}
              </div>
            </div>
          )}

          {step === 1 && !showResults && (
            <div>
              <div className="text-center mb-8">
                <h1 className="text-2xl md:text-3xl font-bold mb-2">
                  How Can We Help?
                </h1>
                <p className="text-muted-foreground">
                  Select what best describes your situation
                </p>
              </div>
              {renderCategorySelection()}
            </div>
          )}

          {step === 2 && !showResults && currentCategory && (
            <div>
              <Card className="mb-4">
                <CardHeader className="pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <currentCategory.icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{currentCategory.title}</CardTitle>
                      <CardDescription>{currentCategory.subtitle}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>

              <Card>
                <CardContent className="p-6">
                  {renderQuestions()}
                  <div className="mt-6 flex justify-end">
                    <Button
                      onClick={handleNext}
                      disabled={!isStepValid()}
                      data-testid="button-continue"
                    >
                      See Recommendations
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {showResults && (
            <Card>
              <CardContent className="p-6">
                {renderResults()}
              </CardContent>
            </Card>
          )}

          <p className="text-center text-xs text-muted-foreground mt-8">
            Built for the WashBizHub WashBizHub community — Laundromat Owners, Techs, Investors & Pros
          </p>
        </div>
      </div>
    </>
  );
}
