/**
 * Pure payload builder functions for CLEANBI API calls.
 *
 * These builders are extracted from useCleanbiExplorer so the exact request
 * shapes can be imported and tested in Node without any React/browser deps.
 */

export const CLEANBI_ANALYZE_ENDPOINT = "/api/cleanbi-explorer/analyze";
export const CLEANBI_CHECKOUT_ENDPOINT = "/api/report-checkout";

/** Payload sent by analyzeLocation → POST /api/cleanbi-explorer/analyze */
export interface CleanbiAnalyzePayload {
  address: string;
  businessName?: string;
  radius: number;
  accessToken?: string;
}

/** Payload sent by initiateReportCheckout → POST /api/report-checkout */
export interface CleanbiCheckoutPayload {
  reportType: "cleanbi";
  offerId: "cleanbi_full_report";
  email: string;
  address: string;
}

export function buildAnalyzePayload(
  address: string,
  opts: { businessName?: string; accessToken?: string | null } = {},
): CleanbiAnalyzePayload {
  return {
    address,
    businessName: opts.businessName || undefined,
    radius: 3,
    accessToken: opts.accessToken || undefined,
  };
}

export function buildCheckoutPayload(
  address: string,
  email: string,
): CleanbiCheckoutPayload {
  return {
    reportType: "cleanbi",
    offerId: "cleanbi_full_report",
    email,
    address,
  };
}
