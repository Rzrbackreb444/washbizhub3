import { useState } from "react";
import { SEO } from "@/components/SEO";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Calculator as CalcIcon, Download, TrendingUp, BarChart3, Zap, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import jsPDF from 'jspdf';

const CALCULATOR_SEO = {
  title: "Laundromat ROI Calculator - Revenue & Profit Tool",
  description: "Calculate laundromat ROI, monthly revenue & profit projections. Free calculator for coin-op equipment investment with turns per day & utilization analysis.",
  canonicalUrl: "/calculator",
  keywords: [
    "laundromat ROI calculator",
    "laundry revenue calculator",
    "coin-op profit calculator",
    "laundromat investment",
    "washer dryer ROI",
    "turns per day calculator",
    "laundromat profitability",
    "commercial laundry income",
    "equipment investment ROI",
    "laundromat business calculator",
    "utilization rate",
    "monthly revenue projection",
    "laundry equipment payback",
    "vend pricing calculator"
  ],
  breadcrumbs: [
    { name: "Home", url: "/" },
    { name: "Tools", url: "/calculators" },
    { name: "Revenue Calculator", url: "/calculator" }
  ],
  faqs: [
    {
      question: "How do I calculate ROI for my laundromat equipment investment?",
      answer: "Calculate ROI by dividing annual profit by total equipment investment. For example, if you invest $132,500 in equipment (20 washers at $4,000 + 15 dryers at $3,500) and generate $60,000 annual profit, your ROI is approximately 45%. Our calculator factors in washers, dryers, vend prices, turns per day, utilization rate, and monthly expenses."
    },
    {
      question: "What is a good turns per day rate for laundromat equipment?",
      answer: "Industry average is 4-6 turns per day for washers. High-performing laundromats achieve 6-8 turns. Factors affecting turns include location traffic, operating hours, equipment capacity, and pricing. Each additional turn can increase monthly revenue by 15-20%. Use our calculator to project revenue at different turn rates."
    },
    {
      question: "What utilization rate should I expect for my laundromat?",
      answer: "Average utilization rates range from 50-70% for established laundromats. New locations typically start at 40-50% and grow over time. Peak utilization during weekends can reach 85-95%. Our calculator defaults to 65% utilization, which represents a well-performing mid-market laundromat."
    },
    {
      question: "How much revenue can a laundromat generate monthly?",
      answer: "Monthly revenue varies by size and location. Small laundromats (8-15 machines) generate $8,000-$15,000/month. Medium facilities (16-30 machines) earn $15,000-$35,000/month. Large operations (31-50+ machines) can generate $35,000-$80,000+/month. Use our calculator with your specific equipment counts and vend prices for accurate projections."
    },
    {
      question: "What are typical monthly expenses for a laundromat?",
      answer: "Common monthly expenses include: rent ($2,000-$8,000), utilities - water/gas/electric ($1,500-$4,000), insurance ($200-$500), maintenance ($300-$800), supplies ($200-$400), and labor if attended ($1,500-$4,000). Total monthly expenses typically range from $6,000-$15,000 depending on size and location."
    },
    {
      question: "How long does it take to pay back laundromat equipment investment?",
      answer: "Equipment payback period typically ranges from 2-5 years. With 45% ROI, payback occurs in about 2.2 years. Factors affecting payback include vend pricing, location traffic, operating costs, and equipment efficiency. Energy-efficient equipment like Dexter models can reduce utility costs 20-30%, accelerating payback."
    }
  ]
};

