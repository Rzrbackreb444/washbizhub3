import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  MapPin, DollarSign, Wrench, Plus, Trash2, Calculator, TrendingUp,
  Lock, Crown, Save, FileDown, Info, CheckCircle2, AlertCircle, FileText, ArrowRight,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { NextCTA } from "@/components/NextCTA";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

import { SEO } from "@/components/SEO";
import { Breadcrumb } from "@/components/Breadcrumb";
import { ValuationDisclaimer } from "@/components/LegalDisclaimer";
import { FAQDisplay } from "@/components/FAQDisplay";
import { getFAQs } from "@/lib/seo-content-registry";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ACQUISITION_MEMO_PRICE_DOLLARS } from "@shared/subscription-tiers";

const MACHINE_TYPES = [
  { value: "washer", label: "Washer" },
  { value: "dryer", label: "Dryer" },
  { value: "combo", label: "Combo" },
  { value: "folder", label: "Folder" },
  { value: "ironer", label: "Ironer" },
];

const BRANDS = [
  { value: "speed_queen", label: "Speed Queen" },
  { value: "dexter", label: "Dexter" },
  { value: "huebsch", label: "Huebsch" },
  { value: "maytag", label: "Maytag" },
  { value: "continental_girbau", label: "Continental Girbau" },
  { value: "wascomat", label: "Wascomat" },
  { value: "electrolux", label: "Electrolux" },
  { value: "ipso", label: "Ipso" },
  { value: "unimac", label: "Unimac" },
  { value: "primus", label: "Primus" },
  { value: "alliance", label: "Alliance" },
  { value: "adc", label: "ADC" },
  { value: "lg", label: "LG" },
  { value: "fagor", label: "Fagor" },
  { value: "other", label: "Other" },
];

const GRADE_COLORS: Record<string, string> = {
  A: "text-green-500 border-green-500/50",
  B: "text-lime-500 border-lime-500/50",
  C: "text-[#C8A661] border-[#C8A661]/50",
  D: "text-orange-500 border-orange-500/50",
  F: "text-red-500 border-red-500/50",
};

interface EquipmentRow {
  id: string;
  machineType: string;
  brand: string;
  ageYears: number;
  purchaseCost: number;
  quantity: number;
}

const SEED_EQUIPMENT: EquipmentRow[] = [
  { id: "eq-1", machineType: "washer", brand: "speed_queen", ageYears: 5, purchaseCost: 7500, quantity: 20 },
  { id: "eq-2", machineType: "dryer", brand: "speed_queen", ageYears: 5, purchaseCost: 5000, quantity: 22 },
];

function fmtMoney(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `$${(n / 1000).toFixed(0)}K`;
  return `$${Math.round(n).toLocaleString()}`;
}

function parseNum(v: string): number {
  const n = Number(v.replace(/[^0-9.]/g, ""));
  return isFinite(n) ? n : 0;
}

const valuationFaqs = getFAQs("valuationCalculator");

function useGoogleAutocomplete(
  inputRef: React.RefObject<HTMLInputElement | null>,
  onSelect: (address: string) => void,
) {
  const acRef = useRef<any>(null);
  useEffect(() => {
    if (!inputRef.current || acRef.current) return;
    const init = () => {
      if (!(window as any).google?.maps?.places || !inputRef.current) return;
      try {
        acRef.current = new (window as any).google.maps.places.Autocomplete(inputRef.current, {
          types: ["address"],
          componentRestrictions: { country: "us" },
          fields: ["formatted_address", "geometry"],
        });
        acRef.current.addListener("place_changed", () => {
          const p = acRef.current.getPlace();
          if (p?.formatted_address) onSelect(p.formatted_address);
        });
      } catch {}
    };
    if ((window as any).google?.maps?.places) {
      init();
    } else {
      const existing = document.querySelector('script[src*="maps.googleapis.com"]');
      if (!existing) {
        const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
        if (!key) return;
        const s = document.createElement("script");
        s.src = `https://maps.googleapis.com/maps/api/js?key=${key}&libraries=places`;
        s.async = true;
        s.onload = init;
        document.head.appendChild(s);
      } else {
        const t = setInterval(() => {
          if ((window as any).google?.maps?.places) {
            clearInterval(t);
            init();
          }
        }, 200);
        return () => clearInterval(t);
      }
    }
  }, [inputRef, onSelect]);
}

