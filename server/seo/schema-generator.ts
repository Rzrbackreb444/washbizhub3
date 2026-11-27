/**
 * Unified JSON-LD schema generator — Enterprise Grade Hardened
 * for every category in the registry.
 *
 * Each function returns a plain object (not stringified) so callers can
 * compose multiple schemas into one @graph block.
 *
 * Use generateSchemaBundle(path, entry, dynamic?) to get the right
 * schema set for a category in one call.
 */

import type { RouteEntry, SeoCategory } from "./route-registry";

const BASE_URL = "https://washbizhub.com";
const ORG_NAME = "WashBizHub";
const LOGO_URL = `${BASE_URL}/og-image.png`;

// ────────────────────────────────────────────────────────────────────────────
// Globally reusable entities
// ────────────────────────────────────────────────────────────────────────────

export const ORGANIZATION_NODE = {
  "@type": "Organization",
  "@id": `${BASE_URL}#organization`,
  name: ORG_NAME,
  legalName: "WashBizHub LLC",
  url: BASE_URL,
  logo: {
    "@type": "ImageObject",
    "@id": `${BASE_URL}#logo`,
    url: LOGO_URL,
    width: 1200,
    height: 630,
    caption: ORG_NAME,
  },
  image: { "@id": `${BASE_URL}#logo` },
  description:
    "WashBizHub is the dedicated business intelligence platform for the laundromat industry — CLEANBI 17-factor location scoring, AI diagnostics, valuation tools, and 35,000+ mapped US locations.",
  founder: {
    "@type": "Person",
    "@id": `${BASE_URL}/author-nick-kremers#person`,
    name: "Nick Kremers",
    url: `${BASE_URL}/author-nick-kremers`,
    jobTitle: "Founder, WashBizHub",
    description:
      "Third-generation laundromat operator and founder of WashBizHub. Built and operates multi-store laundromat portfolio; 25+ years of industry experience.",
    worksFor: { "@id": `${BASE_URL}#organization` },
    knowsAbout: [
      "Laundromat operations",
      "Commercial laundry equipment",
      "Laundromat valuation",
      "Site selection",
      "SBA financing for laundromats",
      "Coin laundry business",
    ],
    sameAs: [
      "https://www.facebook.com/groups/laundromatresource",
    ],
  },
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer support",
    url: `${BASE_URL}/contact`,
    availableLanguage: ["English"],
  },
  sameAs: [
    "https://www.facebook.com/washbizhub",
  ],
  knowsAbout: [
    "Laundromat industry",
    "Commercial laundry equipment",
    "CLEANBI location scoring",
    "Laundromat financing",
    "Laundromat valuation",
    "Coin laundry business",
  ],
  areaServed: { "@type": "Country", name: "United States" },
};

export const WEBSITE_NODE = {
  "@type": "WebSite",
  "@id": `${BASE_URL}#website`,
  url: BASE_URL,
  name: ORG_NAME,
  description:
    "The #1 laundromat business intelligence platform — CLEANBI scoring, valuation tools, equipment intelligence, and AI consulting.",
  publisher: { "@id": `${BASE_URL}#organization` },
  inLanguage: "en-US",
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${BASE_URL}/search?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

// ────────────────────────────────────────────────────────────────────────────
// BreadcrumbList — auto-derived from path with robust sanitization
// ────────────────────────────────────────────────────────────────────────────
function humanize(seg: string): string {
  if (!seg || typeof seg !== "string") return "";
  try {
    return seg
      .split(/[-_]/)
      .filter(Boolean)
      .map((w) => {
        const u = w.toUpperCase();
        if (["AI", "API", "ATM", "POS", "ROI", "SBA", "SEO", "WDF", "TPD", "CAC", "LTV", "CLEANBI"].includes(u)) return u;
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      })
      .join(" ");
  } catch {
    return seg;
  }
}

export function generateBreadcrumbList(path: string, leafTitle?: string) {
  try {
    const cleanPath = path && typeof path === "string" ? path : "";
    const parts = cleanPath.split("/").filter(Boolean);
    const items: any[] = [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: BASE_URL,
      },
    ];
    let acc = "";
    parts.forEach((seg, i) => {
      acc += `/${seg}`;
      const isLast = i === parts.length - 1;
      items.push({
        "@type": "ListItem",
        position: i + 2,
        name: isLast && leafTitle ? leafTitle : humanize(seg),
        item: `${BASE_URL}${acc}`,
      });
    });
    return {
      "@type": "BreadcrumbList",
      "@id": `${BASE_URL}${cleanPath}#breadcrumbs`,
      itemListElement: items,
    };
  } catch {
    return {
      "@type": "BreadcrumbList",
      "@id": `${BASE_URL}#breadcrumbs`,
      itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: BASE_URL }],
    };
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Per-category schema builders
// ────────────────────────────────────────────────────────────────────────────

