import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { MapPin, X, Cog, DollarSign, Calculator, Wrench } from "lucide-react";

type CTAConfig = {
  primary: { label: string; href: string; icon: typeof MapPin; isExternal?: boolean };
  secondary: { label: string; href: string; icon: typeof MapPin; isExternal?: boolean };
};

const CTA_CONFIGS: Record<string, CTAConfig> = {
  equipment: {
    primary: { label: "Get Free Equipment Quote", href: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry", icon: Cog, isExternal: true },
    secondary: { label: "Score Your Location Free", href: "/cleanbi-explorer", icon: MapPin },
  },
  financing: {
    primary: { label: "Explore Funding Options", href: "/funding-wizard", icon: DollarSign },
    secondary: { label: "Get Free Equipment Quote", href: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry", icon: Cog, isExternal: true },
  },
  operations: {
    primary: { label: "Try Service Guy AI Free", href: "/service-guy-ai", icon: Wrench },
    secondary: { label: "Free Business Calculators", href: "/calculators", icon: Calculator },
  },
  calculators: {
    primary: { label: "Free Business Calculators", href: "/calculators", icon: Calculator },
    secondary: { label: "Score Your Location Free", href: "/cleanbi-explorer", icon: MapPin },
  },
  default: {
    primary: { label: "Get Your Free CLEANBI Score", href: "/cleanbi-explorer", icon: MapPin },
    secondary: { label: "Get Free Equipment Quote", href: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry", icon: Cog, isExternal: true },
  },
};

function getCTAConfig(category?: string, tags?: string[], slug?: string): CTAConfig {
  const allText = `${(category || "").toLowerCase()} ${(tags || []).join(" ").toLowerCase()} ${(slug || "").toLowerCase()}`;
  if (allText.match(/equipment|washer|dryer|speed.queen|dexter|continental|machine|repair|technician/)) return CTA_CONFIGS.equipment;
  if (allText.match(/financ|fund|loan|sba|invest|money|capital|cost/)) return CTA_CONFIGS.financing;
  if (allText.match(/operat|manage|revenue|profit|roi|attend|employ|staff|service.guy|diagnos|maintenance/)) return CTA_CONFIGS.operations;
  if (allText.match(/calculator|valuation|roi|utility|water|electric/)) return CTA_CONFIGS.calculators;
  return CTA_CONFIGS.default;
}

interface StickyCTABarProps {
  category?: string;
  tags?: string[];
  slug?: string;
}

export function StickyCTABar({ category, tags, slug }: StickyCTABarProps) {
  const [dismissed, setDismissed] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      setVisible(scrollPercent >= 30 && scrollTop > 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isShown = visible && !dismissed;
  const config = getCTAConfig(category, tags, slug);

  const renderCTA = (cta: CTAConfig["primary"] | CTAConfig["secondary"], variant: "primary" | "secondary") => {
    const Icon = cta.icon;
    const btn = (
      <Button
        className={variant === "primary"
          ? "w-full bg-[#C8A661] text-[#0a1628] font-semibold gap-2"
          : "w-full border-[#C8A661]/40 text-[#C8A661] gap-2"
        }
        variant={variant === "secondary" ? "outline" : "default"}
        data-testid={`button-sticky-${variant}`}
      >
        <Icon className="w-4 h-4" />
        {cta.label}
      </Button>
    );

    if (cta.isExternal) {
      return (
        <a href={cta.href} target="_blank" rel="noopener noreferrer" className="flex-1" data-testid={`link-sticky-${variant}`}>
          {btn}
        </a>
      );
    }
    return (
      <Link href={cta.href} className="flex-1" data-testid={`link-sticky-${variant}`}>
        {btn}
      </Link>
    );
  };

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 transition-all duration-500 ease-out"
      style={{
        visibility: isShown ? "visible" : "hidden",
        opacity: isShown ? 1 : 0,
        transform: isShown ? "translateY(0)" : "translateY(100%)",
        backgroundColor: "#0a1628",
        borderTop: "1px solid rgba(200,166,97,0.3)",
      }}
      data-testid="sticky-cta-bar"
    >
      <div className="relative max-w-5xl mx-auto px-4 py-3 sm:px-6">
        <button
          onClick={() => setDismissed(true)}
          className="absolute top-2 right-3 p-1 rounded-full text-white/30 transition-colors"
          aria-label="Dismiss"
          data-testid="sticky-cta-dismiss"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 pr-6">
          {renderCTA(config.primary, "primary")}
          {renderCTA(config.secondary, "secondary")}
        </div>
      </div>
    </div>
  );
}

export default StickyCTABar;
