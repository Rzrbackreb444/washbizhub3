import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MapPin, Building2, Wrench, DollarSign, Rocket, ChevronRight, ChevronLeft,
  Plus, Trash2, TrendingUp, Calculator, PiggyBank, Clock, BarChart3,
  CheckCircle2, ArrowRight, ExternalLink, Sparkles, Store, Home, Landmark,
  HardHat, Package, CircleDollarSign, Shield, FileText, Printer, AlertTriangle,
  Target, Gauge, ThumbsUp, ThumbsDown, Zap, Info, Lock, Loader2, Crown
} from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";
import { useToast } from "@/hooks/use-toast";
import { normalizeWizardPayload } from "@shared/laundromat-plan-mapping";
import { LAUNDROMAT_PLAN_PRICE_DOLLARS, LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH } from "@shared/subscription-tiers";
import {
  STORE_SIZE_PROFILES,
  VEND_PRICING_BY_TIER,
  TPD_BENCHMARKS,
  FINANCIAL_BENCHMARKS,
  type StoreSizeCategory,
  type MarketTier,
} from "@shared/cleanbi-benchmarks";

const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const STEPS = [
  { id: 1, label: "Location", icon: MapPin },
  { id: 2, label: "Equipment", icon: Wrench },
  { id: 3, label: "Costs", icon: DollarSign },
  { id: 4, label: "Projections", icon: TrendingUp },
  { id: 5, label: "Your Plan", icon: Rocket },
];

type PropertyType = "own" | "lease";
type ProjectType = "new_build" | "convert_space" | "buy_existing";

interface EquipmentItem {
  id: string;
  brand: string;
  type: string;
  capacity: string;
  quantity: number;
  unitCost: number;
}

const BRANDS = [
  { name: "Dexter", avgWasherCost: 5500, avgDryerCost: 4200 },
  { name: "Continental Girbau", avgWasherCost: 6800, avgDryerCost: 5000 },
  { name: "Speed Queen", avgWasherCost: 4800, avgDryerCost: 3800 },
  { name: "Maytag Commercial", avgWasherCost: 2800, avgDryerCost: 2200 },
  { name: "Huebsch", avgWasherCost: 4200, avgDryerCost: 3400 },
  { name: "Wascomat", avgWasherCost: 6500, avgDryerCost: 4800 },
  { name: "LG Commercial", avgWasherCost: 3800, avgDryerCost: 3000 },
  { name: "Electrolux Professional", avgWasherCost: 7200, avgDryerCost: 5400 },
  { name: "ADC", avgWasherCost: 4500, avgDryerCost: 3600 },
];

const MACHINE_TYPES = [
  { value: "front_load_washer", label: "Front Load Washer", category: "washer" },
  { value: "top_load_washer", label: "Top Load Washer", category: "washer" },
  { value: "washer_extractor", label: "Washer-Extractor", category: "washer" },
  { value: "tumble_dryer", label: "Tumble Dryer", category: "dryer" },
  { value: "stack_washer_dryer", label: "Stack Washer/Dryer", category: "combo" },
];

const CAPACITIES: Record<string, { value: string; label: string; costMultiplier: number }[]> = {
  washer: [
    { value: "20lb", label: "20 lb", costMultiplier: 0.6 },
    { value: "30lb", label: "30 lb", costMultiplier: 0.8 },
    { value: "40lb", label: "40 lb", costMultiplier: 1.0 },
    { value: "60lb", label: "60 lb", costMultiplier: 1.4 },
    { value: "80lb", label: "80 lb", costMultiplier: 1.8 },
  ],
  dryer: [
    { value: "30lb", label: "30 lb", costMultiplier: 0.7 },
    { value: "45lb", label: "45 lb", costMultiplier: 0.85 },
    { value: "55lb", label: "55 lb", costMultiplier: 1.0 },
    { value: "75lb", label: "75 lb", costMultiplier: 1.3 },
  ],
  combo: [
    { value: "20lb", label: "20 lb", costMultiplier: 0.9 },
    { value: "30lb", label: "30 lb", costMultiplier: 1.0 },
    { value: "40lb", label: "40 lb", costMultiplier: 1.2 },
  ],
};

function inferStoreSize(sqFt: number): StoreSizeCategory {
  if (sqFt < 1800) return "small";
  if (sqFt < 2800) return "standard";
  if (sqFt < 4000) return "large";
  return "flagship";
}

function inferMarketTier(avgVend: number): MarketTier {
  if (avgVend <= 3.50) return "budget";
  if (avgVend <= 4.25) return "value";
  if (avgVend <= 5.00) return "standard";
  if (avgVend <= 6.00) return "premium";
  return "luxury";
}

function formatCurrency(val: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);
}

