import { Link } from "wouter";
import { Lock, Crown, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { usePremiumGating } from "@/hooks/usePremiumGating";
import { trackEvent } from "@/lib/user-journey";
import { useEffect, useRef } from "react";

interface CalculatorProGateProps {
  calculatorName: string;
  description: string;
  featureSlug: string;
  outcomes?: string[];
  children: React.ReactNode;
}

const DEFAULT_OUTCOMES = [
  "All 80+ specialty calculators",
  "Unlimited CLEANBI scoring",
  "Hood Reports for any ZIP",
  "Deal Alerts on your buy box",
];

export function CalculatorProGate({
  calculatorName,
  description,
  featureSlug,
  outcomes = DEFAULT_OUTCOMES,
  children,
}: CalculatorProGateProps) {
  const { isPremium, isLoading } = usePremiumGating();
  const tracked = useRef(false);

  useEffect(() => {
    if (!isLoading && !isPremium && !tracked.current) {
      trackEvent("calculator_pro_gate_shown", "engagement", undefined, { calculator: featureSlug });
      tracked.current = true;
    }
  }, [isLoading, isPremium, featureSlug]);

  if (isLoading) {
    return (
      <div className="min-h-[400px] bg-muted/30 animate-pulse rounded-lg" data-testid="gate-loading" />
    );
  }

  if (isPremium) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-background py-12" data-testid={`pro-gate-${featureSlug}`}>
      <div className="max-w-3xl mx-auto px-4">
        <div className="text-center mb-8">
          <Badge className="mb-4 bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20">
            <Crown className="w-3 h-3 mr-1.5" />
            Pro Calculator
          </Badge>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
            {calculatorName}
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {description}
          </p>
        </div>

        <Card className="border-[#C8A661]/30">
          <CardContent className="p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-lg bg-[#C8A661]/10 flex items-center justify-center flex-shrink-0">
                <Lock className="w-6 h-6 text-[#C8A661]" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground mb-1">
                  Unlock with WashBizHub Pro
                </h2>
                <p className="text-sm text-muted-foreground">
                  This is one of 80+ specialty calculators included in Pro — built for operators who want to stop guessing and start underwriting with confidence.
                </p>
              </div>
            </div>

            <ul className="space-y-2 mb-6">
              {outcomes.map((outcome) => (
                <li key={outcome} className="flex items-center gap-2 text-sm text-foreground">
                  <Check className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                  <span>{outcome}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button asChild size="lg" className="flex-1 bg-[#C8A661] hover:bg-[#b8963f] text-slate-900 font-semibold" data-testid={`button-upgrade-${featureSlug}`}>
                <Link href={`/pricing?utm_source=calc_${featureSlug}`}>
                  <Crown className="w-4 h-4 mr-2" />
                  Get Pro
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="flex-1" data-testid={`button-credits-${featureSlug}`}>
                <Link href={`/credits?utm_source=calc_${featureSlug}`}>
                  Use 1 Credit
                </Link>
              </Button>
            </div>

            <p className="text-xs text-muted-foreground text-center mt-4">
              Free calculators (ROI, valuation, cap-rate, payback, CAC, LTV, break-even, loan) remain free for everyone.{" "}
              <Link href="/calculators" className="underline hover:text-foreground" data-testid={`link-free-calcs-${featureSlug}`}>
                See free tools
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
