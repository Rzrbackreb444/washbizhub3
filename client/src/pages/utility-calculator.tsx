import { PremiumCalculatorEngine, PremiumCalculatorConfig } from "@/components/PremiumCalculatorEngine";
import { CalculatorProGate } from "@/components/CalculatorProGate";
import { SEO } from "@/components/SEO";
import { Breadcrumb } from "@/components/Breadcrumb";
import { CalculatorDisclaimer } from "@/components/LegalDisclaimer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EcosystemCTA } from "@/components/EcosystemCTA";
import { WASHBIZHUB_SEO_DEFAULTS } from "@/lib/design-system";
import { Zap, Droplets, Flame, TrendingDown, AlertTriangle, CheckCircle } from "lucide-react";

const utilityCalculatorConfig: PremiumCalculatorConfig = {
  id: 'utility-calculator',
  name: 'Utility Cost Calculator',
  description: 'Calculate your laundromat utility costs per load, track monthly and annual expenses, and benchmark your UPG (Utilities as % of Gross). Industry target: 15-18% optimal, 18-24% acceptable, >24% red flag.',
  category: 'Operations & Efficiency',
  inputs: [
    {
      name: 'electricRate',
      label: 'Electric Rate ($/kWh)',
      type: 'slider',
      defaultValue: 0.12,
      min: 0.05,
      max: 0.35,
      step: 0.01,
      prefix: '$',
      tooltip: 'Your local electric rate per kilowatt-hour. US average is $0.10-0.15/kWh.',
      formatDisplay: (v) => `$${v.toFixed(2)}/kWh`
    },
    {
      name: 'waterRate',
      label: 'Water Rate ($/1000 gal)',
      type: 'slider',
      defaultValue: 4.50,
      min: 2.00,
      max: 12.00,
      step: 0.25,
      prefix: '$',
      tooltip: 'Your local water rate per 1000 gallons. US average is $3.50-6.00/1000 gal.',
      formatDisplay: (v) => `$${v.toFixed(2)}/1K gal`
    },
    {
      name: 'gasRate',
      label: 'Gas Rate ($/therm)',
      type: 'slider',
      defaultValue: 1.20,
      min: 0.50,
      max: 2.50,
      step: 0.05,
      prefix: '$',
      tooltip: 'Your local natural gas rate per therm. US average is $0.80-1.50/therm.',
      formatDisplay: (v) => `$${v.toFixed(2)}/therm`
    },
    {
      name: 'numMachines',
      label: 'Number of Machines',
      type: 'slider',
      defaultValue: 30,
      min: 10,
      max: 100,
      step: 1,
      tooltip: 'Total number of washers and dryers in your laundromat.',
      formatDisplay: (v) => `${v} machines`
    },
    {
      name: 'loadsPerDay',
      label: 'Loads Per Day (TPD)',
      type: 'slider',
      defaultValue: 50,
      min: 20,
      max: 200,
      step: 5,
      tooltip: 'Average number of wash/dry cycles per day across all machines.',
      formatDisplay: (v) => `${v} loads/day`
    },
    {
      name: 'monthlyGrossRevenue',
      label: 'Monthly Gross Revenue',
      type: 'slider',
      defaultValue: 15000,
      min: 5000,
      max: 100000,
      step: 1000,
      prefix: '$',
      tooltip: 'Your total monthly gross revenue for UPG calculation.',
      formatDisplay: (v) => `$${v.toLocaleString()}`
    }
  ],
  outputs: [
    {
      name: 'costPerLoad',
      label: 'Cost Per Load',
      format: 'currency',
      decimals: 3,
      description: 'Combined utility cost for one complete wash + dry cycle'
    },
    {
      name: 'electricCostPerLoad',
      label: 'Electric per Load',
      format: 'currency',
      decimals: 3,
      description: 'Electric portion of each load'
    },
    {
      name: 'waterCostPerLoad',
      label: 'Water per Load',
      format: 'currency',
      decimals: 3,
      description: 'Water portion of each load'
    },
    {
      name: 'gasCostPerLoad',
      label: 'Gas per Load',
      format: 'currency',
      decimals: 3,
      description: 'Gas portion of each load (dryer)'
    },
    {
      name: 'dailyUtilityCost',
      label: 'Daily Utility Cost',
      format: 'currency',
      decimals: 2,
      description: 'Total daily utility expense'
    },
    {
      name: 'monthlyUtilityCost',
      label: 'Monthly Utility Cost',
      format: 'currency',
      decimals: 0,
      highlight: true,
      description: 'Total monthly utility expense'
    },
    {
      name: 'annualUtilityCost',
      label: 'Annual Utility Cost',
      format: 'currency',
      decimals: 0,
      description: 'Projected yearly utility expense'
    },
    {
      name: 'monthlyElectric',
      label: 'Monthly Electric',
      format: 'currency',
      decimals: 0,
      description: 'Monthly electric bill estimate'
    },
    {
      name: 'monthlyWater',
      label: 'Monthly Water',
      format: 'currency',
      decimals: 0,
      description: 'Monthly water bill estimate'
    },
    {
      name: 'monthlyGas',
      label: 'Monthly Gas',
      format: 'currency',
      decimals: 0,
      description: 'Monthly gas bill estimate'
    },
    {
      name: 'upg',
      label: 'UPG (Utilities % of Gross)',
      format: 'percentage',
      decimals: 1,
      highlight: true,
      description: 'Industry benchmark: 15-18% optimal, 18-24% acceptable, >24% red flag'
    }
  ],
  formulas: {
    electricCostPerLoad: '(0.25 * electricRate) + (0.05 * electricRate)',
    waterCostPerLoad: '(32 / 1000) * waterRate',
    gasCostPerLoad: '0.12 * gasRate',
    costPerLoad: 'electricCostPerLoad + waterCostPerLoad + gasCostPerLoad',
    dailyUtilityCost: 'costPerLoad * loadsPerDay',
    monthlyUtilityCost: 'dailyUtilityCost * 30',
    annualUtilityCost: 'monthlyUtilityCost * 12',
    monthlyElectric: '((0.25 * electricRate) + (0.05 * electricRate)) * loadsPerDay * 30',
    monthlyWater: '((32 / 1000) * waterRate) * loadsPerDay * 30',
    monthlyGas: '(0.12 * gasRate) * loadsPerDay * 30',
    upg: 'monthlyGrossRevenue > 0 ? (monthlyUtilityCost / monthlyGrossRevenue) * 100 : 0'
  },
  charts: [
    {
      type: 'pie',
      title: 'Utility Cost Breakdown',
      dataKeys: ['monthlyElectric', 'monthlyWater', 'monthlyGas'],
      labels: ['Electric', 'Water', 'Gas'],
      colors: ['#C8A661', '#0A1628', '#1a3a5c']
    }
  ],
  comparisonOutputs: ['monthlyElectric', 'monthlyWater', 'monthlyGas'],
  tips: [
    'Industry benchmark for UPG (Utilities as % of Gross): 15-18% is optimal, 18-24% is acceptable, above 24% is a red flag requiring immediate attention.',
    'LED lighting can reduce lighting costs by 40-60% compared to traditional bulbs.',
    'Low-flow fixtures and ozone systems can reduce water usage by 20-50%.',
    'High-efficiency dryers can save 15-25% on gas costs compared to older models.',
    'Consider solar panels for 50-80% reduction in electric costs over time.',
    'Fix water leaks immediately - even small leaks waste 10-15% of water usage.',
    'Programmable thermostats for HVAC can reduce heating/cooling costs by 10-20%.',
    'Monitor utility bills monthly to catch rate increases or unusual spikes early.',
    'Negotiate commercial rates with utility providers - many offer discounts for high-volume users.',
    'Train staff to turn off equipment and lights during low-traffic hours.'
  ],
  premiumFeatures: {
    pdfExport: true,
    emailResults: true,
    sheetsExport: true,
    advancedCharts: true
  }
};

