import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useSubscription } from "@/hooks/useSubscription";
import { trackEvent } from "@/lib/user-journey";
import { TIERS } from "@shared/subscription-tiers";
import {
  ArrowRight,
  Sparkles,
  BarChart3,
  FileText,
  Wrench,
  MapPin,
  BookOpen,
  Calculator,
  Check,
} from "lucide-react";

type NudgeContext =
  | "cleanbi-result"
  | "analyze-result"
  | "service-guy"
  | "marketplace"
  | "saved-listings"
  | "doctrine-preview"
  | "calculator"
  | "machine-scanner";

interface NudgeConfig {
  icon: typeof Sparkles;
  headline: string;
  description: string;
  unlocks: string[];
}

const NUDGE_CONFIGS: Record<NudgeContext, NudgeConfig> = {
  "cleanbi-result": {
    icon: BarChart3,
    headline: "You're seeing the basics — Pro shows the full picture",
    description: "Upgrade to see all 17 scoring factors, competitor locations on a map, demographic breakdowns, and downloadable PDF reports.",
    unlocks: [
      "Full competitor analysis with names & distances",
      "Revenue projections based on local demographics",
      "Downloadable PDF reports for lenders",
    ],
  },
  "analyze-result": {
    icon: FileText,
    headline: "Great start — Pro takes your deal analysis further",
    description: "Unlimited analyses, export-ready PDFs, and AI Council opinions on every deal you evaluate.",
    unlocks: [
      "Unlimited listing analyses per month",
      "Export branded deal packages as PDFs",
      "AI Council weighs in with 7 expert opinions",
    ],
  },
  "service-guy": {
    icon: Wrench,
    headline: "Like what you see? Pro unlocks the full diagnostic suite",
    description: "Unlimited lookups, photo-based diagnosis, repair history tracking, and predictive maintenance alerts.",
    unlocks: [
      "Unlimited error code lookups across 15 brands",
      "Photo diagnosis — snap it, fix it",
      "Repair ticket tracking & maintenance logs",
    ],
  },
  marketplace: {
    icon: MapPin,
    headline: "Save listings, compare deals, get AI scoring",
    description: "Build your deal pipeline with unlimited saves, side-by-side comparisons, and CLEANBI grades on every listing.",
    unlocks: [
      "Unlimited listing saves & comparisons",
      "CLEANBI score on any listing location",
      "AI-generated deal snapshots for due diligence",
    ],
  },
  "saved-listings": {
    icon: MapPin,
    headline: "Upgrade for unlimited saves and deeper analysis",
    description: "Pro members can save unlimited listings, run CLEANBI on each one, and export comparison reports.",
    unlocks: [
      "Unlimited saved listings",
      "Side-by-side comparison with scoring",
      "Export comparisons for partners & lenders",
    ],
  },
  "doctrine-preview": {
    icon: BookOpen,
    headline: "You've read the preview — the full Doctrine goes deeper",
    description: "12 chapters covering everything from finding deals to scaling a portfolio. Includes quizzes, templates, and certification.",
    unlocks: [
      "All 12 chapters with quizzes & certification",
      "Downloadable templates for each chapter",
      "Lifetime access — learn at your pace",
    ],
  },
  calculator: {
    icon: Calculator,
    headline: "You've used a few — Pro unlocks all 80+ calculators",
    description: "ROI, break-even, valuation, what-if scenarios, water cost estimators, and more — all included with Pro.",
    unlocks: [
      "80+ professional calculators",
      "Save & compare calculation results",
      "Export reports for lender packages",
    ],
  },
  "machine-scanner": {
    icon: Wrench,
    headline: "Unlock Equipment Vault — verified appraisals & valuations",
    description: "Get verified dealer pricing, condition-adjusted valuations, negotiation guides, insurance replacement values, and MACRS tax depreciation for any commercial laundry machine.",
    unlocks: [
      "25 photo scans per month (unlimited with Enterprise)",
      "Add scanned machines directly to your fleet",
      "Get replacement quotes from AAdvantage",
    ],
  },
};

interface ContextualUpgradeNudgeProps {
  context: NudgeContext;
  className?: string;
}

export function ContextualUpgradeNudge({ context, className = "" }: ContextualUpgradeNudgeProps) {
  const { tier, canAccessTier } = useSubscription();

  if (canAccessTier("pro")) return null;

  const config = NUDGE_CONFIGS[context];
  if (!config) return null;

  const Icon = config.icon;

  const handleClick = () => {
    trackEvent("contextual_nudge_click", "conversion", undefined, {
      context,
      currentTier: tier,
    });
  };

  return (
    <Card className={`border-[#C8A661]/20 bg-gradient-to-r from-[#09152B]/5 to-[#C8A661]/5 dark:from-[#09152B]/40 dark:to-[#C8A661]/10 ${className}`} data-testid={`nudge-${context}`}>
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-start">
          <div className="shrink-0 p-3 rounded-xl bg-[#C8A661]/10 dark:bg-[#C8A661]/15">
            <Icon className="h-6 w-6 text-[#C8A661]" />
          </div>
          <div className="flex-1 min-w-0 space-y-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <p className="text-sm font-semibold text-foreground">{config.headline}</p>
                <Badge variant="outline" className="text-xs border-[#C8A661]/30 text-[#C8A661]">
                  Pro
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{config.description}</p>
            </div>
            <ul className="space-y-1.5">
              {config.unlocks.map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs text-muted-foreground">
                  <Check className="h-3.5 w-3.5 mt-0.5 text-[#2BB5B2] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-3 flex-wrap pt-1">
              <Link href="/pricing" onClick={handleClick}>
                <Button size="sm" className="btn-premium-gold text-white font-medium group" data-testid={`button-nudge-upgrade-${context}`}>
                  <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                  See Plans — From ${TIERS.pro.monthlyPrice}/mo
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5 transition-transform group-hover:translate-x-0.5" />
                </Button>
              </Link>
              <span className="text-xs text-muted-foreground/60">30-day money-back guarantee included</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
