import { useState, useEffect, useMemo, useRef, Fragment } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { NextCTA } from "@/components/NextCTA";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SquareConnectionPanel } from "@/components/my-laundromat/SquareConnectionPanel";
import { Switch } from "@/components/ui/switch";
import { Mail } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Building2, MapPin, DollarSign, TrendingUp, TrendingDown, Users, Wrench,
  Plus, Star, ShieldCheck, Eye, Footprints, Train, BarChart3, Award,
  Target, Car, Sparkles, ArrowRight, ArrowUp, ArrowDown, Calendar,
  AlertTriangle, CheckCircle2, Clock, Package, Settings, ChevronRight,
  Percent, Activity, Zap, Home, Edit3, Trash2, X, Save, Lock,
  Shield, Search, FileText, Gauge, ExternalLink, Brain, Camera,
  Store, Radar, Tag, Globe, Megaphone, Upload, Image as ImageIcon, Play,
  Stethoscope, ScanLine, Loader2, Share2, CreditCard
} from "lucide-react";
import { EquipmentActionsModal } from "@/components/my-laundromat/EquipmentActionsModal";
import POSCommandCenter from "@/pages/pos-command-center";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import type { OwnerProperty, OwnerFinancialSnapshot, OwnerEquipment } from "@shared/schema";
import { useSubscription } from "@/hooks/useSubscription";
import { MapIntelligenceHub } from "@/components/cleanbi/MapIntelligenceHub";
import heroImg from "@assets/Untitled_design_1772476854498.png";

const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const CHART_COLORS = {
  revenue: "#22C55E", expenses: "#EF4444", net: "#C8A661",
  coin: "#22C55E", wdf: "#3B82F6", delivery: "#A855F7", vending: "#F59E0B", other: "#6B7280",
};

const GRADE_COLORS: Record<string, string> = {
  A: "#22C55E", B: "#A3E635", C: "#FBBF24", "Needs Work": "#C8A661",
};

function formatCurrency(val: number | null | undefined): string {
  if (val == null) return "$0";
  if (Math.abs(val) >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
  if (Math.abs(val) >= 1000) return `$${(val / 1000).toFixed(1)}k`;
  return `$${val.toLocaleString()}`;
}

function formatMonth(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}

const DEMO_PROPERTY: OwnerProperty = {
  id: -1, userId: "demo", name: "Suds & Spin Laundromat", address: "4521 Westheimer Rd, Houston, TX 77027",
  lat: 29.7372, lng: -95.4346, squareFootage: 3200, monthlyRent: 4200,
  leaseExpiry: null, machineCount: 38, yearEstablished: 2019, businessType: "combo",
  purchasePrice: 385000, purchaseDate: null, cleanbiScore: 76, cleanbiGrade: "B",
  cleanbiData: null, photos: null, notes: null,
  createdAt: new Date(), updatedAt: new Date(),
};

function generateDemoFinancials(): any[] {
  const months: any[] = [];
  const base = { coin: 18200, wdf: 5800, delivery: 1400, vending: 650 };
  for (let i = 11; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    const seasonMult = [0.92, 0.95, 1.0, 1.02, 1.05, 1.08, 1.1, 1.08, 1.04, 1.0, 0.96, 0.94][d.getMonth()];
    const growthMult = 1 + (11 - i) * 0.008;
    const coin = Math.round(base.coin * seasonMult * growthMult + (Math.random() - 0.5) * 800);
    const wdf = Math.round(base.wdf * seasonMult * growthMult + (Math.random() - 0.5) * 400);
    const delivery = Math.round(base.delivery * seasonMult * growthMult + (Math.random() - 0.5) * 200);
    const vending = Math.round(base.vending * seasonMult + (Math.random() - 0.5) * 80);
    const grossRevenue = coin + wdf + delivery + vending;
    const utilities = Math.round(3400 + (Math.random() - 0.5) * 300);
    const rent = 4200;
    const labor = Math.round(3200 + (Math.random() - 0.5) * 200);
    const supplies = Math.round(650 + (Math.random() - 0.5) * 100);
    const maintenance = Math.round(580 + (Math.random() - 0.5) * 200);
    const insurance = 420;
    const marketing = Math.round(350 + (Math.random() - 0.5) * 100);
    const otherExpenses = Math.round(280 + (Math.random() - 0.5) * 80);
    const totalExpenses = utilities + rent + labor + supplies + maintenance + insurance + marketing + otherExpenses;
    months.push({
      id: 1000 + i, propertyId: -1, month: d.toISOString(),
      coinRevenue: coin, wdfRevenue: wdf, deliveryRevenue: delivery, vendingRevenue: vending, otherRevenue: 0,
      grossRevenue, utilities, rent, labor, supplies, maintenance, insurance, marketing, otherExpenses,
      netIncome: grossRevenue - totalExpenses, turnsPerDay: 3.8 + Math.random() * 0.6,
      customerCount: Math.round(1100 + Math.random() * 200), createdAt: d,
    });
  }
  return months;
}

const DEMO_EQUIPMENT: OwnerEquipment[] = [
  { id: -1, propertyId: -1, brand: "Dexter", model: "T-600", machineType: "washer", capacity: "40 lb", serialNumber: "DX-T600-4821", purchaseDate: new Date("2019-06-15"), purchasePrice: 12500, condition: "excellent", pricePerCycle: 5.50, avgCyclesPerDay: 6.2, lastServiceDate: new Date("2025-11-10"), createdAt: new Date(), warrantyExpDate: new Date("2027-06-15"), warrantyProvider: "AAdvantage Laundry Systems", warrantyType: "extended", installDate: new Date("2019-06-15"), expectedLifeYears: 15 },
  { id: -2, propertyId: -1, brand: "Dexter", model: "T-450", machineType: "washer", capacity: "30 lb", serialNumber: "DX-T450-3392", purchaseDate: new Date("2019-06-15"), purchasePrice: 9800, condition: "good", pricePerCycle: 4.25, avgCyclesPerDay: 7.1, lastServiceDate: new Date("2025-09-22"), createdAt: new Date(), warrantyExpDate: new Date("2027-06-15"), warrantyProvider: "AAdvantage Laundry Systems", warrantyType: "extended", installDate: new Date("2019-06-15"), expectedLifeYears: 15 },
  { id: -3, propertyId: -1, brand: "Dexter", model: "T-300", machineType: "washer", capacity: "20 lb", serialNumber: "DX-T300-7714", purchaseDate: new Date("2019-06-15"), purchasePrice: 7200, condition: "good", pricePerCycle: 3.50, avgCyclesPerDay: 8.4, lastServiceDate: new Date("2025-10-05"), createdAt: new Date(), warrantyExpDate: new Date("2026-06-01"), warrantyProvider: "AAdvantage Laundry Systems", warrantyType: "manufacturer", installDate: new Date("2019-06-15"), expectedLifeYears: 15 },
  { id: -4, propertyId: -1, brand: "Dexter", model: "DL2x30", machineType: "stack", capacity: "30 lb", serialNumber: "DX-DL2-9901", purchaseDate: new Date("2021-03-20"), purchasePrice: 11200, condition: "excellent", pricePerCycle: 4.00, avgCyclesPerDay: 5.8, lastServiceDate: new Date("2025-12-01"), createdAt: new Date(), warrantyExpDate: new Date("2028-03-20"), warrantyProvider: "AAdvantage Laundry Systems", warrantyType: "extended", installDate: new Date("2021-03-20"), expectedLifeYears: 15 },
  { id: -5, propertyId: -1, brand: "Dexter", model: "T-80", machineType: "dryer", capacity: "80 lb", serialNumber: "DX-T80-2156", purchaseDate: new Date("2019-06-15"), purchasePrice: 8900, condition: "good", pricePerCycle: 0.25, avgCyclesPerDay: 9.0, lastServiceDate: new Date("2025-08-18"), createdAt: new Date(), warrantyExpDate: new Date("2026-04-20"), warrantyProvider: "Dexter Laundry", warrantyType: "manufacturer", installDate: new Date("2019-06-15"), expectedLifeYears: 15 },
  { id: -6, propertyId: -1, brand: "Dexter", model: "T-50", machineType: "dryer", capacity: "50 lb", serialNumber: "DX-T50-6643", purchaseDate: new Date("2019-06-15"), purchasePrice: 6500, condition: "fair", pricePerCycle: 0.25, avgCyclesPerDay: 10.2, lastServiceDate: new Date("2024-12-15"), createdAt: new Date(), warrantyExpDate: null, warrantyProvider: null, warrantyType: "none", installDate: new Date("2019-06-15"), expectedLifeYears: 15 },
  { id: -7, propertyId: -1, brand: "Continental Girbau", model: "EH040", machineType: "washer", capacity: "40 lb", serialNumber: "CG-EH040-1188", purchaseDate: new Date("2022-09-10"), purchasePrice: 13800, condition: "excellent", pricePerCycle: 5.75, avgCyclesPerDay: 5.5, lastServiceDate: new Date("2025-11-28"), createdAt: new Date(), warrantyExpDate: new Date("2027-09-10"), warrantyProvider: "Continental Girbau Inc.", warrantyType: "manufacturer", installDate: new Date("2022-09-10"), expectedLifeYears: 15 },
  { id: -8, propertyId: -1, brand: "Speed Queen", model: "SC20", machineType: "washer", capacity: "20 lb", serialNumber: "SQ-SC20-4420", purchaseDate: new Date("2017-01-22"), purchasePrice: 5500, condition: "fair", pricePerCycle: 3.00, avgCyclesPerDay: 7.8, lastServiceDate: new Date("2025-06-30"), createdAt: new Date(), warrantyExpDate: new Date("2024-01-22"), warrantyProvider: "Speed Queen", warrantyType: "manufacturer", installDate: new Date("2017-01-22"), expectedLifeYears: 12 },
];

function buildDemoValuation() {
  const snapshots = generateDemoFinancials();
  const annualRevenue = snapshots.reduce((s, m) => s + m.grossRevenue, 0);
  const annualExpenses = snapshots.reduce((s, m) => s + m.utilities + m.rent + m.labor + m.supplies + m.maintenance + m.insurance + m.marketing + m.otherExpenses, 0);
  const noi = annualRevenue - annualExpenses;
  const sde = noi + annualRevenue * 0.05;
  const totalEquipmentValue = DEMO_EQUIPMENT.reduce((sum, e) => {
    if (!e.purchasePrice || !e.purchaseDate) return sum;
    const ageYears = (Date.now() - new Date(e.purchaseDate).getTime()) / (365.25 * 24e7);
    return sum + Math.round(e.purchasePrice * (1 - Math.min(1, ageYears / 15) * 0.7));
  }, 0);
  const revenueMultipleLow = annualRevenue * 2.0, revenueMultipleHigh = annualRevenue * 3.5;
  const sdeMultipleLow = sde * 2.0, sdeMultipleHigh = sde * 4.0;
  const capRateLow = noi / 0.12, capRateHigh = noi / 0.06;
  const assetBased = totalEquipmentValue + noi * 1.5;
  const allValues = [revenueMultipleLow, revenueMultipleHigh, sdeMultipleLow, sdeMultipleHigh, capRateLow, capRateHigh, assetBased];
  const avgValue = allValues.reduce((a, b) => a + b, 0) / allValues.length;
  const profitMargin = (noi / annualRevenue) * 100;
  const latestRev = snapshots[snapshots.length - 1]?.grossRevenue || 0;
  const prevRev = snapshots[snapshots.length - 2]?.grossRevenue || 0;
  const revenueGrowth = prevRev > 0 ? ((latestRev - prevRev) / prevRev) * 100 : 0;

  const monthlyTrend = snapshots.map(s => ({
    month: s.month, revenue: s.grossRevenue,
    expenses: s.utilities + s.rent + s.labor + s.supplies + s.maintenance + s.insurance + s.marketing + s.otherExpenses,
    netIncome: s.netIncome, coinRevenue: s.coinRevenue, wdfRevenue: s.wdfRevenue,
    deliveryRevenue: s.deliveryRevenue, vendingRevenue: s.vendingRevenue,
  }));
  let valuationTrend: any[] = [];
  let running: typeof snapshots = [];
  for (const snap of snapshots) {
    running.push(snap);
    const avgRev = (running.reduce((s, r) => s + r.grossRevenue, 0) / running.length) * 12;
    const avgExp = (running.reduce((s, r) => s + r.utilities + r.rent + r.labor + r.supplies + r.maintenance + r.insurance + r.marketing + r.otherExpenses, 0) / running.length) * 12;
    const n = avgRev - avgExp;
    const sd = n + avgRev * 0.05;
    valuationTrend.push({ month: snap.month, value: Math.round((sd * 3.0 + n / 0.09) / 2) });
  }
  return {
    hasData: true,
    valuation: { low: Math.round(Math.min(...allValues)), mid: Math.round(avgValue), high: Math.round(Math.max(...allValues)),
      methods: { revenueMultiple: { low: Math.round(revenueMultipleLow), high: Math.round(revenueMultipleHigh) },
        sdeMultiple: { low: Math.round(sdeMultipleLow), high: Math.round(sdeMultipleHigh) },
        capRate: { low: Math.round(capRateLow), high: Math.round(capRateHigh) },
        assetBased: Math.round(assetBased) } },
    financials: { annualRevenue: Math.round(annualRevenue), annualExpenses: Math.round(annualExpenses),
      noi: Math.round(noi), sde: Math.round(sde), profitMargin: Math.round(profitMargin * 10) / 10,
      revenuePerSqFt: Math.round(annualRevenue / 3200), revenuePerMachine: Math.round(annualRevenue / 38),
      revenueGrowth: Math.round(revenueGrowth * 10) / 10, latestMonthRevenue: latestRev,
      utilityPercent: 14.2, laborPercent: 11.8, rentPercent: 17.1, maintenancePercent: 2.4,
      avgTurnsPerDay: 4.1,
      expenseBreakdown: [
        { category: "Utilities", amount: Math.round(annualExpenses * 0.26), percent: 14.2, industryAvg: 18 },
        { category: "Rent", amount: Math.round(annualExpenses * 0.32), percent: 17.1, industryAvg: 22 },
        { category: "Labor", amount: Math.round(annualExpenses * 0.24), percent: 11.8, industryAvg: 12 },
        { category: "Maintenance", amount: Math.round(annualExpenses * 0.05), percent: 2.4, industryAvg: 5 },
        { category: "Supplies", amount: Math.round(annualExpenses * 0.05), percent: 2.6, industryAvg: 3 },
        { category: "Insurance", amount: Math.round(annualExpenses * 0.04), percent: 1.7, industryAvg: 2 },
        { category: "Marketing", amount: Math.round(annualExpenses * 0.03), percent: 1.4, industryAvg: 2 },
      ] },
    healthScore: 78,
    healthGrade: "B",
    equipment: { count: DEMO_EQUIPMENT.length, totalValue: totalEquipmentValue, items: DEMO_EQUIPMENT },
    trends: { monthly: monthlyTrend, valuation: valuationTrend },
    snapshots: 12, monthsCovered: 12,
  };
}

function ScoreRing({ value, label, color, size = 56 }: { value: number; label: string; color: string; size?: number }) {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4" />
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
            strokeDasharray={circumference} strokeDashoffset={offset} className="transition-all duration-1000" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-black text-white">{value}</span>
        </div>
      </div>
      <span className="text-xs text-white/40 text-center leading-tight">{label}</span>
    </div>
  );
}

