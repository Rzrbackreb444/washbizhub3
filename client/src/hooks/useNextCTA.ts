import { useQuery } from "@tanstack/react-query";
import type { NextCta } from "@shared/next-cta";

interface NextCtaResponse {
  cta: NextCta | null;
}

/**
 * Returns the single next ask for the current user (or anonymous default),
 * computed server-side from purchase + subscription state. See
 * `shared/next-cta.ts` for the funnel doctrine.
 *
 * Returns `null` when the user is at the top of the funnel (owns Academy) or
 * is mid-stage as a Pro who hasn't earned the next ask yet — in those cases
 * the calling surface should render nothing.
 */
export function useNextCTA(dealId?: number | string | null) {
  // When a specific deal/project is in context, ask the deal-aware endpoint so
  // the returned step reflects THIS project's place in the gauntlet (and slots
  // in the per-project Consultation ask). Otherwise use the global funnel.
  const queryKey = dealId
    ? ["/api/deals", String(dealId), "next-cta"]
    : ["/api/me/next-cta"];

  const { data, isLoading } = useQuery<NextCtaResponse>({
    queryKey,
    staleTime: 1000 * 60 * 10, // 10min — purchase state doesn't churn quickly
    retry: false,
  });

  return {
    cta: data?.cta ?? null,
    isLoading,
  };
}
