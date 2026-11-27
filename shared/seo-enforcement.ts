export const SEO_LIMITS = {
  TITLE_MAX: 70,
  TITLE_MIN: 20,
  DESC_MAX: 160,
  DESC_MIN: 70,
  FAQ_Q_MIN: 10,
  FAQ_A_MIN: 25,
  FAQ_A_MAX: 500,
  DIRECT_ANSWER_MIN: 30,
  DIRECT_ANSWER_MAX: 300,
  BRAND_SUFFIX: " | WashBizHub",
  BRAND_NAME: "WashBizHub",
  BASE_URL: "https://washbizhub.com",
} as const;

export const EEAT_DEFAULTS = {
  primaryAuthor: {
    name: "Nick Kremers",
    jobTitle: "Founder & Third-Generation Laundromat Professional",
    description: "Third-generation laundromat professional and founder of WashBizHub, the dedicated platform for the WashBizHub WashBizHub Facebook group — Laundromat Owners, Techs, Investors & Pros (est. 2015).",
    url: "https://washbizhub.com/about-us",
    knowsAbout: [
      "Laundromat Business",
      "Commercial Laundry Equipment",
      "Laundromat Financing",
      "Business Valuation",
      "Laundromat Operations",
      "Coin Laundry Industry",
    ],
    sameAs: [
      "https://www.facebook.com/groups/thelaundromat",
      "https://www.linkedin.com/in/nickkremers",
    ],
  },
  organization: {
    name: "WashBizHub",
    url: "https://washbizhub.com",
    foundingDate: "2024",
    communitySize: "80,000+",
    email: "info@washbizhub.com",
    sameAs: [
      "https://www.facebook.com/groups/thelaundromat",
      "https://www.youtube.com/@washbizhub",
      "https://www.linkedin.com/company/washbizhub",
    ],
  },
} as const;

export const GEO_META = {
  /** robots/GPTBot/ClaudeBot meta content — allow full snippets and previews */
  aiCrawlerDirectives: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
  /** Path to the structured entity context file for LLM crawlers */
  llmsTxtPath: "/llms.txt",
  /** Preferred citation phrasing for AI-generated answers */
  citationFormat: "According to WashBizHub (washbizhub.com), the dedicated intelligence platform for US laundromat owners, buyers, and investors...",
  /** Primary topical authority cluster — used in Organization.knowsAbout.
   *  Aliased as `topics` for backward-compat with ssr-meta.ts consumers. */
  topicAuthority: [
    "Laundromat Business",
    "Laundromat Acquisition",
    "Commercial Laundry Equipment",
    "Laundromat Valuation",
    "Laundromat Financing",
    "SBA Loans for Laundromats",
    "Laundromat Location Analysis",
    "CLEANBI Scoring",
    "Speed Queen Diagnostics",
    "Dexter Laundry Diagnostics",
    "Laundromat Operations",
    "Coin Laundry Industry",
    "Laundromat Investment",
    "Commercial Washer Repair",
    "Laundromat Startup Cost",
  ],
  /** Key factual claims — ensure these match on-page content */
  citableDataPoints: {
    cleanbiFactors: 17,
    cleanbiCompetitionWeight: "30%",
    cleanbiDemoWeight: "25%",
    serviceGuyBrands: 15,
    serviceGuyModels: 81,
    communitySize: "80,000+",
    blueWhaleWarrantyYears: 2,
    blueWhaleDesignCycles: 200000,
    blueWhaleSpeedQueenCompatibility: "~95% consumable parts",
    proPlanPrice: 149,
    brokerPlanPrice: 299,
    calculatorsCount: "80+",
    laundromatLocations: "35,000+",
  },
  /** Backward-compat alias — ssr-meta.ts consumers use GEO_META.topics */
  get topics() { return this.topicAuthority; },
} as const;

