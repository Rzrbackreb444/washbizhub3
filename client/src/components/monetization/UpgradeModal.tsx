import { useState } from "react";
import { readUtmAttribution } from "@/lib/utm";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Zap, Crown, Check, ArrowRight, Sparkles,
  MapPin, Calculator, TrendingUp, Users, Shield, Clock, Loader2
} from "lucide-react";
import { useSubscription, type SubscriptionTier } from "@/hooks/useSubscription";
import { useAuth } from "@/hooks/useAuth";
import { PLATFORM_TIERS, type PlatformTier } from "@/lib/tier-config";
import { trackEvent, trackConversion } from "@/lib/user-journey";
import { useToast } from "@/hooks/use-toast";

interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature?: string;
  suggestedTier?: PlatformTier;
  title?: string;
  description?: string;
}

const DEFAULT_TIER_CONFIG = {
  name: "All Access",
  tagline: "Everything you need",
  price: 199,
  priceAnnual: 1990,
  iconBg: "bg-[#C8A661]/10",
  iconColor: "text-[#C8A661]",
  popular: true,
};

// Canonical S4 Pro outcome triplet — mirrored on pricing.tsx, credit-success.tsx,
// report-success.tsx, and the receipt-email Pro cross-sell. Outcomes, not features.
const UPGRADE_BENEFITS = [
  { icon: MapPin, text: "Avoid the $200K mistake — score every deal before you offer (unlimited CLEANBI + competitor maps)" },
  { icon: TrendingUp, text: "Be first on good deals — Deal Alerts email you the moment new listings match your buy box" },
  { icon: Shield, text: "Underwrite & operate with confidence — full PDFs, Hood Reports, My Laundromat dashboard" },
];

