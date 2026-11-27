import { useState, useMemo } from "react";
import { CalculatorProGate } from "@/components/CalculatorProGate";
import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import heroBg from "@assets/AdobeStock_507641449_1765330269999.webp";
import { Breadcrumb } from "@/components/Breadcrumb";
import { CalculatorDisclaimer } from "@/components/LegalDisclaimer";
import { EcosystemCTA } from "@/components/EcosystemCTA";
import { ToolFeedbackWidget } from "@/components/ToolFeedbackWidget";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  RefreshCw, DollarSign, Zap, TrendingUp, ArrowRight,
  ExternalLink, BarChart3, Clock, Droplets, Flame,
  Calculator, ChevronRight, CheckCircle2, AlertTriangle,
  ArrowDown, ArrowUp, Minus
} from "lucide-react";

const AFFILIATE_URL = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

interface MachineInputs {
  machineCount: number;
  machineAge: number;
  machineType: "washer" | "dryer";
  currentCapacityLbs: number;
  currentVendPrice: number;
  monthlyUtilityCostPerMachine: number;
  monthlyMaintenanceCostPerMachine: number;
  avgTurnsPerDay: number;
}

interface RetoolInputs extends MachineInputs {
  newBrand: "dexter" | "continental-girbau";
  financingOption: "cash" | "lease" | "sba";
  newMachineCostEach: number;
}

const MACHINE_DEFAULTS: Record<string, Partial<MachineInputs>> = {
  washer: {
    currentCapacityLbs: 30,
    currentVendPrice: 3.50,
    monthlyUtilityCostPerMachine: 85,
    monthlyMaintenanceCostPerMachine: 45,
    avgTurnsPerDay: 4,
  },
  dryer: {
    currentCapacityLbs: 30,
    currentVendPrice: 2.25,
    monthlyUtilityCostPerMachine: 55,
    monthlyMaintenanceCostPerMachine: 30,
    avgTurnsPerDay: 5,
  },
};

const NEW_MACHINE_SPECS: Record<string, Record<string, { utilitySavings: number; capacityBoost: number; vendPremium: number; avgCost: number }>> = {
  dexter: {
    washer: { utilitySavings: 0.30, capacityBoost: 0.15, vendPremium: 0.75, avgCost: 8500 },
    dryer: { utilitySavings: 0.25, capacityBoost: 0.10, vendPremium: 0.50, avgCost: 5500 },
  },
  "continental-girbau": {
    washer: { utilitySavings: 0.28, capacityBoost: 0.12, vendPremium: 0.50, avgCost: 7500 },
    dryer: { utilitySavings: 0.22, capacityBoost: 0.08, vendPremium: 0.25, avgCost: 5000 },
  },
};

const FINANCING_TERMS: Record<string, { interestRate: number; termYears: number; downPaymentPct: number; label: string }> = {
  cash: { interestRate: 0, termYears: 0, downPaymentPct: 1.0, label: "Cash Purchase" },
  lease: { interestRate: 0.08, termYears: 5, downPaymentPct: 0.10, label: "Equipment Lease (5yr)" },
  sba: { interestRate: 0.065, termYears: 10, downPaymentPct: 0.10, label: "SBA 7(a) Loan (10yr)" },
};

function formatCurrency(val: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);
}

function formatCurrencyDetailed(val: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(val);
}

function calculateMonthlyPayment(principal: number, annualRate: number, termYears: number): number {
  if (annualRate === 0 || termYears === 0) return 0;
  const monthlyRate = annualRate / 12;
  const numPayments = termYears * 12;
  return (principal * monthlyRate * Math.pow(1 + monthlyRate, numPayments)) / (Math.pow(1 + monthlyRate, numPayments) - 1);
}

interface CalculationResults {
  totalEquipmentCost: number;
  downPayment: number;
  monthlyFinancingPayment: number;
  annualFinancingCost: number;
  annualUtilitySavings: number;
  annualMaintenanceSavings: number;
  annualRevenueIncrease: number;
  totalAnnualBenefit: number;
  netAnnualBenefit: number;
  paybackPeriodMonths: number;
  fiveYearROI: number;
  fiveYearTotalSavings: number;
  fiveYearTotalCost: number;
  oldAnnualOperatingCost: number;
  newAnnualOperatingCost: number;
  monthlyCashFlowImpact: number;
  oldAnnualRevenue: number;
  newAnnualRevenue: number;
  newVendPrice: number;
}

