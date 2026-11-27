/**
 * Square API client — OAuth + read-only data fetchers.
 * Per-user OAuth: each WashBizHub owner connects their own Square account
 * and we store an encrypted access_token + refresh_token per laundromat.
 *
 * Fail-soft: every fetcher returns null on missing creds / network error /
 * 401 / 5xx so the dashboard still renders without revenue data.
 */

const APP_ID = process.env.SQUARE_APPLICATION_ID || "";
const APP_SECRET = process.env.SQUARE_APPLICATION_SECRET || "";
const ENV = (process.env.SQUARE_ENVIRONMENT || "sandbox").toLowerCase();

const API_HOST = ENV === "production"
  ? "https://connect.squareup.com"
  : "https://connect.squareupsandbox.com";

const OAUTH_HOST = ENV === "production"
  ? "https://connect.squareup.com"
  : "https://connect.squareupsandbox.com";

export const SQUARE_VERSION = "2024-12-18";

export const SQUARE_SCOPES = [
  "MERCHANT_PROFILE_READ",
  "PAYMENTS_READ",
  "ORDERS_READ",
  "ITEMS_READ",
].join(" ");

export function isSquareConfigured(): boolean {
  return !!(APP_ID && APP_SECRET);
}

export function buildAuthorizeUrl(state: string, redirectUri: string): string {
  const params = new URLSearchParams({
    client_id: APP_ID,
    scope: SQUARE_SCOPES,
    session: "false",
    state,
    redirect_uri: redirectUri,
    response_type: "code",
  });
  return `${OAUTH_HOST}/oauth2/authorize?${params.toString()}`;
}

export interface SquareTokenResponse {
  access_token: string;
  token_type: string;
  expires_at: string; // ISO timestamp
  merchant_id: string;
  refresh_token: string;
  short_lived?: boolean;
}

export async function exchangeCodeForToken(code: string, redirectUri: string): Promise<SquareTokenResponse> {
  const res = await fetch(`${API_HOST}/oauth2/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Square-Version": SQUARE_VERSION,
    },
    body: JSON.stringify({
      client_id: APP_ID,
      client_secret: APP_SECRET,
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Square token exchange failed (${res.status}): ${txt.slice(0, 300)}`);
  }
  return (await res.json()) as SquareTokenResponse;
}

export async function refreshAccessToken(refreshToken: string): Promise<SquareTokenResponse> {
  const res = await fetch(`${API_HOST}/oauth2/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Square-Version": SQUARE_VERSION,
    },
    body: JSON.stringify({
      client_id: APP_ID,
      client_secret: APP_SECRET,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Square token refresh failed (${res.status}): ${txt.slice(0, 300)}`);
  }
  return (await res.json()) as SquareTokenResponse;
}

export async function revokeToken(accessToken: string, merchantId: string): Promise<void> {
  await fetch(`${API_HOST}/oauth2/revoke`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Square-Version": SQUARE_VERSION,
      Authorization: `Client ${APP_SECRET}`,
    },
    body: JSON.stringify({ client_id: APP_ID, access_token: accessToken, merchant_id: merchantId }),
  }).catch(() => {});
}

interface SquareLocation {
  id: string;
  name: string;
  address?: { address_line_1?: string; locality?: string; administrative_district_level_1?: string; postal_code?: string };
  status?: string;
  type?: string;
}

export async function listLocations(accessToken: string): Promise<SquareLocation[] | null> {
  try {
    const res = await fetch(`${API_HOST}/v2/locations`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Square-Version": SQUARE_VERSION,
      },
    });
    if (!res.ok) return null;
    const json: any = await res.json();
    return Array.isArray(json?.locations) ? json.locations : [];
  } catch {
    return null;
  }
}

export interface DailyRevenueRow {
  date: string; // YYYY-MM-DD
  grossCents: number;
  netCents: number;
  transactionCount: number;
  refundedCents: number;
}

/**
 * Pull daily revenue for the last `days` days for one location.
 * Aggregates Square Payments by created_at date in the merchant's timezone
 * (we use UTC date for simplicity; can be refined per-location later).
 */
export async function fetchDailyRevenue(
  accessToken: string,
  locationId: string,
  days: number = 30,
): Promise<DailyRevenueRow[] | null> {
  try {
    const beginISO = new Date(Date.now() - days * 86400000).toISOString();
    const buckets = new Map<string, DailyRevenueRow>();
    let cursor: string | undefined;
    let pages = 0;
    do {
      const params = new URLSearchParams({
        location_id: locationId,
        begin_time: beginISO,
        sort_order: "ASC",
        limit: "100",
      });
      if (cursor) params.set("cursor", cursor);
      const res = await fetch(`${API_HOST}/v2/payments?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Square-Version": SQUARE_VERSION,
        },
      });
      if (!res.ok) return null;
      const json: any = await res.json();
      const payments: any[] = json?.payments || [];
      for (const p of payments) {
        if (p?.status !== "COMPLETED") continue;
        const dateKey = (p.created_at || "").slice(0, 10);
        if (!dateKey) continue;
        const gross = Number(p?.amount_money?.amount || 0);
        const refunded = Number(p?.refunded_money?.amount || 0);
        const tip = Number(p?.tip_money?.amount || 0);
        const row = buckets.get(dateKey) || {
          date: dateKey,
          grossCents: 0,
          netCents: 0,
          transactionCount: 0,
          refundedCents: 0,
        };
        row.grossCents += gross + tip;
        row.netCents += gross + tip - refunded;
        row.refundedCents += refunded;
        row.transactionCount += 1;
        buckets.set(dateKey, row);
      }
      cursor = json?.cursor;
      pages += 1;
      if (pages > 50) break; // safety: max 5000 payments / location / sync
    } while (cursor);
    return Array.from(buckets.values()).sort((a, b) => a.date.localeCompare(b.date));
  } catch {
    return null;
  }
}

export function computeBaseUrl(req: { protocol: string; get: (h: string) => string | undefined }): string {
  const explicit = process.env.VITE_BASE_URL || process.env.PUBLIC_BASE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const host = req.get("host");
  if (host) return `${req.protocol}://${host}`;
  return "https://washbizhub.com";
}
