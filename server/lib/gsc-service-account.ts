/**
 * Google Search Console submitter using a service account JSON.
 *
 * Requires the env var GOOGLE_SERVICE_ACCOUNT_JSON to contain the full
 * service-account JSON (the same file you'd download from GCP Console).
 * The service account email MUST be added as an Owner of the
 * sc-domain:washbizhub.com (or https://washbizhub.com/) property in
 * Search Console — otherwise calls return 403.
 *
 * Cheap, fire-and-forget, never throws — logs and moves on. We never want
 * a Google API hiccup to block a user request or crash the server.
 */
import { google } from "googleapis";

const SITE_URL = process.env.GSC_SITE_URL || "sc-domain:washbizhub.com";
const SCOPES = [
  "https://www.googleapis.com/auth/webmasters",
  "https://www.googleapis.com/auth/indexing",
];

let cachedAuth: any = null;
let cachedAuthError: string | null = null;

function getAuth(): any | null {
  if (cachedAuth) return cachedAuth;
  if (cachedAuthError) return null;
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    cachedAuthError = "GOOGLE_SERVICE_ACCOUNT_JSON not set";
    return null;
  }
  try {
    const creds = JSON.parse(raw);
    cachedAuth = new google.auth.JWT(
      creds.client_email,
      undefined,
      creds.private_key,
      SCOPES,
    );
    return cachedAuth;
  } catch (err) {
    cachedAuthError = `GOOGLE_SERVICE_ACCOUNT_JSON parse failed: ${(err as Error).message}`;
    console.error("[gsc-service-account]", cachedAuthError);
    return null;
  }
}

/**
 * Submit a sitemap to Google Search Console. Idempotent — Google treats
 * repeat submissions as a recrawl request.
 */
export async function submitSitemapToGsc(sitemapPath: string): Promise<boolean> {
  const auth = getAuth();
  if (!auth) return false;
  const feedpath = sitemapPath.startsWith("http")
    ? sitemapPath
    : `https://washbizhub.com${sitemapPath.startsWith("/") ? "" : "/"}${sitemapPath}`;
  try {
    const webmasters = google.webmasters({ version: "v3", auth });
    await webmasters.sitemaps.submit({ siteUrl: SITE_URL, feedpath });
    console.log(`[gsc] ✅ submitted sitemap ${feedpath}`);
    return true;
  } catch (err: any) {
    console.error(
      `[gsc] ❌ sitemap submit failed for ${feedpath}:`,
      err?.errors?.[0]?.message || err?.message || err,
    );
    return false;
  }
}

/**
 * Notify Google's Indexing API of a single URL. Officially the Indexing API
 * only supports JobPosting + BroadcastEvent, but in practice it triggers
 * Googlebot crawls for any URL on a verified property.
 */
export async function pingGoogleIndexing(url: string, type: "URL_UPDATED" | "URL_DELETED" = "URL_UPDATED"): Promise<boolean> {
  const auth = getAuth();
  if (!auth) return false;
  try {
    const indexing = google.indexing({ version: "v3", auth });
    await indexing.urlNotifications.publish({ requestBody: { url, type } });
    console.log(`[gsc] ✅ indexing ping sent: ${url}`);
    return true;
  } catch (err: any) {
    console.error(
      `[gsc] ❌ indexing ping failed for ${url}:`,
      err?.errors?.[0]?.message || err?.message || err,
    );
    return false;
  }
}

/** Fire-and-forget convenience wrapper. Never awaits, never throws. */
export function pingNewContent(path: string): void {
  const url = path.startsWith("http") ? path : `https://washbizhub.com${path.startsWith("/") ? "" : "/"}${path}`;
  pingGoogleIndexing(url).catch(() => {});
  import("../auto-indexing").then(({ submitToIndexNow }) => {
    submitToIndexNow([url]).catch(() => {});
  }).catch(() => {});
}

/**
 * One-time submission of every sitemap we publish. Safe to call on every
 * boot — Google de-duplicates and just treats it as a recrawl hint.
 */
export async function submitAllSitemapsToGsc(): Promise<void> {
  if (process.env.NODE_ENV !== "production" && !process.env.GSC_FORCE_SUBMIT) {
    console.log("[gsc] skipping sitemap submission (non-production)");
    return;
  }
  // Keep this list lean (6 entries). The sitemap_index.xml already lists all
  // 16 child sitemaps, so Google auto-discovers them — submitting every child
  // separately just clutters Search Console with redundant entries.
  // We submit the index + 5 highest-value category sitemaps so they show up
  // in their own row in the GSC Sitemaps report.
  const sitemaps = [
    "/sitemap_index.xml",
    "/sitemap.xml",
    "/sitemap-blog.xml",
    "/sitemap-listings.xml",
    "/sitemap-error-codes.xml",
    "/sitemap-resources.xml",
    "/sitemap-laundromat-zips.xml", // T4 SEO push — surface 5K ZIP pages
  ];
  for (const sm of sitemaps) {
    await submitSitemapToGsc(sm);
  }
}