function KPICard({ label, value, sub, icon: Icon, color, trend }: {
  label: string; value: string; sub?: string; icon: any; color: string; trend?: number;
}) {
  return (
    <div className="bg-white/[0.04] rounded-xl p-4 border border-white/[0.06]">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}18` }}>
          <Icon className="h-4 w-4" style={{ color }} />
        </div>
        {trend !== undefined && trend !== 0 && (
          <div className={`flex items-center gap-0.5 text-xs font-semibold ${trend > 0 ? "text-green-400" : "text-red-400"}`}>
            {trend > 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
            {Math.abs(trend).toFixed(1)}%
          </div>
        )}
      </div>
      <p className="text-xl font-black text-white leading-none mb-1">{value}</p>
      <p className="text-xs text-white/40 leading-tight">{label}</p>
      {sub && <p className="text-xs text-white/25 mt-0.5">{sub}</p>}
    </div>
  );
}

function TierGate({ feature, requiredTier, children }: { feature: string; requiredTier: string; children: React.ReactNode }) {
  const { hasFeatureAccess } = useSubscription();
  const hasAccess = hasFeatureAccess(feature);
  if (hasAccess) return <>{children}</>;
  return (
    <div className="relative">
      <div className="pointer-events-none select-none opacity-30 blur-[2px]">{children}</div>
      <div className="absolute inset-0 flex items-center justify-center z-10">
        <div className="bg-[#0A1628]/95 rounded-xl p-6 border border-[#C8A661]/30 text-center max-w-sm mx-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3" style={{ backgroundColor: "rgba(200,166,97,0.15)" }}>
            <Lock className="h-6 w-6 text-[#C8A661]" />
          </div>
          <p className="text-sm font-bold text-white mb-1">{requiredTier} Feature</p>
          <p className="text-xs text-white/40 mb-4">Upgrade to {requiredTier} to unlock this feature</p>
          <Link href="/pricing">
            <Button size="sm" style={{ backgroundColor: "#C8A661", color: "#0A1628" }} className="font-bold" data-testid={`button-upgrade-${feature}`}>
              View Plans <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

function DemoBanner({ onExit }: { onExit: () => void }) {
  return (
    <div className="bg-gradient-to-r from-[#C8A661]/20 via-[#C8A661]/10 to-[#C8A661]/20 border-b border-[#C8A661]/20 px-4 py-2.5">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Play className="h-4 w-4 text-[#C8A661]" />
          <span className="text-sm font-bold text-[#C8A661]">Interactive Demo</span>
          <span className="text-xs text-white/40">Exploring: Suds & Spin Laundromat, Houston TX</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-[#C8A661]/15 text-[#C8A661]">Sample Data</Badge>
          <Button size="sm" variant="outline" className="border-[#C8A661]/30 text-[#C8A661]" onClick={onExit} data-testid="button-exit-demo">
            <X className="h-3 w-3 mr-1" /> Exit Demo
          </Button>
        </div>
      </div>
    </div>
  );
}

function AddPropertyModal({ open, onOpenChange, onSuccess }: {
  open: boolean; onOpenChange: (v: boolean) => void; onSuccess: () => void;
}) {
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "", address: "", squareFootage: "", machineCount: "", monthlyRent: "",
    yearEstablished: "", businessType: "coin", purchasePrice: "", notes: "",
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/my-laundromat/properties", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties"] });
      // Mark first-run wizard complete (best-effort — never block on this)
      apiRequest("POST", "/api/my-laundromat/onboarding-complete", {})
        .catch(() => {})
        .finally(() => queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/onboarding-status"] }));
      toast({ title: "Property added", description: "Your laundromat has been added successfully." });
      onSuccess();
      onOpenChange(false);
      setStep(1);
      setForm({ name: "", address: "", squareFootage: "", machineCount: "", monthlyRent: "", yearEstablished: "", businessType: "coin", purchasePrice: "", notes: "" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const handleSubmit = () => {
    createMutation.mutate({
      name: form.name, address: form.address,
      squareFootage: form.squareFootage ? parseInt(form.squareFootage) : null,
      machineCount: form.machineCount ? parseInt(form.machineCount) : null,
      monthlyRent: form.monthlyRent ? parseInt(form.monthlyRent) : null,
      yearEstablished: form.yearEstablished ? parseInt(form.yearEstablished) : null,
      businessType: form.businessType,
      purchasePrice: form.purchasePrice ? parseInt(form.purchasePrice) : null,
      notes: form.notes || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-[#0A1628] border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#C8A661]" />
            Add Your Laundromat
          </DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-2 mb-4">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2 flex-1">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold
                ${step >= s ? "bg-[#C8A661] text-[#0A1628]" : "bg-white/10 text-white/30"}`}>
                {s}
              </div>
              {s < 3 && <div className={`flex-1 h-0.5 ${step > s ? "bg-[#C8A661]" : "bg-white/10"}`} />}
            </div>
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <Label className="text-white/60 text-xs">Business Name</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" placeholder="My Laundromat"
                value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="input-property-name" />
            </div>
            <div>
              <Label className="text-white/60 text-xs">Address</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" placeholder="123 Main St, City, ST"
                value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} data-testid="input-property-address" />
            </div>
            <Button className="w-full font-bold" style={{ backgroundColor: "#C8A661", color: "#0A1628" }}
              disabled={!form.name || !form.address} onClick={() => setStep(2)} data-testid="button-property-next-1">
              Continue <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-white/60 text-xs">Square Footage</Label>
                <Input className="bg-white/5 border-white/10 text-white mt-1" type="number" placeholder="2,500"
                  value={form.squareFootage} onChange={(e) => setForm({ ...form, squareFootage: e.target.value })} data-testid="input-property-sqft" />
              </div>
              <div>
                <Label className="text-white/60 text-xs">Machine Count</Label>
                <Input className="bg-white/5 border-white/10 text-white mt-1" type="number" placeholder="30"
                  value={form.machineCount} onChange={(e) => setForm({ ...form, machineCount: e.target.value })} data-testid="input-property-machines" />
              </div>
              <div>
                <Label className="text-white/60 text-xs">Monthly Rent</Label>
                <Input className="bg-white/5 border-white/10 text-white mt-1" type="number" placeholder="3500"
                  value={form.monthlyRent} onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })} data-testid="input-property-rent" />
              </div>
              <div>
                <Label className="text-white/60 text-xs">Year Established</Label>
                <Input className="bg-white/5 border-white/10 text-white mt-1" type="number" placeholder="2018"
                  value={form.yearEstablished} onChange={(e) => setForm({ ...form, yearEstablished: e.target.value })} data-testid="input-property-year" />
              </div>
            </div>
            <div>
              <Label className="text-white/60 text-xs">Business Type</Label>
              <Select value={form.businessType} onValueChange={(v) => setForm({ ...form, businessType: v })}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1" data-testid="select-business-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="coin">Self-Service (Coin/Card)</SelectItem>
                  <SelectItem value="wdf">Wash-Dry-Fold</SelectItem>
                  <SelectItem value="combo">Combo (Self-Service + WDF)</SelectItem>
                  <SelectItem value="pickup">Full Service + Pickup/Delivery</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 border-white/10 text-white/60" onClick={() => setStep(1)}>Back</Button>
              <Button className="flex-1 font-bold" style={{ backgroundColor: "#C8A661", color: "#0A1628" }} onClick={() => setStep(3)} data-testid="button-property-next-2">
                Continue <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <Label className="text-white/60 text-xs">Purchase Price (optional)</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" type="number" placeholder="350000"
                value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })} data-testid="input-property-price" />
            </div>
            <div>
              <Label className="text-white/60 text-xs">Notes (optional)</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" placeholder="Any notes about your location..."
                value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} data-testid="input-property-notes" />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 border-white/10 text-white/60" onClick={() => setStep(2)}>Back</Button>
              <Button className="flex-1 font-bold" style={{ backgroundColor: "#C8A661", color: "#0A1628" }}
                onClick={handleSubmit} disabled={createMutation.isPending} data-testid="button-property-create">
                {createMutation.isPending ? "Creating..." : "Add My Laundromat"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function AddFinancialModal({ propertyId, open, onOpenChange }: {
  propertyId: number; open: boolean; onOpenChange: (v: boolean) => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    month: new Date().toISOString().slice(0, 7),
    coinRevenue: "", wdfRevenue: "", deliveryRevenue: "", vendingRevenue: "", otherRevenue: "",
    utilities: "", rent: "", labor: "", supplies: "", maintenance: "", insurance: "", marketing: "", otherExpenses: "",
    turnsPerDay: "", customerCount: "",
  });
  const [pullingSquare, setPullingSquare] = useState(false);

  // Auto-pull this month's real card revenue from the owner's connected Square
  // account straight into the Self-Service revenue field, so the live valuation
  // runs on real POS data instead of typed estimates. Card-only and net of
  // refunds — we tell the owner to add any cash not run through Square.
  const pullFromSquare = async () => {
    setPullingSquare(true);
    try {
      const res = await apiRequest("GET", `/api/integrations/square/monthly?month=${encodeURIComponent(form.month)}`);
      const data = await res.json();
      if (!data?.hasData) {
        toast({ title: "No Square data for this month", description: "Open the Square panel below and run Sync first, then try again." });
        return;
      }
      const dollars = Math.round((data.netCents || 0) / 100);
      setForm((prev) => ({ ...prev, coinRevenue: String(dollars) }));
      toast({ title: "Pulled from Square", description: `$${dollars.toLocaleString()} card revenue (net of refunds) for ${form.month}. Add any cash not run through Square.` });
    } catch (e: any) {
      toast({ title: "Square pull failed", description: e?.message || "Could not reach Square data.", variant: "destructive" });
    } finally {
      setPullingSquare(false);
    }
  };

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", `/api/my-laundromat/properties/${propertyId}/financials`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "financials"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "valuation"] });
      toast({ title: "Financials saved", description: "Monthly snapshot recorded." });
      onOpenChange(false);
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const handleSubmit = () => {
    const num = (v: string) => v ? parseInt(v) : 0;
    mutation.mutate({
      month: `${form.month}-01T00:00:00Z`,
      coinRevenue: num(form.coinRevenue), wdfRevenue: num(form.wdfRevenue),
      deliveryRevenue: num(form.deliveryRevenue), vendingRevenue: num(form.vendingRevenue),
      otherRevenue: num(form.otherRevenue), utilities: num(form.utilities), rent: num(form.rent),
      labor: num(form.labor), supplies: num(form.supplies), maintenance: num(form.maintenance),
      insurance: num(form.insurance), marketing: num(form.marketing), otherExpenses: num(form.otherExpenses),
      turnsPerDay: form.turnsPerDay ? parseFloat(form.turnsPerDay) : null,
      customerCount: form.customerCount ? parseInt(form.customerCount) : null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl bg-[#0A1628] border-white/10 text-white max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-[#22C55E]" />
            Add Monthly Financials
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
              <Label className="text-white/60 text-xs">Month</Label>
              <Button type="button" size="sm" variant="outline" onClick={pullFromSquare} disabled={pullingSquare}
                className="border-[#C8A661]/30 text-[#C8A661]" data-testid="button-pull-square">
                <CreditCard className="h-3 w-3 mr-1.5" />
                {pullingSquare ? "Pulling..." : "Pull from Square"}
              </Button>
            </div>
            <Input className="bg-white/5 border-white/10 text-white" type="month"
              value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} data-testid="input-financial-month" />
            <p className="text-[11px] text-white/35 mt-1">Auto-fills Self-Service revenue from your connected Square account (card sales, net of refunds). Add cash separately.</p>
          </div>

          <div>
            <p className="text-xs font-bold text-[#22C55E] uppercase tracking-wider mb-2">Revenue</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "coinRevenue", label: "Self-Service (Coin/Card)" },
                { key: "wdfRevenue", label: "Wash-Dry-Fold" },
                { key: "deliveryRevenue", label: "Pickup & Delivery" },
                { key: "vendingRevenue", label: "Vending / ATM" },
                { key: "otherRevenue", label: "Other Revenue" },
              ].map((f) => (
                <div key={f.key}>
                  <Label className="text-white/40 text-xs">{f.label}</Label>
                  <Input className="bg-white/5 border-white/10 text-white mt-0.5" type="number" placeholder="0"
                    value={(form as any)[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    data-testid={`input-financial-${f.key}`} />
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-red-400 uppercase tracking-wider mb-2">Expenses</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "utilities", label: "Utilities" }, { key: "rent", label: "Rent / Lease" },
                { key: "labor", label: "Labor" }, { key: "supplies", label: "Supplies" },
                { key: "maintenance", label: "Maintenance" }, { key: "insurance", label: "Insurance" },
                { key: "marketing", label: "Marketing" }, { key: "otherExpenses", label: "Other Expenses" },
              ].map((f) => (
                <div key={f.key}>
                  <Label className="text-white/40 text-xs">{f.label}</Label>
                  <Input className="bg-white/5 border-white/10 text-white mt-0.5" type="number" placeholder="0"
                    value={(form as any)[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    data-testid={`input-financial-${f.key}`} />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-white/40 text-xs">Avg Turns/Day</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-0.5" type="number" step="0.1" placeholder="3.5"
                value={form.turnsPerDay} onChange={(e) => setForm({ ...form, turnsPerDay: e.target.value })} data-testid="input-financial-tpd" />
            </div>
            <div>
              <Label className="text-white/40 text-xs">Customer Count</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-0.5" type="number" placeholder="1200"
                value={form.customerCount} onChange={(e) => setForm({ ...form, customerCount: e.target.value })} data-testid="input-financial-customers" />
            </div>
          </div>

          <Button className="w-full font-bold" style={{ backgroundColor: "#C8A661", color: "#0A1628" }}
            onClick={handleSubmit} disabled={mutation.isPending} data-testid="button-save-financials">
            {mutation.isPending ? "Saving..." : "Save Monthly Snapshot"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface EquipmentFormPrefill {
  brand?: string; model?: string; machineType?: string; capacity?: string;
  serialNumber?: string; purchaseDate?: string; purchasePrice?: string;
}

const KNOWN_BRANDS = ["Dexter", "Speed Queen", "Continental Girbau", "Maytag", "Wascomat", "IPSO", "Huebsch", "LG Commercial", "Samsung Commercial"];
function normalizeBrand(b?: string | null): string {
  if (!b) return "";
  const lower = b.toLowerCase().trim();
  for (const known of KNOWN_BRANDS) {
    const words = known.toLowerCase().split(" ");
    if (words.some((w) => w.length >= 3 && lower.includes(w))) return known;
  }
  return "Other";
}

function AddEquipmentModal({ propertyId, open, onOpenChange, initialValues }: {
  propertyId: number; open: boolean; onOpenChange: (v: boolean) => void;
  initialValues?: EquipmentFormPrefill;
}) {
  const { toast } = useToast();
  const blank = {
    brand: "", model: "", machineType: "washer", capacity: "",
    serialNumber: "", purchaseDate: "", purchasePrice: "", condition: "good",
    pricePerCycle: "", avgCyclesPerDay: "",
    warrantyExpDate: "", warrantyProvider: "", warrantyType: "manufacturer",
    installDate: "", expectedLifeYears: "15",
  };
  const [form, setForm] = useState(blank);

  useEffect(() => {
    if (open) {
      setForm({
        ...blank,
        brand: normalizeBrand(initialValues?.brand) || "",
        model: initialValues?.model || "",
        machineType: initialValues?.machineType || "washer",
        capacity: initialValues?.capacity || "",
        serialNumber: initialValues?.serialNumber || "",
        purchaseDate: initialValues?.purchaseDate || "",
        purchasePrice: initialValues?.purchasePrice || "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialValues?.brand, initialValues?.model, initialValues?.serialNumber]);

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", `/api/my-laundromat/properties/${propertyId}/equipment`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "equipment"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "valuation"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "maintenance-summary"] });
      toast({ title: "Equipment added", description: "Machine added to your inventory." });
      onOpenChange(false);
      setForm({ brand: "", model: "", machineType: "washer", capacity: "", serialNumber: "", purchaseDate: "", purchasePrice: "", condition: "good", pricePerCycle: "", avgCyclesPerDay: "", warrantyExpDate: "", warrantyProvider: "", warrantyType: "manufacturer", installDate: "", expectedLifeYears: "15" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const handleSubmit = () => {
    mutation.mutate({
      brand: form.brand, model: form.model || null, machineType: form.machineType,
      capacity: form.capacity || null, serialNumber: form.serialNumber || null,
      purchaseDate: form.purchaseDate || null,
      purchasePrice: form.purchasePrice ? parseInt(form.purchasePrice) : null,
      condition: form.condition,
      pricePerCycle: form.pricePerCycle ? parseFloat(form.pricePerCycle) : null,
      avgCyclesPerDay: form.avgCyclesPerDay ? parseFloat(form.avgCyclesPerDay) : null,
      warrantyExpDate: form.warrantyExpDate || null,
      warrantyProvider: form.warrantyProvider || null,
      warrantyType: form.warrantyType || "manufacturer",
      installDate: form.installDate || null,
      expectedLifeYears: form.expectedLifeYears ? parseInt(form.expectedLifeYears) : 15,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-[#0A1628] border-white/10 text-white max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Wrench className="h-5 w-5 text-[#C8A661]" />
            Add Equipment
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-white/60 text-xs">Brand</Label>
              <Select value={form.brand} onValueChange={(v) => setForm({ ...form, brand: v })}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1" data-testid="select-equipment-brand">
                  <SelectValue placeholder="Select brand" />
                </SelectTrigger>
                <SelectContent>
                  {["Dexter", "Speed Queen", "Continental Girbau", "Maytag", "Wascomat", "IPSO", "Huebsch", "LG Commercial", "Samsung Commercial", "Other"].map(b => (
                    <SelectItem key={b} value={b}>{b}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white/60 text-xs">Type</Label>
              <Select value={form.machineType} onValueChange={(v) => setForm({ ...form, machineType: v })}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1" data-testid="select-equipment-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="washer">Washer</SelectItem>
                  <SelectItem value="dryer">Dryer</SelectItem>
                  <SelectItem value="stack">Stack (Washer/Dryer)</SelectItem>
                  <SelectItem value="folder">Folder</SelectItem>
                  <SelectItem value="ironer">Ironer</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-white/60 text-xs">Model</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" placeholder="T-300"
                value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} data-testid="input-equipment-model" />
            </div>
            <div>
              <Label className="text-white/60 text-xs">Capacity</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" placeholder="20 lb"
                value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} data-testid="input-equipment-capacity" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-white/60 text-xs">Serial Number</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" placeholder="SN-12345"
                value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} data-testid="input-equipment-serial" />
            </div>
            <div>
              <Label className="text-white/60 text-xs">Condition</Label>
              <Select value={form.condition} onValueChange={(v) => setForm({ ...form, condition: v })}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1" data-testid="select-equipment-condition">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="excellent">Excellent</SelectItem>
                  <SelectItem value="good">Good</SelectItem>
                  <SelectItem value="fair">Fair</SelectItem>
                  <SelectItem value="poor">Poor</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-white/60 text-xs">Purchase Price ($)</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" type="number" placeholder="8500"
                value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })} data-testid="input-equipment-price" />
            </div>
            <div>
              <Label className="text-white/60 text-xs">Purchase Date</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" type="date"
                value={form.purchaseDate} onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })} data-testid="input-equipment-date" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-white/60 text-xs">Price Per Cycle ($)</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" type="number" step="0.25" placeholder="3.50"
                value={form.pricePerCycle} onChange={(e) => setForm({ ...form, pricePerCycle: e.target.value })} data-testid="input-equipment-ppc" />
            </div>
            <div>
              <Label className="text-white/60 text-xs">Avg Cycles/Day</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" type="number" step="0.5" placeholder="4.5"
                value={form.avgCyclesPerDay} onChange={(e) => setForm({ ...form, avgCyclesPerDay: e.target.value })} data-testid="input-equipment-cpd" />
            </div>
          </div>

          <div className="border-t border-white/[0.06] pt-4 mt-2">
            <p className="text-xs font-bold text-[#C8A661] uppercase tracking-wider mb-3">Warranty & Lifecycle</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-white/60 text-xs">Install Date</Label>
                <Input className="bg-white/5 border-white/10 text-white mt-1" type="date"
                  value={form.installDate} onChange={(e) => setForm({ ...form, installDate: e.target.value })} data-testid="input-equipment-install-date" />
              </div>
              <div>
                <Label className="text-white/60 text-xs">Expected Life (Years)</Label>
                <Input className="bg-white/5 border-white/10 text-white mt-1" type="number" placeholder="15"
                  value={form.expectedLifeYears} onChange={(e) => setForm({ ...form, expectedLifeYears: e.target.value })} data-testid="input-equipment-life" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <Label className="text-white/60 text-xs">Warranty Expires</Label>
                <Input className="bg-white/5 border-white/10 text-white mt-1" type="date"
                  value={form.warrantyExpDate} onChange={(e) => setForm({ ...form, warrantyExpDate: e.target.value })} data-testid="input-equipment-warranty-exp" />
              </div>
              <div>
                <Label className="text-white/60 text-xs">Warranty Type</Label>
                <Select value={form.warrantyType} onValueChange={(v) => setForm({ ...form, warrantyType: v })}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1" data-testid="select-warranty-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manufacturer">Manufacturer</SelectItem>
                    <SelectItem value="extended">Extended</SelectItem>
                    <SelectItem value="distributor">Distributor</SelectItem>
                    <SelectItem value="none">None</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-3">
              <Label className="text-white/60 text-xs">Warranty Provider</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" placeholder="AAdvantage Laundry Systems"
                value={form.warrantyProvider} onChange={(e) => setForm({ ...form, warrantyProvider: e.target.value })} data-testid="input-warranty-provider" />
            </div>
          </div>

          <Button className="w-full font-bold" style={{ backgroundColor: "#C8A661", color: "#0A1628" }}
            onClick={handleSubmit} disabled={mutation.isPending || !form.brand} data-testid="button-save-equipment">
            {mutation.isPending ? "Adding..." : "Add Machine"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ScanToAddModal({ open, onOpenChange, onExtracted }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onExtracted: (prefill: EquipmentFormPrefill) => void;
}) {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (!open) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setFile(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const scanMutation = useMutation({
    mutationFn: async (img: File) => {
      const fd = new FormData();
      fd.append("image", img);
      const res = await fetch("/api/machine-scanner/scan", {
        method: "POST",
        body: fd,
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || json.error || "Scan failed");
      }
      return json;
    },
    onSuccess: (data: any) => {
      const ext = data.extraction || {};
      const purchaseDate = ext.yearManufactured ? `${ext.yearManufactured}-01-01` : "";
      onExtracted({
        brand: ext.brand || "",
        model: ext.model || "",
        machineType: ext.machineType || "washer",
        capacity: ext.capacity || "",
        serialNumber: ext.serialNumber || "",
        purchaseDate,
      });
      onOpenChange(false);
      toast({
        title: "Machine scanned",
        description: `Found ${ext.brand || "machine"} ${ext.model || ""}. Review the prefilled fields and save.`,
      });
    },
    onError: (e: any) => {
      toast({ title: "Scan failed", description: e.message || "Try again or enter manually", variant: "destructive" });
    },
  });

  const handleFile = (f: File | undefined) => {
    if (!f) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-[#0A1628] border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Camera className="h-4 w-4 text-[#C8A661]" />
            Scan Machine Label
          </DialogTitle>
          <DialogDescription className="text-white/50">
            Photograph the machine's data plate. We'll extract brand, model, serial, and capacity.
          </DialogDescription>
        </DialogHeader>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
          data-testid="input-scan-file"
        />

        {!previewUrl ? (
          <Button
            variant="outline"
            onClick={() => fileRef.current?.click()}
            className="w-full border-dashed border-white/15 text-white/70 h-32 flex-col gap-2"
            data-testid="button-scan-capture"
          >
            <Camera className="h-6 w-6" />
            <span>Take Photo or Upload</span>
            <span className="text-[10px] text-white/40">Mobile uses rear camera</span>
          </Button>
        ) : (
          <div className="space-y-3">
            <img src={previewUrl} alt="Machine label" className="w-full max-h-64 object-contain rounded-lg border border-white/[0.06]" data-testid="img-scan-preview" />
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} className="border-white/10 text-white/60" data-testid="button-scan-replace">
                Replace
              </Button>
              <Button
                onClick={() => file && scanMutation.mutate(file)}
                disabled={scanMutation.isPending || !file}
                style={{ backgroundColor: "#C8A661", color: "#0A1628" }}
                className="flex-1"
                data-testid="button-scan-analyze"
              >
                {scanMutation.isPending ? (
                  <><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Analyzing…</>
                ) : (
                  <><ScanLine className="h-3 w-3 mr-1" /> Scan & Prefill</>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function AddMaintenanceLogModal({ equipmentId, propertyId, open, onOpenChange }: {
  equipmentId: number; propertyId: number; open: boolean; onOpenChange: (v: boolean) => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    logType: "repair", title: "", description: "", cost: "",
    partNumbers: "", technicianName: "", completedAt: new Date().toISOString().split("T")[0],
    nextDueDate: "",
  });

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", `/api/my-laundromat/equipment/${equipmentId}/maintenance`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/equipment", equipmentId, "maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "maintenance-summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "valuation"] });
      toast({ title: "Maintenance logged", description: "Record added to this machine's history." });
      onOpenChange(false);
      setForm({ logType: "repair", title: "", description: "", cost: "", partNumbers: "", technicianName: "", completedAt: new Date().toISOString().split("T")[0], nextDueDate: "" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const handleSubmit = () => {
    if (!form.title.trim()) return;
    mutation.mutate({
      logType: form.logType,
      title: form.title.trim(),
      description: form.description.trim() || null,
      cost: form.cost ? Math.round(parseFloat(form.cost) * 100) : null,
      partNumbers: form.partNumbers ? form.partNumbers.split(",").map(p => p.trim()).filter(Boolean) : null,
      technicianName: form.technicianName.trim() || null,
      completedAt: form.completedAt || null,
      nextDueDate: form.nextDueDate || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-[#0A1628] border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#2BB5B2]" />
            Log Maintenance
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-white/60 text-xs">Type</Label>
              <Select value={form.logType} onValueChange={(v) => setForm({ ...form, logType: v })}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1" data-testid="select-maint-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="repair">Repair</SelectItem>
                  <SelectItem value="preventive">Preventive Maintenance</SelectItem>
                  <SelectItem value="inspection">Inspection</SelectItem>
                  <SelectItem value="part_replacement">Part Replacement</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white/60 text-xs">Date</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" type="date"
                value={form.completedAt} onChange={(e) => setForm({ ...form, completedAt: e.target.value })} data-testid="input-maint-date" />
            </div>
          </div>
          <div>
            <Label className="text-white/60 text-xs">Title</Label>
            <Input className="bg-white/5 border-white/10 text-white mt-1" placeholder="Replaced drain valve"
              value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-testid="input-maint-title" />
          </div>
          <div>
            <Label className="text-white/60 text-xs">Description (optional)</Label>
            <Input className="bg-white/5 border-white/10 text-white mt-1" placeholder="Drain valve was leaking during spin cycle..."
              value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} data-testid="input-maint-desc" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-white/60 text-xs">Cost ($)</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" type="number" step="0.01" placeholder="185.00"
                value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} data-testid="input-maint-cost" />
            </div>
            <div>
              <Label className="text-white/60 text-xs">Technician</Label>
              <Input className="bg-white/5 border-white/10 text-white mt-1" placeholder="Tony M."
                value={form.technicianName} onChange={(e) => setForm({ ...form, technicianName: e.target.value })} data-testid="input-maint-tech" />
            </div>
          </div>
          <div>
            <Label className="text-white/60 text-xs">Part Numbers (comma-separated)</Label>
            <Input className="bg-white/5 border-white/10 text-white mt-1" placeholder="8182634, 9862312"
              value={form.partNumbers} onChange={(e) => setForm({ ...form, partNumbers: e.target.value })} data-testid="input-maint-parts" />
          </div>
          <div>
            <Label className="text-white/60 text-xs">Next Service Due (optional)</Label>
            <Input className="bg-white/5 border-white/10 text-white mt-1" type="date"
              value={form.nextDueDate} onChange={(e) => setForm({ ...form, nextDueDate: e.target.value })} data-testid="input-maint-next-due" />
          </div>
          <Button className="w-full font-bold" style={{ backgroundColor: "#2BB5B2", color: "#0A1628" }}
            onClick={handleSubmit} disabled={mutation.isPending || !form.title.trim()} data-testid="button-save-maintenance">
            {mutation.isPending ? "Saving..." : "Log Maintenance"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EquipmentMaintenanceHistory({ equipmentId, propertyId, isDemo }: { equipmentId: number; propertyId: number; isDemo: boolean }) {
  const { data: logs, isLoading } = useQuery<any[]>({
    queryKey: ["/api/my-laundromat/equipment", equipmentId, "maintenance"],
    enabled: equipmentId > 0 && !isDemo,
  });
  const { toast } = useToast();
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => { const res = await apiRequest("DELETE", `/api/my-laundromat/maintenance/${id}`); return res.json(); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/equipment", equipmentId, "maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "maintenance-summary"] });
      toast({ title: "Log removed" });
    },
  });

  const demoLogs = isDemo ? [
    { id: 1, logType: "repair", title: "Replaced drain valve", description: "Drain valve leaking during spin cycle. Replaced with OEM part.", cost: 18500, technicianName: "Tony M.", completedAt: "2025-12-15T00:00:00Z", partNumbers: ["8182634"] },
    { id: 2, logType: "preventive", title: "Quarterly bearing inspection", description: "All bearings within spec. Lubricated per maintenance schedule.", cost: 7500, technicianName: "Tony M.", completedAt: "2025-11-01T00:00:00Z", nextDueDate: "2026-02-01T00:00:00Z" },
    { id: 3, logType: "part_replacement", title: "Belt replacement", description: "Drive belt showing wear. Proactive replacement.", cost: 12000, technicianName: "Mike R.", completedAt: "2025-09-20T00:00:00Z", partNumbers: ["9862312"] },
  ] : [];

  const items = isDemo ? demoLogs : (logs || []);
  if (isLoading && !isDemo) return <div className="px-4 py-2"><Skeleton className="h-8 w-full" /></div>;
  if (items.length === 0) return <p className="text-xs text-white/25 px-4 py-2">No maintenance records yet</p>;

  const typeIcons: Record<string, string> = { repair: "R", preventive: "PM", inspection: "I", part_replacement: "P" };
  const typeColors: Record<string, string> = { repair: "#EF4444", preventive: "#22C55E", inspection: "#3B82F6", part_replacement: "#F59E0B" };

  return (
    <div className="space-y-2 px-4 pb-3">
      {items.map((log: any) => (
        <div key={log.id} className="flex items-start gap-3 bg-white/[0.02] rounded-lg p-3 group" data-testid={`maint-log-${log.id}`}>
          <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 text-[9px] font-black"
            style={{ backgroundColor: `${typeColors[log.logType] || "#6B7280"}15`, color: typeColors[log.logType] || "#6B7280" }}>
            {typeIcons[log.logType] || "?"}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-white">{log.title}</span>
              {log.cost > 0 && <span className="text-xs font-bold text-[#C8A661]">${(log.cost / 100).toFixed(2)}</span>}
            </div>
            {log.description && <p className="text-xs text-white/30 mt-0.5 line-clamp-2">{log.description}</p>}
            <div className="flex items-center gap-3 mt-1 text-xs text-white/20 flex-wrap">
              {log.completedAt && <span>{new Date(log.completedAt).toLocaleDateString()}</span>}
              {log.technicianName && <span>Tech: {log.technicianName}</span>}
              {log.partNumbers?.length > 0 && <span>Parts: {log.partNumbers.join(", ")}</span>}
            </div>
          </div>
          {!isDemo && (
            <Button size="icon" variant="ghost" className="h-6 w-6 text-white/10 invisible group-hover:visible"
              onClick={() => deleteMutation.mutate(log.id)} aria-label="Delete log entry" data-testid={`button-delete-log-${log.id}`}>
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}

function PhotoGallerySection({ property, isDemo }: { property: OwnerProperty; isDemo: boolean }) {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const photos = property.photos || [];

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("photo", file);
      const res = await fetch(`/api/my-laundromat/properties/${property.id}/photos`, {
        method: "POST", body: formData, credentials: "include",
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties"] });
      toast({ title: "Photo uploaded" });
    },
    onError: () => toast({ title: "Upload failed", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (url: string) => {
      const res = await apiRequest("DELETE", `/api/my-laundromat/properties/${property.id}/photos`, { url });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties"] });
      toast({ title: "Photo removed" });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadMutation.mutate(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-[#C8A661]" />
          <span className="text-sm font-bold text-white uppercase tracking-wider">Property Photos</span>
          {photos.length > 0 && <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-white/[0.06] text-white/40">{photos.length}</Badge>}
        </div>
        {!isDemo && (
          <>
            <Button size="sm" style={{ backgroundColor: "#C8A661", color: "#0A1628" }}
              onClick={() => fileRef.current?.click()} disabled={uploadMutation.isPending} data-testid="button-upload-photo">
              <Upload className="h-3 w-3 mr-1" /> {uploadMutation.isPending ? "Uploading..." : "Upload Photo"}
            </Button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
          </>
        )}
      </div>

      {photos.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {photos.map((url, i) => (
            <div key={i} className="relative group rounded-xl overflow-hidden border border-white/[0.06] aspect-video">
              <img src={url} alt={`Property photo ${i + 1}`} className="w-full h-full object-cover" loading="lazy" />
              {!isDemo && (
                <div className="absolute top-2 right-2 invisible group-hover:visible">
                  <Button size="icon" variant="ghost" className="h-7 w-7 bg-black/60 text-white"
                    onClick={() => deleteMutation.mutate(url)} aria-label="Delete photo" data-testid={`button-delete-photo-${i}`}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white/[0.03] rounded-xl p-6 text-center border border-white/[0.06]">
          <ImageIcon className="h-8 w-8 mx-auto mb-2 text-white/15" />
          <p className="text-sm text-white/40">{isDemo ? "Photos would appear here" : "No photos yet"}</p>
          {!isDemo && <p className="text-xs text-white/25 mt-1">Upload photos of your storefront, interior, and equipment</p>}
        </div>
      )}
    </div>
  );
}

function LocationMapSection({ property, competitorData, isDemo }: { property: OwnerProperty; competitorData: any; isDemo: boolean }) {
  const lat = property.lat || 29.7372;
  const lng = property.lng || -95.4346;

  const demoCompetitors = [
    { id: "c1", name: "WashWorld Express", lat: lat + 0.006, lng: lng - 0.005, rating: 4.3, reviewCount: 186, distance: 0.4 },
    { id: "c2", name: "Spin City Laundry", lat: lat - 0.01, lng: lng + 0.008, rating: 3.8, reviewCount: 92, distance: 0.9 },
    { id: "c3", name: "QuickWash 24hr", lat: lat + 0.015, lng: lng + 0.012, rating: 4.1, reviewCount: 143, distance: 1.2 },
    { id: "c4", name: "Clean Machines Laundromat", lat: lat - 0.02, lng: lng - 0.018, rating: 3.2, reviewCount: 41, distance: 1.8 },
    { id: "c5", name: "Fresh Start Wash & Fold", lat: lat + 0.025, lng: lng - 0.02, rating: 4.5, reviewCount: 210, distance: 2.1 },
    { id: "c6", name: "Bubble Up Laundry", lat: lat - 0.03, lng: lng + 0.025, rating: 3.6, reviewCount: 67, distance: 2.5 },
  ];

  const competitors = isDemo ? demoCompetitors : (competitorData?.competitors || []).map((c: any, i: number) => ({
    id: `comp-${i}`,
    name: c.name || "Unknown",
    lat: c.lat || lat + (Math.random() - 0.5) * 0.04,
    lng: c.lng || lng + (Math.random() - 0.5) * 0.04,
    rating: c.rating || 0,
    reviewCount: c.reviewCount || 0,
    distance: c.distance ? parseFloat(String(c.distance).replace(/[^\d.]/g, "")) : 1,
  }));

  const cleanbiGrade = property.cleanbiGrade || "B";
  const cleanbiScore = property.cleanbiScore || 70;

  return (
    <MapIntelligenceHub
      address={property.address}
      lat={lat}
      lng={lng}
      competitors={competitors}
      cleanbiScore={cleanbiScore}
      grade={cleanbiGrade}
    />
  );
}

/**
 * BusinessKPIStrip — executive at-a-glance row (Power-BI style).
 *
 * Sits at the very top of the Overview tab. Five high-density tiles that
 * answer "is this business healthy?" in three seconds: Annual Revenue,
 * NOI, Estimated Value (mid), CLEANBI Score, Profit Margin. Designed to
 * match the dashboard's existing dark navy + #C8A661 gold treatment.
 *
 * Returns null if there's no usable valuation data — the empty-state
 * card lower in the Overview already prompts the user to add financials.
 */
function BusinessKPIStrip({
  valuation,
  property,
  isDemo,
}: {
  valuation: any;
  property: OwnerProperty | null;
  isDemo: boolean;
}) {
  if (!valuation?.hasData) return null;
  const f = valuation.financials;
  const v = valuation.valuation;
  const cleanbiScore = property?.cleanbiScore ?? null;
  const cleanbiGrade = property?.cleanbiGrade ?? null;
  const cleanbiColor = (cleanbiGrade && GRADE_COLORS[cleanbiGrade]) || "#C8A661";

  const tiles: Array<{
    label: string;
    value: string;
    sub?: string;
    color: string;
    icon: any;
    testId: string;
  }> = [
    {
      label: "Annual Revenue",
      value: formatCurrency(f.grossRevenue),
      sub:
        typeof f.revenueGrowth === "number"
          ? `${f.revenueGrowth > 0 ? "+" : ""}${f.revenueGrowth}% YoY`
          : undefined,
      color: "#22C55E",
      icon: DollarSign,
      testId: "kpi-annual-revenue",
    },
    {
      label: "Net Operating Income",
      value: formatCurrency(f.noi),
      sub: typeof f.profitMargin === "number" ? `${f.profitMargin}% margin` : undefined,
      color: "#C8A661",
      icon: TrendingUp,
      testId: "kpi-noi",
    },
    {
      label: "Estimated Value",
      value: v?.mid != null ? formatCurrency(v.mid) : "—",
      sub:
        v?.low != null && v?.high != null
          ? `${formatCurrency(v.low)}–${formatCurrency(v.high)}`
          : undefined,
      color: "#3B82F6",
      icon: BarChart3,
      testId: "kpi-valuation",
    },
    {
      label: "CLEANBI Score",
      value: cleanbiScore != null ? `${cleanbiScore}` : "—",
      sub: cleanbiGrade ? `Grade ${cleanbiGrade}` : "Not yet scored",
      color: cleanbiColor,
      icon: Sparkles,
      testId: "kpi-cleanbi",
    },
    {
      label: "Profit Margin",
      value: typeof f.profitMargin === "number" ? `${f.profitMargin}%` : "—",
      sub:
        typeof f.profitMargin === "number"
          ? f.profitMargin >= 30
            ? "Strong"
            : f.profitMargin >= 20
            ? "Healthy"
            : "Watch"
          : undefined,
      color:
        typeof f.profitMargin === "number"
          ? f.profitMargin >= 30
            ? "#22C55E"
            : f.profitMargin >= 20
            ? "#FBBF24"
            : "#EF4444"
          : "#94A3B8",
      icon: Percent,
      testId: "kpi-profit-margin",
    },
  ];

  return (
    <div
      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3"
      data-testid="business-kpi-strip"
    >
      {tiles.map((t) => (
        <div
          key={t.label}
          className="bg-gradient-to-br from-[#09152B] to-[#162544] rounded-xl p-4 border border-white/[0.08] relative overflow-hidden"
          data-testid={t.testId}
        >
          <div
            className="absolute top-0 left-0 right-0 h-0.5"
            style={{ backgroundColor: t.color }}
          />
          <div className="flex items-center justify-between mb-2 gap-1">
            <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider truncate">
              {t.label}
            </span>
            <t.icon className="h-3.5 w-3.5 flex-shrink-0" style={{ color: t.color }} />
          </div>
          <p className="text-2xl font-black text-white leading-tight">{t.value}</p>
          {t.sub && (
            <p className="text-[11px] text-white/40 mt-1 truncate" title={t.sub}>
              {t.sub}
            </p>
          )}
          {isDemo && (
            <span className="absolute bottom-1.5 right-2 text-[9px] font-bold text-[#C8A661]/50 uppercase">
              Demo
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function PortfolioRollupSection({ onSelectProperty }: { onSelectProperty: (id: number) => void }) {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/my-laundromat/portfolio/rollup"] });

  if (isLoading) return <Skeleton className="h-96 w-full bg-white/5 rounded-xl" />;
  if (!data || data.propertyCount === 0) {
    return (
      <div className="bg-white/[0.03] rounded-xl p-8 text-center border border-white/[0.06]">
        <Building2 className="h-10 w-10 mx-auto mb-3 text-white/15" />
        <p className="text-sm text-white/40">No portfolio data yet</p>
      </div>
    );
  }

  const t = data.totals;
  const props = data.properties as any[];

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-[#09152B] to-[#162544] rounded-xl p-6 border border-[#C8A661]/20">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/15">
            <Building2 className="h-4 w-4 text-[#C8A661]" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#C8A661] uppercase tracking-wider">Portfolio Rollup</p>
            <p className="text-xs text-white/30">{data.propertyCount} locations · blended performance across all stores</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KPICard label="Total Revenue" value={formatCurrency(t.annualRevenue)} icon={TrendingUp} color="#22C55E" />
          <KPICard label="Total NOI" value={formatCurrency(t.noi)} icon={DollarSign} color={t.noi > 0 ? "#C8A661" : "#EF4444"} />
          <KPICard label="Blended Margin" value={`${t.blendedMargin}%`} icon={Percent} color={t.blendedMargin >= 25 ? "#22C55E" : t.blendedMargin >= 15 ? "#FBBF24" : "#EF4444"} />
          <KPICard label="Total SDE" value={formatCurrency(t.sde)} icon={Award} color="#C8A661" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
          <KPICard label="Blended Valuation" value={formatCurrency(t.valuationMid)} icon={DollarSign} color="#C8A661" />
          <KPICard label="Equipment Units" value={String(t.equipmentCount)} icon={Wrench} color="#2BB5B2" />
          <KPICard label="Equipment Value" value={formatCurrency(t.equipmentValue)} icon={Package} color="#2BB5B2" />
          <KPICard label="EOL Machines" value={String(t.eolEquipmentCount)} icon={AlertTriangle} color={t.eolEquipmentCount > 0 ? "#EF4444" : "#22C55E"} />
        </div>
      </div>

      {Array.isArray(data.alerts) && data.alerts.length > 0 && (
        <div className="bg-white/[0.03] rounded-xl border border-white/[0.06] overflow-hidden" data-testid="section-portfolio-alerts">
          <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <p className="text-xs font-bold text-amber-300 uppercase tracking-wider">Portfolio Alerts</p>
            </div>
            <p className="text-xs text-white/30">{data.alerts.length} across {data.propertyCount} {data.propertyCount === 1 ? "store" : "stores"}</p>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {(data.alerts as any[]).slice(0, 8).map((a) => {
              const sev = a.severity === "high"
                ? { dot: "bg-red-500", chip: "bg-red-500/15 text-red-300" }
                : a.severity === "medium"
                ? { dot: "bg-amber-500", chip: "bg-amber-500/15 text-amber-300" }
                : { dot: "bg-[#2BB5B2]", chip: "bg-[#2BB5B2]/15 text-[#2BB5B2]" };
              return (
                <div
                  key={a.id}
                  onClick={() => onSelectProperty(a.propertyId)}
                  className="px-5 py-3 flex items-start gap-3 cursor-pointer hover-elevate"
                  data-testid={`portfolio-alert-${a.id}`}
                >
                  <div className={`mt-1 h-2 w-2 rounded-full ${sev.dot} flex-shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{a.title}</p>
                    <p className="text-xs text-white/40 truncate">{a.detail}</p>
                  </div>
                  <Badge className={`no-default-hover-elevate no-default-active-elevate ${sev.chip} border-0 text-[10px] uppercase tracking-wider`}>
                    {a.category}
                  </Badge>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-white/[0.03] rounded-xl border border-white/[0.06] overflow-hidden">
        <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between">
          <p className="text-xs font-bold text-white/60 uppercase tracking-wider">Per-Location Breakdown</p>
          <p className="text-xs text-white/30">Click a row to drill in</p>
        </div>
        <div className="divide-y divide-white/[0.04]">
          {props.map((p) => (
            <div
              key={p.id}
              onClick={() => onSelectProperty(p.id)}
              className="px-5 py-4 flex items-center justify-between gap-4 cursor-pointer hover-elevate"
              data-testid={`portfolio-row-${p.id}`}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white truncate">{p.name}</p>
                <p className="text-xs text-white/40 truncate">{[p.city, p.state].filter(Boolean).join(", ")} · {p.equipmentCount} machines · {p.snapshotCount} mo data</p>
              </div>
              <div className="hidden sm:flex items-center gap-6">
                <div className="text-right">
                  <p className="text-[10px] text-white/30 uppercase">Revenue</p>
                  <p className="text-sm font-bold text-white">{formatCurrency(p.annualRevenue)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-white/30 uppercase">NOI</p>
                  <p className={`text-sm font-bold ${p.noi > 0 ? "text-[#C8A661]" : "text-red-400"}`}>{formatCurrency(p.noi)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-white/30 uppercase">Valuation</p>
                  <p className="text-sm font-bold text-white">{formatCurrency(p.valuationMid)}</p>
                </div>
                {p.eolEquipmentCount > 0 && (
                  <Badge className="no-default-hover-elevate no-default-active-elevate bg-red-500/15 text-red-300 border-0 text-[10px]">
                    {p.eolEquipmentCount} EOL
                  </Badge>
                )}
              </div>
              <ChevronRight className="h-4 w-4 text-white/30 flex-shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SmartAlertsSection({ valuation, onJumpToEquipment }: { valuation: any; onJumpToEquipment: () => void }) {
  const alerts = (valuation?.alerts || []) as Array<{
    id: string;
    severity: "high" | "medium" | "low";
    category: "financial" | "equipment" | "maintenance";
    title: string;
    detail: string;
    equipmentId?: number;
  }>;
  if (!valuation?.hasData || alerts.length === 0) return null;

  const sevStyle = (s: string) =>
    s === "high"
      ? { bg: "bg-red-500/[0.08]", border: "border-red-500/25", text: "text-red-300", chipBg: "bg-red-500/15", chipText: "text-red-300" }
      : s === "medium"
      ? { bg: "bg-amber-500/[0.06]", border: "border-amber-500/20", text: "text-amber-200", chipBg: "bg-amber-500/15", chipText: "text-amber-300" }
      : { bg: "bg-[#2BB5B2]/[0.06]", border: "border-[#2BB5B2]/20", text: "text-[#2BB5B2]", chipBg: "bg-[#2BB5B2]/15", chipText: "text-[#2BB5B2]" };

  const catIcon = (c: string) => (c === "financial" ? DollarSign : c === "maintenance" ? Wrench : Package);

  return (
    <div className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06]" data-testid="section-smart-alerts">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-amber-500/15">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <div>
            <p className="text-xs font-bold text-amber-300 uppercase tracking-wider">Smart Alerts</p>
            <p className="text-xs text-white/30">{alerts.length} {alerts.length === 1 ? "item needs" : "items need"} attention</p>
          </div>
        </div>
      </div>
      <div className="space-y-2">
        {alerts.slice(0, 6).map((a) => {
          const s = sevStyle(a.severity);
          const Icon = catIcon(a.category);
          const clickable = !!a.equipmentId;
          return (
            <div
              key={a.id}
              onClick={clickable ? onJumpToEquipment : undefined}
              className={`${s.bg} ${s.border} border rounded-lg p-3 flex items-start gap-3 ${clickable ? "cursor-pointer hover-elevate" : ""}`}
              data-testid={`alert-${a.id}`}
            >
              <Icon className={`h-4 w-4 mt-0.5 flex-shrink-0 ${s.text}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                  <Badge className={`no-default-hover-elevate no-default-active-elevate text-[9px] border-0 ${s.chipBg} ${s.chipText} uppercase`}>
                    {a.severity}
                  </Badge>
                  <p className="text-sm font-bold text-white">{a.title}</p>
                </div>
                <p className="text-xs text-white/60">{a.detail}</p>
              </div>
              {clickable && <ChevronRight className="h-4 w-4 text-white/30 mt-1 flex-shrink-0" />}
            </div>
          );
        })}
        {alerts.length > 6 && (
          <p className="text-[11px] text-white/40 text-center pt-1">+ {alerts.length - 6} more — review on the equipment tab</p>
        )}
      </div>
    </div>
  );
}

function BusinessHealthSection({ valuation, equipment, maintSummary, isDemo }: { valuation: any; equipment: any[]; maintSummary: any; isDemo: boolean }) {
  if (!valuation?.hasData) return null;
  const f = valuation.financials;
  const gradeColorMap = GRADE_COLORS;

  const avgFleetAge = equipment.length > 0
    ? equipment.reduce((sum, e) => {
        const installDate = e.installDate || e.purchaseDate;
        if (!installDate) return sum;
        return sum + (Date.now() - new Date(installDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      }, 0) / equipment.filter(e => e.installDate || e.purchaseDate).length || 0
    : (isDemo ? 5.3 : 0);

  const warrantyCoverage = equipment.length > 0
    ? Math.round((equipment.filter(e => {
        if (!e.warrantyExpDate) return false;
        return new Date(e.warrantyExpDate) > new Date();
      }).length / equipment.length) * 100)
    : (isDemo ? 62 : 0);

  const totalLogs = maintSummary?.totalLogs || (isDemo ? 14 : 0);
  const totalRepairCost = maintSummary?.totalRepairCost || (isDemo ? 3800000 : 0);
  const avgRepairCostPerMachine = equipment.length > 0 ? (totalRepairCost / 100 / equipment.length) : (isDemo ? 475 : 0);

  const financialIndicators = [
    { label: "Profit Margin", value: `${f.profitMargin}%`, status: f.profitMargin >= 30 ? "strong" as const : f.profitMargin >= 20 ? "ok" as const : "weak" as const, icon: Percent, tip: f.profitMargin < 20 ? "Below industry average. Review expenses for savings opportunities." : null },
    { label: "Revenue Trend", value: `${f.revenueGrowth > 0 ? "+" : ""}${f.revenueGrowth}%`, status: f.revenueGrowth > 5 ? "strong" as const : f.revenueGrowth > 0 ? "ok" as const : "weak" as const, icon: TrendingUp, tip: f.revenueGrowth <= 0 ? "Consider adding services or raising vend prices." : null },
    { label: "Utility Costs", value: `${f.utilityPercent || 0}%`, status: (f.utilityPercent || 0) < 20 ? "strong" as const : (f.utilityPercent || 0) < 25 ? "ok" as const : "weak" as const, icon: Zap, tip: (f.utilityPercent || 0) >= 25 ? "High utility costs may signal aging equipment." : null },
    { label: "Labor Costs", value: `${f.laborPercent || 0}%`, status: (f.laborPercent || 0) < 15 ? "strong" as const : (f.laborPercent || 0) < 20 ? "ok" as const : "weak" as const, icon: Users, tip: (f.laborPercent || 0) >= 20 ? "Optimize staffing during off-peak hours." : null },
  ];

  const equipmentIndicators = [
    { label: "Fleet Age", value: avgFleetAge > 0 ? `${avgFleetAge.toFixed(1)} yrs` : "N/A", status: avgFleetAge > 0 ? (avgFleetAge <= 8 ? "strong" as const : avgFleetAge <= 12 ? "ok" as const : "weak" as const) : "ok" as const, icon: Clock, tip: avgFleetAge > 12 ? "Several machines are past their prime. Newer equipment can cut utilities 30%+." : null, cta: avgFleetAge > 10 ? "/retool-calculator" : null },
    { label: "Warranty Coverage", value: `${warrantyCoverage}%`, status: warrantyCoverage >= 70 ? "strong" as const : warrantyCoverage >= 40 ? "ok" as const : "weak" as const, icon: Shield, tip: warrantyCoverage < 40 ? "Low warranty coverage increases exposure to unexpected repair costs." : null },
    { label: "Maintenance Records", value: `${totalLogs}`, status: totalLogs >= 10 ? "strong" as const : totalLogs >= 3 ? "ok" as const : "weak" as const, icon: FileText, tip: totalLogs < 3 ? "Logging maintenance builds resale value and catches issues early." : null },
    { label: "Avg Repair/Machine", value: avgRepairCostPerMachine > 0 ? `$${Math.round(avgRepairCostPerMachine)}` : "N/A", status: avgRepairCostPerMachine > 0 ? (avgRepairCostPerMachine < 500 ? "strong" as const : avgRepairCostPerMachine < 1000 ? "ok" as const : "weak" as const) : "ok" as const, icon: DollarSign, tip: avgRepairCostPerMachine >= 1000 ? "High per-machine repair costs signal it may be time to retool." : null, cta: avgRepairCostPerMachine >= 800 ? "/retool-calculator" : null },
  ];

  const allIndicators = [...financialIndicators, ...equipmentIndicators];
  const strongCount = allIndicators.filter(i => i.status === "strong").length;
  const weakCount = allIndicators.filter(i => i.status === "weak").length;
  const compositeScore = Math.round((strongCount * 12.5 + allIndicators.filter(i => i.status === "ok").length * 7.5) + (valuation.healthScore || 0)) / 2;
  const finalScore = Math.min(100, Math.max(0, Math.round(compositeScore)));
  const grade = finalScore >= 85 ? "A" : finalScore >= 70 ? "B" : finalScore >= 55 ? "C" : "Needs Work";
  const gradeColor = gradeColorMap[grade] || "#C8A661";

  const statusColors: Record<string, string> = { strong: "#22C55E", ok: "#FBBF24", weak: "#EF4444" };

  return (
    <div className="bg-gradient-to-br from-[#09152B] to-[#162544] rounded-xl p-5 border border-white/[0.08]">
      <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-xl" style={{ backgroundColor: `${gradeColor}20`, color: gradeColor, border: `2px solid ${gradeColor}40` }}>{typeof grade === "string" && grade.length <= 2 ? grade : "NW"}</div>
          <div>
            <p className="text-sm font-black text-white">Business Health: {grade}</p>
            <p className="text-xs text-white/40">Score: {finalScore}/100 — {allIndicators.length} indicators</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {allIndicators.map((ind) => (
            <div key={ind.label} className="w-2 h-8 rounded-full overflow-hidden bg-white/[0.06]">
              <div className="w-full rounded-full transition-all duration-1000" style={{ height: `${ind.status === "strong" ? 100 : ind.status === "ok" ? 60 : 30}%`, backgroundColor: statusColors[ind.status], marginTop: ind.status === "strong" ? 0 : ind.status === "ok" ? "40%" : "70%" }} />
            </div>
          ))}
        </div>
      </div>
      <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden mb-4">
        <motion.div initial={{ width: 0 }} animate={{ width: `${finalScore}%` }} transition={{ duration: 1.5, ease: "easeOut" }} className="h-full rounded-full" style={{ backgroundColor: gradeColor }} />
      </div>

      <p className="text-xs font-bold text-white/20 uppercase tracking-wider mb-2">Financial Health</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        {financialIndicators.map((ind) => (
          <div key={ind.label} className="bg-white/[0.04] rounded-lg p-3" data-testid={`health-${ind.label.toLowerCase().replace(/\s/g, "-")}`}>
            <div className="flex items-center justify-between mb-1 gap-1">
              <div className="flex items-center gap-1.5">
                <ind.icon className="h-3 w-3" style={{ color: statusColors[ind.status] }} />
                <span className="text-xs text-white/30 uppercase tracking-wider">{ind.label}</span>
              </div>
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: statusColors[ind.status] }} />
            </div>
            <p className="text-lg font-black text-white">{ind.value}</p>
          </div>
        ))}
      </div>

      <p className="text-xs font-bold text-white/20 uppercase tracking-wider mb-2">Equipment Health</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {equipmentIndicators.map((ind) => (
          <div key={ind.label} className="bg-white/[0.04] rounded-lg p-3" data-testid={`health-${ind.label.toLowerCase().replace(/\s/g, "-")}`}>
            <div className="flex items-center justify-between mb-1 gap-1">
              <div className="flex items-center gap-1.5">
                <ind.icon className="h-3 w-3" style={{ color: statusColors[ind.status] }} />
                <span className="text-xs text-white/30 uppercase tracking-wider">{ind.label}</span>
              </div>
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: statusColors[ind.status] }} />
            </div>
            <p className="text-lg font-black text-white">{ind.value}</p>
          </div>
        ))}
      </div>

      {weakCount > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-bold text-white/20 uppercase tracking-wider">Recommendations</p>
          {allIndicators.filter(i => i.status === "weak" && i.tip).map((ind) => (
            <div key={ind.label} className="flex items-center gap-3 bg-red-500/[0.04] rounded-lg px-4 py-2.5 border border-red-500/[0.08]" data-testid={`rec-${ind.label.toLowerCase().replace(/\s/g, "-")}`}>
              <AlertTriangle className="h-3.5 w-3.5 text-red-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white">{ind.label}</p>
                <p className="text-xs text-white/30">{ind.tip}</p>
              </div>
              {(ind as any).cta && (
                <Link href={(ind as any).cta}>
                  <Button size="sm" variant="outline" className="border-red-500/20 text-red-300 shrink-0" data-testid={`button-rec-${ind.label.toLowerCase().replace(/\s/g, "-")}`}>
                    Retool ROI
                  </Button>
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ActionItemsSection({ propertyId, isDemo }: { propertyId: number; isDemo: boolean }) {
  const { data: actionData, isLoading } = useQuery<{ actionItems: any[] }>({
    queryKey: ["/api/my-laundromat/properties", propertyId, "action-items"],
    enabled: propertyId > 0 && !isDemo,
  });

  const demoItems = isDemo ? [
    { priority: "high", category: "Equipment", title: "2 machines approaching end of useful life", description: "Speed Queen SC20 and Dexter T-50 are over 7 years old with fair condition ratings. Plan replacements to avoid costly emergency repairs.", impact: "Avoid $3-5k emergency repair costs" },
    { priority: "medium", category: "Growth", title: "Expand pickup & delivery service", description: "Your delivery revenue is only 5% of total. Area demographics support 3x growth. Consider partnering with local apps for delivery logistics.", impact: "Potential $1,800/month additional revenue" },
    { priority: "medium", category: "Operations", title: "Optimize peak-hour staffing", description: "Saturday 9am-2pm accounts for 35% of weekly revenue. Ensure full staffing during these hours and reduce labor during slow periods.", impact: "Better customer experience + labor savings" },
    { priority: "low", category: "Marketing", title: "List on Google Business Profile", description: "Competitors with active Google profiles get 2-3x more walk-in traffic. Add photos, hours, and encourage customer reviews.", impact: "Increase foot traffic by 15-25%" },
  ] : [];

  const items = isDemo ? demoItems : (actionData?.actionItems || []);
  const priorityColors: Record<string, { bg: string; text: string; border: string }> = {
    high: { bg: "rgba(239,68,68,0.08)", text: "#EF4444", border: "rgba(239,68,68,0.2)" },
    medium: { bg: "rgba(251,191,36,0.08)", text: "#FBBF24", border: "rgba(251,191,36,0.2)" },
    low: { bg: "rgba(34,197,94,0.08)", text: "#22C55E", border: "rgba(34,197,94,0.2)" },
  };

  if (isLoading && !isDemo) {
    return (
      <div className="bg-white/[0.03] rounded-xl p-6 border border-white/[0.06]">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="h-4 w-4 text-[#C8A661]" />
          <span className="text-sm font-bold text-[#C8A661] uppercase tracking-wider">Action Items</span>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full bg-white/5 rounded-lg" />)}
        </div>
      </div>
    );
  }

  if (items.length === 0 && !isDemo) return null;

  return (
    <div className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06]">
      <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-[#C8A661]" />
          <span className="text-sm font-bold text-[#C8A661] uppercase tracking-wider">Action Items</span>
        </div>
        <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-[#C8A661]/10 text-[#C8A661]">
          {items.filter((i: any) => i.priority === "high").length} High Priority
        </Badge>
      </div>
      <div className="space-y-3">
        {items.map((item: any, idx: number) => {
          const pc = priorityColors[item.priority] || priorityColors.low;
          return (
            <div key={idx} className="rounded-lg p-4 border" style={{ backgroundColor: pc.bg, borderColor: pc.border }} data-testid={`action-item-${idx}`}>
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${pc.text}20` }}>
                  {item.priority === "high" ? <AlertTriangle className="h-3.5 w-3.5" style={{ color: pc.text }} /> :
                   item.priority === "medium" ? <Zap className="h-3.5 w-3.5" style={{ color: pc.text }} /> :
                   <CheckCircle2 className="h-3.5 w-3.5" style={{ color: pc.text }} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <p className="text-sm font-bold text-white">{item.title}</p>
                    <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0" style={{ backgroundColor: `${pc.text}15`, color: pc.text }}>{item.category}</Badge>
                  </div>
                  <p className="text-xs text-white/50 leading-relaxed">{item.description}</p>
                  {item.impact && (
                    <div className="flex items-center gap-1 mt-2">
                      <TrendingUp className="h-3 w-3 text-[#22C55E]" />
                      <span className="text-xs font-semibold text-[#22C55E]">{item.impact}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ExpenseAnalysisSection({ valuation }: { valuation: any }) {
  if (!valuation?.hasData || !valuation.financials?.expenseBreakdown) return null;
  const breakdown = valuation.financials.expenseBreakdown;

  return (
    <div className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06]">
      <div className="flex items-center gap-2 mb-4">
        <BarChart3 className="h-4 w-4 text-[#C8A661]" />
        <span className="text-sm font-bold text-white uppercase tracking-wider">Expense Analysis vs Industry</span>
      </div>
      <div className="space-y-3">
        {breakdown.map((item: any) => {
          const isAbove = item.percent > item.industryAvg;
          const diff = item.percent - item.industryAvg;
          return (
            <div key={item.category}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-white/60">{item.category}</span>
                  <span className="text-xs font-bold text-white">{formatCurrency(item.amount)}/yr</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold ${isAbove ? "text-red-400" : "text-green-400"}`}>
                    {item.percent}%
                  </span>
                  <span className="text-xs text-white/25">vs {item.industryAvg}% avg</span>
                  {Math.abs(diff) > 1 && (
                    <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0" style={{ backgroundColor: isAbove ? "rgba(239,68,68,0.1)" : "rgba(34,197,94,0.1)", color: isAbove ? "#EF4444" : "#22C55E" }}>
                      {isAbove ? "+" : ""}{diff.toFixed(1)}%
                    </Badge>
                  )}
                </div>
              </div>
              <div className="relative h-2 bg-white/[0.06] rounded-full overflow-hidden">
                <div className="absolute h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, (item.percent / 30) * 100)}%`, backgroundColor: isAbove ? "#EF4444" : "#22C55E" }} />
                <div className="absolute top-0 h-full w-0.5 bg-white/40" style={{ left: `${Math.min(100, (item.industryAvg / 30) * 100)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-white/20 mt-3">White line = industry average. Bars show your percentage of revenue.</p>
    </div>
  );
}

function ValuationSection({ valuation, propertyId, isDemo }: { valuation: any; propertyId?: number | null; isDemo?: boolean }) {
  const [downloading, setDownloading] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const { toast } = useToast();

  const guard = () => {
    if (!propertyId || isDemo) {
      toast({ title: "Add a real property", description: "Banker Report is available on saved properties only." });
      return false;
    }
    return true;
  };

  const downloadBankerReport = async () => {
    if (!guard()) return;
    setDownloading(true);
    try {
      const res = await fetch(`/api/my-laundromat/properties/${propertyId}/banker-report.pdf`, { credentials: "include" });
      if (!res.ok) {
        const j = await res.json().catch(() => ({ message: "Download failed" }));
        throw new Error(j.message || "Download failed");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `banker-report-${propertyId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: "Banker Report downloaded" });
    } catch (e: any) {
      toast({ title: "Download failed", description: e.message, variant: "destructive" });
    } finally {
      setDownloading(false);
    }
  };

  const emailBankerReport = async () => {
    if (!guard()) return;
    const to = window.prompt("Send Banker Report to which email? (Leave blank to email yourself)") ?? "";
    if (to === null) return;
    setEmailing(true);
    try {
      const res = await fetch(`/api/my-laundromat/properties/${propertyId}/banker-report.email`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(to.trim() ? { to: to.trim() } : {}),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.message || "Email failed");
      toast({ title: "Banker Report emailed", description: `Sent to ${j.sentTo || "your email"}` });
    } catch (e: any) {
      toast({ title: "Email failed", description: e.message, variant: "destructive" });
    } finally {
      setEmailing(false);
    }
  };

  const createShareLink = async () => {
    if (!guard()) return;
    setSharing(true);
    try {
      const res = await fetch(`/api/my-laundromat/properties/${propertyId}/banker-report.share`, {
        method: "POST",
        credentials: "include",
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j?.shareUrl) throw new Error(j.message || "Could not create share link");
      try { await navigator.clipboard.writeText(j.shareUrl); } catch {}
      toast({
        title: "Share link copied",
        description: `Anyone with this link can download the PDF for ${j.ttlDays || 30} days.`,
      });
    } catch (e: any) {
      toast({ title: "Share link failed", description: e.message, variant: "destructive" });
    } finally {
      setSharing(false);
    }
  };

  if (!valuation?.hasData) {
    return (
      <div className="bg-white/[0.03] rounded-xl p-8 text-center border border-white/[0.06]">
        <DollarSign className="h-10 w-10 mx-auto mb-3 text-white/15" />
        <p className="text-sm text-white/40 mb-1">No financial data yet</p>
        <p className="text-xs text-white/25">Add monthly financials to see your live valuation</p>
      </div>
    );
  }
  const v = valuation.valuation;
  const f = valuation.financials;

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-[#09152B] to-[#162544] rounded-xl p-6 border border-[#C8A661]/20">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/15">
            <DollarSign className="h-4 w-4 text-[#C8A661]" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-bold text-[#C8A661] uppercase tracking-wider">Estimated Business Value</p>
            <p className="text-xs text-white/30">Based on {valuation.monthsCovered} month(s) of tracked financials</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={downloadBankerReport}
              disabled={downloading || isDemo}
              className="bg-[#C8A661] text-[#09152B] hover:bg-[#C8A661] font-semibold"
              data-testid="button-banker-report"
            >
              {downloading ? <><Loader2 className="h-3 w-3 mr-1.5 animate-spin" /> Building…</> : <><FileText className="h-3 w-3 mr-1.5" /> Banker Report</>}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={emailBankerReport}
              disabled={emailing || isDemo}
              className="border-[#C8A661]/30 text-[#C8A661] hover:bg-[#C8A661]/10"
              data-testid="button-banker-report-email"
            >
              {emailing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Mail className="h-3 w-3 mr-1.5" />} Email
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={createShareLink}
              disabled={sharing || isDemo}
              className="border-[#C8A661]/30 text-[#C8A661] hover:bg-[#C8A661]/10"
              data-testid="button-banker-report-share"
            >
              {sharing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Share2 className="h-3 w-3 mr-1.5" />} Share Link
            </Button>
          </div>
        </div>
        <div className="text-center mb-5">
          <p className="text-4xl sm:text-5xl font-black text-white leading-none">
            {formatCurrency(v.low)} <span className="text-white/30 text-2xl">&mdash;</span> {formatCurrency(v.high)}
          </p>
          <p className="text-sm text-white/40 mt-2">Midpoint: <span className="text-[#C8A661] font-bold">{formatCurrency(v.mid)}</span></p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: "Revenue Multiple", val: `${formatCurrency(v.methods.revenueMultiple.low)}-${formatCurrency(v.methods.revenueMultiple.high)}` },
            { label: "SDE Multiple", val: `${formatCurrency(v.methods.sdeMultiple.low)}-${formatCurrency(v.methods.sdeMultiple.high)}` },
            { label: "Cap Rate", val: `${formatCurrency(v.methods.capRate.low)}-${formatCurrency(v.methods.capRate.high)}` },
            {
              label: valuation.equipment?.appraisedCount > 0
                ? `Asset-Based · ${valuation.equipment.appraisedCount}/${valuation.equipment.count} appraised`
                : "Asset-Based",
              val: formatCurrency(v.methods.assetBased),
            },
          ].map((m) => (
            <div key={m.label} className="bg-white/[0.04] rounded-lg p-3 text-center">
              <p className="text-[9px] text-white/30 uppercase tracking-wider mb-1">{m.label}</p>
              <p className="text-sm font-bold text-white">{m.val}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPICard label="Annual Revenue" value={formatCurrency(f.annualRevenue)} icon={TrendingUp} color="#22C55E" trend={f.revenueGrowth} />
        <KPICard label="Net Operating Income" value={formatCurrency(f.noi)} icon={DollarSign} color="#C8A661" />
        <KPICard label="Profit Margin" value={`${f.profitMargin}%`} icon={Percent} color={f.profitMargin >= 30 ? "#22C55E" : f.profitMargin >= 20 ? "#FBBF24" : "#EF4444"} />
        <KPICard label="SDE" value={formatCurrency(f.sde)} sub="Seller's Discretionary Earnings" icon={Award} color="#C8A661" />
      </div>

      {f.revenuePerSqFt && (
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/[0.04] rounded-xl p-4 border border-white/[0.06]">
            <p className="text-xs text-white/30 uppercase tracking-wider mb-1">Revenue / Sq Ft</p>
            <p className="text-2xl font-black text-white">${f.revenuePerSqFt}<span className="text-sm font-normal text-white/30">/yr</span></p>
            <div className="mt-2 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${Math.min(100, (f.revenuePerSqFt / 350) * 100)}%`, backgroundColor: f.revenuePerSqFt >= 250 ? "#22C55E" : f.revenuePerSqFt >= 150 ? "#FBBF24" : "#EF4444" }} />
            </div>
            <p className="text-[9px] text-white/20 mt-1">Industry range: $150-$350/yr</p>
          </div>
          {f.revenuePerMachine && (
            <div className="bg-white/[0.04] rounded-xl p-4 border border-white/[0.06]">
              <p className="text-xs text-white/30 uppercase tracking-wider mb-1">Revenue / Machine</p>
              <p className="text-2xl font-black text-white">{formatCurrency(f.revenuePerMachine)}<span className="text-sm font-normal text-white/30">/yr</span></p>
              <div className="mt-2 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, (f.revenuePerMachine / 20000) * 100)}%`, backgroundColor: f.revenuePerMachine >= 15000 ? "#22C55E" : f.revenuePerMachine >= 10000 ? "#FBBF24" : "#EF4444" }} />
              </div>
              <p className="text-[9px] text-white/20 mt-1">Industry range: $8k-$20k/yr</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FinancialChartsSection({ valuation }: { valuation: any }) {
  if (!valuation?.hasData || !valuation.trends?.monthly?.length) return null;
  const monthly = valuation.trends.monthly;
  const chartData = monthly.map((m: any) => ({ month: formatMonth(m.month), Revenue: m.revenue, Expenses: m.expenses, "Net Income": m.netIncome }));
  const revenueBreakdown = [
    { name: "Self-Service", value: monthly.reduce((s: number, m: any) => s + m.coinRevenue, 0), color: CHART_COLORS.coin },
    { name: "Wash-Dry-Fold", value: monthly.reduce((s: number, m: any) => s + m.wdfRevenue, 0), color: CHART_COLORS.wdf },
    { name: "Delivery", value: monthly.reduce((s: number, m: any) => s + m.deliveryRevenue, 0), color: CHART_COLORS.delivery },
    { name: "Vending", value: monthly.reduce((s: number, m: any) => s + m.vendingRevenue, 0), color: CHART_COLORS.vending },
  ].filter(r => r.value > 0);
  const valuationTrend = valuation.trends?.valuation?.length > 0 ? valuation.trends.valuation.map((v: any) => ({ month: formatMonth(v.month), Value: v.value })) : null;

  return (
    <div className="space-y-4">
      <div className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06]">
        <p className="text-xs font-bold text-white/60 uppercase tracking-wider mb-4">Revenue & Expense Trends</p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22C55E" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#22C55E" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#EF4444" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#EF4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="month" tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip contentStyle={{ background: "#0A1628", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#fff" }}
                formatter={(v: number) => [`$${v.toLocaleString()}`, undefined]} />
              <Area type="monotone" dataKey="Revenue" stroke="#22C55E" fill="url(#revGrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="Expenses" stroke="#EF4444" fill="url(#expGrad)" strokeWidth={2} />
              <Line type="monotone" dataKey="Net Income" stroke="#C8A661" strokeWidth={2} dot={{ fill: "#C8A661", r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {revenueBreakdown.length > 0 && (
          <div className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06]">
            <p className="text-xs font-bold text-white/60 uppercase tracking-wider mb-4">Revenue Breakdown</p>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={revenueBreakdown} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" paddingAngle={3}>
                    {revenueBreakdown.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "#0A1628", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#fff" }} formatter={(v: number) => [`$${v.toLocaleString()}`, undefined]} />
                  <Legend wrapperStyle={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
        {valuationTrend && (
          <div className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06]">
            <p className="text-xs font-bold text-white/60 uppercase tracking-wider mb-4">Valuation Trend</p>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={valuationTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="month" tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ background: "#0A1628", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#fff" }} formatter={(v: number) => [`$${v.toLocaleString()}`, undefined]} />
                  <Line type="monotone" dataKey="Value" stroke="#C8A661" strokeWidth={3} dot={{ fill: "#C8A661", r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function WarrantyBadge({ equipment }: { equipment: any }) {
  if (!equipment.warrantyExpDate) return <span className="text-xs text-white/20">No warranty</span>;
  const now = new Date();
  const exp = new Date(equipment.warrantyExpDate);
  const daysLeft = Math.ceil((exp.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
  if (daysLeft < 0) return <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-red-500/15 text-red-400">Expired</Badge>;
  if (daysLeft <= 90) return <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-amber-500/15 text-amber-400">{daysLeft}d left</Badge>;
  return <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-emerald-500/15 text-emerald-400">Active</Badge>;
}

function EquipmentSection({ propertyId, equipment, isDemo }: { propertyId: number; equipment: any[]; isDemo: boolean }) {
  const [addOpen, setAddOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanPrefill, setScanPrefill] = useState<EquipmentFormPrefill | undefined>(undefined);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [maintModalEquipId, setMaintModalEquipId] = useState<number | null>(null);
  const [showMaintHub, setShowMaintHub] = useState(false);
  const [actionEquip, setActionEquip] = useState<any | null>(null);
  const [actionTab, setActionTab] = useState<"diagnose" | "appraise">("diagnose");
  const { toast } = useToast();
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => { const res = await apiRequest("DELETE", `/api/my-laundromat/equipment/${id}`); return res.json(); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "equipment"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "valuation"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "maintenance-summary"] });
      toast({ title: "Equipment removed" });
    },
  });

  const { data: maintSummary } = useQuery<any>({
    queryKey: ["/api/my-laundromat/properties", propertyId, "maintenance-summary"],
    enabled: propertyId > 0 && !isDemo,
  });

  const demoMaintSummary = isDemo ? {
    totalRepairCost: 3800000, totalLogs: 14,
    repairsByEquipment: [
      { brand: "Speed Queen", model: "SC20", count: 5, totalCost: 1850000 },
      { brand: "Dexter", model: "T-300", count: 3, totalCost: 950000 },
      { brand: "Dexter", model: "DL2X30", count: 4, totalCost: 650000 },
    ],
    warrantyAlerts: [
      { equipmentId: 2, brand: "Speed Queen", model: "SC20", daysRemaining: 45 },
    ],
    endOfLifeAlerts: [
      { equipmentId: 1, brand: "Speed Queen", model: "SC20", ageYears: 8.2, expectedLife: 15 },
    ],
    upcomingMaintenance: [
      { logId: 1, equipmentId: 1, brand: "Dexter", model: "T-300", title: "Quarterly bearing inspection", dueDate: "2026-04-01T00:00:00Z", daysUntilDue: 22 },
      { logId: 2, equipmentId: 3, brand: "Dexter", model: "DL2X30", title: "Lint screen deep clean", dueDate: "2026-04-15T00:00:00Z", daysUntilDue: 36 },
    ],
    avgFleetAge: 5.3, warrantyCoverage: 62, warrantyCount: 5, equipmentCount: 8,
  } : null;

  const summary = isDemo ? demoMaintSummary : maintSummary;

  const totalValue = equipment.reduce((sum, e) => {
    if (!e.purchasePrice) return sum;
    if (!e.purchaseDate) return sum + e.purchasePrice;
    const ageYears = (Date.now() - new Date(e.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    return sum + Math.round(e.purchasePrice * (1 - Math.min(1, ageYears / 15) * 0.7));
  }, 0);
  const totalOriginal = equipment.reduce((sum, e) => sum + (e.purchasePrice || 0), 0);
  const washers = equipment.filter(e => e.machineType === "washer" || e.machineType === "stack").length;
  const dryers = equipment.filter(e => e.machineType === "dryer" || e.machineType === "stack").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Wrench className="h-4 w-4 text-[#C8A661]" />
          <span className="text-sm font-bold text-white uppercase tracking-wider">Equipment Portfolio</span>
        </div>
        <div className="flex items-center gap-2">
          {equipment.length > 0 && (
            <Button size="sm" variant="outline" className="border-white/10 text-white/60" onClick={() => setShowMaintHub(!showMaintHub)} data-testid="button-toggle-maint-hub">
              <Activity className="h-3 w-3 mr-1" /> {showMaintHub ? "Hide" : "Show"} Maintenance Hub
            </Button>
          )}
          {!isDemo && (
            <Button size="sm" variant="outline" onClick={() => setScanOpen(true)} className="border-[#C8A661]/30 text-[#C8A661] hover:bg-[#C8A661]/10" data-testid="button-scan-equipment">
              <ScanLine className="h-3 w-3 mr-1" /> Scan + Add
            </Button>
          )}
          {!isDemo && (
            <Button size="sm" onClick={() => { setScanPrefill(undefined); setAddOpen(true); }} style={{ backgroundColor: "#C8A661", color: "#0A1628" }} data-testid="button-add-equipment">
              <Plus className="h-3 w-3 mr-1" /> Add Machine
            </Button>
          )}
        </div>
      </div>

      {equipment.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KPICard label="Total Machines" value={`${equipment.length}`} icon={Package} color="#C8A661" />
          <KPICard label="Washers / Dryers" value={`${washers} / ${dryers}`} icon={Wrench} color="#3B82F6" />
          <KPICard label="Current Value" value={formatCurrency(totalValue)} sub={`Original: ${formatCurrency(totalOriginal)}`} icon={DollarSign} color="#22C55E" />
          <KPICard label="Warranty Coverage" value={summary ? `${summary.warrantyCoverage}%` : "-"} sub={summary ? `${summary.warrantyCount} of ${summary.equipmentCount} covered` : ""} icon={Shield} color="#2BB5B2" />
        </div>
      )}

      <AnimatePresence>
        {showMaintHub && summary && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="bg-gradient-to-br from-[#09152B] to-[#162544] rounded-xl p-5 border border-[#2BB5B2]/15 space-y-4">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#2BB5B2]" />
                <span className="text-sm font-bold text-[#2BB5B2] uppercase tracking-wider">Maintenance Hub</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <KPICard label="Total Repair Spend" value={formatCurrency(summary.totalRepairCost / 100)} icon={DollarSign} color="#EF4444" />
                <KPICard label="Service Records" value={`${summary.totalLogs}`} icon={FileText} color="#3B82F6" />
                <KPICard label="Avg Fleet Age" value={`${summary.avgFleetAge} yrs`} icon={Clock} color="#F59E0B" />
                <KPICard label="Warranty Coverage" value={`${summary.warrantyCoverage}%`} icon={Shield} color="#22C55E" />
              </div>

              {(summary.warrantyAlerts?.length > 0 || summary.endOfLifeAlerts?.length > 0) && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-white/30 uppercase tracking-wider">Alerts</p>
                  {summary.warrantyAlerts?.map((a: any) => (
                    <div key={`w-${a.equipmentId}`} className="flex items-center gap-3 bg-amber-500/[0.06] rounded-lg px-4 py-2.5 border border-amber-500/10" data-testid={`alert-warranty-${a.equipmentId}`}>
                      <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white">{a.brand} {a.model} warranty expires in {a.daysRemaining} days</p>
                        <p className="text-xs text-white/30">Consider extending coverage or budgeting for potential repairs</p>
                      </div>
                    </div>
                  ))}
                  {summary.endOfLifeAlerts?.map((a: any) => (
                    <div key={`eol-${a.equipmentId}`} className="flex items-center gap-3 bg-red-500/[0.06] rounded-lg px-4 py-2.5 border border-red-500/10" data-testid={`alert-eol-${a.equipmentId}`}>
                      <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white">{a.brand} {a.model} is {a.ageYears} years old (expected life: {a.expectedLife} yrs)</p>
                        <p className="text-xs text-white/30">Plan replacement to avoid costly emergency breakdowns</p>
                      </div>
                      <Link href="/retool-calculator">
                        <Button size="sm" variant="outline" className="border-red-500/20 text-red-300 shrink-0" data-testid={`button-retool-${a.equipmentId}`}>
                          Retool ROI
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}

              {summary.upcomingMaintenance?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-white/30 uppercase tracking-wider">Upcoming Service</p>
                  {summary.upcomingMaintenance.map((m: any) => (
                    <div key={m.logId} className="flex items-center gap-3 bg-white/[0.02] rounded-lg px-4 py-2.5" data-testid={`upcoming-maint-${m.logId}`}>
                      <Calendar className="h-3.5 w-3.5 text-[#2BB5B2] shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white">{m.title}</p>
                        <p className="text-xs text-white/30">{m.brand} {m.model} — due in {m.daysUntilDue} days</p>
                      </div>
                      <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-[#2BB5B2]/15 text-[#2BB5B2]">
                        {new Date(m.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}

              {summary.repairsByEquipment?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-white/30 uppercase tracking-wider">Repair Spend by Machine</p>
                  {summary.repairsByEquipment.slice(0, 5).map((r: any, i: number) => (
                    <div key={i} className="flex items-center gap-3 bg-white/[0.02] rounded-lg px-4 py-2" data-testid={`repair-spend-${i}`}>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white">{r.brand} {r.model || ""}</p>
                        <p className="text-xs text-white/20">{r.count} service records</p>
                      </div>
                      <span className="text-xs font-bold text-[#C8A661]">{formatCurrency(r.totalCost / 100)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {equipment.length > 0 ? (
        <div className="bg-white/[0.03] rounded-xl border border-white/[0.06] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="text-left text-xs font-bold text-white/30 uppercase tracking-wider px-4 py-3">Machine</th>
                  <th className="text-left text-xs font-bold text-white/30 uppercase tracking-wider px-4 py-3">Type</th>
                  <th className="text-left text-xs font-bold text-white/30 uppercase tracking-wider px-4 py-3">Age</th>
                  <th className="text-left text-xs font-bold text-white/30 uppercase tracking-wider px-4 py-3">Warranty</th>
                  <th className="text-left text-xs font-bold text-white/30 uppercase tracking-wider px-4 py-3">Value</th>
                  <th className="text-right text-xs font-bold text-white/30 uppercase tracking-wider px-4 py-3">Condition</th>
                  <th className="px-2 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {equipment.map((e) => {
                  const age = e.purchaseDate ? Math.round((Date.now() - new Date(e.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000) * 10) / 10 : null;
                  const currentVal = e.purchasePrice && e.purchaseDate ? Math.round(e.purchasePrice * (1 - Math.min(1, (age || 0) / 15) * 0.7)) : e.purchasePrice;
                  const condColors: Record<string, string> = { excellent: "#22C55E", good: "#A3E635", fair: "#FBBF24", poor: "#EF4444" };
                  const isExpanded = expandedId === e.id;
                  return (
                    <Fragment key={e.id}>
                      <tr className={`border-b border-white/[0.03] last:border-0 cursor-pointer transition-colors ${isExpanded ? "bg-white/[0.03]" : ""}`}
                        onClick={() => setExpandedId(isExpanded ? null : e.id)} data-testid={`equipment-row-${e.id}`}>
                        <td className="px-4 py-3">
                          <p className="text-sm font-semibold text-white">{e.brand}</p>
                          <p className="text-xs text-white/30">{e.model || "-"} {e.capacity ? `· ${e.capacity}` : ""}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge className="no-default-hover-elevate no-default-active-elevate text-xs border-0 bg-white/[0.06] text-white/50">{e.machineType}</Badge>
                        </td>
                        <td className="px-4 py-3 text-sm text-white/60">{age != null ? `${age} yrs` : "-"}</td>
                        <td className="px-4 py-3"><WarrantyBadge equipment={e} /></td>
                        <td className="px-4 py-3 text-sm font-semibold text-white">{currentVal ? formatCurrency(currentVal) : "-"}</td>
                        <td className="px-4 py-3 text-right">
                          <span className="text-xs font-bold uppercase" style={{ color: condColors[e.condition] || "#6B7280" }}>{e.condition}</span>
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex items-center gap-1">
                            {!isDemo && (
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-[#C8A661]/70 hover:text-[#C8A661]"
                                onClick={(ev) => { ev.stopPropagation(); setActionEquip(e); setActionTab("diagnose"); }} aria-label="Diagnose with Service Guy" data-testid={`button-diagnose-${e.id}`}>
                                <Stethoscope className="h-3 w-3" />
                              </Button>
                            )}
                            {!isDemo && (
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-[#C8A661]/70 hover:text-[#C8A661]"
                                onClick={(ev) => { ev.stopPropagation(); setActionEquip(e); setActionTab("appraise"); }} aria-label="Appraise with Vault" data-testid={`button-appraise-${e.id}`}>
                                <Camera className="h-3 w-3" />
                              </Button>
                            )}
                            {!isDemo && (
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-[#2BB5B2]/60"
                                onClick={(ev) => { ev.stopPropagation(); setMaintModalEquipId(e.id); }} aria-label="Add maintenance record" data-testid={`button-add-maint-${e.id}`}>
                                <Plus className="h-3 w-3" />
                              </Button>
                            )}
                            {!isDemo && (
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-white/20"
                                onClick={(ev) => { ev.stopPropagation(); deleteMutation.mutate(e.id); }} aria-label="Delete equipment" data-testid={`button-delete-equipment-${e.id}`}>
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            )}
                            <ChevronRight className={`h-3 w-3 text-white/20 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                          </div>
                        </td>
                      </tr>
                      <AnimatePresence>
                        {isExpanded && (
                          <tr>
                            <td colSpan={7} className="p-0">
                              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                                <div className="bg-white/[0.02] border-t border-white/[0.04]">
                                  <div className="px-4 py-3 flex items-center gap-4 text-xs text-white/25 border-b border-white/[0.04] flex-wrap">
                                    {e.serialNumber && <span>SN: {e.serialNumber}</span>}
                                    {e.pricePerCycle && <span>${e.pricePerCycle.toFixed(2)}/cycle</span>}
                                    {e.warrantyProvider && <span>Warranty: {e.warrantyProvider}</span>}
                                    {e.warrantyType && e.warrantyType !== "none" && <span>Type: {e.warrantyType}</span>}
                                    {e.warrantyExpDate && <span>Expires: {new Date(e.warrantyExpDate).toLocaleDateString()}</span>}
                                    {e.lastServiceDate && <span>Last service: {new Date(e.lastServiceDate).toLocaleDateString()}</span>}
                                  </div>
                                  <div className="py-2">
                                    <div className="flex items-center justify-between px-4 py-1">
                                      <span className="text-xs font-bold text-white/30 uppercase tracking-wider">Maintenance History</span>
                                      {!isDemo && (
                                        <Button size="sm" variant="ghost" className="text-[#2BB5B2] h-6 text-xs"
                                          onClick={() => setMaintModalEquipId(e.id)} data-testid={`button-log-maint-inline-${e.id}`}>
                                          <Plus className="h-2.5 w-2.5 mr-1" /> Log Service
                                        </Button>
                                      )}
                                    </div>
                                    <EquipmentMaintenanceHistory equipmentId={e.id} propertyId={propertyId} isDemo={isDemo} />
                                  </div>
                                </div>
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white/[0.03] rounded-xl p-8 text-center border border-white/[0.06]">
          <Wrench className="h-8 w-8 mx-auto mb-2 text-white/15" />
          <p className="text-sm text-white/40">No equipment added yet</p>
          <p className="text-xs text-white/25 mt-1">Add your machines to track depreciation, warranties, and maintenance history</p>
        </div>
      )}

      <div className="bg-gradient-to-r from-[#09152B] to-[#1a2744] rounded-xl p-5 border border-[#C8A661]/15">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-[#C8A661]/15 flex-shrink-0">
            <Sparkles className="h-5 w-5 text-[#C8A661]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-white">Ready to upgrade your equipment?</p>
            <p className="text-xs text-white/40">Get factory-direct Dexter pricing from AAdvantage Laundry Systems</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/retool-calculator">
              <Button size="sm" variant="outline" className="border-[#C8A661]/30 text-[#C8A661]" data-testid="button-retool-calc">
                Retool ROI
              </Button>
            </Link>
            <a href={AADVANTAGE_LINK} target="_blank" rel="noopener">
              <Button size="sm" style={{ backgroundColor: "#C8A661", color: "#0A1628" }} data-testid="button-aadvantage-cta">
                Get Quote <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            </a>
          </div>
        </div>
      </div>

      {!isDemo && (
        <AddEquipmentModal
          propertyId={propertyId}
          open={addOpen}
          onOpenChange={(v) => { setAddOpen(v); if (!v) setScanPrefill(undefined); }}
          initialValues={scanPrefill}
        />
      )}
      {!isDemo && (
        <ScanToAddModal
          open={scanOpen}
          onOpenChange={setScanOpen}
          onExtracted={(prefill) => { setScanPrefill(prefill); setAddOpen(true); }}
        />
      )}
      {maintModalEquipId && (
        <AddMaintenanceLogModal
          equipmentId={maintModalEquipId}
          propertyId={propertyId}
          open={!!maintModalEquipId}
          onOpenChange={(v) => { if (!v) setMaintModalEquipId(null); }}
        />
      )}
      <EquipmentActionsModal
        equipment={actionEquip}
        propertyId={propertyId}
        open={!!actionEquip}
        onOpenChange={(v) => { if (!v) setActionEquip(null); }}
        initialTab={actionTab}
      />
    </div>
  );
}

function WhatIfSection({ valuation, propertyId, isDemo }: { valuation: any; propertyId: number; isDemo: boolean }) {
  const { toast } = useToast();
  const [addMachines, setAddMachines] = useState(0);
  const [priceIncrease, setPriceIncrease] = useState(0);
  const [addWdf, setAddWdf] = useState(false);
  const [utilityChange, setUtilityChange] = useState(0);
  const [scenarioName, setScenarioName] = useState("");
  const [showSaveInput, setShowSaveInput] = useState(false);

  const { data: savedScenarios, isLoading: scenariosLoading } = useQuery<any[]>({
    queryKey: ["/api/my-laundromat/properties", propertyId, "scenarios"],
    enabled: propertyId > 0 && !isDemo,
  });

  const saveMutation = useMutation({
    mutationFn: async (data: { name: string; variables: any; results: any }) => {
      const res = await apiRequest("POST", `/api/my-laundromat/properties/${propertyId}/scenarios`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "scenarios"] });
      toast({ title: "Scenario saved", description: `"${scenarioName}" has been saved.` });
      setScenarioName("");
      setShowSaveInput(false);
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (scenarioId: number) => {
      const res = await apiRequest("DELETE", `/api/my-laundromat/properties/${propertyId}/scenarios/${scenarioId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties", propertyId, "scenarios"] });
      toast({ title: "Scenario deleted" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  if (!valuation?.hasData) return null;
  const f = valuation.financials;
  const baseRevenue = f.annualRevenue;
  const baseExpenses = f.annualExpenses;
  const machineRevAdd = addMachines * 12000;
  const priceRevAdd = baseRevenue * (priceIncrease / 100);
  const wdfRevAdd = addWdf ? baseRevenue * 0.30 : 0;
  const utilityExpChange = (baseExpenses * 0.35) * (utilityChange / 100);
  const newRevenue = baseRevenue + machineRevAdd + priceRevAdd + wdfRevAdd;
  const newExpenses = baseExpenses + (addMachines * 500) + utilityExpChange + (addWdf ? baseRevenue * 0.12 : 0);
  const newNoi = newRevenue - newExpenses;
  const newSde = newNoi + newRevenue * 0.05;
  const newValMid = (newSde * 3.0 + newNoi / 0.09) / 2;
  const currentValMid = valuation.valuation.mid;
  const valChange = newValMid - currentValMid;
  const valChangePct = (valChange / currentValMid) * 100;

  const handleSave = () => {
    if (!scenarioName.trim()) return;
    saveMutation.mutate({
      name: scenarioName.trim(),
      variables: { addMachines, priceIncrease, addWdf, utilityChange },
      results: { newRevenue, newExpenses, newNoi, newSde, newValMid, valChange, valChangePct },
    });
  };

  const handleLoad = (scenario: any) => {
    const v = scenario.variables as any;
    setAddMachines(v.addMachines ?? 0);
    setPriceIncrease(v.priceIncrease ?? 0);
    setAddWdf(v.addWdf ?? false);
    setUtilityChange(v.utilityChange ?? 0);
    toast({ title: "Scenario loaded", description: `"${scenario.name}" has been loaded.` });
  };

  return (
    <div className="bg-gradient-to-br from-[#09152B] to-[#162544] rounded-xl p-6 border border-white/[0.08]">
      <div className="flex items-center justify-between gap-2 mb-5 flex-wrap">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#C8A661]" />
          <span className="text-sm font-bold text-[#C8A661] uppercase tracking-wider">What-If Scenario Engine</span>
        </div>
        {!isDemo && (
          <div className="flex items-center gap-2">
            {showSaveInput ? (
              <div className="flex items-center gap-2">
                <Input
                  className="bg-white/5 border-white/10 text-white text-xs h-8 w-40"
                  placeholder="Scenario name..."
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSave()}
                  data-testid="input-scenario-name"
                />
                <Button size="sm" variant="ghost" className="text-[#C8A661] text-xs" onClick={handleSave} disabled={saveMutation.isPending || !scenarioName.trim()} data-testid="button-save-scenario-confirm">
                  <Save className="h-3 w-3 mr-1" /> {saveMutation.isPending ? "Saving..." : "Save"}
                </Button>
                <Button size="sm" variant="ghost" className="text-white/40 text-xs" onClick={() => { setShowSaveInput(false); setScenarioName(""); }} data-testid="button-cancel-save-scenario">
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ) : (
              <Button size="sm" variant="ghost" className="text-[#C8A661] text-xs" onClick={() => setShowSaveInput(true)} data-testid="button-save-scenario">
                <Save className="h-3 w-3 mr-1" /> Save Scenario
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1"><Label className="text-white/50 text-xs">Add Machines</Label><span className="text-xs font-bold text-white">+{addMachines}</span></div>
            <input type="range" min="0" max="20" value={addMachines} onChange={(e) => setAddMachines(parseInt(e.target.value))} className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-[#C8A661]" data-testid="slider-add-machines" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1"><Label className="text-white/50 text-xs">Price Increase</Label><span className="text-xs font-bold text-white">+{priceIncrease}%</span></div>
            <input type="range" min="0" max="50" value={priceIncrease} onChange={(e) => setPriceIncrease(parseInt(e.target.value))} className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-[#22C55E]" data-testid="slider-price-increase" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1"><Label className="text-white/50 text-xs">Utility Cost Change</Label><span className="text-xs font-bold text-white">{utilityChange > 0 ? "+" : ""}{utilityChange}%</span></div>
            <input type="range" min="-30" max="30" value={utilityChange} onChange={(e) => setUtilityChange(parseInt(e.target.value))} className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-[#FBBF24]" data-testid="slider-utility-change" />
          </div>
          <label className="flex items-center gap-3 cursor-pointer" data-testid="toggle-add-wdf">
            <div className={`w-10 h-5 rounded-full flex items-center transition-colors ${addWdf ? "bg-[#22C55E]" : "bg-white/10"}`} onClick={() => setAddWdf(!addWdf)}>
              <div className={`w-4 h-4 rounded-full bg-white shadow transition-transform mx-0.5 ${addWdf ? "translate-x-5" : ""}`} />
            </div>
            <span className="text-xs text-white/50">Add Wash-Dry-Fold Service (+30% revenue)</span>
          </label>
        </div>
        <div className="space-y-3">
          <div className="bg-white/[0.04] rounded-xl p-4">
            <p className="text-xs text-white/30 uppercase tracking-wider mb-2">Projected Impact</p>
            <div className="space-y-2">
              <div className="flex items-center justify-between"><span className="text-xs text-white/50">New Revenue</span><span className="text-sm font-bold text-white">{formatCurrency(newRevenue)}</span></div>
              <div className="flex items-center justify-between"><span className="text-xs text-white/50">New Expenses</span><span className="text-sm font-bold text-white">{formatCurrency(newExpenses)}</span></div>
              <div className="flex items-center justify-between border-t border-white/[0.06] pt-2"><span className="text-xs text-white/50">New NOI</span><span className="text-sm font-bold text-[#22C55E]">{formatCurrency(newNoi)}</span></div>
            </div>
          </div>
          <div className="bg-white/[0.04] rounded-xl p-4">
            <p className="text-xs text-white/30 uppercase tracking-wider mb-2">Valuation Impact</p>
            <p className="text-2xl font-black text-white">{formatCurrency(newValMid)}</p>
            <div className={`flex items-center gap-1 mt-1 text-sm font-bold ${valChange >= 0 ? "text-green-400" : "text-red-400"}`}>
              {valChange >= 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
              {formatCurrency(Math.abs(valChange))} ({valChangePct >= 0 ? "+" : ""}{valChangePct.toFixed(1)}%)
            </div>
          </div>
        </div>
      </div>

      {!isDemo && savedScenarios && savedScenarios.length > 0 && (
        <div className="border-t border-white/[0.06] pt-4 mt-4">
          <p className="text-xs text-white/30 uppercase tracking-wider mb-3">Saved Scenarios</p>
          <div className="space-y-2">
            {savedScenarios.map((s: any) => {
              const r = s.results as any;
              return (
                <div key={s.id} className="flex items-center justify-between gap-3 bg-white/[0.03] rounded-lg px-3 py-2 border border-white/[0.05]" data-testid={`scenario-item-${s.id}`}>
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <FileText className="h-3.5 w-3.5 text-[#C8A661] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{s.name}</p>
                      <p className="text-xs text-white/30">{new Date(s.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  {r?.newValMid && (
                    <span className="text-xs font-bold text-white/60 shrink-0">{formatCurrency(r.newValMid)}</span>
                  )}
                  <div className="flex items-center gap-1 shrink-0">
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleLoad(s)} aria-label="Load scenario" data-testid={`button-load-scenario-${s.id}`}>
                      <Play className="h-3 w-3 text-white/40" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => deleteMutation.mutate(s.id)} disabled={deleteMutation.isPending} aria-label="Delete scenario" data-testid={`button-delete-scenario-${s.id}`}>
                      <Trash2 className="h-3 w-3 text-white/30" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// Pro data-correction loop: owners flag CLEANBI data points that look wrong for
// their own location. Submits to the Pro-gated /data-correction endpoint, which
// routes into the human review pipeline — nothing changes the score until a
// reviewer verifies. This is the moat: real operators correcting the dataset.
function DataCorrectionDialog({ propertyId, isDemo }: { propertyId: number; isDemo: boolean }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [field, setField] = useState("population");
  const [suggestedValue, setSuggestedValue] = useState("");
  const [note, setNote] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/my-laundromat/properties/${propertyId}/data-correction`, {
        field, suggestedValue, note: note || undefined,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Correction submitted", description: "Our team reviews owner corrections before they update the data. Thanks for sharpening it." });
      setOpen(false); setSuggestedValue(""); setNote("");
    },
    onError: (e: any) => toast({ title: "Couldn't submit", description: e?.message || "Try again.", variant: "destructive" }),
  });

  const FIELD_OPTIONS = [
    { v: "population", l: "Population (3-mi)" },
    { v: "medianIncome", l: "Median Income" },
    { v: "renterPercent", l: "Renter %" },
    { v: "householdSize", l: "Household Size" },
    { v: "walkScore", l: "Walk Score" },
    { v: "transitScore", l: "Transit Score" },
    { v: "competitorCount", l: "Competitor Count" },
    { v: "trafficVolume", l: "Traffic Volume" },
    { v: "other", l: "Other" },
  ];

  return (
    <Dialog open={open} onOpenChange={isDemo ? undefined : setOpen}>
      <Button variant="ghost" size="sm" className="text-white/40 hover:text-[#C8A661] h-7 px-2"
        onClick={() => !isDemo && setOpen(true)} disabled={isDemo} data-testid="button-correct-data">
        <AlertTriangle className="h-3 w-3 mr-1.5" /> Looks wrong?
      </Button>
      <DialogContent className="sm:max-w-md bg-[#0A1628] border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>Correct location data</DialogTitle>
          <DialogDescription className="text-white/40">You know this location best. Flag a value that looks off — we review every owner correction before it changes the data.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label className="text-white/60 text-xs">Data point</Label>
            <Select value={field} onValueChange={setField}>
              <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1" data-testid="select-correction-field"><SelectValue /></SelectTrigger>
              <SelectContent>
                {FIELD_OPTIONS.map((o) => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-white/60 text-xs">Correct value</Label>
            <Input className="bg-white/5 border-white/10 text-white mt-1" value={suggestedValue}
              onChange={(e) => setSuggestedValue(e.target.value)} placeholder="e.g. 52,000" data-testid="input-correction-value" />
          </div>
          <div>
            <Label className="text-white/60 text-xs">How do you know? (optional)</Label>
            <Textarea className="bg-white/5 border-white/10 text-white mt-1" value={note}
              onChange={(e) => setNote(e.target.value)} placeholder="Source or context helps us verify faster." data-testid="input-correction-note" />
          </div>
          <Button style={{ backgroundColor: "#C8A661", color: "#0A1628" }} className="w-full font-bold"
            onClick={() => mutation.mutate()} disabled={!suggestedValue.trim() || mutation.isPending} data-testid="button-submit-correction">
            {mutation.isPending ? "Submitting..." : "Submit correction"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CLEANBIIntelSection({ property, isDemo }: { property: OwnerProperty; isDemo: boolean }) {
  const { data: cleanbiData, isLoading, refetch } = useQuery<any>({
    queryKey: ["/api/my-laundromat/properties", property.id, "cleanbi"],
    enabled: false,
  });
  const [hasRun, setHasRun] = useState(isDemo);

  const demoCleanbi = isDemo ? {
    grade: "B", overallScore: 76,
    demographics: { population: 48200, medianIncome: 62500, renterPercent: 58, householdSize: 2.4 },
    scores: { walkScore: 72, transitScore: 48, bikeScore: 55, density: 68 },
    factors: [
      { name: "Population Density", score: 78 }, { name: "Renter Percentage", score: 82 },
      { name: "Income Level", score: 65 }, { name: "Walk Score", score: 72 },
      { name: "Competitor Density", score: 60 }, { name: "Traffic Volume", score: 74 },
      { name: "Visibility", score: 80 }, { name: "Parking", score: 70 },
      { name: "Anchor Tenants", score: 85 }, { name: "Growth Trend", score: 77 },
    ],
  } : null;

  const runAnalysis = () => { setHasRun(true); if (!isDemo) refetch(); };
  const data = isDemo ? demoCleanbi : cleanbiData;

  if (!hasRun) return (
    <div className="bg-gradient-to-br from-[#09152B] to-[#162544] rounded-xl p-8 border border-[#C8A661]/15 text-center">
      <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: "rgba(200,166,97,0.12)", border: "1px solid rgba(200,166,97,0.2)" }}><Radar className="h-7 w-7 text-[#C8A661]" /></div>
      <h3 className="text-lg font-black text-white mb-2">Location Intelligence</h3>
      <p className="text-sm text-white/40 max-w-md mx-auto mb-5">Run a full CLEANBI analysis on your location to see demographics, walkability, competitor threats, and your 17-factor location grade.</p>
      <Button style={{ backgroundColor: "#C8A661", color: "#0A1628" }} className="font-bold" onClick={runAnalysis} data-testid="button-run-cleanbi"><Brain className="h-4 w-4 mr-2" /> Run CLEANBI Analysis</Button>
    </div>
  );

  if (isLoading && !isDemo) return (
    <div className="bg-white/[0.03] rounded-xl p-8 border border-white/[0.06] text-center">
      <div className="w-10 h-10 rounded-full border-2 border-[#C8A661] border-t-transparent animate-spin mx-auto mb-4" />
      <p className="text-sm text-white/60">Running 17-factor CLEANBI analysis...</p>
    </div>
  );

  if (!data || data.error) return (
    <div className="bg-white/[0.03] rounded-xl p-6 border border-white/[0.06] text-center">
      <AlertTriangle className="h-6 w-6 mx-auto mb-2 text-[#C8A661]" />
      <p className="text-sm text-white/50">Unable to run analysis</p>
      <Button variant="outline" size="sm" className="mt-3 border-white/10 text-white/60" onClick={runAnalysis} data-testid="button-retry-cleanbi">Retry</Button>
    </div>
  );

  const grade = data.grade || "C";
  const score = data.overallScore || data.score || 65;
  const gradeColor = GRADE_COLORS[grade] || GRADE_COLORS["Needs Work"];
  const demographics = data.demographics || {};
  const scores = data.scores || {};
  const factors = data.factors || [];

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-[#09152B] to-[#162544] rounded-xl p-6 border border-[#C8A661]/20">
        <div className="flex items-center justify-between gap-4 flex-wrap mb-5">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-xl flex items-center justify-center font-black text-2xl" style={{ backgroundColor: `${gradeColor}20`, color: gradeColor, border: `2px solid ${gradeColor}40` }}>{grade}</div>
            <div><p className="text-lg font-black text-white">CLEANBI Grade: {grade}</p><p className="text-sm text-white/40">Overall Score: {score}/100</p></div>
          </div>
          <Link href="/cleanbi-explorer"><Button variant="outline" size="sm" className="border-white/10 text-white/60" data-testid="link-full-cleanbi">Full Report <ExternalLink className="h-3 w-3 ml-1" /></Button></Link>
        </div>
        <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden mb-5">
          <motion.div initial={{ width: 0 }} animate={{ width: `${score}%` }} transition={{ duration: 1.5, ease: "easeOut" }} className="h-full rounded-full" style={{ backgroundColor: gradeColor }} />
        </div>
        {(scores.walkScore || scores.transitScore || scores.bikeScore || scores.density) && (
          <div className="flex items-center justify-around py-3 border-y border-white/[0.06]">
            {scores.walkScore != null && <ScoreRing value={scores.walkScore} label="Walk" color="#22C55E" />}
            {scores.transitScore != null && <ScoreRing value={scores.transitScore} label="Transit" color="#3B82F6" />}
            {scores.bikeScore != null && <ScoreRing value={scores.bikeScore} label="Bike" color="#C8A661" />}
            {scores.density != null && <ScoreRing value={Math.min(100, scores.density)} label="Density" color="#A855F7" />}
          </div>
        )}
      </div>

      {(demographics.population || demographics.medianIncome || demographics.renterPercent) && (
        <div className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06]">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
            <p className="text-xs font-bold text-white/60 uppercase tracking-wider">Demographics</p>
            <DataCorrectionDialog propertyId={property.id} isDemo={isDemo} />
          </div>
          <div className="space-y-3">
            {demographics.population && (
              <div>
                <div className="flex items-center justify-between mb-1"><span className="text-xs text-white/50">Population (3-mi)</span><span className="text-xs font-bold text-white">{demographics.population.toLocaleString()}</span></div>
                <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden"><div className="h-full rounded-full bg-[#22C55E]" style={{ width: `${Math.min(100, (demographics.population / 100000) * 100)}%` }} /></div>
              </div>
            )}
            {demographics.medianIncome && (
              <div>
                <div className="flex items-center justify-between mb-1"><span className="text-xs text-white/50">Median Income</span><span className="text-xs font-bold text-white">${demographics.medianIncome.toLocaleString()}</span></div>
                <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden"><div className="h-full rounded-full bg-[#C8A661]" style={{ width: `${Math.min(100, (demographics.medianIncome / 120000) * 100)}%` }} /></div>
              </div>
            )}
            {demographics.renterPercent && (
              <div>
                <div className="flex items-center justify-between mb-1"><span className="text-xs text-white/50">Renter %</span><span className="text-xs font-bold text-white">{demographics.renterPercent}%</span></div>
                <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden"><div className="h-full rounded-full bg-[#3B82F6]" style={{ width: `${demographics.renterPercent}%` }} /></div>
              </div>
            )}
          </div>
        </div>
      )}

      {factors.length > 0 && (
        <div className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06]">
          <p className="text-xs font-bold text-white/60 uppercase tracking-wider mb-3">Score Breakdown</p>
          <div className="space-y-2">
            {factors.slice(0, 10).map((f: any, i: number) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs text-white/50 w-32 flex-shrink-0 truncate">{f.name || f.label}</span>
                <div className="flex-1 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${f.score || f.value || 50}%`, backgroundColor: (f.score || f.value || 50) >= 70 ? "#22C55E" : (f.score || f.value || 50) >= 50 ? "#FBBF24" : "#EF4444" }} />
                </div>
                <span className="text-xs font-bold text-white/60 w-8 text-right">{f.score || f.value || "-"}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CompetitionRadarSection({ property, isDemo }: { property: OwnerProperty; isDemo: boolean }) {
  const { data: competitorData, isLoading, refetch } = useQuery<any>({
    queryKey: ["/api/my-laundromat/properties", property.id, "competitors"],
    enabled: false,
  });
  const [hasRun, setHasRun] = useState(isDemo);

  const demoCompetitors = isDemo ? {
    competitors: [
      { name: "WashWorld Express", rating: 4.3, reviewCount: 186, distance: "0.4 mi", threat: "High" },
      { name: "Spin City Laundry", rating: 3.8, reviewCount: 92, distance: "0.9 mi", threat: "Moderate" },
      { name: "QuickWash 24hr", rating: 4.1, reviewCount: 143, distance: "1.2 mi", threat: "Moderate" },
      { name: "Clean Machines Laundromat", rating: 3.2, reviewCount: 41, distance: "1.8 mi", threat: "Low" },
      { name: "Fresh Start Wash & Fold", rating: 4.5, reviewCount: 210, distance: "2.1 mi", threat: "High" },
      { name: "Bubble Up Laundry", rating: 3.6, reviewCount: 67, distance: "2.5 mi", threat: "Low" },
    ],
    saturation: "moderate",
    advantages: [
      "Larger facility gives you capacity to handle peak hours",
      "Full-service model differentiates from self-service only competitors",
      "High machine count reduces customer wait times",
    ],
  } : null;

  const runAnalysis = () => { setHasRun(true); if (!isDemo) refetch(); };
  const data = isDemo ? demoCompetitors : competitorData;

  if (!hasRun) return (
    <div className="bg-gradient-to-br from-[#09152B] to-[#162544] rounded-xl p-8 border border-white/[0.08] text-center">
      <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.2)" }}><Target className="h-7 w-7 text-red-400" /></div>
      <h3 className="text-lg font-black text-white mb-2">Competition Radar</h3>
      <p className="text-sm text-white/40 max-w-md mx-auto mb-5">Scan for nearby competitors, their reviews, pricing, and threat level.</p>
      <Button style={{ backgroundColor: "#C8A661", color: "#0A1628" }} className="font-bold" onClick={runAnalysis} data-testid="button-run-competitors"><Search className="h-4 w-4 mr-2" /> Scan Competitors</Button>
    </div>
  );

  if (isLoading && !isDemo) return (
    <div className="bg-white/[0.03] rounded-xl p-8 border border-white/[0.06] text-center">
      <div className="w-10 h-10 rounded-full border-2 border-red-400 border-t-transparent animate-spin mx-auto mb-4" />
      <p className="text-sm text-white/60">Scanning for nearby competitors...</p>
    </div>
  );

  const competitors = data?.competitors || [];
  const saturation = data?.saturation || "moderate";
  const advantages = data?.advantages || [];
  const threatColors: Record<string, string> = { High: "#EF4444", Moderate: "#FBBF24", Low: "#22C55E" };

  return (
    <div className="space-y-4">
      <div className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06]">
        <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
          <div className="flex items-center gap-2"><Target className="h-4 w-4 text-red-400" /><span className="text-sm font-bold text-white uppercase tracking-wider">Market Saturation</span></div>
          <Badge className="no-default-hover-elevate no-default-active-elevate text-xs border-0"
            style={{ backgroundColor: saturation === "high" ? "#EF444420" : saturation === "low" ? "#22C55E20" : "#FBBF2420",
              color: saturation === "high" ? "#EF4444" : saturation === "low" ? "#22C55E" : "#FBBF24" }}>
            {saturation.toUpperCase()}
          </Badge>
        </div>
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-white/[0.04] rounded-lg p-3 text-center"><p className="text-2xl font-black text-white">{competitors.length}</p><p className="text-xs text-white/30">Competitors Found</p></div>
          <div className="bg-white/[0.04] rounded-lg p-3 text-center"><p className="text-2xl font-black text-red-400">{competitors.filter((c: any) => c.threat === "High").length}</p><p className="text-xs text-white/30">High Threat</p></div>
          <div className="bg-white/[0.04] rounded-lg p-3 text-center"><p className="text-2xl font-black text-[#22C55E]">{competitors.filter((c: any) => c.threat === "Low").length}</p><p className="text-xs text-white/30">Low Threat</p></div>
        </div>
      </div>
      {competitors.length > 0 && (
        <div className="space-y-2">
          {competitors.slice(0, 8).map((c: any, i: number) => (
            <div key={i} className="bg-white/[0.03] rounded-xl p-4 border border-white/[0.06] flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/[0.04] flex-shrink-0"><Store className="h-5 w-5 text-white/30" /></div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{c.name}</p>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  {c.rating && <div className="flex items-center gap-0.5"><Star className="h-3 w-3 text-[#C8A661]" /><span className="text-xs text-white/50">{c.rating}</span>{c.reviewCount && <span className="text-xs text-white/25">({c.reviewCount})</span>}</div>}
                  {c.distance && <span className="text-xs text-white/25">{c.distance}</span>}
                </div>
              </div>
              <Badge className="no-default-hover-elevate no-default-active-elevate text-xs border-0 flex-shrink-0" style={{ backgroundColor: `${threatColors[c.threat] || "#6B7280"}20`, color: threatColors[c.threat] || "#6B7280" }}>{c.threat || "Unknown"}</Badge>
            </div>
          ))}
        </div>
      )}
      {advantages.length > 0 && (
        <div className="bg-gradient-to-r from-[#09152B] to-[#162544] rounded-xl p-5 border border-[#22C55E]/15">
          <div className="flex items-center gap-2 mb-3"><ShieldCheck className="h-4 w-4 text-[#22C55E]" /><span className="text-xs font-bold text-[#22C55E] uppercase tracking-wider">Your Advantages</span></div>
          <div className="space-y-2">
            {advantages.map((a: string, i: number) => <div key={i} className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E] mt-0.5 flex-shrink-0" /><p className="text-sm text-white/60">{a}</p></div>)}
          </div>
        </div>
      )}
    </div>
  );
}

function ServiceHubSection({ property, equipment, isDemo }: { property: OwnerProperty; equipment: OwnerEquipment[]; isDemo: boolean }) {
  const [selectedMachine, setSelectedMachine] = useState<OwnerEquipment | null>(null);
  const [symptom, setSymptom] = useState(isDemo ? "machine won't drain properly, water pooling" : "");
  const [diagnosisResult, setDiagnosisResult] = useState<any>(isDemo ? {
    diagnosis: "The drain pump is likely clogged or malfunctioning. This is a common issue with T-600 front-load washers after 4+ years of heavy commercial use. Foreign objects (coins, lint buildup) can restrict the impeller.",
    possibleCauses: ["Clogged drain pump filter (most common)", "Worn or damaged drain pump impeller", "Kinked or obstructed drain hose", "Faulty drain pump motor"],
    repairSteps: ["Power off and disconnect the machine", "Access the drain pump filter (bottom front panel)", "Remove debris from the pump filter and impeller housing", "Inspect the impeller for cracks or damage", "Clear the drain hose of obstructions", "Test the drain pump motor with a multimeter (should read 5-15 ohms)", "Reassemble and run a test cycle"],
  } : null);
  const [diagnosing, setDiagnosing] = useState(false);

  useEffect(() => {
    if (isDemo && equipment.length > 0 && !selectedMachine) {
      setSelectedMachine(equipment[0]);
    }
  }, [isDemo, equipment, selectedMachine]);

  const runDiagnosis = async () => {
    if (isDemo) return;
    if (!selectedMachine && !symptom) return;
    setDiagnosing(true);
    setDiagnosisResult(null);
    try {
      const res = await apiRequest("POST", "/api/service-guy/smart-diagnose", {
        brand: selectedMachine?.brand || "Unknown", model: selectedMachine?.model || "",
        machineType: selectedMachine?.machineType || "washer", symptom: symptom || "general maintenance check", errorCode: "",
      });
      setDiagnosisResult(await res.json());
    } catch { setDiagnosisResult({ error: "Unable to run diagnosis" }); }
    setDiagnosing(false);
  };

  const needsMaintenance = equipment.filter(e => {
    if (!e.purchaseDate) return false;
    const ageYears = (Date.now() - new Date(e.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    return ageYears > 7 || e.condition === "poor" || e.condition === "fair";
  });

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-[#09152B] to-[#162544] rounded-xl p-5 border border-white/[0.08]">
        <div className="flex items-center gap-2 mb-4">
          <Wrench className="h-4 w-4 text-[#C8A661]" />
          <span className="text-sm font-bold text-[#C8A661] uppercase tracking-wider">Service Guy AI</span>
          <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-[#22C55E]/15 text-[#22C55E]">81 Machine Models</Badge>
        </div>
        <div className="space-y-3">
          {equipment.length > 0 && (
            <div>
              <Label className="text-white/50 text-xs">Select Machine</Label>
              <Select value={selectedMachine ? String(selectedMachine.id) : ""} onValueChange={(v) => setSelectedMachine(equipment.find(e => String(e.id) === v) || null)}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1" data-testid="select-service-machine"><SelectValue placeholder="Choose a machine..." /></SelectTrigger>
                <SelectContent>{equipment.map((e) => <SelectItem key={e.id} value={String(e.id)}>{e.brand} {e.model || ""} ({e.machineType})</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div>
            <Label className="text-white/50 text-xs">Describe the Issue</Label>
            <Input className="bg-white/5 border-white/10 text-white mt-1" placeholder="e.g., machine won't drain, unusual noise..." value={symptom} onChange={(e) => setSymptom(e.target.value)} data-testid="input-service-symptom" />
          </div>
          {!isDemo && (
            <Button className="w-full font-bold" style={{ backgroundColor: "#C8A661", color: "#0A1628" }} onClick={runDiagnosis} disabled={diagnosing || (!selectedMachine && !symptom)} data-testid="button-run-diagnosis">
              {diagnosing ? <span className="flex items-center gap-2"><div className="w-4 h-4 rounded-full border-2 border-[#0A1628] border-t-transparent animate-spin" />Diagnosing...</span> : <span className="flex items-center gap-2"><Brain className="h-4 w-4" /> Run AI Diagnosis</span>}
            </Button>
          )}
        </div>
      </div>

      {diagnosisResult && !diagnosisResult.error && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06] space-y-3">
          <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#22C55E]" /><span className="text-sm font-bold text-white">Diagnosis Results</span></div>
          {diagnosisResult.diagnosis && <p className="text-sm text-white/60 leading-relaxed">{diagnosisResult.diagnosis}</p>}
          {diagnosisResult.possibleCauses?.length > 0 && (
            <div>
              <p className="text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Possible Causes</p>
              {diagnosisResult.possibleCauses.map((cause: string, i: number) => <div key={i} className="flex items-start gap-2 mb-1"><AlertTriangle className="h-3 w-3 text-[#FBBF24] mt-0.5 flex-shrink-0" /><span className="text-sm text-white/50">{cause}</span></div>)}
            </div>
          )}
          {diagnosisResult.repairSteps?.length > 0 && (
            <div>
              <p className="text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Repair Steps</p>
              {diagnosisResult.repairSteps.map((step: string, i: number) => <div key={i} className="flex items-start gap-2 mb-1"><span className="text-xs font-bold text-[#C8A661] w-4 flex-shrink-0">{i + 1}.</span><span className="text-sm text-white/50">{step}</span></div>)}
            </div>
          )}
          <Link href="/service-guy-ai"><Button variant="outline" size="sm" className="border-white/10 text-white/60 mt-2" data-testid="link-full-service-guy">Open Full Service Hub <ExternalLink className="h-3 w-3 ml-1" /></Button></Link>
        </motion.div>
      )}

      {needsMaintenance.length > 0 && (
        <div className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06]">
          <div className="flex items-center gap-2 mb-3"><AlertTriangle className="h-4 w-4 text-[#FBBF24]" /><span className="text-xs font-bold text-[#FBBF24] uppercase tracking-wider">Maintenance Alerts</span></div>
          <div className="space-y-2">
            {needsMaintenance.map((e) => {
              const age = e.purchaseDate ? Math.round((Date.now() - new Date(e.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000) * 10) / 10 : null;
              return (
                <div key={e.id} className="flex items-center gap-3 p-2 rounded-lg bg-white/[0.02]">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#FBBF24]/10"><Wrench className="h-4 w-4 text-[#FBBF24]" /></div>
                  <div className="flex-1"><p className="text-sm font-semibold text-white">{e.brand} {e.model || ""}</p><p className="text-xs text-white/30">{age ? `${age} years old` : ""}{e.condition === "poor" ? " - Condition: Poor" : e.condition === "fair" ? " - Condition: Fair" : ""}</p></div>
                  <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-[#FBBF24]/15 text-[#FBBF24]">Check Required</Badge>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function BenchmarksSection({ valuation, property }: { valuation: any; property: OwnerProperty }) {
  const benchmarks = [
    { label: "Revenue/Sq Ft", yours: valuation?.financials?.revenuePerSqFt, industry: 225, format: (v: number) => `$${v}` },
    { label: "Revenue/Machine", yours: valuation?.financials?.revenuePerMachine, industry: 14000, format: (v: number) => formatCurrency(v) },
    { label: "Profit Margin", yours: valuation?.financials?.profitMargin, industry: 28, format: (v: number) => `${v}%` },
    { label: "Turns/Day", yours: valuation?.financials?.avgTurnsPerDay, industry: 4.5, format: (v: number) => v?.toFixed(1) },
    { label: "Utility % of Revenue", yours: valuation?.financials?.utilityPercent, industry: 18, format: (v: number) => `${v?.toFixed(1)}%` },
    { label: "Labor % of Revenue", yours: valuation?.financials?.laborPercent, industry: 12, format: (v: number) => `${v?.toFixed(1)}%` },
  ];
  const hasData = valuation?.hasData;

  return (
    <div className="space-y-4">
      <div className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06]">
        <div className="flex items-center gap-2 mb-4">
          <Gauge className="h-4 w-4 text-[#C8A661]" /><span className="text-sm font-bold text-white uppercase tracking-wider">Industry Benchmarks</span>
          <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-white/[0.06] text-white/40">2026 Data</Badge>
        </div>
        <div className="space-y-4">
          {benchmarks.map((b) => {
            const yours = b.yours;
            const pct = yours != null ? Math.min(100, (yours / (b.industry * 1.5)) * 100) : 0;
            const indPct = Math.min(100, (b.industry / (b.industry * 1.5)) * 100);
            const isAbove = yours != null && yours >= b.industry;
            return (
              <div key={b.label}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-white/50">{b.label}</span>
                  <div className="flex items-center gap-3">
                    {hasData && yours != null ? (<><span className={`text-xs font-bold ${isAbove ? "text-[#22C55E]" : "text-[#FBBF24]"}`}>{b.format(yours)}</span><span className="text-xs text-white/20">vs {b.format(b.industry)} avg</span></>) : (<span className="text-xs text-white/20">Industry avg: {b.format(b.industry)}</span>)}
                  </div>
                </div>
                <div className="relative h-2 bg-white/[0.06] rounded-full overflow-hidden">
                  {hasData && yours != null && <div className="absolute h-full rounded-full transition-all duration-1000" style={{ width: `${pct}%`, backgroundColor: isAbove ? "#22C55E" : "#FBBF24" }} />}
                  <div className="absolute top-0 h-full w-0.5 bg-white/30" style={{ left: `${indPct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="bg-gradient-to-r from-[#09152B] to-[#162544] rounded-xl p-5 border border-white/[0.08]">
        <p className="text-xs font-bold text-white/60 uppercase tracking-wider mb-3">Industry Quick Stats (2026)</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[{ label: "Avg Store Revenue", value: "$275k/yr" }, { label: "Avg Machine Count", value: "32" }, { label: "Avg SDE Multiple", value: "2.8x" }, { label: "Avg Cap Rate", value: "8.5%" }].map((s) => (
            <div key={s.label} className="bg-white/[0.04] rounded-lg p-3 text-center"><p className="text-sm font-bold text-white">{s.value}</p><p className="text-xs text-white/30">{s.label}</p></div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SellPathSection({ property, valuation, isDemo }: { property: OwnerProperty; valuation: any; isDemo: boolean }) {
  const { toast } = useToast();
  const sellReadiness = useMemo(() => {
    const checks = [
      { label: "Financial records tracked", pass: valuation?.hasData, weight: 25 },
      { label: "Equipment portfolio documented", pass: isDemo || false, weight: 15 },
      { label: "Business type defined", pass: !!property.businessType, weight: 10 },
      { label: "Square footage entered", pass: !!property.squareFootage, weight: 10 },
      { label: "3+ months of financial data", pass: (valuation?.monthsCovered || 0) >= 3, weight: 20 },
      { label: "CLEANBI analysis completed", pass: isDemo || false, weight: 10 },
      { label: "Purchase price documented", pass: !!property.purchasePrice, weight: 10 },
    ];
    return { checks, score: checks.reduce((s, c) => s + (c.pass ? c.weight : 0), 0) };
  }, [property, valuation, isDemo]);

  const bestTimeIndicator = useMemo(() => {
    if (!valuation?.hasData) return { signal: "neutral", label: "Insufficient Data", desc: "Track 6+ months of financials for sell timing insights" };
    const growth = valuation.financials?.revenueGrowth || 0;
    const margin = valuation.financials?.profitMargin || 0;
    if (growth > 5 && margin > 30) return { signal: "strong", label: "Strong Sell Window", desc: "Revenue is growing and margins are healthy" };
    if (growth > 0 && margin > 20) return { signal: "good", label: "Good Timing", desc: "Steady performance will attract serious buyers" };
    if (growth < -5) return { signal: "wait", label: "Consider Waiting", desc: "Revenue is declining - stabilize before listing" };
    return { signal: "neutral", label: "Monitor Trends", desc: "Continue tracking for clearer sell timing signals" };
  }, [valuation]);

  const signalColors: Record<string, string> = { strong: "#22C55E", good: "#A3E635", neutral: "#FBBF24", wait: "#EF4444" };

  const createListingMutation = useMutation({
    mutationFn: async () => { const res = await apiRequest("POST", `/api/my-laundromat/properties/${property.id}/create-listing`, {}); return res.json(); },
    onSuccess: () => toast({ title: "Listing created", description: "Your laundromat has been added to the marketplace." }),
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-[#09152B] to-[#162544] rounded-xl p-6 border border-[#C8A661]/15">
        <div className="flex items-center gap-2 mb-5"><Megaphone className="h-4 w-4 text-[#C8A661]" /><span className="text-sm font-bold text-[#C8A661] uppercase tracking-wider">Best Time to Sell</span></div>
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${signalColors[bestTimeIndicator.signal]}15`, border: `2px solid ${signalColors[bestTimeIndicator.signal]}30` }}>
            {bestTimeIndicator.signal === "strong" ? <TrendingUp className="h-7 w-7" style={{ color: signalColors[bestTimeIndicator.signal] }} /> : bestTimeIndicator.signal === "wait" ? <Clock className="h-7 w-7" style={{ color: signalColors[bestTimeIndicator.signal] }} /> : <Activity className="h-7 w-7" style={{ color: signalColors[bestTimeIndicator.signal] }} />}
          </div>
          <div><p className="text-lg font-black text-white">{bestTimeIndicator.label}</p><p className="text-sm text-white/40">{bestTimeIndicator.desc}</p></div>
        </div>
        {valuation?.hasData && <div className="bg-white/[0.04] rounded-lg p-4 mb-4"><p className="text-xs text-white/30 uppercase tracking-wider mb-2">Estimated Listing Price Range</p><p className="text-3xl font-black text-white">{formatCurrency(valuation.valuation.low)} &mdash; {formatCurrency(valuation.valuation.high)}</p></div>}
      </div>

      <div className="bg-white/[0.03] rounded-xl p-5 border border-white/[0.06]">
        <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
          <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-white/40" /><span className="text-xs font-bold text-white/60 uppercase tracking-wider">Sell Readiness Score</span></div>
          <span className="text-sm font-black" style={{ color: sellReadiness.score >= 70 ? "#22C55E" : sellReadiness.score >= 40 ? "#FBBF24" : "#EF4444" }}>{sellReadiness.score}%</span>
        </div>
        <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden mb-4"><div className="h-full rounded-full transition-all" style={{ width: `${sellReadiness.score}%`, backgroundColor: sellReadiness.score >= 70 ? "#22C55E" : sellReadiness.score >= 40 ? "#FBBF24" : "#EF4444" }} /></div>
        <div className="space-y-2">
          {sellReadiness.checks.map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              {c.pass ? <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E] flex-shrink-0" /> : <div className="w-3.5 h-3.5 rounded-full border border-white/20 flex-shrink-0" />}
              <span className={`text-sm ${c.pass ? "text-white/60" : "text-white/30"}`}>{c.label}</span>
            </div>
          ))}
        </div>
      </div>

      {!isDemo && (
        <>
          <Button className="w-full font-bold" style={{ backgroundColor: "#C8A661", color: "#0A1628" }} onClick={() => createListingMutation.mutate()} disabled={createListingMutation.isPending || sellReadiness.score < 40} data-testid="button-create-listing">
            {createListingMutation.isPending ? "Creating..." : "Create Marketplace Listing"} <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
          <Link href="/list-your-laundromat"><Button variant="outline" className="w-full border-white/10 text-white/60" data-testid="link-sell-help">Need Help Selling the Business? <ExternalLink className="h-3 w-3 ml-1" /></Button></Link>
          <Link href="/list-equipment"><Button variant="outline" className="w-full border-white/10 text-white/60" data-testid="link-sell-equipment">Selling Equipment Instead? <ExternalLink className="h-3 w-3 ml-1" /></Button></Link>
          <a href={AADVANTAGE_LINK} target="_blank" rel="noopener noreferrer"><Button variant="outline" className="w-full border-[#C8A661]/30 text-[#C8A661] hover:bg-[#C8A661]/10" data-testid="link-aadvantage-sell">Trade up via AAdvantage Laundry <ExternalLink className="h-3 w-3 ml-1" /></Button></a>
        </>
      )}
    </div>
  );
}

function EmptyState({ onAddProperty, onStartDemo }: { onAddProperty: () => void; onStartDemo: () => void }) {
  return (
    <div className="space-y-0">
      <div className="relative -mx-4 -mt-6 mb-8">
        <div className="h-64 sm:h-80 overflow-hidden">
          <img src={heroImg} alt="Laundromat storefront" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#09152B]/60 via-[#09152B]/40 to-[#09152B]" />
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center px-4">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-3 drop-shadow-lg">Your Laundromat Intelligence Hub</h2>
            <p className="text-white/70 max-w-lg mx-auto text-sm sm:text-base leading-relaxed">
              Track your business value in real-time, monitor financials, manage equipment, analyze competition, and know exactly when to sell.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center items-center mb-8">
        <Button className="font-bold text-base px-8" style={{ backgroundColor: "#C8A661", color: "#0A1628" }} onClick={onAddProperty} data-testid="button-add-first-property">
          <Plus className="h-5 w-5 mr-2" /> Add Your Laundromat
        </Button>
        <Button variant="outline" className="border-[#C8A661]/30 text-[#C8A661] font-bold text-base px-8" onClick={onStartDemo} data-testid="button-start-demo">
          <Play className="h-5 w-5 mr-2" /> Try Interactive Demo
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          { icon: DollarSign, label: "Live 4-Method Valuation", color: "#22C55E" },
          { icon: BarChart3, label: "Monthly Financial Tracking", color: "#C8A661" },
          { icon: Wrench, label: "Equipment Portfolio", color: "#3B82F6" },
          { icon: Target, label: "Competition Radar", color: "#EF4444" },
          { icon: Brain, label: "Service Guy AI Diagnostics", color: "#A855F7" },
          { icon: Sparkles, label: "What-If Scenario Engine", color: "#F59E0B" },
        ].map((f) => (
          <div key={f.label} className="bg-white/[0.03] rounded-lg p-3 border border-white/[0.06]">
            <f.icon className="h-4 w-4 mx-auto mb-1.5" style={{ color: f.color }} />
            <p className="text-xs text-white/40 text-center">{f.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function WatchlistDigestToggle() {
  const { toast } = useToast();
  const { data, isLoading } = useQuery<{ watchlistDigestEnabled: boolean }>({
    queryKey: ["/api/my-laundromat/preferences"],
  });
  const mutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      const res = await apiRequest("PATCH", "/api/my-laundromat/preferences", { watchlistDigestEnabled: enabled });
      return res.json();
    },
    onSuccess: (d) => {
      queryClient.setQueryData(["/api/my-laundromat/preferences"], d);
      toast({ title: d.watchlistDigestEnabled ? "Weekly watchlist email ON" : "Weekly watchlist email OFF" });
    },
    onError: () => toast({ title: "Could not update preference", variant: "destructive" }),
  });

  if (isLoading) return null;
  const enabled = data?.watchlistDigestEnabled ?? true;

  return (
    <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 flex items-center justify-between gap-4 flex-wrap" data-testid="watchlist-digest-row">
      <div className="flex items-start gap-3">
        <div className="h-8 w-8 rounded-md bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center flex-shrink-0">
          <Mail className="h-4 w-4" />
        </div>
        <div>
          <div className="text-sm font-bold text-white">Weekly watchlist digest</div>
          <div className="text-xs text-white/50 max-w-md">We re-score your saved laundromats every week and email a short summary of changes. Free for all members.</div>
        </div>
      </div>
      <Switch
        checked={enabled}
        onCheckedChange={(v) => mutation.mutate(v)}
        disabled={mutation.isPending}
        data-testid="switch-watchlist-digest"
      />
    </div>
  );
}

// Buy-side pipeline — the targets a user is still chasing (scored/simulated/
// memo/sba), shown alongside owned properties. "Graduate to owned" converts a
// closed deal into an ownerProperties row so it flows into the dashboard above.
const DEAL_STAGE_LABEL: Record<string, string> = {
  scored: "Scored",
  simulated: "Simulated",
  memo: "Memo",
  sba: "SBA Pack",
  closing: "Closing",
};

function BuyerPipelineSection() {
  const { toast } = useToast();
  const { data: deals, isLoading } = useQuery<any[]>({
    queryKey: ["/api/deals"],
    retry: false,
  });

  const graduate = useMutation({
    mutationFn: async (dealId: number) => {
      const res = await apiRequest("POST", `/api/deals/${dealId}/graduate`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-laundromat/properties"] });
      toast({ title: "Graduated to owned", description: "This target is now a property in your dashboard." });
    },
    onError: () => {
      toast({ title: "Couldn't graduate deal", description: "Try again in a moment.", variant: "destructive" });
    },
  });

  const targets = (deals || []).filter((d) => d.status === "active" && d.stage !== "owned");
  if (isLoading || targets.length === 0) return null;

  return (
    <Card className="border-white/[0.06] bg-white/[0.03]" data-testid="section-buyer-pipeline">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="flex items-center gap-2 text-base text-white">
          <Target className="h-4 w-4 text-[#C8A661]" /> Targets in your pipeline
        </CardTitle>
        <Link href="/deals">
          <Button size="sm" variant="ghost" className="text-white/60" data-testid="button-view-all-deals">
            View all <ArrowRight className="ml-1 h-3 w-3" />
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="space-y-2">
        {targets.map((d) => (
          <div
            key={d.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-white/[0.03] p-3"
            data-testid={`row-target-${d.id}`}
          >
            <Link href={`/deals/${d.id}`} className="flex min-w-0 flex-1 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#C8A661]/15 text-xs font-bold tabular-nums text-[#C8A661]">
                {d.cleanbiScore ?? "—"}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{d.name || d.address}</p>
                <p className="truncate text-xs text-white/40">{d.address}</p>
              </div>
            </Link>
            <div className="flex items-center gap-2">
              <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-white/[0.06] text-xs text-white/50">
                {DEAL_STAGE_LABEL[d.stage] || d.stage}
              </Badge>
              <Button
                size="sm"
                variant="outline"
                className="border-[#C8A661]/30 text-white/80"
                onClick={() => graduate.mutate(d.id)}
                disabled={graduate.isPending}
                data-testid={`button-graduate-${d.id}`}
              >
                {graduate.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Home className="h-3 w-3" />}
                <span className="ml-1">I bought this</span>
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function MyLaundromat() {
  const [addPropertyOpen, setAddPropertyOpen] = useState(false);
  const [addFinancialOpen, setAddFinancialOpen] = useState(false);
  const [selectedPropertyId, setSelectedPropertyId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [demoMode, setDemoMode] = useState(false);

  // URL <-> tab sync so /my-laundromat?tab=operate deep-links work
  // (used by 301 redirects from the retired /my-laundromat?tab=operate route).
  const VALID_TABS = ["overview","portfolio","financials","equipment","intel","service","whatif","sell","operate"] as const;
  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t && (VALID_TABS as readonly string[]).includes(t)) setActiveTab(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (activeTab && activeTab !== "overview") url.searchParams.set("tab", activeTab);
    else url.searchParams.delete("tab");
    window.history.replaceState({}, "", url.toString());
  }, [activeTab]);

  const { data: properties, isLoading: propertiesLoading, isError: propertiesError, error: propertiesErrorObj } = useQuery<OwnerProperty[]>({
    queryKey: ["/api/my-laundromat/properties"],
    retry: false,
  });

  const isAuthError = propertiesError && /401|Authentication required|Unauthorized/i.test(String((propertiesErrorObj as Error)?.message || ""));

  // First-run wizard: auto-open the Add-Property dialog the very first time an
  // authenticated owner lands here with no property + no completed onboarding.
  // Persists via users.onboardingCompleted so it never re-opens for repeat visits.
  const { data: onboardingStatus } = useQuery<{ onboardingCompleted: boolean; hasProperties: boolean }>({
    queryKey: ["/api/my-laundromat/onboarding-status"],
    enabled: !isAuthError && !propertiesLoading,
    retry: false,
    staleTime: 60_000,
  });
  const [autoOpenedWizard, setAutoOpenedWizard] = useState(false);
  useEffect(() => {
    if (!autoOpenedWizard && onboardingStatus && !onboardingStatus.onboardingCompleted && !onboardingStatus.hasProperties && !demoMode) {
      setAddPropertyOpen(true);
      setAutoOpenedWizard(true);
    }
  }, [onboardingStatus, autoOpenedWizard, demoMode]);

  useEffect(() => {
    if (properties?.length && !selectedPropertyId && !demoMode) {
      setSelectedPropertyId(properties[0].id);
    }
  }, [properties, selectedPropertyId, demoMode]);

  const demoValuation = useMemo(() => demoMode ? buildDemoValuation() : null, [demoMode]);
  const demoFinancials = useMemo(() => demoMode ? generateDemoFinancials() : null, [demoMode]);

  const selectedProperty = demoMode ? DEMO_PROPERTY : properties?.find(p => p.id === selectedPropertyId);
  const propertyId = demoMode ? -1 : selectedPropertyId;

  const { data: valuation, isLoading: valuationLoading } = useQuery({
    queryKey: ["/api/my-laundromat/properties", selectedPropertyId, "valuation"],
    enabled: !!selectedPropertyId && !demoMode,
  });
  const { data: financials } = useQuery<OwnerFinancialSnapshot[]>({
    queryKey: ["/api/my-laundromat/properties", selectedPropertyId, "financials"],
    enabled: !!selectedPropertyId && !demoMode,
  });
  const { data: equipment, isLoading: equipmentLoading } = useQuery<OwnerEquipment[]>({
    queryKey: ["/api/my-laundromat/properties", selectedPropertyId, "equipment"],
    enabled: !!selectedPropertyId && !demoMode,
  });
  const { data: competitorData } = useQuery<any>({
    queryKey: ["/api/my-laundromat/properties", selectedPropertyId, "competitors"],
    enabled: false,
  });
  const { data: topLevelMaintSummary } = useQuery<any>({
    queryKey: ["/api/my-laundromat/properties", selectedPropertyId, "maintenance-summary"],
    enabled: !!selectedPropertyId && !demoMode,
  });
  const [competitorsFetched, setCompetitorsFetched] = useState(false);

  const activeValuation = demoMode ? demoValuation : valuation;
  const activeEquipment = demoMode ? DEMO_EQUIPMENT : (equipment || []);
  const activeFinancials = demoMode ? demoFinancials : financials;
  const activeMaintSummary = demoMode ? null : topLevelMaintSummary;
  const isDemo = demoMode;

  if (propertiesError && !demoMode) {
    if (isAuthError) {
      return (
        <div className="min-h-screen flex items-center justify-center" style={{ background: "linear-gradient(180deg, #09152B 0%, #0A1628 100%)" }}>
          <div className="text-center px-6 max-w-md" data-testid="my-laundromat-signin-state">
            <Building2 className="w-12 h-12 text-[#C8A661] mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-3">Sign in to your dashboard</h2>
            <p className="text-white/60 mb-8 leading-relaxed">
              My Laundromat is your private owner dashboard — live valuation, financials, equipment health, and AI diagnostics for your store.
            </p>
            <div className="flex flex-col gap-3">
              <a href="/sign-in?redirect_url=%2Fmy-laundromat" data-testid="link-my-laundromat-signin">
                <Button className="w-full bg-[#C8A661] text-[#09152B] font-bold hover:bg-[#B5944D]" data-testid="button-my-laundromat-signin">
                  Sign In
                </Button>
              </a>
              <Button
                variant="outline"
                className="w-full border-white/20 text-white hover:bg-white/10"
                onClick={() => setDemoMode(true)}
                data-testid="button-my-laundromat-demo"
              >
                Try Demo Mode
              </Button>
            </div>
            <div className="mt-8 pt-6 border-t border-white/10 text-left">
              <p className="text-xs font-bold tracking-widest uppercase text-[#C8A661] mb-2">No account yet? Try a free tool first.</p>
              <Link href="/service-guy">
                <Button variant="ghost" className="w-full justify-start text-white/70 hover:text-white hover:bg-white/5" data-testid="link-signin-service-guy">
                  <Wrench className="h-4 w-4 mr-2 text-[#C8A661]" />
                  Service Guy AI — diagnose any machine free
                  <ArrowRight className="h-3 w-3 ml-auto" />
                </Button>
              </Link>
              <Link href="/cleanbi-explorer">
                <Button variant="ghost" className="w-full justify-start text-white/70 hover:text-white hover:bg-white/5" data-testid="link-signin-cleanbi">
                  <MapPin className="h-4 w-4 mr-2 text-[#C8A661]" />
                  Score any US laundromat location free
                  <ArrowRight className="h-3 w-3 ml-auto" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "linear-gradient(180deg, #09152B 0%, #0A1628 100%)" }}>
        <div className="text-center px-6 max-w-md" data-testid="my-laundromat-error-state">
          <Building2 className="w-12 h-12 text-white/20 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Unable to load your dashboard</h2>
          <p className="text-white/50 mb-6">Check your connection and try again.</p>
          <Button variant="outline" className="border-white/20 text-white hover:bg-white/10" onClick={() => window.location.reload()} data-testid="button-my-laundromat-retry">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (propertiesLoading && !demoMode) {
    return (
      <div className="min-h-screen" style={{ background: "linear-gradient(180deg, #09152B 0%, #0A1628 100%)" }}>
        <div className="max-w-6xl mx-auto px-4 py-12">
          <Skeleton className="h-12 w-64 mx-auto mb-8 bg-white/5" />
          <Skeleton className="h-96 w-full bg-white/5 rounded-xl" />
        </div>
      </div>
    );
  }

  const hasProperties = !demoMode && properties && properties.length > 0;
  const showDashboard = demoMode || (hasProperties && selectedProperty);

  return (
    <>
      <SEO
        title="My Laundromat — Owner's Dashboard"
        description="Track your laundromat's live valuation, financials, equipment, and competition. The most complete business intelligence dashboard for laundromat owners."
        url="/my-laundromat"
      />
      <div className="min-h-screen" style={{ background: "linear-gradient(180deg, #09152B 0%, #0A1628 100%)" }}>
        {demoMode && <DemoBanner onExit={() => { setDemoMode(false); setActiveTab("overview"); }} />}

        <div className="border-b border-white/[0.06]" style={{ background: "linear-gradient(135deg, #09152B 0%, #0f1d35 50%, #162544 100%)" }}>
          <div className="max-w-6xl mx-auto px-4 py-6">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: "rgba(200,166,97,0.12)", border: "1px solid rgba(200,166,97,0.2)" }}>
                  <Building2 className="h-5 w-5 text-[#C8A661]" />
                </div>
                <div>
                  <h1 className="text-xl font-black text-white">My Laundromat</h1>
                  <p className="text-xs text-white/30">Owner's Intelligence Platform</p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {!demoMode && hasProperties && properties!.length > 1 && (
                  <Select value={String(selectedPropertyId)} onValueChange={(v) => setSelectedPropertyId(parseInt(v))}>
                    <SelectTrigger className="bg-white/5 border-white/10 text-white w-52" data-testid="select-property"><SelectValue /></SelectTrigger>
                    <SelectContent>{properties!.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}</SelectContent>
                  </Select>
                )}
                {!demoMode && (
                  <Button size="sm" variant="outline" className="border-white/10 text-white/60" onClick={() => setAddPropertyOpen(true)} data-testid="button-add-property">
                    <Plus className="h-3 w-3 mr-1" /> Add Location
                  </Button>
                )}
              </div>
            </div>

            {selectedProperty && (
              <div className="flex items-center gap-3 mt-3 flex-wrap">
                <div className="flex items-center gap-1.5 text-white/30"><MapPin className="h-3 w-3" /><span className="text-xs">{selectedProperty.address}</span></div>
                {selectedProperty.machineCount && <Badge className="no-default-hover-elevate no-default-active-elevate text-xs border-0 bg-white/[0.06] text-white/40">{selectedProperty.machineCount} machines</Badge>}
                {selectedProperty.squareFootage && <Badge className="no-default-hover-elevate no-default-active-elevate text-xs border-0 bg-white/[0.06] text-white/40">{selectedProperty.squareFootage.toLocaleString()} sqft</Badge>}
                {selectedProperty.businessType && (
                  <Badge className="no-default-hover-elevate no-default-active-elevate text-xs border-0 bg-[#C8A661]/10 text-[#C8A661]">
                    {selectedProperty.businessType === "coin" ? "Self-Service" : selectedProperty.businessType === "wdf" ? "WDF" : selectedProperty.businessType === "combo" ? "Combo" : "Full Service"}
                  </Badge>
                )}
                {selectedProperty.cleanbiGrade && (
                  <Badge className="no-default-hover-elevate no-default-active-elevate text-xs border-0 font-bold"
                    style={{ backgroundColor: `${GRADE_COLORS[selectedProperty.cleanbiGrade] || "#C8A661"}20`, color: GRADE_COLORS[selectedProperty.cleanbiGrade] || "#C8A661" }}>
                    CLEANBI: {selectedProperty.cleanbiGrade} ({selectedProperty.cleanbiScore})
                  </Badge>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
          {!demoMode && <BuyerPipelineSection />}
          {!showDashboard ? (
            <EmptyState onAddProperty={() => setAddPropertyOpen(true)} onStartDemo={() => { setDemoMode(true); setActiveTab("overview"); }} />
          ) : selectedProperty ? (
            <div className="space-y-6">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <div className="overflow-x-auto -mx-1 px-1">
                  <TabsList className="bg-white/[0.04] border border-white/[0.06] p-1 inline-flex w-auto min-w-full sm:min-w-0">
                    <TabsTrigger value="overview" className="data-[state=active]:bg-[#C8A661]/20 data-[state=active]:text-[#C8A661] text-white/40 text-xs" data-testid="tab-overview"><BarChart3 className="h-3 w-3 mr-1.5" /> Overview</TabsTrigger>
                    {hasProperties && properties!.length > 1 && (
                      <TabsTrigger value="portfolio" className="data-[state=active]:bg-[#C8A661]/20 data-[state=active]:text-[#C8A661] text-white/40 text-xs" data-testid="tab-portfolio"><Building2 className="h-3 w-3 mr-1.5" /> Portfolio</TabsTrigger>
                    )}
                    <TabsTrigger value="financials" className="data-[state=active]:bg-[#C8A661]/20 data-[state=active]:text-[#C8A661] text-white/40 text-xs" data-testid="tab-financials"><DollarSign className="h-3 w-3 mr-1.5" /> Financials</TabsTrigger>
                    <TabsTrigger value="equipment" className="data-[state=active]:bg-[#C8A661]/20 data-[state=active]:text-[#C8A661] text-white/40 text-xs" data-testid="tab-equipment"><Wrench className="h-3 w-3 mr-1.5" /> Equipment</TabsTrigger>
                    <TabsTrigger value="intel" className="data-[state=active]:bg-[#C8A661]/20 data-[state=active]:text-[#C8A661] text-white/40 text-xs" data-testid="tab-intel"><Radar className="h-3 w-3 mr-1.5" /> Market</TabsTrigger>
                    <TabsTrigger value="service" className="data-[state=active]:bg-[#C8A661]/20 data-[state=active]:text-[#C8A661] text-white/40 text-xs" data-testid="tab-service"><Brain className="h-3 w-3 mr-1.5" /> Service</TabsTrigger>
                    <TabsTrigger value="whatif" className="data-[state=active]:bg-[#C8A661]/20 data-[state=active]:text-[#C8A661] text-white/40 text-xs" data-testid="tab-whatif"><Sparkles className="h-3 w-3 mr-1.5" /> What-If</TabsTrigger>
                    <TabsTrigger value="sell" className="data-[state=active]:bg-[#C8A661]/20 data-[state=active]:text-[#C8A661] text-white/40 text-xs" data-testid="tab-sell"><Megaphone className="h-3 w-3 mr-1.5" /> Sell</TabsTrigger>
                    <TabsTrigger value="operate" className="data-[state=active]:bg-[#C8A661]/20 data-[state=active]:text-[#C8A661] text-white/40 text-xs" data-testid="tab-operate"><Settings className="h-3 w-3 mr-1.5" /> Operate</TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="portfolio" className="space-y-6 mt-6">
                  <PortfolioRollupSection onSelectProperty={(id) => { setSelectedPropertyId(id); setActiveTab("overview"); }} />
                </TabsContent>

                <TabsContent value="overview" className="space-y-6 mt-6">
                  <WatchlistDigestToggle />
                  <BusinessKPIStrip valuation={activeValuation} property={selectedProperty} isDemo={isDemo} />
                  <SmartAlertsSection valuation={activeValuation} onJumpToEquipment={() => setActiveTab("equipment")} />
                  <LocationMapSection property={selectedProperty} competitorData={competitorData} isDemo={isDemo} />

                  <BusinessHealthSection valuation={activeValuation} equipment={activeEquipment} maintSummary={activeMaintSummary} isDemo={isDemo} />

                  {!isDemo && valuationLoading ? <Skeleton className="h-64 w-full bg-white/5 rounded-xl" /> : <ValuationSection valuation={activeValuation} propertyId={propertyId} isDemo={isDemo} />}

                  {!isDemo && (activeValuation as any)?.hasData && <NextCTA variant="banner" />}

                  <ActionItemsSection propertyId={propertyId || -1} isDemo={isDemo} />

                  <FinancialChartsSection valuation={activeValuation} />

                  <TierGate feature="my-laundromat-photos" requiredTier="Pro">
                    <PhotoGallerySection property={selectedProperty} isDemo={isDemo} />
                  </TierGate>

                  {!(activeValuation as any)?.hasData && !isDemo && (
                    <div className="bg-white/[0.03] rounded-xl p-6 text-center border border-[#C8A661]/15">
                      <Calendar className="h-8 w-8 mx-auto mb-3 text-[#C8A661]" />
                      <h3 className="text-base font-bold text-white mb-1">Start Tracking Your Financials</h3>
                      <p className="text-sm text-white/40 mb-4 max-w-md mx-auto">Add your first monthly snapshot to unlock live valuation, trend charts, and revenue benchmarks.</p>
                      <Button style={{ backgroundColor: "#C8A661", color: "#0A1628" }} className="font-bold" onClick={() => setAddFinancialOpen(true)} data-testid="button-add-first-financial">
                        <Plus className="h-4 w-4 mr-2" /> Add Monthly Financials
                      </Button>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="financials" className="space-y-6 mt-6">
                  <TierGate feature="my-laundromat-financials" requiredTier="Pro">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2"><DollarSign className="h-4 w-4 text-[#22C55E]" /><span className="text-sm font-bold text-white uppercase tracking-wider">Monthly Financials</span></div>
                        {!isDemo && (
                          <Button size="sm" style={{ backgroundColor: "#C8A661", color: "#0A1628" }} onClick={() => setAddFinancialOpen(true)} data-testid="button-add-financial">
                            <Plus className="h-3 w-3 mr-1" /> Add Month
                          </Button>
                        )}
                      </div>

                      <SquareConnectionPanel laundromatId={propertyId || undefined} />

                      <ExpenseAnalysisSection valuation={activeValuation} />

                      <FinancialChartsSection valuation={activeValuation} />

                      {activeFinancials && activeFinancials.length > 0 ? (
                        <div className="bg-white/[0.03] rounded-xl border border-white/[0.06] overflow-hidden">
                          <div className="overflow-x-auto">
                            <table className="w-full">
                              <thead>
                                <tr className="border-b border-white/[0.06]">
                                  <th className="text-left text-xs font-bold text-white/30 uppercase tracking-wider px-4 py-3">Month</th>
                                  <th className="text-right text-xs font-bold text-white/30 uppercase tracking-wider px-4 py-3">Revenue</th>
                                  <th className="text-right text-xs font-bold text-white/30 uppercase tracking-wider px-4 py-3">Expenses</th>
                                  <th className="text-right text-xs font-bold text-white/30 uppercase tracking-wider px-4 py-3">Net Income</th>
                                  <th className="text-right text-xs font-bold text-white/30 uppercase tracking-wider px-4 py-3">Margin</th>
                                </tr>
                              </thead>
                              <tbody>
                                {[...activeFinancials].reverse().map((s: any) => {
                                  const expenses = (s.utilities || 0) + (s.rent || 0) + (s.labor || 0) + (s.supplies || 0) + (s.maintenance || 0) + (s.insurance || 0) + (s.marketing || 0) + (s.otherExpenses || 0);
                                  const margin = (s.grossRevenue || 0) > 0 ? ((s.netIncome || 0) / (s.grossRevenue || 1)) * 100 : 0;
                                  return (
                                    <tr key={s.id} className="border-b border-white/[0.03] last:border-0">
                                      <td className="px-4 py-3 text-sm font-semibold text-white">{formatMonth(s.month)}</td>
                                      <td className="px-4 py-3 text-sm text-right text-green-400 font-semibold">{formatCurrency(s.grossRevenue)}</td>
                                      <td className="px-4 py-3 text-sm text-right text-red-400">{formatCurrency(expenses)}</td>
                                      <td className="px-4 py-3 text-sm text-right font-bold text-white">{formatCurrency(s.netIncome)}</td>
                                      <td className="px-4 py-3 text-sm text-right"><span className={margin >= 30 ? "text-green-400" : margin >= 20 ? "text-yellow-400" : "text-red-400"}>{margin.toFixed(1)}%</span></td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ) : !isDemo ? (
                        <div className="bg-white/[0.03] rounded-xl p-8 text-center border border-white/[0.06]">
                          <BarChart3 className="h-8 w-8 mx-auto mb-2 text-white/15" />
                          <p className="text-sm text-white/40">No financial snapshots yet</p>
                        </div>
                      ) : null}

                      {activeValuation && (activeValuation as any).hasData && <ValuationSection valuation={activeValuation} propertyId={propertyId} isDemo={isDemo} />}
                    </div>
                  </TierGate>
                </TabsContent>

                <TabsContent value="equipment" className="space-y-6 mt-6">
                  <TierGate feature="my-laundromat-equipment" requiredTier="Pro">
                    <EquipmentSection propertyId={propertyId!} equipment={activeEquipment} isDemo={isDemo} />
                  </TierGate>
                </TabsContent>

                <TabsContent value="intel" className="space-y-6 mt-6">
                  <TierGate feature="my-laundromat-intel" requiredTier="Pro">
                    <CLEANBIIntelSection property={selectedProperty} isDemo={isDemo} />
                    <LocationMapSection property={selectedProperty} competitorData={competitorData} isDemo={isDemo} />
                    <CompetitionRadarSection property={selectedProperty} isDemo={isDemo} />
                  </TierGate>
                </TabsContent>

                <TabsContent value="service" className="space-y-6 mt-6">
                  <TierGate feature="my-laundromat-service" requiredTier="Pro">
                    <ServiceHubSection property={selectedProperty} equipment={activeEquipment} isDemo={isDemo} />
                  </TierGate>
                </TabsContent>

                <TabsContent value="whatif" className="space-y-6 mt-6">
                  <TierGate feature="my-laundromat-whatif" requiredTier="Business">
                    <WhatIfSection valuation={activeValuation} propertyId={propertyId || -1} isDemo={isDemo} />
                    {!(activeValuation as any)?.hasData && !isDemo && (
                      <div className="bg-white/[0.03] rounded-xl p-8 text-center border border-white/[0.06]">
                        <Sparkles className="h-8 w-8 mx-auto mb-2 text-white/15" />
                        <p className="text-sm text-white/40">Add financial data first</p>
                      </div>
                    )}
                  </TierGate>
                </TabsContent>

                <TabsContent value="sell" className="space-y-6 mt-6">
                  <TierGate feature="my-laundromat-sell" requiredTier="Business">
                    <SellPathSection property={selectedProperty} valuation={activeValuation} isDemo={isDemo} />
                  </TierGate>
                </TabsContent>

                <TabsContent value="operate" className="mt-6 -mx-4">
                  <TierGate feature="my-laundromat-operate" requiredTier="Pro">
                    <POSCommandCenter />
                  </TierGate>
                </TabsContent>
              </Tabs>

              <TierGate feature="my-laundromat-benchmarks" requiredTier="Business">
                <BenchmarksSection valuation={activeValuation} property={selectedProperty} />
              </TierGate>
            </div>
          ) : null}
        </div>

        <AddPropertyModal open={addPropertyOpen} onOpenChange={setAddPropertyOpen} onSuccess={() => {}} />
        {selectedPropertyId && !demoMode && (
          <AddFinancialModal propertyId={selectedPropertyId} open={addFinancialOpen} onOpenChange={setAddFinancialOpen} />
        )}
      </div>
    </>
  );
}
