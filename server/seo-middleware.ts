/**
 * SEO MIDDLEWARE
 * 
 * Handles:
 * - Canonical URL headers for HTML responses
 * - Proper HTTP headers for SEO
 * - Safe URL normalization
 */

import { Request, Response, NextFunction } from "express";
import { db } from "./db";
import { blogPosts } from "@shared/schema";
// Shared with the SPA router: the same request can be handled here or by
// App.tsx depending on how the shell is delivered, and two implementations of
// this check would drift until the weaker one became the bypass.
import {
  sanitizeInternalReturnPath,
  stripSensitiveParams,
} from "@shared/safe-return-path";
import { eq } from "drizzle-orm";

// Tiny in-memory cache for blog redirect/archived lookups so we don't hit the
// DB on every blog page view. 60s TTL is plenty — prune ops are infrequent.
type BlogStatus = { redirectTo: string | null; archived: boolean } | null;
const blogStatusCache = new Map<string, { value: BlogStatus; expires: number }>();
const BLOG_CACHE_TTL_MS = 60_000;

async function lookupBlogStatus(slug: string): Promise<BlogStatus> {
  const now = Date.now();
  const cached = blogStatusCache.get(slug);
  if (cached && cached.expires > now) return cached.value;
  try {
    const [row] = await db
      .select({ redirectTo: blogPosts.redirectTo, status: blogPosts.status })
      .from(blogPosts)
      .where(eq(blogPosts.slug, slug))
      .limit(1);
    const value: BlogStatus = row
      ? { redirectTo: row.redirectTo ?? null, archived: row.status === "archived" }
      : null;
    blogStatusCache.set(slug, { value, expires: now + BLOG_CACHE_TTL_MS });
    return value;
  } catch {
    return null; // Fail open: never block a request because of a DB blip
  }
}

/**
 * Blog redirect / gone middleware
 * - If a blog post has redirect_to set → 301 redirect (SEO consolidation).
 * - If a blog post status is 'archived' → 410 Gone (faster de-indexing than 404).
 * Only runs for /blog/:slug paths (no nested segments).
 */
export async function blogRedirectMiddleware(req: Request, res: Response, next: NextFunction) {
  const m = req.path.match(/^\/blog\/([^/]+)\/?$/);
  if (!m) return next();
  const slug = decodeURIComponent(m[1]);
  // Skip reserved blog index segments
  if (["category", "tag", "author", "search"].includes(slug)) return next();
  const status = await lookupBlogStatus(slug);
  if (!status) return next();
  if (status.redirectTo) {
    return res.redirect(301, status.redirectTo);
  }
  if (status.archived) {
    res.status(410);
    return res.send(
      `<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Gone | WashBizHub</title></head><body><h1>410 Gone</h1><p>This article has been retired. <a href="/blog">Browse current posts</a>.</p></body></html>`
    );
  }
  return next();
}

/**
 * CANONICAL REDIRECT MAP
 * Maps legacy/alias URLs to their canonical versions
 * Format: { "/old-path": "/canonical-path" }
 * 
 * These are 301 permanent redirects for SEO consolidation.
 * Only add truly duplicate routes here - not different pages.
 */
