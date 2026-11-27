import { useState } from "react";
import { Link } from "wouter";
import { Lock, ArrowRight, Check, Loader2, ShoppingBag } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { TIERS, MONEY_BACK_GUARANTEE_DAYS } from "@shared/subscription-tiers";
import { readUtmAttribution } from "@/lib/utm";

interface TrialUnlockModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What the user is trying to unlock — used in headline/subcopy. */
  context?: string;
  /** Optional one-time CLEANBI report buy callback. If provided, shows a third "buy this report only" option. */
  onBuyReport?: () => void;
  /** Price label for the one-time report option. */
  reportPriceLabel?: string;
}

type StartingTier = "pro" | "business" | null;

export function TrialUnlockModal({
  open,
  onOpenChange,
  context = "the full report",
  onBuyReport,
  reportPriceLabel = "$49",
}: TrialUnlockModalProps) {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [starting, setStarting] = useState<StartingTier>(null);

  const handleStartTrial = async (tierId: "pro" | "business") => {
    if (!isAuthenticated) {
      // Stash the intent so post-login the user lands back in trial flow.
      try {
        sessionStorage.setItem("postLoginTrialIntent", JSON.stringify({ tierId, interval: "month" }));
      } catch {}
      window.location.href = `/sign-in?redirect_url=${encodeURIComponent(`/pricing?trial=1&tier=${tierId}`)}`;
      return;
    }

    setStarting(tierId);
    try {
      const res = await apiRequest("POST", "/api/create-subscription", {
        tierId,
        interval: "month",
        userId: (user as any)?.id,
        skipTrial: false,
        ...readUtmAttribution(),
      });
      const data = await res.json();
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        throw new Error(data.error || "Could not start checkout");
      }
    } catch (err: any) {
      toast({
        title: "Couldn't open checkout",
        description: err?.message || "Please try again or contact support@washbizhub.com.",
        variant: "destructive",
      });
      setStarting(null);
    }
  };

  const proPrice = TIERS.pro.monthlyPrice;
  const bizPrice = TIERS.business.monthlyPrice;
  const guaranteeDays = MONEY_BACK_GUARANTEE_DAYS;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" data-testid="dialog-trial-unlock">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-accent" />
            Unlock {context}
          </DialogTitle>
          <DialogDescription>
            Subscribe to Pro — instant access, ${proPrice}/mo. Backed by a {guaranteeDays}-day money-back guarantee. Cancel anytime in one click from your dashboard.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          {/* Pro trial — recommended */}
          <button
            type="button"
            onClick={() => handleStartTrial("pro")}
            disabled={starting !== null}
            data-testid="button-modal-trial-pro"
            className="relative w-full text-left rounded-md border-2 border-accent/40 bg-accent/5 p-4 hover-elevate active-elevate-2 disabled:opacity-60 disabled:cursor-wait"
          >
            <div className="absolute -top-2 left-3 px-2 py-0.5 rounded-full bg-accent text-white text-[10px] font-bold uppercase tracking-wider">
              Recommended
            </div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="font-bold text-base">WashBizHub Pro</div>
                <div className="text-sm text-muted-foreground mt-0.5">
                  Unlimited CLEANBI · 5 Acquisition Memos/mo · Deal Alerts · dashboards
                </div>
                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                  <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> Instant access — ${proPrice}/mo</li>
                  <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> Cancel anytime in one click</li>
                  <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> {guaranteeDays}-day no-questions money-back guarantee</li>
                </ul>
              </div>
              <div className="flex items-center text-accent">
                {starting === "pro" ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
              </div>
            </div>
          </button>

          {/* Broker / Elite trial */}
          <button
            type="button"
            onClick={() => handleStartTrial("business")}
            disabled={starting !== null}
            data-testid="button-modal-trial-business"
            className="w-full text-left rounded-md border bg-card p-4 hover-elevate active-elevate-2 disabled:opacity-60 disabled:cursor-wait"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="font-bold text-base">Broker / Elite</div>
                <div className="text-sm text-muted-foreground mt-0.5">
                  Everything in Pro + ownership/lien data, unlimited memos &amp; API
                </div>
                <div className="mt-2 text-xs text-muted-foreground">
                  ${bizPrice}/mo · {guaranteeDays}-day money-back guarantee
                </div>
              </div>
              <div className="flex items-center text-muted-foreground">
                {starting === "business" ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
              </div>
            </div>
          </button>

          {/* Optional one-time report */}
          {onBuyReport && (
            <button
              type="button"
              onClick={() => {
                onBuyReport();
                onOpenChange(false);
              }}
              disabled={starting !== null}
              data-testid="button-modal-buy-report"
              className="w-full text-left rounded-md border bg-card p-4 hover-elevate active-elevate-2 disabled:opacity-60"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="font-bold text-base flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                    Just this one report
                  </div>
                  <div className="text-sm text-muted-foreground mt-0.5">
                    {reportPriceLabel} one-time · no subscription · keep the PDF
                  </div>
                </div>
                <div className="flex items-center text-muted-foreground">
                  <ArrowRight className="h-5 w-5" />
                </div>
              </div>
            </button>
          )}
        </div>

        <div className="mt-2 text-center">
          <Link href="/pricing">
            <span
              className="text-xs underline underline-offset-2 text-muted-foreground cursor-pointer hover:text-foreground"
              data-testid="link-modal-compare-plans"
            >
              Compare all plans &amp; yearly pricing
            </span>
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
