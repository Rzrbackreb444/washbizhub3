/**
 * SEO Route Registry — Enterprise Grade Hardened
 * Single source of truth for every public route.
 *
 * Powers:
 *   - Auto meta generation (server/seo/meta-generator.ts)
 *   - Sitemap generation (server/sitemap.ts)
 *   - Admin SEO dashboard (server/seo/admin-routes.ts)
 *
 * Resolution order (lowest priority first):
 *   1) Pattern-based default category (broad rules below)
 *   2) Explicit per-path overrides (EXPLICIT_ROUTES)
 *   3) Hand-curated pages already in ssr-meta.ts STATIC_PAGE_META (these still win)
 *
 * Indexability rules:
 *   - Anything matching NOINDEX_PATTERNS is noindex (admin, auth, dashboards, drafts, etc.)
 *   - Everything else is indexable by default — never silently noindex an unconfigured route
 */

export type SeoCategory =
  | "core"
  | "cleanbi"
  | "calculator"
  | "equipment"
  | "funding"
  | "listing"
  | "service-guy"
  | "education"
  | "community"
  | "vendor"
  | "broker"
  | "ai-tool"
  | "owner-tool"
  | "pos"
  | "location"
  | "marketing"
  | "legal"
  | "share"
  | "tool";

export type SeoIntent = "informational" | "commercial" | "transactional" | "navigational";

export type Indexability = "index" | "noindex" | "dynamic";

export interface RouteEntry {
  /** Canonical category, drives meta + schema templates */
  category: SeoCategory;
  /** User intent — informs description tone & schema (Article vs Product vs SoftwareApplication) */
  intent: SeoIntent;
  /** Sitemap priority 0.0-1.0; calculator default 0.7, hub 0.9, money page 0.95+ */
  priority?: number;
  /** Sitemap changefreq */
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  /** Override the auto-derived human title (rare — most routes do fine with auto-derivation) */
  title?: string;
  /** Override the auto-derived description */
  description?: string;
  /** Extra keyword seeds appended to category defaults */
  keywords?: string[];
  /** Indexability — defaults to "index" if omitted */
  indexability?: Indexability;
  /** True if path includes dynamic segments (:slug, :id) — excluded from static sitemap */
  dynamic?: boolean;
}

// ────────────────────────────────────────────────────────────────────────────
// NOINDEX patterns — admin/auth/dashboard/private/drafts/internal
// ────────────────────────────────────────────────────────────────────────────
export const NOINDEX_PATTERNS: RegExp[] = [
  /^\/admin(\/|$)/,
  /^\/admin-login$/,
  /^\/auth(\/|$)/,
  /^\/sign[-]?in$/,
  /^\/sign[-]?up$/,
  /^\/login$/,
  /^\/forgot-password$/,
  /^\/verify-email$/,
  /^\/signed-out$/,
  /^\/onboarding$/,
  /^\/dashboard(\/|$)/,
  /^\/dashboard-home$/,
  /^\/my-dashboard$/,
  /^\/my-library$/,
  /^\/profile(\/|$)/,
  /^\/account(\/|$|-)/,
  /^\/settings$/,
  /^\/notifications$/,
  /^\/billing$/,
  /^\/messages(\/|$)/,
  /^\/bookings$/,
  /^\/booking-management$/,
  /^\/saved-/,
  /^\/credits\//,
  /^\/report-success$/,
  /^\/sba-lender-pack\/success$/,
  /^\/landlord-prospectus\/success$/,
  /^\/project-binder\/success$/,
  /^\/admin\/document-orders$/,
  /^\/acquisition-success$/,
  /^\/leads$/,
  /^\/referrals$/,
  /^\/referral-program$/,
  /^\/affiliate-dashboard$/,
  /^\/broker-dashboard$/,
  /^\/seller-dashboard$/,
  /^\/vendor-dashboard$/,
  /^\/buyer\/dashboard$/,
  /^\/buyer\/comparison\//,
  /^\/buyer\/messages\//,
  /^\/buyer-messaging$/,
  /^\/customer-portal$/,
  /^\/tech-dashboard$/,
  /^\/iot-dashboard$/,
  /^\/user-dashboard$/,
  /^\/affiliate$/,
  /^\/listing-form$/,
  /^\/add-listing/,
  /^\/vendor-form$/,
  /^\/vendor-products(\/|$)/,
  /^\/vendor-orders$/,
  /^\/vendor-inventory$/,
  /^\/vendor-settings$/,
  /^\/broker\/profile/,
  /^\/broker-signup$/,
  /^\/become-a-laundromat-broker$/,
  /^\/qualifier$/,
  /^\/lead-qualifier$/,
  /^\/consultant-inquiry$/,
  /^\/classifieds\/submit$/,
  /^\/forum\/new$/,
  /^\/enterprise-onboarding$/,
  /^\/enterprise-branding(\/|$)/,
  /^\/command-center$/,
  /^\/seo-command-center$/,
  /^\/ai-command-center$/,
  /^\/larrys-command-center$/,
  /^\/distributor-command-center$/,
  /^\/content-command-center$/,
  /^\/blog-factory$/,
  /^\/content-editor(\/|$)/,
  /^\/larrys-editor$/,
  /^\/publishing-dashboard$/,
  /^\/calculator-builder$/,
  /^\/roi-calculator-advanced$/,
  /^\/roi-calculator-enhanced$/,
  /^\/ad-builder$/,
  /^\/book-ad-preview$/,
  /^\/widget(\/|$)/,
  /^\/track\//,
  /^\/unsubscribe$/,
  /^\/feedback$/,
  /^\/legal-disclaimer$/,
  /^\/laundromat-ai$/, 
  /^\/compare-listings$/, 
  /^\/jobs(\/|$)/, 
  /^\/community\/jobs(\/|$)/,
  /^\/seo-optimizer$/,
];

