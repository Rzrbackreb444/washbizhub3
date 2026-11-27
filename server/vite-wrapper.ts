import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer, createLogger } from "vite";
import { type Server } from "http";
import viteConfig from "../vite.config";
import { nanoid } from "nanoid";
import { getMetaForUrl, injectMetaIntoHtml, getBodyContentForUrl, getLastModifiedForUrl } from "./ssr-meta";

const VALID_FIRST_SEGMENTS = new Set([
  "refund-policy", "refunds", "guarantee", "refund", "refund-yourself",
  "", "aadvantage-equipment", "blue-whale", "bluewhale", "bluewhaleusa", "blue-whale-equipment", "about-us", "academy", "account",
  "acquisitions-funding", "acquisition-legal-pack", "acquisition-memo", "acquisition-memo-demo", "acquisition-memo-landing", "acquisition-modeling", "oplbi", "oplbi-intake", "oplbi-success", "oplbi-status", "oplbi-calculator", "opl-valuation", "activity", "ad-builder", "add-listing", "add-listing-from-image", "my-memos", "my-reports", "find-my-purchases", "buyer-bundle",
  "admin", "admin-login", "advertise", "affiliate",
  "affiliate-dashboard", "ai-blogging", "ai-book-suite", "ai-command-center",
  "ai-consultation", "ai-consultation-council", "washbizhub-consulting", "ai-content-studio", "ai-media-studio",
  "all-features", "analysis-hub",
  "ask-larry", "atm-services", "auth", "become-a-laundromat-broker", "blog", "blog-factory", "laundromat-revenue-boosters",
  "book-ad-preview", "booking-management", "bookings", "book-machine", "book-studio",
  "break-even-calculator", "broker-dashboard", "broker-partners", "brokers",
  "broker-signup", "build-my-business", "bulk-analysis", "business-builder",
  "business-plan-generator", "buyers-guides",
  "cac-calculator", "calculator-builder",
  "calculator-marketplace", "calculators", "calculators-suite", "classifieds",
  "cleanbi-anywhere", "cleanbi-auto", "cleanbi-canada", "cleanbi-explorer", "cleanbi-share", "cleanbi-map", "cleanbi-market-report", "laundromats",
  "cleanbi-methodology", "cleanbi-reports", "command-center", "competitor-radar", "hood",
  "competitor-intelligence", "consultant-inquiry", "consultation", "sba-pack", "hood-report",
  "consulting-help", "contact", "share-your-story", "content-command-center", "content-editor", "content-empire",
  "courses", "customer-churn-predictor", "customer-portal", "customers", "dashboard",
  "dashboard-home", "deals", "delivery-route-optimizer", "demo", "demographic-clusterer", "demos",
  "design-studio", "design-studio-pro", "developers", "developer-portal", "dexter-equipment", "digital-showroom",
  "directory", "distributor-command-center", "distributor-locator", "distributors", "doctrine",
  "downtime-cost-calculator", "driver", "due-diligence-verifier", "enterprise-branding",
  "enterprise-onboarding", "enterprise-pricing", "equipment", "equipment-appraiser",
  "equipment-builder", "equipment-configurator", "equipment-diagnostics",
  "equipment-financing", "equipment-funding", "equipment-guides",
  "equipment-help", "equipment-marketplace", "equipment-matcher", "equipment-mix-optimizer",
  "equipment-wizard", "error-codes", "error-scanner", "evaluate", "events",
  "expansion-feasibility-scorecard", "expansion-planner", "facebook-group", "fault-classifier",
  "featured-listings", "features", "feedback", "financing-scenario-mixer", "for-buyers",
  "forensic-academy", "forgot-password", "for-owners", "for-sellers", "forum", "free-grade-for-video",
  "funding", "funding-help", "funding-matcher",
  "get-started", "gokapital", "help-center", "how-can-we-help", "how-to-start-laundromat",
  "industry-benchmarks", "industry-events", "insurance-partners", "investors", "iot-dashboard",
  "join-directory", "labor-calculator", "landing", "larry-larsen", "larrys-academy",
  "larrys-command-center", "larrys-content-empire", "larrys-editor", "laundromat-ai",
  "laundromat-bible", "laundromat-business-plan",
  "laundromat-due-diligence", "laundromat-equipment-comparison", "laundromat-equipment-repair",
  "laundromat-expert", "laundromat-financing", "laundromat-listings",
  "laundromat-location-analysis", "laundromat-locator",
  "laundromat-startup-cost-calculator", "laundromat-startup-guides",
  "laundromat-valuation", "laundry-order", "lead-qualifier", "leads", "learn", "learning",
  "legal-disclaimer", "list-business", "list-equipment", "listing", "listing-form",
  "list-on-washbizhub", "list-services", "list-supplies", "list-your-laundromat",
  "loan-calculator", "location-reports", "login", "ltv-cac-dashboard", "lease-grader", "legal-doc", "sign-in", "sign-up", "signed-out",
  "ltv-calculator", "market-gap-finder", "marketing-attribution", "marketing-loyalty",
  "market-report", "matcher", "media-studio",
  "messages", "my-dashboard", "my-library", "network", "new-to-laundromats",
  "on-premise-laundry", "operate", "opl", "order", "our-partnership", "outcome-feedback",
  "owner-command-center", "partner", "parts",
  "parts-inventory", "parts-store", "plan", "platform-directory", "playbook",
  "pos-landing", "pos-suite", "pricing",
  "pricing-elasticity", "credits", "privacy-policy", "products", "profile",
  "publishing-dashboard", "qr-generator", "qualifier", "qualify", "real-estate-financing",
  "referral-program", "referrals", "repair-guide", "reports", "report-success", "memo-success", "resources",
  "revenue-diversification-planner", "roi-calculator", "roi-calculator-advanced",
  "roi-calculator-enhanced", "route-optimization", "route-profit-optimizer",
  "sample-demographics-report", "saved-analyses", "sba-lender-pack", "sba-loans", "sba-readiness", "landlord-prospectus", "project-binder",
  "score-history", "sell-laundromat", "sell-my-laundromat", "seller-dashboard",
  "sell-your-laundromat", "seo-command-center", "seo-optimizer", "service",
  "service-ai-demo", "service-guy", "service-guy-admin", "service-guy-ai", "service-guy-demo",
  "service-guy-pricing",
  "service-tech-academy", "settings", "showroom", "signed-out", "signin", "signup",
  "simulator", "single-analysis", "smart-location-scout", "sra", "staffing-level-calculator", "start",
  "startup-funding", "subscribe", "subscription-success", "superstore", "templates",
  "template-vault", "terms-of-service", "tpd-calculator", "track",
  "upload-testimonial", "utility-bill-auditor", "utility-bill-scanner", "utility-calculator",
  "utility-load-forecaster", "utility-rate-forecaster", "valuation", "valuation-calculator", "vault",
  "vendor-dashboard", "vendor-form", "vendors", "verify-email",
  "wdf-efficiency-calculator", "wdf-margin-master", "wdf-pricing-optimizer", "website-builder",
  "website-templates", "what-if-analysis", "why", "why-washbizhub", "working-capital-financing",
  "size-guides", "opl-solutions", "funding-wizard-page",
  "kremers-laundry-equipment", "community", "showcase", "transparency",
  "laundromat-acquisition-system", "jobs", "author", "author-nick-kremers",
  "startup-cost-estimator", "laundromat-planner", "laundromat-plan", "consult", "store-showcase",
  "laundromat-statistics", "laundromat-attendant-salary",
  "laundromat-industry-report-2026", "widget",
  "billing", "notifications", "onboarding", "deal-alerts",
  "analyze-listing", "retool-calculator", "wdf-pricing", "size-wizard",
  "commercial-washer-appraiser",
  "laundromat-due-diligence-checklist-pdf",
  "compare-listings", "laundromat-industry-statistics", "equipment-hub",
  "laundromat-for-sale", "laundromats-for-sale", "buy-laundromat",
  "buy-coin-laundry", "laundromat-lease-checklist", "laundromat-loi-template",
  "laundromat-operations-checklist", "laundromat-roi-calculator",
  "machine-scanner", "equipment-vault", "saved-listings", "my-laundromat", "my-profile", "sitescore", "vertical-explorer",
  "marketplace", "marketplace-landing", "courses-landing",
  "consultation-landing", "fast-cash-funding", "fund",
  "affiliate-blogs", "api-docs", "book", "broker",
  "calculator", "buy", "sell", "seo", "tools", "shop", "r",
  "laundromat-expert", "locator", "disclaimer", "legal-disclaimer",
  "terms", "privacy", "sms-consent", "about", "unsubscribe", "help-center",
  "advertising", "digital-showroom", "directory",
  "equipment-for-sale", "equipment-guides", "error-scanner",
  "funding-hub", "acquisition-success",
  "methodology", "success-stories", "calc", "potential-value-calculator",
  "post-purchase-proforma", "owner", "seller", "real-estate-funding",
  "sba-loan-checker", "tech-dashboard", "machine", "aadvantage",
  "parts-catalogue", "listings", "cleanbi", "buyer",
  "sell-laundromat", "landing", "learning",
  "admin-perfection-runs", "ai-consultant", "buyer-messaging", "contact-sales",
  "funding-wizard", "help", "listings-hub", "search", "support", "user-dashboard",
  "vendor-inventory", "vendor-orders", "vendor-products", "vendor-settings",
  "what-if", "account-subscription",
]);

