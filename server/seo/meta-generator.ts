/**
 * SEO Meta Generator — Enterprise Grade Hardened
 * turns a route + registry entry into world-class meta tags.
 *
 * Per category, generates:
 *   - SEO title (≤60 chars, brand-suffixed when room)
 *   - Meta description (140-160 chars, value-first, action verb, AEO-style)
 *   - Keywords seed
 *   - JSON-LD schemas appropriate to the category
 *
 * Quality bar:
 *   - Never returns a generic "WashBizHub" placeholder
 *   - Never returns noindex by default — only when registry says so
 *   - Always includes brand somewhere in title for trust
 */

import {
  enforceTitle as sharedEnforceTitle,
  enforceDescription as sharedEnforceDescription,
  EEAT_DEFAULTS,
} from "@shared/seo-enforcement";
import type { RouteEntry, SeoCategory } from "./route-registry";
import { generateSchemaBundle, type SchemaBundleContext } from "./schema-generator";

const BASE_URL = "https://washbizhub.com";
const DEFAULT_OG_IMAGE = `${BASE_URL}/og-image.png`;
const BRAND = "WashBizHub";

/**
 * Build a per-page dynamic OG image URL using the existing /api/og-image
 * endpoint. Caller-supplied title and category produce a branded card with
 * the right copy for every public page.
 */
function buildDynamicOgImage(title: string, category: SeoCategory): string {
  try {
    const subMap: Partial<Record<SeoCategory, string>> = {
      cleanbi: "CLEANBI 17-Factor Location Intelligence",
      calculator: "Free Laundromat Calculator",
      equipment: "Commercial Laundry Equipment Intelligence",
      funding: "Laundromat Financing & SBA Loans",
      listing: "Laundromats For Sale Marketplace",
      "service-guy": "Service Guy AI — Laundromat Diagnostics",
      education: "Laundromat Industry Knowledge",
      community: "5,000+ Laundromat Owners Community",
      "ai-tool": "AI-Powered Laundromat Intelligence",
      "owner-tool": "Built for Laundromat Owners",
      location: "Laundromat Listings & Market Data",
      pos: "Laundromat POS & Operations",
      broker: "Laundromat Broker Directory",
      vendor: "Vendor & Distributor Directory",
      marketing: "WashBizHub Platform",
      legal: "WashBizHub",
      share: "Shared CLEANBI Score Card",
      tool: "Free Laundromat Tool",
      core: "WashBizHub — Laundromat Industry Platform",
    };
    const sub = subMap[category] || "WashBizHub";
    const cleanTitle = (title || "").substring(0, 80);
    const params = new URLSearchParams({
      title: cleanTitle,
      sub,
      format: "png",
    });
    return `${BASE_URL}/api/og-image?${params.toString()}`;
  } catch {
    return DEFAULT_OG_IMAGE;
  }
}

export interface GeneratedMeta {
  title: string;
  description: string;
  canonical: string;
  ogType: string;
  ogImage: string;
  author?: string;
  keywords?: string;
  noindex?: boolean;
  jsonLd?: string;
}

// ────────────────────────────────────────────────────────────────────────────
// Slug → Human title (smart cleanup)
// ────────────────────────────────────────────────────────────────────────────
const NORMALIZE_TERMS: Record<string, string> = {
  "ai": "AI",
  "api": "API",
  "atm": "ATM",
  "cac": "CAC",
  "cleanbi": "CLEANBI",
  "iot": "IoT",
  "ltv": "LTV",
  "pos": "POS",
  "qr": "QR",
  "roi": "ROI",
  "rok": "ROK",
  "sba": "SBA",
  "seo": "SEO",
  "tpd": "TPD",
  "wdf": "WDF",
  "us": "US",
  "usa": "USA",
  "vs": "vs",
  "and": "and",
  "or": "or",
  "of": "of",
  "the": "the",
  "for": "for",
  "to": "to",
  "in": "in",
  "on": "on",
};

const STOP_LOWERCASE = new Set(["a", "an", "and", "or", "of", "the", "for", "to", "in", "on", "vs"]);

