/**
 * Plant intake form — submitted by buyer after Stripe checkout. Validates the
 * unguessable intake token, captures ~30 plant data points + equipment list,
 * triggers async report generation.
 */
import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Helmet } from "react-helmet-async";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Loader2, Plus, Trash2, ArrowRight, CheckCircle2 } from "lucide-react";

type EquipItem = { brand: string; model: string; capacityLb: number; yearInstalled: number; qty: number; type: string };

export default function OplbiIntake() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const token = params.get("token") || "";
  const slug = params.get("slug") || "";
  const [tokenStatus, setTokenStatus] = useState<"checking" | "valid" | "invalid" | "submitted">("checking");
  const [tier, setTier] = useState<string>("");

  const [form, setForm] = useState({
    plantName: "",
    plantAddress: "",
    contactName: "",
    contactEmail: "",
    contactPhone: "",
    preparedFor: "Confidential",
    segment: "hospitality",
    annualPoundsProcessed: 0,
    annualRevenue: 0,
    ttmEbitda: 0,
    topCustomerPctRevenue: 0,
    numActiveAccounts: 0,
    averageContractYearsRemaining: 2,
    ppoh: 0,
    laborCostPerLb: 0,
    chemicalCostPerLb: 0.06,
    waterGalPerLb: 0,
    waterReclaimPct: 0,
    energyPctRevenue: 0,
    rejectRewashPct: 2,
    hlacAccredited: false,
    trsaHygienicallyCleanHC: false,
    steamCapacityAdequate: true,
    equipmentModernizationScore: 5,
    ownsBuilding: false,
    monthlyRent: 0,
    leaseYearsRemaining: 0,
    additionalNotes: "",
  });
  const [equipment, setEquipment] = useState<EquipItem[]>([
    { brand: "Milnor", model: "30022V6Z", capacityLb: 90, yearInstalled: 2018, qty: 1, type: "washer_extractor" },
  ]);

  useEffect(() => {
    if (!token) { setTokenStatus("invalid"); return; }
    fetch(`/api/opl-valuation/intake/${encodeURIComponent(token)}`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => {
        setTier(data.tier || "");
        if (data.alreadySubmitted) {
          setTokenStatus("submitted");
        } else {
          setForm(f => ({ ...f, contactEmail: data.email || "" }));
          setTokenStatus("valid");
        }
      })
      .catch(() => setTokenStatus("invalid"));
  }, [token]);

  const submitMut = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/opl-valuation/intake/${encodeURIComponent(token)}`, {
        ...form, equipmentList: equipment,
      });
      return res.json();
    },
    onSuccess: (data: any) => {
      toast({ title: "Intake submitted", description: "We're building your report. You'll get an email when it's ready." });
      setLocation(`/oplbi-status?slug=${encodeURIComponent(data.slug || slug)}`);
    },
    onError: (err: any) => {
      toast({ title: "Submission failed", description: err?.message || "Please check the form for errors", variant: "destructive" });
    },
  });

  const update = <K extends keyof typeof form>(k: K, v: typeof form[K]) => setForm(f => ({ ...f, [k]: v }));
  const addEquip = () => setEquipment(e => [...e, { brand: "", model: "", capacityLb: 0, yearInstalled: new Date().getFullYear(), qty: 1, type: "washer_extractor" }]);
  const updateEquip = (i: number, patch: Partial<EquipItem>) => setEquipment(e => e.map((x, idx) => idx === i ? { ...x, ...patch } : x));
  const removeEquip = (i: number) => setEquipment(e => e.filter((_, idx) => idx !== i));

  if (tokenStatus === "checking") {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-[#C8A661]" /></div>;
  }
  if (tokenStatus === "invalid") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-6 text-center">
          <h1 className="text-xl font-bold mb-2">Invalid intake link</h1>
          <p className="text-muted-foreground mb-4 text-sm">This link is missing or expired. Reply to your Stripe receipt and we'll resend.</p>
          <Link href="/oplbi"><Button variant="outline">Back to OPL BI</Button></Link>
        </Card>
      </div>
    );
  }
  if (tokenStatus === "submitted") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center">
          <CheckCircle2 className="h-12 w-12 text-[#C8A661] mx-auto mb-3" />
          <h1 className="text-xl font-bold mb-2">Intake already submitted</h1>
          <p className="text-muted-foreground mb-4 text-sm">Your report is being built. Check your email for delivery.</p>
          <Link href={`/oplbi-status?slug=${encodeURIComponent(slug)}`}><Button>Check status</Button></Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-10">
      <Helmet><title>Plant Intake — WashBizHub OPL BI</title></Helmet>
      <div className="container mx-auto max-w-3xl px-4">
        <Badge className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661] mb-3">{tier.toUpperCase().replace("_", " ")}</Badge>
        <h1 className="text-3xl font-bold mb-2">Plant Intake Form</h1>
        <p className="text-muted-foreground mb-6 text-sm">Takes ~10 minutes. Best-effort numbers are fine — anything missing we'll flag in the report and follow up.</p>

        <form onSubmit={(e) => { e.preventDefault(); submitMut.mutate(); }} className="space-y-6">
          {/* Identity */}
          <Card className="p-5">
            <h2 className="font-semibold mb-4 text-[#C8A661] uppercase text-xs tracking-wider">Plant Identity</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Plant name *</Label><Input required value={form.plantName} onChange={e => update("plantName", e.target.value)} data-testid="input-plant-name" /></div>
              <div><Label>Plant address *</Label><Input required value={form.plantAddress} onChange={e => update("plantAddress", e.target.value)} data-testid="input-plant-address" /></div>
              <div><Label>Contact name *</Label><Input required value={form.contactName} onChange={e => update("contactName", e.target.value)} data-testid="input-contact-name" /></div>
              <div><Label>Contact email *</Label><Input required type="email" value={form.contactEmail} onChange={e => update("contactEmail", e.target.value)} data-testid="input-contact-email" /></div>
              <div><Label>Contact phone</Label><Input value={form.contactPhone} onChange={e => update("contactPhone", e.target.value)} data-testid="input-contact-phone" /></div>
              <div><Label>Prepared for</Label><Input value={form.preparedFor} onChange={e => update("preparedFor", e.target.value)} data-testid="input-prepared-for" /></div>
              <div className="sm:col-span-2">
                <Label>Segment *</Label>
                <Select value={form.segment} onValueChange={(v) => update("segment", v)}>
                  <SelectTrigger data-testid="select-segment"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hospitality">Hospitality (hotels / resorts / casinos)</SelectItem>
                    <SelectItem value="healthcare">Healthcare (hospitals / surgery / LTC)</SelectItem>
                    <SelectItem value="industrial">Industrial (linen / uniform / F&B)</SelectItem>
                    <SelectItem value="mixed">Mixed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          {/* Volume + Financials */}
          <Card className="p-5">
            <h2 className="font-semibold mb-4 text-[#C8A661] uppercase text-xs tracking-wider">Volume & Financials</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <div><Label>Annual lbs processed *</Label><Input required type="number" min="0" value={form.annualPoundsProcessed} onChange={e => update("annualPoundsProcessed", Number(e.target.value))} data-testid="input-annual-pounds" /></div>
              <div><Label>Annual revenue ($) *</Label><Input required type="number" min="0" value={form.annualRevenue} onChange={e => update("annualRevenue", Number(e.target.value))} data-testid="input-annual-revenue" /></div>
              <div><Label>TTM EBITDA ($) *</Label><Input required type="number" value={form.ttmEbitda} onChange={e => update("ttmEbitda", Number(e.target.value))} data-testid="input-ttm-ebitda" /></div>
            </div>
          </Card>

          {/* Customer mix */}
          <Card className="p-5">
            <h2 className="font-semibold mb-4 text-[#C8A661] uppercase text-xs tracking-wider">Customer Concentration</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <div><Label>Top customer % of revenue *</Label><Input required type="number" min="0" max="100" value={form.topCustomerPctRevenue} onChange={e => update("topCustomerPctRevenue", Number(e.target.value))} data-testid="input-top-customer-pct" /></div>
              <div><Label># active accounts *</Label><Input required type="number" min="0" value={form.numActiveAccounts} onChange={e => update("numActiveAccounts", Number(e.target.value))} data-testid="input-num-accounts" /></div>
              <div><Label>Avg contract yrs remaining</Label><Input type="number" min="0" value={form.averageContractYearsRemaining} onChange={e => update("averageContractYearsRemaining", Number(e.target.value))} data-testid="input-avg-contract-yrs" /></div>
            </div>
          </Card>

          {/* Operations */}
          <Card className="p-5">
            <h2 className="font-semibold mb-4 text-[#C8A661] uppercase text-xs tracking-wider">Operating KPIs</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <div><Label>PPOH (lbs/op-hr) *</Label><Input required type="number" min="0" value={form.ppoh} onChange={e => update("ppoh", Number(e.target.value))} data-testid="input-ppoh" /></div>
              <div><Label>Labor cost $/lb *</Label><Input required type="number" step="0.01" min="0" value={form.laborCostPerLb} onChange={e => update("laborCostPerLb", Number(e.target.value))} data-testid="input-labor-cost" /></div>
              <div><Label>Chemical cost $/lb</Label><Input type="number" step="0.01" min="0" value={form.chemicalCostPerLb} onChange={e => update("chemicalCostPerLb", Number(e.target.value))} data-testid="input-chem-cost" /></div>
              <div><Label>Water gal/lb *</Label><Input required type="number" step="0.1" min="0" value={form.waterGalPerLb} onChange={e => update("waterGalPerLb", Number(e.target.value))} data-testid="input-water-gal" /></div>
              <div><Label>Water reclaim %</Label><Input type="number" min="0" max="100" value={form.waterReclaimPct} onChange={e => update("waterReclaimPct", Number(e.target.value))} data-testid="input-water-reclaim" /></div>
              <div><Label>Energy % of revenue *</Label><Input required type="number" min="0" max="100" value={form.energyPctRevenue} onChange={e => update("energyPctRevenue", Number(e.target.value))} data-testid="input-energy-pct" /></div>
              <div><Label>Reject/rewash %</Label><Input type="number" step="0.1" min="0" max="100" value={form.rejectRewashPct} onChange={e => update("rejectRewashPct", Number(e.target.value))} data-testid="input-reject-pct" /></div>
              <div><Label>Equipment modernization (0-10)</Label><Input type="number" min="0" max="10" value={form.equipmentModernizationScore} onChange={e => update("equipmentModernizationScore", Number(e.target.value))} data-testid="input-modernization" /></div>
            </div>
          </Card>

          {/* Compliance */}
          <Card className="p-5">
            <h2 className="font-semibold mb-4 text-[#C8A661] uppercase text-xs tracking-wider">Compliance / Accreditation</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between"><Label>HLAC accredited</Label><Switch checked={form.hlacAccredited} onCheckedChange={(v) => update("hlacAccredited", v)} data-testid="switch-hlac" /></div>
              <div className="flex items-center justify-between"><Label>TRSA Hygienically Clean Healthcare</Label><Switch checked={form.trsaHygienicallyCleanHC} onCheckedChange={(v) => update("trsaHygienicallyCleanHC", v)} data-testid="switch-trsa" /></div>
              <div className="flex items-center justify-between"><Label>Steam capacity adequate for peak load</Label><Switch checked={form.steamCapacityAdequate} onCheckedChange={(v) => update("steamCapacityAdequate", v)} data-testid="switch-steam" /></div>
            </div>
          </Card>

          {/* Real estate */}
          <Card className="p-5">
            <h2 className="font-semibold mb-4 text-[#C8A661] uppercase text-xs tracking-wider">Real Estate</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-1 flex items-center justify-between"><Label>Owns building</Label><Switch checked={form.ownsBuilding} onCheckedChange={(v) => update("ownsBuilding", v)} data-testid="switch-owns-building" /></div>
              <div><Label>Monthly rent ($)</Label><Input type="number" min="0" value={form.monthlyRent} onChange={e => update("monthlyRent", Number(e.target.value))} data-testid="input-monthly-rent" /></div>
              <div><Label>Lease yrs remaining</Label><Input type="number" min="0" value={form.leaseYearsRemaining} onChange={e => update("leaseYearsRemaining", Number(e.target.value))} data-testid="input-lease-yrs" /></div>
            </div>
          </Card>

          {/* Equipment */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-[#C8A661] uppercase text-xs tracking-wider">Equipment List</h2>
              <Button type="button" size="sm" variant="outline" onClick={addEquip} data-testid="button-add-equipment"><Plus className="h-3 w-3 mr-1" />Add</Button>
            </div>
            <div className="space-y-3">
              {equipment.map((it, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-end" data-testid={`row-equipment-${i}`}>
                  <div className="col-span-2"><Label className="text-xs">Brand</Label><Input value={it.brand} onChange={e => updateEquip(i, { brand: e.target.value })} data-testid={`input-equip-brand-${i}`} /></div>
                  <div className="col-span-3"><Label className="text-xs">Model</Label><Input value={it.model} onChange={e => updateEquip(i, { model: e.target.value })} data-testid={`input-equip-model-${i}`} /></div>
                  <div className="col-span-2"><Label className="text-xs">Capacity (lb)</Label><Input type="number" min="0" value={it.capacityLb} onChange={e => updateEquip(i, { capacityLb: Number(e.target.value) })} /></div>
                  <div className="col-span-2"><Label className="text-xs">Year</Label><Input type="number" min="1970" max={new Date().getFullYear()} value={it.yearInstalled} onChange={e => updateEquip(i, { yearInstalled: Number(e.target.value) })} /></div>
                  <div className="col-span-1"><Label className="text-xs">Qty</Label><Input type="number" min="1" value={it.qty} onChange={e => updateEquip(i, { qty: Number(e.target.value) })} /></div>
                  <div className="col-span-1"><Button type="button" size="icon" variant="ghost" onClick={() => removeEquip(i)} data-testid={`button-remove-equipment-${i}`}><Trash2 className="h-4 w-4" /></Button></div>
                  <div className="col-span-12">
                    <Select value={it.type} onValueChange={(v) => updateEquip(i, { type: v })}>
                      <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="washer_extractor">Washer-Extractor (open-pocket)</SelectItem>
                        <SelectItem value="tunnel_washer">Tunnel Washer (CBW / PWM)</SelectItem>
                        <SelectItem value="dryer">Dryer / Pass-through Dryer</SelectItem>
                        <SelectItem value="ironer">Flatwork Ironer</SelectItem>
                        <SelectItem value="folder">Folder</SelectItem>
                        <SelectItem value="press">Press</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Notes */}
          <Card className="p-5">
            <h2 className="font-semibold mb-4 text-[#C8A661] uppercase text-xs tracking-wider">Anything else?</h2>
            <Textarea rows={4} placeholder="Recent capex, deferred maintenance, lawsuits, key staff retention notes, anything that affects valuation…" value={form.additionalNotes} onChange={e => update("additionalNotes", e.target.value)} data-testid="textarea-notes" />
          </Card>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={submitMut.isPending} className="bg-[#C8A661] text-[#0A1628] hover:bg-[#b59550]" data-testid="button-submit-intake">
              {submitMut.isPending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Submitting…</> : <>Submit & Build Report<ArrowRight className="h-4 w-4 ml-2" /></>}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