import { db } from "./db";
import { blogPosts, listings, diagnosticCodes } from "@shared/schema";
import { eq, or } from "drizzle-orm";

function isKnownValidSegment(url: string): boolean {
  const cleanUrl = url.split("?")[0].split("#")[0].replace(/\/+$/, "");
  if (cleanUrl === "" || cleanUrl === "/") return true;
  const firstSegment = cleanUrl.split("/")[1]?.toLowerCase() || "";
  return VALID_FIRST_SEGMENTS.has(firstSegment);
}

async function getHttpStatus(url: string): Promise<number> {
  const cleanUrl = url.split("?")[0].split("#")[0].replace(/\/+$/, "");

  const blogMatch = cleanUrl.match(/^\/blog\/([^/]+)$/);
  if (blogMatch) {
    const slug = decodeURIComponent(blogMatch[1]);
    try {
      const result = await Promise.race([
        db.select({ id: blogPosts.id }).from(blogPosts).where(eq(blogPosts.slug, slug)).limit(1),
        new Promise<any[]>((resolve) => setTimeout(() => resolve([{ id: "timeout" }]), 2000)),
      ]);
      return result.length > 0 ? 200 : 404;
    } catch {
      return 200;
    }
  }

  const listingMatch = cleanUrl.match(/^\/listings?\/([^/]+)$/);
  if (listingMatch) {
    const idOrSlug = decodeURIComponent(listingMatch[1]);
    if (idOrSlug === "edit") return 200;
    try {
      const result = await Promise.race([
        db.select({ id: listings.id }).from(listings).where(
          or(eq(listings.id, idOrSlug), eq(listings.slug, idOrSlug))
        ).limit(1),
        new Promise<any[]>((resolve) => setTimeout(() => resolve([{ id: "timeout" }]), 2000)),
      ]);
      return result.length > 0 ? 200 : 404;
    } catch {
      return 200;
    }
  }

  const errorCodeBrandMatch = cleanUrl.match(/^\/error-codes\/brand\/([^/]+)$/);
  if (errorCodeBrandMatch) {
    const brandSlug = decodeURIComponent(errorCodeBrandMatch[1]);
    try {
      const { count, sql: sqlFn } = await import('drizzle-orm');
      const [result] = await Promise.race([
        db.select({ cnt: count() }).from(diagnosticCodes)
          .where(sqlFn`LOWER(REGEXP_REPLACE(REGEXP_REPLACE(${diagnosticCodes.manufacturer}, '[^a-zA-Z0-9]+', '-', 'g'), '^-+|-+$', '')) = ${brandSlug}`),
        new Promise<any[]>((resolve) => setTimeout(() => resolve([{ cnt: 0 }]), 2000)),
      ]);
      return Number(result?.cnt || 0) > 0 ? 200 : 404;
    } catch {
      return 200;
    }
  }

  const errorCodeMatch = cleanUrl.match(/^\/error-codes\/([^/]+)$/);
  if (errorCodeMatch) {
    const slugOrCode = decodeURIComponent(errorCodeMatch[1]);
    if (slugOrCode === "brand") return 200;
    try {
      const result = await Promise.race([
        db.select({ id: diagnosticCodes.id }).from(diagnosticCodes).where(
          or(eq(diagnosticCodes.slug, slugOrCode), eq(diagnosticCodes.code, slugOrCode))
        ).limit(1),
        new Promise<any[]>((resolve) => setTimeout(() => resolve([{ id: "timeout" }]), 2000)),
      ]);
      return result.length > 0 ? 200 : 404;
    } catch {
      return 200;
    }
  }

  const equipBrandMatch = cleanUrl.match(/^\/equipment\/([a-z][a-z0-9-]+)$/);
  if (equipBrandMatch && equipBrandMatch[1] !== "compare" && equipBrandMatch[1] !== "blog" && equipBrandMatch[1] !== "brand") {
    try {
      const { getBrandBySlug } = await import("../client/src/data/equipment-brands");
      return getBrandBySlug(equipBrandMatch[1]) ? 200 : 404;
    } catch { return 200; }
  }

  const equipBrandPathMatch = cleanUrl.match(/^\/equipment\/brand\/([a-z][a-z0-9-]+)$/);
  if (equipBrandPathMatch) {
    try {
      const { getBrandBySlug } = await import("../client/src/data/equipment-brands");
      return getBrandBySlug(equipBrandPathMatch[1]) ? 200 : 404;
    } catch { return 200; }
  }

  const equipCompareMatch = cleanUrl.match(/^\/equipment\/compare\/([a-z][a-z0-9-]+)$/);
  if (equipCompareMatch) {
    try {
      const { ALL_COMPARISON_SLUGS } = await import("../client/src/data/equipment-comparisons");
      return ALL_COMPARISON_SLUGS.includes(equipCompareMatch[1]) ? 200 : 404;
    } catch { return 200; }
  }

  const cityForSaleMatch = cleanUrl.match(/^\/laundromats-for-sale\/([a-z0-9-]+)$/);
  if (cityForSaleMatch) {
    try {
      const { CITY_FOR_SALE_DATA } = await import("../client/src/data/city-for-sale-data");
      return (CITY_FOR_SALE_DATA as Record<string, unknown>)[cityForSaleMatch[1]] ? 200 : 404;
    } catch { return 200; }
  }

  const cityForSaleStateCityMatch = cleanUrl.match(/^\/laundromats-for-sale\/([a-z-]+)\/([a-z0-9-]+)$/);
  if (cityForSaleStateCityMatch) {
    try {
      const { CITY_FOR_SALE_DATA } = await import("../client/src/data/city-for-sale-data");
      const data = CITY_FOR_SALE_DATA as Record<string, { stateCode?: string; state?: string; city?: string }>;
      const [, stateSlug, citySlug] = cityForSaleStateCityMatch;
      const found = Object.values(data).some(d => {
        const sc = String(d.stateCode || "").toLowerCase();
        const sn = String(d.state || "").toLowerCase().replace(/\s+/g, "-");
        const cn = String(d.city || "").toLowerCase().replace(/\s+/g, "-");
        return (sc === stateSlug || sn === stateSlug) && cn === citySlug;
      });
      return found ? 200 : 404;
    } catch { return 200; }
  }

  // Public CLEANBI shared grade card — /r/:slug
  // Look up the share before declaring 404 so legitimate shareable links
  // resolve as 200 (which is required for social link unfurling and SEO).
  const shareMatch = cleanUrl.match(/^\/r\/([A-Za-z0-9_-]+)(?:\/card)?$/);
  if (shareMatch) {
    try {
      const { cleanbiPublicShares } = await import("@shared/schema");
      const result = await Promise.race([
        db.select({ id: cleanbiPublicShares.id })
          .from(cleanbiPublicShares)
          .where(eq(cleanbiPublicShares.shareSlug, shareMatch[1]))
          .limit(1),
        new Promise<any[]>((resolve) => setTimeout(() => resolve([{ id: "timeout" }]), 2000)),
      ]);
      return result.length > 0 ? 200 : 404;
    } catch {
      return 200;
    }
  }

  return isKnownValidSegment(url) ? 200 : 404;
}

