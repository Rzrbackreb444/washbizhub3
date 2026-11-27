import { useState, useMemo } from "react";
import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import heroBg from "@assets/Untitled_design_1773343241936.png";
import { SocialShare } from "@/components/SocialShare";
import { EcosystemCTA } from "@/components/EcosystemCTA";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useSubscription } from "@/hooks/useSubscription";
import { FAQSection } from "@/components/SuperSEOWrapper";
import {
  Calculator, DollarSign, TrendingUp, Building2, Wrench, 
  Zap, MapPin, Users, BarChart3, Truck, Target, Clock,
  Search, Star, Lock, ArrowRight, Sparkles, Crown,
  ShoppingCart, ChevronRight, Shield
} from "lucide-react";

interface CalculatorItem {
  id: string;
  title: string;
  plainTitle: string;
  description: string;
  youllNeed?: string;
  timeEstimate?: string;
  href: string;
  icon: any;
  tier: "free" | "pro" | "business";
  featured?: boolean;
  new?: boolean;
}

const STARTER_PATHS = [
  {
    id: "buying",
    persona: "Buying a Laundromat",
    question: "Is this a good deal?",
    description: "Run the numbers before you commit. These tools help you figure out if a laundromat is worth the asking price and whether you can afford it.",
    steps: [
      { id: "valuation", label: "What's it worth?", href: "/valuation-calculator" },
      { id: "roi", label: "What's my return?", href: "/roi-calculator" },
      { id: "loan", label: "Can I afford the payments?", href: "/loan-calculator" },
      { id: "cleanbi", label: "Is the location any good?", href: "/cleanbi-explorer" },
    ],
    icon: ShoppingCart,
  },
  {
    id: "owning",
    persona: "Running Your Laundromat",
    question: "Am I making the most of it?",
    description: "Already own one? Find out if your machines are busy enough, your utility costs are normal, and where you might be leaving money on the table.",
    steps: [
      { id: "tpd", label: "Are my machines busy enough?", href: "/tpd-calculator" },
      { id: "utility", label: "Are my utility costs normal?", href: "/utility-calculator" },
      { id: "labor", label: "Am I staffing efficiently?", href: "/labor-calculator" },
      { id: "break-even", label: "When do I break even?", href: "/break-even-calculator" },
    ],
    icon: Wrench,
  },
  {
    id: "selling",
    persona: "Selling or Growing",
    question: "What's my next move?",
    description: "Whether you're thinking about selling, expanding, or adding services like pickup and delivery, these tools help you plan with real numbers.",
    steps: [
      { id: "valuation", label: "What's my business worth?", href: "/valuation-calculator" },
      { id: "potential-value", label: "Am I at full potential?", href: "/potential-value-calculator" },
      { id: "what-if", label: "What if I change things?", href: "/what-if-analysis" },
      { id: "expansion", label: "Should I expand?", href: "/expansion-planner" },
    ],
    icon: TrendingUp,
  },
];

interface GoalCategory {
  id: string;
  goal: string;
  subtitle: string;
  icon: any;
  calculators: CalculatorItem[];
}

