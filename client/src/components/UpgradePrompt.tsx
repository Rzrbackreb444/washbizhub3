/**
 * UNIVERSAL UPGRADE PROMPT — feature-gate modal
 *
 * 2026-05 rewrite: This modal used to render a 3-tier card grid with prices
 * the user had to compare and choose from. That violated the one-ask doctrine
 * and shipped stale hardcoded prices ($29/$99/$699, then $124/mo, neither of
 * which matched the live $149 Pro price).
 *
 * It is now a single-ask modal driven by `<NextCTA />` (server-computed via
 * /api/me/next-cta). The user sees ONE next step — the right one for their
 * funnel stage — with a secondary "Compare all plans" link to /pricing for
 * users who genuinely want the comparison view.
 *
 * The prop interface is preserved so the 8+ existing callsites keep working.
 */

import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { NextCTA } from "@/components/NextCTA";

interface UpgradePromptProps {
  isOpen: boolean;
  onClose: () => void;
  // trigger + featureName are optional so legacy callsites that pass only
  // {isOpen,onClose} (e.g. equipment-mix-optimizer) still render correct copy.
  trigger?: "usage_limit" | "feature_gate" | "achievement" | "exploration";
  featureName?: string;
  featureDescription?: string;
  usageLimit?: { current: number; max: number; period: string };
  benefits?: string[];
  urgency?: {
    message: string;
    countdown?: number;
    socialProof?: string;
  };
}

export function UpgradePrompt({
  isOpen,
  onClose,
  trigger = "feature_gate",
  featureName = "this feature",
  featureDescription,
  usageLimit,
  benefits = [],
  urgency,
}: UpgradePromptProps) {
  const [countdown, setCountdown] = useState(urgency?.countdown || 0);

  useEffect(() => {
    if (urgency?.countdown !== undefined) setCountdown(urgency.countdown);
  }, [urgency?.countdown]);

  useEffect(() => {
    if (!urgency?.countdown || countdown === 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 3600000);
    return () => clearInterval(timer);
  }, [urgency, countdown]);

  const headline =
    trigger === "usage_limit" ? "You've reached your limit"
    : trigger === "feature_gate" ? "Premium Feature"
    : trigger === "achievement" ? "Ready for more?"
    : trigger === "exploration" ? "Unlock the full experience"
    : "Upgrade your account";

  const subtext =
    trigger === "usage_limit"
      ? `You've used ${usageLimit?.current} of ${usageLimit?.max} free ${featureName} ${usageLimit?.period}. Here's what comes next.`
    : trigger === "feature_gate"
      ? featureDescription || `${featureName} is part of the next step in your journey.`
    : trigger === "achievement"
      ? "You're getting real results. Here's the next move that compounds them."
      : "Here's the single next step for your stage of the funnel.";

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-3">
          <DialogTitle className="text-2xl font-semibold" data-testid="text-upgrade-headline">
            {headline}
          </DialogTitle>
          <DialogDescription className="text-base text-muted-foreground">
            {subtext}
          </DialogDescription>
        </DialogHeader>

        {urgency && (
          <Card className="bg-[#C8A661]/10 border-[#C8A661]/30 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium text-foreground">{urgency.message}</p>
                {urgency.socialProof && (
                  <p className="text-sm text-muted-foreground mt-1">{urgency.socialProof}</p>
                )}
              </div>
              {countdown > 0 && (
                <Badge className="bg-[#C8A661] text-white text-lg font-semibold px-4 py-2">
                  {countdown}h left
                </Badge>
              )}
            </div>
          </Card>
        )}

        {benefits.length > 0 && (
          <div className="my-4">
            <h3 className="font-semibold mb-3 text-sm">What this unlocks:</h3>
            <div className="grid grid-cols-1 gap-2">
              {benefits.slice(0, 4).map((benefit, index) => (
                <div key={index} className="flex items-start gap-2">
                  <span className="text-[#C8A661] text-sm mt-0.5">✓</span>
                  <span className="text-sm text-foreground/80">{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <Separator />

        {/* Single ask — computed server-side per user via /api/me/next-cta */}
        <div className="my-4">
          <NextCTA variant="banner" />
        </div>

        <div className="text-center">
          <Link
            href="/pricing"
            onClick={onClose}
            className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
            data-testid="link-compare-all-plans"
          >
            Or compare all plans →
          </Link>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-2">
          30-day money-back guarantee · Cancel anytime
        </p>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Usage hook for tracking and triggering upgrade prompts
 */
export function useUpgradePrompt() {
  const [isOpen, setIsOpen] = useState(false);
  const [promptConfig, setPromptConfig] = useState<Omit<UpgradePromptProps, "isOpen" | "onClose">>({
    trigger: "feature_gate",
    featureName: "",
  });

  const showUpgradePrompt = (config: Omit<UpgradePromptProps, "isOpen" | "onClose">) => {
    setPromptConfig(config);
    setIsOpen(true);
  };

  return {
    UpgradePromptComponent: (
      <UpgradePrompt {...promptConfig} isOpen={isOpen} onClose={() => setIsOpen(false)} />
    ),
    showUpgradePrompt,
    closeUpgradePrompt: () => setIsOpen(false),
  };
}