const viteLogger = createLogger();

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: false,
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      },
    },
    server: serverOptions,
    appType: "custom",
  });

  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html",
      );

      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`,
      );

      let lastModified: Date | null = null;
      try {
        const [metaTags, bodyContent, lm] = await Promise.all([
          getMetaForUrl(url),
          getBodyContentForUrl(url),
          getLastModifiedForUrl(url),
        ]);
        lastModified = lm;
        const mainFallbackDev = '<main id="main-content" role="main" aria-label="Page content"></main>';
        if (metaTags) {
          template = injectMetaIntoHtml(template, metaTags, bodyContent || mainFallbackDev);
        } else {
          template = template.replace("<!--SSR_BODY_CONTENT-->", bodyContent || mainFallbackDev);
        }
      } catch (metaErr: any) {
        console.error("[SSR-Meta] Error:", metaErr?.message || metaErr);
      }

      const page = await vite.transformIndexHtml(url, template);
      const statusCode = await getHttpStatus(url);
      const headers: Record<string, string> = { "Content-Type": "text/html" };
      if (lastModified) {
        headers["Last-Modified"] = lastModified.toUTCString();
        const ims = req.headers["if-modified-since"];
        if (ims && new Date(ims).getTime() >= Math.floor(lastModified.getTime() / 1000) * 1000) {
          return res.status(304).end();
        }
      }
      res.status(statusCode).set(headers).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  // Vite build output is at `dist/public` from the project root, not `server/public`
  const distPath = path.resolve(import.meta.dirname, "..", "dist", "public");

  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(express.static(distPath, { index: false }));

  let cachedIndexHtml: string | null = null;
  let buildMtime: Date | null = null;
  try {
    const indexPath = path.resolve(distPath, "index.html");
    cachedIndexHtml = fs.readFileSync(indexPath, "utf-8");
    buildMtime = fs.statSync(indexPath).mtime;
  } catch {}

  app.use("*", async (req, res) => {
    const indexPath = path.resolve(distPath, "index.html");
    try {
      let html = cachedIndexHtml || await fs.promises.readFile(indexPath, "utf-8");
      let lastModified: Date | null = null;
      try {
        // All three SSR lookups race against timeouts so a slow DB (cold
        // start while seeders hammer the pool, or transient Neon latency)
        // never hangs the `/` request past the deploy health-check budget.
        // Body falls back to the empty <main> placeholder on timeout —
        // same fallback already used when meta times out.
        const [bodyContent, metaTags, lm] = await Promise.all([
          Promise.race([
            getBodyContentForUrl(req.originalUrl),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000)),
          ]),
          Promise.race([
            getMetaForUrl(req.originalUrl),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000)),
          ]),
          Promise.race([
            getLastModifiedForUrl(req.originalUrl),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 500)),
          ]),
        ]);
        lastModified = lm;
        const mainFallback = '<main id="main-content" role="main" aria-label="Page content"></main>';
        if (metaTags) {
          html = injectMetaIntoHtml(html, metaTags, bodyContent || mainFallback);
        } else {
          html = html.replace("<!--SSR_BODY_CONTENT-->", bodyContent || mainFallback);
          // Timeout fallback: inject path-specific canonical so every page
          // always gets its own canonical, even when DB is slow
          const cleanPath = req.originalUrl.split("?")[0].replace(/\/$/, "") || "/";
          const fallbackCanonical = `https://washbizhub.com${cleanPath}`;
          html = html.replace(
            /<link rel="canonical" href="[^"]*">/,
            `<link rel="canonical" href="${fallbackCanonical}">`
          );
        }
      } catch {}
      const statusCode = await getHttpStatus(req.originalUrl);
      // Floor Last-Modified against the actual index.html build mtime so a deploy
      // always invalidates cached HTML — otherwise browsers/CDNs holding old HTML
      // (e.g. Facebook in-app browser) send If-Modified-Since with the old data
      // mtime, get 304, keep the stale HTML, and request a JS chunk hash that no
      // longer exists ("Importing a module script failed" boundary errors).
      const effectiveLastModified =
        buildMtime && (!lastModified || buildMtime > lastModified) ? buildMtime : lastModified;
      if (effectiveLastModified) {
        res.setHeader("Last-Modified", effectiveLastModified.toUTCString());
        const ims = req.headers["if-modified-since"];
        if (ims && new Date(ims).getTime() >= Math.floor(effectiveLastModified.getTime() / 1000) * 1000) {
          return res.status(304).end();
        }
      }
      res.status(statusCode).set({
        "Content-Type": "text/html",
        // Never let browsers or CDNs cache index.html. After a deploy the
        // chunk hashes change; a stale HTML referencing old hashes produces
        // "Importing a module script failed" error-boundary crashes. `no-cache`
        // forces revalidation on every navigation (IMS/304 keeps it fast when
        // unchanged); `must-revalidate` prevents stale-while-revalidate bypasses.
        "Cache-Control": "no-cache, must-revalidate",
        "Vary": "Accept-Encoding",
      }).end(html);
    } catch {
      res.sendFile(indexPath);
    }
  });
}
