import { useState, useMemo } from "react";
import { CalculatorProGate } from "@/components/CalculatorProGate";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { Calculator, TrendingUp, AlertCircle, CheckCircle2, DollarSign } from "lucide-react";

interface Inputs {
  purchasePrice: number;
  downPaymentPct: number;
  interestRate: number;
  termYears: number;
  monthlyGrossRevenue: number;
  monthlyOpex: number;
  monthlyRent: number;
  appreciationRate: number;
  exitYears: number;
}

function pmt(P: number, annualRate: number, years: number) {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  if (r === 0) return P / n;
  return (P * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1);
}
function remainingBalance(P: number, annualRate: number, years: number, monthsPaid: number) {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  if (r === 0) return P - (P / n) * monthsPaid;
  const m = pmt(P, annualRate, years);
  return P * Math.pow(1 + r, monthsPaid) - m * ((Math.pow(1 + r, monthsPaid) - 1) / r);
}
const fmt = (n: number) => `$${Math.round(n).toLocaleString()}`;
const fmtPct = (n: number) => `${(n * 100).toFixed(1)}%`;

function AcquisitionModelingPageInner() {
  const [i, setI] = useState<Inputs>({
    purchasePrice: 425000,
    downPaymentPct: 20,
    interestRate: 11.5, // SBA 7(a) typical
    termYears: 10,
    monthlyGrossRevenue: 18000,
    monthlyOpex: 9500,
    monthlyRent: 4500,
    appreciationRate: 3,
    exitYears: 5,
  });

  const out = useMemo(() => {
    const downPayment = i.purchasePrice * (i.downPaymentPct / 100);
    const loanAmount = i.purchasePrice - downPayment;
    const monthlyPI = pmt(loanAmount, i.interestRate, i.termYears);
    const annualDebtService = monthlyPI * 12;

    const monthlyNOI = i.monthlyGrossRevenue - i.monthlyOpex - i.monthlyRent;
    const annualNOI = monthlyNOI * 12;
    const annualCashFlow = annualNOI - annualDebtService;
    const monthlyCashFlow = annualCashFlow / 12;

    const capRate = annualNOI / i.purchasePrice;
    const dscr = annualDebtService > 0 ? annualNOI / annualDebtService : 0;
    const closingCosts = i.purchasePrice * 0.025;
    const totalCashIn = downPayment + closingCosts;
    const cashOnCash = annualCashFlow / totalCashIn;

    // Breakeven NOI
    const breakevenMonthlyNOI = monthlyPI;
    const breakevenGrossRevenue = breakevenMonthlyNOI + i.monthlyOpex + i.monthlyRent;
    const revenueCushion = i.monthlyGrossRevenue > 0 ? (i.monthlyGrossRevenue - breakevenGrossRevenue) / i.monthlyGrossRevenue : 0;

    // Exit modeling
    const exitYearsList = [3, 5, 7, 10];
    const appreciationScenarios = [
      { label: "Conservative", rate: Math.max(1, i.appreciationRate - 2) },
      { label: "Base", rate: i.appreciationRate },
      { label: "Optimistic", rate: i.appreciationRate + 2 },
    ];
    const exits = appreciationScenarios.map((s) => ({
      label: s.label,
      rate: s.rate,
      rows: exitYearsList.map((y) => {
        const salePrice = i.purchasePrice * Math.pow(1 + s.rate / 100, y);
        const sellingCosts = salePrice * 0.06;
        const remaining = remainingBalance(loanAmount, i.interestRate, i.termYears, Math.min(y * 12, i.termYears * 12));
        const cumulativeCashFlow = annualCashFlow * y;
        const netProceeds = salePrice - sellingCosts - Math.max(0, remaining);
        const totalReturn = netProceeds + cumulativeCashFlow - totalCashIn;
        const annualizedROI = totalCashIn > 0 ? Math.pow((netProceeds + cumulativeCashFlow) / totalCashIn, 1 / y) - 1 : 0;
        return { y, salePrice, sellingCosts, remaining, netProceeds, cumulativeCashFlow, totalReturn, annualizedROI };
      }),
    }));

    return {
      downPayment, loanAmount, monthlyPI, annualDebtService, monthlyNOI, annualNOI,
      annualCashFlow, monthlyCashFlow, capRate, dscr, closingCosts, totalCashIn, cashOnCash,
      breakevenGrossRevenue, revenueCushion, exits,
    };
  }, [i]);

  const dscrBadge = out.dscr >= 1.25 ? "ok" : out.dscr >= 1.0 ? "warn" : "bad";
  const dscrColor = dscrBadge === "ok" ? "#22C55E" : dscrBadge === "warn" ? "#FBBF24" : "#C8A661";
  const dscrLabel = dscrBadge === "ok" ? "Lender-ready" : dscrBadge === "warn" ? "Tight — may need stronger personal guarantee" : "Below SBA threshold";

  return (
    <div className="min-h-screen bg-[#0A1628] text-white">
      <SEO
        title="Acquisition Modeling — PITI, DSCR, Cap Rate, Exit | WashBizHub"
        description="Free SBA-style underwriting model for laundromat acquisitions. Computes DSCR, cap rate, cash-on-cash, breakeven revenue, and 3/5/7/10-year exit scenarios."
        canonicalUrl="https://washbizhub.com/acquisition-modeling"
      />

      <section className="border-b border-[#C8A661]/30 px-4 sm:px-6 py-10">
        <div className="max-w-3xl mx-auto text-center">
          <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-[#C8A661]/15 text-[#C8A661] mb-3">
            Free Tool
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold mb-2" style={{ fontFamily: "Bebas Neue, sans-serif", letterSpacing: 1 }}>
            Acquisition Modeling
          </h1>
          <p className="text-sm sm:text-base text-white/70 max-w-2xl mx-auto">
            SBA underwriter math for laundromat deals. Plug in the price, financing, and operating numbers — get DSCR, cap rate, cash-on-cash, breakeven, and 3/5/7/10-year exit scenarios.
          </p>
        </div>
      </section>

      <section className="py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-3 gap-6">
          <Card className="bg-[#0d1e3a] border-[#C8A661]/30 lg:col-span-1">
            <CardContent className="p-5">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2 text-[#C8A661]">
                <Calculator className="h-4 w-4" /> Deal Inputs
              </h2>
              <div className="space-y-3">
                {[
                  { k: "purchasePrice", label: "Purchase Price ($)" },
                  { k: "downPaymentPct", label: "Down Payment (%)" },
                  { k: "interestRate", label: "Interest Rate (% APR)" },
                  { k: "termYears", label: "Loan Term (years)" },
                  { k: "monthlyGrossRevenue", label: "Monthly Gross Revenue ($)" },
                  { k: "monthlyOpex", label: "Monthly OpEx ($, ex-rent ex-debt)" },
                  { k: "monthlyRent", label: "Monthly Rent ($)" },
                  { k: "appreciationRate", label: "Annual Appreciation (%)" },
                ].map((f) => (
                  <div key={f.k}>
                    <Label className="text-xs text-white/70">{f.label}</Label>
                    <Input
                      type="number"
                      value={(i as any)[f.k]}
                      onChange={(e) => setI({ ...i, [f.k]: Number(e.target.value) || 0 })}
                      className="bg-[#0A1628] border-white/20 text-white mt-1"
                      data-testid={`input-${f.k}`}
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <MetricCard label="DSCR" value={out.dscr.toFixed(2) + "×"} color={dscrColor} hint={dscrLabel} testId="metric-dscr" />
              <MetricCard label="Cap Rate" value={fmtPct(out.capRate)} color="#2BB5B2" hint="On asking price" testId="metric-cap" />
              <MetricCard label="Cash-on-Cash" value={fmtPct(out.cashOnCash)} color="#C8A661" hint="Year 1" testId="metric-coc" />
              <MetricCard label="Monthly Cash Flow" value={fmt(out.monthlyCashFlow)} color={out.monthlyCashFlow >= 0 ? "#22C55E" : "#C8A661"} hint="After debt service" testId="metric-mcf" />
            </div>

            <Card className="bg-[#0d1e3a] border-white/10">
              <CardContent className="p-5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#C8A661] mb-3 flex items-center gap-2">
                  <DollarSign className="h-4 w-4" /> Loan & Operating Snapshot
                </h3>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  <Row label="Down Payment" v={fmt(out.downPayment)} />
                  <Row label="Closing Costs (~2.5%)" v={fmt(out.closingCosts)} />
                  <Row label="Total Cash In" v={fmt(out.totalCashIn)} bold />
                  <Row label="Loan Amount" v={fmt(out.loanAmount)} />
                  <Row label="Monthly P&I" v={fmt(out.monthlyPI)} />
                  <Row label="Annual Debt Service" v={fmt(out.annualDebtService)} />
                  <Row label="Annual NOI" v={fmt(out.annualNOI)} bold />
                  <Row label="Annual Cash Flow" v={fmt(out.annualCashFlow)} bold color={out.annualCashFlow >= 0 ? "#22C55E" : "#C8A661"} />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#0d1e3a] border-white/10">
              <CardContent className="p-5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#C8A661] mb-3 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" /> Breakeven
                </h3>
                <p className="text-sm text-white/80" data-testid="text-breakeven">
                  Breakeven monthly gross revenue: <span className="font-bold text-white">{fmt(out.breakevenGrossRevenue)}</span>.
                  Current revenue is <span className="font-bold" style={{ color: out.revenueCushion >= 0 ? "#22C55E" : "#C8A661" }}>
                    {fmtPct(Math.abs(out.revenueCushion))} {out.revenueCushion >= 0 ? "above" : "below"}
                  </span> breakeven.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-[#0d1e3a] border-white/10">
              <CardContent className="p-5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#C8A661] mb-3 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" /> Exit Scenarios
                </h3>
                <div className="space-y-4">
                  {out.exits.map((s) => (
                    <div key={s.label}>
                      <div className="text-xs font-bold text-white/80 mb-1.5">
                        {s.label} — {s.rate.toFixed(1)}% appreciation
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-white/50">
                              <th className="text-left font-normal py-1">Exit Year</th>
                              <th className="text-right font-normal py-1">Sale Price</th>
                              <th className="text-right font-normal py-1">Net Proceeds</th>
                              <th className="text-right font-normal py-1">Total Return</th>
                              <th className="text-right font-normal py-1">Annualized ROI</th>
                            </tr>
                          </thead>
                          <tbody>
                            {s.rows.map((r) => (
                              <tr key={r.y} className="border-t border-white/5" data-testid={`exit-row-${s.label}-${r.y}`}>
                                <td className="py-1.5 font-semibold">Year {r.y}</td>
                                <td className="text-right py-1.5">{fmt(r.salePrice)}</td>
                                <td className="text-right py-1.5">{fmt(r.netProceeds)}</td>
                                <td className="text-right py-1.5 font-semibold" style={{ color: r.totalReturn >= 0 ? "#22C55E" : "#C8A661" }}>
                                  {fmt(r.totalReturn)}
                                </td>
                                <td className="text-right py-1.5 font-bold" style={{ color: r.annualizedROI >= 0.08 ? "#22C55E" : r.annualizedROI >= 0 ? "#FBBF24" : "#C8A661" }}>
                                  {fmtPct(r.annualizedROI)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-white/50 mt-4 leading-relaxed">
                  Sale price compounds appreciation on the asking price. Net proceeds = sale − 6% selling costs − loan balance. Total return adds cumulative cash flow.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#0d1e3a] to-[#0A1628] border-[#C8A661]/40">
              <CardContent className="p-5 flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <div className="text-sm font-bold text-[#C8A661] uppercase tracking-wider">Lender-ready package</div>
                  <p className="text-xs text-white/70 mt-1">Pair this model with a CLEANBI report and an SBA Lender Pack.</p>
                </div>
                <div className="flex gap-2">
                  <a href="/cleanbi-explorer">
                    <Button variant="outline" className="border-[#C8A661]/40 text-[#C8A661]" data-testid="link-cleanbi">CLEANBI</Button>
                  </a>
                  <a href="/sba-lender-pack">
                    <Button className="bg-[#C8A661] text-[#0A1628]" data-testid="link-lender-pack">SBA Lender Pack — $179</Button>
                  </a>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}

function MetricCard({ label, value, color, hint, testId }: { label: string; value: string; color: string; hint: string; testId: string }) {
  return (
    <Card className="bg-[#0d1e3a] border-white/10">
      <CardContent className="p-3 text-center">
        <div className="text-xs uppercase tracking-wider text-white/60">{label}</div>
        <div className="text-2xl font-bold mt-1" style={{ color }} data-testid={testId}>{value}</div>
        <div className="text-xs text-white/50 mt-1 leading-tight">{hint}</div>
      </CardContent>
    </Card>
  );
}
function Row({ label, v, bold, color }: { label: string; v: string; bold?: boolean; color?: string }) {
  return (
    <>
      <div className={`text-white/70 ${bold ? "font-semibold" : ""}`}>{label}</div>
      <div className={`text-right ${bold ? "font-bold" : ""}`} style={color ? { color } : undefined}>{v}</div>
    </>
  );
}

export default function AcquisitionModelingPage() {
  return (
    <CalculatorProGate
      calculatorName="Acquisition Modeling"
      description="Model the full deal economics — purchase price, financing, and projected returns — before you offer."
      featureSlug="acquisition-modeling"
    >
      <AcquisitionModelingPageInner />
    </CalculatorProGate>
  );
}