const GOAL_CATEGORIES: GoalCategory[] = [
  {
    id: "deal-check",
    goal: "Is This a Good Deal?",
    subtitle: "Figure out if a laundromat is worth buying at the asking price",
    icon: DollarSign,
    calculators: [
      { id: "valuation", title: "Business Valuation", plainTitle: "What's It Worth?", description: "Enter the business's revenue and expenses to see what it should sell for. Uses the same methods brokers use (SDE multiples).", youllNeed: "Annual revenue, owner salary, monthly expenses", timeEstimate: "3 min", href: "/valuation-calculator", icon: DollarSign, tier: "free", featured: true },
      { id: "roi", title: "ROI Calculator", plainTitle: "What's My Return?", description: "See how long it takes to get your money back and what your annual return looks like. Compare it to stocks or real estate.", youllNeed: "Purchase price, expected monthly income, monthly expenses", timeEstimate: "2 min", href: "/roi-calculator", icon: TrendingUp, tier: "free", featured: true },
      { id: "roi-advanced", title: "ROI Advanced", plainTitle: "Stress-Test the Deal", description: "What if revenue drops 20%? What if utilities spike? Run hundreds of scenarios to see best and worst case outcomes.", youllNeed: "Same as ROI Calculator", timeEstimate: "5 min", href: "/roi-calculator-advanced", icon: TrendingUp, tier: "pro" },
      { id: "roi-enhanced", title: "ROI Enhanced", plainTitle: "Compare Multiple Deals", description: "Looking at 2-3 laundromats? Put them side by side and see which one gives you the best return.", youllNeed: "Financials for each location", timeEstimate: "5 min", href: "/roi-calculator-enhanced", icon: TrendingUp, tier: "pro" },
      { id: "potential-value", title: "Potential vs Actual Value", plainTitle: "Don't Overpay for Promises", description: "Sellers love to say 'this could do $X with a few changes.' This tool separates what the business actually earns from what it might earn.", youllNeed: "Current revenue, proposed changes", timeEstimate: "3 min", href: "/potential-value-calculator", icon: Target, tier: "free", featured: true, new: true },
      { id: "break-even", title: "Break-Even Analysis", plainTitle: "When Do I Start Making Money?", description: "After the down payment and monthly costs, how many months until this investment starts paying for itself?", youllNeed: "Purchase price, down payment, monthly costs and revenue", timeEstimate: "2 min", href: "/break-even-calculator", icon: Target, tier: "free" },
    ]
  },
  {
    id: "afford",
    goal: "Can I Afford It?",
    subtitle: "Understand your loan payments, financing options, and SBA eligibility",
    icon: Building2,
    calculators: [
      { id: "loan", title: "Loan Calculator", plainTitle: "What Will My Payments Be?", description: "Enter the loan amount, interest rate, and term to see your monthly payment. Includes a full amortization schedule.", youllNeed: "Loan amount, interest rate, term length", timeEstimate: "1 min", href: "/loan-calculator", icon: Building2, tier: "free", featured: true },
      { id: "financing-mixer", title: "Financing Scenario Mixer", plainTitle: "Compare Financing Options", description: "SBA loan vs. equipment financing vs. seller financing? See how different loan structures change your monthly cost and total interest.", youllNeed: "Multiple loan scenarios to compare", timeEstimate: "5 min", href: "/financing-scenario-mixer", icon: BarChart3, tier: "pro" },
      { id: "sba-readiness", title: "SBA Loan Readiness", plainTitle: "Can I Get an SBA Loan?", description: "Answer a few questions about your credit, experience, and financials to see if you qualify for the best small business rates.", youllNeed: "Credit score range, business experience, financials", timeEstimate: "3 min", href: "/sba-readiness", icon: Target, tier: "free" },
    ]
  },
  {
    id: "location",
    goal: "Is the Location Any Good?",
    subtitle: "Score any address for laundromat potential before you sign a lease",
    icon: MapPin,
    calculators: [
      { id: "cleanbi", title: "CLEANBI Explorer", plainTitle: "Score Any Address", description: "Enter any address and get a grade (A through C) based on demographics, competition, traffic, and more. The most popular tool on WashBizHub.", youllNeed: "An address you're considering", timeEstimate: "30 sec", href: "/cleanbi-explorer", icon: MapPin, tier: "free", featured: true },
      { id: "market-gap", title: "Market Gap Finder", plainTitle: "Find Underserved Areas", description: "Discover neighborhoods with lots of renters but not enough laundromats. Great for finding your next location.", youllNeed: "City or zip code", timeEstimate: "2 min", href: "/market-gap-finder", icon: Search, tier: "pro" },
      { id: "demographic", title: "Demographic Clusterer", plainTitle: "Who Lives Nearby?", description: "See the income levels, renter percentage, household size, and population density around any address.", youllNeed: "An address", timeEstimate: "1 min", href: "/demographic-clusterer", icon: Users, tier: "pro", new: true },
      { id: "competitor", title: "Competitor Intelligence", plainTitle: "Who's the Competition?", description: "See every laundromat within a radius, their ratings, machine counts, and pricing. Know exactly what you're up against.", youllNeed: "An address", timeEstimate: "1 min", href: "/competitor-intelligence", icon: Search, tier: "pro" },
      { id: "location-scout", title: "Smart Location Scout", plainTitle: "AI Site Selection", description: "Let AI analyze multiple locations at once and rank them by laundromat potential.", youllNeed: "List of addresses or a city", timeEstimate: "3 min", href: "/smart-location-scout", icon: MapPin, tier: "pro", new: true },
      { id: "expansion", title: "Expansion Scorecard", plainTitle: "Should I Open a Second Location?", description: "Already own one? This evaluates whether a new location would compete with your existing store or complement it.", youllNeed: "Your current store address, proposed address", timeEstimate: "3 min", href: "/expansion-feasibility-scorecard", icon: Target, tier: "business" },
      { id: "expansion-planner", title: "Expansion Planner", plainTitle: "Multi-Location Strategy", description: "Plan a 3-5 location portfolio. Analyze territory coverage, cannibalization risk, and optimal store spacing.", youllNeed: "Current locations, target areas", timeEstimate: "10 min", href: "/expansion-planner", icon: Building2, tier: "business" },
    ]
  },
  {
    id: "operations",
    goal: "Am I Running It Well?",
    subtitle: "Check if your machines are busy enough, your staff is efficient, and your costs are in line",
    icon: Wrench,
    calculators: [
      { id: "tpd", title: "Turns Per Day (TPD)", plainTitle: "Are My Machines Busy Enough?", description: "TPD = how many times each machine runs per day. Industry average is 3-5 turns. Enter your revenue and machine count to see where you stand.", youllNeed: "Monthly revenue, number of machines, vend prices", timeEstimate: "2 min", href: "/tpd-calculator", icon: Clock, tier: "pro", featured: true },
      { id: "labor", title: "Labor Calculator", plainTitle: "Am I Spending Too Much on Staff?", description: "Compare your staffing costs to industry benchmarks. See if you're over or understaffed based on your store size and hours.", youllNeed: "Number of employees, hourly rates, store hours", timeEstimate: "3 min", href: "/labor-calculator", icon: Users, tier: "pro" },
      { id: "staffing", title: "Staffing Level Planner", plainTitle: "How Many People Do I Need?", description: "Enter your store's peak hours and volume to get a recommended staffing schedule.", youllNeed: "Store hours, daily traffic estimates", timeEstimate: "3 min", href: "/staffing-level-calculator", icon: Users, tier: "pro" },
      { id: "equipment-appraiser", title: "Equipment Appraiser", plainTitle: "What Are My Machines Worth?", description: "Get a fair market value for any washer or dryer based on age, brand, model, and condition. Useful when buying, selling, or insuring.", youllNeed: "Machine brand, model, year, condition", timeEstimate: "2 min", href: "/equipment-appraiser", icon: Wrench, tier: "pro", new: true },
      { id: "equipment-mix", title: "Equipment Mix Optimizer", plainTitle: "Right Mix of Washers and Dryers?", description: "Too many small washers? Not enough dryers? This finds the optimal machine mix for your store size and customer base.", youllNeed: "Current machine list, store square footage", timeEstimate: "5 min", href: "/equipment-mix-optimizer", icon: Wrench, tier: "business" },
      { id: "downtime", title: "Downtime Cost Calculator", plainTitle: "How Much Does a Broken Machine Cost Me?", description: "Every hour a machine is down, you lose money. See exactly how much based on your vend prices and turns.", youllNeed: "Vend price, average TPD for that machine", timeEstimate: "1 min", href: "/downtime-cost-calculator", icon: Clock, tier: "pro" },
      { id: "retool", title: "Retool ROI Calculator", plainTitle: "When Does New Equipment Pay for Itself?", description: "Replace aging machines and see the payback timeline. Compares utility savings, maintenance reduction, and revenue increase from Dexter or Continental Girbau upgrades.", youllNeed: "Machine count, age, vend prices, utility costs", timeEstimate: "3 min", href: "/retool-calculator", icon: Wrench, tier: "pro", featured: true, new: true },
    ]
  },
  {
    id: "utilities",
    goal: "Are My Costs Normal?",
    subtitle: "Benchmark your utilities against the industry and find savings",
    icon: Zap,
    calculators: [
      { id: "utility", title: "Utility Calculator", plainTitle: "What Should My Utilities Cost?", description: "Enter your machine count and local utility rates. See if you're paying more than average for water, gas, and electric.", youllNeed: "Number of machines, monthly utility bills", timeEstimate: "3 min", href: "/utility-calculator", icon: Zap, tier: "pro" },
      { id: "utility-auditor", title: "Utility Bill Auditor", plainTitle: "Am I Being Overcharged?", description: "Upload or enter your utility bill details. We check for common billing errors, wrong rate plans, and potential savings.", youllNeed: "Recent utility bill", timeEstimate: "5 min", href: "/utility-bill-auditor", icon: Search, tier: "pro" },
      { id: "utility-scanner", title: "Utility Bill Scanner", plainTitle: "AI Bill Analysis", description: "Take a photo of your utility bill and AI extracts the data, spots anomalies, and recommends savings strategies.", youllNeed: "Photo of your utility bill", timeEstimate: "2 min", href: "/utility-bill-scanner", icon: Search, tier: "pro", new: true },
      { id: "utility-forecaster", title: "Utility Load Forecaster", plainTitle: "What Will My Bills Look Like Next Year?", description: "Project future utility costs based on rate trends, seasonal patterns, and planned equipment changes.", youllNeed: "12 months of utility history", timeEstimate: "5 min", href: "/utility-load-forecaster", icon: BarChart3, tier: "business" },
      { id: "rate-forecaster", title: "Utility Rate Forecaster", plainTitle: "Are Rates Going Up?", description: "See projected utility rate changes in your area so you can budget ahead.", youllNeed: "Your zip code", timeEstimate: "1 min", href: "/utility-rate-forecaster", icon: TrendingUp, tier: "business" },
    ]
  },
  {
    id: "revenue",
    goal: "How Can I Make More Money?",
    subtitle: "Add services, optimize pricing, and find new revenue streams",
    icon: BarChart3,
    calculators: [
      { id: "wdf-efficiency", title: "WDF Efficiency", plainTitle: "Is My Wash-Dry-Fold Service Profitable?", description: "Wash-dry-fold (WDF) can add 20-40% to revenue. See if your pricing, labor, and volume make it worth offering.", youllNeed: "WDF volume, pricing, labor hours", timeEstimate: "3 min", href: "/wdf-efficiency-calculator", icon: Truck, tier: "pro" },
      { id: "wdf-pricing", title: "WDF Pricing Optimizer", plainTitle: "What Should I Charge Per Pound?", description: "Compare your price per pound to the market. Find the sweet spot between competitive and profitable.", youllNeed: "Current pricing, labor cost, supply cost", timeEstimate: "2 min", href: "/wdf-pricing-optimizer", icon: DollarSign, tier: "pro" },
      { id: "pricing-elasticity", title: "Pricing Elasticity", plainTitle: "What Happens if I Raise Prices?", description: "Model a price increase to see how it affects volume and revenue. Most laundromats can raise prices 10-15% with minimal customer loss.", youllNeed: "Current prices, monthly revenue", timeEstimate: "2 min", href: "/pricing-elasticity", icon: BarChart3, tier: "pro" },
      { id: "revenue-diversification", title: "Revenue Diversification", plainTitle: "What Else Can I Offer?", description: "Explore revenue add-ons: WDF, pickup/delivery, vending, ATM, alterations, and more. See projected revenue for each.", youllNeed: "Current revenue mix", timeEstimate: "5 min", href: "/revenue-diversification-planner", icon: TrendingUp, tier: "business" },
      { id: "route-profit", title: "Route Profit Optimizer", plainTitle: "Is My Delivery Route Profitable?", description: "Map your pickup and delivery routes to see per-stop profitability and optimize for efficiency.", youllNeed: "Customer addresses, order sizes, pricing", timeEstimate: "5 min", href: "/route-profit-optimizer", icon: Truck, tier: "pro" },
      { id: "delivery-optimizer", title: "Delivery Route Optimizer", plainTitle: "Best Delivery Route Order", description: "Enter your stops and get the most efficient route. Save gas and time on every delivery run.", youllNeed: "List of delivery addresses", timeEstimate: "2 min", href: "/delivery-route-optimizer", icon: Truck, tier: "pro" },
      { id: "what-if", title: "What-If Analysis", plainTitle: "What If I Changed Something?", description: "Model 10 different variables at once. What if I added dryers, raised prices, cut hours, added WDF? See the combined effect.", youllNeed: "Current financials, proposed changes", timeEstimate: "5 min", href: "/what-if-analysis", icon: Sparkles, tier: "pro", new: true },
      { id: "churn-predictor", title: "Churn Predictor", plainTitle: "Am I Losing Customers?", description: "Track customer retention patterns and identify at-risk customers before they leave.", youllNeed: "Customer visit frequency data", timeEstimate: "3 min", href: "/customer-churn-predictor", icon: Users, tier: "business", new: true },
      { id: "marketing-attribution", title: "Marketing Attribution", plainTitle: "Which Marketing Actually Works?", description: "Track which marketing channels (Google, Yelp, flyers, social media) actually bring in paying customers.", youllNeed: "Marketing spend by channel, new customer sources", timeEstimate: "5 min", href: "/marketing-attribution", icon: Target, tier: "business" },
    ]
  },
  {
    id: "advanced",
    goal: "Deep Analysis",
    subtitle: "Advanced analytics for experienced operators and investors",
    icon: BarChart3,
    calculators: [
      { id: "ltv", title: "Customer Lifetime Value", plainTitle: "How Much Is Each Customer Worth?", description: "Calculate the total revenue a typical customer brings over their lifetime. Helps you decide how much to spend on acquisition.", youllNeed: "Average visit frequency, average spend, retention rate", timeEstimate: "3 min", href: "/ltv-calculator", icon: Users, tier: "free" },
      { id: "cac", title: "Customer Acquisition Cost", plainTitle: "How Much Does a New Customer Cost?", description: "Divide your marketing spend by new customers acquired. Compare to lifetime value to ensure you're growing profitably.", youllNeed: "Marketing spend, new customer count", timeEstimate: "2 min", href: "/cac-calculator", icon: Target, tier: "free" },
      { id: "ltv-cac", title: "Unit Economics Dashboard", plainTitle: "LTV:CAC Ratio", description: "The gold standard metric: for every dollar you spend acquiring a customer, how many dollars do they bring back? Target is 3:1 or higher.", youllNeed: "LTV and CAC numbers (use the calculators above first)", timeEstimate: "2 min", href: "/ltv-cac-dashboard", icon: BarChart3, tier: "business" },
    ]
  },
];

