/**
 * NextCTA — the canonical "one ask" component.
 *
 * Drop this into any upsell slot to show the user's single next funnel step,
 * computed server-side. If the user is at the top of the funnel (owns
 * Academy) or is a mid-stage Pro, this renders nothing — by design.
 *
 * Variants:
 *   - "card"    — bordered card with headline + sub + CTA button (default)
 *   - "inline"  — compact one-line strip for sidebars / footers
 *   - "banner"  — full-width attention-grabber with gradient
 */
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import { useNextCTA } from "@/hooks/useNextCTA";
import { trackEvent } from "@/lib/analytics";

interface NextCTAProps {
  variant?: "card" | "inline" | "banner";
  className?: string;
  /**
   * When provided, the ask is computed for THIS specific deal/project (deal-aware
   * gauntlet, incl. the per-project Consultation step) instead of the global funnel.
   */
  dealId?: number | string | null;
}

export function NextCTA({ variant = "card", className = "", dealId }: NextCTAProps) {
  const { cta, isLoading } = useNextCTA(dealId);

  if (isLoading || !cta) return null;

  const handleClick = () => {
    trackEvent("next_cta_click", cta.id, cta.stage);
  };

  if (variant === "inline") {
    return (
      <Link
        href={cta.href}
        onClick={handleClick}
        className={`flex items-center justify-between gap-3 rounded-md border border-[#C8A661]/30 bg-[#0A1628] px-4 py-3 hover-elevate ${className}`}
        data-testid={`next-cta-inline-${cta.id}`}
      >
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white truncate">{cta.headline}</p>
          <p className="text-xs text-white/60 truncate">{cta.cta}</p>
        </div>
        <ArrowRight className="h-4 w-4 text-[#C8A661] shrink-0" />
      </Link>
    );
  }

  if (variant === "banner") {
    return (
      <section
        className={`rounded-md border border-[#C8A661]/40 bg-gradient-to-br from-[#0A1628] to-[#07101F] p-6 ${className}`}
        data-testid={`next-cta-banner-${cta.id}`}
      >
        <div className="flex items-start gap-4">
          <div className="rounded-md bg-[#C8A661]/15 p-2.5 shrink-0">
            <Sparkles className="h-5 w-5 text-[#C8A661]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C8A661]">
              Next step
            </p>
            <p className="text-lg font-bold text-white mt-1">{cta.headline}</p>
            <p className="text-sm text-white/70 mt-1 leading-relaxed">{cta.sub}</p>
            <div className="mt-4">
              <Link href={cta.href} onClick={handleClick}>
                <Button
                  className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 font-bold"
                  data-testid={`button-next-cta-${cta.id}`}
                >
                  {cta.cta}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Default: "card"
  return (
    <div
      className={`rounded-md border border-[#C8A661]/30 bg-[#0A1628] p-5 ${className}`}
      data-testid={`next-cta-card-${cta.id}`}
    >
      <p className="text-xs font-bold uppercase tracking-wider text-[#C8A661]">
        Your next step
      </p>
      <p className="text-base font-bold text-white mt-1.5">{cta.headline}</p>
      <p className="text-sm text-white/60 mt-1 leading-relaxed">{cta.sub}</p>
      <div className="mt-4">
        <Link href={cta.href} onClick={handleClick}>
          <Button
            size="sm"
            className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 font-bold w-full"
            data-testid={`button-next-cta-${cta.id}`}
          >
            {cta.cta}
            <ArrowRight className="ml-2 h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
