import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { CreditBalance } from "@/lib/credit-balance";
import {
  Coins, Crown, Plus, ArrowRight, Sparkles, History, Loader2, Infinity as InfinityIcon,
} from "lucide-react";

type Pack = {
  id: string;
  name: string;
  credits: number;
  price: number;
  perCredit: number;
  badge: string | null;
};
type PacksResponse = { packs: Pack[]; tools: string[] };

const GOLD = "#C8A661";
const NAVY = "#09152B";

/**
 * CreditPopover — premium credit counter for the top nav.
 *
 * Replaces the old conditional badge that only showed when credits > 0
 * and silently linked to /cleanbi-explorer. Now:
 *   - Always visible when authenticated (zero-balance users see "0 credits"
 *     so the path to top-up is never hidden).
 *   - Pro / Business / Enterprise tiers show an "Unlimited" pill instead.
 *   - Click → popover with balance breakdown, 3 quick-buy packs, and links
 *     to full /credits page, /my-reports, and credit history.
 *   - Quick-buy uses the user's email for one-click Stripe checkout.
 */
export function CreditPopover() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [loadingPack, setLoadingPack] = useState<string | null>(null);

  const { data: balance, isLoading: balanceLoading } = useQuery<CreditBalance>({
    queryKey: ["/api/credits/balance"],
    enabled: isAuthenticated,
    refetchOnWindowFocus: true,
  });

  // Lazy-loaded only when the popover opens to keep the header fast.
  const { data: packsData, isLoading: packsLoading } = useQuery<PacksResponse>({
    queryKey: ["/api/credit-packs"],
    enabled: open,
  });

  if (!isAuthenticated) return null;

  const total = balance?.total ?? 0;
  const proUnlimited = balance?.proUnlimited ?? false;
  const reportPool = balance?.breakdown?.report ?? 0;
  const apiPool = balance?.breakdown?.api ?? 0;
  const aiMessages = balance?.breakdown?.aiMessages ?? 0;
  const userEmail = user?.email ?? undefined;

  const buyPack = async (packId: string) => {
    if (!userEmail || !userEmail.includes("@")) {
      // Edge case — authenticated user with no email on profile. Send them
      // to the full /credits page where they can enter one.
      window.location.href = "/credits";
      return;
    }
    setLoadingPack(packId);
    try {
      const res = await apiRequest("POST", "/api/credit-checkout", {
        packType: packId,
        email: userEmail,
        funnel: "header_credit_popover",
      });
      const data = await res.json();
      const url = data.url || data.checkoutUrl;
      if (url) {
        window.location.href = url;
      } else {
        throw new Error(data.error || "Could not start checkout");
      }
    } catch (err: any) {
      toast({
        title: "Couldn't start checkout",
        description: err.message || "Please try again from the credits page.",
        variant: "destructive",
      });
      setLoadingPack(null);
    }
  };

  // Trigger pill — gold for credits, crown gradient for Pro Unlimited.
  const triggerLabel = proUnlimited
    ? "Unlimited"
    : balanceLoading
      ? "…"
      : `${total} credit${total === 1 ? "" : "s"}`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors hover-elevate active-elevate-2"
          style={{
            background: proUnlimited
              ? "linear-gradient(135deg, rgba(200,166,97,0.25), rgba(200,166,97,0.10))"
              : "rgba(200,166,97,0.15)",
            color: GOLD,
            border: `1px solid ${proUnlimited ? "rgba(200,166,97,0.55)" : "rgba(200,166,97,0.30)"}`,
          }}
          aria-label={proUnlimited ? "Pro: unlimited credits — click to manage" : `${total} credits — click to add more`}
          data-testid="button-credit-popover-trigger"
        >
          {proUnlimited ? <Crown className="w-3.5 h-3.5" /> : <Coins className="w-3.5 h-3.5" />}
          <span>{triggerLabel}</span>
          {!proUnlimited && (
            <Plus className="w-3 h-3 opacity-70" aria-hidden="true" />
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-80 p-0 overflow-hidden"
        data-testid="popover-credit-content"
      >
        {/* Header — current balance, prominent */}
        <div
          className="px-4 py-3 border-b"
          style={{ background: `linear-gradient(135deg, ${NAVY}, #0A1628)` }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-widest text-white/60">
                {proUnlimited ? "Pro Plan" : "Your Credits"}
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                {proUnlimited ? (
                  <>
                    <InfinityIcon className="w-6 h-6" style={{ color: GOLD }} />
                    <span className="text-xl font-bold text-white" data-testid="text-credit-unlimited">
                      Unlimited
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-3xl font-bold leading-none" style={{ color: GOLD }} data-testid="text-credit-total">
                      {total}
                    </span>
                    <span className="text-sm text-white/70">
                      credit{total === 1 ? "" : "s"}
                    </span>
                  </>
                )}
              </div>
            </div>
            {!proUnlimited && (
              <Link href="/pricing" onClick={() => setOpen(false)}>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-[#C8A661]/40 text-[#C8A661] hover:text-[#C8A661] bg-transparent"
                  data-testid="link-popover-go-pro"
                >
                  <Crown className="w-3 h-3 mr-1" />
                  Go Pro
                </Button>
              </Link>
            )}
          </div>

          {/* Breakdown — only shown when there's a meaningful split. Hidden
              for Pro (unlimited) and for users with everything in one pool. */}
          {!proUnlimited && (reportPool > 0 || apiPool > 0 || aiMessages > 0) && (
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-white/50">
              {reportPool > 0 && <span data-testid="text-pool-report">{reportPool} report</span>}
              {apiPool > 0 && <span data-testid="text-pool-api">{apiPool} API</span>}
              {aiMessages > 0 && <span data-testid="text-pool-ai">{aiMessages} AI msgs</span>}
            </div>
          )}
        </div>

        {/* Body — quick buy or Pro manage */}
        {proUnlimited ? (
          <div className="p-4 space-y-2">
            <p className="text-xs text-muted-foreground leading-snug">
              Pro means every CLEANBI report, memo, equipment scan, and API call is on the house — no credit math, no caps.
            </p>
            <Link href="/command-center" onClick={() => setOpen(false)}>
              <Button className="w-full" size="sm" data-testid="link-popover-pro-dashboard">
                Open Pro Dashboard
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </Link>
            <Link href="/billing" onClick={() => setOpen(false)}>
              <Button variant="ghost" className="w-full" size="sm" data-testid="link-popover-billing">
                Manage subscription
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="p-3 space-y-1.5">
              <div className="flex items-center justify-between mb-1.5">
                <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Add credits
                </div>
                <span className="text-[10px] text-muted-foreground">
                  Never expire
                </span>
              </div>

              {packsLoading ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                </div>
              ) : (packsData?.packs?.length ?? 0) === 0 ? (
                <div className="text-xs text-muted-foreground py-2">
                  Couldn't load credit packs.{" "}
                  <Link href="/credits" onClick={() => setOpen(false)} className="underline">
                    Open credits page
                  </Link>
                </div>
              ) : (
                packsData!.packs.map((pack) => {
                  const loading = loadingPack === pack.id;
                  const isFeatured = pack.badge?.toLowerCase().includes("popular")
                    || pack.id === "explorer";
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => buyPack(pack.id)}
                      disabled={loading}
                      className={`group/pack w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md border text-left transition-all hover-elevate active-elevate-2 disabled:opacity-50 disabled:cursor-wait ${
                        isFeatured
                          ? "border-[#C8A661]/40 bg-[#C8A661]/5"
                          : "border-border bg-background"
                      }`}
                      data-testid={`button-popover-buy-${pack.id}`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold">
                            {pack.credits} credit{pack.credits === 1 ? "" : "s"}
                          </span>
                          {pack.badge && (
                            <span
                              className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                              style={{ background: `${GOLD}20`, color: GOLD }}
                            >
                              {pack.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          ${pack.perCredit.toFixed(0)}/credit · {pack.name}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-base font-bold">${pack.price}</span>
                        {loading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover/pack:text-foreground transition-colors" />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <Separator />

            <div className="p-2 grid grid-cols-3 gap-1">
              <Link href="/credits" onClick={() => setOpen(false)}>
                <Button variant="ghost" size="sm" className="w-full text-xs" data-testid="link-popover-all-packs">
                  <Sparkles className="w-3 h-3 mr-1" />
                  All packs
                </Button>
              </Link>
              <Link href="/my-reports" onClick={() => setOpen(false)}>
                <Button variant="ghost" size="sm" className="w-full text-xs" data-testid="link-popover-my-reports">
                  <History className="w-3 h-3 mr-1" />
                  History
                </Button>
              </Link>
              <Link href="/pricing" onClick={() => setOpen(false)}>
                <Button variant="ghost" size="sm" className="w-full text-xs" data-testid="link-popover-pricing">
                  <Crown className="w-3 h-3 mr-1" />
                  Go Pro
                </Button>
              </Link>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

export default CreditPopover;