const valuationStructuredData = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Laundromat Valuation Calculator",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web Browser",
  description:
    "Free laundromat valuation calculator. Auto-pulls the CLEANBI location score for any address, applies brand-aware equipment depreciation, and shows EBITDA-multiple business value with SBA financing fit. Lender-ready breakdown for Pro.",
  url: "https://washbizhub.com/valuation-calculator",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  author: { "@type": "Organization", name: "WashBizHub", url: "https://washbizhub.com" },
};

export default function ValuationCalculator() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: authUser } = useQuery<any>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });
  const isLoggedIn = !!authUser?.id;

  const dealId = typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("dealId")
    : null;

  const [address, setAddress] = useState("");
  const [propertyName, setPropertyName] = useState("");
  const [cleanbi, setCleanbi] = useState<{ score: number; grade: string } | null>(null);

  const [annualRevenue, setAnnualRevenue] = useState("");
  const [annualExpenses, setAnnualExpenses] = useState("");
  const [monthlyRent, setMonthlyRent] = useState("");
  const [monthlyUtilities, setMonthlyUtilities] = useState("");
  const [laborCosts, setLaborCosts] = useState("");

  const [equipment, setEquipment] = useState<EquipmentRow[]>(SEED_EQUIPMENT);
  const [equipmentOpen, setEquipmentOpen] = useState(false);

  const addressInputRef = useRef<HTMLInputElement>(null);
  const autoScoredRef = useRef<string>("");
  const scoringInFlightRef = useRef<boolean>(false);

  const scoreMutation = useMutation({
    mutationFn: async (addr: string) => {
      const res = await apiRequest("POST", "/api/cleanbi-explorer/analyze", { address: addr, radius: 5 });
      return await res.json();
    },
    onSuccess: (data) => {
      const score = data?.analysis?.cleanbiScore ?? data?.cleanbiScore;
      const grade = data?.analysis?.grade ?? data?.grade;
      if (data?.success !== false && score && grade) {
        setCleanbi({ score, grade });
        toast({ title: `CLEANBI grade ${grade}`, description: `Score ${score}/100. We'll use this in your valuation multiple.` });
      } else if (data?.rateLimited) {
        toast({ title: "Daily score limit reached", description: data.error || "Try again later or upgrade.", variant: "destructive" });
      } else {
        toast({ title: "Could not score address", description: "We'll use a B-grade default. You can still calculate.", variant: "destructive" });
      }
    },
    onError: () => {
      toast({ title: "Could not score address", description: "We'll use a B-grade default. You can still calculate.", variant: "destructive" });
    },
  });

  const handleAutoScore = useCallback(async (addr: string): Promise<void> => {
    const trimmed = (addr || "").trim();
    if (trimmed.length < 8) return;
    if (autoScoredRef.current === trimmed) return;
    if (scoringInFlightRef.current) return;
    autoScoredRef.current = trimmed;
    scoringInFlightRef.current = true;
    try {
      await scoreMutation.mutateAsync(trimmed);
    } catch {
      /* toast already shown in onError */
    } finally {
      scoringInFlightRef.current = false;
    }
  }, [scoreMutation]);

  const onAutocompleteSelect = useCallback((addr: string) => {
    setAddress(addr);
    void handleAutoScore(addr);
  }, [handleAutoScore]);

  useGoogleAutocomplete(addressInputRef, onAutocompleteSelect);

  const buildBody = () => ({
    address,
    cleanbiScore: cleanbi?.score,
    cleanbiGrade: cleanbi?.grade,
    financials: {
      annualRevenue: parseNum(annualRevenue),
      annualExpenses: parseNum(annualExpenses),
      monthlyRent: parseNum(monthlyRent),
      monthlyUtilities: parseNum(monthlyUtilities),
      laborCosts: parseNum(laborCosts),
    },
    equipment: equipment.map((e) => ({
      machineType: e.machineType,
      brand: e.brand,
      ageYears: Number(e.ageYears) || 0,
      purchaseCost: Number(e.purchaseCost) || 0,
      quantity: Number(e.quantity) || 1,
    })),
  });

  const estimateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/valuation/public-estimate", buildBody());
      return await res.json();
    },
    onError: (err: any) => {
      toast({ title: "Calculation failed", description: err?.message || "Please check your inputs.", variant: "destructive" });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body: any = { ...buildBody(), name: propertyName };
      const res = await apiRequest("POST", "/api/valuation/save-as-property", body);
      const json = await res.json();
      if (!json.success) throw json;
      return json;
    },
    onSuccess: (data) => {
      toast({ title: "Saved to My Laundromat", description: "We'll re-score it weekly and email a digest." });
      setLocation(data.redirectUrl);
    },
    onError: (err: any) => {
      if (err?.requiresAuth) {
        toast({ title: "Sign in to save", description: "Save this valuation to track it monthly with weekly alerts." });
        window.location.href = err.loginUrl || "/sign-in?redirect_url=%2Fvaluation-calculator";
        return;
      }
      toast({ title: "Save failed", description: err?.error || err?.message || "Try again.", variant: "destructive" });
    },
  });

  const result = estimateMutation.data;
  const showResults = result?.success;
  const isGated = result?.gated;
  const canCalculate = parseNum(annualRevenue) > 0 && parseNum(annualExpenses) >= 0;

  // Prefill address from ?address= (e.g. arriving from a Deal Room CTA) — run once.
  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get("address");
    if (a && a.length >= 5) {
      setAddress(a);
      void handleAutoScore(a);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Deal threading — when an authed user arrives with ?dealId=, write the valuation
  // range back onto that deal so the Deal Room shows the full financial picture.
  // Anonymous users never attempt a write. The guard is keyed by the estimate
  // fingerprint and only set on SUCCESS, so a transient failure retries on the next
  // estimate and a fresh recalculation re-syncs.
  const wroteDealKeyRef = useRef<string | null>(null);
  const writingDealRef = useRef(false);
  useEffect(() => {
    if (!dealId || !isLoggedIn || writingDealRef.current) return;
    const r: any = estimateMutation.data;
    if (!r?.success || !r?.preview?.valuationRange) return;
    const lo = Math.round(r.preview.valuationRange.min);
    const hi = Math.round(r.preview.valuationRange.max);
    const key = `${lo}:${hi}`;
    if (wroteDealKeyRef.current === key) return;
    writingDealRef.current = true;
    apiRequest("PATCH", `/api/deals/${dealId}`, {
      valuationLow: lo,
      valuationHigh: hi,
      valuationData: {
        midpoint: r.preview.midpoint,
        ebitda: r.preview.ebitda,
        ebitdaMultiple: r.preview.ebitdaMultiple,
        confidence: r.preview.confidence,
        calibratedToAddress: r.calibratedToAddress,
      },
    })
      .then(() => {
        wroteDealKeyRef.current = key;
        toast({ title: "Saved to your Deal Room", description: "This valuation is now on your deal." });
      })
      .catch(() => {
        toast({ title: "Couldn't save to your deal", description: "Recalculate to try again.", variant: "destructive" });
      })
      .finally(() => {
        writingDealRef.current = false;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estimateMutation.data, dealId, isLoggedIn]);

  const updateEq = (id: string, field: keyof EquipmentRow, value: any) =>
    setEquipment((prev) => prev.map((e) => (e.id === id ? { ...e, [field]: value } : e)));
  const addEq = () =>
    setEquipment((prev) => [
      ...prev,
      { id: `eq-${Date.now()}`, machineType: "washer", brand: "speed_queen", ageYears: 3, purchaseCost: 6000, quantity: 1 },
    ]);
  const removeEq = (id: string) => setEquipment((prev) => prev.filter((e) => e.id !== id));

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Free Laundromat Valuation Calculator — What's a Laundromat Worth? | WashBizHub"
        description="Free laundromat valuation tool. Auto-pulls CLEANBI location score for any address, applies brand-aware equipment depreciation, and shows EBITDA-multiple business value with SBA financing fit. Used by buyers, brokers, and SBA lenders."
        url="https://washbizhub.com/valuation-calculator"
        structuredData={valuationStructuredData}
      />

      <div className="container mx-auto px-4 py-6 max-w-5xl">
        <Breadcrumb items={[
          { name: "Home", url: "/" },
          { name: "Tools", url: "/calculators" },
          { name: "Valuation Calculator", url: "/valuation-calculator" },
        ]} />

        {/* Hero */}
        <div className="text-center mb-8 mt-4">
          <Badge className="mb-3 bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/30">
            CLEANBI-powered • SBA-ready
          </Badge>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-3" data-testid="text-h1">
            What's This Laundromat Worth?
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            Free valuation in 2 minutes. We pull the actual CLEANBI score for the address and apply brand-aware equipment depreciation —
            the same way operators and SBA lenders price these deals. Pro unlocks the full lender-ready breakdown.
          </p>
        </div>

        {/* Step 1: Address */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0A1628] text-[#C8A661] text-sm font-semibold">1</span>
              <MapPin className="h-5 w-5" /> Address
            </CardTitle>
            <CardDescription>Enter the laundromat's address. We auto-pull the CLEANBI location grade — it's the single biggest input to the multiple.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                ref={addressInputRef}
                placeholder="Start typing an address…"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                onBlur={() => { if (!scoringInFlightRef.current) void handleAutoScore(address); }}
                data-testid="input-address"
                className="flex-1"
              />
              <Button
                variant="outline"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (scoringInFlightRef.current) return;
                  autoScoredRef.current = "";
                  void handleAutoScore(address);
                }}
                disabled={!address || address.length < 5 || scoreMutation.isPending}
                data-testid="button-score-address"
              >
                {scoreMutation.isPending ? "Scoring…" : cleanbi ? "Re-score" : "Score Now"}
              </Button>
            </div>
            {cleanbi && (
              <div className={`flex items-center gap-3 rounded-md border-2 p-3 ${GRADE_COLORS[cleanbi.grade] || "border-border"}`} data-testid="cleanbi-result">
                <div className={`text-3xl font-bold ${GRADE_COLORS[cleanbi.grade]?.split(" ")[0] || ""}`}>{cleanbi.grade}</div>
                <div>
                  <div className="font-semibold">CLEANBI Score: {cleanbi.score}/100</div>
                  <div className="text-xs text-muted-foreground">This will set your EBITDA multiple range.</div>
                </div>
              </div>
            )}
            {!cleanbi && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Info className="h-3 w-3" /> Recommended for an accurate, location-adjusted estimate.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Step 2: Financials */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0A1628] text-[#C8A661] text-sm font-semibold">2</span>
              <DollarSign className="h-5 w-5" /> Financials
            </CardTitle>
            <CardDescription>Use actual figures from tax returns or seller's financial statements when possible.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="rev">Annual Gross Revenue *</Label>
              <Input id="rev" type="number" inputMode="decimal" placeholder="350000" value={annualRevenue} onChange={(e) => setAnnualRevenue(e.target.value)} data-testid="input-revenue" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="exp">Annual Operating Expenses *</Label>
              <Input id="exp" type="number" inputMode="decimal" placeholder="220000" value={annualExpenses} onChange={(e) => setAnnualExpenses(e.target.value)} data-testid="input-expenses" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="rent">Monthly Rent</Label>
              <Input id="rent" type="number" inputMode="decimal" placeholder="6500" value={monthlyRent} onChange={(e) => setMonthlyRent(e.target.value)} data-testid="input-rent" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="util">Monthly Utilities</Label>
              <Input id="util" type="number" inputMode="decimal" placeholder="4200" value={monthlyUtilities} onChange={(e) => setMonthlyUtilities(e.target.value)} data-testid="input-utilities" />
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="labor">Annual Labor Costs</Label>
              <Input id="labor" type="number" inputMode="decimal" placeholder="42000" value={laborCosts} onChange={(e) => setLaborCosts(e.target.value)} data-testid="input-labor" />
            </div>
          </CardContent>
        </Card>

        {/* Step 3: Equipment */}
        <Card className="mb-4">
          <Collapsible open={equipmentOpen} onOpenChange={setEquipmentOpen}>
            <CollapsibleTrigger asChild>
              <CardHeader className="cursor-pointer hover-elevate">
                <CardTitle className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0A1628] text-[#C8A661] text-sm font-semibold">3</span>
                    <Wrench className="h-5 w-5" /> Equipment
                    <Badge variant="secondary" className="ml-2">{equipment.length} type{equipment.length === 1 ? "" : "s"}</Badge>
                  </span>
                  <span className="text-sm text-muted-foreground">{equipmentOpen ? "Hide" : "Edit"}</span>
                </CardTitle>
                <CardDescription>Brand-aware depreciation curves. Speed Queen / Dexter hold value better than LG / Maytag.</CardDescription>
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="space-y-3">
                {equipment.map((eq) => (
                  <div key={eq.id} className="grid grid-cols-2 md:grid-cols-6 gap-2 items-end p-3 rounded-md border" data-testid={`equipment-row-${eq.id}`}>
                    <div className="space-y-1 col-span-1">
                      <Label className="text-xs">Type</Label>
                      <Select value={eq.machineType} onValueChange={(v) => updateEq(eq.id, "machineType", v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {MACHINE_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1 col-span-1">
                      <Label className="text-xs">Brand</Label>
                      <Select value={eq.brand} onValueChange={(v) => updateEq(eq.id, "brand", v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {BRANDS.map((b) => <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Age (yrs)</Label>
                      <Input type="number" value={eq.ageYears} onChange={(e) => updateEq(eq.id, "ageYears", Number(e.target.value))} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Cost ($)</Label>
                      <Input type="number" value={eq.purchaseCost} onChange={(e) => updateEq(eq.id, "purchaseCost", Number(e.target.value))} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Qty</Label>
                      <Input type="number" value={eq.quantity} onChange={(e) => updateEq(eq.id, "quantity", Number(e.target.value))} />
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => removeEq(eq.id)} data-testid={`button-remove-${eq.id}`}>
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                ))}
                <Button variant="outline" onClick={addEq} data-testid="button-add-equipment">
                  <Plus className="h-4 w-4 mr-1" /> Add Machine
                </Button>
                <div className="flex items-start gap-2 rounded-md border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700/40 p-3 text-xs">
                  <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-amber-800 dark:text-amber-200">No equipment list?</p>
                    <p className="text-amber-700 dark:text-amber-300 mt-0.5">
                      Equipment FMV is typically 30–50% of total business value. Leaving this empty will undercount the estimate by $50K–$150K. Use the seeded list as a placeholder if you don't have specs.
                    </p>
                    <button
                      type="button"
                      className="mt-1 underline text-amber-800 dark:text-amber-200 hover:no-underline"
                      onClick={() => setEquipment([])}
                      data-testid="button-skip-equipment"
                    >
                      I understand — calculate without equipment
                    </button>
                  </div>
                </div>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        {/* Calculate */}
        <div className="flex justify-center mb-6">
          <Button
            size="lg"
            className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 px-8"
            onClick={async () => { await handleAutoScore(address); estimateMutation.mutate(); }}
            disabled={!canCalculate || estimateMutation.isPending || scoreMutation.isPending}
            data-testid="button-calculate"
          >
            <Calculator className="h-5 w-5 mr-2" />
            {scoreMutation.isPending ? "Scoring address…" : estimateMutation.isPending ? "Calculating…" : "Calculate Valuation"}
          </Button>
        </div>

        {/* Sticky mobile calculate bar */}
        {canCalculate && !showResults && (
          <>
            <div className="sm:hidden h-20" aria-hidden />
            <div className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-background border-t p-3 shadow-lg">
              <Button
                size="lg"
                className="w-full bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90"
                onClick={async () => { await handleAutoScore(address); estimateMutation.mutate(); }}
                disabled={!canCalculate || estimateMutation.isPending || scoreMutation.isPending}
                data-testid="button-calculate-sticky"
              >
                <Calculator className="h-5 w-5 mr-2" />
                {scoreMutation.isPending ? "Scoring address…" : estimateMutation.isPending ? "Calculating…" : "Calculate Valuation"}
              </Button>
            </div>
          </>
        )}

        {/* Results */}
        {showResults && (
          <div className="space-y-4 mb-8" data-testid="results-section">
            {/* Headline */}
            <Card className="border-2 border-[#C8A661]/40 bg-gradient-to-br from-[#0A1628] to-[#0A1628]/95 text-white">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-[#C8A661]" /> Valuation Estimate
                </CardTitle>
                {result.cleanbi?.address && (
                  <CardDescription className="text-white/70">{result.cleanbi.address}</CardDescription>
                )}
                {dealId && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2 w-fit border-[#C8A661]/40 bg-transparent text-white hover:bg-white/5"
                    onClick={() => setLocation(`/deals/${dealId}`)}
                    data-testid="link-open-deal-room"
                  >
                    Open in Deal Room <ArrowRight className="ml-2 h-3.5 w-3.5" />
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <div className="text-xs text-white/60 mb-1">Low</div>
                    <div className="text-2xl font-bold">{fmtMoney(result.preview.valuationRange.min)}</div>
                  </div>
                  <div className="md:border-x md:border-white/20 md:px-4">
                    <div className="text-xs text-[#C8A661] mb-1">Midpoint</div>
                    <div className="text-3xl md:text-4xl font-bold text-[#C8A661]" data-testid="text-midpoint">{fmtMoney(result.preview.midpoint)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-white/60 mb-1">High</div>
                    <div className="text-2xl font-bold">{fmtMoney(result.preview.valuationRange.max)}</div>
                  </div>
                </div>
                <Separator className="my-4 bg-white/10" />
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <div className="text-white/60 text-xs">CLEANBI</div>
                    <div className="font-semibold">{result.cleanbi.grade} ({result.cleanbi.score})</div>
                  </div>
                  <div>
                    <div className="text-white/60 text-xs">EBITDA</div>
                    <div className="font-semibold">{fmtMoney(result.preview.ebitda)}</div>
                  </div>
                  <div>
                    <div className="text-white/60 text-xs">Multiple</div>
                    <div className="font-semibold">{result.preview.ebitdaMultiple}x</div>
                  </div>
                </div>
                <p className="text-xs text-white/60 mt-3 flex items-center gap-1">
                  <Info className="h-3 w-3" />
                  Confidence: <span className="capitalize font-medium">{result.preview.confidence}</span> · {result.preview.methodology}
                </p>
                {result.calibratedToAddress === false && (
                  <div
                    className="mt-4 rounded-md border border-amber-400/40 bg-amber-400/10 p-3 text-xs text-amber-100"
                    data-testid="banner-uncalibrated"
                  >
                    <p className="font-semibold mb-1">This estimate is not calibrated to a specific address.</p>
                    <p className="text-amber-100/80">
                      The EBITDA multiple is being interpolated against a neutral B-grade baseline. For a location-adjusted estimate that accounts for foot traffic, demographics, and competition, score the address with CLEANBI first.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Acquisition Memo upsell — most warm conversion moment */}
            <Card className="border-2 border-[#0A1628] bg-gradient-to-br from-[#0A1628] to-[#0A1628]/95 text-white" data-testid="card-acquisition-memo-cta">
              <CardHeader>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <Badge className="mb-2 bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90">Recommended next step</Badge>
                    <CardTitle className="text-white flex items-center gap-2">
                      <FileText className="h-5 w-5 text-[#C8A661]" /> Get the full Acquisition Memo for this address
                    </CardTitle>
                    <CardDescription className="text-white/70 mt-1">
                      You have a number. Now get the 15-section investor memo every serious buyer takes to their lender.
                    </CardDescription>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-[#C8A661]">${ACQUISITION_MEMO_PRICE_DOLLARS}</div>
                    <div className="text-xs text-white/60">one-time · or 5/mo with Pro</div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm mb-4">
                  <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" /><span>Max-offer cap with comparable transactions</span></li>
                  <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" /><span>Competitor atlas within 1.5 miles</span></li>
                  <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" /><span>17-factor risk register (H/M/L)</span></li>
                  <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" /><span>Negotiation playbook + 90-day plan</span></li>
                  <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" /><span>Lender-ready PDF emailed instantly</span></li>
                  <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" /><span>Same scope as a $1,500 broker study</span></li>
                </ul>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 flex-1"
                    onClick={() => {
                      const target = address
                        ? `/acquisition-memo-landing?address=${encodeURIComponent(address)}`
                        : "/acquisition-memo-landing";
                      setLocation(target);
                    }}
                    data-testid="button-buy-memo"
                  >
                    <FileText className="h-4 w-4 mr-2" /> Get the Memo for {address ? "This Address" : `$${ACQUISITION_MEMO_PRICE_DOLLARS}`}
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 border-white/30 bg-white/5 text-white hover:bg-white/10"
                    onClick={() => setLocation("/acquisition-memo-demo")}
                    data-testid="button-see-memo-demo"
                  >
                    See a Real Memo First
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Pro full breakdown */}
            {!isGated && result.full && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card data-testid="card-business-value">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2"><DollarSign className="h-4 w-4 text-[#C8A661]" /> Business Value</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <Row label="EBITDA" value={fmtMoney(result.full.business.ebitda)} />
                      <Row label="Multiple applied" value={`${result.full.business.ebitdaMultiple}x`} />
                      <Row label="Range" value={`${result.full.business.ebitdaMultipleRange.min}x – ${result.full.business.ebitdaMultipleRange.max}x`} />
                      <Separator />
                      <Row label="Business value" value={fmtMoney(result.full.business.businessValue)} bold />
                      <Row label="Range" value={`${fmtMoney(result.full.business.businessValueRange.min)} – ${fmtMoney(result.full.business.businessValueRange.max)}`} />
                    </CardContent>
                  </Card>

                  <Card data-testid="card-equipment-fmv">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2"><Wrench className="h-4 w-4 text-[#C8A661]" /> Equipment FMV</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <Row label="Total FMV" value={fmtMoney(result.full.equipment.totalFMV)} bold />
                      <Row label="Original cost" value={fmtMoney(result.full.equipment.totalOriginalCost)} />
                      <Row label="Weighted age" value={`${result.full.equipment.weightedAge} yrs`} />
                      {result.full.equipment.items.length > 0 && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs text-muted-foreground">Per-machine breakdown</summary>
                          <div className="mt-2 space-y-1 text-xs">
                            {result.full.equipment.items.map((it: any, i: number) => (
                              <div key={i} className="flex justify-between">
                                <span>{it.quantity}× {it.brand.replace(/_/g, " ")} {it.machineType} ({it.ageYears}yr)</span>
                                <span className="font-mono">{fmtMoney(it.fairMarketValue)}</span>
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                    </CardContent>
                  </Card>
                </div>

                <Card className="border-[#C8A661]/30" data-testid="card-sba">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2"><Calculator className="h-4 w-4 text-[#C8A661]" /> SBA 7(a) Financing Fit</CardTitle>
                    <CardDescription>Estimate at 8% APR, 10-year term, 10% down. DSCR &gt; 1.25 typically required.</CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <Stat label="Down payment" value={fmtMoney(result.full.sbaFinancing.downPayment)} />
                    <Stat label="Loan amount" value={fmtMoney(result.full.sbaFinancing.loanAmount)} />
                    <Stat label="Monthly P&I" value={fmtMoney(result.full.sbaFinancing.monthlyPayment)} />
                    <Stat
                      label="DSCR"
                      value={`${result.full.sbaFinancing.dscr}x`}
                      tone={result.full.sbaFinancing.dscr >= 1.25 ? "good" : "bad"}
                    />
                    <Stat label="Cash-on-cash" value={`${result.full.sbaFinancing.cashOnCashReturn}%`} />
                    <Stat label="Total deal value" value={fmtMoney(result.full.sbaFinancing.totalDealValue)} />
                  </CardContent>
                </Card>

                {result.full.adjustments && result.full.adjustments.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-base">Adjustments applied</CardTitle></CardHeader>
                    <CardContent className="space-y-1 text-sm">
                      {result.full.adjustments.map((a: any, i: number) => (
                        <div key={i} className="flex justify-between">
                          <span className="text-muted-foreground">{a.reason}</span>
                          <span className={a.direction === "increase" ? "text-green-600" : "text-orange-600"}>
                            {a.direction === "increase" ? "+" : "−"}{fmtMoney(Math.abs(a.amount))} ({a.percentage > 0 ? "+" : ""}{a.percentage}%)
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </>
            )}

            {/* Free → Pro upgrade */}
            {isGated && (
              <Card className="border-2 border-[#C8A661]/50 bg-[#C8A661]/5" data-testid="card-paywall">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Lock className="h-5 w-5 text-[#C8A661]" /> Unlock the full lender-ready breakdown</CardTitle>
                  <CardDescription>You're seeing the headline range. Pro adds:</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm mb-4">
                    <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" /><span><strong>Per-method breakdown</strong> — equipment FMV, business value, SBA financing fit (DSCR, monthly P&I, cash-on-cash)</span></li>
                    <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" /><span><strong>Brand-aware equipment depreciation</strong> — Speed Queen vs LG matters; we show per-machine FMV</span></li>
                    <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" /><span><strong>Avoid the $200K mistake</strong> — score every deal before you offer (unlimited CLEANBI + competitor maps)</span></li>
                    <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" /><span><strong>Be first on good deals</strong> — Deal Alerts email you when new listings match your buy box</span></li>
                    <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" /><span><strong>Save & track this property</strong> — weekly competitor radar + monthly trend</span></li>
                  </ul>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 flex-1" onClick={() => setLocation("/pricing")} data-testid="button-upgrade-pro">
                      <Crown className="h-4 w-4 mr-2" /> Get Pro
                    </Button>
                    <Button variant="outline" className="flex-1" onClick={() => setLocation("/credits")} data-testid="button-buy-credit">
                      <FileDown className="h-4 w-4 mr-2" /> Use 1 Credit ($49)
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Save & Track CTA */}
            <Card className="border-dashed">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2"><Save className="h-4 w-4 text-[#C8A661]" /> Save & Track in My Laundromat</CardTitle>
                <CardDescription>
                  Keep this valuation. We'll re-score the address weekly, alert you on new competitors within 1.5mi, and chart valuation trend as you add monthly financials.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    placeholder="Property name (optional — defaults to address)"
                    value={propertyName}
                    onChange={(e) => setPropertyName(e.target.value)}
                    data-testid="input-property-name"
                    className="flex-1"
                  />
                  <Button
                    onClick={() => {
                      if (!address || address.length < 5) {
                        toast({ title: "Address required", description: "Add the property address above to save.", variant: "destructive" });
                        return;
                      }
                      saveMutation.mutate();
                    }}
                    disabled={saveMutation.isPending}
                    data-testid="button-save-property"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {saveMutation.isPending ? "Saving…" : isLoggedIn ? "Save & Track" : "Sign In & Save"}
                  </Button>
                </div>
                {!isLoggedIn && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Sign in is free. Tracking is free for the first property.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* One dominant next ask — deal-aware when a project is in context */}
            <NextCTA variant="banner" dealId={dealId} />
          </div>
        )}

        {!showResults && estimateMutation.isError && (
          <Card className="border-destructive/50 mb-6">
            <CardContent className="pt-6">
              <p className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" /> Calculation failed. Please check your inputs.
              </p>
            </CardContent>
          </Card>
        )}

        {/* FAQ */}
        <FAQDisplay faqs={valuationFaqs} title="Common questions" />

        <ValuationDisclaimer />
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={bold ? "font-bold" : "font-medium"}>{value}</span>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="rounded-md border p-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`font-semibold ${tone === "good" ? "text-green-600" : tone === "bad" ? "text-orange-600" : ""}`}>{value}</div>
    </div>
  );
}
