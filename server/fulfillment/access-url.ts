/**
 * Canonical CLEANBI post-purchase access URL builder.
 *
 * This is the single source of truth for the URL buyers receive in their
 * receipt email and that the /report-success page redirects them to.
 * Centralising it here lets integration tests import the real function and
 * assert on its output — so a refactor that drops or renames the ?accessToken=
 * param is caught automatically before it ships.
 *
 * Production callers pass baseUrl = "https://washbizhub.com" (or omit it to
 * get that default). CI / integration tests pass BASE_URL from the environment
 * so the URL points at the local dev server instead.
 */

export interface CleanbiAccessUrlOptions {
  token: string;
  address?: string;
  isQuickLook: boolean;
  /** Override the origin (default: https://washbizhub.com). */
  baseUrl?: string;
}

export function buildCleanbiAccessUrl({
  token,
  address,
  isQuickLook,
  baseUrl = "https://washbizhub.com",
}: CleanbiAccessUrlOptions): string {
  const origin = baseUrl.replace(/\/$/, "");
  const url = new URL(`${origin}/cleanbi-explorer`);
  url.searchParams.set("accessToken", token);
  if (address) url.searchParams.set("address", address);
  if (isQuickLook) url.searchParams.set("offerId", "cleanbi_quick_look");
  return url.toString();
}