function humanizeSlug(slug: string): string {
  if (!slug || typeof slug !== "string") return "";
  try {
    const words = slug.split(/[-_/]/).filter(Boolean);
    return words
      .map((word, i) => {
        const lower = word.toLowerCase();
        if (NORMALIZE_TERMS[lower]) return NORMALIZE_TERMS[lower];
        if (i > 0 && STOP_LOWERCASE.has(lower)) return lower;
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .join(" ");
  } catch {
    return slug;
  }
}

function lastSegment(path: string): string {
  if (!path || typeof path !== "string") return "";
  try {
    const parts = path.replace(/^\/+|\/+$/g, "").split("/");
    return parts[parts.length - 1] || "";
  } catch {
    return "";
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Category templates — each returns title + description + keywords
// ────────────────────────────────────────────────────────────────────────────
type CategoryTemplate = (humanName: string, slug: string) => {
  title: string;
  description: string;
  keywords: string[];
  ogType?: string;
};

const TEMPLATES: Record<SeoCategory, CategoryTemplate> = {
  core: (n) => ({
    title: `${n} | WashBizHub`,
    description: `${n} — part of the WashBizHub laundromat industry intelligence platform. Free tools, expert guides, and 35,000+ mapped locations to grow your laundromat business.`,
    keywords: [n.toLowerCase(), "WashBizHub", "laundromat platform"],
  }),

  cleanbi: (n) => ({
    title: `${n} — CLEANBI Laundromat Intelligence`,
    description: `${n}: WashBizHub's CLEANBI 17-factor scoring system grades any US address for laundromat viability in 30 seconds. Free preview — no signup required.`,
    keywords: [n.toLowerCase(), "CLEANBI", "laundromat location score", "site analysis", "demographics"],
  }),

  calculator: (n) => {
    const cleanedName = n.replace(/\s+Calculator\s*$/i, "").trim() || n;
    return {
      title: `${cleanedName} Calculator — Free Laundromat Tool | WashBizHub`,
      description: `Calculate ${cleanedName.toLowerCase()} in 60 seconds. Free, no signup required. Built for laundromat owners and buyers using real industry benchmarks.`,
      keywords: [`${cleanedName.toLowerCase()} calculator`, "laundromat calculator", "laundromat ROI", "laundromat valuation"],
    };
  },

  equipment: (n) => ({
    title: `${n} — Commercial Laundry Equipment | WashBizHub`,
    description: `${n}: Compare specs, pricing, and financing for commercial laundromat equipment from Dexter, Continental Girbau, Maytag, and more. Free dealer quotes.`,
    keywords: [n.toLowerCase(), "commercial laundry equipment", "Dexter washer", "Continental Girbau", "laundromat machines"],
  }),

  funding: (n) => ({
    title: `${n} — Laundromat Financing Options | WashBizHub`,
    description: `${n} for laundromat owners and buyers. SBA loans, equipment financing, working capital. Get matched with a vetted lender in 60 seconds — free, no obligation.`,
    keywords: [n.toLowerCase(), "laundromat financing", "SBA loan laundromat", "equipment financing", "laundromat business loan"],
  }),

  listing: (n) => ({
    title: `${n} — Laundromats For Sale | WashBizHub`,
    description: `${n}: Browse verified US laundromat listings with CLEANBI location scores, financials, equipment lists, and broker contact. New listings added daily.`,
    keywords: [n.toLowerCase(), "laundromats for sale", "buy laundromat", "coin laundry for sale", "laundromat marketplace"],
  }),

  "service-guy": (n) => ({
    title: `${n} — Service Guy AI Laundromat Repair | WashBizHub`,
    description: `${n} powered by Service Guy AI: diagnose washer/dryer issues in 60 seconds, look up error codes for 81 models across 15 brands. Free first lookup.`,
    keywords: [n.toLowerCase(), "laundromat repair", "washer error codes", "dryer error codes", "Dexter error codes", "commercial washer diagnostics"],
  }),

  education: (n) => ({
    title: `${n} — Laundromat Industry Guide | WashBizHub`,
    description: `${n}: Expert insights from 25+ years in the laundromat industry. Free guides, real data, and step-by-step playbooks for owners, buyers, and operators.`,
    keywords: [n.toLowerCase(), "laundromat guide", "laundromat business", "coin laundry tips", "laundromat education"],
  }),

  community: (n) => ({
    title: `${n} — Laundromat Owners Community | WashBizHub`,
    description: `${n}: Connect with 5,000+ verified laundromat owners, brokers, and operators. Real conversations on pricing, equipment, and acquisitions. Free to join.`,
    keywords: [n.toLowerCase(), "laundromat community", "laundromat forum", "laundromat owners", "coin laundry network"],
  }),

  vendor: (n) => ({
    title: `${n} — Laundromat Vendor Directory | WashBizHub`,
    description: `${n}: Find vetted laundromat suppliers, distributors, and service partners. Compare pricing, read reviews, and request quotes from 200+ verified vendors.`,
    keywords: [n.toLowerCase(), "laundromat vendor", "laundromat suppliers", "laundromat distributor", "commercial laundry supplier"],
  }),

  broker: (n) => ({
    title: `${n} — Laundromat Brokers | WashBizHub`,
    description: `${n}: Connect with vetted laundromat brokers nationwide. Browse current listings, verified financials, and broker reviews. Find your next acquisition.`,
    keywords: [n.toLowerCase(), "laundromat broker", "business broker laundromat", "buy laundromat", "laundromat acquisition"],
  }),

  "ai-tool": (n) => ({
    title: `${n} — AI Powered Laundromat Tool | WashBizHub`,
    description: `${n}: AI-powered intelligence for laundromat owners. Get instant insights, projections, and recommendations from 35,000+ data points. Pro $149/mo with a 30-day money-back guarantee.`,
    keywords: [n.toLowerCase(), "laundromat AI", "AI laundromat tools", "laundromat analytics", "WashBizHub AI"],
  }),

  "owner-tool": (n) => ({
    title: `${n} — Laundromat Owner Tool | WashBizHub`,
    description: `${n}: Built for laundromat owners. Track financials, monitor equipment, model scenarios, and grow profit. Pro $149/mo with a 30-day money-back guarantee.`,
    keywords: [n.toLowerCase(), "laundromat management", "laundromat owner tool", "laundromat dashboard", "coin laundry operations"],
  }),

  pos: (n) => ({
    title: `${n} — Laundromat POS System | WashBizHub`,
    description: `${n}: All-in-one POS, payments, and operations for laundromats. Card-system ready, machine networking, route scheduling. Free demo available.`,
    keywords: [n.toLowerCase(), "laundromat POS", "laundromat point of sale", "coin laundry POS", "laundromat payments"],
  }),

  location: (n) => ({
    title: `Laundromats For Sale in ${n} (2026 Listings) | WashBizHub`,
    description: `Browse laundromats for sale in ${n}. CLEANBI scores, verified financials, photos, and broker contact. New listings added daily. Free to browse.`,
    keywords: [`laundromats for sale ${n}`, `buy laundromat ${n}`, `coin laundry ${n}`, `${n} laundromat listings`],
  }),

  marketing: (n) => ({
    title: `${n} | WashBizHub`,
    description: `${n}: WashBizHub's intelligence platform built for the laundromat industry. CLEANBI 17-factor scoring, AI diagnostics, valuation tools, and 35,000+ locations.`,
    keywords: [n.toLowerCase(), "laundromat platform", "WashBizHub", "laundromat business intelligence"],
  }),

  legal: (n) => ({
    title: `${n} | WashBizHub`,
    description: `${n} for WashBizHub.com — the laundromat industry's intelligence platform. Read our policies and terms before using the platform.`,
    keywords: [n.toLowerCase(), "WashBizHub policy"],
  }),

  share: (n) => ({
    title: `Shared CLEANBI Score Card | WashBizHub`,
    description: `View this shared CLEANBI score card for any US laundromat address. 17-factor breakdown, demographics, competition, and revenue potential.`,
    keywords: ["CLEANBI score", "laundromat location grade", "shared site analysis"],
  }),

  tool: (n) => ({
    title: `${n} — Free Laundromat Tool | WashBizHub`,
    description: `${n}: Free laundromat industry tool from WashBizHub. Built on 25+ years of operator experience and 35,000+ mapped US locations.`,
    keywords: [n.toLowerCase(), "laundromat tool", "WashBizHub", "laundromat platform"],
  }),
};

// ────────────────────────────────────────────────────────────────────────────
// Public API
// ────────────────────────────────────────────────────────────────────────────
export function generateMeta(
  path: string,
  entry: RouteEntry,
  schemaContext?: SchemaBundleContext
): GeneratedMeta {
  try {
    if (entry.indexability === "noindex") {
      const slug = lastSegment(path);
      const human = humanizeSlug(slug || "Page");
      return {
        title: `${human} | ${BRAND}`,
        description: `${human} — ${BRAND} private workspace.`,
        canonical: `${BASE_URL}${path}`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      };
    }

    const slug = lastSegment(path) || "WashBizHub";
    const humanName = humanizeSlug(slug);
    const templateFn = TEMPLATES[entry.category] || TEMPLATES.core;
    const generated = templateFn(humanName, slug);

    const title = sharedEnforceTitle(entry.title ?? generated.title);
    const description = sharedEnforceDescription(entry.description ?? generated.description);
    const keywords = [...(entry.keywords ?? []), ...generated.keywords].join(", ");

    // Per-page dynamic OG image — branded, with this page's title baked in.
    const ogImage = buildDynamicOgImage(title, entry.category);

    // Per-category JSON-LD bundle (Organization + WebSite + Breadcrumbs +
    // WebPage + category-specific schema). Always emitted on indexable pages.
    const jsonLd = generateSchemaBundle(path, entry.category, { title, description }, schemaContext);

    return {
      title,
      description,
      canonical: `${BASE_URL}${path}`,
      ogType: generated.ogType ?? "website",
      ogImage,
      author: EEAT_DEFAULTS.primaryAuthor.name,
      keywords,
      noindex: false,
      jsonLd,
    };
  } catch (err: any) {
    console.error("[generateMeta] error generating meta for path:", path, err?.message || err);
    // Safe graceful fallback meta preventing server crashes
    return {
      title: `WashBizHub — Commercial Laundromat Intelligence & Tools`,
      description: `Grow your laundromat business with WashBizHub. Free valuation tools, CLEANBI location scores, equipment guides, and industry expertise.`,
      canonical: `${BASE_URL}${path}`,
      ogType: "website",
      ogImage: DEFAULT_OG_IMAGE,
      author: EEAT_DEFAULTS.primaryAuthor.name,
      noindex: false,
    };
  }
}