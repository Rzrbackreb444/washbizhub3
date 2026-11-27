/**
 * Pure helpers for CLEANBI funnel attribution, kept side-effect free so the
 * webhook recovery path and refund attribution can be regression-tested
 * without a database or Stripe.
 */

/** Report types that belong to the CLEANBI funnel. Non-CLEANBI products
 * flowing through the shared checkout/webhook routes must never emit
 * CLEANBI funnel events. */
export const CLEANBI_REPORT_TYPES = ["cleanbi", "cleanbi_location", "cleanbi_quick_look"] as const;

export function isCleanbiReportType(reportType: unknown): boolean {
  return typeof reportType === "string" && (CLEANBI_REPORT_TYPES as readonly string[]).includes(reportType);
}

/**
 * Build the reportContext for the webhook's insert-on-missing-pending-row
 * recovery path, preserving checkout-time attribution (offerId, gateMode,
 * addressFingerprint, funnel, purchaseReference) from Stripe metadata so
 * refund/funnel attribution never degrades to "unknown" on this path.
 */
export function buildRecoveryReportContext(
  metadata: Record<string, string | undefined> | null | undefined,
  address: string,
): Record<string, unknown> {
  const m = metadata || {};
  return {
    address,
    ...(m.offerId ? { offerId: m.offerId } : {}),
    ...(m.gateMode ? { gateMode: m.gateMode } : {}),
    ...(m.addressFingerprint ? { addressFingerprint: m.addressFingerprint } : {}),
    ...(m.funnel ? { funnel: m.funnel } : {}),
    ...(m.purchaseReference ? { purchaseReference: m.purchaseReference } : {}),
  };
}

/**
 * Gate mode attributed to a refund: always the mode persisted at checkout
 * time — never the current environment, which could misattribute refunds
 * after a rollout flip. Legacy purchases report "unknown".
 */
export function refundGateMode(reportContext: Record<string, any> | null | undefined): string {
  return (reportContext && typeof reportContext.gateMode === "string" && reportContext.gateMode) || "unknown";
}
