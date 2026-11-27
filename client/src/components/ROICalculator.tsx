import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { 
  DollarSign, TrendingUp, Calculator, CheckCircle, ArrowRight,
  Zap, Crown, Target, Clock, FileText, Map
} from "lucide-react";
import { Link } from "wouter";

interface ROIMetric {
  label: string;
  withoutPro: string;
  withPro: string;
  savings: string;
  icon: typeof DollarSign;
}

export function MembershipROICalculator() {
  const [dealsPerYear, setDealsPerYear] = useState(2);
  const [avgDealSize, setAvgDealSize] = useState(300000);
  const [hoursOnDueDiligence, setHoursOnDueDiligence] = useState(40);

  const calculations = useMemo(() => {
    const proFee = 199 * 12; // Annual Pro cost
    
    // Time savings
    const hourlyRate = 150; // Consultant equivalent
    const timeSavedPerDeal = hoursOnDueDiligence * 0.6; // 60% time savings
    const totalTimeSavings = timeSavedPerDeal * dealsPerYear * hourlyRate;
    
    // Bad deal avoidance
    const badDealRisk = 0.15; // 15% of deals are bad without proper analysis
    const avgBadDealLoss = avgDealSize * 0.3; // 30% loss on bad deals
    const badDealSavings = dealsPerYear * badDealRisk * avgBadDealLoss;
    
    // Negotiation leverage
    const negotiationSavings = avgDealSize * 0.02 * dealsPerYear; // 2% better negotiation
    
    // Service call savings
    const serviceCallSavings = 800; // Annual savings from Service Guy AI
    
    const totalSavings = totalTimeSavings + badDealSavings + negotiationSavings + serviceCallSavings;
    const roi = ((totalSavings - proFee) / proFee * 100).toFixed(0);
    
    return {
      proFee,
      totalTimeSavings: Math.round(totalTimeSavings),
      badDealSavings: Math.round(badDealSavings),
      negotiationSavings: Math.round(negotiationSavings),
      serviceCallSavings,
      totalSavings: Math.round(totalSavings),
      roi: parseInt(roi),
      monthlyValue: Math.round(totalSavings / 12)
    };
  }, [dealsPerYear, avgDealSize, hoursOnDueDiligence]);

  return (
    <Card className="border-[#C8A661]/20" data-testid="roi-calculator">
      <CardHeader>
        <div className="flex items-center gap-2 mb-2">
          <div className="p-2 rounded-lg bg-[#C8A661]/10">
            <Calculator className="w-5 h-5 text-[#C8A661]" />
          </div>
          <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">
            ROI Calculator
          </Badge>
        </div>
        <CardTitle className="text-xl">Calculate Your Pro Membership Value</CardTitle>
        <CardDescription>
          See exactly how much you'll save with WashBizHub Pro
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div>
            <div className="flex justify-between mb-2">
              <Label>Deals analyzed per year</Label>
              <span className="text-sm font-semibold text-[#C8A661]">{dealsPerYear}</span>
            </div>
            <Slider
              value={[dealsPerYear]}
              onValueChange={([v]) => setDealsPerYear(v)}
              min={1}
              max={12}
              step={1}
              className="w-full"
              data-testid="slider-deals"
            />
          </div>

          <div>
            <div className="flex justify-between mb-2">
              <Label>Average deal size</Label>
              <span className="text-sm font-semibold text-[#C8A661]">${avgDealSize.toLocaleString()}</span>
            </div>
            <Slider
              value={[avgDealSize]}
              onValueChange={([v]) => setAvgDealSize(v)}
              min={100000}
              max={2000000}
              step={50000}
              className="w-full"
              data-testid="slider-deal-size"
            />
          </div>

          <div>
            <div className="flex justify-between mb-2">
              <Label>Hours spent on due diligence (per deal)</Label>
              <span className="text-sm font-semibold text-[#C8A661]">{hoursOnDueDiligence}h</span>
            </div>
            <Slider
              value={[hoursOnDueDiligence]}
              onValueChange={([v]) => setHoursOnDueDiligence(v)}
              min={10}
              max={100}
              step={5}
              className="w-full"
              data-testid="slider-hours"
            />
          </div>
        </div>

        <div className="pt-4 border-t space-y-3">
          <h4 className="font-semibold text-sm text-muted-foreground">Annual Savings Breakdown</h4>
          
          <div className="grid gap-2">
            <div className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-500" />
                <span className="text-sm">Time savings</span>
              </div>
              <span className="font-semibold text-green-600">+${calculations.totalTimeSavings.toLocaleString()}</span>
            </div>
            
            <div className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-purple-500" />
                <span className="text-sm">Bad deal avoidance</span>
              </div>
              <span className="font-semibold text-green-600">+${calculations.badDealSavings.toLocaleString()}</span>
            </div>
            
            <div className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#C8A661]" />
                <span className="text-sm">Negotiation leverage</span>
              </div>
              <span className="font-semibold text-green-600">+${calculations.negotiationSavings.toLocaleString()}</span>
            </div>
            
            <div className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#C8A661]" />
                <span className="text-sm">Service Guy AI savings</span>
              </div>
              <span className="font-semibold text-green-600">+${calculations.serviceCallSavings.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-gradient-to-br from-[#C8A661]/10 to-[#C8A661]/5 border border-[#C8A661]/20">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Pro membership cost</p>
              <p className="text-lg font-semibold">$948/year</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Your annual savings</p>
              <p className="text-2xl font-bold text-green-600">${calculations.totalSavings.toLocaleString()}</p>
            </div>
          </div>
          
          <div className="flex items-center justify-center gap-4 py-3 border-t border-[#C8A661]/20">
            <div className="text-center">
              <p className="text-3xl font-bold text-[#C8A661]">{calculations.roi}%</p>
              <p className="text-xs text-muted-foreground">Annual ROI</p>
            </div>
            <div className="w-px h-10 bg-[#C8A661]/20" />
            <div className="text-center">
              <p className="text-3xl font-bold text-[#C8A661]">${calculations.monthlyValue}</p>
              <p className="text-xs text-muted-foreground">Monthly value</p>
            </div>
          </div>
        </div>

        <Link href="/pricing">
          <Button className="w-full gap-2 bg-[#C8A661] text-[#0A1628]" size="lg" data-testid="button-start-saving">
            <Crown className="w-4 h-4" />
            Start Saving Today
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
        <p className="text-xs text-center text-muted-foreground">
          30-day money-back guarantee · Cancel anytime
        </p>
      </CardContent>
    </Card>
  );
}

export function ValueComparisonTable() {
  const features: ROIMetric[] = [
    {
      label: "Location Analysis",
      withoutPro: "Manual research (20+ hours)",
      withPro: "CLEANBI instant scoring",
      savings: "20+ hours saved",
      icon: Map
    },
    {
      label: "Financial Modeling",
      withoutPro: "Spreadsheets ($2,000+ consultant)",
      withPro: "80+ calculators included",
      savings: "$2,000+ saved",
      icon: Calculator
    },
    {
      label: "SBA Preparation",
      withoutPro: "Guesswork (45% rejection rate)",
      withPro: "Readiness checker + checklists",
      savings: "50% faster approval",
      icon: FileText
    },
    {
      label: "Equipment Repairs",
      withoutPro: "$400+ service calls",
      withPro: "Service Guy AI diagnostics",
      savings: "$400+ per call",
      icon: Zap
    }
  ];

  return (
    <Card className="border-[#C8A661]/20" data-testid="value-comparison">
      <CardHeader>
        <CardTitle className="text-lg">Pro vs. Doing It Yourself</CardTitle>
        <CardDescription>See how much time and money you save</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {features.map((f, i) => (
            <div key={i} className="p-3 rounded-lg border">
              <div className="flex items-center gap-2 mb-2">
                <f.icon className="w-4 h-4 text-[#C8A661]" />
                <span className="font-semibold text-sm">{f.label}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-2 rounded bg-red-500/5 border border-red-500/20">
                  <p className="text-xs text-muted-foreground mb-1">Without Pro</p>
                  <p className="text-red-600">{f.withoutPro}</p>
                </div>
                <div className="p-2 rounded bg-green-500/5 border border-green-500/20">
                  <p className="text-xs text-muted-foreground mb-1">With Pro</p>
                  <p className="text-green-600">{f.withPro}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 mt-2 text-green-600">
                <CheckCircle className="w-3.5 h-3.5" />
                <span className="text-xs font-medium">{f.savings}</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function QuickROISummary() {
  return (
    <div className="p-4 rounded-xl bg-gradient-to-r from-[#0A1628] to-[#0A1628]/90 text-white" data-testid="quick-roi-summary">
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 rounded-lg bg-[#C8A661]/20">
          <TrendingUp className="w-5 h-5 text-[#C8A661]" />
        </div>
        <div>
          <p className="font-semibold">Average Pro Member ROI</p>
          <p className="text-sm text-gray-400">Based on member survey data</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-2xl font-bold text-[#C8A661]">47x</p>
          <p className="text-xs text-gray-400">ROI on membership</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-[#C8A661]">$37K</p>
          <p className="text-xs text-gray-400">Avg annual savings</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-[#C8A661]">60%</p>
          <p className="text-xs text-gray-400">Time saved</p>
        </div>
      </div>
    </div>
  );
}