export function isNoindexPath(path: string): boolean {
  if (!path || typeof path !== "string") return true;
  return NOINDEX_PATTERNS.some((re) => re.test(path));
}

// ────────────────────────────────────────────────────────────────────────────
// Pattern-based category defaults — applied when no explicit override exists
// ────────────────────────────────────────────────────────────────────────────
interface CategoryRule {
  pattern: RegExp;
  category: SeoCategory;
  intent: SeoIntent;
  priority: number;
  changefreq?: RouteEntry["changefreq"];
  dynamic?: boolean;
}

export const CATEGORY_RULES: CategoryRule[] = [
  // ─── Public share routes (high priority — viral loop) ───
  { pattern: /^\/r\/[^/]+$/, category: "share", intent: "navigational", priority: 0.6, changefreq: "weekly", dynamic: true },
  { pattern: /^\/r\/[^/]+\/card$/, category: "share", intent: "navigational", priority: 0.4, changefreq: "weekly", dynamic: true },

  // ─── CLEANBI — flagship product ───
  { pattern: /^\/cleanbi-explorer$/, category: "cleanbi", intent: "transactional", priority: 1.0, changefreq: "daily" },
  { pattern: /^\/cleanbi-map$/, category: "cleanbi", intent: "informational", priority: 0.95, changefreq: "daily" },
  { pattern: /^\/cleanbi-reports$/, category: "cleanbi", intent: "transactional", priority: 0.9, changefreq: "weekly" },
  { pattern: /^\/cleanbi(-|$)/, category: "cleanbi", intent: "informational", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/cleanbi\/[^/]+\/[^/]+$/, category: "location", intent: "informational", priority: 0.7, changefreq: "weekly", dynamic: true },

  // ─── Service Guy AI ───
  { pattern: /^\/service-guy/, category: "service-guy", intent: "transactional", priority: 0.9, changefreq: "weekly" },
  { pattern: /^\/error-codes$/, category: "service-guy", intent: "informational", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/error-codes\/[^/]+$/, category: "service-guy", intent: "informational", priority: 0.7, changefreq: "monthly", dynamic: true },
  { pattern: /^\/error-scanner$/, category: "service-guy", intent: "transactional", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/repair-guide$/, category: "service-guy", intent: "informational", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/equipment-diagnostics$/, category: "service-guy", intent: "transactional", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/fault-classifier$/, category: "service-guy", intent: "transactional", priority: 0.75, changefreq: "weekly" },

  // ─── Calculators — long-tail SEO gold ───
  { pattern: /^\/calculators(\/|$)/, category: "calculator", intent: "informational", priority: 0.9, changefreq: "weekly" },
  { pattern: /^\/calc\//, category: "calculator", intent: "informational", priority: 0.7, changefreq: "monthly", dynamic: true },
  { pattern: /^\/calculator(-|$)/, category: "calculator", intent: "informational", priority: 0.8, changefreq: "monthly" },
  { pattern: /-calculator(-|$)/, category: "calculator", intent: "informational", priority: 0.8, changefreq: "monthly" },
  { pattern: /^\/calculator-marketplace$/, category: "calculator", intent: "informational", priority: 0.7, changefreq: "weekly" },
  { pattern: /^\/calculators-suite$/, category: "calculator", intent: "informational", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/landing\/.*calculator$/, category: "calculator", intent: "commercial", priority: 0.75, changefreq: "monthly" },

  // ─── Equipment ───
  { pattern: /^\/equipment$/, category: "equipment", intent: "commercial", priority: 0.95, changefreq: "weekly" },
  { pattern: /^\/equipment\/blog$/, category: "education", intent: "informational", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/equipment\/blog\/[^/]+$/, category: "education", intent: "informational", priority: 0.7, changefreq: "monthly", dynamic: true },
  { pattern: /^\/equipment\/compare\/[^/]+$/, category: "equipment", intent: "commercial", priority: 0.7, changefreq: "monthly", dynamic: true },
  { pattern: /^\/equipment\/[^/]+$/, category: "equipment", intent: "commercial", priority: 0.75, changefreq: "monthly", dynamic: true },
  { pattern: /^\/equipment-/, category: "equipment", intent: "commercial", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/parts(\/|$)/, category: "equipment", intent: "commercial", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/parts-/, category: "equipment", intent: "commercial", priority: 0.7, changefreq: "weekly" },
  { pattern: /^\/aadvantage/, category: "equipment", intent: "commercial", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/dexter-equipment$/, category: "equipment", intent: "commercial", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/kremers-laundry-equipment$/, category: "equipment", intent: "commercial", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/commercial-washer-appraiser$/, category: "equipment", intent: "transactional", priority: 0.9, changefreq: "weekly" },
  { pattern: /^\/equipment-appraiser$/, category: "equipment", intent: "transactional", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/machine-scanner$/, category: "equipment", intent: "transactional", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/laundromat-equipment-/, category: "equipment", intent: "commercial", priority: 0.8, changefreq: "weekly" },

  // ─── Funding ───
  { pattern: /^\/funding$/, category: "funding", intent: "commercial", priority: 0.9, changefreq: "weekly" },
  { pattern: /^\/funding\//, category: "funding", intent: "commercial", priority: 0.75, changefreq: "monthly" },
  { pattern: /^\/funding-/, category: "funding", intent: "commercial", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/sba-/, category: "funding", intent: "commercial", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/(real-estate|equipment|fast-cash|working-capital|startup|acquisitions)-(financing|funding|loans?)$/, category: "funding", intent: "commercial", priority: 0.8, changefreq: "monthly" },
  { pattern: /^\/laundromat-financing$/, category: "funding", intent: "commercial", priority: 0.85, changefreq: "monthly" },
  { pattern: /^\/(gokapital|insurance-partners)$/, category: "funding", intent: "commercial", priority: 0.7, changefreq: "monthly" },

  // ─── Listings / marketplace ───
  { pattern: /^\/laundromat-listings$/, category: "listing", intent: "transactional", priority: 0.95, changefreq: "daily" },
  { pattern: /^\/laundromats?-for-sale$/, category: "listing", intent: "transactional", priority: 0.95, changefreq: "daily" },
  { pattern: /^\/laundromats-for-sale\/[a-z-]+$/, category: "location", intent: "transactional", priority: 0.85, changefreq: "weekly", dynamic: true },
  { pattern: /^\/laundromats\/[a-z-]+\/[a-z0-9-]+$/, category: "location", intent: "informational", priority: 0.7, changefreq: "weekly", dynamic: true },
  { pattern: /^\/laundromats\/[a-z-]+\/\d{5}$/, category: "location", intent: "informational", priority: 0.7, changefreq: "weekly", dynamic: true },
  { pattern: /^\/listings?\/[^/]+$/, category: "listing", intent: "transactional", priority: 0.8, changefreq: "weekly", dynamic: true },
  { pattern: /^\/marketplace$/, category: "listing", intent: "transactional", priority: 0.9, changefreq: "daily" },
  { pattern: /^\/equipment-marketplace$/, category: "listing", intent: "transactional", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/buy(-|$)/, category: "listing", intent: "commercial", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/sell(-|$)/, category: "listing", intent: "commercial", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/featured-listings$/, category: "listing", intent: "transactional", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/list-your-laundromat$/, category: "listing", intent: "transactional", priority: 0.75, changefreq: "monthly" },
  { pattern: /^\/classifieds$/, category: "listing", intent: "transactional", priority: 0.7, changefreq: "weekly" },
  { pattern: /^\/analyze-listing$/, category: "listing", intent: "transactional", priority: 0.95, changefreq: "weekly" },
  { pattern: /^\/laundromat-acquisition-system$/, category: "listing", intent: "transactional", priority: 0.85, changefreq: "monthly" },
  { pattern: /^\/oplbi$/, category: "listing", intent: "transactional", priority: 0.9, changefreq: "weekly" },
  { pattern: /^\/oplbi-calculator$/, category: "owner-tool", intent: "transactional", priority: 0.8, changefreq: "monthly" },
  { pattern: /^\/laundromat-due-diligence/, category: "listing", intent: "informational", priority: 0.8, changefreq: "monthly" },
  { pattern: /^\/sample-demographics-report$/, category: "listing", intent: "informational", priority: 0.7, changefreq: "monthly" },

  // ─── Education ───
  { pattern: /^\/blog$/, category: "education", intent: "informational", priority: 0.9, changefreq: "daily" },
  { pattern: /^\/blog\/[^/]+$/, category: "education", intent: "informational", priority: 0.7, changefreq: "monthly", dynamic: true },
  { pattern: /^\/blog\/state\//, category: "education", intent: "informational", priority: 0.6, changefreq: "weekly", dynamic: true },
  { pattern: /^\/blog\/tag\//, category: "education", intent: "informational", priority: 0.5, changefreq: "weekly", dynamic: true },
  { pattern: /^\/courses$/, category: "education", intent: "commercial", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/courses-landing$/, category: "education", intent: "commercial", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/courses\//, category: "education", intent: "commercial", priority: 0.6, changefreq: "monthly", dynamic: true },
  { pattern: /^\/academy$/, category: "education", intent: "informational", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/larrys-academy$/, category: "education", intent: "informational", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/forensic-academy$/, category: "education", intent: "informational", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/doctrine$/, category: "education", intent: "informational", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/doctrine\//, category: "education", intent: "informational", priority: 0.7, changefreq: "monthly", dynamic: true },
  { pattern: /^\/template-vault$/, category: "education", intent: "informational", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/templates$/, category: "education", intent: "informational", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/vault$/, category: "education", intent: "informational", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/vault\//, category: "education", intent: "informational", priority: 0.65, changefreq: "monthly", dynamic: true },
  { pattern: /^\/playbook$/, category: "education", intent: "informational", priority: 0.8, changefreq: "monthly" },
  { pattern: /^\/laundromat-bible$/, category: "education", intent: "informational", priority: 0.85, changefreq: "monthly" },
  { pattern: /^\/buyers-guides$/, category: "education", intent: "informational", priority: 0.8, changefreq: "monthly" },
  { pattern: /^\/equipment-guides$/, category: "education", intent: "informational", priority: 0.8, changefreq: "monthly" },
  { pattern: /^\/laundromat-startup-guides$/, category: "education", intent: "informational", priority: 0.8, changefreq: "monthly" },
  { pattern: /^\/how-to-start-laundromat$/, category: "education", intent: "informational", priority: 0.85, changefreq: "monthly" },
  { pattern: /^\/laundromat-business-plan$/, category: "education", intent: "informational", priority: 0.8, changefreq: "monthly" },
  { pattern: /^\/business-plan-generator$/, category: "education", intent: "transactional", priority: 0.85, changefreq: "monthly" },
  { pattern: /^\/business-builder$/, category: "education", intent: "transactional", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/build-my-business$/, category: "education", intent: "transactional", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/learn$/, category: "education", intent: "informational", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/laundromat-attendant-salary$/, category: "education", intent: "informational", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/(industry-benchmarks|industry-events)$/, category: "education", intent: "informational", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/industry-events\//, category: "education", intent: "informational", priority: 0.6, changefreq: "monthly", dynamic: true },
  { pattern: /^\/sample-/, category: "education", intent: "informational", priority: 0.65, changefreq: "monthly" },
  { pattern: /^\/resources$/, category: "education", intent: "informational", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/resources\//, category: "education", intent: "informational", priority: 0.7, changefreq: "monthly", dynamic: true },
  { pattern: /^\/cleanbi-methodology$/, category: "education", intent: "informational", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/methodology$/, category: "education", intent: "informational", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/transparency$/, category: "education", intent: "informational", priority: 0.7, changefreq: "monthly" },

  // ─── Community ───
  { pattern: /^\/community$/, category: "community", intent: "informational", priority: 0.85, changefreq: "daily" },
  { pattern: /^\/community\//, category: "community", intent: "informational", priority: 0.7, changefreq: "weekly" },
  { pattern: /^\/forum$/, category: "community", intent: "informational", priority: 0.8, changefreq: "daily" },
  { pattern: /^\/forum\/(category|topic)\//, category: "community", intent: "informational", priority: 0.6, changefreq: "weekly", dynamic: true },
  { pattern: /^\/jobs$/, category: "community", intent: "informational", priority: 0.8, changefreq: "daily" },
  { pattern: /^\/facebook-group$/, category: "community", intent: "navigational", priority: 0.6, changefreq: "monthly" },
  { pattern: /^\/activity$/, category: "community", intent: "informational", priority: 0.6, changefreq: "daily" },

  // ─── Vendor / Broker / Directory ───
  { pattern: /^\/vendors$/, category: "vendor", intent: "informational", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/vendors\//, category: "vendor", intent: "commercial", priority: 0.65, changefreq: "monthly", dynamic: true },
  { pattern: /^\/distributors$/, category: "vendor", intent: "informational", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/distributor-locator$/, category: "vendor", intent: "informational", priority: 0.7, changefreq: "weekly" },
  { pattern: /^\/brokers$/, category: "broker", intent: "informational", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/brokers\//, category: "broker", intent: "informational", priority: 0.65, changefreq: "monthly", dynamic: true },
  { pattern: /^\/broker$/, category: "broker", intent: "informational", priority: 0.7, changefreq: "weekly" },
  { pattern: /^\/broker\/[^/]+$/, category: "broker", intent: "informational", priority: 0.65, changefreq: "monthly", dynamic: true },
  { pattern: /^\/broker-partners$/, category: "broker", intent: "informational", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/directory$/, category: "vendor", intent: "informational", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/directory\//, category: "vendor", intent: "informational", priority: 0.65, changefreq: "monthly", dynamic: true },
  { pattern: /^\/join-directory$/, category: "vendor", intent: "commercial", priority: 0.65, changefreq: "monthly" },
  { pattern: /^\/platform-directory$/, category: "vendor", intent: "informational", priority: 0.7, changefreq: "weekly" },
  { pattern: /^\/superstore$/, category: "vendor", intent: "transactional", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/superstore\/compare$/, category: "vendor", intent: "transactional", priority: 0.7, changefreq: "weekly" },
  { pattern: /^\/superstore\/product\//, category: "vendor", intent: "transactional", priority: 0.7, changefreq: "monthly", dynamic: true },
  { pattern: /^\/digital-showroom$/, category: "vendor", intent: "informational", priority: 0.7, changefreq: "monthly" },

  // ─── AI tools ───
  { pattern: /^\/ai-consultant$/, category: "ai-tool", intent: "transactional", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/washbizhub-consulting/, category: "ai-tool", intent: "transactional", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/ai-book-suite$/, category: "ai-tool", intent: "transactional", priority: 0.75, changefreq: "monthly" },
  { pattern: /^\/ai-media-studio$/, category: "ai-tool", intent: "transactional", priority: 0.75, changefreq: "monthly" },
  { pattern: /^\/ai-content-studio$/, category: "ai-tool", intent: "transactional", priority: 0.75, changefreq: "monthly" },
  { pattern: /^\/ai-blogging$/, category: "ai-tool", intent: "transactional", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/ask-larry$/, category: "ai-tool", intent: "informational", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/larry-larsen$/, category: "ai-tool", intent: "informational", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/laundromat-expert$/, category: "ai-tool", intent: "informational", priority: 0.75, changefreq: "weekly" },

  // ─── Owner tools ───
  { pattern: /^\/my-laundromat$/, category: "owner-tool", intent: "transactional", priority: 0.95, changefreq: "weekly" },
  { pattern: /^\/competitor-(dashboard|intelligence|radar)$/, category: "owner-tool", intent: "transactional", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/expansion-(planner|feasibility-scorecard)$/, category: "owner-tool", intent: "transactional", priority: 0.75, changefreq: "monthly" },
  { pattern: /^\/(bulk-analysis|analysis-hub|reports|market-report)$/, category: "owner-tool", intent: "transactional", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/(customer-churn-predictor|delivery-route-optimizer|demographic-clusterer|due-diligence-verifier|financing-scenario-mixer|pricing-elasticity|revenue-diversification-planner|route-optimization|route-profit-optimizer|equipment-mix-optimizer|equipment-matcher|equipment-configurator|equipment-builder|utility-load-forecaster|utility-rate-forecaster|utility-bill-auditor|utility-bill-scanner|wdf-efficiency-calculator|wdf-margin-master|wdf-pricing-optimizer|what-if|what-if-analysis|tpd-calculator|cac-calculator|sba-loan-checker|potential-value-calculator|post-purchase-proforma)$/, category: "owner-tool", intent: "transactional", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/(downtime-cost-calculator|acquisition-modeling)$/, category: "owner-tool", intent: "transactional", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/sba-readiness$/, category: "funding", intent: "transactional", priority: 0.8, changefreq: "monthly" },
  { pattern: /^\/wdf-pricing$/, category: "owner-tool", intent: "transactional", priority: 0.75, changefreq: "monthly" },
  { pattern: /^\/(book|book-machine|book-studio)$/, category: "owner-tool", intent: "transactional", priority: 0.65, changefreq: "weekly" },

  // ─── POS ───
  { pattern: /^\/pos$/, category: "pos", intent: "transactional", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/pos-/, category: "pos", intent: "transactional", priority: 0.8, changefreq: "weekly" },

  // ─── Marketing / advertising ───
  { pattern: /^\/(advertise|advertising)$/, category: "marketing", intent: "commercial", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/(features|all-features|why-washbizhub)$/, category: "marketing", intent: "commercial", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/(pricing|enterprise-pricing)$/, category: "marketing", intent: "commercial", priority: 0.95, changefreq: "weekly" },
  { pattern: /^\/(for-buyers|for-owners|for-sellers|investors)$/, category: "marketing", intent: "commercial", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/(consult|consultation|consultation-landing|consulting-help)$/, category: "marketing", intent: "commercial", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/(equipment-help|funding-help|how-can-we-help)$/, category: "marketing", intent: "commercial", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/get-started$/, category: "marketing", intent: "commercial", priority: 0.8, changefreq: "monthly" },
  { pattern: /^\/partner$/, category: "marketing", intent: "commercial", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/(demo|demos)$/, category: "marketing", intent: "commercial", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/(plan|qualify)$/, category: "marketing", intent: "commercial", priority: 0.65, changefreq: "monthly" },

  // ─── Tools (general) ───
  { pattern: /^\/tools$/, category: "tool", intent: "informational", priority: 0.8, changefreq: "weekly" },
  { pattern: /^\/tools\//, category: "tool", intent: "informational", priority: 0.65, changefreq: "monthly" },
  { pattern: /^\/sitescore$/, category: "tool", intent: "transactional", priority: 0.95, changefreq: "weekly" },
  { pattern: /^\/sitescore\/example\/[^/]+$/, category: "tool", intent: "informational", priority: 0.7, changefreq: "monthly", dynamic: true },
  { pattern: /^\/(qr-generator|website-builder|website-templates|laundromat-website-builder|laundromat-marketing-suite)$/, category: "tool", intent: "transactional", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/(funding-hub|locator)$/, category: "tool", intent: "informational", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/(driver|atm-services|delivery)$/, category: "tool", intent: "informational", priority: 0.65, changefreq: "monthly" },
  { pattern: /^\/(evaluate|valuation)$/, category: "tool", intent: "transactional", priority: 0.8, changefreq: "monthly" },

  // ─── Core / brand ───
  { pattern: /^\/$/, category: "core", intent: "navigational", priority: 1.0, changefreq: "daily" },
  { pattern: /^\/(about|about-us)$/, category: "core", intent: "navigational", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/(contact|contact-sales|support|help|help-center)$/, category: "core", intent: "navigational", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/(developers|api-docs)$/, category: "core", intent: "informational", priority: 0.7, changefreq: "monthly" },
  { pattern: /^\/(events)$/, category: "core", intent: "informational", priority: 0.75, changefreq: "weekly" },
  { pattern: /^\/events\//, category: "core", intent: "informational", priority: 0.6, changefreq: "monthly", dynamic: true },
  { pattern: /^\/products$/, category: "core", intent: "commercial", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/(shop|fund)$/, category: "core", intent: "commercial", priority: 0.7, changefreq: "weekly" },
  { pattern: /^\/(buy-laundromat|buy-coin-laundry)$/, category: "listing", intent: "commercial", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/laundromat-valuation$/, category: "tool", intent: "transactional", priority: 0.9, changefreq: "weekly" },
  { pattern: /^\/laundromat-for-sale$/, category: "listing", intent: "transactional", priority: 0.85, changefreq: "weekly" },
  { pattern: /^\/laundromat-equipment-comparison$/, category: "equipment", intent: "informational", priority: 0.8, changefreq: "monthly" },
  { pattern: /^\/laundromat-equipment-repair$/, category: "service-guy", intent: "informational", priority: 0.8, changefreq: "monthly" },

  // ─── Legal ───
  { pattern: /^\/(terms|terms-of-service|privacy|privacy-policy|disclaimer)$/, category: "legal", intent: "navigational", priority: 0.3, changefreq: "yearly" },
  { pattern: /^\/(referral-program)$/, category: "legal", intent: "navigational", priority: 0.4, changefreq: "yearly" },

  // ─── Author ───
  { pattern: /^\/author\/[^/]+$/, category: "core", intent: "informational", priority: 0.6, changefreq: "monthly", dynamic: true },
];

// ────────────────────────────────────────────────────────────────────────────
// Per-route explicit overrides (only when category default is wrong)
// ────────────────────────────────────────────────────────────────────────────
export const EXPLICIT_ROUTES: Record<string, RouteEntry> = {
  "/sitescore": {
    category: "tool",
    intent: "transactional",
    priority: 0.95,
    changefreq: "weekly",
    title: "SiteScore — Score Any Address for Any Business in 30 Seconds",
    description: "Free site grading for restaurants, coffee shops, retail, gyms, dispensaries, real estate & more. 17-factor analysis powered by WashBizHub. Try it now.",
    keywords: ["site score", "location score", "business location analysis", "trade area analysis", "commercial site selection"],
  },
  "/locator": {
    category: "tool",
    intent: "informational",
    priority: 0.8,
    changefreq: "weekly",
    title: "Laundromat Locator — Find Coin Laundry in Any City",
    description: "Find laundromats near you across 35,000+ US locations. Hours, ratings, photos, and directions. Search by city, zip, or address — free.",
    keywords: ["laundromat locator", "find laundromat", "laundromat near me", "coin laundry near me"],
  },
  "/jobs": {
    category: "community",
    intent: "informational",
    priority: 0.8,
    changefreq: "daily",
    title: "Laundromat Jobs Board — Owners, Attendants, Drivers, Techs",
    description: "Browse current laundromat industry job openings: store owners, attendants, route drivers, service techs. Post a free listing in 60 seconds.",
    keywords: ["laundromat jobs", "laundromat attendant jobs", "laundromat manager jobs", "coin laundry hiring"],
  },
  "/forum": {
    category: "community",
    intent: "informational",
    priority: 0.85,
    changefreq: "daily",
    title: "Laundromat Owners Forum — Real Operators, Real Answers",
    description: "Join 5,000+ laundromat owners and buyers discussing pricing, equipment, lease terms, and acquisitions. Free to read; verify to post.",
    keywords: ["laundromat forum", "laundromat owners community", "coin laundry forum", "laundromat advice"],
  },
};

// ────────────────────────────────────────────────────────────────────────────
// Resolution function
// ────────────────────────────────────────────────────────────────────────────
export function getRouteEntry(path: string): RouteEntry | null {
  try {
    if (!path || typeof path !== "string") {
      return { category: "tool", intent: "informational", indexability: "index" };
    }
    if (isNoindexPath(path)) {
      return { category: "core", intent: "navigational", indexability: "noindex" };
    }
    if (EXPLICIT_ROUTES[path]) {
      const e = EXPLICIT_ROUTES[path];
      return { ...e, indexability: e.indexability ?? "index" };
    }
    for (const rule of CATEGORY_RULES) {
      if (rule.pattern.test(path)) {
        return {
          category: rule.category,
          intent: rule.intent,
          priority: rule.priority,
          changefreq: rule.changefreq,
          indexability: "index",
          dynamic: rule.dynamic,
        };
      }
    }
    return {
      category: "tool",
      intent: "informational",
      priority: 0.5,
      changefreq: "monthly",
      indexability: "index",
    };
  } catch (err: any) {
    console.error("[getRouteEntry] failed for path:", path, err?.message || err);
    return { category: "tool", intent: "informational", indexability: "index" };
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Static-routes catalog — used by sitemap
// Source-of-truth list of all known PUBLIC, NON-DYNAMIC routes from App.tsx
// ────────────────────────────────────────────────────────────────────────────
export const ALL_STATIC_ROUTES: string[] = [
  "/", "/aadvantage", "/aadvantage-equipment", "/about", "/academy",
  "/acquisition-legal-pack", "/acquisition-modeling", "/acquisitions-funding",
  "/activity", "/advertise", "/advertising", "/affiliate-blogs",
  "/ai-book-suite", "/ai-consultant", "/washbizhub-consulting",
  "/ai-content-studio", "/ai-media-studio",
  "/all-features", "/analysis-hub", "/analyze-listing", "/api-docs", "/ask-larry",
  "/atm-services", "/blog", "/book", "/book-machine", "/book-studio",
  "/break-even-calculator", "/broker", "/broker-partners", "/brokers",
  "/build-my-business", "/bulk-analysis", "/business-builder", "/business-plan-generator",
  "/buy", "/buy-coin-laundry", "/buy-laundromat", "/buyers-guides",
  "/cac-calculator", "/calc/labor-cost", "/calculator", "/calculator-marketplace",
  "/calculators", "/calculators/builder", "/calculators-suite", "/calculators/valuation",
  "/classifieds", "/cleanbi", "/cleanbi-auto", "/cleanbi-explorer", "/cleanbi-map",
  "/cleanbi-market-report", "/cleanbi-methodology", "/cleanbi-reports",
  "/commercial-washer-appraiser", "/community", "/community/hub", "/community/jobs",
  "/competitor-intelligence", "/competitor-radar", "/hood",
  "/consult", "/consultation", "/consultation-landing", "/consulting-help",
  "/contact", "/contact-sales", "/courses", "/courses-landing",
  "/customer-churn-predictor", "/delivery-route-optimizer",
  "/demo", "/demographic-clusterer", "/demos", "/design-studio", "/design-studio-pro",
  "/developers", "/dexter-equipment", "/digital-showroom", "/directory",
  "/disclaimer", "/distributor-locator", "/distributors",
  "/doctrine", "/downtime-cost-calculator", "/driver", "/due-diligence-verifier",
  "/equipment", "/equipment-appraiser", "/equipment/blog", "/equipment-builder",
  "/equipment-configurator", "/equipment-diagnostics", "/equipment-financing",
  "/equipment-for-sale", "/equipment-funding", "/equipment-guides", "/equipment-help",
  "/equipment-marketplace", "/equipment-matcher", "/equipment-mix-optimizer",
  "/equipment-wizard", "/error-codes", "/error-scanner", "/evaluate", "/events",
  "/oplbi", "/oplbi-calculator",
  "/expansion-feasibility-scorecard", "/expansion-planner",
  "/facebook-group", "/fast-cash-funding", "/fault-classifier", "/featured-listings",
  "/features", "/financing-scenario-mixer", "/for-buyers", "/forensic-academy",
  "/for-owners", "/for-sellers", "/forum",
  "/fund", "/funding", "/funding/accounts-receivable-financing", "/funding/advance-funds-network",
  "/funding/bridge-loans", "/funding/business-line-of-credit",
  "/funding/commercial-real-estate-financing", "/funding/david-allen-capital",
  "/funding/equipment-financing", "/funding/franchise-financing", "/funding/gokapital",
  "/funding-help", "/funding-hub", "/funding-matcher", "/funding/merchant-cash-advance",
  "/funding/national-business-capital", "/funding/preferred-funding-group",
  "/funding/rok-financial", "/funding/sba-laundromat-loans", "/funding/small-business-loans",
  "/funding/south-end-capital", "/funding/startup-loans", "/funding/term-loans",
  "/funding-wizard", "/funding/working-capital-loans",
  "/get-started", "/gokapital",
  "/help", "/help-center", "/how-can-we-help",
  "/how-to-start-laundromat", "/industry-benchmarks", "/industry-events",
  "/insurance-partners", "/investors", "/jobs", "/join-directory",
  "/kremers-laundry-equipment", "/labor-calculator",
  "/landing/roi-calculator", "/landing/utility-bill",
  "/larry-larsen", "/larrys-academy",
  "/laundromat-acquisition-system", "/laundromat-attendant-salary", "/laundromat-bible",
  "/laundromat-business-plan", "/laundromat-due-diligence",
  "/laundromat-due-diligence-checklist-pdf", "/laundromat-equipment-comparison",
  "/laundromat-equipment-repair", "/laundromat-expert", "/laundromat-financing",
  "/laundromat-for-sale", "/laundromat-listings", "/laundromat-startup-cost-calculator",
  "/laundromat-startup-guides",
  "/laundromats-for-sale", "/learn", "/list-your-laundromat", "/loan-calculator",
  "/locator", "/machine-scanner", "/marketplace",
  "/methodology", "/my-laundromat",
  "/parts", "/parts-catalogue", "/parts-store", "/partner",
  "/plan", "/platform-directory", "/playbook",
  "/pos-landing", "/pos-suite", "/post-purchase-proforma",
  "/potential-value-calculator", "/pricing", "/pricing-elasticity",
  "/privacy", "/products",
  "/qr-generator", "/qualify", "/real-estate-financing", "/real-estate-funding",
  "/repair-guide", "/reports", "/resources", "/retool-calculator",
  "/revenue-diversification-planner", "/roi-calculator", "/route-optimization",
  "/route-profit-optimizer", "/sample-demographics-report", "/sba-lender-pack",
  "/landlord-prospectus", "/project-binder",
  "/sba-loan-checker", "/sba-readiness",
  "/service-guy", "/service-guy-ai", "/service-guy-pricing",
  "/shop", "/sitescore", "/superstore", "/superstore/compare", "/support",
  "/templates", "/template-vault", "/terms",
  "/tools", "/tools/qr-generator", "/tpd-calculator",
  "/transparency", "/utility-bill-auditor", "/utility-bill-scanner",
  "/utility-calculator", "/utility-load-forecaster", "/utility-rate-forecaster",
  "/valuation", "/valuation-calculator", "/vault",
  "/vendors",
  "/wdf-efficiency-calculator", "/wdf-margin-master", "/wdf-pricing",
  "/wdf-pricing-optimizer", "/website-builder", "/website-templates",
  "/what-if", "/what-if-analysis", "/why", "/working-capital-financing",
];

/** All indexable static routes for sitemap inclusion. */
export function getAllIndexableStaticRoutes(): Array<{ path: string; entry: RouteEntry }> {
  try {
    const out: Array<{ path: string; entry: RouteEntry }> = [];
    for (const path of ALL_STATIC_ROUTES) {
      if (isNoindexPath(path)) continue;
      const entry = getRouteEntry(path);
      if (!entry) continue;
      if (entry.indexability === "noindex") continue;
      out.push({ path, entry });
    }
    return out;
  } catch (err: any) {
    console.error("[getAllIndexableStaticRoutes] failed:", err?.message || err);
    return [];
  }
}