export function generateSoftwareApplicationSchema(opts: {
  path: string;
  name: string;
  description: string;
  category?: string;
  isFree?: boolean;
}) {
  return {
    "@type": "SoftwareApplication",
    "@id": `${BASE_URL}${opts.path}#software`,
    name: opts.name,
    description: opts.description,
    applicationCategory: opts.category || "BusinessApplication",
    operatingSystem: "Web Browser, iOS, Android",
    url: `${BASE_URL}${opts.path}`,
    publisher: { "@id": `${BASE_URL}#organization` },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      description: opts.isFree
        ? "Free to use, no signup required"
        : "Free preview, paid plans for full reports",
    },
  };
}

export function generateVideoObjectSchema(opts: {
  path: string;
  name: string;
  description: string;
  thumbnailUrl: string | string[];
  uploadDate: string | Date;
  duration?: string;
  contentUrl?: string;
  embedUrl?: string;
  transcript?: string;
}) {
  const upload =
    typeof opts.uploadDate === "string"
      ? opts.uploadDate
      : opts.uploadDate instanceof Date
        ? opts.uploadDate.toISOString()
        : new Date().toISOString();
        
  const node: any = {
    "@type": "VideoObject",
    "@id": `${BASE_URL}${opts.path}#video`,
    name: opts.name,
    description: opts.description,
    thumbnailUrl: opts.thumbnailUrl,
    uploadDate: upload,
    publisher: { "@id": `${BASE_URL}#organization` },
  };
  if (opts.duration) node.duration = opts.duration;
  if (opts.contentUrl) node.contentUrl = opts.contentUrl;
  if (opts.embedUrl) node.embedUrl = opts.embedUrl;
  if (opts.transcript) node.transcript = opts.transcript;
  return node;
}

export function generateHowToSchema(opts: {
  path: string;
  name: string;
  description: string;
  steps: { name: string; text: string }[];
  totalTime?: string;
}) {
  return {
    "@type": "HowTo",
    "@id": `${BASE_URL}${opts.path}#howto`,
    name: opts.name,
    description: opts.description,
    totalTime: opts.totalTime || "PT2M",
    estimatedCost: { "@type": "MonetaryAmount", currency: "USD", value: "0" },
    step: (opts.steps || []).map((s, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: s.name,
      text: s.text,
    })),
  };
}

