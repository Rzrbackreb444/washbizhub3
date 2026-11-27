/**
 * AnnualUpgradeBanner — May 2026 monetization push.
 *
 * Surfaces a one-line "switch to annual and save $X/yr" CTA for monthly Pro
 * or Business subscribers who have been billed for at least 30 days. Polls
 * /api/billing/annual-upsell-eligibility once per session; eligibility is
 * computed server-side from Stripe (single source of truth — no client trust).
 *
 * Dismissal is sticky for 14 days via localStorage so we don't pester users.
 */
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { X, TrendingDown, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

const DISMISS_KEY = "annual_upgrade_banner_dismissed_until";
const DISMISS_DAYS = 14;

interface Eligibility {
  eligible: boolean;
  tierId?: "pro" | "business";
  tierName?: string;
  monthlyPrice?: number;
  yearlyMonthlyEquiv?: number;
  savingsDollars?: number;
  daysOnMonthly?: number;
}

const EXCLUDED_PATHS = ["/pricing", "/checkout", "/admin", "/login", "/sign-in", "/sign-up", "/register", "/widget"];

export function AnnualUpgradeBanner() {
  const { isAuthenticated } = useAuth();
  const [location] = useLocation();
  const { toast } = useToast();
  const [dismissed, setDismissed] = useState(false);
  const [upgrading, setUpgrading] = useState(false);

  // Sticky dismissal — check localStorage on mount.
  useEffect(() => {
    try {
      const until = localStorage.getItem(DISMISS_KEY);
      if (until && Number(until) > Date.now()) {
        setDismissed(true);
      }
    } catch {
      // ignore (private mode etc)
    }
  }, []);

  const isExcludedPath = EXCLUDED_PATHS.some((p) => location.startsWith(p));

  const { data } = useQuery<Eligibility>({
    queryKey: ["/api/billing/annual-upsell-eligibility"],
    enabled: isAuthenticated && !dismissed && !isExcludedPath,
    staleTime: 1000 * 60 * 60, // 1h — eligibility doesn't change minute-to-minute
    retry: false,
  });

  if (!isAuthenticated || dismissed || isExcludedPath) return null;
  if (!data?.eligible) return null;

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DAYS * 86400 * 1000));
    } catch {}
    setDismissed(true);
  };

  const handleSwitch = async () => {
    if (!data.tierId) return;
    setUpgrading(true);
    try {
      const res = await apiRequest("POST", "/api/create-subscription", {
        tierId: data.tierId,
        interval: "year",
        skipTrial: true,
      });
      const body = await res.json();
      if (body.checkoutUrl) {
        window.location.href = body.checkoutUrl;
      } else {
        throw new Error(body.error || "Could not start annual checkout");
      }
    } catch (err: any) {
      toast({
        title: "Couldn't switch to annual",
        description: err.message || "Please try again.",
        variant: "destructive",
      });
      setUpgrading(false);
    }
  };

  return (
    <div
      className="fixed bottom-4 right-4 z-40 max-w-sm w-[calc(100%-2rem)] sm:w-96 rounded-md border border-[#C8A661]/40 bg-[#0A1628] shadow-2xl shadow-black/40"
      data-testid="banner-annual-upgrade"
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-md bg-[#C8A661]/15 p-2 mt-0.5">
            <TrendingDown className="h-4 w-4 text-[#C8A661]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C8A661]">
              Switch to annual
            </p>
            <p className="text-sm text-white mt-1 leading-snug">
              Save <span className="font-bold text-[#C8A661]">${data.savingsDollars}/yr</span> on{" "}
              {data.tierName || "your plan"} — same features, locked-in price.
            </p>
            <p className="text-xs text-white/60 mt-1">
              ${data.yearlyMonthlyEquiv}/mo billed annually vs ${data.monthlyPrice}/mo today.
            </p>
            <div className="flex items-center gap-2 mt-3">
              <Button
                size="sm"
                className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 font-bold"
                onClick={handleSwitch}
                disabled={upgrading}
                data-testid="button-switch-to-annual"
              >
                {upgrading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Switching…
                  </>
                ) : (
                  <>Switch & save ${data.savingsDollars}</>
                )}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-white/60 hover:text-white text-xs"
                onClick={handleDismiss}
                data-testid="button-dismiss-annual-banner"
              >
                Not now
              </Button>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="text-white/40 hover:text-white/80 -mt-1 -mr-1 p-1 rounded"
            aria-label="Dismiss"
            data-testid="button-close-annual-banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
