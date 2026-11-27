import { createHash } from "crypto";

export type CleanbiPaidGateMode = "off" | "shadow" | "on";

const VALID_MODES = new Set<CleanbiPaidGateMode>(["off", "shadow", "on"]);

/**
 * Production remains on the existing free flow until the paid gate is
 * deliberately enabled. Development defaults to `on` so the new path can be
 * exercised locally without an extra configuration step.
 */
export function getCleanbiPaidGateMode(): CleanbiPaidGateMode {
  const configured = String(process.env.CLEANBI_PAID_GATE_MODE || "").trim().toLowerCase();
  if (VALID_MODES.has(configured as CleanbiPaidGateMode)) {
    return configured as CleanbiPaidGateMode;
  }
  return process.env.NODE_ENV === "production" ? "off" : "on";
}

export function isCleanbiPaidGateEnabled(): boolean {
  return getCleanbiPaidGateMode() === "on";
}

export function isCleanbiPaidGateShadowing(): boolean {
  return getCleanbiPaidGateMode() === "shadow";
}

export function createCleanbiAddressFingerprint(address: string): string {
  return createHash("sha256")
    .update(address.trim().toLowerCase())
    .digest("hex")
    .slice(0, 32);
}

// ─────────────────────────────────────────────────────────────────────────
// QUICK LOOK vs FULL BUYER REPORT ENTITLEMENT (pure, unit-testable)
//
// The paid ladder depends on Quick Look ($39) being strictly weaker than the
// Full Buyer Report. Everything below is deliberately fail-closed:
//   - unknown purchase shapes resolve to the WEAKEST plausible entitlement
//   - the Quick Look payload reducer is a strict allowlist (top-level AND
//     nested), so a new full-report field added later cannot leak through
// ─────────────────────────────────────────────────────────────────────────

export type CleanbiEntitlement = "none" | "quick_look" | "full_report";

export interface CleanbiPurchaseLike {
  reportType: string | null;
  reportContext: unknown;
}

/**
 * Map a paid reportPurchases row to an entitlement.
 *
 * Ordering is security-critical: any Quick Look marker (offerId OR
 * reportType) wins BEFORE the full-report checks, so a row that carries both
 * (e.g. reportType "cleanbi" with offerId "cleanbi_quick_look") can never be
 * promoted to full_report.
 */
export function resolveCleanbiEntitlementFromPurchase(
  purchase: CleanbiPurchaseLike | null | undefined,
): CleanbiEntitlement {
  if (!purchase) return "none";
  const context = (purchase.reportContext || {}) as Record<string, unknown>;
  const offerId = typeof context.offerId === "string" ? context.offerId : null;

  // Quick Look markers take absolute precedence — fail closed.
  if (offerId === "cleanbi_quick_look" || purchase.reportType === "cleanbi_quick_look") {
    return "quick_look";
  }
  if (
    offerId === "cleanbi_full_report" ||
    purchase.reportType === "cleanbi" ||
    purchase.reportType === "cleanbi_location"
  ) {
    return "full_report";
  }
  return "none";
}

/**
 * accessType label for /api/report-access token checks. The client treats
 * plain "token" as a full unlock, so Quick Look tokens MUST be labeled
 * distinctly.
 */
export function classifyReportAccessTokenType(
  purchase: CleanbiPurchaseLike,
): "token" | "token_quick_look" {
  return resolveCleanbiEntitlementFromPurchase(purchase) === "quick_look"
    ? "token_quick_look"
    : "token";
}

/**
 * Build the /api/report-access response fragment for a matched purchase.
 * BOTH lookup paths (accessToken and authenticated/email match) must go
 * through this so a Quick Look purchase is always labeled distinctly and
 * carries an explicit `entitlement` the client can gate on.
 */
export function describeReportAccessPurchase(
  purchase: CleanbiPurchaseLike,
  base: "token" | "purchased",
): { accessType: string; entitlement: CleanbiEntitlement } {
  const entitlement = resolveCleanbiEntitlementFromPurchase(purchase);
  const isQuickLook = entitlement === "quick_look";
  return {
    accessType: isQuickLook ? `${base}_quick_look` : base,
    entitlement: entitlement === "none" ? "full_report" : entitlement, // non-CLEANBI report types keep legacy full behavior for their own product
  };
}

/** The ONLY analysis fields a Quick Look response may contain. */
export const QUICK_LOOK_ANALYSIS_FIELDS = [
  "id",
  "address",
  "lat",
  "lng",
  "cleanbiScore",
  "grade",
  "competitorCount",
  "populationDensity",
  "medianIncome",
  "trafficScore",
  "opportunityLevel",
  "walkScore",
  "walkDescription",
  "transitScore",
  "transitDescription",
  "bikeScore",
  "bikeDescription",
  "createdAt",
] as const;

/** The ONLY competitor fields a Quick Look response may contain. */
export const QUICK_LOOK_COMPETITOR_FIELDS = [
  "name",
  "rating",
  "reviewCount",
  "distance",
] as const;

/**
 * Non-sensitive top-level response fields that may pass through to a Quick
 * Look buyer. Anything NOT listed here is dropped — including future
 * full-report fields that don't exist yet.
 */
export const QUICK_LOOK_TOP_LEVEL_FIELDS = [
  "success",
  "cached",
  "tier",
  "remainingDaily",
  "scoreType",
  "inputCompleteness",
] as const;

/**
 * Reduce ANY CLEANBI analysis payload (fresh or cached) to the documented
 * Quick Look shape. Strict allowlist: unknown top-level keys, deep
 * intelligence, heatmaps, data-quality/source metadata, sentiment, and
 * property data are all removed regardless of where they appear.
 */
export function reduceCleanbiPayloadForQuickLook(payload: any): any {
  const analysis = payload?.analysis || {};
  const safeAnalysis: Record<string, unknown> = {};
  for (const field of QUICK_LOOK_ANALYSIS_FIELDS) {
    safeAnalysis[field] = analysis[field];
  }

  const reduced: Record<string, unknown> = {};
  for (const field of QUICK_LOOK_TOP_LEVEL_FIELDS) {
    if (payload && field in payload) reduced[field] = payload[field];
  }

  reduced.analysis = safeAnalysis;
  reduced.competitors = Array.isArray(payload?.competitors)
    ? payload.competitors.map((competitor: any) => ({
      name: competitor?.name,
      rating: competitor?.rating,
      reviewCount: competitor?.reviewCount,
      distance: competitor?.distance,
    }))
    : [];
  reduced.heatmapData = [];
  reduced.locationIntelligence = payload?.locationIntelligence
    ? {
      locationType: payload.locationIntelligence.locationType,
      locationTypeConfidence: payload.locationIntelligence.locationTypeConfidence,
    }
    : undefined;
  reduced.paidOfferId = "cleanbi_quick_look";
  reduced.pdfAvailable = false;
  return reduced;
}
