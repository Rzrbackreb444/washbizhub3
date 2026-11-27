import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { 
  CheckCircle2, XCircle, AlertTriangle, ArrowRight, ArrowLeft,
  CreditCard, Clock, DollarSign, FileText, Building2, Sparkles,
  Download, Share2, Printer, Shield, TrendingUp, Target, Award,
  ExternalLink, Phone, Mail
} from "lucide-react";

interface CheckerResult {
  eligible: boolean;
  score: number;
  tier: "excellent" | "good" | "marginal" | "alternative";
  strengths: string[];
  concerns: string[];
  recommendations: string[];
  suggestedLenders: Array<{
    name: string;
    reason: string;
    link: string;
    phone?: string;
    specialty: string;
  }>;
}

const QUESTIONS = [
  {
    id: "creditScore",
    question: "What is your personal credit score?",
    icon: CreditCard,
    helpText: "Most SBA lenders require 680+ for standard approval. Higher scores unlock better rates.",
    options: [
      { value: "720+", label: "Excellent (720+)", points: 25, insight: "Qualifies for best SBA rates" },
      { value: "680-719", label: "Good (680-719)", points: 20, insight: "Meets standard SBA requirements" },
      { value: "640-679", label: "Fair (640-679)", points: 12, insight: "May need strong collateral" },
      { value: "600-639", label: "Below Average (600-639)", points: 5, insight: "Limited SBA options" },
      { value: "below-600", label: "Below 600", points: 0, insight: "Alternative lenders recommended" },
    ]
  },
  {
    id: "downPayment",
    question: "What down payment can you provide?",
    icon: DollarSign,
    helpText: "SBA typically requires 10-20% injection. Higher down payments strengthen your application.",
    options: [
      { value: "20+", label: "20% or more", points: 25, insight: "Exceeds typical requirements" },
      { value: "15-20", label: "15-20%", points: 22, insight: "Strong equity position" },
      { value: "10-15", label: "10-15%", points: 18, insight: "Meets minimum SBA requirement" },
      { value: "5-10", label: "5-10%", points: 8, insight: "Below standard, may need partner" },
      { value: "under-5", label: "Less than 5%", points: 0, insight: "Unsecured options only" },
    ]
  },
  {
    id: "businessStage",
    question: "What is your business situation?",
    icon: Building2,
    helpText: "Acquisitions are generally easier to finance than startups due to existing cash flow.",
    options: [
      { value: "acquisition-profitable", label: "Acquiring profitable laundromat", points: 25, insight: "Ideal SBA scenario" },
      { value: "expansion", label: "Expanding existing operations", points: 25, insight: "Strong track record helps" },
      { value: "acquisition-turnaround", label: "Acquiring underperforming location", points: 18, insight: "Business plan critical" },
      { value: "startup-experience", label: "New location (industry experience)", points: 12, insight: "Experience mitigates risk" },
      { value: "startup-new", label: "New location (no experience)", points: 5, insight: "Higher scrutiny expected" },
    ]
  },
  {
    id: "documentation",
    question: "What tax documentation can you provide?",
    icon: FileText,
    helpText: "SBA lenders use tax returns to verify income and assess repayment ability.",
    options: [
      { value: "3-years", label: "3 years of personal & business returns", points: 25, insight: "Meets all requirements" },
      { value: "2-years", label: "2 years available", points: 20, insight: "Standard minimum" },
      { value: "1-year", label: "Only 1 year available", points: 8, insight: "Bank statement programs may work" },
      { value: "none", label: "No tax returns available", points: 0, insight: "Alternative lenders only" },
    ]
  },
];