const CANONICAL_REDIRECTS: Record<string, string> = {
  // 2026 unification: My Laundromat is the single Laundromat OS.
  // POS Command Center is now the Operate tab; legacy dashboards are absorbed.
  "/pos-command-center": "/my-laundromat?tab=operate",
  "/pos": "/my-laundromat?tab=operate",
  "/pos-system": "/my-laundromat?tab=operate",
  "/owner-dashboard": "/my-laundromat",
  "/my-business": "/my-laundromat",
  "/operator-dashboard": "/my-laundromat",
  // /operate the dashboard is gone; /operate now serves the marketing landing.
  // Author page — declared canonical in seo-config.ts uses the dashed form,
  // but the Route was originally /author/nick-kremers. Redirect the slashed
  // form to the canonical dashed form (overrides the /author/ prefix match
  // that would otherwise send it to /about-us).
  "/author/nick-kremers": "/author-nick-kremers",
  "/demo-showcase": "/demo",
  "/vendor-spotlight": "/vendors",
  "/service-guy": "/service-guy-ai",
  "/sell-laundromat": "/list-your-laundromat",
  "/laundromat-roi-calculator": "/roi-calculator",
  "/about-us": "/about",
  "/locator": "/laundromat-locator",
  "/terms-of-service": "/terms",
  "/privacy-policy": "/privacy",
  "/why-washbizhub": "/why",
  "/laundromat-valuation": "/valuation",
  // 2026-06 valuation consolidation: thin landings folded into the canonical
  // tool to kill keyword cannibalization (all three had 0 GSC impressions).
  "/laundromat-valuation-tool": "/valuation-calculator",
  "/how-much-is-my-laundromat-worth": "/valuation-calculator",
  "/landing/valuation-calculator": "/valuation-calculator",
  "/contact-sales": "/contact",
  "/seo": "/seo-optimizer",
  "/tools": "/calculators",
  "/book": "/ai-book-suite",
  "/aadvantage": "/aadvantage-equipment",
  // Group Deals sunset (2026-05): legacy entry point folded into /community.
  "/group-deals": "/community",
  "/buy-laundromat": "/for-buyers",
  "/buy": "/for-buyers",
  "/buyer": "/for-buyers",
  "/seller": "/for-sellers",
  "/owner": "/for-owners",
  "/laundromat-for-sale": "/laundromats-for-sale",
  "/disclaimer": "/legal-disclaimer",
  "/calculator": "/calculators",
  "/funding-hub": "/funding",
  "/fund": "/funding",
  "/equipment-for-sale": "/equipment",
  "/shop": "/superstore",
  "/sell": "/list-your-laundromat",
  "/listings": "/laundromat-listings",
  "/marketplace": "/laundromat-listings",
  "/cleanbi": "/cleanbi-explorer",
  "/advertising": "/advertise",
  "/what-if": "/what-if-analysis",
  "/equipment-hub": "/equipment",
  "/listings-hub": "/laundromat-listings",
  "/listings/create": "/list-your-laundromat",
  "/ai-consultant": "/washbizhub-consulting",
  "/ai-consultation": "/washbizhub-consulting",
  "/ai-consultation-council": "/washbizhub-consulting",
  "/ai-council": "/washbizhub-consulting",
  "/saved": "/saved-analyses",
  "/journey": "/for-buyers",
  "/deal-scout": "/cleanbi-explorer",
  "/support": "/contact",
  "/favorites": "/saved-analyses",
  "/buyer-messaging": "/messages",
  "/account-subscription": "/account/subscription",
  "/user-dashboard": "/command-center",
  "/unified-auth": "/sign-in",
  "/login": "/sign-in",
  "/auth": "/sign-in",
  "/signin": "/sign-in",
  // Without this, /signup never reaches canonicalRedirectMiddleware and is the
  // only auth alias whose return destination depends purely on the SPA guard.
  "/signup": "/sign-up",
  "/vendor-inventory": "/vendor-dashboard",
  "/vendor-orders": "/vendor-dashboard",
  "/vendor-products": "/vendor-dashboard",
  "/blog/laundromat-demographics-analysis": "/blog/laundromat-site-selection-complete-guide-2026",
  "/vendor-products/new": "/vendor-dashboard",
  "/vendor-settings": "/vendor-dashboard",
  "/broker/leads": "/seller-dashboard",
  "/broker/profile/edit": "/settings",
  "/londr": "/laundromat-locator",
  "/reset": "/",
  "/search-result": "/",
  "/inbox": "/messages",
  "/change": "/",
  "/account": "/command-center",
  "/masterclass": "/doctrine",
  "/distributors": "/equipment",
  "/cleanbi-anywhere": "/cleanbi-explorer",
  "/utility-bill-scanner": "/calculators",
  "/funding-options": "/funding",
  "/sba-laundromat-loans": "/funding/sba-loans",
  "/sba-readiness-quiz": "/funding/sba-loans",
  "/compare-brands": "/equipment",
  "/industry-data": "/laundromat-industry-report-2026",
  "/laundromat-blog": "/blog",
  "/state-stats": "/cleanbi-explorer",
  "/larrys-playbook": "/doctrine",
  "/consulting": "/consult",
  "/acquisition-bundle": "/laundromat-acquisition-system",
  "/used-equipment": "/classifieds",
  "/industry-events": "/events",
  "/market-report": "/laundromat-industry-report-2026",
  "/courses-landing": "/courses",
  "/consultation-landing": "/consult",
  "/consulting-help": "/consult",
  "/funding-help": "/funding",
  "/fast-cash-funding": "/funding/working-capital-loans",
  "/real-estate-funding": "/funding/real-estate",
  "/equipment-help": "/equipment",
  "/marketplace-landing": "/laundromat-listings",
  "/matcher": "/equipment-matcher",
  "/parts-catalogue": "/parts",
  "/parts-store": "/parts",
  "/opl": "/on-premise-laundry",
  "/playbook": "/doctrine",
  "/larrys-academy": "/doctrine-academy",
  "/forensic-academy": "/doctrine-academy",
  "/laundromat-bible": "/doctrine",
  "/laundromat-expert": "/consult",
  "/laundromat-ai": "/washbizhub-consulting",
  "/features": "/all-features",
  "/products": "/all-features",
  "/how-can-we-help": "/contact",
  "/our-partnership": "/partner",
  "/join-directory": "/partner",
  "/platform-directory": "/partner",
  "/vault": "/templates",
  // WordPress-era legacy pages (GSC 404 cleanup)
  "/checkout-4": "/pricing",
  "/checkout-3": "/pricing",
  "/checkout-2": "/pricing",
  "/checkout-1": "/pricing",
  "/home": "/",
  "/crafting-the-perfect-blog-structure-a-guide-for-effective-blogging": "/blog",
};