export function generateFAQPageSchema(faqs: { question: string; answer: string }[]) {
  return {
    "@type": "FAQPage",
    mainEntity: (faqs || []).map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

export function generateRealEstateListingSchema(opts: {
  path: string;
  title: string;
  description: string;
  city?: string;
  region?: string;
  price?: number | string | null;
  image?: string | null;
  brokerName?: string | null;
  brokerCompany?: string | null;
  brokerPhone?: string | null;
}) {
  const node: any = {
    "@type": ["Product", "RealEstateListing"],
    "@id": `${BASE_URL}${opts.path}#listing`,
    name: opts.title,
    description: opts.description,
    url: `${BASE_URL}${opts.path}`,
    category: "Laundromat for sale",
    brand: { "@id": `${BASE_URL}#organization` },
  };
  if (opts.image) node.image = opts.image;
  if (opts.price !== undefined && opts.price !== null) {
    node.offers = {
      "@type": "Offer",
      price: String(opts.price),
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: `${BASE_URL}${opts.path}`,
    };
  }
  if (opts.city || opts.region) {
    node.address = {
      "@type": "PostalAddress",
      addressLocality: opts.city || undefined,
      addressRegion: opts.region || undefined,
      addressCountry: "US",
    };
  }
  if (opts.brokerName || opts.brokerCompany || opts.brokerPhone) {
    node.broker = {
      "@type": opts.brokerCompany ? "RealEstateAgent" : "Person",
      name: opts.brokerName || opts.brokerCompany,
      ...(opts.brokerCompany && { worksFor: { "@type": "Organization", name: opts.brokerCompany } }),
      ...(opts.brokerPhone && { telephone: opts.brokerPhone }),
    };
  }
  return node;
}

export function generateLocalBusinessSchema(opts: {
  path: string;
  name: string;
  description: string;
  city?: string;
  region?: string;
  image?: string | null;
}) {
  const node: any = {
    "@type": "LocalBusiness",
    "@id": `${BASE_URL}${opts.path}#localbusiness`,
    name: opts.name,
    description: opts.description,
    url: `${BASE_URL}${opts.path}`,
    parentOrganization: { "@id": `${BASE_URL}#organization` },
    areaServed: opts.city || opts.region
      ? { "@type": "Place", name: [opts.city, opts.region].filter(Boolean).join(", ") }
      : { "@type": "Country", name: "United States" },
  };
  if (opts.image) node.image = opts.image;
  if (opts.city || opts.region) {
    node.address = {
      "@type": "PostalAddress",
      addressLocality: opts.city || undefined,
      addressRegion: opts.region || undefined,
      addressCountry: "US",
    };
  }
  return node;
}

export function generateProductSchema(opts: {
  path: string;
  name: string;
  description: string;
  brand?: string;
  category?: string;
  image?: string | null;
  ratingValue?: string;
  reviewCount?: number;
}) {
  const node: any = {
    "@type": "Product",
    "@id": `${BASE_URL}${opts.path}#product`,
    name: opts.name,
    description: opts.description,
    url: `${BASE_URL}${opts.path}`,
    category: opts.category || "Commercial Laundry Equipment",
  };
  if (opts.brand) node.brand = { "@type": "Brand", name: opts.brand };
  if (opts.image) node.image = opts.image;
  if (opts.ratingValue && opts.reviewCount) {
    node.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: opts.ratingValue,
      reviewCount: String(opts.reviewCount),
      bestRating: "5",
    };
  }
  return node;
}

export function generateServiceSchema(opts: {
  path: string;
  name: string;
  description: string;
  serviceType?: string;
}) {
  return {
    "@type": "Service",
    "@id": `${BASE_URL}${opts.path}#service`,
    name: opts.name,
    description: opts.description,
    url: `${BASE_URL}${opts.path}`,
    provider: { "@id": `${BASE_URL}#organization` },
    areaServed: { "@type": "Country", name: "United States" },
    serviceType: opts.serviceType || "Business Intelligence",
  };
}

export function generateWebPageSchema(opts: {
  path: string;
  name: string;
  description: string;
  speakable?: boolean;
}) {
  const node: any = {
    "@type": "WebPage",
    "@id": `${BASE_URL}${opts.path}#webpage`,
    url: `${BASE_URL}${opts.path}`,
    name: opts.name,
    description: opts.description,
    isPartOf: { "@id": `${BASE_URL}#website` },
    inLanguage: "en-US",
    publisher: { "@id": `${BASE_URL}#organization` },
  };
  if (opts.speakable) {
    node.speakable = {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", "h2", ".lead", ".answer", "[data-speakable]"],
    };
  }
  return node;
}

export function generatePersonSchema(opts: {
  slug: string;
  name: string;
  jobTitle?: string;
  bio?: string;
  image?: string;
  sameAs?: string[];
  knowsAbout?: string[];
}) {
  const path = `/author/${opts.slug}`;
  return {
    "@type": "Person",
    "@id": `${BASE_URL}${path}#person`,
    name: opts.name,
    url: `${BASE_URL}${path}`,
    jobTitle: opts.jobTitle,
    description: opts.bio,
    image: opts.image,
    worksFor: { "@id": `${BASE_URL}#organization` },
    knowsAbout: opts.knowsAbout,
    sameAs: opts.sameAs,
  };
}

// ────────────────────────────────────────────────────────────────────────────
// Bundle composer — returns the right schema set for a category
// ────────────────────────────────────────────────────────────────────────────

export interface SchemaBundleContext {
  listing?: {
    title: string;
    description: string;
    city?: string;
    region?: string;
    price?: number | string | null;
    image?: string | null;
    brokerName?: string | null;
    brokerCompany?: string | null;
    brokerPhone?: string | null;
  };
  equipment?: {
    name: string;
    description: string;
    brand?: string;
    image?: string | null;
  };
  howTo?: {
    name: string;
    description: string;
    steps: { name: string; text: string }[];
  };
  faqs?: { question: string; answer: string }[];
  video?: {
    name: string;
    description: string;
    thumbnailUrl: string | string[];
    uploadDate: string | Date;
    duration?: string;
    contentUrl?: string;
    embedUrl?: string;
    transcript?: string;
  };
}

/**
 * Compose the per-page JSON-LD <script> tag (a single @graph) for a
 * category. Always includes Organization, WebSite, BreadcrumbList,
 * WebPage. Adds category-specific schemas on top.
 */
export function generateSchemaBundle(
  path: string,
  category: SeoCategory,
  meta: { title: string; description: string },
  ctx: SchemaBundleContext = {}
): string {
  try {
    const safePath = path && typeof path === "string" ? path : "/";
    const safeMeta = {
      title: meta?.title || "WashBizHub",
      description: meta?.description || "Commercial Laundromat Intelligence & Tools",
    };

    const graph: any[] = [
      ORGANIZATION_NODE,
      WEBSITE_NODE,
      generateBreadcrumbList(safePath, safeMeta.title),
      generateWebPageSchema({
        path: safePath,
        name: safeMeta.title,
        description: safeMeta.description,
        speakable: true,
      }),
    ];

    switch (category) {
      case "calculator":
      case "ai-tool":
      case "owner-tool":
      case "tool":
      case "service-guy": {
        graph.push(
          generateSoftwareApplicationSchema({
            path: safePath,
            name: safeMeta.title,
            description: safeMeta.description,
            category: category === "ai-tool" ? "BusinessApplication" : "FinanceApplication",
            isFree: true,
          })
        );
        if (ctx?.howTo) {
          graph.push(
            generateHowToSchema({
              path: safePath,
              name: ctx.howTo.name,
              description: ctx.howTo.description,
              steps: ctx.howTo.steps,
            })
          );
        }
        break;
      }
      case "listing": {
        if (ctx?.listing) {
          graph.push(
            generateRealEstateListingSchema({
              path: safePath,
              ...ctx.listing,
            })
          );
        } else {
          graph.push(
            generateServiceSchema({
              path: safePath,
              name: safeMeta.title,
              description: safeMeta.description,
              serviceType: "Laundromat Marketplace",
            })
          );
        }
        break;
      }
      case "location": {
        graph.push(
          generateLocalBusinessSchema({
            path: safePath,
            name: safeMeta.title,
            description: safeMeta.description,
            city: ctx?.listing?.city,
            region: ctx?.listing?.region,
            image: ctx?.listing?.image ?? null,
          })
        );
        break;
      }
      case "equipment": {
        if (ctx?.equipment) {
          graph.push(
            generateProductSchema({
              path: safePath,
              ...ctx.equipment,
            })
          );
        } else {
          graph.push(
            generateServiceSchema({
              path: safePath,
              name: safeMeta.title,
              description: safeMeta.description,
              serviceType: "Commercial Laundry Equipment",
            })
          );
        }
        break;
      }
      case "funding":
      case "broker":
      case "vendor":
      case "pos":
      case "marketing": {
        graph.push(
          generateServiceSchema({
            path: safePath,
            name: safeMeta.title,
            description: safeMeta.description,
            serviceType:
              category === "funding"
                ? "Financial Service"
                : category === "broker"
                  ? "Real Estate Broker"
                  : category === "pos"
                    ? "Point of Sale Software"
                    : "Business Service",
          })
        );
        break;
      }
      case "cleanbi": {
        graph.push(
          generateSoftwareApplicationSchema({
            path: safePath,
            name: safeMeta.title,
            description: safeMeta.description,
            category: "BusinessApplication",
            isFree: true,
          })
        );
        break;
      }
      case "education":
      case "community":
      case "core":
      case "share":
      case "legal":
      default:
        break;
    }

    if (ctx?.faqs && Array.isArray(ctx.faqs) && ctx.faqs.length > 0) {
      graph.push(generateFAQPageSchema(ctx.faqs));
    }

    if (ctx?.video) {
      graph.push(
        generateVideoObjectSchema({
          path: safePath,
          ...ctx.video,
        })
      );
    }

    const json = {
      "@context": "https://schema.org",
      "@graph": graph,
    };

    return `<script type="application/ld+json">${JSON.stringify(json).replace(/</g, "\\u003c")}</script>`;
  } catch (err: any) {
    console.error("[generateSchemaBundle] error:", err?.message || err);
    // Safe fallback minimal valid schema bundle
    const fallbackJson = {
      "@context": "https://schema.org",
      "@graph": [
        ORGANIZATION_NODE,
        WEBSITE_NODE,
        generateWebPageSchema({
          path: path || "/",
          name: meta?.title || "WashBizHub",
          description: meta?.description || "Commercial Laundromat Intelligence & Tools",
        }),
      ],
    };
    return `<script type="application/ld+json">${JSON.stringify(fallbackJson).replace(/</g, "\\u003c")}</script>`;
  }
}