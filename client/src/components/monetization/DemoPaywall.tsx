import { useEffect, useRef } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, Lock, ArrowRight, Eye, Zap } from "lucide-react";
import { trackEvent } from "@/lib/user-journey";

interface DemoPaywallProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  credits?: number;
  pricePerRun?: string;
  proPrice?: string;
  feature: string;
  watermarkLabel?: string;
}

export function DemoPaywall({
  children,
  title = "This is a live demo on a showcase address.",
  subtitle = "Run it on YOUR address with credits — or get unlimited with Pro.",
  ctaLabel,
  ctaHref,
  secondaryCtaLabel = "See pricing",
  secondaryCtaHref = "/pricing",
  credits = 1,
  pricePerRun = "$79",
  proPrice = "$149/mo",
  feature,
  watermarkLabel = "DEMO",
}: DemoPaywallProps) {
  const tracked = useRef(false);
  const finalCta = ctaLabel ?? `Run on my address — ${credits} credit${credits === 1 ? "" : "s"}`;
  const finalCtaHref = ctaHref ?? `/pricing?intent=${encodeURIComponent(feature)}`;

  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;
    trackEvent("demo_paywall_shown", "monetization", undefined, { feature });
  }, [feature]);

  const handleCta = () => {
    trackEvent("demo_paywall_cta", "monetization", undefined, { feature });
  };

  return (
    <div className="relative" data-testid={`demo-paywall-${feature}`}>
      <Badge
        variant="secondary"
        className="absolute top-3 right-3 z-20 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 backdrop-blur-sm shadow-md uppercase tracking-wider text-[10px] font-bold pointer-events-none"
        data-testid={`demo-paywall-watermark-${feature}`}
      >
        <Eye className="h-3 w-3 mr-1" />
        {watermarkLabel}
      </Badge>

      {/* aria-hidden=true matches pointer-events-none so AT users don't get
          a phantom-clickable preview they can't actually interact with. */}
      <div className="relative pointer-events-none select-none" aria-hidden="true">
        {children}
      </div>

      <Card className="mt-4 border-accent/30 bg-gradient-to-br from-card via-card to-accent/5 shadow-xl">
        <CardContent className="p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="hidden sm:flex shrink-0 w-12 h-12 rounded-full bg-accent/15 items-center justify-center ring-4 ring-accent/5">
              <Lock className="h-5 w-5 text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-accent" />
                <span className="text-xs font-bold uppercase tracking-wider text-accent">
                  Run this on your address
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-card-foreground mb-1.5">
                {title}
              </h3>
              <p className="text-sm sm:text-base text-muted-foreground mb-5">
                {subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link href={finalCtaHref}>
                  <Button
                    size="lg"
                    className="btn-premium-gold text-white font-semibold gap-2 group"
                    onClick={handleCta}
                    data-testid={`demo-paywall-primary-${feature}`}
                  >
                    <Zap className="h-4 w-4" />
                    {finalCta}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
                <Link href={secondaryCtaHref}>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={handleCta}
                    data-testid={`demo-paywall-secondary-${feature}`}
                  >
                    {secondaryCtaLabel}
                  </Button>
                </Link>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
                <span>
                  <span className="font-semibold text-card-foreground">{pricePerRun}</span> per run
                </span>
                <span className="hidden sm:inline">•</span>
                <span>
                  Pro <span className="font-semibold text-card-foreground">{proPrice}</span> = unlimited
                </span>
                <span className="hidden sm:inline">•</span>
                <span>30-day guarantee</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
