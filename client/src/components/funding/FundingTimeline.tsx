import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { 
  FileText, Search, CheckCircle2, DollarSign, Building2, 
  Zap, Clock, ArrowRight, Download, Printer, Calendar,
  AlertCircle, TrendingUp, Shield, Target, Award
} from "lucide-react";

interface TimelineStep {
  day: string;
  dayRange: [number, number];
  title: string;
  description: string;
  icon: typeof FileText;
  tasks: string[];
  tips?: string;
}

const SBA_TIMELINE: TimelineStep[] = [
  {
    day: "Days 1-2",
    dayRange: [1, 2],
    title: "Application Submission",
    description: "Complete lender application and submit initial documentation package",
    icon: FileText,
    tasks: [
      "Submit online or in-person application",
      "Upload tax returns and bank statements",
      "Provide business plan and use of funds",
      "Sign authorization forms"
    ],
    tips: "Have all documents ready before starting to avoid delays"
  },
  {
    day: "Days 3-7",
    dayRange: [3, 7],
    title: "Initial Review & Pre-Qualification",
    description: "Lender reviews application completeness and performs preliminary credit analysis",
    icon: Search,
    tasks: [
      "Lender reviews documentation completeness",
      "Credit report pulled and analyzed",
      "Initial eligibility determination",
      "Request for additional information (if needed)"
    ],
    tips: "Respond to lender requests within 24 hours to keep on track"
  },
  {
    day: "Days 8-21",
    dayRange: [8, 21],
    title: "Underwriting & Analysis",
    description: "Detailed financial analysis, collateral evaluation, and risk assessment",
    icon: Shield,
    tasks: [
      "Full financial analysis and cash flow review",
      "Business valuation (if applicable)",
      "Collateral appraisal ordered",
      "Background and reference checks",
      "Site visit or inspection (for larger loans)"
    ],
    tips: "This is the longest phase - stay patient but available for questions"
  },
  {
    day: "Days 22-30",
    dayRange: [22, 30],
    title: "SBA Authorization",
    description: "Lender submits to SBA for final review and authorization",
    icon: Building2,
    tasks: [
      "Lender packages loan for SBA submission",
      "SBA reviews for program compliance",
      "Authorization number issued",
      "Conditions list provided (if any)"
    ],
    tips: "SBA-preferred lenders can self-authorize loans under $500K"
  },
  {
    day: "Days 31-45",
    dayRange: [31, 45],
    title: "Closing & Funding",
    description: "Final documents prepared, signed, and funds disbursed",
    icon: DollarSign,
    tasks: [
      "Title work and lien searches completed",
      "Loan documents prepared",
      "Closing meeting scheduled",
      "Documents signed and funds wired"
    ],
    tips: "Have certified funds ready for any required cash injection at closing"
  },
];

const CONVENTIONAL_TIMELINE: TimelineStep[] = [
  {
    day: "Day 1",
    dayRange: [1, 1],
    title: "Application",
    description: "Submit application with basic financial information",
    icon: FileText,
    tasks: [
      "Complete loan application",
      "Submit personal financial statement",
      "Authorize credit check"
    ]
  },
  {
    day: "Days 2-5",
    dayRange: [2, 5],
    title: "Document Collection",
    description: "Provide complete financial documentation package",
    icon: Search,
    tasks: [
      "Upload tax returns (2 years)",
      "Provide bank statements (3-6 months)",
      "Submit business financials if applicable",
      "Provide purchase agreement or business plan"
    ]
  },
  {
    day: "Days 6-14",
    dayRange: [6, 14],
    title: "Underwriting & Decision",
    description: "Lender analyzes your application and makes credit decision",
    icon: Shield,
    tasks: [
      "Financial analysis and ratio calculations",
      "Collateral evaluation",
      "Credit committee review",
      "Approval or counter-offer issued"
    ]
  },
  {
    day: "Days 15-21",
    dayRange: [15, 21],
    title: "Closing & Funding",
    description: "Documentation prepared and funds disbursed",
    icon: DollarSign,
    tasks: [
      "Loan documents prepared",
      "Final verification of conditions",
      "Closing and signing",
      "Funds disbursed"
    ]
  },
];