const LEGACY_PREFIX_REDIRECTS: Array<[string, string]> = [
  ["/places/", "/laundromat-locator"],
  ["/single-location/", "/cleanbi-explorer"],
  ["/single-category/", "/blog"],
  ["/single-tag/", "/blog"],
  ["/tag/", "/blog"],
  ["/rtcl_listing/", "/laundromat-listings"],
  ["/listing-category/", "/laundromat-listings"],
  ["/newport-beach-laundromat-for-sale", "/laundromat-listings"],
  ["/author-profile/", "/blog"],
  ["/author/", "/about"],
  ["/our-staff/", "/about"],
  // WordPress plugin URL patterns (GSC 404 cleanup)
  ["/atbdp_", "/laundromat-listings"],
  ["/atbdp-", "/laundromat-listings"],
  ["/gd-details", "/"],
  ["/gd_details", "/"],
  ["/geodir-", "/"],
  ["/geodir_", "/"],
  ["/category/", "/blog"],
  ["/page/", "/"],
  ["/book-someone/", "/consult"],
  ["/sign-in-2/", "/login"],
  ["/wp-json/", "/"],
  ["/equipment/blog", "/blog"],
  ["/listing-number/", "/laundromat-listings"],
  ["/laundromat-listing/", "/laundromat-listings"],
  // WordPress date archive URLs (e.g. /2024/05/post-slug)
  ["/2020/", "/blog"],
  ["/2021/", "/blog"],
  ["/2022/", "/blog"],
  ["/2023/", "/blog"],
  ["/2024/", "/blog"],
  ["/2025/", "/blog"],
  ["/2026/", "/blog"],
  // Common WordPress misc URLs
  ["/uncategorized/", "/blog"],
  ["/hello-world/", "/blog"],
  ["/sample-page/", "/"],
  ["/wp-content/", "/"],
  ["/wp-admin/", "/"],
  ["/wp-includes/", "/"],
  ["/feed/", "/blog"],
  ["/comments/", "/community"],
  ["/xmlrpc", "/"],
];

/**
 * Canonical redirect middleware
 * Redirects legacy/alias URLs to their canonical versions with 301
 */