function computeResults(inputs: RetoolInputs): CalculationResults {
  const specs = NEW_MACHINE_SPECS[inputs.newBrand][inputs.machineType];
  const financing = FINANCING_TERMS[inputs.financingOption];

  const totalEquipmentCost = inputs.machineCount * inputs.newMachineCostEach;
  const downPayment = totalEquipmentCost * financing.downPaymentPct;
  const financed = totalEquipmentCost - downPayment;
  const monthlyFinancingPayment = calculateMonthlyPayment(financed, financing.interestRate, financing.termYears);
  const annualFinancingCost = monthlyFinancingPayment * 12;

  const oldMonthlyUtility = inputs.machineCount * inputs.monthlyUtilityCostPerMachine;
  const newMonthlyUtility = oldMonthlyUtility * (1 - specs.utilitySavings);
  const annualUtilitySavings = (oldMonthlyUtility - newMonthlyUtility) * 12;

  const oldMonthlyMaintenance = inputs.machineCount * inputs.monthlyMaintenanceCostPerMachine;
  const newMonthlyMaintenance = oldMonthlyMaintenance * 0.15;
  const annualMaintenanceSavings = (oldMonthlyMaintenance - newMonthlyMaintenance) * 12;

  const daysPerMonth = 30;
  const oldMonthlyRevenue = inputs.machineCount * inputs.currentVendPrice * inputs.avgTurnsPerDay * daysPerMonth;
  const newVendPrice = inputs.currentVendPrice + specs.vendPremium;
  const newTurns = inputs.avgTurnsPerDay * (1 + specs.capacityBoost * 0.5);
  const newMonthlyRevenue = inputs.machineCount * newVendPrice * newTurns * daysPerMonth;
  const annualRevenueIncrease = (newMonthlyRevenue - oldMonthlyRevenue) * 12;

  const oldAnnualRevenue = oldMonthlyRevenue * 12;
  const newAnnualRevenue = newMonthlyRevenue * 12;

  const totalAnnualBenefit = annualUtilitySavings + annualMaintenanceSavings + annualRevenueIncrease;
  const netAnnualBenefit = totalAnnualBenefit - annualFinancingCost;

  const oldAnnualOperatingCost = (oldMonthlyUtility + oldMonthlyMaintenance) * 12;
  const newAnnualOperatingCost = (newMonthlyUtility + newMonthlyMaintenance) * 12 + annualFinancingCost;

  const effectiveMonthlyGain = totalAnnualBenefit / 12;
  let paybackPeriodMonths: number;
  if (inputs.financingOption === "cash") {
    paybackPeriodMonths = effectiveMonthlyGain > 0 ? totalEquipmentCost / effectiveMonthlyGain : 999;
  } else {
    paybackPeriodMonths = effectiveMonthlyGain > monthlyFinancingPayment
      ? downPayment / (effectiveMonthlyGain - monthlyFinancingPayment)
      : 999;
  }

  const fiveYearTotalSavings = totalAnnualBenefit * 5;
  const totalFinancingPaid = financing.termYears > 0
    ? Math.min(5, financing.termYears) * annualFinancingCost
    : totalEquipmentCost;
  const fiveYearTotalCost = inputs.financingOption === "cash" ? totalEquipmentCost : (downPayment + totalFinancingPaid);
  const fiveYearROI = fiveYearTotalCost > 0 ? ((fiveYearTotalSavings - fiveYearTotalCost) / fiveYearTotalCost) * 100 : 0;

  const monthlyCashFlowImpact = (totalAnnualBenefit - annualFinancingCost) / 12;

  return {
    totalEquipmentCost,
    downPayment,
    monthlyFinancingPayment,
    annualFinancingCost,
    annualUtilitySavings,
    annualMaintenanceSavings,
    annualRevenueIncrease,
    totalAnnualBenefit,
    netAnnualBenefit,
    paybackPeriodMonths,
    fiveYearROI,
    fiveYearTotalSavings,
    fiveYearTotalCost,
    oldAnnualOperatingCost,
    newAnnualOperatingCost,
    monthlyCashFlowImpact,
    oldAnnualRevenue,
    newAnnualRevenue,
    newVendPrice,
  };
}