const FAST_TIMELINE: TimelineStep[] = [
  {
    day: "Day 1",
    dayRange: [1, 1],
    title: "Quick Application",
    description: "Simple online application takes just 10-15 minutes",
    icon: Zap,
    tasks: [
      "Complete brief online application",
      "Basic business information provided",
      "Revenue and time in business verified"
    ],
    tips: "Most applications can be completed on mobile"
  },
  {
    day: "Days 1-2",
    dayRange: [1, 2],
    title: "Bank Statement Review",
    description: "Lender analyzes cash flow from bank deposits",
    icon: Search,
    tasks: [
      "Upload 3 months bank statements",
      "Automated analysis of deposits and cash flow",
      "Credit score verification"
    ]
  },
  {
    day: "Days 2-3",
    dayRange: [2, 3],
    title: "Approval Decision",
    description: "Receive approval with terms and conditions",
    icon: CheckCircle2,
    tasks: [
      "Automated underwriting decision",
      "Offer terms presented",
      "Accept and e-sign agreement"
    ]
  },
  {
    day: "Days 3-5",
    dayRange: [3, 5],
    title: "Funding",
    description: "Funds deposited directly to your account",
    icon: DollarSign,
    tasks: [
      "Final verification",
      "ACH setup confirmed",
      "Funds deposited (often same-day or next-day)"
    ],
    tips: "Some lenders offer same-day funding for approved applications"
  },
];

interface TimelineConfig {
  steps: TimelineStep[];
  totalDays: string;
  color: string;
  icon: typeof Building2;
  bestFor: string[];
  considerations: string[];
}

const TIMELINE_CONFIGS: Record<string, TimelineConfig> = {
  sba: {
    steps: SBA_TIMELINE,
    totalDays: "30-45 days",
    color: "blue",
    icon: Building2,
    bestFor: [
      "Acquisitions over $150K",
      "Long-term (10-25 year) financing",
      "Borrowers with strong credit (680+)",
      "Real estate-backed loans"
    ],
    considerations: [
      "Requires substantial documentation",
      "10-20% equity injection required",
      "Personal guarantee typically required"
    ]
  },
  conventional: {
    steps: CONVENTIONAL_TIMELINE,
    totalDays: "14-21 days",
    color: "purple",
    icon: DollarSign,
    bestFor: [
      "Existing bank relationships",
      "Mid-size loans ($100K-$500K)",
      "Borrowers wanting faster close than SBA",
      "Those with significant collateral"
    ],
    considerations: [
      "Higher rates than SBA (1-3% more)",
      "Shorter terms (5-10 years typical)",
      "May require more collateral"
    ]
  },
  fast: {
    steps: FAST_TIMELINE,
    totalDays: "3-5 days",
    color: "gold",
    icon: Zap,
    bestFor: [
      "Urgent equipment purchases",
      "Working capital needs",
      "Bridge financing while waiting for SBA",
      "Borrowers with limited documentation"
    ],
    considerations: [
      "Highest rates (15-30% or more)",
      "Short terms (6 months to 3 years)",
      "Daily or weekly payment structures common"
    ]
  }
};