const LENDER_DATABASE = {
  premium: [
    {
      name: "AAdvantage Laundry Systems",
      reason: "Nationwide equipment, financing & store design partner with Dexter Financial terms",
      link: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry",
      phone: "",
      specialty: "Equipment + Financing"
    },
    {
      name: "Live Oak Bank",
      reason: "Top SBA lender nationally, dedicated laundry industry team",
      link: "/funding/live-oak-bank",
      phone: "(888) 555-0124",
      specialty: "Industry Specialist"
    }
  ],
  standard: [
    {
      name: "AAdvantage + Dexter Financial",
      reason: "Factory-direct equipment financing with flexible terms for startups and established operators",
      link: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry",
      phone: "",
      specialty: "Equipment Financing"
    }
  ],
  alternative: [
    {
      name: "AAdvantage Working Capital",
      reason: "Operational funding solutions for existing laundromat owners through AAdvantage's lending network",
      link: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry",
      phone: "",
      specialty: "Working Capital"
    },
    {
      name: "Credibly",
      reason: "Revenue-based financing, minimal documentation, fast funding",
      link: "/funding/credibly",
      phone: "(888) 555-0127",
      specialty: "Alternative Lender"
    }
  ]
};

export function SBAReadinessChecker() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<CheckerResult | null>(null);
  const [showChecker, setShowChecker] = useState(false);

  const currentQuestion = QUESTIONS[step];
  const progress = ((step + 1) / QUESTIONS.length) * 100;

  const handleAnswer = (value: string) => {
    setAnswers(prev => ({ ...prev, [currentQuestion.id]: value }));
  };

  const calculateResult = (): CheckerResult => {
    let totalPoints = 0;
    const strengths: string[] = [];
    const concerns: string[] = [];
    const recommendations: string[] = [];

    QUESTIONS.forEach(q => {
      const answer = answers[q.id];
      const option = q.options.find(o => o.value === answer);
      if (option) {
        totalPoints += option.points;
        
        if (option.points >= 20) {
          if (q.id === "creditScore") strengths.push("Strong personal credit score exceeds lender requirements");
          if (q.id === "downPayment") strengths.push("Adequate equity injection demonstrates commitment");
          if (q.id === "businessStage") strengths.push("Business situation favorable for SBA financing");
          if (q.id === "documentation") strengths.push("Complete tax documentation ready for underwriting");
        } else if (option.points <= 12 && option.points > 0) {
          if (q.id === "creditScore") {
            concerns.push("Credit score may limit lender options");
            recommendations.push("Consider credit optimization strategies before applying, or explore lenders with flexible credit requirements");
          }
          if (q.id === "downPayment") {
            concerns.push("Down payment below preferred thresholds");
            recommendations.push("Explore seller financing to bridge equity gap, or consider bringing in a partner");
          }
          if (q.id === "businessStage") {
            concerns.push("Business situation requires additional preparation");
            recommendations.push("Develop detailed business plan with 3-year projections and contingency planning");
          }
          if (q.id === "documentation") {
            concerns.push("Limited tax documentation available");
            recommendations.push("Explore bank statement loan programs that use 12-24 months of deposits instead");
          }
        } else if (option.points === 0) {
          if (q.id === "creditScore") {
            concerns.push("Credit score below most SBA lender minimums");
            recommendations.push("Focus on credit repair (6-12 months) or use alternative lenders like AAdvantage Working Capital for flexible funding options");
          }
          if (q.id === "downPayment") {
            concerns.push("Minimal down payment significantly limits options");
            recommendations.push("Consider unsecured business loans or equipment-only financing to start");
          }
          if (q.id === "documentation") {
            concerns.push("No tax returns creates underwriting challenges");
            recommendations.push("Bank statement programs or revenue-based financing are your best path forward");
          }
        }
      }
    });

    const score = Math.round((totalPoints / 100) * 100);
    
    let tier: "excellent" | "good" | "marginal" | "alternative";
    let suggestedLenders;
    
    if (score >= 85) {
      tier = "excellent";
      suggestedLenders = [...LENDER_DATABASE.premium];
    } else if (score >= 65) {
      tier = "good";
      suggestedLenders = [LENDER_DATABASE.premium[0], ...LENDER_DATABASE.standard];
    } else if (score >= 40) {
      tier = "marginal";
      suggestedLenders = [...LENDER_DATABASE.standard, LENDER_DATABASE.alternative[0]];
    } else {
      tier = "alternative";
      suggestedLenders = [...LENDER_DATABASE.alternative];
    }

    const eligible = score >= 50;

    return { eligible, score, tier, strengths, concerns, recommendations, suggestedLenders };
  };

  const handleNext = () => {
    if (step < QUESTIONS.length - 1) {
      setStep(step + 1);
    } else {
      setResult(calculateResult());
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  const handleReset = () => {
    setStep(0);
    setAnswers({});
    setResult(null);
  };

  const handlePrint = () => window.print();

  const handleExport = () => {
    if (!result) return;
    const data = {
      generatedAt: new Date().toISOString(),
      score: result.score,
      tier: result.tier,
      eligible: result.eligible,
      answers: Object.entries(answers).map(([qId, value]) => {
        const q = QUESTIONS.find(q => q.id === qId);
        const opt = q?.options.find(o => o.value === value);
        return { question: q?.question, answer: opt?.label };
      }),
      strengths: result.strengths,
      concerns: result.concerns,
      recommendations: result.recommendations,
      suggestedLenders: result.suggestedLenders.map(l => ({ name: l.name, reason: l.reason }))
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sba-readiness-report-${result.score}.json`;
    a.click();
  };

  const getTierConfig = (tier: string) => {
    const configs = {
      excellent: { color: "text-green-600", bg: "bg-green-500", label: "Excellent SBA Candidate", icon: Award },
      good: { color: "text-blue-600", bg: "bg-blue-500", label: "Good SBA Candidate", icon: TrendingUp },
      marginal: { color: "text-[#C8A661]", bg: "bg-[#C8A661]", label: "Conditional Approval Likely", icon: Target },
      alternative: { color: "text-[#C8A661]", bg: "bg-[#C8A661]", label: "Alternative Financing Recommended", icon: Shield },
    };
    return configs[tier as keyof typeof configs] || configs.alternative;
  };

  if (!showChecker) {
    return (
      <Card className="border-2 border-[#C8A661]/30 hover-elevate cursor-pointer group" onClick={() => setShowChecker(true)}>
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-20 h-20 rounded-2xl bg-gradient-to-br from-[#C8A661]/20 to-[#C8A661]/5 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Sparkles className="w-10 h-10 text-[#C8A661]" />
          </div>
          <CardTitle className="text-xl">SBA Loan Readiness Assessment</CardTitle>
          <CardDescription className="text-base">
            Discover your SBA eligibility and get matched with the right lenders in under 2 minutes
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center pb-6">
          <div className="flex flex-wrap justify-center gap-2 mb-4">
            <Badge variant="outline" className="gap-1">
              <Clock className="w-3 h-3" />
              2 min
            </Badge>
            <Badge variant="outline" className="gap-1">
              <Shield className="w-3 h-3" />
              No credit check
            </Badge>
            <Badge variant="outline" className="gap-1">
              <Target className="w-3 h-3" />
              Lender matching
            </Badge>
          </div>
          <Button size="lg" className="bg-[#C8A661] gap-2" data-testid="button-start-sba-checker">
            <Sparkles className="w-4 h-4" />
            Check My Readiness
            <ArrowRight className="w-4 h-4" />
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (result) {
    const tierConfig = getTierConfig(result.tier);
    const TierIcon = tierConfig.icon;

    return (
      <Card className="border-2 border-[#C8A661]/30 print:shadow-none print:border-0">
        <CardHeader className="text-center pb-4 border-b bg-muted/30">
          <div className="flex justify-end gap-2 mb-4 print:hidden">
            <Button variant="outline" size="icon" onClick={handlePrint} aria-label="Print results" data-testid="button-print-results">
              <Printer className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={handleExport} aria-label="Export results" data-testid="button-export-results">
              <Download className="w-4 h-4" />
            </Button>
          </div>
          
          <div className={`mx-auto mb-4 w-24 h-24 rounded-full flex items-center justify-center ${
            result.tier === 'excellent' ? 'bg-green-500/20' :
            result.tier === 'good' ? 'bg-blue-500/20' :
            result.tier === 'marginal' ? 'bg-[#C8A661]/20' :
            'bg-[#C8A661]/20'
          }`}>
            <TierIcon className={`w-12 h-12 ${tierConfig.color}`} />
          </div>
          
          <Badge className={`${tierConfig.bg} text-white text-sm px-4 py-1 mb-2`}>
            {tierConfig.label}
          </Badge>
          
          <CardTitle className="text-2xl mt-2">
            {result.eligible ? "You're Ready for SBA Financing!" : "Let's Find Your Best Path Forward"}
          </CardTitle>
          
          <div className="flex items-center justify-center gap-4 mt-4">
            <div className="text-center">
              <p className="text-4xl font-bold" style={{ color: tierConfig.color.replace('text-', '').includes('green') ? '#16a34a' : 
                tierConfig.color.includes('blue') ? '#2563eb' : 
                tierConfig.color.includes('[#C8A661]') ? '#C8A661' : '#C8A661' }}>
                {result.score}
              </p>
              <p className="text-sm text-muted-foreground">Readiness Score</p>
            </div>
            <Separator orientation="vertical" className="h-12" />
            <div className="text-center">
              <p className="text-4xl font-bold text-foreground">{result.suggestedLenders.length}</p>
              <p className="text-sm text-muted-foreground">Matched Lenders</p>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6 pt-6">
          <div className="grid gap-4 md:grid-cols-2">
            {result.strengths.length > 0 && (
              <div className="p-4 rounded-lg border bg-green-500/5 border-green-500/20" data-testid="section-strengths">
                  <h4 className="font-semibold text-green-700 dark:text-green-400 mb-3 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" /> 
                    Your Strengths
                  </h4>
                  <ul className="space-y-2">
                    {result.strengths.map((s, i) => (
                      <li key={i} className="text-sm flex items-start gap-2">
                        <span className="text-green-500 mt-1 flex-shrink-0">✓</span> 
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
              </div>
            )}

            {result.concerns.length > 0 && (
              <div className="p-4 rounded-lg border bg-[#C8A661]/5 border-[#C8A661]/20" data-testid="section-concerns">
                  <h4 className="font-semibold text-[#C8A661] dark:text-[#C8A661] mb-3 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" /> 
                    Areas to Address
                  </h4>
                  <ul className="space-y-2">
                    {result.concerns.map((c, i) => (
                      <li key={i} className="text-sm flex items-start gap-2">
                        <span className="text-[#C8A661] mt-1 flex-shrink-0">!</span> 
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
              </div>
            )}
          </div>

          {result.recommendations.length > 0 && (
            <div className="p-4 rounded-lg border bg-blue-500/5 border-blue-500/20" data-testid="section-recommendations">
                <h4 className="font-semibold text-blue-700 dark:text-blue-400 mb-3 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Expert Recommendations
                </h4>
                <ul className="space-y-2">
                  {result.recommendations.map((r, i) => (
                    <li key={i} className="text-sm flex items-start gap-2">
                      <ArrowRight className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
            </div>
          )}

          <div>
            <h4 className="font-semibold mb-4 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#C8A661]" />
              Recommended Lenders for Your Profile
            </h4>
            <div className="grid gap-3">
              {result.suggestedLenders.map((lender, i) => (
                <div key={i} className="p-4 rounded-lg border hover-elevate" data-testid={`lender-card-${i}`}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-lg font-bold text-[#C8A661]">{lender.name}</p>
                          <Badge variant="outline" className="text-xs">{lender.specialty}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{lender.reason}</p>
                        {lender.phone && (
                          <div className="flex items-center gap-4 text-sm">
                            <span className="flex items-center gap-1 text-muted-foreground">
                              <Phone className="w-3 h-3" />
                              {lender.phone}
                            </span>
                          </div>
                        )}
                      </div>
                      <Button asChild size="sm" className="bg-[#C8A661] gap-1" data-testid="button-view-lender">
                        <a href={lender.link}>
                          View
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </Button>
                    </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t print:hidden">
            <Button variant="outline" onClick={handleReset} className="gap-2" data-testid="button-retake-checker">
              <ArrowLeft className="w-4 h-4" />
              Retake Assessment
            </Button>
            <div className="flex-1" />
            <Button asChild className="bg-[#C8A661] gap-2" data-testid="button-apply-now">
              <a href="/funding-wizard">
                Start Application
                <ArrowRight className="w-4 h-4" />
              </a>
            </Button>
          </div>
        </CardContent>

        <CardFooter className="border-t bg-muted/30 py-3">
          <p className="text-xs text-muted-foreground leading-relaxed">
            <strong>Disclaimer:</strong> This assessment provides general guidance based on typical SBA lender requirements. 
            Actual eligibility depends on complete underwriting review. Results do not guarantee loan approval. 
            Lender recommendations are based on published criteria and may change. 
            Consult directly with lenders for accurate pre-qualification.
          </p>
        </CardFooter>
      </Card>
    );
  }

  const selectedOption = currentQuestion.options.find(o => o.value === answers[currentQuestion.id]);

  return (
    <Card className="border-2 border-[#C8A661]/30">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center justify-between mb-3">
          <Badge variant="outline" className="gap-1">
            <FileText className="w-3 h-3" />
            Question {step + 1} of {QUESTIONS.length}
          </Badge>
          <span className="text-sm font-medium">{Math.round(progress)}% complete</span>
        </div>
        <Progress value={progress} className="h-2" />
      </CardHeader>
      
      <CardContent className="space-y-6 pt-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-xl bg-[#C8A661]/20 flex items-center justify-center flex-shrink-0">
            <currentQuestion.icon className="w-7 h-7 text-[#C8A661]" />
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-1">{currentQuestion.question}</h3>
            <p className="text-sm text-muted-foreground">{currentQuestion.helpText}</p>
          </div>
        </div>

        <RadioGroup
          value={answers[currentQuestion.id] || ""}
          onValueChange={handleAnswer}
          className="space-y-3"
        >
          {currentQuestion.options.map(option => (
            <label
              key={option.value}
              className={`flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-all ${
                answers[currentQuestion.id] === option.value
                  ? 'border-[#C8A661] bg-[#C8A661]/10 ring-1 ring-[#C8A661]'
                  : 'hover-elevate'
              }`}
            >
              <RadioGroupItem 
                value={option.value} 
                id={option.value}
                data-testid={`radio-${currentQuestion.id}-${option.value}`}
              />
              <div className="flex-1">
                <p className="font-medium">{option.label}</p>
                <p className="text-sm text-muted-foreground">{option.insight}</p>
              </div>
              {option.points >= 20 && (
                <Badge className="bg-green-500/20 text-green-700 dark:text-green-400">Strong</Badge>
              )}
            </label>
          ))}
        </RadioGroup>

        {selectedOption && (
          <div className="p-4 rounded-lg border border-dashed bg-muted/50" data-testid="insight-box">
              <p className="text-sm flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                <span><strong>Selection insight:</strong> {selectedOption.insight}</span>
              </p>
          </div>
        )}

        <div className="flex justify-between pt-4 border-t">
          <Button 
            variant="outline" 
            onClick={handleBack} 
            disabled={step === 0}
            className="gap-2"
            data-testid="button-checker-back"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Button 
            onClick={handleNext}
            disabled={!answers[currentQuestion.id]}
            className="bg-[#C8A661] gap-2"
            data-testid="button-checker-next"
          >
            {step === QUESTIONS.length - 1 ? "See My Results" : "Continue"}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
