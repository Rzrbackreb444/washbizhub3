import { useState, useMemo, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { SEO } from "@/components/SEO";
import { FileSearch, AlertTriangle, CheckCircle2, ShieldAlert, Calculator, ShieldCheck } from "lucide-react";

interface LeaseInputs {
  monthlyRent: number;
  squareFootage: number;
  termYears: number;
  optionToExtendYears: number;
  isNNN: boolean;
  annualEscalatorPercent: number;
  monthlyRevenueEstimate: number;
}

interface LeaseFlag {
  severity: "red" | "yellow" | "green";
  title: string;
  detail: string;
}

function gradeLease(input: LeaseInputs): { grade: "A" | "B" | "C" | "Needs Work"; score: number; flags: LeaseFlag[]; rentRatio: number } {
  const flags: LeaseFlag[] = [];
  let score = 100;

  const totalTermAvailable = input.termYears + input.optionToExtendYears;
  if (totalTermAvailable < 7) {
    flags.push({
      severity: "red",
      title: "Term too short for SBA equipment financing",
      detail: `Total ${totalTermAvailable} years remaining (lease + options). SBA 7(a) loans for equipment require 7-10 years of lease security. Most lenders will not finance this acquisition.`,
    });
    score -= 35;
  } else if (totalTermAvailable < 10) {
    flags.push({
      severity: "yellow",
      title: "Marginal term for full SBA cycle",
      detail: `${totalTermAvailable} years total covers the SBA loan barely. Lenders prefer 10+ years to absorb the full equipment depreciation cycle without renewal risk.`,
    });
    score -= 12;
  } else {
    flags.push({
      severity: "green",
      title: "Term length supports SBA financing",
      detail: `${totalTermAvailable} years covers the typical 7-10 year SBA equipment loan with a healthy buffer.`,
    });
  }

  const annualRent = input.monthlyRent * 12;
  const annualRevenue = input.monthlyRevenueEstimate * 12;
  const rentRatio = annualRevenue > 0 ? (annualRent / annualRevenue) * 100 : 0;
  if (rentRatio > 25) {
    flags.push({
      severity: "red",
      title: "Rent eating too much of revenue",
      detail: `Rent is ${rentRatio.toFixed(1)}% of projected revenue. Industry healthy is under 18%. Above 25% almost guarantees thin or negative cash flow.`,
    });
    score -= 25;
  } else if (rentRatio > 18) {
    flags.push({
      severity: "yellow",
      title: "Rent is high vs. revenue",
      detail: `Rent at ${rentRatio.toFixed(1)}% of revenue. Healthy laundromats sit at 12-18%. Negotiate down or push revenue up before closing.`,
    });
    score -= 10;
  } else if (rentRatio > 0) {
    flags.push({
      severity: "green",
      title: "Rent-to-revenue is in healthy range",
      detail: `${rentRatio.toFixed(1)}% rent-to-revenue is well within the 12-18% industry sweet spot.`,
    });
  }

  if (input.isNNN) {
    flags.push({
      severity: "yellow",
      title: "Triple-Net (NNN) lease — verify pass-throughs",
      detail: "On NNN, you pay property taxes, insurance, and CAM on top of base rent. Get the last 3 years of CAM history and a cap on increases. NNN can add 20-40% to true occupancy cost.",
    });
    score -= 8;
  }

  if (input.annualEscalatorPercent > 4) {
    flags.push({
      severity: "red",
      title: "Aggressive annual rent escalator",
      detail: `${input.annualEscalatorPercent}% annual escalator compounds fast — your rent in year 7 will be ${(Math.pow(1 + input.annualEscalatorPercent / 100, 7) * 100 - 100).toFixed(0)}% higher than today. Cap escalators at 3% or CPI.`,
    });
    score -= 15;
  } else if (input.annualEscalatorPercent > 3) {
    flags.push({
      severity: "yellow",
      title: "Above-market escalator",
      detail: `${input.annualEscalatorPercent}% annual escalator is above the typical 2-3% market rate. Push to renegotiate to CPI or capped at 3%.`,
    });
    score -= 5;
  } else if (input.annualEscalatorPercent > 0) {
    flags.push({
      severity: "green",
      title: "Reasonable escalator",
      detail: `${input.annualEscalatorPercent}% annual is at or below market norm.`,
    });
  }

  const rentPSF = input.squareFootage > 0 ? annualRent / input.squareFootage : 0;
  if (rentPSF > 35) {
    flags.push({
      severity: "yellow",
      title: "Rent per square foot is high",
      detail: `$${rentPSF.toFixed(2)}/SF/year. Most successful laundromats sit at $15-30/SF. Validate this address commands premium foot traffic to justify it.`,
    });
    score -= 7;
  }

  score = Math.max(0, Math.min(100, score));
  let grade: "A" | "B" | "C" | "Needs Work";
  if (score >= 85) grade = "A";
  else if (score >= 70) grade = "B";
  else if (score >= 55) grade = "C";
  else grade = "Needs Work";

  return { grade, score, flags, rentRatio };
}

export default function LeaseGraderPage() {
  // Wouter's useLocation only returns the pathname; query params live on window.location.search.
  const [location] = useLocation();
  const params = useMemo(
    () => new URLSearchParams(typeof window !== "undefined" ? window.location.search : ""),
    [location],
  );
  const prefilledAddress = params.get("address") || "";
  const unlockedToken = params.get("unlocked");

  // Server-validated proof-of-purchase. Only renders the "Verified Purchase" badge
  // after the backend confirms the token belongs to a paid `lease` add-on row.
  const [verifiedPurchase, setVerifiedPurchase] = useState<{ address: string; purchasedAt: string } | null>(null);
  useEffect(() => {
    if (!unlockedToken) return;
    const ctrl = new AbortController();
    fetch(`/api/cleanbi/addon/access?token=${encodeURIComponent(unlockedToken)}&addonType=lease`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok) {
          setVerifiedPurchase({
            address: data.address || prefilledAddress,
            purchasedAt: data.purchasedAt || new Date().toISOString(),
          });
        }
      })
      .catch(() => { /* silent — token may simply be invalid */ });
    return () => ctrl.abort();
  }, [unlockedToken, prefilledAddress]);

  const [inputs, setInputs] = useState<LeaseInputs>({
    monthlyRent: 6500,
    squareFootage: 2400,
    termYears: 5,
    optionToExtendYears: 5,
    isNNN: true,
    annualEscalatorPercent: 3,
    monthlyRevenueEstimate: 32000,
  });
  const [submitted, setSubmitted] = useState(false);

  const result = useMemo(() => gradeLease(inputs), [inputs]);

  const update = <K extends keyof LeaseInputs>(key: K, value: LeaseInputs[K]) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const gradeColor =
    result.grade === "A" ? "#22C55E" :
    result.grade === "B" ? "#A3E635" :
    result.grade === "C" ? "#FBBF24" : "#C8A661";

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Lease Risk Grader — Spot Deal-Killing Lease Terms | WashBizHub"
        description="Grade any commercial laundromat lease in 60 seconds. Catches the term, NNN, escalator, and rent-to-revenue red flags that kill SBA financing and tank cash flow."
        path="/lease-grader"
      />

      {/* Hero */}
      <section className="bg-[#0A1628] py-10 px-4 sm:px-6 border-b border-[#C8A661]/20">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C8A661]/15 border border-[#C8A661]/30 mb-3">
            <FileSearch className="h-3.5 w-3.5 text-[#C8A661]" />
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#C8A661]">
              Lease Risk Grader
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold text-white mb-2" data-testid="text-lease-grader-title">
            Will this lease kill the deal?
          </h1>
          <p className="text-sm sm:text-base text-white/70 max-w-xl mx-auto">
            Plug in the lease terms. We grade the deal-killer risks that SBA underwriters flag — term length, NNN exposure, escalators, and rent-to-revenue.
          </p>
          {prefilledAddress && (
            <p className="text-xs text-[#C8A661] mt-3" data-testid="text-prefilled-address">
              Analyzing: <span className="font-semibold">{prefilledAddress}</span>
            </p>
          )}
          {verifiedPurchase && (
            <div className="inline-flex items-center gap-2 mt-3 px-3 py-1.5 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/40" data-testid="badge-verified-purchase">
              <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" />
              <span className="text-xs font-bold text-[#22C55E]">
                Verified Purchase — Lease Risk Grader for this address
              </span>
            </div>
          )}
        </div>
      </section>

      <section className="py-8 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto grid lg:grid-cols-2 gap-6">
          {/* Inputs */}
          <Card data-testid="card-lease-inputs">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center gap-2 mb-1">
                <Calculator className="h-4 w-4 text-[#C8A661]" />
                <h2 className="text-base font-bold">Lease Terms</h2>
              </div>

              <div>
                <Label htmlFor="monthly-rent">Monthly Base Rent ($)</Label>
                <Input id="monthly-rent" type="number" min={0} value={inputs.monthlyRent} onChange={(e) => update("monthlyRent", Number(e.target.value) || 0)} data-testid="input-monthly-rent" />
              </div>

              <div>
                <Label htmlFor="sqft">Square Footage</Label>
                <Input id="sqft" type="number" min={0} value={inputs.squareFootage} onChange={(e) => update("squareFootage", Number(e.target.value) || 0)} data-testid="input-sqft" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="term">Years Remaining</Label>
                  <Input id="term" type="number" min={0} max={30} value={inputs.termYears} onChange={(e) => update("termYears", Number(e.target.value) || 0)} data-testid="input-term-years" />
                </div>
                <div>
                  <Label htmlFor="option">Option to Extend (yrs)</Label>
                  <Input id="option" type="number" min={0} max={30} value={inputs.optionToExtendYears} onChange={(e) => update("optionToExtendYears", Number(e.target.value) || 0)} data-testid="input-option-years" />
                </div>
              </div>

              <div>
                <Label htmlFor="escalator">Annual Rent Escalator (%)</Label>
                <Input id="escalator" type="number" min={0} max={20} step={0.1} value={inputs.annualEscalatorPercent} onChange={(e) => update("annualEscalatorPercent", Number(e.target.value) || 0)} data-testid="input-escalator" />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <Label htmlFor="nnn" className="cursor-pointer">Triple-Net (NNN) Lease</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">Tenant pays taxes, insurance, CAM</p>
                </div>
                <Switch id="nnn" checked={inputs.isNNN} onCheckedChange={(v) => update("isNNN", v)} data-testid="switch-nnn" />
              </div>

              <div>
                <Label htmlFor="revenue">Projected Monthly Revenue ($)</Label>
                <Input id="revenue" type="number" min={0} value={inputs.monthlyRevenueEstimate} onChange={(e) => update("monthlyRevenueEstimate", Number(e.target.value) || 0)} data-testid="input-monthly-revenue" />
                <p className="text-xs text-muted-foreground mt-1">Use the broker's quoted revenue — we'll calculate rent-to-revenue ratio.</p>
              </div>

              <Button onClick={() => setSubmitted(true)} className="w-full bg-[#C8A661] text-[#0A1628] font-semibold" data-testid="button-grade-lease">
                Grade This Lease
              </Button>
            </CardContent>
          </Card>

          {/* Results */}
          <Card data-testid="card-lease-results">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <ShieldAlert className="h-4 w-4 text-[#C8A661]" />
                <h2 className="text-base font-bold">Lease Grade & Risk Flags</h2>
              </div>

              {!submitted ? (
                <div className="text-center py-12 text-muted-foreground text-sm">
                  Enter the lease terms and click Grade This Lease to see the risk breakdown.
                </div>
              ) : (
                <>
                  <div className="text-center py-5 rounded-lg mb-4" style={{ background: `${gradeColor}10`, border: `1px solid ${gradeColor}30` }}>
                    <div className="text-6xl font-bold mb-1" style={{ color: gradeColor }} data-testid="text-lease-grade">
                      {result.grade === "Needs Work" ? "NW" : result.grade}
                    </div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" data-testid="text-lease-score">
                      Lease Score {result.score}/100
                    </div>
                    {result.rentRatio > 0 && (
                      <div className="text-xs text-muted-foreground mt-1.5">
                        Rent / Revenue: <span className="font-semibold text-foreground">{result.rentRatio.toFixed(1)}%</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    {result.flags.map((flag, idx) => {
                      const isRed = flag.severity === "red";
                      const isYellow = flag.severity === "yellow";
                      const Icon = isRed ? AlertTriangle : isYellow ? ShieldAlert : CheckCircle2;
                      const tint = isRed ? "#EF4444" : isYellow ? "#FBBF24" : "#22C55E";
                      return (
                        <div key={idx} className="flex items-start gap-2.5 rounded-lg p-3 border" style={{ background: `${tint}08`, borderColor: `${tint}30` }} data-testid={`flag-${flag.severity}-${idx}`}>
                          <Icon className="h-4 w-4 shrink-0 mt-0.5" style={{ color: tint }} />
                          <div className="min-w-0">
                            <p className="text-xs font-bold mb-0.5" style={{ color: tint }}>{flag.title}</p>
                            <p className="text-xs text-muted-foreground leading-snug">{flag.detail}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
