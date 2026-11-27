import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { 
  Calculator, DollarSign, Percent, Calendar, TrendingUp, 
  Building2, Zap, PiggyBank, ArrowRight, Download, Share2,
  Info, CheckCircle2, AlertCircle, Printer, BarChart3
} from "lucide-react";

interface LoanScenario {
  name: string;
  type: string;
  rate: number;
  term: number;
  monthlyPayment: number;
  totalInterest: number;
  totalCost: number;
  originationFee: number;
  effectiveRate: number;
}

const CURRENT_PRIME_RATE = 7.5;

export function LoanCalculator() {
  const [loanAmount, setLoanAmount] = useState(250000);
  const [showCalculator, setShowCalculator] = useState(false);
  const [customSbaSpread, setCustomSbaSpread] = useState(3.0);

  const scenarios = useMemo((): LoanScenario[] => {
    const principal = loanAmount;
    
    const calculatePayment = (rate: number, termYears: number) => {
      const monthlyRate = rate / 100 / 12;
      const numPayments = termYears * 12;
      if (monthlyRate === 0) return principal / numPayments;
      return (principal * monthlyRate * Math.pow(1 + monthlyRate, numPayments)) / 
             (Math.pow(1 + monthlyRate, numPayments) - 1);
    };

    const sbaRate = CURRENT_PRIME_RATE + customSbaSpread;
    const sba10Payment = calculatePayment(sbaRate, 10);
    const sba25Payment = calculatePayment(sbaRate, 25);
    
    const conventionalRate = 12;
    const conventionalPayment = calculatePayment(conventionalRate, 7);
    
    const altRate = 18;
    const altPayment = calculatePayment(altRate, 3);

    const sbaOriginationFee = principal * 0.025;
    const conventionalOriginationFee = principal * 0.02;
    const altOriginationFee = principal * 0.04;

    return [
      {
        name: "SBA 7(a) - 10 Year",
        type: "sba",
        rate: sbaRate,
        term: 10,
        monthlyPayment: sba10Payment,
        totalInterest: (sba10Payment * 120) - principal,
        totalCost: (sba10Payment * 120) + sbaOriginationFee,
        originationFee: sbaOriginationFee,
        effectiveRate: sbaRate + 0.25,
      },
      {
        name: "SBA 7(a) - 25 Year",
        type: "sba",
        rate: sbaRate,
        term: 25,
        monthlyPayment: sba25Payment,
        totalInterest: (sba25Payment * 300) - principal,
        totalCost: (sba25Payment * 300) + sbaOriginationFee,
        originationFee: sbaOriginationFee,
        effectiveRate: sbaRate + 0.1,
      },
      {
        name: "Conventional Bank",
        type: "conventional",
        rate: conventionalRate,
        term: 7,
        monthlyPayment: conventionalPayment,
        totalInterest: (conventionalPayment * 84) - principal,
        totalCost: (conventionalPayment * 84) + conventionalOriginationFee,
        originationFee: conventionalOriginationFee,
        effectiveRate: conventionalRate + 0.3,
      },
      {
        name: "Alternative/MCA",
        type: "alternative",
        rate: altRate,
        term: 3,
        monthlyPayment: altPayment,
        totalInterest: (altPayment * 36) - principal,
        totalCost: (altPayment * 36) + altOriginationFee,
        originationFee: altOriginationFee,
        effectiveRate: altRate + 1.5,
      },
    ];
  }, [loanAmount, customSbaSpread]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const lowestMonthly = Math.min(...scenarios.map(s => s.monthlyPayment));
  const lowestTotal = Math.min(...scenarios.map(s => s.totalCost));
  const highestMonthly = Math.max(...scenarios.map(s => s.monthlyPayment));

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    const data = {
      loanAmount,
      primeRate: CURRENT_PRIME_RATE,
      sbaSpread: customSbaSpread,
      generatedAt: new Date().toISOString(),
      scenarios: scenarios.map(s => ({
        ...s,
        monthlyPayment: Math.round(s.monthlyPayment),
        totalInterest: Math.round(s.totalInterest),
        totalCost: Math.round(s.totalCost),
      }))
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `loan-comparison-${loanAmount}.json`;
    a.click();
  };

  if (!showCalculator) {
    return (
      <Card className="border-2 border-primary/30 hover-elevate cursor-pointer group" onClick={() => setShowCalculator(true)}>
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Calculator className="w-10 h-10 text-primary" />
          </div>
          <CardTitle className="text-xl">Loan Payment Calculator</CardTitle>
          <CardDescription className="text-base">
            Compare monthly payments and total costs across SBA, conventional, and alternative financing options
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center pb-6">
          <div className="flex flex-wrap justify-center gap-2 mb-4">
            <Badge variant="outline" className="gap-1">
              <Building2 className="w-3 h-3" />
              SBA 7(a)
            </Badge>
            <Badge variant="outline" className="gap-1">
              <PiggyBank className="w-3 h-3" />
              Conventional
            </Badge>
            <Badge variant="outline" className="gap-1">
              <Zap className="w-3 h-3" />
              Alternative
            </Badge>
          </div>
          <Button size="lg" className="gap-2" data-testid="button-open-loan-calculator">
            <BarChart3 className="w-4 h-4" />
            Compare Loan Options
            <ArrowRight className="w-4 h-4" />
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="print:shadow-none print:border-0">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Calculator className="w-5 h-5 text-primary" />
              Commercial Loan Comparison Calculator
            </CardTitle>
            <CardDescription className="mt-1">
              Side-by-side analysis of financing options for laundromat acquisitions
            </CardDescription>
          </div>
          <div className="flex gap-2 print:hidden">
            <Button variant="outline" size="icon" onClick={handlePrint} aria-label="Print calculator" data-testid="button-print-calc">
              <Printer className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={handleExport} aria-label="Export calculator" data-testid="button-export-calc">
              <Download className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6 pt-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-medium flex items-center gap-2">
                Loan Amount
                <Tooltip>
                  <TooltipTrigger aria-label="Loan amount info">
                    <Info className="w-4 h-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    Total financing needed for acquisition, equipment, and working capital
                  </TooltipContent>
                </Tooltip>
              </Label>
              <span className="text-2xl font-bold text-primary">{formatCurrency(loanAmount)}</span>
            </div>
            <Slider
              value={[loanAmount]}
              onValueChange={([val]) => setLoanAmount(val)}
              min={50000}
              max={2000000}
              step={25000}
              className="py-2"
              data-testid="slider-loan-amount"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>$50,000</span>
              <span>$2,000,000</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-medium flex items-center gap-2">
                SBA Rate Spread
                <Tooltip>
                  <TooltipTrigger aria-label="SBA rate spread info">
                    <Info className="w-4 h-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    SBA lenders add 2.25%-3.75% above Prime Rate. Current Prime: {CURRENT_PRIME_RATE}%
                  </TooltipContent>
                </Tooltip>
              </Label>
              <Badge variant="outline" className="font-mono">
                Prime + {customSbaSpread.toFixed(2)}% = {(CURRENT_PRIME_RATE + customSbaSpread).toFixed(2)}%
              </Badge>
            </div>
            <Slider
              value={[customSbaSpread]}
              onValueChange={([val]) => setCustomSbaSpread(val)}
              min={2.25}
              max={3.75}
              step={0.25}
              className="py-2"
              data-testid="slider-sba-spread"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>+2.25% (Preferred)</span>
              <span>+3.75% (Standard)</span>
            </div>
          </div>
        </div>

        <Separator />

        <Tabs defaultValue="comparison" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="comparison" className="gap-1" data-testid="tab-comparison">
              <BarChart3 className="w-3 h-3" />
              Compare
            </TabsTrigger>
            <TabsTrigger value="details" className="gap-1" data-testid="tab-details">
              <DollarSign className="w-3 h-3" />
              Details
            </TabsTrigger>
            <TabsTrigger value="analysis" className="gap-1" data-testid="tab-analysis">
              <TrendingUp className="w-3 h-3" />
              Analysis
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="comparison" className="space-y-4 mt-6">
            <div className="grid gap-4">
              {scenarios.map((scenario, i) => {
                const barWidth = (scenario.monthlyPayment / highestMonthly) * 100;
                const isLowestPayment = scenario.monthlyPayment === lowestMonthly;
                const isLowestTotal = scenario.totalCost === lowestTotal;
                
                return (
                  <Card key={i} className={`relative overflow-hidden transition-all ${
                    isLowestPayment ? 'ring-2 ring-green-500 bg-green-500/5' : ''
                  }`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${
                            scenario.type === 'sba' ? 'bg-blue-500/10' :
                            scenario.type === 'conventional' ? 'bg-purple-500/10' :
                            'bg-[#C8A661]/10'
                          }`}>
                            {scenario.type === 'sba' && <Building2 className="w-5 h-5 text-blue-500" />}
                            {scenario.type === 'conventional' && <PiggyBank className="w-5 h-5 text-purple-500" />}
                            {scenario.type === 'alternative' && <Zap className="w-5 h-5 text-[#C8A661]" />}
                          </div>
                          <div>
                            <span className="font-semibold">{scenario.name}</span>
                            <p className="text-xs text-muted-foreground">
                              {scenario.rate.toFixed(2)}% APR · {scenario.term} year term
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {isLowestPayment && (
                            <Badge className="bg-green-500 gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              Lowest Payment
                            </Badge>
                          )}
                          {isLowestTotal && !isLowestPayment && (
                            <Badge variant="outline" className="border-blue-500 text-blue-500 gap-1">
                              <TrendingUp className="w-3 h-3" />
                              Best Value
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <div className="mb-3">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-muted-foreground">Monthly Payment</span>
                          <span className="font-bold text-lg">{formatCurrency(scenario.monthlyPayment)}</span>
                        </div>
                        <div className="h-3 bg-muted rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all ${
                              scenario.type === 'sba' ? 'bg-blue-500' :
                              scenario.type === 'conventional' ? 'bg-purple-500' :
                              'bg-[#C8A661]'
                            }`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-4 gap-3 text-center text-sm">
                        <div className="p-2 rounded-lg bg-muted/50">
                          <p className="text-xs text-muted-foreground">Rate</p>
                          <p className="font-semibold">{scenario.rate.toFixed(2)}%</p>
                        </div>
                        <div className="p-2 rounded-lg bg-muted/50">
                          <p className="text-xs text-muted-foreground">Term</p>
                          <p className="font-semibold">{scenario.term} yrs</p>
                        </div>
                        <div className="p-2 rounded-lg bg-muted/50">
                          <p className="text-xs text-muted-foreground">Fees</p>
                          <p className="font-semibold">{formatCurrency(scenario.originationFee)}</p>
                        </div>
                        <div className="p-2 rounded-lg bg-muted/50">
                          <p className="text-xs text-muted-foreground">Total Cost</p>
                          <p className="font-semibold">{formatCurrency(scenario.totalCost)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
          
          <TabsContent value="details" className="mt-6">
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left py-3 px-4 font-semibold">Loan Type</th>
                    <th className="text-right py-3 px-4 font-semibold">Rate (APR)</th>
                    <th className="text-right py-3 px-4 font-semibold">Monthly</th>
                    <th className="text-right py-3 px-4 font-semibold">Origination</th>
                    <th className="text-right py-3 px-4 font-semibold">Total Interest</th>
                    <th className="text-right py-3 px-4 font-semibold">Total Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {scenarios.map((s, i) => (
                    <tr key={i} className="border-t" data-testid={`row-loan-${i}`}>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          {s.type === 'sba' && <Building2 className="w-4 h-4 text-blue-500" />}
                          {s.type === 'conventional' && <PiggyBank className="w-4 h-4 text-purple-500" />}
                          {s.type === 'alternative' && <Zap className="w-4 h-4 text-[#C8A661]" />}
                          <span className="font-medium">{s.name}</span>
                        </div>
                      </td>
                      <td className="text-right py-3 px-4 font-mono">{s.rate.toFixed(2)}%</td>
                      <td className="text-right py-3 px-4 font-semibold">{formatCurrency(s.monthlyPayment)}</td>
                      <td className="text-right py-3 px-4 text-muted-foreground">{formatCurrency(s.originationFee)}</td>
                      <td className="text-right py-3 px-4 text-muted-foreground">{formatCurrency(s.totalInterest)}</td>
                      <td className="text-right py-3 px-4 font-semibold">{formatCurrency(s.totalCost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="analysis" className="mt-6 space-y-4">
            <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/5 border-green-500/20">
              <CardContent className="p-4">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                  Key Insights
                </h4>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <p>
                      <strong>Lowest Monthly Payment:</strong> {scenarios[1].name} at{' '}
                      <span className="font-semibold text-green-600">{formatCurrency(scenarios[1].monthlyPayment)}/month</span>,
                      ideal for maximizing cash flow during ramp-up.
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    <p>
                      <strong>Interest Savings:</strong> Choosing the 10-year SBA over 25-year saves{' '}
                      <span className="font-semibold text-blue-600">
                        {formatCurrency(scenarios[1].totalInterest - scenarios[0].totalInterest)}
                      </span>{' '}
                      in total interest.
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                    <p>
                      <strong>Alternative Financing:</strong> While fastest to close (3-5 days), 
                      costs <span className="font-semibold text-[#C8A661]">
                        {formatCurrency(scenarios[3].totalCost - scenarios[0].totalCost)}
                      </span> more than SBA 10-year option.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  Debt Service Coverage Analysis
                </h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Recommended DSCR of 1.25x or higher for lender approval. Based on typical 25-30% profit margin.
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {scenarios.map((s, i) => {
                    const estimatedNOI = loanAmount * 0.4 * 0.28;
                    const annualDebtService = s.monthlyPayment * 12;
                    const dscr = estimatedNOI / annualDebtService;
                    
                    return (
                      <div key={i} className="text-center p-3 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground mb-1">{s.name.split(' - ')[0]}</p>
                        <p className={`text-xl font-bold ${dscr >= 1.25 ? 'text-green-600' : dscr >= 1.0 ? 'text-[#C8A661]' : 'text-red-600'}`}>
                          {dscr.toFixed(2)}x
                        </p>
                        <Badge variant="outline" className={`text-xs mt-1 ${
                          dscr >= 1.25 ? 'border-green-500 text-green-600' : 
                          dscr >= 1.0 ? 'border-[#C8A661] text-[#C8A661]' : 
                          'border-red-500 text-red-600'
                        }`}>
                          {dscr >= 1.25 ? 'Strong' : dscr >= 1.0 ? 'Marginal' : 'Weak'}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="flex flex-wrap gap-3 pt-4 border-t print:hidden">
          <Button variant="outline" onClick={() => setShowCalculator(false)} data-testid="button-close-calculator">
            Close Calculator
          </Button>
          <div className="flex-1" />
          <Button asChild className="bg-[#C8A661] gap-2" data-testid="button-get-prequalified">
            <a href="/funding-wizard">
              Get Pre-Qualified
              <ArrowRight className="w-4 h-4" />
            </a>
          </Button>
        </div>
      </CardContent>

      <CardFooter className="border-t bg-muted/30 py-3">
        <p className="text-xs text-muted-foreground leading-relaxed">
          <strong>Disclaimer:</strong> These calculations are estimates for informational purposes only. 
          Actual rates, terms, and fees vary by lender and borrower qualifications. 
          SBA rates based on Prime Rate of {CURRENT_PRIME_RATE}% as of {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}. 
          Consult with qualified lenders for accurate quotes. WashBizHub does not provide financial advice.
        </p>
      </CardFooter>
    </Card>
  );
}