function UPGBenchmarkCard({ upg }: { upg: number }) {
  const getStatus = () => {
    if (upg <= 15) return { status: 'excellent', color: 'text-emerald-600', bg: 'bg-emerald-500/20', label: 'Excellent' };
    if (upg <= 18) return { status: 'good', color: 'text-green-600', bg: 'bg-green-500/20', label: 'Good' };
    if (upg <= 24) return { status: 'average', color: 'text-[#C8A661]', bg: 'bg-[#C8A661]/20', label: 'Acceptable' };
    return { status: 'needs-work', color: 'text-red-600', bg: 'bg-red-500/20', label: 'High — Investigate' };
  };

  const { color, bg, label } = getStatus();

  return (
    <Card className="bg-card border shadow-sm overflow-hidden" data-testid="card-upg-benchmark">
      <div className="h-1 bg-[#C8A661]" />
      <CardHeader className="pb-2">
        <CardTitle className="text-lg text-foreground flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
            <TrendingDown className="w-5 h-5 text-[#C8A661]" />
          </div>
          Industry UPG Benchmarks
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className={`px-3 py-1 rounded-full ${bg}`}>
              <span className={`text-sm font-medium ${color}`}>{label}</span>
            </div>
            <span className="text-muted-foreground text-sm">
              Your UPG: <span className="text-[#C8A661] font-semibold">{upg.toFixed(1)}%</span>
            </span>
          </div>
          
          <div className="h-3 bg-muted/50 rounded-full overflow-hidden relative">
            <div className="absolute inset-0 flex">
              <div className="w-[15%] bg-emerald-500/40 h-full" />
              <div className="w-[3%] bg-green-500/40 h-full" />
              <div className="w-[4%] bg-[#C8A661]/40 h-full" />
              <div className="flex-1 bg-red-500/30 h-full" />
            </div>
            <div 
              className="absolute top-0 h-full w-1 bg-[#0A1628] shadow-lg"
              style={{ left: `${Math.min(upg, 30)}%` }}
            />
          </div>
          
          <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <CheckCircle className="w-3 h-3 text-emerald-600" />
              &lt;15% Excellent
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle className="w-3 h-3 text-green-600" />
              15-18% Good
            </span>
            <span className="flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-[#C8A661]" />
              18-24% Acceptable
            </span>
            <span className="flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-red-600" />
              &gt;24% Red Flag
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function UtilityBreakdownIcons() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 mb-8">
      <Card className="bg-card border shadow-sm overflow-hidden" data-testid="card-electric">
        <div className="h-1 bg-[#C8A661]" />
        <CardContent className="pt-6 pb-6 text-center">
          <div className="h-14 w-14 rounded-lg bg-[#0A1628] flex items-center justify-center mx-auto mb-3">
            <Zap className="w-7 h-7 text-[#C8A661]" />
          </div>
          <h3 className="text-foreground font-semibold text-lg">Electric</h3>
          <p className="text-muted-foreground text-sm mt-1">Washers, dryers, lighting, HVAC</p>
        </CardContent>
      </Card>
      <Card className="bg-card border shadow-sm overflow-hidden" data-testid="card-water">
        <div className="h-1 bg-[#C8A661]" />
        <CardContent className="pt-6 pb-6 text-center">
          <div className="h-14 w-14 rounded-lg bg-[#0A1628] flex items-center justify-center mx-auto mb-3">
            <Droplets className="w-7 h-7 text-[#C8A661]" />
          </div>
          <h3 className="text-foreground font-semibold text-lg">Water</h3>
          <p className="text-muted-foreground text-sm mt-1">Wash cycles, restrooms, cleaning</p>
        </CardContent>
      </Card>
      <Card className="bg-card border shadow-sm overflow-hidden" data-testid="card-gas">
        <div className="h-1 bg-[#C8A661]" />
        <CardContent className="pt-6 pb-6 text-center">
          <div className="h-14 w-14 rounded-lg bg-[#0A1628] flex items-center justify-center mx-auto mb-3">
            <Flame className="w-7 h-7 text-[#C8A661]" />
          </div>
          <h3 className="text-foreground font-semibold text-lg">Gas</h3>
          <p className="text-muted-foreground text-sm mt-1">Dryers, water heating</p>
        </CardContent>
      </Card>
    </div>
  );
}

