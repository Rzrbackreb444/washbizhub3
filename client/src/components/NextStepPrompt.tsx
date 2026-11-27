import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { trackEvent } from "@/lib/analytics";
import { NextCTA } from "@/components/NextCTA";
import {
  ArrowRight,
  BarChart3,
  GitCompareArrows,
  MessageSquare,
  Bookmark,
  Crown,
  Search,
  FileText,
  Phone,
  Store,
  ClipboardCheck,
} from "lucide-react";

type NextStep = {
  icon: typeof ArrowRight;
  label: string;
  description: string;
  href: string;
  external?: boolean;
  variant?: "default" | "outline" | "ghost";
};

const STEP_CONFIGS: Record<string, NextStep[]> = {
  "after-save": [
    {
      icon: BarChart3,
      label: "Pressure-test this deal in the Simulator",
      description: "Stress-test rent, vend price, WDF, and SBA eligibility before you make an offer",
      href: "/simulator",
    },
    {
      icon: GitCompareArrows,
      label: "Compare with saved listings",
      description: "Side-by-side analysis of your saved listings",
      href: "/saved-listings",
    },
    {
      icon: ClipboardCheck,
      label: "Analyze an external listing",
      description: "Score any deal — enter details, upload a flyer, or paste a URL",
      href: "/analyze-listing",
    },
  ],
  "after-cleanbi": [
    {
      icon: Bookmark,
      label: "Save this analysis",
      description: "Keep this score in your dashboard for reference",
      href: "#save",
    },
    {
      icon: MessageSquare,
      label: "Ask the WashBizHub Consultation",
      description: "Get a verdict from a single authoritative advisor",
      href: "/washbizhub-consulting",
    },
    {
      icon: Store,
      label: "View matching listings",
      description: "Browse laundromats for sale in this area",
      href: "/laundromat-listings",
    },
  ],
  "after-compare": [
    {
      icon: MessageSquare,
      label: "Get the WashBizHub Consultation",
      description: "Have your advisor weigh in on your top picks",
      href: "/washbizhub-consulting",
    },
    {
      icon: FileText,
      label: "Export Deal Snapshot",
      description: "Download a PDF comparison for offline review",
      href: "#export",
    },
    {
      icon: Phone,
      label: "Contact broker",
      description: "Reach out to the listing agent directly",
      href: "#contact",
    },
  ],
  "listing-detail": [
    {
      icon: Bookmark,
      label: "Save for later",
      description: "Add to your saved listings for easy comparison",
      href: "#save",
    },
    {
      icon: GitCompareArrows,
      label: "Compare with saved",
      description: "See how this stacks up against your other picks",
      href: "/saved-listings",
    },
    {
      icon: BarChart3,
      label: "Pressure-test in the Simulator",
      description: "Stress-test the deal — rent, vend price, WDF, SBA eligibility",
      href: "/simulator",
    },
    {
      icon: ClipboardCheck,
      label: "Analyze an external listing",
      description: "Have a broker flyer or URL? Get instant AI scoring",
      href: "/analyze-listing",
    },
  ],
  "seller-dashboard": [
    {
      icon: Crown,
      label: "Boost with Showcase tier",
      description: "Get 3x more views with premium placement",
      href: "/list-your-laundromat",
    },
    {
      icon: BarChart3,
      label: "View your CLEANBI score",
      description: "See how your location scores for buyers",
      href: "/cleanbi-explorer",
    },
  ],
  "after-analysis": [
    {
      icon: GitCompareArrows,
      label: "Compare with saved listings",
      description: "Side-by-side analysis against your other picks",
      href: "/saved-listings",
    },
    {
      icon: MessageSquare,
      label: "Get the WashBizHub Consultation",
      description: "Have your advisor deliver a verdict on this deal",
      href: "/washbizhub-consulting",
    },
    {
      icon: BarChart3,
      label: "Pressure-test in the Simulator",
      description: "Stress-test rent, vend price, WDF, and SBA eligibility on this deal",
      href: "/simulator",
    },
    {
      icon: Store,
      label: "Browse marketplace",
      description: "See what's for sale on WashBizHub",
      href: "/laundromat-listings",
    },
  ],
};

interface NextStepPromptProps {
  context: keyof typeof STEP_CONFIGS;
  title?: string;
  dynamicHrefs?: Record<string, string>;
  onAction?: (label: string) => void;
  className?: string;
  /**
   * Render the single funnel CTA (from /api/me/next-cta) as a banner ABOVE
   * the step list. Enable this on free-tool result pages (post-CLEANBI,
   * post-analyze) so the dominant ask is the next funnel step, not the
   * buffet of sibling tools. See `shared/next-cta.ts` for the doctrine.
   */
  showNextCta?: boolean;
}

export function NextStepPrompt({
  context,
  title = "What's Next?",
  dynamicHrefs,
  onAction,
  className = "",
  showNextCta = false,
}: NextStepPromptProps) {
  const steps = STEP_CONFIGS[context];
  if (!steps || steps.length === 0) return null;

  const handleClick = (step: NextStep) => {
    trackEvent("next_step_click", context, step.label);
    if (onAction && step.href.startsWith("#")) {
      onAction(step.label);
    }
  };

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {showNextCta && <NextCTA variant="banner" />}
      <Card className="border-dashed" data-testid={`next-step-prompt-${context}`}>
      <CardContent className="pt-5 pb-4">
        <p className="text-xs font-bold tracking-widest uppercase text-muted-foreground mb-3">
          {title}
        </p>
        <div className="flex flex-col gap-2">
          {steps.map((step) => {
            const href = dynamicHrefs?.[step.href] || step.href;
            const isAction = href.startsWith("#");
            const Icon = step.icon;

            const inner = (
              <div
                className="flex items-center gap-3 px-3 py-2.5 rounded-md hover-elevate cursor-pointer transition-colors"
                data-testid={`next-step-${step.label.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0 bg-muted">
                  <Icon className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-tight">{step.label}</p>
                  <p className="text-xs text-muted-foreground leading-tight mt-0.5">{step.description}</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              </div>
            );

            if (isAction) {
              return (
                <button
                  key={step.label}
                  onClick={() => handleClick(step)}
                  className="text-left w-full"
                >
                  {inner}
                </button>
              );
            }

            return (
              <Link key={step.label} href={href} onClick={() => handleClick(step)}>
                {inner}
              </Link>
            );
          })}
        </div>
      </CardContent>
      </Card>
    </div>
  );
}