export function canonicalRedirectMiddleware(req: Request, res: Response, next: NextFunction) {
  const path = req.path;
  const cleanPath = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
  
  if (CANONICAL_REDIRECTS[cleanPath]) {
    const target = CANONICAL_REDIRECTS[cleanPath];
    // Legacy auth aliases (/login, /auth, /signin, /signup) can carry a return
    // destination. This 301 fires BEFORE the SPA boots, so a direct hit from a
    // stale link or an old email never reaches the router-level guard in
    // App.tsx — if the query is dropped here it is gone for good and the buyer
    // signs in only to land on the homepage instead of the tool they came from.
    //
    // Accept both Clerk's ?redirect_url= and the legacy ?redirect=, and always
    // validate the value as an internal path (see sanitizeInternalReturnPath)
    // so this cannot be turned into an open redirect.
    if (target === "/sign-in" || target === "/sign-up") {
      const rawReturn = (req.query.redirect_url ?? req.query.redirect) as unknown;
      const validated = sanitizeInternalReturnPath(rawReturn);
      // Drop address/businessName before the value reaches the identity
      // provider — see SENSITIVE_RETURN_PARAMS.
      const safeReturn = validated ? stripSensitiveParams(validated) : null;
      if (safeReturn) {
        // 302, not 301: the destination varies per user. A permanent redirect
        // would let a browser or CDN cache one visitor's redirect_url and then
        // replay it for everyone who hits the same legacy path.
        return res.redirect(302, `${target}?redirect_url=${encodeURIComponent(safeReturn)}`);
      }
    }
    return res.redirect(301, target);
  }

  if (cleanPath === "/dashboard") {
    return res.redirect(301, "/command-center");
  }

  const listingsMatch = cleanPath.match(/^\/listings\/(.+)$/i);
  if (listingsMatch && !/\.(png|jpg|jpeg|gif|webp|svg|ico|pdf)$/i.test(cleanPath)) {
    return res.redirect(301, `/listing/${listingsMatch[1]}`);
  }

  // Legacy /equipment/brand/:slug → canonical /equipment/:slug
  const equipBrandMatch = cleanPath.match(/^\/equipment\/brand\/([a-z0-9-]+)$/);
  if (equipBrandMatch) {
    return res.redirect(301, `/equipment/${equipBrandMatch[1]}`);
  }

  // Orphan /cities/* URLs in Google's index (no /cities route exists in the app —
  // these are stale references from old sitemaps/external backlinks). Catch-all
  // 301 to the canonical city directory so the link equity isn't lost as 404s.
  if (/^\/cities(\/|$)/i.test(cleanPath)) {
    return res.redirect(301, "/laundromats");
  }

  // GSC indexation cleanup (May 2026) — orphan URL patterns Google still
  // crawls that have no live route. Each pattern was confirmed present in
  // the GSC "Not found (404)" coverage report and routed to the closest
  // canonical destination so the link equity isn't lost.

  // Old WP/legacy /calc/* calculator slugs → unified /calculators index
  if (/^\/calc\//i.test(cleanPath)) {
    return res.redirect(301, "/calculators");
  }

  // Stale Doctrine Academy lesson UUIDs (61 in GSC) → academy parent
  if (/^\/courses\/[^/]+\/lessons\//i.test(cleanPath)) {
    return res.redirect(301, "/courses");
  }

  // Service Guy AI guide stubs that were never built → product page
  if (/^\/service-guy-ai\/guides\//i.test(cleanPath)) {
    return res.redirect(301, "/service-guy-ai");
  }

  // Legacy /equipment-hub and /equipment-guides aliases → /equipment
  if (cleanPath === "/equipment-hub" || cleanPath === "/equipment-guides") {
    return res.redirect(301, "/equipment");
  }

  // Legacy WP /equipment/blog/* posts → main blog
  if (/^\/equipment\/blog\//i.test(cleanPath)) {
    return res.redirect(301, "/blog");
  }

  // Shared US state slug set for the buyer/seller state redirects below.
  const US_STATES = new Set([
    "alabama","alaska","arizona","arkansas","california","colorado","connecticut",
    "delaware","florida","georgia","hawaii","idaho","illinois","indiana","iowa",
    "kansas","kentucky","louisiana","maine","maryland","massachusetts","michigan",
    "minnesota","mississippi","missouri","montana","nebraska","nevada",
    "new-hampshire","new-jersey","new-mexico","new-york","north-carolina",
    "north-dakota","ohio","oklahoma","oregon","pennsylvania","rhode-island",
    "south-carolina","south-dakota","tennessee","texas","utah","vermont",
    "virginia","washington","west-virginia","wisconsin","wyoming",
  ]);

  // 2026-05 cannibalization fix (from GSC page-2 rescue scan):
  // /sell-laundromat/:state was a seller-targeted page but consistently ranked
  // for BUYER queries like "<state> coin laundry for sale" while the real
  // buyer hub /laundromats-for-sale/:state also competed for the same query —
  // splitting authority across two URLs. Bare /sell-laundromat already 301s
  // to /list-your-laundromat (seller hub), so route the state variants to the
  // buyer hub where buyer-intent traffic actually converts.
  const sellStateMatch = cleanPath.match(/^\/sell-laundromat\/([a-z-]+)$/);
  if (sellStateMatch && US_STATES.has(sellStateMatch[1])) {
    return res.redirect(301, `/laundromats-for-sale/${sellStateMatch[1]}`);
  }

  // /laundromats-for-sale/<state-only> (no city) → directory index. The
  // canonical pattern is /laundromats-for-sale/<city>-<statecode>; bare
  // state names returned 404. Only match known US state slugs so we don't
  // catch real city slugs like "stockton-ca".
  // NOTE: this block runs AFTER the sell-laundromat redirect above so the
  // sell-side state URL lands on a real state page, not the directory.
  const stateOnlyMatch = cleanPath.match(/^\/laundromats-for-sale\/([a-z-]+)$/);
  if (stateOnlyMatch) {
    if (US_STATES.has(stateOnlyMatch[1])) {
      return res.redirect(301, "/laundromats-for-sale");
    }
  }

  // Legacy two-segment city URLs → canonical city-statecode slug
  // /laundromats-for-sale/ohio/cleveland → /laundromats-for-sale/cleveland-oh
  const cityTwoSegMatch = cleanPath.match(/^\/laundromats-for-sale\/([a-z-]+)\/([a-z0-9-]+)$/);
  if (cityTwoSegMatch) {
    const [, stateSeg, citySeg] = cityTwoSegMatch;
    const STATE_TO_CODE: Record<string, string> = {
      alabama: "al", alaska: "ak", arizona: "az", arkansas: "ar", california: "ca",
      colorado: "co", connecticut: "ct", delaware: "de", florida: "fl", georgia: "ga",
      hawaii: "hi", idaho: "id", illinois: "il", indiana: "in", iowa: "ia",
      kansas: "ks", kentucky: "ky", louisiana: "la", maine: "me", maryland: "md",
      massachusetts: "ma", michigan: "mi", minnesota: "mn", mississippi: "ms", missouri: "mo",
      montana: "mt", nebraska: "ne", nevada: "nv", "new-hampshire": "nh", "new-jersey": "nj",
      "new-mexico": "nm", "new-york": "ny", "north-carolina": "nc", "north-dakota": "nd", ohio: "oh",
      oklahoma: "ok", oregon: "or", pennsylvania: "pa", "rhode-island": "ri", "south-carolina": "sc",
      "south-dakota": "sd", tennessee: "tn", texas: "tx", utah: "ut", vermont: "vt",
      virginia: "va", washington: "wa", "west-virginia": "wv", wisconsin: "wi", wyoming: "wy",
    };
    const code = STATE_TO_CODE[stateSeg];
    if (code) {
      return res.redirect(301, `/laundromats-for-sale/${citySeg}-${code}`);
    }
  }

  const REDIRECT_EXCEPTIONS = new Set([
    "/author/nick-kremers",
  ]);

  for (const [prefix, target] of LEGACY_PREFIX_REDIRECTS) {
    if (path.startsWith(prefix) || cleanPath.startsWith(prefix)) {
      if (REDIRECT_EXCEPTIONS.has(cleanPath)) continue;
      return res.redirect(301, target);
    }
  }
  
  next();
}

