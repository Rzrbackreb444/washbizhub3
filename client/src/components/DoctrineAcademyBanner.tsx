/**
 * DoctrineAcademyBanner — T4 May 2026 push.
 *
 * Surfaces a one-line "graduate from memos to the full Doctrine" CTA for
 * engaged Pro users (>=1 memo, >30d on Pro, not already enrolled). Eligibility
 * is computed server-side at /api/banner/doctrine-academy-eligibility — the
 * client cannot self-enroll by mutating localStorage.
 *
 * Dismissal is sticky for 14 days via localStorage so we don't pester users.
 */
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { X, GraduationCap, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

const DISMISS_KEY = "doctrine_academy_banner_dismissed_until";
const DISMISS_DAYS = 14;

interface Eligibility {
  eligible: boolean;
  priceDollars?: number;
  memoCount?: number;
}

const EXCLUDED_PATHS = [
  "/pricing",
  "/checkout",
  "/admin",
  "/login",
  "/sign-in",
  "/sign-up",
  "/register",
  "/widget",
  "/doctrine",
  "/academy",
];

export function DoctrineAcademyBanner() {
  const { isAuthenticated } = useAuth();
  const [location] = useLocation();
  const { toast } = useToast();
  const [dismissed, setDismissed] = useState(false);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    try {
      const until = localStorage.getItem(DISMISS_KEY);
      if (until && Number(until) > Date.now()) setDismissed(true);
    } catch {
      // ignore (private mode etc)
    }
  }, []);

  const isExcludedPath = EXCLUDED_PATHS.some((p) => location.startsWith(p));

  const { data } = useQuery<Eligibility>({
    queryKey: ["/api/banner/doctrine-academy-eligibility"],
    enabled: isAuthenticated && !dismissed && !isExcludedPath,
    staleTime: 1000 * 60 * 60, // 1h — segment doesn't churn minute-to-minute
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

  const handleEnroll = async () => {
    setEnrolling(true);
    try {
      const res = await apiRequest("POST", "/api/doctrine-academy/enroll", {});
      const body = await res.json();
      if (body.checkoutUrl) {
        window.location.href = body.checkoutUrl;
      } else {
        throw new Error(body.error || "Could not start checkout");
      }
    } catch (err: any) {
      toast({
        title: "Couldn't start checkout",
        description: err.message || "Please try again.",
        variant: "destructive",
      });
      setEnrolling(false);
    }
  };

  const price = data.priceDollars ?? 999;

  // Positioned at bottom-[7.5rem] (above <AnnualUpgradeBanner /> which sits at
  // bottom-4) so both can be visible together if a user is eligible for both
  // campaigns. ~7.5rem leaves a comfortable gap above the annual banner's
  // ~6rem height.
  return (
    <div
      className="fixed bottom-[7.5rem] right-4 z-40 max-w-sm w-[calc(100%-2rem)] sm:w-96 rounded-md border border-[#C8A661]/40 bg-[#0A1628] shadow-2xl shadow-black/40"
      data-testid="banner-doctrine-academy"
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-md bg-[#C8A661]/15 p-2 mt-0.5">
            <GraduationCap className="h-4 w-4 text-[#C8A661]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C8A661]">
              You've run the numbers — now learn the doctrine
            </p>
            <p className="text-sm text-white mt-1 leading-snug">
              The full <span className="font-bold text-[#C8A661]">Doctrine Academy</span> — 12 chapters,
              workshop, underwriting templates — plus a year of Pro.
            </p>
            <p className="text-xs text-white/60 mt-1">
              ${price} one-time. Pro included ($1,490 value).
            </p>
            <div className="flex items-center gap-2 mt-3">
              <Button
                size="sm"
                className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 font-bold"
                onClick={handleEnroll}
                disabled={enrolling}
                data-testid="button-enroll-doctrine-academy"
              >
                {enrolling ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Loading…
                  </>
                ) : (
                  <>Enroll for ${price}</>
                )}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-white/60 hover:text-white text-xs"
                onClick={handleDismiss}
                data-testid="button-dismiss-doctrine-academy-banner"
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
            data-testid="button-close-doctrine-academy-banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