export default function Calculator() {
  const { toast } = useToast();
  const [inputs, setInputs] = useState({
    washers: "20",
    dryers: "15",
    avgWashPrice: "3.50",
    avgDryPrice: "2.25",
    turnsPerDay: "4",
    utilization: "65",
    monthlyExpenses: "8500",
  });

  const [results, setResults] = useState<{
    dailyRevenue: number;
    monthlyRevenue: number;
    annualRevenue: number;
    monthlyProfit: number;
    annualProfit: number;
    roi: number;
  } | null>(null);

  const calculate = () => {
    const washers = parseInt(inputs.washers) || 0;
    const dryers = parseInt(inputs.dryers) || 0;
    const avgWashPrice = parseFloat(inputs.avgWashPrice) || 0;
    const avgDryPrice = parseFloat(inputs.avgDryPrice) || 0;
    const turnsPerDay = parseFloat(inputs.turnsPerDay) || 0;
    const utilization = parseFloat(inputs.utilization) / 100 || 0;
    const monthlyExpenses = parseFloat(inputs.monthlyExpenses) || 0;

    const dailyWashRevenue = washers * avgWashPrice * turnsPerDay * utilization;
    const dailyDryRevenue = dryers * avgDryPrice * turnsPerDay * utilization;
    const dailyRevenue = dailyWashRevenue + dailyDryRevenue;
    const monthlyRevenue = dailyRevenue * 30;
    const annualRevenue = monthlyRevenue * 12;
    const monthlyProfit = monthlyRevenue - monthlyExpenses;
    const annualProfit = monthlyProfit * 12;
    
    // Assuming initial investment of $150K for equipment
    const estimatedInvestment = (washers * 4000) + (dryers * 3500);
    const roi = (annualProfit / estimatedInvestment) * 100;

    setResults({
      dailyRevenue,
      monthlyRevenue,
      annualRevenue,
      monthlyProfit,
      annualProfit,
      roi,
    });
  };

  const exportToPDF = async () => {
    if (!results) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        img.onload = () => {
          doc.setFillColor(30, 58, 95);
          doc.rect(0, 0, pageWidth, 55, 'F');

          doc.addImage(img, 'PNG', 15, 8, 16, 16);

          doc.setTextColor(200, 166, 97);
          doc.setFontSize(22);
          doc.setFont('helvetica', 'bold');
          doc.text('WashBizHub', 35, 20);

          doc.setTextColor(255, 255, 255);
          doc.setFontSize(16);
          doc.text('Revenue Calculator Report', pageWidth / 2, 38, { align: 'center' });

          doc.setFontSize(9);
          doc.text('Powered by WashBizHub.com', pageWidth / 2, 48, { align: 'center' });

          resolve();
        };
        img.onerror = () => {
          doc.setFillColor(30, 58, 95);
          doc.rect(0, 0, pageWidth, 55, 'F');

          doc.setTextColor(200, 166, 97);
          doc.setFontSize(22);
          doc.setFont('helvetica', 'bold');
          doc.text('WashBizHub', pageWidth / 2, 20, { align: 'center' });

          doc.setTextColor(255, 255, 255);
          doc.setFontSize(16);
          doc.text('Revenue Calculator Report', pageWidth / 2, 38, { align: 'center' });

          doc.setFontSize(9);
          doc.text('Powered by WashBizHub.com', pageWidth / 2, 48, { align: 'center' });

          resolve();
        };
        img.src = '/wbh-washer-icon.png';
      });
    } catch {
      doc.setFillColor(30, 58, 95);
      doc.rect(0, 0, pageWidth, 55, 'F');
      doc.setTextColor(200, 166, 97);
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text('WashBizHub', pageWidth / 2, 20, { align: 'center' });
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.text('Revenue Calculator Report', pageWidth / 2, 38, { align: 'center' });
      doc.setFontSize(9);
      doc.text('Powered by WashBizHub.com', pageWidth / 2, 48, { align: 'center' });
    }

    const washers = parseInt(inputs.washers) || 0;
    const dryers = parseInt(inputs.dryers) || 0;
    const estimatedInvestment = (washers * 4000) + (dryers * 3500);

    doc.setTextColor(30, 58, 95);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Business Inputs', 20, 72);

    doc.setDrawColor(200, 166, 97);
    doc.setLineWidth(0.5);
    doc.line(20, 75, pageWidth - 20, 75);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 60);

    const inputItems = [
      { label: 'Number of Washers', value: inputs.washers },
      { label: 'Number of Dryers', value: inputs.dryers },
      { label: 'Avg Wash Price', value: `$${parseFloat(inputs.avgWashPrice).toFixed(2)}` },
      { label: 'Avg Dry Price', value: `$${parseFloat(inputs.avgDryPrice).toFixed(2)}` },
      { label: 'Turns Per Day', value: inputs.turnsPerDay },
      { label: 'Utilization Rate', value: `${inputs.utilization}%` },
      { label: 'Monthly Expenses', value: `$${parseFloat(inputs.monthlyExpenses).toLocaleString()}` },
      { label: 'Est. Equipment Investment', value: `$${estimatedInvestment.toLocaleString()}` },
    ];

    let yPos = 84;
    inputItems.forEach((item, index) => {
      if (index % 2 === 0) {
        doc.setFillColor(245, 245, 245);
        doc.rect(20, yPos - 5, pageWidth - 40, 8, 'F');
      }
      doc.text(item.label, 25, yPos);
      doc.setFont('helvetica', 'bold');
      doc.text(String(item.value), pageWidth - 25, yPos, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      yPos += 8;
    });

    yPos += 10;
    doc.setTextColor(30, 58, 95);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Revenue & Profit Projections', 20, yPos);
    yPos += 3;
    doc.setDrawColor(200, 166, 97);
    doc.line(20, yPos, pageWidth - 20, yPos);
    yPos += 10;

    const resultItems = [
      { label: 'Daily Revenue', value: `$${results.dailyRevenue.toFixed(2)}` },
      { label: 'Monthly Revenue', value: `$${results.monthlyRevenue.toLocaleString()}` },
      { label: 'Annual Revenue', value: `$${results.annualRevenue.toLocaleString()}` },
      { label: 'Monthly Profit', value: `$${results.monthlyProfit.toLocaleString()}`, highlight: true },
      { label: 'Annual Profit', value: `$${results.annualProfit.toLocaleString()}`, highlight: true },
      { label: 'Return on Investment (ROI)', value: `${results.roi.toFixed(1)}%`, highlight: true },
    ];

    doc.setFontSize(11);
    resultItems.forEach((item) => {
      if (item.highlight) {
        doc.setFillColor(200, 166, 97);
        doc.rect(20, yPos - 6, pageWidth - 40, 10, 'F');
        doc.setTextColor(30, 58, 95);
        doc.setFont('helvetica', 'bold');
      } else {
        doc.setTextColor(60, 60, 60);
        doc.setFont('helvetica', 'normal');
      }
      doc.text(item.label, 25, yPos);
      doc.text(item.value, pageWidth - 25, yPos, { align: 'right' });
      yPos += 12;
    });

    if (results.roi > 0) {
      yPos += 8;
      const paybackYears = (100 / results.roi).toFixed(1);
      doc.setTextColor(30, 58, 95);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Key Insights', 20, yPos);
      yPos += 3;
      doc.setDrawColor(200, 166, 97);
      doc.line(20, yPos, pageWidth - 20, yPos);
      yPos += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
      doc.text(`Est. Payback Period: ${paybackYears} years`, 25, yPos);
      yPos += 8;
      doc.text(`Monthly Cash Flow: $${results.monthlyProfit.toLocaleString()}`, 25, yPos);
      yPos += 8;
      const profitMargin = ((results.monthlyProfit / results.monthlyRevenue) * 100).toFixed(1);
      doc.text(`Profit Margin: ${profitMargin}%`, 25, yPos);
    }

    yPos = doc.internal.pageSize.getHeight() - 25;
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`Generated on ${new Date().toLocaleDateString()} — WashBizHub.com`, 20, yPos);
    doc.text('This report is for informational purposes only and does not constitute financial advice.', 20, yPos + 5);
    doc.text('Projections based on industry averages. Actual results may vary.', 20, yPos + 10);

    doc.save(`revenue-calculator-report-${Date.now()}.pdf`);

    toast({
      title: "PDF Downloaded",
      description: "Your Revenue Calculator report has been saved.",
    });
  };

  return (
    <>
      <SEO
        title={CALCULATOR_SEO.title}
        description={CALCULATOR_SEO.description}
        canonicalUrl={CALCULATOR_SEO.canonicalUrl}
        keywords={CALCULATOR_SEO.keywords}
        breadcrumbs={CALCULATOR_SEO.breadcrumbs}
        faqs={CALCULATOR_SEO.faqs}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black py-20">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <CalcIcon className="h-16 w-16 text-accent mx-auto mb-4" />
          <h1 className="text-3xl sm:text-5xl font-black text-white mb-4" data-testid="text-calculator-title">
            Revenue Calculator
          </h1>
          <p className="text-xl text-white/70" data-testid="text-calculator-subtitle">
            Project your laundromat's financial performance with precision
          </p>
        </div>

        <Card className="bg-white/10 backdrop-blur border-white/20">
          <CardHeader>
            <CardTitle className="text-white text-2xl">Business Inputs</CardTitle>
            <CardDescription className="text-white/70">
              Enter your laundromat specifications for accurate projections
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="washers" className="text-white/90 font-medium">Number of Washers</Label>
                <Input
                  id="washers"
                  type="number"
                  value={inputs.washers}
                  onChange={(e) => setInputs({ ...inputs, washers: e.target.value })}
                  className="bg-white/20 border-white/30 text-white placeholder-white/50 mt-2"
                  data-testid="input-washers"
                />
              </div>
              
              <div>
                <Label htmlFor="dryers" className="text-white/90 font-medium">Number of Dryers</Label>
                <Input
                  id="dryers"
                  type="number"
                  value={inputs.dryers}
                  onChange={(e) => setInputs({ ...inputs, dryers: e.target.value })}
                  className="bg-white/20 border-white/30 text-white placeholder-white/50 mt-2"
                  data-testid="input-dryers"
                />
              </div>

              <div>
                <Label htmlFor="avgWashPrice" className="text-white/90 font-medium">Avg Wash Price ($)</Label>
                <Input
                  id="avgWashPrice"
                  type="number"
                  step="0.25"
                  value={inputs.avgWashPrice}
                  onChange={(e) => setInputs({ ...inputs, avgWashPrice: e.target.value })}
                  className="bg-white/20 border-white/30 text-white placeholder-white/50 mt-2"
                  data-testid="input-wash-price"
                />
              </div>

              <div>
                <Label htmlFor="avgDryPrice" className="text-white/90 font-medium">Avg Dry Price ($)</Label>
                <Input
                  id="avgDryPrice"
                  type="number"
                  step="0.25"
                  value={inputs.avgDryPrice}
                  onChange={(e) => setInputs({ ...inputs, avgDryPrice: e.target.value })}
                  className="bg-white/20 border-white/30 text-white placeholder-white/50 mt-2"
                  data-testid="input-dry-price"
                />
              </div>

              <div>
                <Label htmlFor="turnsPerDay" className="text-white/90 font-medium">Turns Per Day</Label>
                <Input
                  id="turnsPerDay"
                  type="number"
                  step="0.5"
                  value={inputs.turnsPerDay}
                  onChange={(e) => setInputs({ ...inputs, turnsPerDay: e.target.value })}
                  className="bg-white/20 border-white/30 text-white placeholder-white/50 mt-2"
                  data-testid="input-turns-per-day"
                />
              </div>

              <div>
                <Label htmlFor="utilization" className="text-white/90 font-medium">Utilization Rate (%)</Label>
                <Input
                  id="utilization"
                  type="number"
                  value={inputs.utilization}
                  onChange={(e) => setInputs({ ...inputs, utilization: e.target.value })}
                  className="bg-white/20 border-white/30 text-white placeholder-white/50 mt-2"
                  data-testid="input-utilization"
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="monthlyExpenses" className="text-white/90 font-medium">Monthly Expenses ($)</Label>
                <Input
                  id="monthlyExpenses"
                  type="number"
                  value={inputs.monthlyExpenses}
                  onChange={(e) => setInputs({ ...inputs, monthlyExpenses: e.target.value })}
                  className="bg-white/20 border-white/30 text-white placeholder-white/50 mt-2"
                  data-testid="input-monthly-expenses"
                />
              </div>
            </div>

            <Button
              onClick={calculate}
              className="w-full bg-accent hover:bg-accent/90 text-accent-foreground font-bold text-lg py-6"
              data-testid="button-calculate"
            >
              Calculate Revenue
            </Button>

            {results && (
              <div className="mt-8 space-y-4" data-testid="results-container">
                <div className="flex items-center justify-between flex-wrap gap-4 mb-4">
                  <h3 className="text-2xl font-bold text-white">Projections</h3>
                  <Button
                    onClick={exportToPDF}
                    variant="outline"
                    className="border-white/30 text-white"
                    data-testid="button-download-pdf"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download PDF
                  </Button>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <Card className="bg-white/10 border-white/20">
                    <CardContent className="pt-6">
                      <div className="text-sm text-white/70 mb-1">Daily Revenue</div>
                      <div className="text-4xl font-black text-accent" data-testid="result-daily-revenue">
                        ${results.dailyRevenue.toFixed(2)}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/10 border-white/20">
                    <CardContent className="pt-6">
                      <div className="text-sm text-white/70 mb-1">Monthly Revenue</div>
                      <div className="text-4xl font-black text-accent" data-testid="result-monthly-revenue">
                        ${results.monthlyRevenue.toLocaleString()}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/10 border-white/20">
                    <CardContent className="pt-6">
                      <div className="text-sm text-white/70 mb-1">Annual Revenue</div>
                      <div className="text-4xl font-black text-accent" data-testid="result-annual-revenue">
                        ${results.annualRevenue.toLocaleString()}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/10 border-white/20">
                    <CardContent className="pt-6">
                      <div className="text-sm text-white/70 mb-1">Monthly Profit</div>
                      <div className="text-4xl font-black text-accent" data-testid="result-monthly-profit">
                        ${results.monthlyProfit.toLocaleString()}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/10 border-white/20">
                    <CardContent className="pt-6">
                      <div className="text-sm text-white/70 mb-1">Annual Profit</div>
                      <div className="text-4xl font-black text-accent" data-testid="result-annual-profit">
                        ${results.annualProfit.toLocaleString()}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/10 border-white/20">
                    <CardContent className="pt-6">
                      <div className="text-sm text-white/70 mb-1">ROI</div>
                      <div className="text-4xl font-black text-accent" data-testid="result-roi">
                        {results.roi.toFixed(1)}%
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <p className="text-sm text-white/60 mt-4">
                  * Projections based on industry averages. Actual results may vary based on location, 
                  competition, and operational efficiency.
                </p>

                <Card className="bg-white/10 backdrop-blur border-white/20 mt-8" data-testid="benchmarks-card">
                  <CardHeader>
                    <CardTitle className="text-white text-xl flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-accent" />
                      Industry Benchmarks
                    </CardTitle>
                    <CardDescription className="text-white/70">
                      See how your numbers compare to industry averages
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {(() => {
                      const turnsPerDay = parseFloat(inputs.turnsPerDay) || 0;
                      const profitMargin = results.monthlyRevenue > 0
                        ? (results.monthlyProfit / results.monthlyRevenue) * 100
                        : 0;
                      const monthlyExpenses = parseFloat(inputs.monthlyExpenses) || 0;
                      const utilityCostPercent = results.monthlyRevenue > 0
                        ? (monthlyExpenses * 0.4 / results.monthlyRevenue) * 100
                        : 0;

                      const getBenchmarkStatus = (value: number, low: number, high: number, inverse = false) => {
                        if (inverse) {
                          if (value <= high) return "green";
                          if (value <= high * 1.3) return "amber";
                          return "red";
                        }
                        if (value >= low && value <= high * 1.2) return "green";
                        if (value >= low * 0.7) return "amber";
                        return "red";
                      };

                      const statusColors = {
                        green: "bg-green-500/20 border-green-500/40 text-green-400",
                        amber: "bg-yellow-500/20 border-yellow-500/40 text-yellow-400",
                        red: "bg-red-500/20 border-red-500/40 text-red-400",
                      };

                      const statusLabels = {
                        green: "On Target",
                        amber: "Needs Attention",
                        red: "Below Average",
                      };

                      const benchmarks = [
                        {
                          icon: DollarSign,
                          label: "Avg Revenue/sqft",
                          benchmark: "$35 - $50/yr",
                          userValue: null as string | null,
                          status: null as string | null,
                        },
                        {
                          icon: TrendingUp,
                          label: "Avg Turns/Day",
                          benchmark: "4 - 6",
                          userValue: turnsPerDay.toFixed(1),
                          status: getBenchmarkStatus(turnsPerDay, 4, 6),
                        },
                        {
                          icon: Zap,
                          label: "Avg Utility Cost",
                          benchmark: "15 - 20% of revenue",
                          userValue: `${utilityCostPercent.toFixed(1)}% (est.)`,
                          status: getBenchmarkStatus(utilityCostPercent, 15, 20, true),
                        },
                        {
                          icon: BarChart3,
                          label: "Avg Profit Margin",
                          benchmark: "20 - 35%",
                          userValue: `${profitMargin.toFixed(1)}%`,
                          status: getBenchmarkStatus(profitMargin, 20, 35),
                        },
                      ];

                      return benchmarks.map((item, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between gap-4 p-4 rounded-lg bg-white/5 border border-white/10"
                          data-testid={`benchmark-row-${index}`}
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <item.icon className="w-5 h-5 text-accent shrink-0" />
                            <div>
                              <p className="text-white font-medium text-sm">{item.label}</p>
                              <p className="text-white/50 text-xs">Industry: {item.benchmark}</p>
                            </div>
                          </div>
                          {item.userValue && item.status ? (
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-white/80 text-sm font-mono">{item.userValue}</span>
                              <span
                                className={`text-xs px-2 py-1 rounded-md border ${statusColors[item.status as keyof typeof statusColors]}`}
                                data-testid={`benchmark-status-${index}`}
                              >
                                {statusLabels[item.status as keyof typeof statusLabels]}
                              </span>
                            </div>
                          ) : (
                            <span className="text-white/40 text-xs italic shrink-0">Enter sqft for comparison</span>
                          )}
                        </div>
                      ));
                    })()}
                  </CardContent>
                </Card>
              </div>
            )}
          </CardContent>
        </Card>
        </div>
      </div>
    </>
  );
}
