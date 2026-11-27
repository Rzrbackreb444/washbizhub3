/**
 * Free PPOH (Pounds Per Operator Hour) calculator — lead magnet that funnels
 * into the paid OPL Valuation tiers. Pure client-side; no API call.
 */
import { useState, useMemo } from "react";
import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calculator, ArrowRight, TrendingUp, AlertTriangle, CheckCircle2 } from "lucide-react";

export default function OplbiCalculator() {
  const [annualLbs, setAnnualLbs] = useState(2_500_000);
  const [annualOperatorHours, setAnnualOperatorHours] = useState(20_000);
  const [annualLaborCost, setAnnualLaborCost] = useState(420_000);

  const result = useMemo(() => {
    const ppoh = annualOperatorHours > 0 ? annualLbs / annualOperatorHours : 0;
    const laborPerLb = annualLbs > 0 ? annualLaborCost / annualLbs : 0;
    const verdict =
      ppoh >= 160 ? { tier: "ELITE", color: "text-emerald-600", note: "Top decile of TRSA-benchmarked plants. Continue current operating discipline." } :
      ppoh >= 115 ? { tier: "AT BENCHMARK", color: "text-emerald-600", note: "TRSA target band. Healthy productivity profile." } :
      ppoh >= 90 ? { tier: "BELOW BENCHMARK", color: "text-amber-600", note: "Below TRSA 115-160 target. Layout, soil-sort, or tunnel-washer automation typically lifts PPOH 15-30% within 90 days." } :
      { tier: "RED FLAG", color: "text-red-600", note: "Far below benchmark. Likely operations bottlenecks (steam, soil sort, broken automation, training). Diagnostic visit warranted." };
    const upliftLbs = ppoh > 0 ? Math.max(0, (115 - ppoh) * annualOperatorHours) : 0;
    const annualSavings = laborPerLb > 0 ? Math.round((laborPerLb - 0.24) * annualLbs * Math.min(1, ppoh / 115)) : 0;
    return { ppoh: Math.round(ppoh), laborPerLb: Math.round(laborPerLb * 100) / 100, verdict, upliftLbs: Math.round(upliftLbs), annualSavings };
  }, [annualLbs, annualOperatorHours, annualLaborCost]);

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Free PPOH + Labor $/lb Calculator — OPL BI | WashBizHub</title>
        <meta name="description" content="Free Pounds-Per-Operator-Hour calculator for commercial / OPL plants. Benchmarks against TRSA Industry Productivity Report 2025 standard (115-160 PPOH target band)." />
      </Helmet>

      <section className="bg-[#0A1628] text-white">
        <div className="container mx-auto max-w-4xl px-4 py-12">
          <Badge className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661] mb-3">FREE TOOL</Badge>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">PPOH + Labor $/lb Calculator</h1>
          <p className="text-white/70 text-sm md:text-base">Drop in your annual lbs, operator hours, and labor cost. We benchmark against the TRSA Industry Productivity Report 2025 target band (115-160 PPOH).</p>
        </div>
      </section>

      <div className="container mx-auto max-w-4xl px-4 py-10 grid md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><Calculator className="h-4 w-4 text-[#C8A661]" />Inputs</h2>
          <div className="space-y-4">
            <div><Label>Annual lbs processed</Label><Input type="number" min="0" value={annualLbs} onChange={e => setAnnualLbs(Number(e.target.value))} data-testid="input-calc-lbs" /></div>
            <div><Label>Annual operator hours</Label><Input type="number" min="0" value={annualOperatorHours} onChange={e => setAnnualOperatorHours(Number(e.target.value))} data-testid="input-calc-hours" /></div>
            <div><Label>Annual operator labor cost ($)</Label><Input type="number" min="0" value={annualLaborCost} onChange={e => setAnnualLaborCost(Number(e.target.value))} data-testid="input-calc-labor" /></div>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><TrendingUp className="h-4 w-4 text-[#C8A661]" />Result</h2>
          <div className="space-y-4">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">PPOH</p>
              <p className="text-3xl font-bold" data-testid="text-calc-ppoh">{result.ppoh}<span className="text-sm text-muted-foreground"> lbs/op-hr</span></p>
              <p className={`text-sm font-semibold mt-1 ${result.verdict.color}`}>{result.verdict.tier}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Labor cost</p>
              <p className="text-3xl font-bold" data-testid="text-calc-labor-per-lb">${result.laborPerLb.toFixed(2)}<span className="text-sm text-muted-foreground"> /lb</span></p>
              <p className="text-xs text-muted-foreground mt-1">TRSA target: $0.19-0.28/lb</p>
            </div>
            <p className="text-sm text-muted-foreground border-t pt-3">{result.verdict.note}</p>
            {result.annualSavings > 0 && (
              <div className="rounded-md bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-3">
                <p className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold uppercase tracking-wider">Estimated annual savings</p>
                <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300">~${result.annualSavings.toLocaleString()}</p>
                <p className="text-xs text-emerald-700/80 dark:text-emerald-300/80 mt-1">If you closed half the gap to TRSA $0.24/lb benchmark.</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <section className="container mx-auto max-w-4xl px-4 pb-16">
        <Card className="p-6 bg-[#0A1628] text-white border-[#C8A661]">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h2 className="text-xl font-bold mb-1">Want the full plant picture?</h2>
              <p className="text-sm text-white/70">PPOH is one of 12 OPL_PACK factors. Our $2,500 Full OPL Valuation scores all 12 + DCF + comparable multiples + HLAC gap + equipment ITV.</p>
            </div>
            <Link href="/oplbi#pricing">
              <Button size="lg" className="bg-[#C8A661] text-[#0A1628] hover:bg-[#b59550]" data-testid="button-calc-upgrade">
                See Full Valuation<ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </div>
        </Card>
        <p className="text-xs text-muted-foreground mt-6 text-center flex items-center gap-1.5 justify-center">
          {result.verdict.tier === "RED FLAG" ? <AlertTriangle className="h-3 w-3 text-amber-500" /> : <CheckCircle2 className="h-3 w-3 text-emerald-500" />}
          Educational use only — verify against your own payroll + production data. Not financial advice.
        </p>
      </section>
    </div>
  );
}