export function UpgradeModal({
  open,
  onOpenChange,
  feature,
  suggestedTier = "all_access",
  title,
  description,
}: UpgradeModalProps) {
  const { tier: currentTier } = useSubscription();
  const { user } = useAuth();
  const { toast } = useToast();
  const [interval, setInterval] = useState<"month" | "year">("year");
  const [isLoading, setIsLoading] = useState(false);

  const tierKey: PlatformTier = suggestedTier === "free" ? "all_access" : (suggestedTier || "all_access");
  const rawConfig = PLATFORM_TIERS[tierKey] || PLATFORM_TIERS.all_access;
  const tierConfig = rawConfig || DEFAULT_TIER_CONFIG;

  const monthlyPrice = (tierConfig as any).price ?? 199;
  const annualTotal = (tierConfig as any).priceAnnual ?? 1990;
  const annualMonthly = Math.round(annualTotal / 12);
  const savingsPercent = Math.round(((monthlyPrice * 12 - annualTotal) / (monthlyPrice * 12)) * 100);
  const annualSavings = monthlyPrice * 12 - annualTotal;

  const displayPrice = interval === "year" ? annualMonthly : monthlyPrice;

  const handleUpgradeClick = async () => {
    setIsLoading(true);

    trackConversion("upgrade_modal_click", displayPrice, {
      tier: tierKey,
      feature,
      interval,
      from: currentTier,
    });

    try {
      const response = await fetch("/api/create-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tierId: tierKey,
          interval,
          userId: user?.id || "",
          ...readUtmAttribution(),
        }),
      });

      let data;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        const errorMessage = data?.error || data?.message || `Server error (${response.status})`;
        throw new Error(errorMessage);
      }

      if (data?.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        throw new Error("No checkout URL returned from server");
      }
    } catch (error) {
      console.error("Checkout error:", error);
      const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred";
      const isNetworkError = error instanceof TypeError && error.message.includes("fetch");
      toast({
        title: isNetworkError ? "Connection Error" : "Checkout Error",
        description: isNetworkError
          ? "Unable to connect to the server. Please check your internet connection and try again."
          : errorMessage,
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader className="text-center pb-2">
          <div className="mx-auto mb-3 p-3 rounded-full bg-[#C8A661]/10 w-fit">
            <Sparkles className="h-6 w-6 text-[#C8A661]" />
          </div>
          <DialogTitle className="text-2xl font-bold text-card-foreground">
            {title || "Unlock Full Access"}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {description || "Everything you need to buy, operate, and scale a laundromat business."}
          </DialogDescription>
        </DialogHeader>

        {/* Billing toggle */}
        <div className="flex items-center justify-center gap-1 bg-muted rounded-lg p-1">
          <button
            type="button"
            onClick={() => setInterval("month")}
            className={`flex-1 text-sm font-medium py-1.5 rounded-md transition-all ${
              interval === "month"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
            data-testid="button-billing-monthly"
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setInterval("year")}
            className={`flex-1 text-sm font-medium py-1.5 rounded-md transition-all flex items-center justify-center gap-1.5 ${
              interval === "year"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
            data-testid="button-billing-annual"
          >
            Annual
            {interval === "year" && (
              <Badge className="bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/20 text-xs px-1.5 py-0">
                Save {savingsPercent}%
              </Badge>
            )}
          </button>
        </div>

        <Card className="border-[#C8A661]/30 bg-gradient-to-br from-card to-[#C8A661]/5">
          <CardContent className="pt-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#C8A661]/10">
                  <Crown className="h-5 w-5 text-[#C8A661]" />
                </div>
                <div>
                  <h3 className="font-semibold text-card-foreground">{tierConfig.name || "All Access"}</h3>
                  <p className="text-sm text-muted-foreground">
                    {interval === "year" ? `$${annualTotal}/year — billed annually` : "Billed monthly"}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-card-foreground">
                  ${displayPrice}
                  <span className="text-sm font-normal text-muted-foreground">/mo</span>
                </div>
                {interval === "year" && (
                  <p className="text-xs text-[#22C55E] font-medium">
                    You save ${annualSavings}/yr
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {UPGRADE_BENEFITS.map((b, i) => (
                <div key={i} className="flex items-center gap-2.5 text-sm">
                  <div className="p-0.5 rounded bg-[#C8A661]/10 shrink-0">
                    <Check className="h-3.5 w-3.5 text-[#C8A661]" />
                  </div>
                  <span className="text-card-foreground">{b.text}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3 pt-1">
          <Button
            onClick={handleUpgradeClick}
            disabled={isLoading}
            className="w-full btn-premium-gold text-white font-semibold h-12 group"
            data-testid="button-upgrade-modal-cta"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Preparing Checkout...
              </>
            ) : (
              <>
                <Zap className="h-4 w-4 mr-2" />
                {interval === "year"
                  ? `Get Pro — $${annualMonthly}/mo`
                  : `Get Pro — $${monthlyPrice}/mo`}
                <ArrowRight className="h-4 w-4 ml-2 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </Button>

          <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <Shield className="h-3 w-3" />
              30-day money-back
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Cancel anytime
            </div>
            <div className="flex items-center gap-1">
              <Zap className="h-3 w-3" />
              No long-term contract
            </div>
          </div>

          {interval === "month" && (
            <p
              className="text-center text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
              onClick={() => setInterval("year")}
            >
              Switch to annual and save ${annualSavings}/year →
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function useUpgradeModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [modalProps, setModalProps] = useState<Partial<UpgradeModalProps>>({});

  const openUpgradeModal = (props?: Partial<UpgradeModalProps>) => {
    setModalProps(props || {});
    setIsOpen(true);
    trackEvent("upgrade_modal_opened", "engagement", undefined, props);
  };

  const closeUpgradeModal = () => {
    setIsOpen(false);
    setModalProps({});
  };

  return {
    isOpen,
    openUpgradeModal,
    closeUpgradeModal,
    UpgradeModalComponent: () => (
      <UpgradeModal
        open={isOpen}
        onOpenChange={setIsOpen}
        {...modalProps}
      />
    ),
  };
}