function TimelineView({ config }: { config: TimelineConfig }) {
  const totalDayCount = config.steps[config.steps.length - 1].dayRange[1];
  
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="outline" className="gap-1 text-sm px-3 py-1">
          <Clock className="w-4 h-4" />
          Typical Timeline: {config.totalDays}
        </Badge>
        <Badge variant="outline" className="gap-1 text-sm px-3 py-1">
          <Calendar className="w-4 h-4" />
          {config.steps.length} Phases
        </Badge>
      </div>
      
      <div className="relative">
        {config.steps.map((step, index) => {
          const progressPercent = (step.dayRange[1] / totalDayCount) * 100;
          
          return (
            <div key={index} className="flex gap-4 pb-6 last:pb-0">
              <div className="flex flex-col items-center">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  config.color === 'blue' ? 'bg-blue-500/20 text-blue-500' :
                  config.color === 'purple' ? 'bg-purple-500/20 text-purple-500' :
                  'bg-[#C8A661]/20 text-[#C8A661]'
                }`}>
                  <step.icon className="w-6 h-6" />
                </div>
                {index < config.steps.length - 1 && (
                  <div className={`w-0.5 flex-1 mt-2 ${
                    config.color === 'blue' ? 'bg-blue-500/30' :
                    config.color === 'purple' ? 'bg-purple-500/30' :
                    'bg-[#C8A661]/30'
                  }`} />
                )}
              </div>
              
              <div className="flex-1 pb-2">
                <div className="p-4 rounded-lg border hover-elevate" data-testid={`timeline-step-${index}`}>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Badge variant="outline" className="font-mono text-xs">
                        {step.day}
                      </Badge>
                      <h4 className="font-semibold text-lg">{step.title}</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{step.description}</p>
                    
                    <div className="space-y-1">
                      {step.tasks.map((task, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                          <span>{task}</span>
                        </div>
                      ))}
                    </div>
                    
                    {step.tips && (
                      <div className="mt-3 p-2 bg-[#C8A661]/10 rounded-lg">
                        <p className="text-xs text-[#C8A661] flex items-start gap-1">
                          <TrendingUp className="w-3 h-3 mt-0.5 flex-shrink-0" />
                          <span><strong>Pro Tip:</strong> {step.tips}</span>
                        </p>
                      </div>
                    )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Separator />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="p-4 rounded-lg border bg-green-500/5 border-green-500/20" data-testid="section-best-for">
            <h4 className="font-semibold mb-3 flex items-center gap-2 text-green-700 dark:text-green-400">
              <Award className="w-5 h-5" />
              Best For
            </h4>
            <ul className="space-y-2">
              {config.bestFor.map((item, i) => (
                <li key={i} className="text-sm flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
        </div>

        <div className="p-4 rounded-lg border bg-[#C8A661]/5 border-[#C8A661]/20" data-testid="section-considerations">
            <h4 className="font-semibold mb-3 flex items-center gap-2 text-[#C8A661] dark:text-[#C8A661]">
              <AlertCircle className="w-5 h-5" />
              Key Considerations
            </h4>
            <ul className="space-y-2">
              {config.considerations.map((item, i) => (
                <li key={i} className="text-sm flex items-start gap-2">
                  <Target className="w-4 h-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
        </div>
      </div>
    </div>
  );
}

export function FundingTimeline() {
  const handlePrint = () => window.print();

  return (
    <Card className="print:shadow-none print:border-0">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Calendar className="w-5 h-5 text-primary" />
              Funding Timeline Guide
            </CardTitle>
            <CardDescription className="mt-1">
              Understand what to expect from application to funding for each loan type
            </CardDescription>
          </div>
          <Button variant="outline" size="icon" onClick={handlePrint} aria-label="Print timeline" className="print:hidden">
            <Printer className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="pt-6">
        <Tabs defaultValue="sba" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="sba" className="gap-2" data-testid="tab-timeline-sba">
              <Building2 className="w-4 h-4" />
              <span className="hidden sm:inline">SBA Loan</span>
              <span className="sm:hidden">SBA</span>
            </TabsTrigger>
            <TabsTrigger value="conventional" className="gap-2" data-testid="tab-timeline-conventional">
              <DollarSign className="w-4 h-4" />
              <span className="hidden sm:inline">Conventional</span>
              <span className="sm:hidden">Conv.</span>
            </TabsTrigger>
            <TabsTrigger value="fast" className="gap-2" data-testid="tab-timeline-fast">
              <Zap className="w-4 h-4" />
              <span className="hidden sm:inline">Fast/Alternative</span>
              <span className="sm:hidden">Fast</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="sba">
            <TimelineView config={TIMELINE_CONFIGS.sba} />
          </TabsContent>
          
          <TabsContent value="conventional">
            <TimelineView config={TIMELINE_CONFIGS.conventional} />
          </TabsContent>
          
          <TabsContent value="fast">
            <TimelineView config={TIMELINE_CONFIGS.fast} />
          </TabsContent>
        </Tabs>

        <div className="mt-6 p-4 rounded-lg border bg-[#C8A661]/10 border-[#C8A661]/30" data-testid="section-expert-tips">
            <h4 className="font-semibold mb-3 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#C8A661]" />
              Expert Tips to Accelerate Your Funding
            </h4>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex items-start gap-2 text-sm">
                <ArrowRight className="w-4 h-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                <span>Have all documents organized and ready before applying</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <ArrowRight className="w-4 h-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                <span>Respond to lender requests within 24 hours</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <ArrowRight className="w-4 h-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                <span>Use WashBizHub's pre-vetted lenders for faster processing</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <ArrowRight className="w-4 h-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                <span>Get pre-qualified before making offers on businesses</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <ArrowRight className="w-4 h-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                <span>Work with a CPA to ensure clean financials</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <ArrowRight className="w-4 h-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                <span>Consider multiple lender applications simultaneously</span>
              </div>
            </div>
        </div>

        <div className="flex justify-center mt-6 print:hidden">
          <Button asChild size="lg" className="bg-[#C8A661] gap-2" data-testid="button-get-started-funding">
            <a href="/funding-wizard" data-testid="link-start-funding">
              Get Started with Funding
              <ArrowRight className="w-4 h-4" />
            </a>
          </Button>
        </div>
      </CardContent>

      <CardFooter className="border-t bg-muted/30 py-3">
        <p className="text-xs text-muted-foreground leading-relaxed">
          <strong>Disclaimer:</strong> Timelines are estimates based on typical lender processes and may vary significantly based on 
          application complexity, lender capacity, and borrower responsiveness. SBA timelines assume preferred lender processing. 
          Actual funding times depend on complete documentation, property appraisals, and closing conditions. 
          Contact lenders directly for current processing estimates.
        </p>
      </CardFooter>
    </Card>
  );
}