const TIER_CONFIG = {
  free: { label: "Free", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" },
  pro: { label: "Pro", color: "bg-[#0A1628]/10 text-[#0A1628] dark:bg-white/10 dark:text-white/80" },
  business: { label: "Business", color: "bg-[#C8A661]/15 text-[#8B6914] dark:bg-[#C8A661]/20 dark:text-[#C8A661]" },
};

export default function CalculatorsHub() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeGoal, setActiveGoal] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const { canAccessTier } = useSubscription();

  const toggleCategory = (id: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const allCalculators = useMemo(() => {
    return GOAL_CATEGORIES.flatMap(cat => 
      cat.calculators.map(calc => ({ ...calc, goal: cat.goal, goalId: cat.id }))
    );
  }, []);

  const filteredCalculators = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase();
    return allCalculators.filter(calc => 
      calc.title.toLowerCase().includes(query) ||
      calc.plainTitle.toLowerCase().includes(query) ||
      calc.description.toLowerCase().includes(query) ||
      calc.goal.toLowerCase().includes(query)
    );
  }, [allCalculators, searchQuery]);

  const calculatorFaqs = [
    {
      question: "How accurate is the laundromat valuation calculator?",
      answer: "Our valuation calculator uses industry-standard SDE (Seller's Discretionary Earnings) multiples ranging from 2.5x to 4.5x based on market conditions, equipment age, and lease terms. Results are validated against actual sale prices from our marketplace database of 1,000+ transactions."
    },
    {
      question: "What factors affect laundromat ROI?",
      answer: "Key ROI factors include: equipment efficiency and age (newer machines = lower utilities), location demographics (population density, median income), competition density, lease terms and rent ratio, utility costs, and labor requirements. Our ROI calculator models all these variables."
    },
    {
      question: "How much does it cost to start a laundromat?",
      answer: "Startup costs range from $200,000 to $1,000,000+ depending on size, location, and equipment quality. Our startup cost calculator breaks down: equipment ($100K-$500K), leasehold improvements ($50K-$200K), deposits and working capital ($20K-$50K), and professional fees ($10K-$30K)."
    },
    {
      question: "What are typical laundromat operating expenses?",
      answer: "Monthly operating costs typically include: rent (15-25% of revenue), utilities (20-30%), labor (5-15%), supplies (2-5%), maintenance (5-10%), and insurance/taxes (3-5%). Our operating costs calculator provides location-specific estimates based on your market."
    },
    {
      question: "Which calculators are free vs. premium?",
      answer: "Core calculators like Valuation, ROI, TPD, Loan, and CLEANBI are free for all users. Advanced tools like Monte Carlo simulations, AI-powered analysis, and multi-scenario modeling require a Pro or Business subscription."
    }
  ];

  const softwareApplicationSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "WashBizHub Laundromat Calculators",
    "applicationCategory": "BusinessApplication",
    "applicationSubCategory": "Financial Calculator",
    "operatingSystem": "Web Browser",
    "offers": {
      "@type": "AggregateOffer",
      "priceCurrency": "USD",
      "lowPrice": "0",
      "highPrice": "99",
      "offerCount": allCalculators.length
    },
    "featureList": GOAL_CATEGORIES.map(c => c.goal),
  };

  const CalculatorCard = ({ calc }: { calc: typeof allCalculators[0] }) => {
    const hasAccess = canAccessTier(calc.tier);
    const Icon = calc.icon;
    
    return (
      <Link href={calc.href}>
        <Card className="h-full hover-elevate cursor-pointer group border-border/50" data-testid={`card-calculator-${calc.id}`}>
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div className="p-2 rounded-lg bg-[#C8A661]/10">
                <Icon className="w-5 h-5 text-[#C8A661]" />
              </div>
              <div className="flex items-center gap-1.5">
                {calc.new && (
                  <Badge className="bg-[#C8A661]/10 text-[#C8A661] dark:bg-[#C8A661]/30 dark:text-[#C8A661] text-xs">
                    New
                  </Badge>
                )}
                <Badge className={`text-xs ${TIER_CONFIG[calc.tier].color}`}>
                  {TIER_CONFIG[calc.tier].label}
                </Badge>
              </div>
            </div>
            <CardTitle className="text-base font-semibold mt-2">
              {calc.plainTitle}
            </CardTitle>
            <p className="text-xs text-muted-foreground">{calc.title}</p>
          </CardHeader>
          <CardContent className="pt-0">
            <CardDescription className="text-sm leading-relaxed mb-3">
              {calc.description}
            </CardDescription>
            {calc.youllNeed && (
              <div className="text-xs text-muted-foreground bg-muted/50 rounded-md px-3 py-2 mb-3">
                <span className="font-medium text-foreground">You'll need:</span> {calc.youllNeed}
              </div>
            )}
            <div className="flex items-center justify-between">
              {calc.timeEstimate && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {calc.timeEstimate}
                </span>
              )}
              {hasAccess ? (
                <span className="text-sm font-medium text-[#C8A661] flex items-center gap-1 ml-auto">
                  Open <ArrowRight className="w-3.5 h-3.5" />
                </span>
              ) : (
                <span className="text-sm text-muted-foreground flex items-center gap-1 ml-auto">
                  <Lock className="w-3.5 h-3.5" />
                  Upgrade
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      </Link>
    );
  };

  return (
    <>
      <SEO
        title="80+ Free Laundromat Calculators — ROI, Valuation & More"
        description="Free calculators for laundromat ROI, valuation, loan payments, utility costs, and break-even. No signup required. Used by 80,000+ laundromat professionals."
        canonicalUrl="/calculators"
        ogType="website"
        keywords={[
          "laundromat calculator",
          "laundry business ROI calculator",
          "laundromat valuation calculator",
          "coin laundry startup cost calculator",
          "laundromat operating expense calculator",
          "SDE multiple laundromat",
          "laundromat investment calculator",
          "TPD calculator laundromat",
          "laundromat utility calculator",
          "laundromat loan calculator",
          "CLEANBI location score",
          "laundromat break even calculator"
        ]}
        author={{ name: "Nick Kremers", expertise: "Founder & Laundromat Industry Expert", credentials: "Third-generation laundromat professional, WashBizHub founder" }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Calculators", url: "/calculators" }
        ]}
        structuredData={softwareApplicationSchema}
        faqs={calculatorFaqs}
      />

      <div className="min-h-screen bg-background">
        <div className="bg-muted/30 border-b">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3">
            <Breadcrumb items={[{ name: "Calculators", url: "/calculators" }]} />
          </div>
        </div>

        <section className="relative py-10 sm:py-14 border-b bg-[#09152B] overflow-hidden">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${heroBg})` }} />
          <div className="absolute inset-0 bg-gradient-to-br from-[#09152B]/95 via-[#09152B]/92 to-[#09152B]/88" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
                <Calculator className="w-3 h-3 mr-1" />
                {allCalculators.length}+ Professional Tools
              </Badge>
              <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3">
                Laundromat Calculator Suite
              </h1>
              <p className="text-base sm:text-lg text-white/60 max-w-2xl mx-auto mb-4">
                Not sure where to start? Pick your situation below, or search for a specific tool.
                Every calculator explains what it does and what numbers you'll need.
              </p>
              <div className="mb-6">
                <SocialShare
                  url="/calculators"
                  title="Laundromat Calculator Suite"
                  description="80+ professional laundromat calculators for valuation, ROI, TPD, utilities, and more."
                  buttonVariant="outline"
                  buttonSize="sm"
                  className="border-white/30 text-white"
                />
              </div>

              {/* Trust bar */}
              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mb-8 text-white/50 text-sm">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#C8A661]" />
                  Benchmarked against owners
                </span>
                <span className="hidden sm:block text-white/20">|</span>
                <span className="flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-[#C8A661]" />
                  Built by Nick Kremers, 3rd-gen operator
                </span>
                <span className="hidden sm:block text-white/20">|</span>
                <span className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#C8A661]" />
                  Industry-verified methodology
                </span>
              </div>
              
              <div className="relative max-w-md mx-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <Input
                  type="text"
                  placeholder="Search calculators... (e.g. 'valuation', 'utility', 'ROI')"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); if (e.target.value) setActiveGoal(null); }}
                  className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-white/40"
                  data-testid="input-search-calculators"
                />
              </div>
            </div>
          </div>
        </section>

        {searchQuery.trim() && (
          <section className="py-8">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <p className="text-sm text-muted-foreground mb-6">
                {filteredCalculators.length} result{filteredCalculators.length !== 1 ? 's' : ''} for "{searchQuery}"
              </p>
              {filteredCalculators.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredCalculators.map(calc => (
                    <CalculatorCard key={calc.id} calc={calc} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Calculator className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">No calculators match that search. Try a different term.</p>
                </div>
              )}
            </div>
          </section>
        )}

        {!searchQuery.trim() && (
          <>
            <section className="py-10 border-b">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-8">
                  <h2 className="text-2xl font-bold mb-2">Where Are You in Your Journey?</h2>
                  <p className="text-muted-foreground">Pick your situation and we'll show you the tools to start with, in order.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {STARTER_PATHS.map((path) => {
                    const PathIcon = path.icon;
                    return (
                      <Card key={path.id} className="border-border/60" data-testid={`card-path-${path.id}`}>
                        <CardHeader className="pb-3">
                          <div className="flex items-center gap-3 mb-1">
                            <div className="p-2 rounded-lg bg-[#C8A661]/10">
                              <PathIcon className="w-5 h-5 text-[#C8A661]" />
                            </div>
                            <div>
                              <CardTitle className="text-base">{path.persona}</CardTitle>
                              <p className="text-sm text-[#C8A661] font-medium">{path.question}</p>
                            </div>
                          </div>
                          <CardDescription className="text-sm">
                            {path.description}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="space-y-2">
                            {path.steps.map((step, i) => (
                              <Link key={step.id} href={step.href}>
                                <div className="flex items-center gap-3 px-3 py-2.5 rounded-md bg-muted/50 hover-elevate cursor-pointer group" data-testid={`link-step-${path.id}-${step.id}`}>
                                  <span className="w-6 h-6 rounded-full bg-[#C8A661]/20 text-[#C8A661] text-xs font-bold flex items-center justify-center flex-shrink-0">
                                    {i + 1}
                                  </span>
                                  <span className="text-sm font-medium flex-1">{step.label}</span>
                                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                                </div>
                              </Link>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="py-10">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-8">
                  <h2 className="text-2xl font-bold mb-2">All Tools by Goal</h2>
                  <p className="text-muted-foreground">Browse all {allCalculators.length} tools organized by what you're trying to accomplish.</p>
                </div>

                <div className="flex flex-wrap justify-center gap-2 mb-8">
                  <Button
                    variant={activeGoal === null ? "default" : "outline"}
                    size="sm"
                    onClick={() => setActiveGoal(null)}
                    data-testid="button-goal-all"
                  >
                    All Tools
                  </Button>
                  {GOAL_CATEGORIES.map(cat => (
                    <Button
                      key={cat.id}
                      variant={activeGoal === cat.id ? "default" : "outline"}
                      size="sm"
                      className="gap-1.5"
                      onClick={() => setActiveGoal(cat.id)}
                      data-testid={`button-goal-${cat.id}`}
                    >
                      <cat.icon className="w-3.5 h-3.5" />
                      {cat.goal}
                    </Button>
                  ))}
                </div>

                <div className="space-y-12">
                  {GOAL_CATEGORIES
                    .filter(cat => activeGoal === null || activeGoal === cat.id)
                    .map(category => {
                      const isExpanded = expandedCategories.has(category.id) || activeGoal === category.id;
                      const featured = category.calculators.filter(c => c.featured);
                      const rest = category.calculators.filter(c => !c.featured);
                      const visible = isExpanded ? category.calculators : (featured.length > 0 ? featured : category.calculators.slice(0, 3));
                      return (
                        <div key={category.id} id={category.id}>
                          <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 rounded-lg bg-[#C8A661]/10">
                              <category.icon className="w-5 h-5 text-[#C8A661]" />
                            </div>
                            <div>
                              <h3 className="text-xl font-bold">{category.goal}</h3>
                              <p className="text-sm text-muted-foreground">{category.subtitle}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                            {visible.map(calc => (
                              <CalculatorCard key={calc.id} calc={{ ...calc, goal: category.goal, goalId: category.id }} />
                            ))}
                          </div>
                          {rest.length > 0 && !isExpanded && (
                            <div className="mt-4 text-center">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => toggleCategory(category.id)}
                                data-testid={`button-expand-${category.id}`}
                              >
                                + {rest.length} more tool{rest.length !== 1 ? "s" : ""} in this category
                              </Button>
                            </div>
                          )}
                          {rest.length > 0 && isExpanded && activeGoal !== category.id && (
                            <div className="mt-4 text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleCategory(category.id)}
                                data-testid={`button-collapse-${category.id}`}
                              >
                                Show fewer
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            </section>
          </>
        )}

        {!canAccessTier("pro") && !searchQuery.trim() && (
          <section className="py-10 bg-muted/30 border-t">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
              <Crown className="w-10 h-10 text-[#C8A661] mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-3">Unlock All Calculators</h2>
              <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
                Free tools cover the basics. Upgrade to Pro or Business for advanced analysis, 
                AI-powered insights, and multi-scenario modeling.
              </p>
              <Link href="/pricing">
                <Button size="lg" className="gap-2 bg-[#C8A661] text-[#0A1628]">
                  View Pricing
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </section>
        )}

        {!searchQuery.trim() && (
          <section className="py-10 border-t">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <FAQSection 
                faqs={calculatorFaqs}
                title="Calculator FAQs"
                subtitle="Common questions about our laundromat calculators"
              />
            </div>
          </section>
        )}

        <EcosystemCTA context="cleanbi" title="Beyond the Numbers" subtitle="Score locations, find equipment, get funding, browse listings — turn calculations into action." />
      </div>
    </>
  );
}