function ComparisonBar({ label, oldVal, newVal, format = "currency" }: { label: string; oldVal: number; newVal: number; format?: "currency" | "number" }) {
  const max = Math.max(oldVal, newVal, 1);
  const oldPct = (oldVal / max) * 100;
  const newPct = (newVal / max) * 100;
  const diff = newVal - oldVal;
  const isPositive = diff > 0;
  const formatFn = format === "currency" ? formatCurrency : (v: number) => v.toFixed(1);

  return (
    <div className="space-y-2" data-testid={`comparison-${label.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <div className="flex items-center gap-1.5">
          {diff !== 0 && (
            <Badge className={`text-xs ${isPositive ? 'bg-green-500/15 text-green-600 dark:text-green-400' : 'bg-red-500/15 text-red-600 dark:text-red-400'}`}>
              {isPositive ? <ArrowUp className="w-3 h-3 mr-0.5" /> : <ArrowDown className="w-3 h-3 mr-0.5" />}
              {format === "currency" ? formatCurrency(Math.abs(diff)) : Math.abs(diff).toFixed(1)}
            </Badge>
          )}
        </div>
      </div>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground w-10 shrink-0">Old</span>
          <div className="flex-1 h-5 bg-muted/50 rounded-md overflow-hidden">
            <div className="h-full bg-red-400/60 dark:bg-red-500/40 rounded-md transition-all duration-500" style={{ width: `${oldPct}%` }} />
          </div>
          <span className="text-xs font-medium w-20 text-right">{formatFn(oldVal)}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground w-10 shrink-0">New</span>
          <div className="flex-1 h-5 bg-muted/50 rounded-md overflow-hidden">
            <div className="h-full bg-green-400/60 dark:bg-green-500/40 rounded-md transition-all duration-500" style={{ width: `${newPct}%` }} />
          </div>
          <span className="text-xs font-medium w-20 text-right">{formatFn(newVal)}</span>
        </div>
      </div>
    </div>
  );
}

function PaybackChart({ results, financingOption }: { results: CalculationResults; financingOption: string }) {
  const years = [1, 2, 3, 4, 5];
  const monthlyBenefit = results.totalAnnualBenefit / 12;
  const initialOutlay = financingOption === "cash" ? results.totalEquipmentCost : results.downPayment;

  return (
    <div className="space-y-3" data-testid="payback-chart">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-sm font-semibold text-foreground">5-Year Cumulative Cash Flow</span>
        <Badge className="bg-[#C8A661]/15 text-[#C8A661] text-xs">
          Payback: {results.paybackPeriodMonths < 120 ? `${Math.ceil(results.paybackPeriodMonths)} months` : 'N/A'}
        </Badge>
      </div>
      <div className="space-y-1.5">
        {years.map((yr) => {
          const cumBenefit = results.totalAnnualBenefit * yr;
          const cumCost = financingOption === "cash"
            ? results.totalEquipmentCost
            : results.downPayment + results.annualFinancingCost * yr;
          const net = cumBenefit - cumCost;
          const isPositive = net >= 0;
          const maxVal = results.totalAnnualBenefit * 5;
          const pct = Math.min(Math.abs(net) / maxVal * 100, 100);

          return (
            <div key={yr} className="flex items-center gap-2" data-testid={`payback-year-${yr}`}>
              <span className="text-xs text-muted-foreground w-10 shrink-0">Yr {yr}</span>
              <div className="flex-1 h-6 bg-muted/50 rounded-md overflow-hidden relative">
                <div
                  className={`h-full rounded-md transition-all duration-500 ${isPositive ? 'bg-green-500/50' : 'bg-red-500/30'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className={`text-xs font-medium w-20 text-right ${isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                {formatCurrency(net)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RetoolCalculatorInner() {
  const [inputs, setInputs] = useState<RetoolInputs>({
    machineCount: 10,
    machineAge: 12,
    machineType: "washer",
    currentCapacityLbs: 30,
    currentVendPrice: 3.50,
    monthlyUtilityCostPerMachine: 85,
    monthlyMaintenanceCostPerMachine: 45,
    avgTurnsPerDay: 4,
    newBrand: "dexter",
    financingOption: "sba",
    newMachineCostEach: 8500,
  });

  const [showResults, setShowResults] = useState(false);

  const results = useMemo(() => computeResults(inputs), [inputs]);

  const handleMachineTypeChange = (type: string) => {
    const defaults = MACHINE_DEFAULTS[type];
    const specs = NEW_MACHINE_SPECS[inputs.newBrand][type];
    setInputs(prev => ({
      ...prev,
      machineType: type as "washer" | "dryer",
      ...defaults,
      newMachineCostEach: specs.avgCost,
    }));
  };

  const handleBrandChange = (brand: string) => {
    const specs = NEW_MACHINE_SPECS[brand][inputs.machineType];
    setInputs(prev => ({
      ...prev,
      newBrand: brand as "dexter" | "continental-girbau",
      newMachineCostEach: specs.avgCost,
    }));
  };

  return (
    <>
      <SEO
        title="Retool ROI Calculator — Equipment Payback"
        description="Calculate your payback period when replacing old laundromat equipment. See utility savings, revenue gains, and 5-year ROI for new washer and dryer upgrades."
        canonicalUrl="/retool-calculator"
        keywords={[
          "laundromat retool calculator",
          "laundromat equipment upgrade ROI",
          "laundromat equipment payback period",
          "replace laundromat equipment",
          "dexter equipment ROI",
          "continental girbau ROI",
          "laundromat utility savings",
          "commercial laundry equipment upgrade",
          "laundromat retool cost",
          "equipment replacement calculator"
        ]}
        faqs={[
          {
            question: "How long does it take to pay back a laundromat retool?",
            answer: "Most laundromat retool projects pay for themselves within 24 to 48 months through a combination of utility savings (20-30% reduction), reduced maintenance costs (new equipment warranties), and increased revenue from higher vend prices and faster cycle times. SBA financing with 10% down can make the monthly cash flow positive from day one."
          },
          {
            question: "Should I replace all my machines at once or gradually?",
            answer: "A full retool typically delivers better ROI because you negotiate volume pricing on equipment (10-20% savings), reduce installation costs, and create a consistent modern customer experience that justifies higher vend prices across the board. However, phased replacements work well when cash is limited."
          },
          {
            question: "How much do new commercial washers save on utilities?",
            answer: "Modern Dexter and Continental Girbau washers use 25-35% less water and energy than machines from 10+ years ago. High G-force extraction (350-400 G) reduces dryer time by 15-25%, cutting gas costs significantly. A 20-machine retool typically saves $8,000-$15,000 per year in utilities alone."
          },
          {
            question: "What financing options are available for a laundromat retool?",
            answer: "Three main options: Cash purchase (no interest but large upfront cost), equipment leasing (5-year terms, 8-10% rate, 10% down), and SBA 7(a) loans (10-year terms, 6-7% rate, 10% down). SBA loans offer the lowest monthly payments and longest terms, making them the most popular choice for retool projects."
          },
          {
            question: "Can I raise vend prices after upgrading equipment?",
            answer: "Yes. New equipment with card payment capability, faster cycles, and larger capacities justifies $0.50-$1.00 per vend increases. Customers willingly pay more for modern, clean, reliable machines with app-based payment. Card-accepting machines also see 15-20% higher average transaction values versus coin-only."
          }
        ]}
        toolApplication={{
          name: "Retool ROI Calculator",
          description: "Calculate the payback period and ROI when upgrading laundromat equipment. Compare old vs new utility costs, revenue projections, and financing options.",
          applicationCategory: "FinanceApplication",
          isAccessibleForFree: true,
          featureList: [
            "Utility savings projection",
            "Revenue increase estimation",
            "Payback period calculation",
            "5-year ROI projection",
            "Financing comparison (cash, lease, SBA)",
            "Old vs new cost comparison"
          ],
        }}
      />

      <div className="bg-muted/30 border-b">
        <div className="mx-auto max-w-7xl px-6 py-3">
          <Breadcrumb items={[
            { name: "Home", url: "/" },
            { name: "Calculators", url: "/calculators" },
            { name: "Retool ROI Calculator", url: "/retool-calculator" }
          ]} />
        </div>
      </div>

      <div className="relative overflow-hidden border-b mb-8">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${heroBg})` }} />
        <div className="absolute inset-0 bg-gradient-to-br from-[#09152B]/95 via-[#09152B]/92 to-[#184788]/88" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C8A661]/20 border border-[#C8A661]/30 text-[#C8A661] text-xs font-semibold mb-4">
            <RefreshCw className="w-3.5 h-3.5" />
            Equipment Upgrade Analysis
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3" data-testid="text-retool-title">
            Retool ROI Calculator
          </h1>
          <p className="text-lg text-white/70 max-w-2xl mx-auto" data-testid="text-retool-subtitle">
            See exactly how fast new equipment pays for itself through utility savings, lower maintenance, and higher vend prices.
          </p>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4">

        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card data-testid="card-current-equipment">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Current Equipment
                </CardTitle>
                <CardDescription>Your aging machines</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm">Machine Type</Label>
                  <Select value={inputs.machineType} onValueChange={handleMachineTypeChange}>
                    <SelectTrigger data-testid="select-machine-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="washer">Washers</SelectItem>
                      <SelectItem value="dryer">Dryers</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Machines to Replace</Label>
                    <span className="text-sm font-medium text-foreground">{inputs.machineCount}</span>
                  </div>
                  <Slider
                    value={[inputs.machineCount]}
                    onValueChange={([v]) => setInputs(prev => ({ ...prev, machineCount: v }))}
                    min={1}
                    max={40}
                    step={1}
                    data-testid="slider-machine-count"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Machine Age (years)</Label>
                    <span className="text-sm font-medium text-foreground">{inputs.machineAge} yrs</span>
                  </div>
                  <Slider
                    value={[inputs.machineAge]}
                    onValueChange={([v]) => setInputs(prev => ({ ...prev, machineAge: v }))}
                    min={3}
                    max={30}
                    step={1}
                    data-testid="slider-machine-age"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Current Vend Price</Label>
                    <span className="text-sm font-medium text-foreground">{formatCurrencyDetailed(inputs.currentVendPrice)}</span>
                  </div>
                  <Slider
                    value={[inputs.currentVendPrice * 100]}
                    onValueChange={([v]) => setInputs(prev => ({ ...prev, currentVendPrice: v / 100 }))}
                    min={100}
                    max={1000}
                    step={25}
                    data-testid="slider-vend-price"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Avg Turns/Day</Label>
                    <span className="text-sm font-medium text-foreground">{inputs.avgTurnsPerDay}</span>
                  </div>
                  <Slider
                    value={[inputs.avgTurnsPerDay * 10]}
                    onValueChange={([v]) => setInputs(prev => ({ ...prev, avgTurnsPerDay: v / 10 }))}
                    min={10}
                    max={80}
                    step={5}
                    data-testid="slider-turns-per-day"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Monthly Utility Cost / Machine</Label>
                    <span className="text-sm font-medium text-foreground">{formatCurrency(inputs.monthlyUtilityCostPerMachine)}</span>
                  </div>
                  <Slider
                    value={[inputs.monthlyUtilityCostPerMachine]}
                    onValueChange={([v]) => setInputs(prev => ({ ...prev, monthlyUtilityCostPerMachine: v }))}
                    min={20}
                    max={200}
                    step={5}
                    data-testid="slider-utility-cost"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Monthly Maintenance / Machine</Label>
                    <span className="text-sm font-medium text-foreground">{formatCurrency(inputs.monthlyMaintenanceCostPerMachine)}</span>
                  </div>
                  <Slider
                    value={[inputs.monthlyMaintenanceCostPerMachine]}
                    onValueChange={([v]) => setInputs(prev => ({ ...prev, monthlyMaintenanceCostPerMachine: v }))}
                    min={0}
                    max={150}
                    step={5}
                    data-testid="slider-maintenance-cost"
                  />
                </div>
              </CardContent>
            </Card>

            <Card data-testid="card-new-equipment">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Zap className="w-4 h-4 text-green-500" />
                  New Equipment
                </CardTitle>
                <CardDescription>What you're upgrading to</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm">New Brand</Label>
                  <Select value={inputs.newBrand} onValueChange={handleBrandChange}>
                    <SelectTrigger data-testid="select-new-brand">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dexter">Dexter</SelectItem>
                      <SelectItem value="continental-girbau">Continental Girbau</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm">Financing Option</Label>
                  <Select value={inputs.financingOption} onValueChange={(v) => setInputs(prev => ({ ...prev, financingOption: v as any }))}>
                    <SelectTrigger data-testid="select-financing">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash Purchase</SelectItem>
                      <SelectItem value="lease">Equipment Lease (5yr, ~8%)</SelectItem>
                      <SelectItem value="sba">SBA 7(a) Loan (10yr, ~6.5%)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Cost Per Machine</Label>
                    <span className="text-sm font-medium text-foreground">{formatCurrency(inputs.newMachineCostEach)}</span>
                  </div>
                  <Slider
                    value={[inputs.newMachineCostEach]}
                    onValueChange={([v]) => setInputs(prev => ({ ...prev, newMachineCostEach: v }))}
                    min={3000}
                    max={18000}
                    step={500}
                    data-testid="slider-new-machine-cost"
                  />
                </div>

                <Button
                  className="w-full"
                  onClick={() => setShowResults(true)}
                  data-testid="button-calculate-retool"
                >
                  <Calculator className="w-4 h-4 mr-2" />
                  Calculate Retool ROI
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-3 space-y-4">
            {!showResults ? (
              <Card className="h-full flex items-center justify-center min-h-[400px]">
                <CardContent className="text-center py-12">
                  <RefreshCw className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                  <p className="text-lg font-medium text-muted-foreground mb-2">Configure Your Retool Scenario</p>
                  <p className="text-sm text-muted-foreground/70 max-w-sm mx-auto">
                    Set your current equipment details and new equipment preferences, then click "Calculate Retool ROI" to see your results.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <Card data-testid="stat-total-investment">
                    <CardContent className="pt-4 pb-3 px-4">
                      <div className="text-xs text-muted-foreground mb-1">Total Investment</div>
                      <div className="text-lg font-bold text-foreground">{formatCurrency(results.totalEquipmentCost)}</div>
                      {inputs.financingOption !== "cash" && (
                        <div className="text-xs text-muted-foreground mt-0.5">{formatCurrency(results.downPayment)} down</div>
                      )}
                    </CardContent>
                  </Card>
                  <Card data-testid="stat-annual-savings">
                    <CardContent className="pt-4 pb-3 px-4">
                      <div className="text-xs text-muted-foreground mb-1">Annual Benefit</div>
                      <div className="text-lg font-bold text-green-600 dark:text-green-400">{formatCurrency(results.totalAnnualBenefit)}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">/yr total savings + rev</div>
                    </CardContent>
                  </Card>
                  <Card data-testid="stat-payback">
                    <CardContent className="pt-4 pb-3 px-4">
                      <div className="text-xs text-muted-foreground mb-1">Payback Period</div>
                      <div className="text-lg font-bold text-[#C8A661]">
                        {results.paybackPeriodMonths < 120 ? `${Math.ceil(results.paybackPeriodMonths)} mo` : 'N/A'}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {results.paybackPeriodMonths < 120 ? `${(results.paybackPeriodMonths / 12).toFixed(1)} years` : ''}
                      </div>
                    </CardContent>
                  </Card>
                  <Card data-testid="stat-five-year-roi">
                    <CardContent className="pt-4 pb-3 px-4">
                      <div className="text-xs text-muted-foreground mb-1">5-Year ROI</div>
                      <div className={`text-lg font-bold ${results.fiveYearROI >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                        {results.fiveYearROI.toFixed(0)}%
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">net return</div>
                    </CardContent>
                  </Card>
                </div>

                <Card data-testid="card-comparison">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Old vs New Comparison</CardTitle>
                    <CardDescription>Side-by-side operating costs and revenue</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <ComparisonBar
                      label="Annual Revenue"
                      oldVal={results.oldAnnualRevenue}
                      newVal={results.newAnnualRevenue}
                    />
                    <ComparisonBar
                      label="Annual Utility Cost"
                      oldVal={inputs.machineCount * inputs.monthlyUtilityCostPerMachine * 12}
                      newVal={inputs.machineCount * inputs.monthlyUtilityCostPerMachine * (1 - NEW_MACHINE_SPECS[inputs.newBrand][inputs.machineType].utilitySavings) * 12}
                    />
                    <ComparisonBar
                      label="Annual Maintenance"
                      oldVal={inputs.machineCount * inputs.monthlyMaintenanceCostPerMachine * 12}
                      newVal={inputs.machineCount * inputs.monthlyMaintenanceCostPerMachine * 0.15 * 12}
                    />
                    <ComparisonBar
                      label="Vend Price"
                      oldVal={inputs.currentVendPrice}
                      newVal={results.newVendPrice}
                    />
                  </CardContent>
                </Card>

                <Card data-testid="card-savings-breakdown">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Annual Savings Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between py-2 border-b border-border/50">
                        <div className="flex items-center gap-2">
                          <Droplets className="w-4 h-4 text-blue-500" />
                          <span className="text-sm">Utility Savings</span>
                        </div>
                        <span className="text-sm font-semibold text-green-600 dark:text-green-400" data-testid="value-utility-savings">
                          +{formatCurrency(results.annualUtilitySavings)}/yr
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-border/50">
                        <div className="flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 text-orange-500" />
                          <span className="text-sm">Maintenance Savings</span>
                        </div>
                        <span className="text-sm font-semibold text-green-600 dark:text-green-400" data-testid="value-maintenance-savings">
                          +{formatCurrency(results.annualMaintenanceSavings)}/yr
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-border/50">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-purple-500" />
                          <span className="text-sm">Revenue Increase</span>
                        </div>
                        <span className="text-sm font-semibold text-green-600 dark:text-green-400" data-testid="value-revenue-increase">
                          +{formatCurrency(results.annualRevenueIncrease)}/yr
                        </span>
                      </div>
                      {inputs.financingOption !== "cash" && (
                        <div className="flex items-center justify-between py-2 border-b border-border/50">
                          <div className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-red-500" />
                            <span className="text-sm">Financing Cost</span>
                          </div>
                          <span className="text-sm font-semibold text-red-500" data-testid="value-financing-cost">
                            -{formatCurrency(results.annualFinancingCost)}/yr
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between py-2 bg-muted/30 rounded-md px-3 -mx-3">
                        <span className="text-sm font-semibold">Net Annual Benefit</span>
                        <span className={`text-base font-bold ${results.netAnnualBenefit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`} data-testid="value-net-annual">
                          {formatCurrency(results.netAnnualBenefit)}/yr
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-sm text-muted-foreground">Monthly Cash Flow Impact</span>
                        <span className={`text-sm font-semibold ${results.monthlyCashFlowImpact >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`} data-testid="value-monthly-cashflow">
                          {results.monthlyCashFlowImpact >= 0 ? '+' : ''}{formatCurrency(results.monthlyCashFlowImpact)}/mo
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card data-testid="card-payback-timeline">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Payback Timeline</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <PaybackChart results={results} financingOption={inputs.financingOption} />
                  </CardContent>
                </Card>

                <Card className="bg-white/[0.02] border-white/10" data-testid="card-retool-guide">
                  <CardContent className="py-5">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-[#C8A661] uppercase tracking-widest mb-1">Full Retool Guide</p>
                        <h3 className="text-base font-bold text-foreground mb-1">How to Retool a Laundromat</h3>
                        <p className="text-sm text-muted-foreground">
                          When to replace, what it costs ($80K–$1M by store size), how to phase installs so you never close, and real ROI numbers.
                        </p>
                      </div>
                      <Link href="/blog/complete-laundromat-retool-guide-2026" data-testid="link-retool-guide">
                        <Button variant="outline" className="shrink-0 border-white/20 text-white/70">
                          Read the Guide
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-[#C8A661]/30 bg-gradient-to-br from-[#C8A661]/5 to-transparent" data-testid="card-aadvantage-cta">
                  <CardContent className="py-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-foreground mb-1">Ready to Retool?</h3>
                        <p className="text-sm text-muted-foreground">
                          Get a custom quote from AAdvantage Laundry Systems — factory-direct Dexter & Continental Girbau equipment, financing options, and installation support across all 50 states.
                        </p>
                      </div>
                      <a
                        href={AFFILIATE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="link-aadvantage-cta"
                      >
                        <Button className="shrink-0 bg-[#C8A661] text-[#09152B] hover:bg-[#C8A661]/90">
                          Get a Quote
                          <ExternalLink className="w-4 h-4 ml-2" />
                        </Button>
                      </a>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-4">
        <Link href="/methodology#clean">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400/70" data-testid="link-numbers-framework">
            N in C.L.E.A.N.: Numbers Don't Lie <ChevronRight className="h-3 w-3" />
          </div>
        </Link>
      </div>
      <div className="max-w-4xl mx-auto px-6 py-4">
        <CalculatorDisclaimer />
      </div>
      <div className="max-w-4xl mx-auto px-4">
        <ToolFeedbackWidget toolSlug="retool-calculator" toolName="the Retool ROI Calculator" />
      </div>
      <EcosystemCTA context="calculator" title="Related Laundromat Tools" subtitle="Score locations, analyze deals, get equipment quotes, and more — all free." />
    </>
  );
}

export default function RetoolCalculator() {
  return (
    <CalculatorProGate
      calculatorName="Equipment Retool ROI Calculator"
      description="Model the financial impact of replacing or upgrading laundromat equipment — payback period, IRR, and cash flow."
      featureSlug="retool"
    >
      <RetoolCalculatorInner />
    </CalculatorProGate>
  );
}