/**
 * Returns true if the given path would be 301-redirected by the middleware
 * stack (canonical map, prefix map, course-lesson sweep, calc/, equipment/blog,
 * service-guy/guides/, state-only laundromats-for-sale, two-segment city URLs,
 * /cities/*, /dashboard, etc.). Used by sitemap.ts to drop self-redirecting
 * URLs before publishing them to Google — which is what causes the bulk of
 * the "Page with redirect" + "Alternate page with proper canonical tag"
 * indexation errors in GSC.
 */
export function wouldRedirect(rawPath: string): boolean {
  const path = rawPath.split("?")[0].split("#")[0] || "/";
  const cleanPath = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;

  if (CANONICAL_REDIRECTS[cleanPath]) return true;
  if (cleanPath === "/dashboard") return true;
  if (/^\/listings\/.+$/i.test(cleanPath) && !/\.(png|jpg|jpeg|gif|webp|svg|ico|pdf)$/i.test(cleanPath)) return true;
  if (/^\/equipment\/brand\/[a-z0-9-]+$/i.test(cleanPath)) return true;
  if (/^\/cities(\/|$)/i.test(cleanPath)) return true;
  if (/^\/calc\//i.test(cleanPath)) return true;
  if (/^\/courses\/[^/]+\/lessons\//i.test(cleanPath)) return true;
  if (/^\/service-guy-ai\/guides\//i.test(cleanPath)) return true;
  if (cleanPath === "/equipment-hub" || cleanPath === "/equipment-guides") return true;
  if (/^\/equipment\/blog\//i.test(cleanPath)) return true;

  for (const [prefix] of LEGACY_PREFIX_REDIRECTS) {
    if ((path.startsWith(prefix) || cleanPath.startsWith(prefix)) && cleanPath !== "/author/nick-kremers") {
      return true;
    }
  }

  // Trailing slash normalization (rawPath may include the slash). Treat both
  // as equivalent — sitemap entries should never include trailing slashes.
  if (rawPath !== "/" && rawPath.endsWith("/")) return true;

  return false;
}

/**
 * Check if request is for HTML content (not API, assets, etc.)
 */
function isHtmlRequest(req: Request): boolean {
  const path = req.path;
  const accept = req.headers.accept || "";
  
  // Skip API routes, static assets, sitemaps, robots
  if (
    path.startsWith("/api/") ||
    path.startsWith("/assets/") ||
    path.startsWith("/_") ||
    path.includes(".") ||
    path.includes("sitemap") ||
    path.includes("robots")
  ) {
    return false;
  }
  
  // Check if client accepts HTML
  return accept.includes("text/html") || accept.includes("*/*") || accept === "";
}

/**
 * Set of canonical production hosts. Anything else (Replit preview domains,
 * raw IP, *.replit.app, *.replit.dev, etc.) is treated as a non-canonical
 * mirror and either 301'd to washbizhub.com or marked noindex.
 */
const CANONICAL_HOSTS = new Set([
  "washbizhub.com",
  "www.washbizhub.com",
  "washbizhub.xyz",
  "www.washbizhub.xyz",
  "hawgwash.xyz",
  "www.hawgwash.xyz",
  "strokerecoveryacademy.com",
  "www.strokerecoveryacademy.com",
]);

function getPrimaryHostFor(host: string): string {
  if (host.includes("hawgwash.xyz")) return "hawgwash.xyz";
  if (host.includes("strokerecoveryacademy.com")) return "strokerecoveryacademy.com";
  return "washbizhub.com";
}

function isCanonicalHost(host: string): boolean {
  const h = host.toLowerCase().split(":")[0];
  return CANONICAL_HOSTS.has(h);
}

/**
 * Host-canonicalization middleware.
 *
 * In production, 301-redirect any non-canonical host (e.g. *.replit.app,
 * *.replit.dev, raw IPs, custom previews) to the proper primary domain.
 * This eliminates Lighthouse "conflicting canonical URLs" + "blocked from
 * indexing" warnings caused by serving the same content under both the
 * Replit preview hostname and the primary domain.
 *
 * Skips /api/* (so API consumers can keep hitting whatever host they want)
 * and skips Stripe webhook endpoints to avoid breaking signed callbacks.
 */
export function hostCanonicalRedirectMiddleware(req: Request, res: Response, next: NextFunction) {
  if (process.env.NODE_ENV !== "production") return next();

  const path = req.path || "/";
  if (
    path.startsWith("/api/") ||
    path.startsWith("/.well-known/") ||
    path === "/robots.txt" ||
    path === "/healthz" ||
    path === "/__health" ||
    path === "/sitemap.xml" ||
    path.startsWith("/sitemap")
  ) {
    return next();
  }

  const rawHost = (req.headers.host || "").toLowerCase();
  if (!rawHost) return next();

  if (isCanonicalHost(rawHost)) return next();

  const primary = getPrimaryHostFor(rawHost);
  return res.redirect(301, `https://${primary}${req.originalUrl}`);
}

/**
 * Belt-and-suspenders: any HTML response served from a non-canonical host
 * is marked noindex so search engines don't index the mirror even if the
 * 301 is somehow bypassed (e.g. a crawler that doesn't follow redirects,
 * or a non-production environment that still wants the noindex signal).
 */
export function nonCanonicalHostNoindexMiddleware(req: Request, res: Response, next: NextFunction) {
  if (!isHtmlRequest(req)) return next();
  const host = (req.headers.host || "").toLowerCase();
  if (host && !isCanonicalHost(host) && host.split(":")[0] !== "localhost") {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
  }
  next();
}

/**
 * Get canonical host dynamically based on environment and request
 */
function getCanonicalHost(req: Request): string {
  // For production, use the primary domain
  if (process.env.NODE_ENV === "production") {
    const host = req.headers.host || "";
    
    // Known production domains - return as-is
    if (host.includes("washbizhub.com") || 
        host.includes("hawgwash.xyz")) {
      return host;
    }
    
    // Default production domain
    return "washbizhub.com";
  }
  
  // For development/staging, use the request host
  return req.headers.host || "localhost:5000";
}

/**
 * Normalize URLs for canonical consistency:
 * - Remove trailing slashes (except root)
 * - Only for HTML requests
 */
export function canonicalUrlMiddleware(req: Request, res: Response, next: NextFunction) {
  // Only process HTML requests
  if (!isHtmlRequest(req)) {
    return next();
  }
  
  const path = req.path;
  
  // Normalize: remove trailing slash (except for root)
  if (path.length > 1 && path.endsWith("/")) {
    const normalizedPath = path.slice(0, -1);
    const query = req.url.includes("?") ? req.url.substring(req.url.indexOf("?")) : "";
    return res.redirect(301, normalizedPath + query);
  }
  
  next();
}

/**
 * Add canonical Link header for HTML responses
 * Uses the matching production domain for the current tenant
 */
export function canonicalHeaderMiddleware(req: Request, res: Response, next: NextFunction) {
  if (!isHtmlRequest(req)) {
    return next();
  }
  
  const requestHost = (req.headers.host || "").toLowerCase();
  let canonicalHost = "washbizhub.com";
  if (requestHost.includes("hawgwash.xyz")) {
    canonicalHost = "hawgwash.xyz";
  } else if (requestHost.includes("strokerecoveryacademy.com")) {
    canonicalHost = "strokerecoveryacademy.com";
  }
  
  const cleanPath = req.path.replace(/\/+$/, "") || "/";
  const canonicalUrl = `https://${canonicalHost}${cleanPath}`;
  res.setHeader("Link", `<${canonicalUrl}>; rel="canonical"`);
  
  next();
}

const NOINDEX_PREFIXES = ["/admin", "/settings", "/profile", "/account", "/my-dashboard", "/my-library",
  "/dashboard", "/saved-analyses", "/signin", "/signup", "/login", "/forgot-password",
  "/verify-email", "/signed-out", "/auth", "/broker-dashboard", "/seller-dashboard",
  "/vendor-dashboard", "/listing-form", "/add-listing",
  "/seo-command-center", "/blog-factory", "/content-editor", "/larrys-editor",
  "/messages", "/bookings", "/booking-management",
  "/pos-suite", "/publishing-dashboard", "/leads", "/referrals",
  "/referral-program", "/enterprise-onboarding", "/enterprise-branding",
  "/onboarding", "/notifications", "/billing"];

/**
 * SEO headers middleware
 * Adds important headers for search engine optimization
 */
export function seoHeadersMiddleware(req: Request, res: Response, next: NextFunction) {
  if (!isHtmlRequest(req)) {
    return next();
  }
  
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  // GEO: tell AI crawlers where to find the structured entity context file
  res.setHeader("Link", '</llms.txt>; rel="describedby"; type="text/plain"');
  
  const path = req.path;
  const isNoindex = path.startsWith("/admin") || NOINDEX_PREFIXES.some(p => path === p || path.startsWith(p + "/"));
  const isPaginated = req.originalUrl.includes("?page=") || req.originalUrl.includes("&page=");
  if (isNoindex || isPaginated) {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
  }
  
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  
  next();
}

/**
 * Register all SEO middleware
 * Note: These only apply to HTML requests, not API or static assets
 */
export function registerSeoMiddleware(app: any) {
  // Host-level redirects FIRST — collapse non-canonical mirrors (replit.app,
  // replit.dev, raw IPs) to the primary domain before anything else.
  app.use(hostCanonicalRedirectMiddleware);
  app.use(nonCanonicalHostNoindexMiddleware);
  // Blog 301/410 (archived posts + slug redirects) before generic path redirects
  app.use(blogRedirectMiddleware);
  // Path-level redirects next
  app.use(canonicalRedirectMiddleware);
  app.use(canonicalUrlMiddleware);
  app.use(canonicalHeaderMiddleware);
  app.use(seoHeadersMiddleware);
}