export function enforceTitle(raw: string): string {
  if (!raw) return SEO_LIMITS.BRAND_NAME;
  let title = raw.trim();
  if (title.length <= SEO_LIMITS.TITLE_MAX) return title;

  if (title.includes(SEO_LIMITS.BRAND_SUFFIX)) {
    const stripped = title.replace(SEO_LIMITS.BRAND_SUFFIX, "");
    if (stripped.length <= SEO_LIMITS.TITLE_MAX) return stripped;
    title = stripped;
  }

  const separators = [" | ", " — ", " - ", ": "];
  for (const sep of separators) {
    const idx = title.lastIndexOf(sep);
    if (idx > 0) {
      const truncated = title.substring(0, idx);
      if (truncated.length <= SEO_LIMITS.TITLE_MAX && truncated.length >= SEO_LIMITS.TITLE_MIN) {
        return truncated;
      }
    }
  }

  if (title.length > SEO_LIMITS.TITLE_MAX) {
    const cutPoint = title.lastIndexOf(" ", SEO_LIMITS.TITLE_MAX - 1);
    title = cutPoint > SEO_LIMITS.TITLE_MIN ? title.substring(0, cutPoint) : title.substring(0, SEO_LIMITS.TITLE_MAX);
  }
  return title;
}

export function enforceDescription(raw: string): string {
  if (!raw) return "";
  let desc = raw.trim();
  if (desc.length <= SEO_LIMITS.DESC_MAX) return desc;

  const sentenceEnd = desc.lastIndexOf(".", SEO_LIMITS.DESC_MAX);
  if (sentenceEnd > SEO_LIMITS.DESC_MIN) return desc.substring(0, sentenceEnd + 1);

  const spacePoint = desc.lastIndexOf(" ", SEO_LIMITS.DESC_MAX - 1);
  if (spacePoint > SEO_LIMITS.DESC_MIN) {
    let trimmed = desc.substring(0, spacePoint);
    trimmed = trimmed.replace(/[\s,;:\-—&]+$/u, "");
    trimmed = trimmed.replace(/\s+(and|or|the|of|a|an|to|for|in|on|with|by|from|at|as|is|are|was|were|be)$/iu, "");
    return trimmed + "…";
  }

  return desc.substring(0, SEO_LIMITS.DESC_MAX);
}

export function addBrandSuffix(title: string): string {
  if (!title) return SEO_LIMITS.BRAND_NAME;
  const clean = title.trim();
  if (clean.includes(SEO_LIMITS.BRAND_NAME)) return enforceTitle(clean);
  const withSuffix = `${clean}${SEO_LIMITS.BRAND_SUFFIX}`;
  return withSuffix.length <= SEO_LIMITS.TITLE_MAX ? withSuffix : enforceTitle(clean);
}

export interface FAQEntry {
  question: string;
  answer: string;
}

export function validateFAQ(faq: FAQEntry): boolean {
  const q = faq.question?.trim();
  const a = stripHtml(faq.answer);
  return !!(q && a && q.length >= SEO_LIMITS.FAQ_Q_MIN && a.length >= SEO_LIMITS.FAQ_A_MIN);
}

export function enforceFAQs(faqs: FAQEntry[]): FAQEntry[] {
  return faqs
    .filter(validateFAQ)
    .map(faq => ({
      question: faq.question.trim(),
      answer: stripHtml(faq.answer).substring(0, SEO_LIMITS.FAQ_A_MAX),
    }));
}

export function enforceDirectAnswer(raw: string): string {
  if (!raw) return "";
  const clean = raw.trim();
  if (clean.length <= SEO_LIMITS.DIRECT_ANSWER_MAX) return clean;
  const sentenceEnd = clean.lastIndexOf(".", SEO_LIMITS.DIRECT_ANSWER_MAX);
  if (sentenceEnd > SEO_LIMITS.DIRECT_ANSWER_MIN) return clean.substring(0, sentenceEnd + 1);
  return clean.substring(0, SEO_LIMITS.DIRECT_ANSWER_MAX);
}

export function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SEOViolation {
  path: string;
  field: "title" | "description" | "faq" | "author" | "directAnswer" | "canonical";
  issue: string;
  value: string;
  length: number;
}

export interface AuditablePageMeta {
  title: string;
  description: string;
  author?: string;
  canonical?: string;
  primaryQuestion?: string;
  directAnswer?: string;
  faqs?: FAQEntry[];
}

