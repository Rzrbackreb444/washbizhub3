import { useState, useMemo } from "react";
import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useAuth } from "@/hooks/useAuth";
import { useSubscription } from "@/hooks/useSubscription";
import {
  DollarSign, TrendingUp, AlertTriangle, CheckCircle2, Lock,
  Crown, ArrowRight, ShieldAlert, Lightbulb, Target,
  Calculator, BarChart3, Sparkles, Info, Scale,
  Building2, Truck, ShoppingBag, Coffee, Globe, Users,
  Clock, ChevronDown, ChevronUp
} from "lucide-react";

interface PotentialService {
  id: string;
  name: string;
  description: string;
  icon: any;
  enabled: boolean;
  monthlyRevenueEstimate: { low: number; mid: number; high: number };
  rampUpMonths: number;
  startupCost: { low: number; high: number };
  riskLevel: "low" | "medium" | "high";
  notes: string;
}

const DEFAULT_SERVICES: PotentialService[] = [
  {
    id: "wdf",
    name: "Wash-Dry-Fold (Drop-off)",
    description: "In-store drop-off laundry service charged per pound",
    icon: ShoppingBag,
    enabled: false,
    monthlyRevenueEstimate: { low: 2000, mid: 4000, high: 8000 },
    rampUpMonths: 6,
    startupCost: { low: 2000, high: 8000 },
    riskLevel: "low",
    notes: "Requires counter space, scale, staff training. Industry avg: $1.50-2.50/lb. Typically 15-30% of total revenue at mature stores."
  },
  {
    id: "pud",
    name: "Pickup & Delivery (PUD/Route)",
    description: "Mobile laundry service with pickup and delivery routes",
    icon: Truck,
    enabled: false,
    monthlyRevenueEstimate: { low: 3000, mid: 6000, high: 15000 },
    rampUpMonths: 9,
    startupCost: { low: 5000, high: 20000 },
    riskLevel: "medium",
    notes: "Requires vehicle, driver, route software, marketing. Higher margins but higher labor cost. Growing 25%+ YoY in the industry."
  },
  {
    id: "commercial",
    name: "Commercial Accounts",
    description: "B2B laundry contracts with hotels, restaurants, gyms, salons",
    icon: Building2,
    enabled: false,
    monthlyRevenueEstimate: { low: 2000, mid: 5000, high: 12000 },
    rampUpMonths: 6,
    startupCost: { low: 1000, high: 5000 },
    riskLevel: "medium",
    notes: "Requires dedicated equipment capacity, business development, reliable turnaround. Contracts provide recurring revenue stability."
  },
  {
    id: "vending",
    name: "Vending & Ancillary",
    description: "Snack/drink vending, soap dispensers, ATM, arcade games",
    icon: Coffee,
    enabled: false,
    monthlyRevenueEstimate: { low: 300, mid: 800, high: 2000 },
    rampUpMonths: 1,
    startupCost: { low: 1000, high: 5000 },
    riskLevel: "low",
    notes: "Low effort, passive income. Soap vending alone can generate $200-500/mo. Vending machines can be placed on revenue share (no upfront cost)."
  },
  {
    id: "website",
    name: "Website & Online Presence",
    description: "Professional website, Google Business Profile, online booking",
    icon: Globe,
    enabled: false,
    monthlyRevenueEstimate: { low: 500, mid: 1500, high: 3000 },
    rampUpMonths: 3,
    startupCost: { low: 500, high: 3000 },
    riskLevel: "low",
    notes: "Drives foot traffic, enables online booking for WDF/PUD, improves Google ranking. Most laundromats still lack a proper website."
  },
  {
    id: "loyalty",
    name: "Loyalty & Card Payment System",
    description: "App-based payments, loyalty rewards, customer retention",
    icon: Users,
    enabled: false,
    monthlyRevenueEstimate: { low: 500, mid: 1200, high: 2500 },
    rampUpMonths: 3,
    startupCost: { low: 3000, high: 15000 },
    riskLevel: "low",
    notes: "Card/app systems increase spend 15-25% per visit. Loyalty programs improve retention. Data enables targeted marketing."
  },
];

function formatCurrency(value: number): string {
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
  return `$${value.toLocaleString()}`;
}

function formatCurrencyFull(value: number): string {
  return `$${value.toLocaleString()}`;
}