function UtilityCalculatorInner() {
  return (
    <>
        <SEO
          title="Utility Cost Calculator — Cost Per Load & UPG Tracker"
          description="Calculate utility costs per load and track your UPG (Utilities as % of Gross). Water, gas, electric, and sewer cost breakdowns."
          canonicalUrl="/utility-calculator"
          keywords={[
            "laundromat utility costs",
            "utility cost per load calculator",
            "UPG tracker",
            "laundromat operating expenses",
            "laundry business utilities",
            "water cost per load",
            "electric cost laundromat",
            "gas dryer costs",
            "utilities percentage gross revenue",
            "laundromat efficiency"
          ]}
          breadcrumbs={[
            { name: "Home", url: "/" },
            { name: "Calculators", url: "/calculators" },
            { name: "Utility Calculator", url: "/utility-calculator" }
          ]}
          author={WASHBIZHUB_SEO_DEFAULTS.author}
          faqs={[
            {
              question: "What is UPG (Utilities as % of Gross)?",
              answer: "UPG measures your total utility costs (electric, water, gas) as a percentage of gross revenue. The industry benchmark: 15-18% is optimal, 18-24% is acceptable, above 24% is a red flag that requires immediate attention and efficiency improvements."
            },
            {
              question: "What is a good cost per wash load?",
              answer: "Industry benchmarks show excellent performance at $0.25 or less, good at $0.45 or less, and average up to $0.70. Above $0.70 per wash load suggests room for efficiency improvements."
            },
            {
              question: "How can I reduce my laundromat utility costs?",
              answer: "Key strategies include: switching to LED lighting (40-60% savings), installing low-flow fixtures (20-30% water savings), upgrading to high-efficiency dryers (15-25% gas savings), and implementing ozone systems (30-50% hot water reduction)."
            },
            {
              question: "How do I calculate my cost per customer turn?",
              answer: "Cost per turn = Cost per wash load (water + electric) + Cost per dry load (gas + electric). This typically ranges from $0.40 (excellent) to $1.20+ (needs improvement)."
            }
          ]}
        />

        <div className="min-h-screen bg-background">
          <div className="bg-muted/30 border-b">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3">
              <Breadcrumb items={[
                { name: "Calculators", url: "/calculators" },
                { name: "Utility Calculator", url: "/utility-calculator" }
              ]} />
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <div className="mb-8 text-center">
              <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30" data-testid="badge-pain-point">
                <Zap className="w-3 h-3 mr-1" />
                #1 Industry Pain Point - 88% of Operators
              </Badge>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
                Utility Cost Calculator
              </h1>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Calculate your utility costs per load and track your UPG (Utilities as % of Gross) against industry benchmarks.
              </p>
            </div>

            <UtilityBreakdownIcons />
          </div>

          <div className="bg-muted/30 py-8 md:py-12">
            <PremiumCalculatorEngine config={utilityCalculatorConfig} />
          </div>
          
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12">
            <UPGBenchmarkCard upg={18.5} />
          </div>
          
          <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-12">
            <CalculatorDisclaimer />
          </div>
        </div>
        <EcosystemCTA context="calculator" title="Related Laundromat Tools" subtitle="Score locations, analyze deals, get equipment quotes, and more — all free." />
    </>
  );
}

export default function UtilityCalculator() {
  return (
    <CalculatorProGate
      calculatorName="Utility Cost Optimizer"
      description="Model gas, water, and electric costs across machine mix scenarios. Track cost-per-load and UPG."
      featureSlug="utility"
    >
      <UtilityCalculatorInner />
    </CalculatorProGate>
  );
}