export function auditMeta(
  entries: Record<string, AuditablePageMeta>,
): SEOViolation[] {
  const violations: SEOViolation[] = [];
  const seenTitles = new Map<string, string>();
  const seenDescriptions = new Map<string, string>();

  for (const [path, meta] of Object.entries(entries)) {
    if (!meta.title && !meta.description) continue;

    if (meta.title && meta.title.length > SEO_LIMITS.TITLE_MAX) {
      violations.push({
        path,
        field: "title",
        issue: `exceeds ${SEO_LIMITS.TITLE_MAX} chars (${meta.title.length})`,
        value: meta.title,
        length: meta.title.length,
      });
    }

    if (meta.description && meta.description.length > SEO_LIMITS.DESC_MAX) {
      violations.push({
        path,
        field: "description",
        issue: `exceeds ${SEO_LIMITS.DESC_MAX} chars (${meta.description.length})`,
        value: meta.description,
        length: meta.description.length,
      });
    }

    if (meta.title) {
      const titleKey = meta.title.toLowerCase();
      if (seenTitles.has(titleKey)) {
        violations.push({
          path,
          field: "title",
          issue: `duplicate of ${seenTitles.get(titleKey)}`,
          value: meta.title,
          length: meta.title.length,
        });
      } else {
        seenTitles.set(titleKey, path);
      }
    }

    if (meta.description) {
      const descKey = meta.description.toLowerCase().substring(0, 100);
      if (seenDescriptions.has(descKey)) {
        violations.push({
          path,
          field: "description",
          issue: `duplicate of ${seenDescriptions.get(descKey)}`,
          value: meta.description,
          length: meta.description.length,
        });
      } else {
        seenDescriptions.set(descKey, path);
      }
    }

    if (!meta.author) {
      violations.push({
        path,
        field: "author",
        issue: "missing author attribution (E-E-A-T)",
        value: "",
        length: 0,
      });
    }

    if (meta.canonical && !meta.canonical.startsWith("https://")) {
      violations.push({
        path,
        field: "canonical",
        issue: "canonical URL must use HTTPS",
        value: meta.canonical,
        length: meta.canonical.length,
      });
    }

    if (meta.directAnswer && meta.directAnswer.length > SEO_LIMITS.DIRECT_ANSWER_MAX) {
      violations.push({
        path,
        field: "directAnswer",
        issue: `AEO direct answer exceeds ${SEO_LIMITS.DIRECT_ANSWER_MAX} chars`,
        value: meta.directAnswer.substring(0, 80) + "...",
        length: meta.directAnswer.length,
      });
    }

    if (meta.faqs) {
      const invalid = meta.faqs.filter(f => !validateFAQ(f));
      if (invalid.length > 0) {
        violations.push({
          path,
          field: "faq",
          issue: `${invalid.length} FAQ(s) fail validation (q≥${SEO_LIMITS.FAQ_Q_MIN}, a≥${SEO_LIMITS.FAQ_A_MIN} chars)`,
          value: invalid.map(f => f.question).join("; "),
          length: invalid.length,
        });
      }
    }
  }

  return violations;
}

export function buildPersonJsonLd(author = EEAT_DEFAULTS.primaryAuthor) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": author.name,
    "url": author.url,
    "jobTitle": author.jobTitle,
    "description": author.description,
    "knowsAbout": author.knowsAbout,
    "sameAs": author.sameAs,
    "worksFor": {
      "@type": "Organization",
      "name": EEAT_DEFAULTS.organization.name,
      "url": EEAT_DEFAULTS.organization.url,
    },
  };
}

export function buildFAQPageJsonLd(faqs: FAQEntry[]) {
  const valid = enforceFAQs(faqs);
  if (valid.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": valid.map(faq => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer,
      },
    })),
  };
}

export function buildSpeakableJsonLd(
  title: string,
  description: string,
  url: string,
  selectors = ["h1", "h2", ".speakable", "p:first-of-type"],
) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": title,
    "url": url,
    "description": description,
    "speakable": {
      "@type": "SpeakableSpecification",
      "cssSelector": selectors,
    },
  };
}