function getRiskColor(risk: string) {
  switch (risk) {
    case "low": return "text-[#22C55E]";
    case "medium": return "text-[#C8A661]";
    case "high": return "text-red-500";
    default: return "text-muted-foreground";
  }
}

function getRiskBadge(risk: string) {
  switch (risk) {
    case "low": return <Badge variant="outline" className="border-[#22C55E] text-[#22C55E]">Low Risk</Badge>;
    case "medium": return <Badge variant="outline" className="border-[#C8A661] text-[#C8A661]">Medium Risk</Badge>;
    case "high": return <Badge variant="outline" className="border-red-500 text-red-500">High Risk</Badge>;
    default: return null;
  }
}

export default function PotentialValueCalculator() {
  const { user } = useAuth();
  const { isPremium } = useSubscription();
  const isPro = isPremium || (user as any)?.subscriptionTier === "pro" || (user as any)?.subscriptionTier === "business" || (user as any)?.subscriptionTier === "enterprise";

  const [askingPrice, setAskingPrice] = useState<string>("");
  const [currentRevenue, setCurrentRevenue] = useState<string>("");
  const [currentExpenses, setCurrentExpenses] = useState<string>("");
  const [machineCount, setMachineCount] = useState<string>("");
  const [sqft, setSqft] = useState<string>("");
  const [turnsPerDay, setTurnsPerDay] = useState<string>("3.5");
  const [marketMultiple, setMarketMultiple] = useState<number>(2.8);
  const [services, setServices] = useState<PotentialService[]>(DEFAULT_SERVICES);
  const [showDetails, setShowDetails] = useState<Record<string, boolean>>({});
  const [calculated, setCalculated] = useState(false);

  const toggleService = (id: string) => {
    setServices(prev => prev.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s));
  };

  const toggleDetails = (id: string) => {
    setShowDetails(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const analysis = useMemo(() => {
    const asking = parseFloat(askingPrice) || 0;
    const revenue = parseFloat(currentRevenue) || 0;
    const expenses = parseFloat(currentExpenses) || 0;
    const noi = revenue - expenses;
    const enabledServices = services.filter(s => s.enabled);
    const totalPotentialMonthlyLow = enabledServices.reduce((sum, s) => sum + s.monthlyRevenueEstimate.low, 0);
    const totalPotentialMonthlyMid = enabledServices.reduce((sum, s) => sum + s.monthlyRevenueEstimate.mid, 0);
    const totalPotentialMonthlyHigh = enabledServices.reduce((sum, s) => sum + s.monthlyRevenueEstimate.high, 0);
    const totalStartupCostLow = enabledServices.reduce((sum, s) => sum + s.startupCost.low, 0);
    const totalStartupCostHigh = enabledServices.reduce((sum, s) => sum + s.startupCost.high, 0);
    const maxRampUp = enabledServices.length > 0 ? Math.max(...enabledServices.map(s => s.rampUpMonths)) : 0;
    const actualValueBasedOnRevenue = revenue * marketMultiple;
    const potentialAnnualRevenueMid = totalPotentialMonthlyMid * 12;
    const potentialTotalRevenue = revenue + potentialAnnualRevenueMid;
    const potentialValueFull = potentialTotalRevenue * marketMultiple;
    const potentialPremium = asking > 0 ? asking - actualValueBasedOnRevenue : 0;
    const potentialPremiumPercent = actualValueBasedOnRevenue > 0 ? (potentialPremium / actualValueBasedOnRevenue) * 100 : 0;
    const gapFairValue = potentialValueFull - asking;

    let verdict: { label: string; color: string; icon: any; explanation: string } = {
      label: "Enter details above",
      color: "text-muted-foreground",
      icon: Calculator,
      explanation: "Fill in the asking price and revenue to see the analysis."
    };

    if (asking > 0 && revenue > 0) {
      if (potentialPremiumPercent <= 0) {
        verdict = {
          label: "Priced at or Below Actual Value",
          color: "text-[#22C55E]",
          icon: CheckCircle2,
          explanation: "The asking price appears fair based on current revenue alone. Any potential upside is bonus value for the buyer."
        };
      } else if (potentialPremiumPercent <= 15) {
        verdict = {
          label: "Small Potential Premium (Reasonable)",
          color: "text-[#22C55E]",
          icon: CheckCircle2,
          explanation: "The seller is asking a small premium for potential. This is common and reasonable if the location supports the planned services."
        };
      } else if (potentialPremiumPercent <= 30) {
        verdict = {
          label: "Moderate Potential Premium",
          color: "text-[#C8A661]",
          icon: AlertTriangle,
          explanation: "The seller is pricing in significant unrealized potential. Negotiate based on actuals and make the seller prove the potential with market data."
        };
      } else if (potentialPremiumPercent <= 50) {
        verdict = {
          label: "Heavy Potential Premium",
          color: "text-[#C8A661]",
          icon: ShieldAlert,
          explanation: "You're paying a substantial premium for things that don't exist yet. The seller is asking YOU to pay for YOUR future work. Negotiate hard or walk away."
        };
      } else {
        verdict = {
          label: "Overpriced Based on Potential",
          color: "text-red-500",
          icon: ShieldAlert,
          explanation: "The asking price is dominated by potential, not actuals. This is a major red flag. The buyer takes all the risk while the seller captures the upside."
        };
      }
    }

    return {
      asking,
      revenue,
      noi,
      actualValueBasedOnRevenue,
      enabledServices,
      totalPotentialMonthlyLow,
      totalPotentialMonthlyMid,
      totalPotentialMonthlyHigh,
      potentialAnnualRevenueMid,
      potentialTotalRevenue,
      potentialValueFull,
      potentialPremium,
      potentialPremiumPercent,
      gapFairValue,
      totalStartupCostLow,
      totalStartupCostHigh,
      maxRampUp,
      verdict,
    };
  }, [askingPrice, currentRevenue, currentExpenses, services, marketMultiple]);

  const handleCalculate = () => {
    setCalculated(true);
  };

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Potential vs Actual Value Calculator",
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "Web Browser",
    "description": "Calculate how much of a laundromat's asking price is based on potential vs actual revenue. Avoid overpaying for unrealized value when buying a laundromat.",
    "url": "https://washbizhub.com/potential-value-calculator",
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
    "author": { "@type": "Organization", "name": "WashBizHub", "url": "https://washbizhub.com" }
  };

  return (
    <>
      <SEO
        title="Potential vs Actual Value Calculator"
        description="See how much of a laundromat's asking price is based on potential vs actual revenue. Avoid overpaying by separating real earnings from seller projections."
        canonicalUrl="/potential-value-calculator"
        canonical="/potential-value-calculator"
        keywords={["laundromat potential value", "laundromat valuation calculator", "potential vs actual value laundromat", "buying a laundromat", "laundromat asking price analysis", "wash dry fold revenue potential", "laundromat due diligence"]}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />

      <div className="min-h-screen bg-background">
        <div className="bg-gradient-to-b from-[#0A1628] to-[#0A1628]/95 text-white py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <Breadcrumb items={[
              { label: "Calculators", href: "/calculators" },
              { label: "Potential vs Actual Value" }
            ]} />
            <div className="mt-6">
              <Badge className="bg-[#C8A661] text-[#0A1628] mb-4">
                <Scale className="w-3 h-3 mr-1" />
                Buyer Protection Tool
              </Badge>
              <h1 className="text-3xl md:text-4xl font-bold mb-4">
                Potential vs Actual Value Calculator
              </h1>
              <p className="text-lg text-gray-300 max-w-3xl">
                Is the seller charging you for work <em>you</em> haven't done yet? Toggle on the services 
                they claim have "potential" and see exactly how much of the asking price is based on 
                what the business actually does vs what it <em>could</em> do.
              </p>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Card data-testid="card-inputs">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calculator className="w-5 h-5 text-[#C8A661]" />
                    Deal Details
                  </CardTitle>
                  <CardDescription>Enter the numbers from the listing or seller</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="asking-price">Asking Price</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="asking-price"
                          type="number"
                          placeholder="680,000"
                          value={askingPrice}
                          onChange={e => setAskingPrice(e.target.value)}
                          className="pl-9"
                          data-testid="input-asking-price"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="current-revenue">Current Annual Revenue</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="current-revenue"
                          type="number"
                          placeholder="360,000"
                          value={currentRevenue}
                          onChange={e => setCurrentRevenue(e.target.value)}
                          className="pl-9"
                          data-testid="input-current-revenue"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="current-expenses">Annual Operating Expenses</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="current-expenses"
                          type="number"
                          placeholder="180,000"
                          value={currentExpenses}
                          onChange={e => setCurrentExpenses(e.target.value)}
                          className="pl-9"
                          data-testid="input-current-expenses"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="machine-count">Total Machines</Label>
                      <Input
                        id="machine-count"
                        type="number"
                        placeholder="46"
                        value={machineCount}
                        onChange={e => setMachineCount(e.target.value)}
                        data-testid="input-machine-count"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Market Revenue Multiple: {marketMultiple}x</Label>
                    <Slider
                      value={[marketMultiple]}
                      onValueChange={([v]) => setMarketMultiple(v)}
                      min={1.5}
                      max={5}
                      step={0.1}
                      data-testid="slider-multiple"
                    />
                    <p className="text-xs text-muted-foreground">
                      Industry avg: 2.5-3.5x for self-service, 3-4.5x with WDF/PUD. Adjust based on your market.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-potential-services">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-[#C8A661]" />
                    What "Potential" Is the Seller Counting?
                  </CardTitle>
                  <CardDescription>
                    Toggle on any services the seller says have "potential" but aren't currently operating
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {services.map(service => {
                    const Icon = service.icon;
                    return (
                      <div key={service.id} className="space-y-2">
                        <div
                          className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                            service.enabled ? "border-[#C8A661]/40 bg-[#C8A661]/5" : "border-border"
                          }`}
                          data-testid={`service-toggle-${service.id}`}
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <Icon className={`w-5 h-5 flex-shrink-0 ${service.enabled ? "text-[#C8A661]" : "text-muted-foreground"}`} />
                            <div className="min-w-0">
                              <div className="font-medium text-sm">{service.name}</div>
                              <div className="text-xs text-muted-foreground truncate">{service.description}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 flex-shrink-0">
                            {service.enabled && (
                              <span className="text-sm font-medium text-[#C8A661] hidden sm:inline">
                                +{formatCurrency(service.monthlyRevenueEstimate.mid)}/mo
                              </span>
                            )}
                            <Switch
                              checked={service.enabled}
                              onCheckedChange={() => toggleService(service.id)}
                              data-testid={`switch-${service.id}`}
                            />
                            <Button
                              variant="ghost"
                              size="icon" aria-label="Collapse"
                              onClick={() => toggleDetails(service.id)}
                              data-testid={`button-details-${service.id}`}
                            >
                              {showDetails[service.id] ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </Button>
                          </div>
                        </div>

                        {showDetails[service.id] && (
                          <div className="ml-8 p-3 rounded-lg bg-muted/50 text-sm space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-muted-foreground">Monthly Revenue Range:</span>
                              <span className="font-medium">
                                {formatCurrency(service.monthlyRevenueEstimate.low)} - {formatCurrency(service.monthlyRevenueEstimate.high)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-muted-foreground">Startup Cost:</span>
                              <span className="font-medium">
                                {formatCurrency(service.startupCost.low)} - {formatCurrency(service.startupCost.high)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-muted-foreground">Ramp-up Time:</span>
                              <span className="font-medium">{service.rampUpMonths} months</span>
                            </div>
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-muted-foreground">Risk Level:</span>
                              {getRiskBadge(service.riskLevel)}
                            </div>
                            <p className="text-xs text-muted-foreground pt-1 border-t">{service.notes}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
                <CardFooter>
                  <Button
                    onClick={handleCalculate}
                    className="w-full bg-[#C8A661] text-[#0A1628] font-semibold"
                    disabled={!askingPrice || !currentRevenue}
                    data-testid="button-calculate"
                  >
                    <Calculator className="w-4 h-4 mr-2" />
                    Analyze This Deal
                  </Button>
                </CardFooter>
              </Card>
            </div>

            <div className="space-y-6">
              {calculated && analysis.asking > 0 && analysis.revenue > 0 ? (
                <>
                  <Card className="border-2 border-[#C8A661]/30" data-testid="card-verdict">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <analysis.verdict.icon className={`w-5 h-5 ${analysis.verdict.color}`} />
                        Verdict
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className={`text-lg font-bold ${analysis.verdict.color}`} data-testid="text-verdict">
                        {analysis.verdict.label}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {analysis.verdict.explanation}
                      </p>
                    </CardContent>
                  </Card>

                  <Card data-testid="card-breakdown">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">Value Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Asking Price</span>
                          <span className="font-bold">{formatCurrencyFull(analysis.asking)}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Value Based on Actuals ({marketMultiple}x)</span>
                          <span className="font-medium text-[#22C55E]">{formatCurrencyFull(analysis.actualValueBasedOnRevenue)}</span>
                        </div>
                        <div className="h-px bg-border my-2" />
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground font-medium">Premium for "Potential"</span>
                          <span className={`font-bold ${analysis.potentialPremium > 0 ? "text-red-500" : "text-[#22C55E]"}`} data-testid="text-premium">
                            {analysis.potentialPremium > 0 ? "+" : ""}{formatCurrencyFull(analysis.potentialPremium)}
                          </span>
                        </div>
                        {analysis.potentialPremiumPercent > 0 && (
                          <div className="text-right">
                            <Badge variant="outline" className={analysis.potentialPremiumPercent > 30 ? "border-red-500 text-red-500" : analysis.potentialPremiumPercent > 15 ? "border-[#C8A661] text-[#C8A661]" : "border-[#22C55E] text-[#22C55E]"}>
                              {analysis.potentialPremiumPercent.toFixed(0)}% potential premium
                            </Badge>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Current NOI</span>
                          <span className="font-medium">{formatCurrencyFull(analysis.noi)}/yr</span>
                        </div>
                        {analysis.enabledServices.length > 0 && (
                          <>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Potential Additional Revenue</span>
                              <span className="font-medium text-[#C8A661]">+{formatCurrencyFull(analysis.potentialAnnualRevenueMid)}/yr</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Startup Costs</span>
                              <span className="font-medium">{formatCurrency(analysis.totalStartupCostLow)}-{formatCurrency(analysis.totalStartupCostHigh)}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Ramp-up Time</span>
                              <span className="font-medium">{analysis.maxRampUp} months</span>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="w-full bg-muted rounded-full h-3 overflow-hidden mt-3">
                        <div className="h-full flex">
                          <div
                            className="bg-[#22C55E] h-full"
                            style={{ width: `${Math.min((analysis.actualValueBasedOnRevenue / analysis.asking) * 100, 100)}%` }}
                            title="Actual value"
                          />
                          {analysis.potentialPremium > 0 && (
                            <div
                              className="bg-red-400 h-full"
                              style={{ width: `${Math.min((analysis.potentialPremium / analysis.asking) * 100, 100)}%` }}
                              title="Potential premium"
                            />
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full bg-[#22C55E]" />
                          Actual Value
                        </div>
                        {analysis.potentialPremium > 0 && (
                          <div className="flex items-center gap-1">
                            <div className="w-2 h-2 rounded-full bg-red-400" />
                            Potential Premium
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {isPro ? (
                    <>
                      <Card data-testid="card-pro-analysis">
                        <CardHeader className="pb-3">
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-lg">Pro Analysis</CardTitle>
                            <Badge className="bg-[#C8A661] text-[#0A1628]">Pro</Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {analysis.enabledServices.length > 0 ? (
                            <>
                              <div>
                                <h4 className="font-semibold text-sm mb-2 flex items-center gap-1">
                                  <BarChart3 className="w-4 h-4 text-[#C8A661]" />
                                  Revenue Potential by Service
                                </h4>
                                <div className="space-y-2">
                                  {analysis.enabledServices.map(s => {
                                    const Icon = s.icon;
                                    return (
                                      <div key={s.id} className="flex items-center justify-between text-sm p-2 rounded bg-muted/50">
                                        <div className="flex items-center gap-2">
                                          <Icon className="w-4 h-4 text-[#C8A661]" />
                                          <span>{s.name}</span>
                                        </div>
                                        <div className="text-right">
                                          <div className="font-medium">{formatCurrency(s.monthlyRevenueEstimate.mid)}/mo</div>
                                          <div className="text-xs text-muted-foreground">
                                            {formatCurrency(s.monthlyRevenueEstimate.low)}-{formatCurrency(s.monthlyRevenueEstimate.high)}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              <div>
                                <h4 className="font-semibold text-sm mb-2 flex items-center gap-1">
                                  <Clock className="w-4 h-4 text-[#C8A661]" />
                                  Realistic Timeline
                                </h4>
                                <p className="text-sm text-muted-foreground">
                                  It will take approximately <strong>{analysis.maxRampUp} months</strong> to ramp up 
                                  all enabled services to their mid-range revenue estimates. During this time, 
                                  you'll invest <strong>{formatCurrency(analysis.totalStartupCostLow)}-{formatCurrency(analysis.totalStartupCostHigh)}</strong> in startup costs.
                                </p>
                              </div>

                              <div>
                                <h4 className="font-semibold text-sm mb-2 flex items-center gap-1">
                                  <Target className="w-4 h-4 text-[#C8A661]" />
                                  Risk-Adjusted Fair Offer
                                </h4>
                                <p className="text-sm text-muted-foreground mb-2">
                                  Based on actuals only, a fair price is <strong className="text-[#22C55E]">{formatCurrencyFull(analysis.actualValueBasedOnRevenue)}</strong>.
                                  If you agree potential has value, discount it 50-70% for execution risk:
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                  <div className="text-center p-2 rounded bg-muted/50">
                                    <div className="text-xs text-muted-foreground">Conservative</div>
                                    <div className="font-bold text-[#22C55E]">
                                      {formatCurrencyFull(Math.round(analysis.actualValueBasedOnRevenue + (analysis.potentialAnnualRevenueMid * marketMultiple * 0.3)))}
                                    </div>
                                    <div className="text-xs text-muted-foreground">30% potential credit</div>
                                  </div>
                                  <div className="text-center p-2 rounded bg-muted/50">
                                    <div className="text-xs text-muted-foreground">Moderate</div>
                                    <div className="font-bold text-[#C8A661]">
                                      {formatCurrencyFull(Math.round(analysis.actualValueBasedOnRevenue + (analysis.potentialAnnualRevenueMid * marketMultiple * 0.5)))}
                                    </div>
                                    <div className="text-xs text-muted-foreground">50% potential credit</div>
                                  </div>
                                </div>
                              </div>

                              <div>
                                <h4 className="font-semibold text-sm mb-2 flex items-center gap-1">
                                  <Lightbulb className="w-4 h-4 text-[#C8A661]" />
                                  Negotiation Strategy
                                </h4>
                                <ul className="text-sm text-muted-foreground space-y-1">
                                  <li className="flex items-start gap-2">
                                    <span className="text-[#C8A661] mt-0.5">1.</span>
                                    Ask the seller: "If these services are so profitable, why haven't you started them?"
                                  </li>
                                  <li className="flex items-start gap-2">
                                    <span className="text-[#C8A661] mt-0.5">2.</span>
                                    Counter at {formatCurrencyFull(analysis.actualValueBasedOnRevenue)} based on verified actuals only.
                                  </li>
                                  <li className="flex items-start gap-2">
                                    <span className="text-[#C8A661] mt-0.5">3.</span>
                                    Offer an earnout: pay a bonus if revenue hits certain milestones within 12 months post-close.
                                  </li>
                                  <li className="flex items-start gap-2">
                                    <span className="text-[#C8A661] mt-0.5">4.</span>
                                    Request 60-90 day due diligence to verify all revenue claims independently.
                                  </li>
                                </ul>
                              </div>
                            </>
                          ) : (
                            <p className="text-sm text-muted-foreground">
                              Toggle on potential services above to see the detailed Pro analysis with revenue estimates, 
                              risk-adjusted fair offers, and negotiation strategies.
                            </p>
                          )}
                        </CardContent>
                      </Card>
                    </>
                  ) : (
                    <Card className="border-[#C8A661]/30" data-testid="card-pro-gate">
                      <CardContent className="p-6 text-center space-y-4">
                        <div className="bg-[#0A1628] p-3 rounded-lg w-fit mx-auto">
                          <Lock className="w-8 h-8 text-[#C8A661]" />
                        </div>
                        <h3 className="font-bold text-lg">Unlock Pro Analysis</h3>
                        <div className="text-sm text-muted-foreground space-y-1">
                          <p>Revenue estimates per service</p>
                          <p>Risk-adjusted fair offer range</p>
                          <p>Realistic ramp-up timeline</p>
                          <p>Negotiation strategy & talking points</p>
                        </div>
                        <Link href="/pricing">
                          <Button className="w-full bg-[#C8A661] text-[#0A1628] font-semibold" data-testid="button-upgrade-pro">
                            <Crown className="w-4 h-4 mr-2" />
                            Upgrade to Pro — $149/mo
                          </Button>
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          Save $398/year with annual billing
                        </p>
                      </CardContent>
                    </Card>
                  )}

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-4 h-4 text-[#C8A661]" />
                        <h4 className="font-semibold text-sm">Want a full location analysis?</h4>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">
                        Run a CLEANBI report to score the location, competition, demographics, and revenue potential.
                      </p>
                      <Link href="/cleanbi-explorer">
                        <Button variant="outline" className="w-full" data-testid="button-run-cleanbi">
                          <ArrowRight className="w-4 h-4 mr-2" />
                          Run CLEANBI Analysis
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                </>
              ) : (
                <Card className="lg:sticky lg:top-4">
                  <CardContent className="p-6 text-center space-y-3">
                    <div className="bg-[#0A1628] p-3 rounded-lg w-fit mx-auto">
                      <Scale className="w-8 h-8 text-[#C8A661]" />
                    </div>
                    <h3 className="font-bold">How It Works</h3>
                    <ol className="text-sm text-muted-foreground text-left space-y-2">
                      <li className="flex items-start gap-2">
                        <span className="bg-[#C8A661] text-[#0A1628] w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">1</span>
                        Enter the asking price and current revenue
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="bg-[#C8A661] text-[#0A1628] w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">2</span>
                        Toggle on services the seller says have "potential"
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="bg-[#C8A661] text-[#0A1628] w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">3</span>
                        See how much of the price is actual vs potential value
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="bg-[#C8A661] text-[#0A1628] w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">4</span>
                        Get a clear verdict and negotiation guidance
                      </li>
                    </ol>
                    <div className="pt-3 border-t">
                      <p className="text-xs text-muted-foreground italic">
                        "If the potential is so great, why hasn't the seller done it?" — Larry Larsen
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          <section className="mt-16 max-w-3xl mx-auto" data-testid="section-faq">
            <h2 className="text-2xl font-bold text-center mb-8">
              Understanding Potential vs Actual Value
            </h2>
            <div className="space-y-4">
              {[
                {
                  q: "Should I pay for a laundromat's 'potential'?",
                  a: "Generally, no. You should pay for what the business actually does today — verified by tax returns and bank statements. Potential is speculative and carries execution risk. The buyer does the work to realize potential, so the buyer should capture that value, not the seller."
                },
                {
                  q: "How do I know if WDF/PUD potential is realistic?",
                  a: "Look at demographics (renter population, median income), competition (are others already doing WDF/PUD?), and infrastructure (do you have counter space, a vehicle, staff?). A CLEANBI analysis can score the location's suitability for additional services."
                },
                {
                  q: "What if the seller already started WDF but it's small?",
                  a: "If a service exists but isn't at scale, value it at its current proven revenue — not projected growth. A WDF doing $500/month is worth $500/month, not $4,000/month because 'it could get there with marketing.'"
                },
                {
                  q: "What's a fair revenue multiple for a laundromat?",
                  a: "Self-service coin laundromats typically trade at 2.5-3.5x annual gross revenue. Stores with established WDF/PUD can command 3.5-4.5x because those services provide recurring, diversified revenue. Location, lease terms, and equipment age all factor in."
                },
                {
                  q: "How can I use potential in my offer?",
                  a: "Structure an earnout: offer a base price on actuals, plus a performance bonus paid over 12-24 months if revenue hits agreed-upon milestones. This way the seller gets rewarded for real potential while you're protected from overpaying."
                },
              ].map((faq, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-2">{faq.q}</h3>
                    <p className="text-sm text-muted-foreground">{faq.a}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <div className="mt-8 text-center">
            <p className="text-xs text-muted-foreground max-w-2xl mx-auto">
              This calculator provides estimates based on industry averages and should not be used as the sole basis for investment decisions.
              Always conduct independent due diligence, verify all financial claims with tax returns and bank statements, 
              and consult with qualified business brokers, accountants, and attorneys before purchasing any business.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