function formatCurrencyShort(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`;
  return formatCurrency(val);
}

export default function LaundromatPlanner() {
  const [step, setStep] = useState(1);

  const [propertyType, setPropertyType] = useState<PropertyType>("lease");
  const [projectType, setProjectType] = useState<ProjectType>("new_build");
  const [sqFt, setSqFt] = useState(2500);
  const [monthlyRent, setMonthlyRent] = useState(4500);
  const [purchasePrice, setPurchasePrice] = useState(350000);

  const [equipmentList, setEquipmentList] = useState<EquipmentItem[]>([]);
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [selectedCapacity, setSelectedCapacity] = useState("");
  const [selectedQuantity, setSelectedQuantity] = useState(4);

  const [buildOutPerSqFt, setBuildOutPerSqFt] = useState(85);
  const [plumbingElectrical, setPlumbingElectrical] = useState(45000);
  const [permits, setPermits] = useState(8000);
  const [signage, setSignage] = useState(12000);
  const [securityDeposit, setSecurityDeposit] = useState(9000);
  const [workingCapitalMonths, setWorkingCapitalMonths] = useState(3);
  const [monthlyOpex, setMonthlyOpex] = useState(8000);

  const [avgVendPrice, setAvgVendPrice] = useState(4.50);
  const [hoursOpen, setHoursOpen] = useState(16);
  const [interestRate, setInterestRate] = useState(8.5);
  const [loanTermYears, setLoanTermYears] = useState(10);
  const [downPaymentPct, setDownPaymentPct] = useState(20);

  const storeSize = useMemo(() => inferStoreSize(sqFt), [sqFt]);
  const sizeProfile = useMemo(() => STORE_SIZE_PROFILES[storeSize], [storeSize]);
  const marketTier = useMemo(() => inferMarketTier(avgVendPrice), [avgVendPrice]);

  const totalEquipmentCost = useMemo(
    () => equipmentList.reduce((sum, item) => sum + item.unitCost * item.quantity, 0),
    [equipmentList]
  );

  const totalMachineCount = useMemo(
    () => equipmentList.reduce((sum, item) => sum + item.quantity, 0),
    [equipmentList]
  );

  const washerCount = useMemo(
    () => equipmentList.filter(e => {
      const mt = MACHINE_TYPES.find(m => m.value === e.type);
      return mt?.category === "washer" || mt?.category === "combo";
    }).reduce((s, e) => s + e.quantity, 0),
    [equipmentList]
  );

  const dryerCount = useMemo(
    () => equipmentList.filter(e => {
      const mt = MACHINE_TYPES.find(m => m.value === e.type);
      return mt?.category === "dryer" || mt?.category === "combo";
    }).reduce((s, e) => s + e.quantity, 0),
    [equipmentList]
  );

  const buildOutCost = useMemo(() => sqFt * buildOutPerSqFt, [sqFt, buildOutPerSqFt]);
  const softCosts = useMemo(() => permits + signage + securityDeposit, [permits, signage, securityDeposit]);
  const workingCapital = useMemo(() => monthlyOpex * workingCapitalMonths, [monthlyOpex, workingCapitalMonths]);
  const contingency = useMemo(
    () => Math.round((totalEquipmentCost + buildOutCost + plumbingElectrical + softCosts) * 0.15),
    [totalEquipmentCost, buildOutCost, plumbingElectrical, softCosts]
  );
  const totalInvestment = useMemo(
    () => totalEquipmentCost + buildOutCost + plumbingElectrical + softCosts + workingCapital + contingency +
      (propertyType === "own" ? purchasePrice : 0),
    [totalEquipmentCost, buildOutCost, plumbingElectrical, softCosts, workingCapital, contingency, propertyType, purchasePrice]
  );

  const [includeWdf, setIncludeWdf] = useState(false);
  const [wdfLbsPerDay, setWdfLbsPerDay] = useState(150);
  const [wdfPricePerLb, setWdfPricePerLb] = useState(2.00);

  // — Engineering-Grade Plan purchase / generate state —
  const { isPro } = useSubscription();
  const { toast } = useToast();
  const [planAddress, setPlanAddress] = useState("");
  const [planState, setPlanState] = useState("");
  const [planEmail, setPlanEmail] = useState("");
  const [planSubmitting, setPlanSubmitting] = useState(false);

  const buildWizardPayload = useCallback(() => normalizeWizardPayload({
    address: planAddress.trim(),
    state: planState.trim() || null,
    sqFt,
    propertyType,
    purchasePrice: propertyType === "own" ? purchasePrice : undefined,
    marketTier,
    avgVendPrice,
    equipment: equipmentList.map(e => ({
      id: e.id,
      type: e.type,
      capacity: e.capacity,
      quantity: e.quantity,
      unitCost: e.unitCost,
      brand: e.brand,
    })),
    buildOutPerSqFt,
    permits,
    signage,
    securityDeposit,
    plumbingElectrical,
    monthlyOpex,
    workingCapitalMonths,
    includeWdf,
    wdfLbsPerDay,
    wdfPricePerLb,
    dryerHeat: "gas",
  }), [planAddress, planState, sqFt, propertyType, purchasePrice, marketTier, avgVendPrice, equipmentList, buildOutPerSqFt, permits, signage, securityDeposit, plumbingElectrical, monthlyOpex, workingCapitalMonths, includeWdf, wdfLbsPerDay, wdfPricePerLb]);

  const handleBuyPlan = useCallback(async () => {
    if (!planAddress.trim()) {
      toast({ title: "Address required", description: "Enter the build address before checkout.", variant: "destructive" });
      return;
    }
    if (!planEmail.trim() || !planEmail.includes("@")) {
      toast({ title: "Email required", description: "We'll send your PDF here.", variant: "destructive" });
      return;
    }
    if (equipmentList.length === 0) {
      toast({ title: "Add equipment first", description: "Go back to Step 2 and add at least one machine.", variant: "destructive" });
      return;
    }
    setPlanSubmitting(true);
    try {
      const res = await fetch("/api/laundromat-plan/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ planInput: buildWizardPayload(), email: planEmail.trim() }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch (e: any) {
      toast({ title: "Checkout failed", description: e.message || "Try again or contact support.", variant: "destructive" });
      setPlanSubmitting(false);
    }
  }, [planAddress, planEmail, equipmentList.length, buildWizardPayload, toast]);

  const handleGeneratePlan = useCallback(async () => {
    if (!planAddress.trim()) {
      toast({ title: "Address required", description: "Enter the build address.", variant: "destructive" });
      return;
    }
    if (equipmentList.length === 0) {
      toast({ title: "Add equipment first", description: "Go back to Step 2 and add at least one machine.", variant: "destructive" });
      return;
    }
    setPlanSubmitting(true);
    try {
      const res = await fetch("/api/laundromat-plan/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(buildWizardPayload()),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (res.status === 402 || res.status === 429) {
          throw new Error(err.error || "Monthly Pro quota reached. Buy a one-off plan or wait for next cycle.");
        }
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data.viewerUrl) window.location.href = data.viewerUrl;
      else if (data.slug) window.location.href = `/laundromat-plan/${data.slug}`;
    } catch (e: any) {
      toast({ title: "Generation failed", description: e.message, variant: "destructive" });
      setPlanSubmitting(false);
    }
  }, [planAddress, equipmentList.length, buildWizardPayload, toast]);

  const projections = useMemo(() => {
    const effectiveWashers = washerCount || sizeProfile.washerCount.typical;
    const effectiveDryers = dryerCount || sizeProfile.dryerCount.typical;
    const tpd = TPD_BENCHMARKS.washerTPD.blended;
    const dryerTpd = TPD_BENCHMARKS.dryerTPD.blended;
    const daysPerYear = 360;
    const dryerRevenueRatio = 0.35;

    const hoursMultiplier = hoursOpen / 14;

    const washerRevLow = effectiveWashers * tpd.low * avgVendPrice * daysPerYear * hoursMultiplier;
    const washerRevAvg = effectiveWashers * tpd.average * avgVendPrice * daysPerYear * hoursMultiplier;
    const washerRevHigh = effectiveWashers * tpd.high * avgVendPrice * daysPerYear * hoursMultiplier;

    const dryerRevLow = effectiveDryers * dryerTpd.low * (avgVendPrice * dryerRevenueRatio) * daysPerYear * hoursMultiplier;
    const dryerRevAvg = effectiveDryers * dryerTpd.average * (avgVendPrice * dryerRevenueRatio) * daysPerYear * hoursMultiplier;
    const dryerRevHigh = effectiveDryers * dryerTpd.high * (avgVendPrice * dryerRevenueRatio) * daysPerYear * hoursMultiplier;

    const revMultiplier = projectType === "buy_existing" ? 1.0 : 0.85;

    const wdfAnnual = includeWdf ? wdfLbsPerDay * wdfPricePerLb * daysPerYear : 0;

    const annualRevenue = {
      low: Math.round((washerRevLow + dryerRevLow) * revMultiplier + wdfAnnual * 0.7),
      avg: Math.round((washerRevAvg + dryerRevAvg) * revMultiplier + wdfAnnual),
      high: Math.round((washerRevHigh + dryerRevHigh) * revMultiplier + wdfAnnual * 1.2),
    };

    const margins = FINANCIAL_BENCHMARKS.ebitdaMargin;
    const ebitda = {
      low: Math.round(annualRevenue.low * margins.low),
      avg: Math.round(annualRevenue.avg * margins.average),
      high: Math.round(annualRevenue.high * margins.high),
    };

    const benchmarkUtilities = Math.round(annualRevenue.avg * FINANCIAL_BENCHMARKS.utilityCostShare.average / 12);
    const benchmarkLabor = Math.round(annualRevenue.avg * FINANCIAL_BENCHMARKS.laborShare.average / 12);
    const benchmarkMaintenance = Math.round(annualRevenue.avg * FINANCIAL_BENCHMARKS.maintenanceShare.average / 12);
    const benchmarkTotal = benchmarkUtilities + benchmarkLabor + benchmarkMaintenance;
    const opexScale = benchmarkTotal > 0 ? monthlyOpex / benchmarkTotal : 1;

    const monthlyCosts = {
      rent: propertyType === "lease" ? monthlyRent : 0,
      utilities: Math.round(benchmarkUtilities * opexScale),
      labor: Math.round(benchmarkLabor * opexScale),
      maintenance: Math.round(benchmarkMaintenance * opexScale),
    };

    const monthlyGross = Math.round(annualRevenue.avg / 12);
    const monthlyExpenses = Object.values(monthlyCosts).reduce((a, b) => a + b, 0);

    const loanAmount = totalInvestment * (1 - downPaymentPct / 100);
    const monthlyRate = interestRate / 100 / 12;
    const numPayments = loanTermYears * 12;
    const monthlyPayment = monthlyRate > 0
      ? Math.round(loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) / (Math.pow(1 + monthlyRate, numPayments) - 1))
      : Math.round(loanAmount / numPayments);

    const monthlyNetBeforeDebt = monthlyGross - monthlyExpenses;
    const monthlyNetAfterDebt = monthlyNetBeforeDebt - monthlyPayment;

    const breakEvenMonths = monthlyNetAfterDebt > 0
      ? Math.ceil(totalInvestment / (monthlyNetAfterDebt * 12) * 12)
      : 0;

    const annualDebtService = monthlyPayment * 12;
    const annualNOI = monthlyNetBeforeDebt * 12;
    const dscr = annualDebtService > 0 ? (annualNOI / annualDebtService) : 0;
    const annualCashFlow = monthlyNetAfterDebt * 12;
    const downPayment = Math.round(totalInvestment * downPaymentPct / 100);
    const cashOnCash = downPayment > 0 ? (annualCashFlow / downPayment) * 100 : 0;
    const roi = totalInvestment > 0 ? (annualNOI / totalInvestment) * 100 : 0;

    const growthRate = 0.03;
    const fiveYearProjection = Array.from({ length: 5 }, (_, yr) => {
      const yearMultiplier = Math.pow(1 + growthRate, yr);
      const rev = Math.round(annualRevenue.avg * yearMultiplier);
      const noiYear = Math.round(annualNOI * yearMultiplier);
      const debt = annualDebtService;
      const net = noiYear - debt;
      return { year: yr + 1, revenue: rev, ebitda: noiYear, debtService: debt, netCashFlow: net };
    });

    return {
      annualRevenue,
      ebitda,
      monthlyCosts,
      monthlyGross,
      monthlyExpenses,
      loanAmount,
      monthlyPayment,
      monthlyNetBeforeDebt,
      monthlyNetAfterDebt,
      breakEvenMonths,
      downPayment,
      dscr,
      cashOnCash,
      roi,
      wdfAnnual,
      fiveYearProjection,
    };
  }, [washerCount, dryerCount, sizeProfile, avgVendPrice, projectType, monthlyRent, propertyType,
    totalInvestment, downPaymentPct, interestRate, loanTermYears, hoursOpen, monthlyOpex,
    includeWdf, wdfLbsPerDay, wdfPricePerLb]);

  const addEquipment = useCallback(() => {
    if (!selectedBrand || !selectedType || !selectedCapacity) return;
    const brand = BRANDS.find(b => b.name === selectedBrand);
    const machineType = MACHINE_TYPES.find(m => m.value === selectedType);
    if (!brand || !machineType) return;
    const cat = machineType.category;
    const capOptions = CAPACITIES[cat] || CAPACITIES["washer"];
    const capEntry = capOptions.find(c => c.value === selectedCapacity);
    const baseCost = cat === "dryer" ? brand.avgDryerCost
      : cat === "combo" ? Math.round((brand.avgWasherCost + brand.avgDryerCost) * 0.8)
      : brand.avgWasherCost;
    const unitCost = Math.round(baseCost * (capEntry?.costMultiplier || 1));

    setEquipmentList(prev => [...prev, {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      brand: selectedBrand,
      type: selectedType,
      capacity: selectedCapacity,
      quantity: selectedQuantity,
      unitCost,
    }]);
    setSelectedCapacity("");
    setSelectedQuantity(4);
  }, [selectedBrand, selectedType, selectedCapacity, selectedQuantity]);

  const removeEquipment = useCallback((id: string) => {
    setEquipmentList(prev => prev.filter(e => e.id !== id));
  }, []);

  const suggestEquipment = useCallback(() => {
    const brand = BRANDS.find(b => b.name === (selectedBrand || "Dexter")) || BRANDS[0];
    const profile = sizeProfile;
    const suggested: EquipmentItem[] = [
      {
        id: `sug-1-${Date.now()}`,
        brand: brand.name,
        type: "front_load_washer",
        capacity: "20lb",
        quantity: Math.round(profile.washerCount.typical * 0.3),
        unitCost: Math.round(brand.avgWasherCost * 0.6),
      },
      {
        id: `sug-2-${Date.now()}`,
        brand: brand.name,
        type: "front_load_washer",
        capacity: "40lb",
        quantity: Math.round(profile.washerCount.typical * 0.4),
        unitCost: brand.avgWasherCost,
      },
      {
        id: `sug-3-${Date.now()}`,
        brand: brand.name,
        type: "front_load_washer",
        capacity: "60lb",
        quantity: Math.round(profile.washerCount.typical * 0.2),
        unitCost: Math.round(brand.avgWasherCost * 1.4),
      },
      {
        id: `sug-4-${Date.now()}`,
        brand: brand.name,
        type: "front_load_washer",
        capacity: "80lb",
        quantity: Math.round(profile.washerCount.typical * 0.1) || 1,
        unitCost: Math.round(brand.avgWasherCost * 1.8),
      },
      {
        id: `sug-5-${Date.now()}`,
        brand: brand.name,
        type: "tumble_dryer",
        capacity: "45lb",
        quantity: Math.round(profile.dryerCount.typical * 0.4),
        unitCost: Math.round(brand.avgDryerCost * 0.85),
      },
      {
        id: `sug-6-${Date.now()}`,
        brand: brand.name,
        type: "tumble_dryer",
        capacity: "75lb",
        quantity: Math.round(profile.dryerCount.typical * 0.6),
        unitCost: Math.round(brand.avgDryerCost * 1.3),
      },
    ];
    setEquipmentList(suggested);
  }, [selectedBrand, sizeProfile]);

  const canProceed = useMemo(() => {
    if (step === 1) return sqFt > 0;
    if (step === 2) return equipmentList.length > 0;
    return true;
  }, [step, sqFt, equipmentList]);

  const renderStep1 = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold mb-1">Location & Property Details</h2>
        <p className="text-sm text-muted-foreground">Tell us about the space you're considering</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card
          data-testid="option-new-build"
          className={`cursor-pointer transition-all hover-elevate ${projectType === "new_build" ? "ring-2 ring-[#C8A661]" : ""}`}
          onClick={() => setProjectType("new_build")}
        >
          <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
            <HardHat className="h-8 w-8 text-[#C8A661]" />
            <span className="font-semibold text-sm">New Build</span>
            <span className="text-xs text-muted-foreground">Building from scratch in empty space</span>
          </CardContent>
        </Card>
        <Card
          data-testid="option-convert-space"
          className={`cursor-pointer transition-all hover-elevate ${projectType === "convert_space" ? "ring-2 ring-[#C8A661]" : ""}`}
          onClick={() => setProjectType("convert_space")}
        >
          <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
            <Store className="h-8 w-8 text-[#2BB5B2]" />
            <span className="font-semibold text-sm">Convert Space</span>
            <span className="text-xs text-muted-foreground">Converting existing retail/commercial space</span>
          </CardContent>
        </Card>
        <Card
          data-testid="option-buy-existing"
          className={`cursor-pointer transition-all hover-elevate ${projectType === "buy_existing" ? "ring-2 ring-[#C8A661]" : ""}`}
          onClick={() => setProjectType("buy_existing")}
        >
          <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
            <Building2 className="h-8 w-8 text-blue-500" />
            <span className="font-semibold text-sm">Buy Existing</span>
            <span className="text-xs text-muted-foreground">Purchasing a current laundromat</span>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card
          data-testid="option-lease"
          className={`cursor-pointer transition-all hover-elevate ${propertyType === "lease" ? "ring-2 ring-[#C8A661]" : ""}`}
          onClick={() => setPropertyType("lease")}
        >
          <CardContent className="p-4 flex items-center gap-3">
            <Home className="h-6 w-6 text-[#C8A661]" />
            <div>
              <span className="font-semibold text-sm">Lease the Space</span>
              <p className="text-xs text-muted-foreground">Renting commercial space</p>
            </div>
          </CardContent>
        </Card>
        <Card
          data-testid="option-own"
          className={`cursor-pointer transition-all hover-elevate ${propertyType === "own" ? "ring-2 ring-[#C8A661]" : ""}`}
          onClick={() => setPropertyType("own")}
        >
          <CardContent className="p-4 flex items-center gap-3">
            <Landmark className="h-6 w-6 text-[#2BB5B2]" />
            <div>
              <span className="font-semibold text-sm">Own the Real Estate</span>
              <p className="text-xs text-muted-foreground">Buying the property</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <div>
          <Label className="text-sm font-medium">Square Footage: {sqFt.toLocaleString()} sq ft</Label>
          <Slider
            data-testid="slider-sqft"
            value={[sqFt]}
            onValueChange={([v]) => setSqFt(v)}
            min={800}
            max={10000}
            step={100}
            className="mt-2"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>800 sq ft</span>
            <Badge variant="outline" className="text-xs">{storeSize.charAt(0).toUpperCase() + storeSize.slice(1)} Store</Badge>
            <span>10,000 sq ft</span>
          </div>
        </div>

        {propertyType === "lease" ? (
          <div>
            <Label className="text-sm font-medium">Monthly Rent: {formatCurrency(monthlyRent)}</Label>
            <Slider
              data-testid="slider-rent"
              value={[monthlyRent]}
              onValueChange={([v]) => setMonthlyRent(v)}
              min={1500}
              max={15000}
              step={250}
              className="mt-2"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>$1,500/mo</span>
              <span>${(monthlyRent / sqFt * 12).toFixed(2)}/sq ft/yr</span>
              <span>$15,000/mo</span>
            </div>
          </div>
        ) : (
          <div>
            <Label className="text-sm font-medium">Property Purchase Price: {formatCurrency(purchasePrice)}</Label>
            <Slider
              data-testid="slider-purchase-price"
              value={[purchasePrice]}
              onValueChange={([v]) => setPurchasePrice(v)}
              min={100000}
              max={2000000}
              step={25000}
              className="mt-2"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>$100K</span>
              <span>${(purchasePrice / sqFt).toFixed(0)}/sq ft</span>
              <span>$2M</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderStep2 = () => {
    const machineType = MACHINE_TYPES.find(m => m.value === selectedType);
    const cat = machineType?.category || "washer";
    const capOptions = CAPACITIES[cat] || CAPACITIES["washer"];

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-xl font-bold mb-1">Equipment Configuration</h2>
            <p className="text-sm text-muted-foreground">
              Recommended for {sqFt.toLocaleString()} sq ft: {sizeProfile.washerCount.typical} washers, {sizeProfile.dryerCount.typical} dryers
            </p>
          </div>
          <Button
            data-testid="button-suggest-equipment"
            variant="outline"
            onClick={suggestEquipment}
            className="gap-2"
          >
            <Sparkles className="h-4 w-4" />
            Auto-Fill Recommended Mix
          </Button>
        </div>

        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="col-span-2 md:col-span-1">
                <Label className="text-xs">Brand</Label>
                <Select value={selectedBrand} onValueChange={setSelectedBrand}>
                  <SelectTrigger data-testid="select-brand"><SelectValue placeholder="Brand" /></SelectTrigger>
                  <SelectContent>
                    {BRANDS.map(b => <SelectItem key={b.name} value={b.name}>{b.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Type</Label>
                <Select value={selectedType} onValueChange={(v) => { setSelectedType(v); setSelectedCapacity(""); }}>
                  <SelectTrigger data-testid="select-type"><SelectValue placeholder="Type" /></SelectTrigger>
                  <SelectContent>
                    {MACHINE_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Capacity</Label>
                <Select value={selectedCapacity} onValueChange={setSelectedCapacity}>
                  <SelectTrigger data-testid="select-capacity"><SelectValue placeholder="Size" /></SelectTrigger>
                  <SelectContent>
                    {capOptions.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Qty</Label>
                <Input
                  data-testid="input-quantity"
                  type="number"
                  value={selectedQuantity}
                  onChange={e => setSelectedQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  min={1}
                  max={50}
                />
              </div>
              <div className="flex items-end">
                <Button
                  data-testid="button-add-equipment"
                  onClick={addEquipment}
                  disabled={!selectedBrand || !selectedType || !selectedCapacity}
                  className="w-full gap-1"
                >
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {equipmentList.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center justify-between flex-wrap gap-2">
                <span>Your Equipment List ({totalMachineCount} machines)</span>
                <span className="text-[#C8A661]">{formatCurrency(totalEquipmentCost)}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="space-y-2">
                {equipmentList.map(item => {
                  const mt = MACHINE_TYPES.find(m => m.value === item.type);
                  return (
                    <div key={item.id} className="flex items-center justify-between gap-2 py-2 border-b last:border-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline">{item.quantity}x</Badge>
                        <span className="text-sm font-medium">{item.brand}</span>
                        <span className="text-sm text-muted-foreground">{mt?.label} — {item.capacity}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{formatCurrency(item.unitCost * item.quantity)}</span>
                        <Button
                          data-testid={`button-remove-${item.id}`}
                          size="icon" aria-label="Delete"
                          variant="ghost"
                          onClick={() => removeEquipment(item.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 pt-3 border-t flex items-center justify-between text-sm">
                <span>Washers: {washerCount} / Dryers: {dryerCount}</span>
                <span className="font-medium text-muted-foreground">
                  {formatCurrency(totalEquipmentCost / Math.max(totalMachineCount, 1))} avg/machine
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {equipmentList.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Package className="h-12 w-12 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No equipment added yet</p>
            <p className="text-sm mt-1">Add machines manually or use "Auto-Fill Recommended Mix" above</p>
          </div>
        )}
      </div>
    );
  };

  const renderStep3 = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold mb-1">Build-Out & Startup Costs</h2>
        <p className="text-sm text-muted-foreground">
          Estimated costs for your {sqFt.toLocaleString()} sq ft {storeSize} store
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <Label className="text-sm font-medium">Build-Out: ${buildOutPerSqFt}/sq ft ({formatCurrency(buildOutCost)})</Label>
            <Slider
              data-testid="slider-buildout"
              value={[buildOutPerSqFt]}
              onValueChange={([v]) => setBuildOutPerSqFt(v)}
              min={20}
              max={200}
              step={5}
              className="mt-2"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>$20 (basic refresh)</span>
              <span>$200 (full buildout)</span>
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium">Plumbing, Electrical, HVAC: {formatCurrency(plumbingElectrical)}</Label>
            <Slider
              data-testid="slider-plumbing"
              value={[plumbingElectrical]}
              onValueChange={([v]) => setPlumbingElectrical(v)}
              min={10000}
              max={150000}
              step={5000}
              className="mt-2"
            />
          </div>

          <div>
            <Label className="text-sm font-medium">Permits & Licenses: {formatCurrency(permits)}</Label>
            <Slider
              data-testid="slider-permits"
              value={[permits]}
              onValueChange={([v]) => setPermits(v)}
              min={1000}
              max={30000}
              step={1000}
              className="mt-2"
            />
          </div>

          <div>
            <Label className="text-sm font-medium">Signage & Marketing: {formatCurrency(signage)}</Label>
            <Slider
              data-testid="slider-signage"
              value={[signage]}
              onValueChange={([v]) => setSignage(v)}
              min={2000}
              max={40000}
              step={1000}
              className="mt-2"
            />
          </div>

          <div>
            <Label className="text-sm font-medium">Security Deposit: {formatCurrency(securityDeposit)}</Label>
            <Slider
              data-testid="slider-deposit"
              value={[securityDeposit]}
              onValueChange={([v]) => setSecurityDeposit(v)}
              min={0}
              max={30000}
              step={1000}
              className="mt-2"
            />
          </div>

          <div>
            <Label className="text-sm font-medium">Working Capital: {workingCapitalMonths} months ({formatCurrency(workingCapital)})</Label>
            <Slider
              data-testid="slider-working-capital"
              value={[workingCapitalMonths]}
              onValueChange={([v]) => setWorkingCapitalMonths(v)}
              min={1}
              max={6}
              step={1}
              className="mt-2"
            />
          </div>

          <div>
            <Label className="text-sm font-medium">Monthly Operating Expenses: {formatCurrency(monthlyOpex)}</Label>
            <Slider
              data-testid="slider-opex"
              value={[monthlyOpex]}
              onValueChange={([v]) => setMonthlyOpex(v)}
              min={3000}
              max={25000}
              step={500}
              className="mt-2"
            />
          </div>
        </div>

        <Card className="h-fit">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Cost Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: "Equipment", value: totalEquipmentCost, color: "#C8A661" },
              { label: "Build-Out & Renovation", value: buildOutCost, color: "#2BB5B2" },
              { label: "Plumbing / Electrical / HVAC", value: plumbingElectrical, color: "#3B82F6" },
              { label: "Permits, Signage, Deposits", value: softCosts, color: "#8B5CF6" },
              { label: `Working Capital (${workingCapitalMonths} mo)`, value: workingCapital, color: "#22C55E" },
              { label: "Contingency Buffer (15%)", value: contingency, color: "#F59E0B" },
              ...(propertyType === "own" ? [{ label: "Property Purchase", value: purchasePrice, color: "#EF4444" }] : []),
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-sm">{label}</span>
                </div>
                <span className="text-sm font-medium">{formatCurrency(value)}</span>
              </div>
            ))}
            <div className="pt-3 mt-3 border-t flex justify-between items-center">
              <span className="font-bold">Total Investment</span>
              <span className="font-bold text-lg text-[#C8A661]">{formatCurrency(totalInvestment)}</span>
            </div>
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Per Machine</span>
              <span>{formatCurrency(totalInvestment / Math.max(totalMachineCount, 1))}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold mb-1">Financial Projections</h2>
        <p className="text-sm text-muted-foreground">Based on CLA industry benchmarks and your equipment configuration</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-4">
          <div>
            <Label className="text-sm font-medium">Average Vend Price: ${avgVendPrice.toFixed(2)}</Label>
            <Slider
              data-testid="slider-vend"
              value={[avgVendPrice * 100]}
              onValueChange={([v]) => setAvgVendPrice(v / 100)}
              min={200}
              max={800}
              step={25}
              className="mt-2"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>$2.00</span>
              <Badge variant="outline" className="text-xs">{marketTier}</Badge>
              <span>$8.00</span>
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium">Hours Open Per Day: {hoursOpen}h</Label>
            <Slider
              data-testid="slider-hours"
              value={[hoursOpen]}
              onValueChange={([v]) => setHoursOpen(v)}
              min={8}
              max={24}
              step={1}
              className="mt-2"
            />
          </div>

          <div>
            <Label className="text-sm font-medium">Interest Rate: {interestRate}%</Label>
            <Slider
              data-testid="slider-rate"
              value={[interestRate * 10]}
              onValueChange={([v]) => setInterestRate(v / 10)}
              min={40}
              max={150}
              step={5}
              className="mt-2"
            />
          </div>

          <div>
            <Label className="text-sm font-medium">Loan Term: {loanTermYears} years</Label>
            <Slider
              data-testid="slider-term"
              value={[loanTermYears]}
              onValueChange={([v]) => setLoanTermYears(v)}
              min={5}
              max={25}
              step={1}
              className="mt-2"
            />
          </div>

          <div>
            <Label className="text-sm font-medium">Down Payment: {downPaymentPct}% ({formatCurrency(projections.downPayment)})</Label>
            <Slider
              data-testid="slider-down"
              value={[downPaymentPct]}
              onValueChange={([v]) => setDownPaymentPct(v)}
              min={10}
              max={50}
              step={5}
              className="mt-2"
            />
          </div>

          <Card className="border-[#2BB5B2]/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-[#2BB5B2]" />
                  <Label className="text-sm font-medium">Add Wash-Dry-Fold Revenue</Label>
                </div>
                <button
                  data-testid="toggle-wdf"
                  onClick={() => setIncludeWdf(!includeWdf)}
                  className={`relative w-10 h-5 rounded-full transition-colors ${includeWdf ? "bg-[#2BB5B2]" : "bg-muted"}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${includeWdf ? "translate-x-5" : "translate-x-0.5"}`} />
                </button>
              </div>
              {includeWdf && (
                <div className="space-y-3 pt-2 border-t">
                  <div>
                    <Label className="text-xs text-muted-foreground">Lbs/Day: {wdfLbsPerDay}</Label>
                    <Slider
                      data-testid="slider-wdf-lbs"
                      value={[wdfLbsPerDay]}
                      onValueChange={([v]) => setWdfLbsPerDay(v)}
                      min={50}
                      max={500}
                      step={25}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Price/Lb: ${wdfPricePerLb.toFixed(2)}</Label>
                    <Slider
                      data-testid="slider-wdf-price"
                      value={[wdfPricePerLb * 100]}
                      onValueChange={([v]) => setWdfPricePerLb(v / 100)}
                      min={100}
                      max={350}
                      step={25}
                      className="mt-1"
                    />
                  </div>
                  <p className="text-xs text-[#2BB5B2] font-medium">
                    +{formatCurrency(projections.wdfAnnual)}/yr WDF revenue
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#C8A661]" /> Revenue Projections
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: "Conservative", value: projections.annualRevenue.low },
                { label: "Average", value: projections.annualRevenue.avg },
                { label: "Optimistic", value: projections.annualRevenue.high },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between">
                  <span className="text-sm text-muted-foreground">{label}</span>
                  <span className="text-sm font-medium">{formatCurrency(value)}/yr</span>
                </div>
              ))}
              <div className="pt-2 mt-2 border-t flex justify-between">
                <span className="text-sm font-medium">Monthly (avg)</span>
                <span className="font-bold text-[#22C55E]">{formatCurrency(projections.monthlyGross)}/mo</span>
              </div>
              {includeWdf && projections.wdfAnnual > 0 && (
                <div className="pt-2 mt-2 border-t space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Revenue Breakdown</p>
                  <div className="flex justify-between">
                    <span className="text-xs text-muted-foreground">Self-Serve</span>
                    <span className="text-xs font-medium">{formatCurrency(projections.annualRevenue.avg - projections.wdfAnnual)}/yr ({Math.round((1 - projections.wdfAnnual / projections.annualRevenue.avg) * 100)}%)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-[#2BB5B2]">Wash-Dry-Fold</span>
                    <span className="text-xs font-medium text-[#2BB5B2]">+{formatCurrency(projections.wdfAnnual)}/yr ({Math.round(projections.wdfAnnual / projections.annualRevenue.avg * 100)}%)</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <PiggyBank className="h-4 w-4 text-[#2BB5B2]" /> Monthly Cash Flow
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Gross Revenue</span>
                <span className="text-sm font-medium text-[#22C55E]">+{formatCurrency(projections.monthlyGross)}</span>
              </div>
              {Object.entries(projections.monthlyCosts).map(([key, val]) => (
                <div key={key} className="flex justify-between">
                  <span className="text-sm text-muted-foreground capitalize">{key.replace(/_/g, " ")}</span>
                  <span className="text-sm">-{formatCurrency(val)}</span>
                </div>
              ))}
              <div className="pt-2 mt-2 border-t flex justify-between">
                <span className="text-sm font-medium">Net Before Debt Service</span>
                <span className={`font-medium ${projections.monthlyNetBeforeDebt >= 0 ? "text-[#22C55E]" : "text-destructive"}`}>
                  {formatCurrency(projections.monthlyNetBeforeDebt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Loan Payment</span>
                <span className="text-sm">-{formatCurrency(projections.monthlyPayment)}</span>
              </div>
              <div className="pt-2 mt-2 border-t flex justify-between">
                <span className="font-bold">Monthly Cash Flow</span>
                <span className={`font-bold text-lg ${projections.monthlyNetAfterDebt >= 0 ? "text-[#22C55E]" : "text-destructive"}`}>
                  {formatCurrency(projections.monthlyNetAfterDebt)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#C8A661]" /> Financing Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Investment</span>
                <span className="text-sm font-medium">{formatCurrency(totalInvestment)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Down Payment ({downPaymentPct}%)</span>
                <span className="text-sm font-medium">{formatCurrency(projections.downPayment)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Loan Amount</span>
                <span className="text-sm font-medium">{formatCurrency(projections.loanAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Monthly Payment</span>
                <span className="text-sm font-medium">{formatCurrency(projections.monthlyPayment)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Interest ({loanTermYears} yrs)</span>
                <span className="text-sm text-muted-foreground">{formatCurrency((projections.monthlyPayment * loanTermYears * 12) - projections.loanAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Cost of Capital</span>
                <span className="text-sm font-medium">{formatCurrency(projections.monthlyPayment * loanTermYears * 12 + projections.downPayment)}</span>
              </div>
              {projections.breakEvenMonths > 0 && (
                <div className="pt-2 mt-2 border-t flex justify-between">
                  <span className="font-medium">Est. Payback Period</span>
                  <span className="font-bold text-[#C8A661]">
                    ~{Math.round(projections.breakEvenMonths / 12 * 10) / 10} years
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">DSCR (Debt Service Coverage)</span>
                <span className={`text-sm font-medium ${projections.dscr >= 1.25 ? "text-[#22C55E]" : projections.dscr >= 1.0 ? "text-[#FBBF24]" : "text-destructive"}`}>
                  {projections.dscr.toFixed(2)}x
                </span>
              </div>
              {projections.dscr > 0 && projections.dscr < 1.25 && (
                <p className="text-xs text-muted-foreground">
                  {projections.dscr < 1.0 ? "Below 1.0x — cash flow doesn't cover debt. Adjust inputs." : "Lenders typically want 1.25x+ for SBA loans."}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <p className="text-xs text-muted-foreground italic">
        Projections use CLA industry benchmarks (TPD, margins, and operating ratios). New builds apply an 85% revenue multiplier to reflect ramp-up time. Actual results depend on location, management, and market conditions.
      </p>
    </div>
  );

  const renderStep5 = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">Your Laundromat Plan</h2>
        <p className="text-muted-foreground">Here's your complete build summary</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total Investment", value: formatCurrencyShort(totalInvestment), icon: CircleDollarSign, color: "#C8A661" },
          { label: "Monthly Cash Flow", value: formatCurrencyShort(projections.monthlyNetAfterDebt), icon: PiggyBank, color: projections.monthlyNetAfterDebt >= 0 ? "#2BB5B2" : "#EF4444" },
          { label: "Cash-on-Cash Return", value: `${projections.cashOnCash.toFixed(1)}%`, icon: TrendingUp, color: projections.cashOnCash >= 15 ? "#22C55E" : projections.cashOnCash >= 8 ? "#FBBF24" : "#EF4444" },
          { label: "ROI (EBITDA)", value: `${projections.roi.toFixed(1)}%`, icon: BarChart3, color: projections.roi >= 20 ? "#22C55E" : projections.roi >= 12 ? "#FBBF24" : "#EF4444" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="p-4 text-center">
              <Icon className="h-6 w-6 mx-auto mb-2" style={{ color }} />
              <p className="text-lg font-bold" style={{ color }}>{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "DSCR", value: `${projections.dscr.toFixed(2)}x`, color: projections.dscr >= 1.25 ? "#22C55E" : projections.dscr >= 1.0 ? "#FBBF24" : "#EF4444" },
          { label: "Monthly Revenue", value: formatCurrencyShort(projections.monthlyGross), color: "#22C55E" },
          { label: "Payback Period", value: projections.breakEvenMonths > 0 ? `~${Math.round(projections.breakEvenMonths / 12 * 10) / 10} yrs` : "N/A", color: "#C8A661" },
          { label: "Down Payment", value: formatCurrencyShort(projections.downPayment), color: "#3B82F6" },
        ].map(({ label, value, color }) => (
          <Card key={label}>
            <CardContent className="p-3 text-center">
              <p className="text-base font-bold" style={{ color }}>{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Build Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Project Type</span><span className="font-medium capitalize">{projectType.replace(/_/g, " ")}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Property</span><span className="font-medium capitalize">{propertyType}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Square Footage</span><span className="font-medium">{sqFt.toLocaleString()} sq ft</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Store Classification</span><span className="font-medium capitalize">{storeSize}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Total Machines</span><span className="font-medium">{totalMachineCount} ({washerCount}W / {dryerCount}D)</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Equipment Cost</span><span className="font-medium">{formatCurrency(totalEquipmentCost)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Build-Out</span><span className="font-medium">{formatCurrency(buildOutCost + plumbingElectrical)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Down Payment ({downPaymentPct}%)</span><span className="font-medium">{formatCurrency(projections.downPayment)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Loan Amount</span><span className="font-medium">{formatCurrency(projections.loanAmount)}</span></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Financial Snapshot</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Annual Revenue (avg)</span><span className="font-medium">{formatCurrency(projections.annualRevenue.avg)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Annual EBITDA (avg)</span><span className="font-medium">{formatCurrency(projections.ebitda.avg)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Monthly Revenue</span><span className="font-medium text-[#22C55E]">{formatCurrency(projections.monthlyGross)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Monthly Expenses</span><span className="font-medium">-{formatCurrency(projections.monthlyExpenses)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Monthly Loan Payment</span><span className="font-medium">-{formatCurrency(projections.monthlyPayment)}</span></div>
            <div className="pt-2 mt-2 border-t flex justify-between">
              <span className="font-bold">Monthly Cash Flow</span>
              <span className={`font-bold ${projections.monthlyNetAfterDebt >= 0 ? "text-[#22C55E]" : "text-destructive"}`}>
                {formatCurrency(projections.monthlyNetAfterDebt)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Est. Annual Cash Flow</span>
              <span className="font-medium">{formatCurrency(projections.monthlyNetAfterDebt * 12)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#C8A661]" /> 5-Year Growth Projection
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground mb-3">Assumes 3% annual revenue growth with fixed debt service</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="table-5year">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="text-left py-2 pr-2 font-medium">Year</th>
                  <th className="text-right py-2 px-2 font-medium">Revenue</th>
                  <th className="text-right py-2 px-2 font-medium">EBITDA</th>
                  <th className="text-right py-2 px-2 font-medium">Debt Service</th>
                  <th className="text-right py-2 pl-2 font-medium">Net Cash Flow</th>
                </tr>
              </thead>
              <tbody>
                {projections.fiveYearProjection.map(yr => (
                  <tr key={yr.year} className="border-b last:border-0">
                    <td className="py-2 pr-2 font-medium">Year {yr.year}</td>
                    <td className="text-right py-2 px-2">{formatCurrencyShort(yr.revenue)}</td>
                    <td className="text-right py-2 px-2">{formatCurrencyShort(yr.ebitda)}</td>
                    <td className="text-right py-2 px-2 text-muted-foreground">-{formatCurrencyShort(yr.debtService)}</td>
                    <td className={`text-right py-2 pl-2 font-medium ${yr.netCashFlow >= 0 ? "text-[#22C55E]" : "text-destructive"}`}>
                      {formatCurrencyShort(yr.netCashFlow)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t font-bold">
                  <td className="py-2 pr-2">5-Yr Total</td>
                  <td className="text-right py-2 px-2">{formatCurrencyShort(projections.fiveYearProjection.reduce((s, y) => s + y.revenue, 0))}</td>
                  <td className="text-right py-2 px-2">{formatCurrencyShort(projections.fiveYearProjection.reduce((s, y) => s + y.ebitda, 0))}</td>
                  <td className="text-right py-2 px-2 text-muted-foreground">-{formatCurrencyShort(projections.fiveYearProjection.reduce((s, y) => s + y.debtService, 0))}</td>
                  <td className="text-right py-2 pl-2 text-[#22C55E]">{formatCurrencyShort(projections.fiveYearProjection.reduce((s, y) => s + y.netCashFlow, 0))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card data-testid="card-deal-health">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Gauge className="h-4 w-4 text-[#C8A661]" /> Deal Health Scorecard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(() => {
              const checks = [
                { label: "Cash-on-Cash Return", value: projections.cashOnCash, threshold: 15, unit: "%", good: "15%+", desc: "Industry target for leveraged deals" },
                { label: "DSCR", value: projections.dscr, threshold: 1.25, unit: "x", good: "1.25x+", desc: "SBA lender minimum requirement" },
                { label: "ROI (EBITDA)", value: projections.roi, threshold: 20, unit: "%", good: "20%+", desc: "Healthy return on total investment" },
                { label: "Payback Period", value: projections.breakEvenMonths > 0 ? projections.breakEvenMonths / 12 : 99, threshold: 5, unit: " yrs", good: "Under 5 yrs", desc: "Time to recoup your investment", invert: true },
              ];
              return checks.map(c => {
                const pass = c.invert ? c.value <= c.threshold : c.value >= c.threshold;
                return (
                  <div key={c.label} className="flex items-start gap-3 p-3 rounded-md bg-muted/30">
                    <div className={`mt-0.5 ${pass ? "text-[#22C55E]" : "text-[#FBBF24]"}`}>
                      {pass ? <ThumbsUp className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-sm font-medium">{c.label}</span>
                        <span className={`text-sm font-bold ${pass ? "text-[#22C55E]" : "text-[#FBBF24]"}`}>
                          {c.value === 99 ? "N/A" : `${c.invert ? "" : ""}${c.value.toFixed(c.unit === "x" ? 2 : 1)}${c.unit}`}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">{pass ? c.desc : `Target: ${c.good}`}</p>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
          {(() => {
            const score = [
              projections.cashOnCash >= 15,
              projections.dscr >= 1.25,
              projections.roi >= 20,
              projections.breakEvenMonths > 0 && projections.breakEvenMonths / 12 <= 5,
            ].filter(Boolean).length;
            const verdict = score === 4 ? { text: "Strong Deal", color: "#22C55E", desc: "All key metrics hit industry targets. This looks like a solid investment." }
              : score === 3 ? { text: "Good Deal", color: "#A3E635", desc: "Most metrics are healthy. Minor adjustments could strengthen returns." }
              : score === 2 ? { text: "Fair Deal", color: "#FBBF24", desc: "Some areas need improvement. Consider adjusting costs, pricing, or financing." }
              : { text: "Needs Work", color: "#C8A661", desc: "Several metrics are below targets. Review your assumptions carefully." };
            return (
              <div className="mt-4 p-3 rounded-md border flex items-center gap-3" style={{ borderColor: `${verdict.color}40` }}>
                <Zap className="h-5 w-5 flex-shrink-0" style={{ color: verdict.color }} />
                <div>
                  <span className="font-bold text-sm" style={{ color: verdict.color }}>{verdict.text}</span>
                  <span className="text-xs text-muted-foreground ml-2">({score}/4 metrics passing)</span>
                  <p className="text-xs text-muted-foreground mt-0.5">{verdict.desc}</p>
                </div>
              </div>
            );
          })()}
        </CardContent>
      </Card>

      <Card data-testid="card-sensitivity">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="h-4 w-4 text-[#2BB5B2]" /> Sensitivity Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground mb-3">How changes in key variables affect your monthly cash flow</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="table-sensitivity">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="text-left py-2 pr-2 font-medium">Scenario</th>
                  <th className="text-right py-2 px-2 font-medium">Revenue</th>
                  <th className="text-right py-2 px-2 font-medium">Cash Flow</th>
                  <th className="text-right py-2 pl-2 font-medium">vs. Base</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const baseMonthly = projections.monthlyNetAfterDebt;
                  const baseRevenue = projections.monthlyGross;
                  const baseExpenses = projections.monthlyExpenses;
                  const debt = projections.monthlyPayment;
                  const scenarios = [
                    { name: "Vend price -$0.50", revenue: Math.round(baseRevenue * (avgVendPrice - 0.50) / avgVendPrice) },
                    { name: "Vend price +$0.50", revenue: Math.round(baseRevenue * (avgVendPrice + 0.50) / avgVendPrice) },
                    { name: "Rent +20%", revenue: baseRevenue, expenseAdj: Math.round(propertyType === "lease" ? monthlyRent * 0.2 : 0) },
                    { name: "Rent -20%", revenue: baseRevenue, expenseAdj: Math.round(propertyType === "lease" ? -monthlyRent * 0.2 : 0) },
                    { name: "10% fewer turns/day", revenue: Math.round(baseRevenue * 0.9) },
                    { name: "10% more turns/day", revenue: Math.round(baseRevenue * 1.1) },
                  ];
                  return scenarios.map(s => {
                    const rev = s.revenue;
                    const exp = baseExpenses + (s.expenseAdj || 0);
                    const cashFlow = rev - exp - debt;
                    const diff = cashFlow - baseMonthly;
                    return (
                      <tr key={s.name} className="border-b last:border-0">
                        <td className="py-2 pr-2">{s.name}</td>
                        <td className="text-right py-2 px-2">{formatCurrency(rev)}/mo</td>
                        <td className={`text-right py-2 px-2 font-medium ${cashFlow >= 0 ? "text-[#22C55E]" : "text-destructive"}`}>
                          {formatCurrency(cashFlow)}
                        </td>
                        <td className={`text-right py-2 pl-2 text-xs ${diff >= 0 ? "text-[#22C55E]" : "text-destructive"}`}>
                          {diff >= 0 ? "+" : ""}{formatCurrency(diff)}
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card className="border-[#2BB5B2] bg-gradient-to-r from-[#2BB5B2]/5 to-[#2BB5B2]/10">
        <CardContent className="p-5">
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-5 w-5 text-[#2BB5B2]" />
                <h4 className="font-bold text-lg">Score This Location with CLEANBI</h4>
              </div>
              <p className="text-sm text-muted-foreground mb-3">
                Get a 17-factor location intelligence score — demographics, competition density, foot traffic, and more. See if your planned location is an A, B, or C before you invest.
              </p>
              <Button
                data-testid="cta-cleanbi-planner"
                asChild
                className="gap-2 w-full md:w-auto bg-[#2BB5B2] border-[#2BB5B2] text-white"
              >
                <a href="/cleanbi-explorer">
                  Run CLEANBI Analysis <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-center">
        <Button
          data-testid="button-print-plan"
          variant="outline"
          className="gap-2"
          onClick={() => window.print()}
        >
          <Printer className="h-4 w-4" /> Print Your Plan
        </Button>
      </div>

      <div className="space-y-4 pt-2">
        <h3 className="text-lg font-bold text-center">Ready to Make It Happen?</h3>

        {/* Engineering-Grade Plan upsell — $499 one-time / Pro 3-per-month */}
        <Card className="border-[#2BB5B2] bg-gradient-to-br from-[#2BB5B2]/5 to-[#3B82F6]/10" data-testid="card-plan-upsell">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-md bg-[#2BB5B2]/15 flex-shrink-0">
                <FileText className="h-5 w-5 text-[#2BB5B2]" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-bold text-lg">Get the Engineering-Grade Plan</h4>
                  <Badge variant="outline" className="border-[#2BB5B2]/40 text-[#2BB5B2]">${LAUNDROMAT_PLAN_PRICE_DOLLARS} one-time</Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Banker-grade PDF for your SBA loan, plan reviewer, or contractor. Engineering utility load
                  (gas BTU/hr · electrical amps · water GPM · sewer DFU), MEP narrative, state permit checklist,
                  3-year ramp projection, and risk register. Emailed in 60 seconds.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {[
                { icon: Gauge, label: "Utility load letter" },
                { icon: Wrench, label: "MEP narrative" },
                { icon: Landmark, label: "Permit checklist" },
                { icon: BarChart3, label: "3-yr projection" },
              ].map(f => (
                <div key={f.label} className="flex items-center gap-1.5 text-muted-foreground">
                  <f.icon className="h-3.5 w-3.5 text-[#2BB5B2]" /> {f.label}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="sm:col-span-2 space-y-2">
                <Label htmlFor="plan-address" className="text-xs">Build Address *</Label>
                <Input
                  id="plan-address"
                  data-testid="input-plan-address"
                  placeholder="123 Main St, Springfield, IL"
                  value={planAddress}
                  onChange={e => setPlanAddress(e.target.value)}
                  disabled={planSubmitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="plan-state" className="text-xs">State</Label>
                <Input
                  id="plan-state"
                  data-testid="input-plan-state"
                  placeholder="IL"
                  maxLength={2}
                  value={planState}
                  onChange={e => setPlanState(e.target.value.toUpperCase())}
                  disabled={planSubmitting}
                />
              </div>
            </div>

            {!isPro && (
              <div className="space-y-2">
                <Label htmlFor="plan-email" className="text-xs">Email (for PDF delivery) *</Label>
                <Input
                  id="plan-email"
                  data-testid="input-plan-email"
                  type="email"
                  placeholder="you@example.com"
                  value={planEmail}
                  onChange={e => setPlanEmail(e.target.value)}
                  disabled={planSubmitting}
                />
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              {isPro ? (
                <Button
                  data-testid="button-generate-plan"
                  onClick={handleGeneratePlan}
                  disabled={planSubmitting}
                  className="bg-[#2BB5B2] border-[#2BB5B2] text-white gap-2 flex-1"
                >
                  {planSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crown className="h-4 w-4" />}
                  Generate Plan (Pro · {LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH}/mo)
                </Button>
              ) : (
                <Button
                  data-testid="button-buy-plan"
                  onClick={handleBuyPlan}
                  disabled={planSubmitting}
                  className="bg-[#2BB5B2] border-[#2BB5B2] text-white gap-2 flex-1"
                >
                  {planSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                  Get the ${LAUNDROMAT_PLAN_PRICE_DOLLARS} Engineering Plan
                </Button>
              )}
              {!isPro && (
                <Button
                  data-testid="button-plan-pro-upsell"
                  asChild
                  variant="outline"
                  className="gap-2 sm:flex-none"
                  disabled={planSubmitting}
                >
                  <a href="/pricing">
                    <Crown className="h-4 w-4 text-[#C8A661]" /> Or join Pro · {LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH}/mo
                  </a>
                </Button>
              )}
            </div>

            <p className="text-xs text-muted-foreground italic">
              {isPro
                ? `Pro members get ${LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH} New Build Plans per month included — no extra charge.`
                : `Real MEP engineers charge $3,000–$8,000 for a similar deck. Or join Pro at $149/mo and get ${LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH} every month ($${LAUNDROMAT_PLAN_PRICE_DOLLARS * LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH} value) plus 5 Acquisition Memos and unlimited CLEANBI.`}
            </p>
          </CardContent>
        </Card>

        <Card className="border-[#C8A661] bg-gradient-to-r from-[#C8A661]/5 to-[#C8A661]/10">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="h-5 w-5 text-[#C8A661]" />
                  <h4 className="font-bold text-lg">AAdvantage Laundry Systems</h4>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Full-service partner for your entire build — equipment, funding, store design, consultation, and installation. Factory-direct pricing from Dexter, Continental Girbau, and more. Serving all 50 states.
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {["Equipment", "Funding", "Design", "Installation", "All 50 States"].map(tag => (
                    <Badge key={tag} variant="outline" className="text-xs border-[#C8A661]/40 text-[#C8A661]">
                      <CheckCircle2 className="h-3 w-3 mr-1" /> {tag}
                    </Badge>
                  ))}
                </div>
                <Button
                  data-testid="cta-aadvantage"
                  asChild
                  className="bg-[#C8A661] border-[#C8A661] text-white gap-2 w-full md:w-auto"
                >
                  <a href={AADVANTAGE_LINK} target="_blank" rel="noopener noreferrer">
                    Get Started with AAdvantage <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#2BB5B2]/30">
          <CardContent className="p-5">
            <div className="flex flex-col md:flex-row items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <CircleDollarSign className="h-5 w-5 text-[#2BB5B2]" />
                  <h4 className="font-bold">Explore Other Funding Options</h4>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Compare SBA loans, equipment financing, startup capital, and more. Answer 5 questions to get matched with pre-vetted laundromat lenders.
                </p>
                <Button
                  data-testid="cta-funding-wizard"
                  variant="outline"
                  asChild
                  className="gap-2 w-full md:w-auto"
                >
                  <a href="/funding">
                    Explore Funding Options <ArrowRight className="h-4 w-4" />
                  </a>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground text-center italic mt-4">
        All projections are estimates based on CLA industry benchmarks and are for planning purposes only. Actual results will vary based on location, management, market conditions, and execution. This is not financial advice. Consult with qualified professionals before making investment decisions.
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 py-6 md:py-10">
        <div className="text-center mb-8">
          <Badge variant="outline" className="mb-3 text-[#C8A661] border-[#C8A661]/40">
            <Calculator className="h-3 w-3 mr-1" /> Planning Tool
          </Badge>
          <h1 className="text-3xl md:text-4xl font-bold mb-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            New Laundromat Planner
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Plan your entire laundromat build from scratch. Configure your location, pick equipment, estimate costs, and see real financial projections — all in one place.
          </p>
        </div>

        <div className="flex items-center justify-center gap-1 mb-8 overflow-x-auto">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isComplete = step > s.id;
            return (
              <div key={s.id} className="flex items-center gap-1">
                <button
                  data-testid={`step-${s.id}`}
                  onClick={() => {
                    if (isComplete || isActive) setStep(s.id);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm transition-colors ${
                    isActive ? "bg-[#C8A661] text-white" :
                    isComplete ? "bg-[#C8A661]/15 text-[#C8A661] cursor-pointer" :
                    "text-muted-foreground"
                  }`}
                >
                  {isComplete ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">{s.label}</span>
                </button>
                {i < STEPS.length - 1 && (
                  <ChevronRight className="h-4 w-4 text-muted-foreground/40" />
                )}
              </div>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
            {step === 5 && renderStep5()}
          </motion.div>
        </AnimatePresence>

        {step < 5 && (
          <div className="flex items-center justify-between mt-8 pt-4 border-t">
            <Button
              data-testid="button-back"
              variant="outline"
              onClick={() => setStep(s => Math.max(1, s - 1))}
              disabled={step === 1}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" /> Back
            </Button>
            <Button
              data-testid="button-next"
              onClick={() => setStep(s => Math.min(5, s + 1))}
              disabled={!canProceed}
              className="gap-1 bg-[#C8A661] border-[#C8A661] text-white"
            >
              {step === 4 ? "See Your Plan" : "Continue"} <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
