/**
 * use-pricing-experiment — fetch the active pricing experiment + the visitor's
 * assigned variant once, then expose helpers that override the base TIERS
 * prices for display.
 *
 * Backend (`/api/pricing/experiment`) already buckets the visitor and sets
 * the `wbh_cid` cookie if missing, so this hook is safe to call on first
 * paint of any pricing surface.
 *
 * Pattern:
 *   const { getDisplayCents, recordExposure, variantSlug } = usePricingExperiment();
 *   <span>${(getDisplayCents("pro", "month") / 100).toFixed(0)}</span>
 *   useEffect(() => { recordExposure("pricing_page", "pro", "month"); }, []);
 */
import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { TIERS, type TierId } from "@shared/subscription-tiers";

type IntervalKey = "month" | "year";
type VariantOverrides = Record<
  string,
  Partial<Record<IntervalKey, { displayCents?: number; stripePriceId?: string }>>
>;

interface ExperimentResponse {
  experiment: { id: number; slug: string; name: string; surfaces: string[] } | null;
  variant?: { slug: string; label: string; overrides: VariantOverrides };
}

function tierBaseCents(tierId: string, interval: IntervalKey): number {
  const tier = (TIERS as any)[tierId];
  if (!tier) return 0;
  const dollars = interval === "year" ? tier.yearlyPrice : tier.monthlyPrice;
  return Math.round((dollars ?? 0) * 100);
}

export function usePricingExperiment() {
  const { data, isLoading } = useQuery<ExperimentResponse>({
    queryKey: ["/api/pricing/experiment"],
    // The endpoint already does its own caching; refetching on focus is wasted
    // round-trips and risks variant flicker if assignment ever changes (it
    // shouldn't, but be defensive).
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const variantSlug = data?.variant?.slug;
  const overrides = data?.variant?.overrides ?? {};
  const experimentId = data?.experiment?.id;
  const experimentName = data?.experiment?.name;

  /** Returns display cents under the variant override, falling back to TIERS. */
  const getDisplayCents = useCallback(
    (tierId: TierId | string, interval: IntervalKey): number => {
      const o = overrides[tierId]?.[interval];
      if (o?.displayCents != null) return o.displayCents;
      return tierBaseCents(tierId, interval);
    },
    [overrides],
  );

  /** Convenience for the common "$N/mo" rendering. */
  const getDisplayDollars = useCallback(
    (tierId: TierId | string, interval: IntervalKey): number => {
      return Math.round(getDisplayCents(tierId, interval) / 100);
    },
    [getDisplayCents],
  );

  /** True if the variant overrides this tier+interval (so the UI can show a "test price" hint). */
  const hasOverride = useCallback(
    (tierId: TierId | string, interval: IntervalKey): boolean => {
      return overrides[tierId]?.[interval]?.displayCents != null;
    },
    [overrides],
  );

  /** Fire-and-forget. Safe to call from a useEffect on mount. */
  const recordExposure = useCallback(
    (surface: string, tierId?: TierId | string, intervalKey?: IntervalKey) => {
      if (!experimentId) return;
      try {
        void fetch("/api/pricing/experiment/expose", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          keepalive: true,
          body: JSON.stringify({ surface, tierId, intervalKey }),
        }).catch(() => {});
      } catch {
        /* analytics must never break the page */
      }
    },
    [experimentId],
  );

  return {
    isLoading,
    experimentId,
    experimentName,
    variantSlug,
    hasOverride,
    getDisplayCents,
    getDisplayDollars,
    recordExposure,
  };
}
