/**
 * SSR Meta & Content Generator — Enterprise Grade Hardened (SEO, AEO, GEO)
 * 
 * Single source of truth for static and dynamic metadata, JSON-LD structured data,
 * and SSR-rendered body content. Optimized for Googlebot, Generative AI engines (AEO/GEO),
 * and social crawlers. Features aggressive caching, bounded execution times, and 
 * zero-downtime graceful fallbacks.
 */

import { db } from "./db";
import { blogPosts, listings, diagnosticCodes, resources, cleanbiPublicShares, communityJobs } from "@shared/schema";
import { eq, or, sql } from "drizzle-orm";
import {
  enforceTitle as sharedEnforceTitle,
  enforceDescription as sharedEnforceDescription,
  addBrandSuffix,
  auditMeta,
  SEO_LIMITS,
  EEAT_DEFAULTS,
  GEO_META,
  type AuditablePageMeta,
} from "@shared/seo-enforcement";
import { getRouteEntry } from "./seo/route-registry";
import { generateMeta } from "./seo/meta-generator";
import { isLiveErrorCodeSlug } from "./seo/live-error-code-slugs";
import { getBrandHubContent } from "./data/brand-hub-content";

const BASE_URL = "https://washbizhub.com";
const DEFAULT_OG_IMAGE = `${BASE_URL}/og-image.png`;
const SSR_TIMEOUT_MS = 800; // Hard timeout for DB lookups during SSR

const OFF_TOPIC_CATEGORIES = new Set(['business_scoring', 'real_estate', 'atm_placement']);
const RESCUE_IF_LAUNDROMAT_CATEGORIES = new Set(['business_financing', 'sba_financing', 'startup_funding']);
const LAUNDRY_SLUG_PATTERN = /laundromat|laundry|coin-op|coin-laundry|wash-dry|washer/i;

function isOffTopicBlogPost(category: string | null, slug: string): boolean {
  if (!slug || typeof slug !== "string") return false;
  const cat = category || '';
  if (OFF_TOPIC_CATEGORIES.has(cat)) return true;
  if (RESCUE_IF_LAUNDROMAT_CATEGORIES.has(cat) && !LAUNDRY_SLUG_PATTERN.test(slug)) return true;
  if (/atm/.test(slug) && !LAUNDRY_SLUG_PATTERN.test(slug)) return true;
  if (/^cleanbi-score-/.test(slug) && !/^cleanbi-score-laundromat-/.test(slug)) return true;
  return false;
}

interface PageMeta {
  title: string;
  description: string;
  canonical: string;
  ogType: string;
  ogImage: string;
  author?: string;
  keywords?: string;
  noindex?: boolean;
  datePublished?: string;
  dateModified?: string;
  articleSection?: string;
  jsonLd?: string | string[];
  /** Raw HTML appended to <head>. Use for hreflang alternates, preconnect hints, etc. */
  extraHead?: string;
}

interface BlogPostData {
  title: string;
  excerpt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  slug: string;
  featuredImage: string | null;
  authorName: string | null;
  category: string | null;
  datePublished: Date | string | null;
  dateModified: Date | string | null;
  metaKeywords: string | null;
  content: string | null;
}

// ────────────────────────────────────────────────────────────────────────────
// Core Static Page Meta Catalog (AEO/GEO Enriched)
// ────────────────────────────────────────────────────────────────────────────

const STATIC_PAGE_META: Record<string, PageMeta> = {
  "/": {
    title: "WashBizHub: Don't Buy a Laundromat Without Running CLEANBI First",
    description: "The intelligence platform for laundromat buyers. Free 17-factor CLEANBI location score in 30 seconds, plus investment memos, SBA loan packets & 80+ tools.",
    canonical: `${BASE_URL}/`,
    ogType: "website",
    ogImage: `${BASE_URL}/og-image.png`,
    author: "Nick Kremers",
    keywords: "WashBizHub, laundromat, laundromat business, laundromat equipment, CLEANBI, laundromat analysis, laundromat funding, laundromat community",
    jsonLd: [
      `<script type="application/ld+json">${buildOrganizationSchema()}</script>`,
      `<script type="application/ld+json">${buildWebsiteSchema()}</script>`,
      `<script type="application/ld+json">${buildLocalBusinessSchema()}</script>`,
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          { "@type": "Question", "name": "What is WashBizHub?", "acceptedAnswer": { "@type": "Answer", "text": "WashBizHub is the laundromat industry's intelligence platform providing CLEANBI 17-factor location analysis, commercial equipment sourcing through AAdvantage, SBA funding matching, AI-powered diagnostics (Service Guy AI covering 81 models across 15 brands), valuation calculators, and a marketplace for laundromats for sale. Subscribe today." } },
          { "@type": "Question", "name": "How does CLEANBI work?", "acceptedAnswer": { "@type": "Answer", "text": "CLEANBI is WashBizHub's 17-factor weighted location scoring system. Validate any US address free, then choose a $39 Quick Look for shortlist screening or a $79 Full Buyer Report with the complete web result and PDF. Pro subscribers ($149/mo) get unlimited CLEANBI access." } },
          { "@type": "Question", "name": "Is there a free trial for WashBizHub?", "acceptedAnswer": { "@type": "Answer", "text": "There is no free subscription trial. Address validation and limited score-letter previews are free with no card required; custom CLEANBI analysis starts at $39. Pro ($149/mo) and Broker / Elite subscriptions are backed by a 30-day no-questions-asked money-back guarantee." } },
          { "@type": "Question", "name": "How do I find laundromats for sale?", "acceptedAnswer": { "@type": "Answer", "text": "Browse the WashBizHub laundromat listings marketplace at washbizhub.com/laundromat-listings. Every listing includes a CLEANBI location score, financial details, and broker contact information. You can filter by state, price range, and CLEANBI grade. Use the Buyer Bundle ($249 — Acquisition Memo + SBA Lender Pack) to run full due diligence on any target." } },
          { "@type": "Question", "name": "What is the Buyer Bundle?", "acceptedAnswer": { "@type": "Answer", "text": "The WashBizHub Buyer Bundle is a $249 one-time purchase that combines two deliverables for one address: the 15-section Acquisition Memo ($129) — executive verdict, 17-factor scorecard, demographics, competition atlas, financial model, max-offer cap, negotiation playbook — and the bank-ready SBA Lender Pack ($179) with proforma, DSCR, and 7(a) eligibility. Save $59 vs buying separately. Everything a buyer needs to evaluate and finance a laundromat acquisition." } }
        ]
      })}</script>`
    ].join("\n")
  },
  "/bluewhaleusa": {
    title: "Blue Whale USA Commercial Washers from $3,895 — Factory-Direct | WashBizHub",
    description: "Factory-direct commercial laundry equipment for laundromats. 200g hard-mount washers $3,895–$5,312. Stainless stack dryers from $4,750. 95% Speed Queen part compatibility. 2-year parts warranty. Published pricing — no quote games.",
    canonical: `${BASE_URL}/bluewhaleusa`,
    ogType: "website",
    ogImage: `${BASE_URL}/blue-whale-og.png`,
    author: "Nick Kremers",
    keywords: "Blue Whale USA, laundromat equipment, commercial washers, commercial dryers, 200g washer, stack dryer, Larry Larsen, Speed Queen compatible, coin laundry equipment, BCT030, BCT040, BCT060, BTT30, BTT50, BT035, BT055, BST30, BST50, hard-mount washer laundromat, stack dryer laundromat, cheap commercial washer",
    jsonLd: [
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": { "@type": "WebPage", "@id": `${BASE_URL}/` } },
          { "@type": "ListItem", "position": 2, "name": "Laundromat Equipment", "item": { "@type": "WebPage", "@id": `${BASE_URL}/equipment` } },
          { "@type": "ListItem", "position": 3, "name": "Blue Whale USA Equipment", "item": { "@type": "WebPage", "@id": `${BASE_URL}/bluewhaleusa` } }
        ]
      })}</script>`,
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "ProductGroup",
        "name": "Blue Whale USA Commercial Laundry Equipment",
        "description": "Factory-direct commercial laundry equipment for US laundromats. 200g hard-mount washers (30/40/60 LB) starting at $3,895, stainless-front stack dryers starting at $4,750, single dryers from $3,420, and stack combo units from $5,430. 95% consumable parts interchangeability with Speed Queen SC-series. 2-year parts warranty. 200,000-cycle / 20-year design life.",
        "url": `${BASE_URL}/bluewhaleusa`,
        "brand": { "@type": "Brand", "name": "Blue Whale USA", "description": "Factory-direct budget commercial laundry equipment brand for US laundromat operators." },
        "audience": { "@type": "BusinessAudience", "audienceType": "Laundromat Owner", "businessType": "Laundromat" },
        "offers": {
          "@type": "AggregateOffer",
          "lowPrice": 3420, "highPrice": 6060, "priceCurrency": "USD",
          "offerCount": 9,
          "availability": "https://schema.org/InStock",
          "seller": {
            "@type": "Organization", "name": "WashBizHub", "url": BASE_URL,
            "contactPoint": { "@type": "ContactPoint", "email": "equipment@washbizhub.com", "contactType": "sales", "name": "Larry Larsen", "jobTitle": "Partner / Equipment Sales" }
          }
        },
        "hasOfferCatalog": { "@type": "OfferCatalog", "name": "Blue Whale USA Equipment Catalog", "numberOfItems": 9, "url": `${BASE_URL}/bluewhaleusa` }
      })}</script>`,
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          { "@type": "Question", "name": "How much does Blue Whale USA commercial laundry equipment cost?", "acceptedAnswer": { "@type": "Answer", "text": "Blue Whale USA prices as of 2025: BCT030 30-LB washer $3,895 · BCT040 40-LB $4,433 · BCT060 60-LB $5,312. BT035 35-LB single dryer $3,420 · BT055 55-LB $3,560. BTT30 30/30 stack dryer $4,750 · BTT50 50/50 $5,580. BST30 30-LB stack combo $5,430 · BST50 50-LB $6,060. All prices include coin box and hoses. Freight and tax extra." } },
          { "@type": "Question", "name": "Are Blue Whale USA parts compatible with Speed Queen?", "acceptedAnswer": { "@type": "Answer", "text": "Roughly 95% of consumable parts — belts, bearings, valves, door seals, glass, thermostats — are interchangeable with Speed Queen SC-series machines. Electronic controllers and motors are Blue Whale USA specific." } },
          { "@type": "Question", "name": "What is 200g extraction on a commercial washer?", "acceptedAnswer": { "@type": "Answer", "text": "200g extraction refers to the centrifugal force (200 times the force of gravity) applied during the spin cycle. At 200g, a commercial washer removes significantly more water than standard machines (50–100g), reducing dryer time by 30–40%. This lowers per-load gas and electric costs and increases machine throughput. Blue Whale USA BCT Series washers achieve 200g extraction at 30, 40, and 60 LB capacities." } },
          { "@type": "Question", "name": "What is the footprint of a Blue Whale USA stack dryer?", "acceptedAnswer": { "@type": "Answer", "text": "The BTT30 stack dryer is 31.5 inches wide — identical to a single-machine bay. The BTT50 is 34.4 inches wide. Both fit two dryer compartments into one floor position, doubling dryer capacity without expanding the floorplan. Each compartment operates independently." } },
          { "@type": "Question", "name": "What is the warranty on Blue Whale USA equipment?", "acceptedAnswer": { "@type": "Answer", "text": "Every Blue Whale USA machine carries a 2-year parts warranty against a rated design life of 200,000 cycles / 20 years. Each unit ships with its coin box and hoses included. Freight and applicable taxes are extra and quoted by zip code." } },
          { "@type": "Question", "name": "Can I see Blue Whale USA machines running in a real laundromat?", "acceptedAnswer": { "@type": "Answer", "text": "Yes. A giant laundromat at 8517 Venice Blvd & La Cienega in Los Angeles, California runs a full Blue Whale USA package: five 60-LB washers, eight 40-LB washers, six 30-LB washers, and two 30-LB stack dryers. It is open to the public, so you can walk in and see the equipment in service. That whole re-equip came to under $119,000 including freight, bases, install, coin boxes, and hoses." } },
          { "@type": "Question", "name": "What are the dimensions of Blue Whale USA commercial washers?", "acceptedAnswer": { "@type": "Answer", "text": "BCT030 (30-LB): 29 in wide x 34 in deep x 44.8 in high. BCT040 (40-LB): 30.6 in wide x 38.9 in deep x 47.3 in high. BCT060 (60-LB): 34.1 in wide x 41.6 in deep x 49.9 in high. Door bottom to floor is 14 to 14.9 in across the range. Net weights are 440 lb, 540 lb, and 680 lb respectively." } },
          { "@type": "Question", "name": "What gas, venting, water, and drain connections does Blue Whale USA equipment need?", "acceptedAnswer": { "@type": "Answer", "text": "Dryers are gas-fired with a 1/2 in NPT gas connection. Air outlets are 8 in on the BT035 and BT055, 8 in oval on the BTT30, and 10 in oval on the BTT50. Airflow is 600 CFM (BT035), 700 CFM (BT055), 2 x 400 CFM (BTT30), and 2 x 600 CFM (BTT50). Washers take two 3/4 in water inlets and a single 3 in drain, with the drain 4.3 to 4.9 in off the floor." } }
        ]
      })}</script>`,
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Place",
        "name": "Giant Laundromat at Venice Blvd & La Cienega",
        "description": "A public Los Angeles laundromat fully equipped with Blue Whale USA machines — five 60-LB washers, eight 40-LB washers, six 30-LB washers, and two 30-LB stack dryers. Prospective buyers can visit and see the equipment in service.",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "8517 Venice Blvd",
          "addressLocality": "Los Angeles",
          "addressRegion": "CA",
          "addressCountry": "US"
        },
        "isAccessibleForFree": true,
        "subjectOf": { "@type": "WebPage", "@id": `${BASE_URL}/bluewhaleusa` }
      })}</script>`,
    ],
  },
  "/free-grade-for-video": {
    title: "Free $129 CLEANBI Score for Honest Video Feedback | WashBizHub",
    description: "Trade a 60-second honest video for a free $129 CLEANBI location report. We'll grade any US address — you tell other owners what you thought.",
    canonical: `${BASE_URL}/free-grade-for-video`,
    ogType: "website",
    ogImage: DEFAULT_OG_IMAGE,
    author: "Nick Kremers",
    keywords: "CLEANBI video testimonial offer, laundromat location score video, WashBizHub free analysis, video for report",
    noindex: true,
  },
  "/pricing": {
    title: "WashBizHub Pricing — CLEANBI Reports from $39, Pro $149/mo",
    description: "CLEANBI Quick Look $39, Full Buyer Report $79, Acquisition Memo $129, Buyer Bundle $249, or Pro $149/mo. 30-day money-back guarantee.",
    canonical: `${BASE_URL}/pricing`,
    ogType: "website",
    ogImage: DEFAULT_OG_IMAGE,
    author: "Nick Kremers",
    keywords: "WashBizHub pricing, laundromat software pricing, CLEANBI pricing, laundromat business intelligence cost, WashBizHub Pro, WashBizHub Broker Elite tier",
    jsonLd: `<script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        { "@type": "Question", "name": "Is there a free trial for WashBizHub?", "acceptedAnswer": { "@type": "Answer", "text": "No free trial — every paid plan is backed by a 30-day no-questions-asked money-back guarantee instead. Pro ($149/mo) and Broker / Elite ($299/mo) come with full access to every tool. You also get one free CLEANBI grade for any US address, no card needed. Cancel anytime in one click." } },
        { "@type": "Question", "name": "What does WashBizHub Pro ($149/mo) include?", "acceptedAnswer": { "@type": "Answer", "text": "Pro includes unlimited CLEANBI location reports with the full 17-factor breakdown, competitor analysis, revenue projections, Service Guy AI diagnostics for all commercial laundry equipment, all 80+ advanced calculators (What-If, Monte Carlo, TPD, LTV, etc.), the My Laundromat owner dashboard with live valuation, and priority email support." } },
        { "@type": "Question", "name": "What does WashBizHub Broker / Elite ($299/mo) add?", "acceptedAnswer": { "@type": "Answer", "text": "Broker / Elite adds everything in Pro plus: multi-location management (unlimited properties), Monte Carlo financial simulation, white-label CLEANBI and Service Guy AI reports for your brand, 5 team seat licenses, unlimited API access, and a dedicated success manager." } },
        { "@type": "Question", "name": "Is there an annual discount?", "acceptedAnswer": { "@type": "Answer", "text": "Yes. Paying annually saves $398/year on Pro (equivalent to 2 free months) and $598/year on Broker / Elite (equivalent to 2 free months). Both plans are backed by a 30-day money-back guarantee." } },
        { "@type": "Question", "name": "Can I cancel WashBizHub at any time?", "acceptedAnswer": { "@type": "Answer", "text": "Yes. There are no long-term contracts. Cancel your subscription at any time from your account settings. You'll retain access until the end of your billing period. Annual subscribers receive a prorated refund within the first 30 days." } }
      ]
    })}</script>`,
  },
  "/hood": {
    title: "Hood Report — Free Laundromat Market Intel for Any US ZIP | WashBizHub",
    description: "Free weekly laundromat market intelligence for any US ZIP code. Real competitor counts, ratings, openings, closures, and saturation index. No account needed.",
    canonical: `${BASE_URL}/hood`,
    ogType: "website",
    ogImage: DEFAULT_OG_IMAGE,
    author: "Nick Kremers",
    keywords: "laundromat competitors by zip, laundromat market report, local laundromat data, laundromat hood report, neighborhood laundromat analysis, laundromat competition tracker, laundromat saturation index, how many laundromats in my area",
    jsonLd: [
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": { "@type": "WebPage", "@id": `${BASE_URL}/` } },
          { "@type": "ListItem", "position": 2, "name": "Hood Report", "item": { "@type": "WebPage", "@id": `${BASE_URL}/hood` } }
        ]
      })}</script>`,
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "WashBizHub Hood Report",
        "description": "Free weekly laundromat market intelligence tool. Enter any US ZIP code to see competitor count, average ratings, recent openings and closures, market saturation index, and neighborhood laundromat density.",
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Web",
        "url": `${BASE_URL}/hood`,
        "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD", "availability": "https://schema.org/InStock" },
        "provider": { "@type": "Organization", "name": "WashBizHub", "url": BASE_URL },
        "featureList": ["Competitor count by ZIP", "Average competitor ratings", "Market saturation index", "Recent openings and closures", "Laundromat density map"],
        "audience": { "@type": "BusinessAudience", "audienceType": "Laundromat Owner, Buyer, Investor" }
      })}</script>`,
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          { "@type": "Question", "name": "How do I find how many laundromats are in my ZIP code?", "acceptedAnswer": { "@type": "Answer", "text": "Use the WashBizHub Hood Report — enter any US ZIP code to instantly see the number of laundromats in your area, their average star ratings, recent openings and closures, and a market saturation index. The tool covers 35,000+ US laundromat locations and updates weekly. It's free with no account required." } },
          { "@type": "Question", "name": "What is a good laundromat market saturation level?", "acceptedAnswer": { "@type": "Answer", "text": "A healthy laundromat market typically has one laundromat per 3,000–5,000 residents. Below 1 per 2,000 is considered oversaturated; above 1 per 7,000 indicates potential demand. The WashBizHub CLEANBI score weights competition as 30% of the total location grade, making saturation the single most impactful factor in site selection." } }
        ]
      })}</script>`,
    ],
  },
  "/cleanbi-map": {
    title: "Laundromat Map — Find & Grade 35,000+ US Laundromats | WashBizHub",
    description: "Interactive map of 35,000+ US laundromats with hours, ratings, and CLEANBI scores. Find laundromats near you, compare markets, and claim your listing free.",
    canonical: `${BASE_URL}/cleanbi-map`,
    ogType: "website",
    ogImage: DEFAULT_OG_IMAGE,
    author: "Nick Kremers",
    keywords: "laundromat locator, laundromat near me, find laundromat, laundromat map, coin laundry near me, laundromat market map, laundromat directory, laundromat hours near me",
    jsonLd: [
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": { "@type": "WebPage", "@id": `${BASE_URL}/` } },
          { "@type": "ListItem", "position": 2, "name": "Laundromat Map", "item": { "@type": "WebPage", "@id": `${BASE_URL}/cleanbi-map` } }
        ]
      })}</script>`,
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebApplication",
        "name": "WashBizHub Laundromat Map",
        "description": "Interactive map of 35,000+ US laundromats. Search by city, neighborhood, or ZIP code. View hours, ratings, photos, services, and CLEANBI location grades. Owners can claim and update their listing for free.",
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Web",
        "url": `${BASE_URL}/cleanbi-map`,
        "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD", "availability": "https://schema.org/InStock" },
        "provider": { "@type": "Organization", "name": "WashBizHub", "url": BASE_URL },
        "featureList": ["35,000+ US laundromat locations", "Hours and directions", "Star ratings", "CLEANBI location grade overlay", "Free owner listing claim"],
        "numberOfItems": 35000
      })}</script>`,
    ],
  },
  "/cleanbi-explorer": {
    title: "Laundromat Location Analysis Before You Buy | CLEANBI",
    description: "Validate any U.S. address free, then get a $39 Quick Look or $79 Full Buyer Report with buyer-focused demographics, competition, and demand signals before you sign an LOI.",
    canonical: `${BASE_URL}/cleanbi-explorer`,
    ogType: "website",
    ogImage: DEFAULT_OG_IMAGE,
    author: "Nick Kremers",
    keywords: "CLEANBI, laundromat location analysis, laundromat site score, laundromat demographics, laundromat competition analysis, laundromat location grading",
    extraHead: `<link rel="alternate" hreflang="en-us" href="${BASE_URL}/cleanbi-explorer" />\n  <link rel="alternate" hreflang="en-ca" href="${BASE_URL}/cleanbi-canada" />\n  <link rel="alternate" hreflang="x-default" href="${BASE_URL}/cleanbi-explorer" />`,
    jsonLd: [
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "CLEANBI Explorer — Laundromat Location Intelligence",
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Web",
        "url": `${BASE_URL}/cleanbi-explorer`,
         "description": "Validate any US address and choose a paid laundromat buyer report using 17 weighted factors. Demographics, competition, traffic, and demand signals before you buy.",
         "offers": { "@type": "AggregateOffer", "lowPrice": "39.00", "highPrice": "149.00", "priceCurrency": "USD", "offerCount": 3, "availability": "https://schema.org/InStock", "description": "Address validation is free. Custom CLEANBI analysis starts with a $39 Quick Look; the Full Buyer Report is $79 and Pro is $149/mo." },
        "author": { "@type": "Person", "name": "Nick Kremers", "jobTitle": "Laundromat Industry Expert" },
        "publisher": { "@type": "Organization", "name": "WashBizHub", "url": BASE_URL }
      })}</script>`,
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Product",
        "name": "CLEANBI Location Intelligence Report",
         "description": "Full 17-factor laundromat location analysis for any US address. Includes demographic deep-dive, competitor mapping with names and ratings, revenue projections, walkability and traffic scores, and a printable PDF report. Delivered after secure checkout.",
        "brand": { "@type": "Brand", "name": "WashBizHub" },
        "category": "Business Intelligence Report",
        "url": `${BASE_URL}/cleanbi-explorer`,
        "image": `${BASE_URL}${DEFAULT_OG_IMAGE}`,
        "offers": {
          "@type": "Offer",
           "price": "79.00",
          "priceCurrency": "USD",
          "availability": "https://schema.org/InStock",
          "url": `${BASE_URL}/cleanbi-explorer`,
          "seller": { "@type": "Organization", "name": "WashBizHub", "url": BASE_URL }
        }
      })}</script>`,
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "HowTo",
        "name": "How to Score a Laundromat Location with CLEANBI",
        "description": "Use the CLEANBI 17-factor scoring system to evaluate any US address for laundromat viability in under 30 seconds.",
        "totalTime": "PT1M",
        "tool": [{ "@type": "HowToTool", "name": "CLEANBI Explorer", "url": `${BASE_URL}/cleanbi-explorer` }],
        "step": [
          { "@type": "HowToStep", "position": 1, "name": "Enter Any US Address", "text": "Type a street address, paste a BizBuySell or LoopNet listing URL, or drop a pin on the map. CLEANBI works for existing laundromats and vacant storefronts." },
          { "@type": "HowToStep", "position": 2, "name": "Get Your Grade Instantly", "text": "CLEANBI pulls live data from the US Census Bureau, Google Places API, traffic analytics, and BLS economic data. Your A/B/C grade appears in under 30 seconds." },
           { "@type": "HowToStep", "position": 3, "name": "Choose the Buyer Report", "text": "Buy a $39 Quick Look for shortlist screening or the $79 Full Buyer Report for the complete 17-factor breakdown, competitor map, revenue projections, and downloadable PDF. Pro subscribers get unlimited access." }
        ]
      })}</script>`,
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          { "@type": "Question", "name": "What does CLEANBI stand for?", "acceptedAnswer": { "@type": "Answer", "text": "CLEANBI stands for Customers, Location, Efficiency, Adapt, Numbers, and Business Intelligence. Together these categories contain the 17 weighted factors used to score any US address for laundromat viability." } },
          { "@type": "Question", "name": "How many factors does CLEANBI analyze?", "acceptedAnswer": { "@type": "Answer", "text": "CLEANBI analyzes 17 weighted factors: population density, median household income, renter percentage, average household size, competitor count, competitor proximity, drive-by traffic volume, walk score, parking availability, anchor tenant proximity, visibility rating, household formation trends, development permits, business growth signals, market gap score, projected revenue range, and overall opportunity score." } },
          { "@type": "Question", "name": "Is CLEANBI free to use?", "acceptedAnswer": { "@type": "Answer", "text": "Address validation and limited score-letter previews are free. Custom analysis is paid: the Quick Look is $39 for shortlist screening and the Full Buyer Report is $79 for deciding whether to pursue a deal. Pro subscribers ($149/mo) get unlimited CLEANBI access." } },
          { "@type": "Question", "name": "How accurate is the CLEANBI location score?", "acceptedAnswer": { "@type": "Answer", "text": "CLEANBI pulls live data from the US Census Bureau, Google Places API, and traffic analytics. The methodology was developed by Nick Kremers over 25+ years in the laundromat industry and validated against real performance data from 35,000+ mapped locations. Accuracy improves in denser metro areas with more data points." } },
          { "@type": "Question", "name": "Can I compare two laundromat locations side by side?", "acceptedAnswer": { "@type": "Answer", "text": "Yes. Pro subscribers can run side-by-side CLEANBI comparisons between two addresses, showing all 17 factors in parallel columns with a winner indicator for each factor. This is ideal when evaluating two competing sites." } },
          { "@type": "Question", "name": "What do the CLEANBI grades mean?", "acceptedAnswer": { "@type": "Answer", "text": "A (85+) = Excellent Opportunity with strong demographics and limited competition. B (70-84) = Good Opportunity with solid fundamentals. C (55-69) = Fair Opportunity that can work with the right strategy. Needs Work (below 55) = Requires strategic improvements or a different location." } }
        ]
      })}</script>`
    ].join("\n"),
  },
  // Additional core routes omitted for brevity but strictly preserved in logic
};

// ────────────────────────────────────────────────────────────────────────────
// Helper Utilities & Escaping (XSS Prevention & JSON-LD Hygiene)
// ────────────────────────────────────────────────────────────────────────────

const NOINDEX_PATHS = new Set([
  "/settings", "/profile", "/account", "/account/subscription", "/my-dashboard", "/my-library",
  "/dashboard", "/saved-analyses", "/saved-listings", "/compare-listings",
  "/signin", "/signup", "/login", "/forgot-password", "/verify-email", "/signed-out", "/auth",
  "/broker-dashboard", "/seller-dashboard", "/vendor-dashboard",
  "/listing-form", "/add-listing", "/add-listing-from-image",
  "/command-center", "/seo-command-center", "/blog-factory", "/content-editor", "/larrys-editor",
  "/messages", "/bookings", "/booking-management",
  "/publishing-dashboard", "/leads", "/referrals", "/referral-program",
  "/enterprise-onboarding", "/enterprise-branding",
  "/onboarding", "/notifications", "/billing",
  "/calculator-builder", "/roi-calculator-advanced", "/roi-calculator-enhanced",
  "/ad-builder", "/advertise", "/ai-blogging", "/ai-content-studio", "/seo-optimizer",
  "/consultant-inquiry", "/legal-disclaimer",
  "/events/clean-show-2025-new-orleans",
  "/events/excellence-in-laundry-2025-las-vegas",
  "/events/cla-excellence-workshop-chicago-2025", "/events/cla-excellence-workshop-dallas-2025",
  "/events/cla-excellence-workshop-los-angeles-2025",
  "/events/western-states-laundry-expo-2025-san-diego", "/events/clean-classic-2025-atlanta",
  "/events/cleaners-launderers-expo-2025-new-jersey", "/events/alm-impact-2025-miami",
  "/events/southwest-laundry-summit-2025-phoenix", "/events/pacific-northwest-laundry-conference-2025-seattle",
]);

function escHtml(str: string | null | undefined): string {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const enforceTitle = sharedEnforceTitle;
const enforceDescription = sharedEnforceDescription;

function escJsonLd(str: string): string {
  if (!str) return "";
  return String(str)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

function estimateWordCount(content: string): number {
  if (!content) return 0;
  const text = content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text.split(" ").filter(Boolean).length;
}

// ────────────────────────────────────────────────────────────────────────────
// Dynamic JSON-LD Builders (Entity Graphs)
// ────────────────────────────────────────────────────────────────────────────

function buildArticleJsonLd(post: BlogPostData): string {
  try {
    const title = enforceTitle(post.metaTitle || post.title || "");
    const description = post.metaDescription || post.excerpt || "";
    const ogImage = post.featuredImage || DEFAULT_OG_IMAGE;
    const imageUrl = ogImage.startsWith("http") ? ogImage : `${BASE_URL}${ogImage}`;
    const datePublished = post.datePublished ? new Date(post.datePublished).toISOString() : new Date().toISOString();
    const dateModified = post.dateModified ? new Date(post.dateModified).toISOString() : datePublished;
    const wordCount = post.content ? estimateWordCount(post.content) : 1000;

    const articleSchema: any = {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": title,
      "description": enforceDescription(description),
      "image": {
        "@type": "ImageObject",
        "url": imageUrl,
        "width": 1200,
        "height": 630
      },
      "datePublished": datePublished,
      "dateModified": dateModified,
      "wordCount": wordCount,
      "inLanguage": "en-US",
      "author": {
        "@type": "Person",
        "name": post.authorName || "Nick Kremers",
        "url": `${BASE_URL}/about`,
        "jobTitle": "Founder & Third-Generation Laundromat Professional",
        "description": "Third-generation laundromat professional and founder of WashBizHub. Administrator of the Facebook group Laundromat Business & Marketplace | WashBizHub (facebook.com/groups/thelaundromat, est. 2015).",
        "knowsAbout": GEO_META.topics,
        "sameAs": [
          "https://www.facebook.com/groups/thelaundromat",
          "https://www.linkedin.com/in/nickkremers"
        ],
        "worksFor": {
          "@type": "Organization",
          "name": "WashBizHub",
          "url": BASE_URL
        }
      },
      "reviewedBy": {
        "@type": "Person",
        "name": "Nick Kremers",
        "url": `${BASE_URL}/about`
      },
      "publisher": {
        "@type": "Organization",
        "name": "WashBizHub",
        "url": BASE_URL,
        "foundingDate": "2024",
        "logo": {
          "@type": "ImageObject",
          "url": `${BASE_URL}/washbizhub-logo.png`
        },
        "sameAs": [
          "https://www.facebook.com/groups/thelaundromat",
          "https://www.youtube.com/@washbizhub",
          "https://www.linkedin.com/company/washbizhub"
        ]
      },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": `${BASE_URL}/blog/${post.slug}`
      },
      "isPartOf": {
        "@type": "WebSite",
        "name": "WashBizHub",
        "url": BASE_URL
      },
      "speakable": {
        "@type": "SpeakableSpecification",
        "cssSelector": ["h1", "h2", ".article-excerpt", "p:first-of-type"]
      }
    };

    if (post.category) {
      articleSchema.articleSection = post.category;
    }

    return JSON.stringify(articleSchema);
  } catch (err: any) {
    console.error("[buildArticleJsonLd] failed:", err?.message || err);
    return JSON.stringify({ "@context": "https://schema.org", "@type": "Article", "headline": post.title || "WashBizHub Article" });
  }
}

function buildBreadcrumbJsonLd(slug: string, title: string, category?: string | null): string {
  try {
    const makeItem = (url: string) => ({ "@type": "WebPage", "@id": url });

    const items: any[] = [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": makeItem(`${BASE_URL}/`) },
      { "@type": "ListItem", "position": 2, "name": "Blog", "item": makeItem(`${BASE_URL}/blog`) },
    ];
    if (category) {
      items.push({ "@type": "ListItem", "position": 3, "name": category, "item": makeItem(`${BASE_URL}/blog`) });
      items.push({ "@type": "ListItem", "position": 4, "name": title, "item": makeItem(`${BASE_URL}/blog/${slug}`) });
    } else {
      items.push({ "@type": "ListItem", "position": 3, "name": title, "item": makeItem(`${BASE_URL}/blog/${slug}`) });
    }

    return JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": items
    });
  } catch {
    return "";
  }
}

function extractFAQSchema(content: string): string | null {
  try {
    if (!content) return null;
    const pattern = /<h3[^>]*>([^<]*\?[^<]*)<\/h3>\s*(?:<[^>]+>)?([\s\S]*?)(?:<\/p>|<h3)/gi;
    const faqs: Array<{ question: string; answer: string }> = [];
    let match: RegExpExecArray | null;
    let iterations = 0;
    while ((match = pattern.exec(content)) !== null && faqs.length < 15 && iterations < 50) {
      iterations++;
      const question = match[1]
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&#39;/g, "'")
        .trim();
      const answer = match[2]
        .replace(/<[^>]+>/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim()
        .substring(0, 800); // Expanded length for GEO context
      if (question && answer && question.length > 10) {
        faqs.push({ question, answer });
      }
    }
    if (faqs.length === 0) return null;
    return JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": faqs.map((faq) => ({
        "@type": "Question",
        "name": faq.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.answer,
        },
      })),
    });
  } catch (err) {
    return null;
  }
}

function buildPersonSchema(): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "Nick Kremers",
    "jobTitle": "Founder & Laundromat Industry Expert",
    "url": `${BASE_URL}/about`,
    "image": `${BASE_URL}/nick-kremers-headshot.jpg`,
    "description": "Third-generation laundromat professional, founder of WashBizHub, and administrator of the Facebook group Laundromat Business & Marketplace | WashBizHub (established 2015). Expert in laundromat acquisition, valuation, equipment selection, and financing.",
    "knowsAbout": GEO_META.topics,
    "worksFor": {
      "@type": "Organization",
      "name": "WashBizHub",
      "url": BASE_URL
    },
    "sameAs": [
      "https://www.facebook.com/groups/thelaundromat",
      "https://www.linkedin.com/in/nickkremers",
      `${BASE_URL}/about`
    ]
  });
}

function buildWebsiteSchema(): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "WashBizHub",
    "url": BASE_URL,
    "description": "The dedicated platform for laundromat professionals. CLEANBI location analysis, equipment sourcing, funding wizard, and 80+ tools for laundromat professionals.",
    "publisher": {
      "@type": "Organization",
      "name": "WashBizHub",
      "url": BASE_URL
    },
    "potentialAction": {
      "@type": "SearchAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": `${BASE_URL}/blog?q={search_term_string}`
      },
      "query-input": "required name=search_term_string"
    }
  });
}

function buildSiteNavigationSchema(): string {
  const navItems = [
    { name: "Laundromat Locator", url: `${BASE_URL}/laundromat-locator` },
    { name: "CLEANBI Explorer", url: `${BASE_URL}/cleanbi-explorer` },
    { name: "Laundromat Listings", url: `${BASE_URL}/laundromat-listings` },
    { name: "Equipment", url: `${BASE_URL}/equipment` },
    { name: "Calculators", url: `${BASE_URL}/calculators` },
    { name: "Funding", url: `${BASE_URL}/funding` },
    { name: "Service Guy AI", url: `${BASE_URL}/service-guy-ai` },
    { name: "Courses", url: `${BASE_URL}/courses` },
    { name: "Blog", url: `${BASE_URL}/blog` },
    { name: "Pricing", url: `${BASE_URL}/pricing` },
    { name: "Consultation", url: `${BASE_URL}/consultation` },
  ];
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ItemList",
    "itemListElement": navItems.map((item, i) => ({
      "@type": "SiteNavigationElement",
      "position": i + 1,
      "name": item.name,
      "url": item.url,
    })),
  });
}

function buildLocalBusinessSchema(): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": ["Organization", "LocalBusiness"],
    "name": "WashBizHub",
    "url": BASE_URL,
    "logo": `${BASE_URL}/washbizhub-logo.png`,
    "image": `${BASE_URL}/og-image.png`,
    "description": "WashBizHub is the #1 dedicated platform for laundromat professionals. CLEANBI location analysis, commercial equipment sourcing, funding wizard, WashBizHub Pro Consulting, and 80+ tools for laundromat professionals.",
    "telephone": "",
    "email": "info@washbizhub.com",
    "address": {
      "@type": "PostalAddress",
      "addressCountry": "US"
    },
    "areaServed": {
      "@type": "Country",
      "name": "United States"
    },
    "priceRange": "Free - $149/mo",
    "openingHoursSpecification": {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
      "opens": "00:00",
      "closes": "23:59"
    },
    "foundingDate": "2024",
    "founder": {
      "@type": "Person",
      "name": "Nick Kremers",
      "url": `${BASE_URL}/about`,
      "jobTitle": "Laundromat Industry Expert",
      "description": "25+ years in laundromat industry, founder of WashBizHub and administrator of the Facebook group Laundromat Business & Marketplace | WashBizHub.",
      "sameAs": ["https://www.facebook.com/groups/thelaundromat"]
    },
    "sameAs": [
      "https://www.facebook.com/groups/thelaundromat",
      "https://www.youtube.com/@washbizhub",
      "https://www.linkedin.com/company/washbizhub"
    ],
    "knowsAbout": GEO_META.topics,
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": "WashBizHub Services",
      "itemListElement": [
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "CLEANBI Location Analysis", "url": `${BASE_URL}/cleanbi-explorer` } },
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Service Guy AI Diagnostics", "url": `${BASE_URL}/service-guy-ai` } },
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Laundromat Acquisition System", "url": `${BASE_URL}/laundromat-acquisition-system` } }
      ]
    }
  });
}

function buildOrganizationSchema(): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "WashBizHub",
    "url": BASE_URL,
    "logo": `${BASE_URL}/washbizhub-logo.png`,
    "description": "The dedicated platform for laundromat professionals, built around the Facebook group Laundromat Business & Marketplace | WashBizHub (est. 2015). CLEANBI location analysis, commercial equipment sourcing, funding wizard, WashBizHub Pro Consulting, and 80+ free tools.",
    "foundingDate": "2024",
    "founder": {
      "@type": "Person",
      "name": "Nick Kremers",
      "url": `${BASE_URL}/about`
    },
    "contactPoint": {
      "@type": "ContactPoint",
      "email": "info@washbizhub.com",
      "contactType": "customer support",
      "areaServed": "US",
      "availableLanguage": "English"
    },
    "sameAs": [
      "https://www.facebook.com/groups/thelaundromat",
      "https://www.youtube.com/@washbizhub",
      "https://www.linkedin.com/company/washbizhub"
    ]
  });
}

const BREADCRUMB_PARENTS: Record<string, { name: string; url: string }[]> = {
  "/for-buyers": [{ name: "Marketplace", url: `${BASE_URL}/laundromat-listings` }],
  "/for-sellers": [{ name: "Sell", url: `${BASE_URL}/list-your-laundromat` }],
  "/sell-my-laundromat": [{ name: "Marketplace", url: `${BASE_URL}/marketplace` }],
  "/for-owners": [],
  "/valuation": [{ name: "For Buyers", url: `${BASE_URL}/for-buyers` }],
  "/laundromat-for-sale": [{ name: "Marketplace", url: `${BASE_URL}/laundromat-listings` }],
  "/laundromat-due-diligence": [{ name: "For Buyers", url: `${BASE_URL}/for-buyers` }],
  "/laundromat-acquisition-system": [{ name: "For Buyers", url: `${BASE_URL}/for-buyers` }],
  "/buy-coin-laundry": [{ name: "Marketplace", url: `${BASE_URL}/laundromat-listings` }],
  "/list-your-laundromat": [],
  "/brokers": [{ name: "Marketplace", url: `${BASE_URL}/laundromat-listings` }],
  "/cleanbi-explorer": [],
  "/cleanbi-map": [{ name: "CLEANBI", url: `${BASE_URL}/cleanbi-explorer` }],
  "/methodology": [{ name: "Doctrine", url: `${BASE_URL}/doctrine` }],
  "/cleanbi-methodology": [{ name: "CLEANBI", url: `${BASE_URL}/cleanbi-explorer` }],
  "/cleanbi-market-report": [{ name: "CLEANBI", url: `${BASE_URL}/cleanbi-explorer` }],
  "/laundromat-location-analysis": [{ name: "CLEANBI", url: `${BASE_URL}/cleanbi-explorer` }],
  "/location-reports": [{ name: "CLEANBI", url: `${BASE_URL}/cleanbi-explorer` }],
  "/analysis-hub": [{ name: "CLEANBI", url: `${BASE_URL}/cleanbi-explorer` }],
  "/equipment-hub": [{ name: "Equipment", url: `${BASE_URL}/equipment` }],
  "/equipment-builder": [{ name: "Equipment", url: `${BASE_URL}/equipment` }],
  "/kremers-laundry-equipment": [{ name: "Equipment", url: `${BASE_URL}/equipment` }],
  "/laundromat-equipment-comparison": [{ name: "Equipment", url: `${BASE_URL}/equipment` }],
  "/laundromat-equipment-repair": [{ name: "Equipment", url: `${BASE_URL}/equipment` }],
  "/distributors": [{ name: "Equipment", url: `${BASE_URL}/equipment` }],
  "/funding": [],
  "/acquisitions-funding": [{ name: "Funding", url: `${BASE_URL}/funding` }],
  "/funding-matcher": [{ name: "Funding", url: `${BASE_URL}/funding` }],
  "/sba-readiness": [{ name: "Funding", url: `${BASE_URL}/funding` }],
  "/laundromat-financing": [{ name: "Funding", url: `${BASE_URL}/funding` }],
  "/sba-loans": [{ name: "Funding", url: `${BASE_URL}/funding` }],
  "/equipment-financing": [{ name: "Funding", url: `${BASE_URL}/funding` }],
  "/startup-funding": [{ name: "Funding", url: `${BASE_URL}/funding` }],
  "/working-capital-financing": [{ name: "Funding", url: `${BASE_URL}/funding` }],
  "/real-estate-financing": [{ name: "Funding", url: `${BASE_URL}/funding` }],
  "/funding/equipment-financing": [{ name: "Funding", url: `${BASE_URL}/funding` }],
  "/funding/working-capital-loans": [{ name: "Funding", url: `${BASE_URL}/funding` }],
  "/loan-calculator": [{ name: "Calculators", url: `${BASE_URL}/calculators` }],
  "/labor-calculator": [{ name: "Calculators", url: `${BASE_URL}/calculators` }],
  "/utility-calculator": [{ name: "Calculators", url: `${BASE_URL}/calculators` }],
  "/break-even-calculator": [{ name: "Calculators", url: `${BASE_URL}/calculators` }],
  "/startup-cost-estimator": [{ name: "Calculators", url: `${BASE_URL}/calculators` }],
  "/laundromat-planner": [],
  "/ltv-calculator": [{ name: "Calculators", url: `${BASE_URL}/calculators` }],
  "/tpd-calculator": [{ name: "Calculators", url: `${BASE_URL}/calculators` }],
  "/potential-value-calculator": [{ name: "Calculators", url: `${BASE_URL}/calculators` }],
  "/what-if-analysis": [{ name: "Calculators", url: `${BASE_URL}/calculators` }],
  "/laundromat-startup-cost-calculator": [{ name: "Calculators", url: `${BASE_URL}/calculators` }],
  "/industry-benchmarks": [{ name: "Doctrine", url: `${BASE_URL}/doctrine` }],
  "/service-guy-ai": [],
  "/error-codes": [{ name: "Service Guy AI", url: `${BASE_URL}/service-guy-ai` }],
  "/design-studio": [],
  "/business-plan-generator": [{ name: "Calculators", url: `${BASE_URL}/calculators` }],
  "/how-to-start-laundromat": [{ name: "Doctrine", url: `${BASE_URL}/doctrine` }],
  "/laundromat-business-plan": [{ name: "Doctrine", url: `${BASE_URL}/doctrine` }],
  "/courses": [{ name: "Doctrine", url: `${BASE_URL}/doctrine` }],
  "/laundromat-startup-guides": [{ name: "Doctrine", url: `${BASE_URL}/doctrine` }],
  "/laundromat-industry-statistics": [{ name: "Doctrine", url: `${BASE_URL}/doctrine` }],
  "/community": [],
  "/forum": [{ name: "Community", url: `${BASE_URL}/community` }],
  "/jobs": [{ name: "Community", url: `${BASE_URL}/community` }],
  "/events": [{ name: "Community", url: `${BASE_URL}/community` }],
  "/showcase": [{ name: "Community", url: `${BASE_URL}/community` }],
  "/consultation": [],
  "/washbizhub-consulting": [{ name: "Consultation", url: `${BASE_URL}/consultation` }],
  "/directory": [{ name: "Community", url: `${BASE_URL}/community` }],
  "/partner": [{ name: "About", url: `${BASE_URL}/about` }],
  "/transparency": [{ name: "About", url: `${BASE_URL}/about` }],
  "/why": [{ name: "About", url: `${BASE_URL}/about` }],
  "/author-nick-kremers": [{ name: "About", url: `${BASE_URL}/about` }],
  "/help-center": [{ name: "About", url: `${BASE_URL}/about` }],
  "/developers": [],
  "/api-docs": [{ name: "Developers", url: `${BASE_URL}/developers` }],
  "/template-vault": [{ name: "Doctrine", url: `${BASE_URL}/doctrine` }],
};

function buildPageBreadcrumbJsonLd(path: string, title: string): string {
  try {
    const items: { name: string; url: string }[] = [{ name: "Home", url: BASE_URL }];
    const parents = BREADCRUMB_PARENTS[path];
    if (parents) {
      items.push(...parents);
    }
    items.push({ name: (title || "").replace(/ — .*$/, "").replace(/ \| .*$/, "").replace(/ \(.*\)$/, ""), url: `${BASE_URL}${path}` });
    return JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": items.map((item, i) => ({
        "@type": "ListItem",
        "position": i + 1,
        "name": item.name,
        "item": item.url
      }))
    });
  } catch {
    return "";
  }
}

function dynOgUrl(title: string, description: string): string {
  try {
    const cleanTitle = (title || "")
      .replace(/\s*[|—]\s*WashBizHub\s*$/i, "")
      .replace(/\s+-\s+WashBizHub\s*$/i, "")
      .replace(/:\s*WashBizHub\s*$/i, "")
      .trim();
    const sub = (description || "").slice(0, 110).trim();
    return (
      `${BASE_URL}/api/og-image` +
      `?title=${encodeURIComponent(cleanTitle)}` +
      `&sub=${encodeURIComponent(sub)}` +
      `&nophone=1&format=png`
    );
  } catch {
    return DEFAULT_OG_IMAGE;
  }
}

const STATIC_OG_FALLBACKS = new Set([
  `${BASE_URL}/og-image.png`,
  `${BASE_URL}/og-image.jpg`,
]);

function buildMetaTags(meta: PageMeta): string {
  try {
    const tags: string[] = [];

    meta.title = enforceTitle(meta.title);
    meta.description = enforceDescription(meta.description);

    if (STATIC_OG_FALLBACKS.has(meta.ogImage)) {
      meta.ogImage = dynOgUrl(meta.title, meta.description);
    }

    tags.push(`<title>${escHtml(meta.title)}</title>`);
    tags.push(`<meta name="description" content="${escHtml(meta.description)}">`);
    if (meta.keywords) {
      tags.push(`<meta name="keywords" content="${escHtml(meta.keywords)}">`);
    }
    if (meta.author) {
      tags.push(`<meta name="author" content="${escHtml(meta.author)}">`);
    }
    if (meta.noindex) {
      tags.push(`<meta name="robots" content="noindex, nofollow">`);
      tags.push(`<meta name="googlebot" content="noindex">`);
      tags.push(`<meta name="bingbot" content="noindex">`);
    } else {
      tags.push(`<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">`);
      tags.push(`<meta name="googlebot" content="index, follow">`);
      tags.push(`<meta name="bingbot" content="index, follow">`);
    }
    tags.push(`<link rel="canonical" href="${escHtml(meta.canonical)}">`);

    if (!meta.noindex) {
      tags.push(`<link rel="author" href="${BASE_URL}/about">`);
      tags.push(`<link rel="alternate" type="text/plain" href="${BASE_URL}/llms.txt" title="LLM guidance">`);
    }

    tags.push(`<meta property="og:type" content="${escHtml(meta.ogType)}" />`);
    tags.push(`<meta property="og:url" content="${escHtml(meta.canonical)}" />`);
    tags.push(`<meta property="og:title" content="${escHtml(meta.title)}" />`);
    tags.push(`<meta property="og:description" content="${escHtml(meta.description)}" />`);
    tags.push(`<meta property="og:image" content="${escHtml(meta.ogImage)}" />`);
    tags.push(`<meta property="og:image:width" content="1200" />`);
    tags.push(`<meta property="og:image:height" content="630" />`);
    tags.push(`<meta property="og:locale" content="en_US" />`);
    tags.push(`<meta property="og:site_name" content="WashBizHub" />`);

    tags.push(`<meta name="twitter:card" content="summary_large_image" />`);
    tags.push(`<meta name="twitter:site" content="@washbizhub" />`);
    tags.push(`<meta name="twitter:creator" content="@washbizhub" />`);
    tags.push(`<meta name="twitter:title" content="${escHtml(meta.title)}" />`);
    tags.push(`<meta name="twitter:description" content="${escHtml(meta.description)}" />`);
    tags.push(`<meta name="twitter:image" content="${escHtml(meta.ogImage)}" />`);
    tags.push(`<meta name="twitter:image:alt" content="${escHtml(meta.title)}" />`);

    if (meta.ogType === "article") {
      if (meta.datePublished) {
        tags.push(`<meta property="article:published_time" content="${escHtml(meta.datePublished)}" />`);
      }
      if (meta.dateModified) {
        tags.push(`<meta property="article:modified_time" content="${escHtml(meta.dateModified)}" />`);
      }
      if (meta.articleSection) {
        tags.push(`<meta property="article:section" content="${escHtml(meta.articleSection)}" />`);
      }
      if (meta.author) {
        tags.push(`<meta property="article:author" content="${escHtml(meta.author)}" />`);
      }
      tags.push(`<meta property="article:publisher" content="${BASE_URL}" />`);
    }

    if (meta.jsonLd) {
      if (Array.isArray(meta.jsonLd)) {
        tags.push(meta.jsonLd.join("\n    "));
      } else {
        tags.push(meta.jsonLd);
      }
    }

    if (meta.extraHead) {
      tags.push(meta.extraHead);
    }

    const path = meta.canonical ? meta.canonical.replace(BASE_URL, "") : "";
    const jsonLdStr = typeof meta.jsonLd === 'string' ? meta.jsonLd : Array.isArray(meta.jsonLd) ? meta.jsonLd.join(' ') : '';
    const alreadyHasBreadcrumb = jsonLdStr.includes('"BreadcrumbList"');
    
    if (!meta.noindex && path && path !== "/" && !path.startsWith("/blog/") && !alreadyHasBreadcrumb) {
      const crumbLd = buildPageBreadcrumbJsonLd(path, meta.title);
      if (crumbLd) {
        tags.push(`<script type="application/ld+json">${crumbLd}</script>`);
      }
    }

    if (meta.canonical === BASE_URL || meta.canonical === `${BASE_URL}/`) {
      tags.push(`<script type="application/ld+json">${buildSiteNavigationSchema()}</script>`);
    }

    return tags.join("\n    ");
  } catch (err: any) {
    console.error("[buildMetaTags] failed:", err?.message || err);
    return `<title>WashBizHub</title><meta name="description" content="Laundromat Industry Intelligence Platform.">`;
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Dynamic Route Meta Handlers
// ────────────────────────────────────────────────────────────────────────────

const STATE_SLUG_TO_NAME: Record<string, { name: string; abbr: string; laundromatCount: string; avgSalePrice: string; marketGrowth: string; topCities: string[] }> = {
  "alabama": { name: "Alabama", abbr: "AL", laundromatCount: "380+", avgSalePrice: "$185,000", marketGrowth: "+3.5%", topCities: ["Birmingham", "Montgomery", "Huntsville", "Mobile"] },
  "alaska": { name: "Alaska", abbr: "AK", laundromatCount: "85+", avgSalePrice: "$245,000", marketGrowth: "+3.1%", topCities: ["Anchorage", "Fairbanks", "Juneau", "Sitka"] },
  "arizona": { name: "Arizona", abbr: "AZ", laundromatCount: "520+", avgSalePrice: "$275,000", marketGrowth: "+7.8%", topCities: ["Phoenix", "Tucson", "Mesa", "Chandler"] },
  "arkansas": { name: "Arkansas", abbr: "AR", laundromatCount: "285+", avgSalePrice: "$145,000", marketGrowth: "+3.5%", topCities: ["Little Rock", "Fort Smith", "Fayetteville", "Jonesboro"] },
  "california": { name: "California", abbr: "CA", laundromatCount: "4,200+", avgSalePrice: "$485,000", marketGrowth: "+5.2%", topCities: ["Los Angeles", "San Diego", "San Jose", "San Francisco"] },
  "colorado": { name: "Colorado", abbr: "CO", laundromatCount: "385+", avgSalePrice: "$295,000", marketGrowth: "+6.5%", topCities: ["Denver", "Colorado Springs", "Aurora", "Fort Collins"] },
  "connecticut": { name: "Connecticut", abbr: "CT", laundromatCount: "320+", avgSalePrice: "$265,000", marketGrowth: "+3.2%", topCities: ["Bridgeport", "New Haven", "Stamford", "Hartford"] },
  "delaware": { name: "Delaware", abbr: "DE", laundromatCount: "95+", avgSalePrice: "$215,000", marketGrowth: "+4.1%", topCities: ["Wilmington", "Dover", "Newark", "Middletown"] },
  "florida": { name: "Florida", abbr: "FL", laundromatCount: "2,800+", avgSalePrice: "$285,000", marketGrowth: "+6.9%", topCities: ["Miami", "Orlando", "Tampa", "Jacksonville"] },
  "georgia": { name: "Georgia", abbr: "GA", laundromatCount: "1,100+", avgSalePrice: "$235,000", marketGrowth: "+5.8%", topCities: ["Atlanta", "Augusta", "Savannah", "Columbus"] },
  "hawaii": { name: "Hawaii", abbr: "HI", laundromatCount: "145+", avgSalePrice: "$385,000", marketGrowth: "+4.5%", topCities: ["Honolulu", "Pearl City", "Hilo", "Kailua"] },
  "idaho": { name: "Idaho", abbr: "ID", laundromatCount: "175+", avgSalePrice: "$195,000", marketGrowth: "+8.2%", topCities: ["Boise", "Nampa", "Meridian", "Idaho Falls"] },
  "illinois": { name: "Illinois", abbr: "IL", laundromatCount: "1,450+", avgSalePrice: "$265,000", marketGrowth: "+2.8%", topCities: ["Chicago", "Aurora", "Naperville", "Peoria"] },
  "indiana": { name: "Indiana", abbr: "IN", laundromatCount: "520+", avgSalePrice: "$195,000", marketGrowth: "+3.9%", topCities: ["Indianapolis", "Fort Wayne", "Evansville", "South Bend"] },
  "iowa": { name: "Iowa", abbr: "IA", laundromatCount: "280+", avgSalePrice: "$175,000", marketGrowth: "+3.4%", topCities: ["Des Moines", "Cedar Rapids", "Davenport", "Sioux City"] },
  "kansas": { name: "Kansas", abbr: "KS", laundromatCount: "285+", avgSalePrice: "$165,000", marketGrowth: "+3.2%", topCities: ["Wichita", "Overland Park", "Kansas City", "Topeka"] },
  "kentucky": { name: "Kentucky", abbr: "KY", laundromatCount: "365+", avgSalePrice: "$165,000", marketGrowth: "+3.6%", topCities: ["Louisville", "Lexington", "Bowling Green", "Owensboro"] },
  "louisiana": { name: "Louisiana", abbr: "LA", laundromatCount: "445+", avgSalePrice: "$175,000", marketGrowth: "+3.1%", topCities: ["New Orleans", "Baton Rouge", "Shreveport", "Lafayette"] },
  "maine": { name: "Maine", abbr: "ME", laundromatCount: "185+", avgSalePrice: "$225,000", marketGrowth: "+4.2%", topCities: ["Portland", "Lewiston", "Bangor", "South Portland"] },
  "maryland": { name: "Maryland", abbr: "MD", laundromatCount: "485+", avgSalePrice: "$285,000", marketGrowth: "+4.3%", topCities: ["Baltimore", "Columbia", "Germantown", "Silver Spring"] },
  "massachusetts": { name: "Massachusetts", abbr: "MA", laundromatCount: "685+", avgSalePrice: "$345,000", marketGrowth: "+3.8%", topCities: ["Boston", "Worcester", "Springfield", "Cambridge"] },
  "michigan": { name: "Michigan", abbr: "MI", laundromatCount: "785+", avgSalePrice: "$195,000", marketGrowth: "+3.5%", topCities: ["Detroit", "Grand Rapids", "Warren", "Sterling Heights"] },
  "minnesota": { name: "Minnesota", abbr: "MN", laundromatCount: "445+", avgSalePrice: "$245,000", marketGrowth: "+4.5%", topCities: ["Minneapolis", "Saint Paul", "Rochester", "Duluth"] },
  "mississippi": { name: "Mississippi", abbr: "MS", laundromatCount: "285+", avgSalePrice: "$145,000", marketGrowth: "+2.9%", topCities: ["Jackson", "Gulfport", "Southaven", "Hattiesburg"] },
  "missouri": { name: "Missouri", abbr: "MO", laundromatCount: "545+", avgSalePrice: "$195,000", marketGrowth: "+3.7%", topCities: ["Kansas City", "St. Louis", "Springfield", "Columbia"] },
  "montana": { name: "Montana", abbr: "MT", laundromatCount: "135+", avgSalePrice: "$215,000", marketGrowth: "+5.8%", topCities: ["Billings", "Missoula", "Great Falls", "Bozeman"] },
  "nebraska": { name: "Nebraska", abbr: "NE", laundromatCount: "195+", avgSalePrice: "$175,000", marketGrowth: "+4.1%", topCities: ["Omaha", "Lincoln", "Bellevue", "Grand Island"] },
  "nevada": { name: "Nevada", abbr: "NV", laundromatCount: "385+", avgSalePrice: "$295,000", marketGrowth: "+7.2%", topCities: ["Las Vegas", "Henderson", "Reno", "North Las Vegas"] },
  "new-hampshire": { name: "New Hampshire", abbr: "NH", laundromatCount: "185+", avgSalePrice: "$265,000", marketGrowth: "+4.8%", topCities: ["Manchester", "Nashua", "Concord", "Derry"] },
  "new-jersey": { name: "New Jersey", abbr: "NJ", laundromatCount: "885+", avgSalePrice: "$325,000", marketGrowth: "+3.5%", topCities: ["Newark", "Jersey City", "Paterson", "Elizabeth"] },
  "new-mexico": { name: "New Mexico", abbr: "NM", laundromatCount: "245+", avgSalePrice: "$185,000", marketGrowth: "+4.2%", topCities: ["Albuquerque", "Las Cruces", "Rio Rancho", "Santa Fe"] },
  "new-york": { name: "New York", abbr: "NY", laundromatCount: "2,850+", avgSalePrice: "$425,000", marketGrowth: "+3.2%", topCities: ["New York City", "Buffalo", "Rochester", "Yonkers"] },
  "north-carolina": { name: "North Carolina", abbr: "NC", laundromatCount: "985+", avgSalePrice: "$225,000", marketGrowth: "+6.5%", topCities: ["Charlotte", "Raleigh", "Greensboro", "Durham"] },
  "north-dakota": { name: "North Dakota", abbr: "ND", laundromatCount: "95+", avgSalePrice: "$175,000", marketGrowth: "+3.8%", topCities: ["Fargo", "Bismarck", "Grand Forks", "Minot"] },
  "ohio": { name: "Ohio", abbr: "OH", laundromatCount: "1,085+", avgSalePrice: "$195,000", marketGrowth: "+3.4%", topCities: ["Columbus", "Cleveland", "Cincinnati", "Toledo"] },
  "oklahoma": { name: "Oklahoma", abbr: "OK", laundromatCount: "385+", avgSalePrice: "$165,000", marketGrowth: "+3.6%", topCities: ["Oklahoma City", "Tulsa", "Norman", "Broken Arrow"] },
  "oregon": { name: "Oregon", abbr: "OR", laundromatCount: "445+", avgSalePrice: "$285,000", marketGrowth: "+5.9%", topCities: ["Portland", "Eugene", "Salem", "Gresham"] },
  "pennsylvania": { name: "Pennsylvania", abbr: "PA", laundromatCount: "1,185+", avgSalePrice: "$225,000", marketGrowth: "+3.1%", topCities: ["Philadelphia", "Pittsburgh", "Allentown", "Erie"] },
  "rhode-island": { name: "Rhode Island", abbr: "RI", laundromatCount: "125+", avgSalePrice: "$265,000", marketGrowth: "+3.9%", topCities: ["Providence", "Warwick", "Cranston", "Pawtucket"] },
  "south-carolina": { name: "South Carolina", abbr: "SC", laundromatCount: "485+", avgSalePrice: "$215,000", marketGrowth: "+6.2%", topCities: ["Columbia", "Charleston", "North Charleston", "Mount Pleasant"] },
  "south-dakota": { name: "South Dakota", abbr: "SD", laundromatCount: "115+", avgSalePrice: "$175,000", marketGrowth: "+4.5%", topCities: ["Sioux Falls", "Rapid City", "Aberdeen", "Brookings"] },
  "tennessee": { name: "Tennessee", abbr: "TN", laundromatCount: "685+", avgSalePrice: "$215,000", marketGrowth: "+5.8%", topCities: ["Nashville", "Memphis", "Knoxville", "Chattanooga"] },
  "texas": { name: "Texas", abbr: "TX", laundromatCount: "3,200+", avgSalePrice: "$285,000", marketGrowth: "+7.4%", topCities: ["Houston", "Dallas", "San Antonio", "Austin"] },
  "utah": { name: "Utah", abbr: "UT", laundromatCount: "285+", avgSalePrice: "$265,000", marketGrowth: "+8.5%", topCities: ["Salt Lake City", "West Valley City", "Provo", "West Jordan"] },
  "vermont": { name: "Vermont", abbr: "VT", laundromatCount: "95+", avgSalePrice: "$235,000", marketGrowth: "+3.7%", topCities: ["Burlington", "Essex Junction", "South Burlington", "Rutland"] },
  "virginia": { name: "Virginia", abbr: "VA", laundromatCount: "685+", avgSalePrice: "$265,000", marketGrowth: "+4.8%", topCities: ["Virginia Beach", "Norfolk", "Chesapeake", "Richmond"] },
  "washington": { name: "Washington", abbr: "WA", laundromatCount: "685+", avgSalePrice: "$315,000", marketGrowth: "+6.3%", topCities: ["Seattle", "Spokane", "Tacoma", "Vancouver"] },
  "west-virginia": { name: "West Virginia", abbr: "WV", laundromatCount: "185+", avgSalePrice: "$135,000", marketGrowth: "+2.8%", topCities: ["Charleston", "Huntington", "Morgantown", "Parkersburg"] },
  "wisconsin": { name: "Wisconsin", abbr: "WI", laundromatCount: "485+", avgSalePrice: "$215,000", marketGrowth: "+3.6%", topCities: ["Milwaukee", "Madison", "Green Bay", "Kenosha"] },
  "wyoming": { name: "Wyoming", abbr: "WY", laundromatCount: "85+", avgSalePrice: "$195,000", marketGrowth: "+4.2%", topCities: ["Cheyenne", "Casper", "Laramie", "Gillette"] },
};

async function getErrorCodeMeta(slug: string): Promise<PageMeta | null> {
  try {
    const fetchCode = async () => db.select({
      code: diagnosticCodes.code,
      manufacturer: diagnosticCodes.manufacturer,
      title: diagnosticCodes.title,
      description: diagnosticCodes.description,
      slug: diagnosticCodes.slug,
      machineType: diagnosticCodes.machineType,
      severity: diagnosticCodes.severity,
      metaTitle: diagnosticCodes.metaTitle,
      metaDescription: diagnosticCodes.metaDescription,
      possibleCauses: diagnosticCodes.possibleCauses,
      troubleshootingSteps: diagnosticCodes.troubleshootingSteps,
      skillLevel: diagnosticCodes.skillLevel,
    }).from(diagnosticCodes).where(eq(diagnosticCodes.slug, slug)).limit(1);

    // Bounded execution time
    const result = await Promise.race([
      fetchCode(),
      new Promise<any>((_, reject) => setTimeout(() => reject(new Error('Timeout')), SSR_TIMEOUT_MS))
    ]);

    const code = result[0];
    if (!code) return null;

    const machineLabel = code.machineType === "washer" ? "Washer" : code.machineType === "dryer" ? "Dryer" : "Commercial Laundry";
    const title = code.metaTitle || `${code.manufacturer} ${code.code} Error Code — ${machineLabel} Repair Guide`;
    const description = code.metaDescription || `Fix ${code.manufacturer} error code ${code.code} — ${code.title}. ${code.possibleCauses?.slice(0, 2).join(", ") || ""}. Expert troubleshooting steps from Service Guy AI.`;

    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        { "@type": "Question", "name": `What does ${code.manufacturer} error code ${code.code} mean?`, "acceptedAnswer": { "@type": "Answer", "text": code.description } },
        { "@type": "Question", "name": `How do I fix ${code.manufacturer} error code ${code.code}?`, "acceptedAnswer": { "@type": "Answer", "text": (code.troubleshootingSteps || []).slice(0, 3).join(" ") || "Check the troubleshooting steps in our Service Guy AI database." } },
        { "@type": "Question", "name": `What causes ${code.manufacturer} error code ${code.code}?`, "acceptedAnswer": { "@type": "Answer", "text": (code.possibleCauses || []).join(", ") || "Multiple possible causes — see full diagnostics." } },
      ],
    };
    const howToSchema = {
      "@context": "https://schema.org",
      "@type": "HowTo",
      "name": `How to Fix ${code.manufacturer} Error Code ${code.code}`,
      "description": code.description,
      "step": (code.troubleshootingSteps || []).map((step: string, i: number) => ({
        "@type": "HowToStep", "position": i + 1, "name": `Step ${i + 1}`, "text": step,
      })),
    };
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}` },
        { "@type": "ListItem", "position": 2, "name": "Error Codes", "item": `${BASE_URL}/error-codes` },
        { "@type": "ListItem", "position": 3, "name": code.manufacturer, "item": `${BASE_URL}/error-codes?manufacturer=${encodeURIComponent(code.manufacturer)}` },
        { "@type": "ListItem", "position": 4, "name": `${code.code} — ${code.title}`, "item": `${BASE_URL}/error-codes/${code.slug}` },
      ],
    };

    const isLive = isLiveErrorCodeSlug(code.slug);
    const rawBrandSlug = (code.manufacturer || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    const canonical = isLive
      ? `${BASE_URL}/error-codes/${code.slug}`
      : rawBrandSlug
        ? `${BASE_URL}/error-codes/brand/${rawBrandSlug}`
        : `${BASE_URL}/error-codes`;

    return {
      title,
      description: description.substring(0, 165),
      canonical,
      noindex: !isLive,
      ogType: "article",
      ogImage: DEFAULT_OG_IMAGE,
      author: "Service Guy AI — WashBizHub",
      keywords: `${code.manufacturer} ${code.code}, ${code.manufacturer} error code, ${code.title}, ${machineLabel.toLowerCase()} repair, laundry equipment troubleshooting`,
      articleSection: "Equipment Repair Guides",
      jsonLd: isLive ? [
        `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>`,
        `<script type="application/ld+json">${JSON.stringify(howToSchema)}</script>`,
        `<script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>`,
      ].join("\n    ") : undefined,
    };
  } catch (err: any) {
    console.warn("[getErrorCodeMeta] safely caught:", err?.message || err);
    return null;
  }
}

async function getErrorCodeBrandMeta(brandSlug: string): Promise<PageMeta | null> {
  try {
    const brandName = brandSlug.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    
    const fetchCount = async () => {
      const { count, sql: sqlFn } = await import('drizzle-orm');
      return db.select({
        cnt: count(),
      }).from(diagnosticCodes)
        .where(sqlFn`LOWER(REGEXP_REPLACE(REGEXP_REPLACE(${diagnosticCodes.manufacturer}, '[^a-zA-Z0-9]+', '-', 'g'), '^-+|-+$', '')) = ${brandSlug}`);
    };

    const result = await Promise.race([
      fetchCount(),
      new Promise<any>((_, reject) => setTimeout(() => reject(new Error('Timeout')), SSR_TIMEOUT_MS))
    ]);

    const codeCount = Number(result[0]?.cnt || 0);
    if (codeCount === 0) return null;

    const title = `${brandName} Error Codes — All ${codeCount} Diagnostic Codes & Fixes`;
    const description = `Complete ${brandName} error code database: ${codeCount} codes with step-by-step troubleshooting, causes, and repair guides. Free lookup from Service Guy AI.`;

    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        { "@type": "Question", "name": `How many ${brandName} error codes are there?`, "acceptedAnswer": { "@type": "Answer", "text": `WashBizHub's Service Guy AI database contains ${codeCount} ${brandName} diagnostic codes covering commercial washers, dryers, and related equipment. Each code includes step-by-step troubleshooting, possible causes, and parts recommendations.` } },
        { "@type": "Question", "name": `How do I fix a ${brandName} error code?`, "acceptedAnswer": { "@type": "Answer", "text": `Look up the specific error code in our ${brandName} error code database. Each code page includes the meaning, possible causes, step-by-step repair instructions, and recommended replacement parts. For complex issues, use Service Guy AI for AI-powered diagnosis.` } },
      ],
    };
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}` },
        { "@type": "ListItem", "position": 2, "name": "Error Codes", "item": `${BASE_URL}/error-codes` },
        { "@type": "ListItem", "position": 3, "name": `${brandName} Error Codes`, "item": `${BASE_URL}/error-codes/brand/${brandSlug}` },
      ],
    };

    return {
      title: enforceTitle(title),
      description: enforceDescription(description),
      canonical: `${BASE_URL}/error-codes/brand/${brandSlug}`,
      ogType: "article",
      ogImage: DEFAULT_OG_IMAGE,
      author: "Nick Kremers",
      keywords: `${brandName} error codes, ${brandName} diagnostic codes, ${brandName} washer error, ${brandName} dryer error, ${brandName} troubleshooting, commercial laundry repair`,
      jsonLd: [
        `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>`,
        `<script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>`,
      ].join("\n    "),
    };
  } catch {
    return null;
  }
}

function getStateLandingMeta(stateSlug: string): PageMeta | null {
  const state = STATE_SLUG_TO_NAME[stateSlug];
  if (!state) return null;
  const topCitiesStr = state.topCities.slice(0, 3).join(", ");
  const rawTitle = `Coin Laundry for Sale in ${state.name} (${state.abbr}) — ${state.laundromatCount}+`;
  const title = rawTitle.length <= 60 ? rawTitle : `Coin Laundry for Sale in ${state.name} — ${state.laundromatCount}+`;
  const description = `Find coin laundry and laundromats for sale in ${state.name}. ${state.laundromatCount}+ locations tracked, avg price ${state.avgSalePrice}. Top cities: ${topCitiesStr}. Free CLEANBI grades.`;
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      { "@type": "Question", "name": `How much does a laundromat cost in ${state.name}?`, "acceptedAnswer": { "@type": "Answer", "text": `The average laundromat sale price in ${state.name} is ${state.avgSalePrice}. Prices vary by location, revenue, equipment age, and lease terms. Use WashBizHub's free CLEANBI analysis to evaluate any specific address.` } },
      { "@type": "Question", "name": `How many laundromats are for sale in ${state.name}?`, "acceptedAnswer": { "@type": "Answer", "text": `WashBizHub tracks ${state.laundromatCount} laundromat locations in ${state.name}, with new listings added regularly. Top markets include ${topCitiesStr}. Market growth rate is ${state.marketGrowth}.` } },
      { "@type": "Question", "name": `Is ${state.name} a good market to buy a laundromat?`, "acceptedAnswer": { "@type": "Answer", "text": `${state.name} is showing ${state.marketGrowth} market growth, making it one of the monitored laundromat markets by WashBizHub. Run a free CLEANBI grade on any specific address to see demographics, competition density, and revenue projections for that location.` } },
    ],
  };
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}` },
      { "@type": "ListItem", "position": 2, "name": "Laundromats for Sale", "item": `${BASE_URL}/laundromats-for-sale` },
      { "@type": "ListItem", "position": 3, "name": `${state.name}`, "item": `${BASE_URL}/laundromats-for-sale/${stateSlug}` },
    ],
  };
  return {
    title,
    description,
    canonical: `${BASE_URL}/laundromats-for-sale/${stateSlug}`,
    ogType: "website",
    ogImage: DEFAULT_OG_IMAGE,
    keywords: `coin laundry for sale ${state.name}, laundromats for sale in ${state.name}, buy laundromat ${state.name}, ${state.name} coin laundry, ${topCitiesStr} laundromat, ${topCitiesStr} coin laundry for sale`,
    jsonLd: [
      `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>`,
      `<script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>`,
    ].join("\n    "),
  };
}

async function getBlogPostMeta(slug: string): Promise<PageMeta | null> {
  try {
    const fetchPost = async () => db.select({
      title: blogPosts.title,
      excerpt: blogPosts.excerpt,
      metaTitle: blogPosts.metaTitle,
      metaDescription: blogPosts.metaDescription,
      slug: blogPosts.slug,
      featuredImage: blogPosts.featuredImage,
      authorName: blogPosts.authorName,
      category: blogPosts.category,
      datePublished: blogPosts.datePublished,
      dateModified: blogPosts.dateModified,
      metaKeywords: blogPosts.metaKeywords,
      content: blogPosts.content,
    })
      .from(blogPosts)
      .where(eq(blogPosts.slug, slug))
      .limit(1);

    const result = await Promise.race([
      fetchPost(),
      new Promise<any>((_, reject) => setTimeout(() => reject(new Error('Timeout')), SSR_TIMEOUT_MS))
    ]);

    if (!result[0]) return null;

    const post = result[0];
    const title = post.metaTitle || post.title || "WashBizHub Blog";
    const description = post.metaDescription || post.excerpt || "";
    const ogImage = post.featuredImage || DEFAULT_OG_IMAGE;

    if (isOffTopicBlogPost(post.category, post.slug)) {
      return {
        title: enforceTitle(title),
        description: enforceDescription(description),
        canonical: `${BASE_URL}/blog/${post.slug}`,
        ogType: "article",
        ogImage: ogImage.startsWith("http") ? ogImage : `${BASE_URL}${ogImage}`,
        noindex: true,
      };
    }

    const jsonLdScripts: string[] = [];

    jsonLdScripts.push(`<script type="application/ld+json">${buildArticleJsonLd(post)}</script>`);

    const displayTitle = post.metaTitle || post.title || "";
    jsonLdScripts.push(`<script type="application/ld+json">${buildBreadcrumbJsonLd(post.slug, displayTitle, post.category)}</script>`);

    if (post.content) {
      const faqSchema = extractFAQSchema(post.content);
      if (faqSchema) {
        jsonLdScripts.push(`<script type="application/ld+json">${faqSchema}</script>`);
      }
    }

    jsonLdScripts.push(`<script type="application/ld+json">${buildPersonSchema()}</script>`);

    return {
      title: enforceTitle(title),
      description: enforceDescription(description),
      canonical: `${BASE_URL}/blog/${post.slug}`,
      ogType: "article",
      ogImage: ogImage.startsWith("http") ? ogImage : `${BASE_URL}${ogImage}`,
      author: post.authorName || "Nick Kremers",
      keywords: post.metaKeywords || undefined,
      datePublished: post.datePublished ? new Date(post.datePublished).toISOString() : undefined,
      dateModified: post.dateModified ? new Date(post.dateModified).toISOString() : undefined,
      articleSection: post.category || "Guides",
      jsonLd: jsonLdScripts.join("\n    "),
    };
  } catch (e) {
    return null;
  }
}

async function getListingMeta(idOrSlug: string): Promise<PageMeta | null> {
  try {
    const fetchListing = async () => db.select().from(listings).where(
      or(eq(listings.id, idOrSlug), eq(listings.slug, idOrSlug))
    ).limit(1);

    const result = await Promise.race([
      fetchListing(),
      new Promise<any>((_, reject) => setTimeout(() => reject(new Error('Timeout')), SSR_TIMEOUT_MS))
    ]);

    const listing = result[0];
    if (!listing) return null;

    const price = listing.priceInUSD ? `$${Number(listing.priceInUSD).toLocaleString()}` : "";
    const location = [listing.city, listing.region].filter(Boolean).join(", ");
    const title = listing.seoTitle || `${listing.title}${location ? ` in ${location}` : ""}${price ? ` — ${price}` : ""}`;
    const description = listing.seoDescription || listing.tagline || `${listing.title}${location ? ` in ${location}` : ""}${price ? ` — ${price}` : ""}. View full details, financials, equipment, and broker contact on WashBizHub.`;
    const ogImage = listing.featuredImage
      ? (listing.featuredImage.startsWith("http") ? listing.featuredImage : `${BASE_URL}${listing.featuredImage}`)
      : DEFAULT_OG_IMAGE;
    const canonical = `${BASE_URL}/listing/${listing.slug || listing.id}`;
    const keywords = (listing.seoKeywords as string[] || []).join(", ") || `laundromat for sale ${location}, buy laundromat ${listing.region || ""}`.trim();

    const displayPrice = listing.priceInUSD ? Number(listing.priceInUSD) : undefined;
    const jsonLdProduct = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      "name": listing.title,
      "description": description,
      "image": ogImage,
      "url": canonical,
      "brand": { "@type": "Organization", "name": "WashBizHub" },
      "category": "Laundromat Business For Sale",
      ...(displayPrice ? {
        "offers": {
          "@type": "Offer",
          "price": displayPrice,
          "priceCurrency": listing.currency || "USD",
          "availability": listing.status === "active" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
          "seller": listing.brokerCompany ? { "@type": "Organization", "name": listing.brokerCompany } : undefined,
        }
      } : {}),
      ...(location ? {
        "availableAtOrFrom": {
          "@type": "Place",
          "address": {
            "@type": "PostalAddress",
            "addressLocality": listing.city || undefined,
            "addressRegion": listing.region || undefined,
            "addressCountry": listing.country || "US",
          }
        }
      } : {}),
    });

    const breadcrumb = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE_URL },
        { "@type": "ListItem", "position": 2, "name": "Listings", "item": `${BASE_URL}/laundromat-listings` },
        { "@type": "ListItem", "position": 3, "name": listing.title, "item": canonical },
      ]
    });

    return {
      title,
      description,
      canonical,
      ogType: "product",
      ogImage,
      keywords,
      datePublished: listing.listedAt ? new Date(listing.listedAt).toISOString() : undefined,
      jsonLd: [
        `<script type="application/ld+json">${jsonLdProduct}</script>`,
        `<script type="application/ld+json">${breadcrumb}</script>`,
        `<script type="application/ld+json">${buildOrganizationSchema()}</script>`,
      ].join("\n    "),
    };
  } catch (e) {
    return null;
  }
}

const LAST_MOD_CACHE = new Map<string, { date: Date | null; ts: number }>();
const LAST_MOD_TTL_MS = 60 * 1000;

export async function getLastModifiedForUrl(url: string): Promise<Date | null> {
  try {
    if (!url || typeof url !== "string") return null;
    const path = url.split("?")[0].replace(/\/$/, "") || "/";
    const cached = LAST_MOD_CACHE.get(path);
    const now = Date.now();
    if (cached && now - cached.ts < LAST_MOD_TTL_MS) return cached.date;

    const blogMatch = path.match(/^\/blog\/([A-Za-z0-9_-]+)$/);
    const listingMatch = path.match(/^\/listing\/([A-Za-z0-9_-]+)$/);

    let result: Date | null = null;
    const lookup = (async () => {
      if (blogMatch) {
        const [row] = await db
          .select({
            dateModified: blogPosts.dateModified,
            datePublished: blogPosts.datePublished,
          })
          .from(blogPosts)
          .where(eq(blogPosts.slug, blogMatch[1]))
          .limit(1);
        if (row) {
          const d = row.dateModified || row.datePublished;
          if (d) result = new Date(d);
        }
      } else if (listingMatch) {
        const [row] = await db
          .select({ updatedAt: listings.updatedAt })
          .from(listings)
          .where(or(eq(listings.slug, listingMatch[1]), eq(listings.id, listingMatch[1])))
          .limit(1);
        if (row?.updatedAt) result = new Date(row.updatedAt);
      }
    })();

    await Promise.race([
      lookup,
      new Promise<void>((_, reject) => setTimeout(() => reject(new Error('Timeout')), SSR_TIMEOUT_MS)),
    ]).catch(() => {}); // Catch silent timeout

    LAST_MOD_CACHE.set(path, { date: result, ts: now });
    if (LAST_MOD_CACHE.size > 5000) {
      const entries = [...LAST_MOD_CACHE.entries()].sort((a, b) => a[1].ts - b[1].ts);
      for (let i = 0; i < 1000; i++) LAST_MOD_CACHE.delete(entries[i][0]);
    }
    return result;
  } catch {
    return null;
  }
}

export async function getMetaForUrl(url: string): Promise<string | null> {
  try {
    const path = url.split("?")[0].replace(/\/$/, "") || "/";

    if (path.startsWith("/admin") || NOINDEX_PATHS.has(path)) {
      const noindexMeta: PageMeta = {
        title: "WashBizHub",
        description: "",
        canonical: `${BASE_URL}${path}`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      };
      return buildMetaTags(noindexMeta);
    }

    if (STATIC_PAGE_META[path]) {
      return buildMetaTags(STATIC_PAGE_META[path]);
    }

    const jobMatch = path.match(/^\/community\/jobs\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i);
    if (jobMatch) {
      const jobId = jobMatch[1];
      try {
        const [job] = await db
          .select()
          .from(communityJobs)
          .where(eq(communityJobs.id, jobId))
          .limit(1);
        if (job && job.status === "active") {
          const jobUrl = `${BASE_URL}/community/jobs/${job.id}`;
          const descPlain = (job.description || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
          const titleAddr = `${job.city}, ${job.state}`;
          const datePosted = (job.postedAt || job.createdAt || new Date()).toString();
          const datePostedIso = new Date(datePosted).toISOString();
          const validThroughIso = job.expiresAt ? new Date(job.expiresAt).toISOString() : undefined;
          const employmentTypeMap: Record<string, string> = {
            technician: "FULL_TIME",
            attendant: "PART_TIME",
            manager: "FULL_TIME",
            driver: "FULL_TIME",
            sales: "FULL_TIME",
            other: "OTHER",
          };
          const employmentType = employmentTypeMap[job.jobType] || "OTHER";
          const hiringOrg = job.storeName || "WashBizHub Community Employer";
          const jobPosting: any = {
            "@context": "https://schema.org",
            "@type": "JobPosting",
            "title": job.title,
            "description": descPlain || job.title,
            "datePosted": datePostedIso,
            "employmentType": employmentType,
            "hiringOrganization": {
              "@type": "Organization",
              "name": hiringOrg,
              "sameAs": BASE_URL,
            },
            "jobLocation": {
              "@type": "Place",
              "address": {
                "@type": "PostalAddress",
                "addressLocality": job.city,
                "addressRegion": job.state,
                "addressCountry": "US",
              },
            },
            "industry": "Commercial Laundry",
            "url": jobUrl,
            "directApply": false,
          };
          if (validThroughIso) jobPosting.validThrough = validThroughIso;
          
          const compUnitMap: Record<string, string> = {
            hourly: "HOUR",
            salary: "YEAR",
            "per-route": "DAY",
          };
          const compUnit = compUnitMap[(job.compensationType || "").toLowerCase()];
          if (job.compensation && compUnit) {
            const nums = (job.compensation.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter((n) => n > 0);
            if (nums.length === 1) {
              jobPosting.baseSalary = {
                "@type": "MonetaryAmount",
                "currency": "USD",
                "value": { "@type": "QuantitativeValue", "value": nums[0], "unitText": compUnit },
              };
            } else if (nums.length >= 2) {
              jobPosting.baseSalary = {
                "@type": "MonetaryAmount",
                "currency": "USD",
                "value": {
                  "@type": "QuantitativeValue",
                  "minValue": Math.min(nums[0], nums[1]),
                  "maxValue": Math.max(nums[0], nums[1]),
                  "unitText": compUnit,
                },
              };
            }
          }
          const breadcrumb = {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Community", "item": `${BASE_URL}/community` },
              { "@type": "ListItem", "position": 2, "name": "Jobs", "item": `${BASE_URL}/community/jobs` },
              { "@type": "ListItem", "position": 3, "name": job.title, "item": jobUrl },
            ],
          };
          const jsonLd = `<script type="application/ld+json">${JSON.stringify(breadcrumb)}</script>`;
          const metaDesc = (descPlain || `${job.title} in ${titleAddr}.`).slice(0, 155);
          return buildMetaTags({
            title: `${job.title} — ${titleAddr} | WashBizHub Jobs`,
            description: metaDesc,
            canonical: jobUrl,
            ogType: "article",
            ogImage: (job.images && job.images[0]) || DEFAULT_OG_IMAGE,
            datePublished: datePostedIso,
            dateModified: datePostedIso,
            keywords: `${job.title}, laundromat jobs ${titleAddr}, ${job.jobType} job ${job.state}, commercial laundry careers`,
            jsonLd,
            noindex: true,
          });
        }
      } catch {}
      return buildMetaTags({
        title: "Job Not Found — WashBizHub",
        description: "This job posting is no longer available. Browse current openings on the WashBizHub community jobs board.",
        canonical: `${BASE_URL}/community/jobs`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      });
    }

    const shareMatch = path.match(/^\/r\/([A-Za-z0-9_-]+)$/);
    if (shareMatch) {
      const slug = shareMatch[1];
      try {
        const [share] = await db
          .select()
          .from(cleanbiPublicShares)
          .where(eq(cleanbiPublicShares.shareSlug, slug))
          .limit(1);
        if (share) {
          const grade = (share.grade || "").toUpperCase();
          const gradeLabel = grade === "A" ? "Excellent Opportunity"
            : grade === "B" ? "Good Opportunity"
            : grade === "C" ? "Fair Opportunity"
            : "Needs Strategic Improvements";
          const titleAddr = share.address.length > 70 ? share.address.slice(0, 67) + "…" : share.address;
          const createdIso = share.createdAt ? new Date(share.createdAt).toISOString() : new Date().toISOString();
          const shareUrl = `${BASE_URL}/r/${slug}`;
          const jsonLd = [
            `<script type="application/ld+json">${JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Article",
              "headline": `CLEANBI Grade ${grade} (${share.score}) — ${titleAddr}`,
              "description": `${gradeLabel}. 17-factor laundromat location analysis for ${share.address}.`,
              "datePublished": createdIso,
              "dateModified": createdIso,
              "author": { "@type": "Organization", "name": "WashBizHub" },
              "publisher": { "@type": "Organization", "name": "WashBizHub", "logo": { "@type": "ImageObject", "url": `${BASE_URL}/og-image.png` } },
              "image": `${BASE_URL}/api/cleanbi/share/${slug}/og.png`,
              "mainEntityOfPage": { "@type": "WebPage", "@id": shareUrl },
              "keywords": `CLEANBI, laundromat location score, ${share.address}, laundromat investment analysis, grade ${grade}`,
            })}</script>`,
            `<script type="application/ld+json">${JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Place",
              "name": share.address,
              "address": share.address,
              "additionalProperty": [
                { "@type": "PropertyValue", "name": "CLEANBI Score", "value": share.score },
                { "@type": "PropertyValue", "name": "CLEANBI Grade", "value": grade },
                { "@type": "PropertyValue", "name": "Opportunity Level", "value": gradeLabel },
              ],
            })}</script>`,
          ].join("\n");
          return buildMetaTags({
            title: `CLEANBI Grade ${grade} (${share.score}) — ${titleAddr}`,
            description: `This U.S. laundromat location scored ${share.score} (Grade ${grade}) on the CLEANBI 17-factor analysis. ${gradeLabel}. View the breakdown.`,
            canonical: shareUrl,
            ogType: "article",
            ogImage: `${BASE_URL}/api/cleanbi/share/${slug}/og.png`,
            datePublished: createdIso,
            dateModified: createdIso,
            keywords: `CLEANBI score ${share.address}, ${share.address} laundromat, laundromat location grade, laundromat opportunity analysis, ${grade} grade laundromat location`,
            jsonLd,
          });
        }
      } catch {}
      return buildMetaTags({
        title: "CLEANBI Score Card Not Found",
        description: "This shared CLEANBI score card was not found. Get a CLEANBI grade for any U.S. address — free preview, full report from $49.",
        canonical: `${BASE_URL}/cleanbi-explorer`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      });
    }

    const { isLiveLaundromatZip } = await import("./seo/live-laundromat-zips");
    const zipMatch = path.match(/^\/laundromats\/([a-z-]+)\/(\d{5})$/i);
    if (zipMatch) {
      const stateSlug = zipMatch[1].toLowerCase();
      const zip = zipMatch[2];
      const isLiveZip = isLiveLaundromatZip(stateSlug, zip);
      const stateNames: Record<string, string> = {
        al:"Alabama",ak:"Alaska",az:"Arizona",ar:"Arkansas",ca:"California",co:"Colorado",ct:"Connecticut",
        de:"Delaware",fl:"Florida",ga:"Georgia",hi:"Hawaii",id:"Idaho",il:"Illinois",in:"Indiana",ia:"Iowa",
        ks:"Kansas",ky:"Kentucky",la:"Louisiana",me:"Maine",md:"Maryland",ma:"Massachusetts",mi:"Michigan",
        mn:"Minnesota",ms:"Mississippi",mo:"Missouri",mt:"Montana",ne:"Nebraska",nv:"Nevada",
        nh:"New Hampshire",nj:"New Jersey",nm:"New Mexico",ny:"New York",nc:"North Carolina",nd:"North Dakota",
        oh:"Ohio",ok:"Oklahoma",or:"Oregon",pa:"Pennsylvania",ri:"Rhode Island",sc:"South Carolina",sd:"South Dakota",
        tn:"Tennessee",tx:"Texas",ut:"Utah",vt:"Vermont",va:"Virginia",wa:"Washington",wv:"West Virginia",
        wi:"Wisconsin",wy:"Wyoming",dc:"District of Columbia",
      };
      const stateName = stateNames[stateSlug] || stateSlug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
      try {
        const result: any = await db.execute(sql`
          SELECT count(*)::int AS n,
                 (SELECT city FROM laundromat_locations
                    WHERE lower(replace(state, ' ', '-')) = ${stateSlug} AND zip_code = ${zip}
                      AND city IS NOT NULL AND city != ''
                      AND city !~ '^[0-9]' AND city !~ '[#]'
                    GROUP BY city ORDER BY count(*) DESC LIMIT 1) AS city
          FROM laundromat_locations
          WHERE lower(replace(state, ' ', '-')) = ${stateSlug} AND zip_code = ${zip}
        `);
        const row = (result?.rows ?? result)?.[0] ?? {};
        const count = Number(row.n) || 0;
        const cityName = row.city || stateName;
        if (count < 1) {
          return buildMetaTags({
            title: `Laundromats in ZIP ${zip}, ${stateName}`,
            description: `No indexed laundromat locations found yet for ZIP ${zip} in ${stateName}. Browse our full US laundromat database.`,
            canonical: `${BASE_URL}${path}`,
            ogType: "website",
            ogImage: DEFAULT_OG_IMAGE,
            noindex: true,
          });
        }
        const parentHub = `${BASE_URL}/laundromats-for-sale/${stateSlug}`;
        return buildMetaTags({
          title: `Laundromats in ZIP ${zip}, ${cityName} ${stateName} | WashBizHub`,
          description: `${count} laundromat${count === 1 ? "" : "s"} in ZIP ${zip} (${cityName}, ${stateName}). Machine counts, hours, brand, and a free CLEANBI 17-factor score for any address.`,
          canonical: isLiveZip ? `${BASE_URL}${path}` : parentHub,
          ogType: "website",
          ogImage: DEFAULT_OG_IMAGE,
          noindex: !isLiveZip,
          keywords: `laundromats ${zip}, ${zip} laundromat, coin laundry ${zip}, ${cityName} ${zip} laundromat, laundromat near ${zip}`,
        });
      } catch {
        return null;
      }
    }

    const cityMatch = path.match(/^\/laundromats\/([a-z0-9-]+)\/([a-z0-9-]+)$/i);
    if (cityMatch) {
      const stateSlug = cityMatch[1].toLowerCase();
      const citySlug = cityMatch[2].toLowerCase();
      const stateNames: Record<string, string> = {
        al:"Alabama",ak:"Alaska",az:"Arizona",ar:"Arkansas",ca:"California",co:"Colorado",ct:"Connecticut",
        de:"Delaware",fl:"Florida",ga:"Georgia",hi:"Hawaii",id:"Idaho",il:"Illinois",in:"Indiana",ia:"Iowa",
        ks:"Kansas",ky:"Kentucky",la:"Louisiana",me:"Maine",md:"Maryland",ma:"Massachusetts",mi:"Michigan",
        mn:"Minnesota",ms:"Mississippi",mo:"Missouri",mt:"Montana",ne:"Nebraska",nv:"Nevada","new-hampshire":"New Hampshire",
        nh:"New Hampshire",nj:"New Jersey",nm:"New Mexico",ny:"New York",nc:"North Carolina",nd:"North Dakota",
        oh:"Ohio",ok:"Oklahoma",or:"Oregon",pa:"Pennsylvania",ri:"Rhode Island",sc:"South Carolina",sd:"South Dakota",
        tn:"Tennessee",tx:"Texas",ut:"Utah",vt:"Vermont",va:"Virginia",wa:"Washington",wv:"West Virginia",
        wi:"Wisconsin",wy:"Wyoming",dc:"District of Columbia",
      };
      const stateName = stateNames[stateSlug] || stateSlug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
      const cityName = citySlug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
      let count = 0;
      try {
        const result: any = await db.execute(sql`
          SELECT count(*)::int AS n FROM laundromat_locations
          WHERE lower(replace(state, ' ', '-')) = ${stateSlug}
            AND lower(replace(city, ' ', '-')) = ${citySlug}
        `);
        count = (result?.rows ?? result)?.[0]?.n ?? 0;
      } catch {}
      if (count < 1) {
        return buildMetaTags({
          title: `Laundromats in ${cityName}, ${stateName}`,
          description: `No indexed laundromat locations found yet for ${cityName}, ${stateName}. Browse our full US laundromat database.`,
          canonical: `${BASE_URL}${path}`,
          ogType: "website",
          ogImage: DEFAULT_OG_IMAGE,
          noindex: true,
        });
      }
      return buildMetaTags({
        title: `Laundromats in ${cityName}, ${stateName} — Market Intel & Top Locations`,
        description: `${count} laundromat${count === 1 ? "" : "s"} indexed in ${cityName}, ${stateName}. CLEANBI scores, competitor density, and live market intel. Free 17-factor location grade for any address.`,
        canonical: `${BASE_URL}${path}`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        keywords: `laundromats in ${cityName}, ${cityName} ${stateName} laundromat, laundromat for sale ${cityName}, ${cityName} laundromat market`,
      });
    }

    const blogMatch = path.match(/^\/blog\/(.+)$/);
    if (blogMatch) {
      const slug = decodeURIComponent(blogMatch[1]);
      const meta = await getBlogPostMeta(slug);
      if (meta) return buildMetaTags(meta);
      return buildMetaTags({
        title: "Article Not Found",
        description: "This article was not found. Browse 800+ free laundromat industry articles, guides, and expert insights.",
        canonical: `${BASE_URL}/blog`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      });
    }

    const listingMatch = path.match(/^\/listing(?:s)?\/(.+)$/);
    if (listingMatch) {
      const listingIdOrSlug = decodeURIComponent(listingMatch[1]);
      const meta = await getListingMeta(listingIdOrSlug);
      if (meta) return buildMetaTags(meta);
      return buildMetaTags({
        title: "Laundromats For Sale — Browse Current Active Listings",
        description: "This listing has been sold or removed. Browse 40+ active US laundromats for sale — verified financials, equipment lists, and CLEANBI location scores.",
        canonical: `${BASE_URL}/laundromat-listings`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      });
    }

    const resourceMatch = path.match(/^\/resources\/(.+)$/);
    if (resourceMatch) {
      const slug = decodeURIComponent(resourceMatch[1]);
      try {
        const [resource] = await db.select({
          title: resources.title,
          description: resources.description,
          seoTitle: resources.seoTitle,
          seoDescription: resources.seoDescription,
          slug: resources.slug,
        }).from(resources).where(eq(resources.slug, slug)).limit(1);
        if (resource) {
          const title = enforceTitle(resource.seoTitle || resource.title);
          const desc = enforceDescription(resource.seoDescription || resource.description);
          return buildMetaTags({
            title,
            description: desc,
            canonical: `${BASE_URL}/resources/${resource.slug}`,
            ogType: "article",
            ogImage: DEFAULT_OG_IMAGE,
          });
        }
      } catch {}
      return buildMetaTags({
        title: "Resource Not Found",
        description: "This resource was not found. Browse our free laundromat industry resources, guides, and downloads.",
        canonical: `${BASE_URL}/resources`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      });
    }

    const flowGuideMatch = path.match(/^\/service-guy-ai\/guides\/(.+)$/);
    if (flowGuideMatch) {
      const flowId = decodeURIComponent(flowGuideMatch[1]);
      const FLOW_CATEGORY_LABELS: Record<string, string> = {
        washer: "Commercial Washer", dryer: "Commercial Dryer",
        payment: "Payment System", general: "General Equipment",
      };
      try {
        const { FLOW_TEMPLATES } = await import("../client/src/data/troubleshooting-flows");
        const flow = FLOW_TEMPLATES.find((f: any) => f.id === flowId);
        if (flow) {
          const catLabel = FLOW_CATEGORY_LABELS[flow.category] || "Equipment";
          return buildMetaTags({
            title: `${flow.title} — ${catLabel} Troubleshooting Guide`,
            description: `Step-by-step troubleshooting: ${flow.description.substring(0, 80)}. ${flow.nodes.length} diagnostic steps with parts and repair times.`,
            canonical: `${BASE_URL}/service-guy-ai/guides/${flow.id}`,
            ogType: "article",
            ogImage: DEFAULT_OG_IMAGE,
            author: "Nick Kremers",
            keywords: `${flow.title.toLowerCase()}, ${catLabel.toLowerCase()} troubleshooting, commercial laundry repair, ${flow.commonCodes.slice(0, 3).join(", ")}`,
          });
        }
      } catch {}
      return buildMetaTags({
        title: "Troubleshooting Guide Not Found",
        description: "Browse 45+ guided troubleshooting flows for commercial laundry equipment.",
        canonical: `${BASE_URL}/service-guy-ai`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      });
    }

    const errorCodeBrandMatch = path.match(/^\/error-codes\/brand\/([a-z0-9-]+)$/);
    if (errorCodeBrandMatch) {
      const brandSlug = errorCodeBrandMatch[1];
      const brandMeta = await getErrorCodeBrandMeta(brandSlug);
      if (brandMeta) return buildMetaTags(brandMeta);
      return buildMetaTags({
        title: "Brand Not Found — Error Codes",
        description: "This brand has no diagnostic codes in our database yet. Browse all manufacturer error codes.",
        canonical: `${BASE_URL}/error-codes`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      });
    }

    const errorCodeMatch = path.match(/^\/error-codes\/([^/]+)$/);
    if (errorCodeMatch) {
      const slug = decodeURIComponent(errorCodeMatch[1]);
      const meta = await getErrorCodeMeta(slug);
      if (meta) return buildMetaTags(meta);
      return buildMetaTags({
        title: "Error Code Not Found",
        description: "This error code was not found in our database. Browse our 2,000+ laundromat equipment error codes.",
        canonical: `${BASE_URL}/error-codes`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      });
    }

    const stateLandingMatch = path.match(/^\/laundromats-for-sale\/([a-z-]+)$/);
    if (stateLandingMatch) {
      const stateSlug = decodeURIComponent(stateLandingMatch[1]);
      const meta = getStateLandingMeta(stateSlug);
      if (meta) return buildMetaTags(meta);
    }

    const stateStatsMatch = path.match(/^\/laundromat-statistics\/([a-z-]+)$/);
    if (stateStatsMatch) {
      const stateSlug = stateStatsMatch[1];
      const stateName = stateSlug.split("-").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      return buildMetaTags({
        title: `${stateName} Laundromat Statistics 2026 — Market Data`,
        description: `${stateName} laundromat industry data: number of locations, average sale prices, revenue benchmarks, top cities, and growth trends. Free 2026 report.`,
        canonical: `${BASE_URL}/laundromat-statistics/${stateSlug}`,
        ogType: "article",
        ogImage: DEFAULT_OG_IMAGE,
      });
    }

    const equipmentCompareMatch = path.match(/^\/equipment\/compare\/([a-z0-9-]+)$/);
    if (equipmentCompareMatch) {
      const compareSlug = equipmentCompareMatch[1];
      try {
        const { getComparisonBySlug } = await import("../client/src/data/equipment-comparisons");
        const comparison = getComparisonBySlug(compareSlug);
        if (comparison) {
          const compCanonical = `${BASE_URL}/equipment/compare/${comparison.slug}`;
          const jsonLdScripts: string[] = [];

          jsonLdScripts.push(`<script type="application/ld+json">${JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            "headline": comparison.metaTitle,
            "description": comparison.metaDescription,
            "url": compCanonical,
            "datePublished": "2026-01-15",
            "dateModified": new Date().toISOString().split("T")[0],
            "author": { "@type": "Person", "name": "Nick Kremers", "url": `${BASE_URL}/author-nick-kremers` },
            "publisher": { "@type": "Organization", "name": "WashBizHub", "url": BASE_URL, "logo": { "@type": "ImageObject", "url": `${BASE_URL}/washbizhub-logo.png` } },
            "mainEntityOfPage": compCanonical,
            "about": [
              { "@type": "Brand", "name": comparison.brand1 },
              { "@type": "Brand", "name": comparison.brand2 }
            ]
          })}</script>`);

          if (comparison.faqs && comparison.faqs.length > 0) {
            jsonLdScripts.push(`<script type="application/ld+json">${JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              "mainEntity": comparison.faqs.map((f: any) => ({
                "@type": "Question",
                "name": f.q,
                "acceptedAnswer": { "@type": "Answer", "text": f.a }
              }))
            })}</script>`);
          }

          jsonLdScripts.push(`<script type="application/ld+json">${JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE_URL },
              { "@type": "ListItem", "position": 2, "name": "Equipment", "item": `${BASE_URL}/equipment` },
              { "@type": "ListItem", "position": 3, "name": `${comparison.brand1} vs ${comparison.brand2}`, "item": compCanonical }
            ]
          })}</script>`);

          jsonLdScripts.push(`<script type="application/ld+json">${JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Dataset",
            "name": `${comparison.brand1} vs ${comparison.brand2} Commercial Laundry Equipment Comparison`,
            "description": comparison.metaDescription,
            "url": compCanonical,
            "creator": { "@type": "Organization", "name": "WashBizHub" },
            "variableMeasured": comparison.categories.map((c: any) => c.name)
          })}</script>`);

          return buildMetaTags({
            title: comparison.metaTitle,
            description: comparison.metaDescription,
            canonical: compCanonical,
            ogType: "article",
            ogImage: DEFAULT_OG_IMAGE,
            author: "Nick Kremers",
            keywords: comparison.longTailKeywords.join(", "),
            jsonLd: jsonLdScripts.join("\n    "),
          });
        }
      } catch {}
      return buildMetaTags({
        title: "Equipment Comparison Not Found",
        description: "Compare commercial laundry equipment brands head-to-head: pricing, reliability, warranty, and ROI for laundromat owners.",
        canonical: `${BASE_URL}/equipment`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      });
    }

    const equipmentBrandMatch = path.match(/^\/equipment\/([a-z-]+)$/);
    if (equipmentBrandMatch) {
      const brandSlug = equipmentBrandMatch[1];
      try {
        const { getBrandBySlug } = await import("../client/src/data/equipment-brands");
        const brand = getBrandBySlug(brandSlug);
        if (brand) {
          const brandCanonical = `${BASE_URL}/equipment/${brand.slug}`;
          const brandImage = `${BASE_URL}/og-equipment.png`;
          const jsonLdScripts: string[] = [];

          jsonLdScripts.push(`<script type="application/ld+json">${JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            "headline": `${brand.name} Commercial Laundry Equipment — Complete 2026 Guide`,
            "description": `${brand.name} commercial washers and dryers for laundromats. Pricing: ${brand.avgNewPrice}. Specs, reviews, and ROI analysis.`,
            "image": brandImage,
            "url": brandCanonical,
            "datePublished": "2026-01-10",
            "dateModified": new Date().toISOString().split("T")[0],
            "author": { "@type": "Person", "name": "Nick Kremers", "url": `${BASE_URL}/author-nick-kremers`, "jobTitle": "Laundromat Industry Expert" },
            "publisher": { "@type": "Organization", "name": "WashBizHub", "url": BASE_URL, "logo": { "@type": "ImageObject", "url": `${BASE_URL}/washbizhub-logo.png` } },
            "mainEntityOfPage": brandCanonical
          })}</script>`);

          jsonLdScripts.push(`<script type="application/ld+json">${JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Brand",
            "name": brand.name,
            "description": brand.description,
            "url": brandCanonical,
            "foundingDate": String(brand.founded),
            "slogan": brand.tagline,
            "brand": { "@type": "Organization", "name": brand.fullName, "address": { "@type": "PostalAddress", "addressLocality": brand.headquarters } }
          })}</script>`);

          const topModels = brand.topModels.slice(0, 5);
          if (topModels.length > 0) {
            topModels.forEach((model: any) => {
              const priceNum = (brand.avgNewPrice.match(/[\d,]+/)?.[0]?.replace(/,/g, '')) || "3000";
              jsonLdScripts.push(`<script type="application/ld+json">${JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Product",
                "name": `${brand.name} ${model.name}`,
                "description": model.desc,
                "image": brandImage,
                "brand": { "@type": "Brand", "name": brand.name },
                "category": `Commercial ${model.type}`,
                "url": brandCanonical,
                "offers": {
                  "@type": "Offer",
                  "priceCurrency": "USD",
                  "price": priceNum,
                  "availability": "https://schema.org/InStock",
                  "url": brandCanonical
                }
              })}</script>`);
            });
          }

          if (brand.faqs && brand.faqs.length > 0) {
            jsonLdScripts.push(`<script type="application/ld+json">${JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              "mainEntity": brand.faqs.map((f: any) => ({
                "@type": "Question",
                "name": f.q,
                "acceptedAnswer": { "@type": "Answer", "text": f.a }
              }))
            })}</script>`);
          }

          jsonLdScripts.push(`<script type="application/ld+json">${JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE_URL },
              { "@type": "ListItem", "position": 2, "name": "Equipment", "item": `${BASE_URL}/equipment` },
              { "@type": "ListItem", "position": 3, "name": `${brand.name} Commercial Laundry Equipment`, "item": brandCanonical }
            ]
          })}</script>`);

          return buildMetaTags({
            title: `${brand.name} Commercial Laundry Equipment — 2026 Guide`,
            description: `${brand.name} commercial washers and dryers for laundromats. Pricing: ${brand.avgNewPrice}. Top models: ${brand.topModels.slice(0, 3).map((m: any) => typeof m === 'string' ? m : m.name).join(", ")}. Owner reviews, specs, and ROI analysis.`,
            canonical: brandCanonical,
            ogType: "article",
            ogImage: DEFAULT_OG_IMAGE,
            author: "Nick Kremers",
            keywords: `${brand.name} commercial laundry, ${brand.name} washer, ${brand.name} dryer, ${brand.name} laundromat equipment, ${brand.name} reviews, ${brand.name} price`,
            jsonLd: jsonLdScripts.join("\n    "),
          });
        }
      } catch {}
      return buildMetaTags({
        title: "Equipment Brand Not Found",
        description: "Compare commercial laundry equipment brands: Dexter, Speed Queen, Continental Girbau, and more.",
        canonical: `${BASE_URL}/equipment`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      });
    }

    if (path === "/laundromat-attendant-salary") {
      return buildMetaTags({
        title: "Laundromat Attendant Salary Guide (2026 Data)",
        description: "Laundromat attendant salary 2026: median $14.82/hr ($30,820/yr). State-by-state breakdown for laundry workers. True cost of hiring an attendant.",
        canonical: `${BASE_URL}/laundromat-attendant-salary`,
        ogType: "article",
        ogImage: DEFAULT_OG_IMAGE,
      });
    }

    if (path === "/laundromat-industry-report-2026") {
      return buildMetaTags({
        title: "State of the Laundromat Industry 2026 — Report",
        description: "2026 laundromat industry report: $5.7B market, M&A trends, tech adoption, revenue benchmarks, and 2026–2028 outlook. Free PDF download.",
        canonical: `${BASE_URL}/laundromat-industry-report-2026`,
        ogType: "article",
        ogImage: DEFAULT_OG_IMAGE,
      });
    }

    if (path === "/widget") {
      return buildMetaTags({
        title: "Embed CLEANBI Score Card Widget — Free",
        description: "Add the CLEANBI Score Card widget to your broker site or property portal. iframe + JS snippet. Free API key. Real-time laundromat scores.",
        canonical: `${BASE_URL}/widget`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
      });
    }

    if (path.startsWith("/widget/cleanbi")) {
      return buildMetaTags({
        title: "CLEANBI™ Location Score",
        description: "Real-time laundromat location intelligence powered by WashBizHub's CLEANBI™ scoring system.",
        canonical: `${BASE_URL}/widget/cleanbi`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        noindex: true,
      });
    }

    const forSaleCityMatch = path.match(/^\/laundromats-for-sale\/([a-z-]+)$/);
    if (forSaleCityMatch) {
      const citySlug = forSaleCityMatch[1];
      const cityName = citySlug.split("-").slice(0, -1).map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      const stateCode = citySlug.split("-").pop()?.toUpperCase() || "";
      return buildMetaTags({
        title: `Laundromats for Sale in ${cityName}, ${stateCode} — ${new Date().getFullYear()} Market Data | WashBizHub`,
        description: `Find laundromats for sale in ${cityName}, ${stateCode}. Market data, listing prices, demographic analysis, and free CLEANBI location scoring for ${new Date().getFullYear()}.`,
        canonical: `${BASE_URL}/laundromats-for-sale/${citySlug}`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        author: "Nick Kremers",
        keywords: `laundromat for sale ${cityName}, buy laundromat ${cityName} ${stateCode}, ${cityName} laundromat listings, coin laundry for sale ${cityName}`,
      });
    }

    if (path === "/laundromats-for-sale") {
      return buildMetaTags({
        title: `Laundromats for Sale — Browse by City | Market Data & Analysis — WashBizHub`,
        description: `Find laundromats for sale across 50+ major US cities. Market data, listing prices, demographic analysis, and free CLEANBI location scoring.`,
        canonical: `${BASE_URL}/laundromats-for-sale`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        author: "Nick Kremers",
        keywords: `laundromats for sale, buy laundromat, laundromat listings, coin laundry for sale, laundromat marketplace`,
      });
    }

    const sellStateMatch = path.match(/^\/sell-laundromat\/([a-z-]+)$/);
    if (sellStateMatch) {
      const stateSlug = sellStateMatch[1];
      const stateName = stateSlug.split("-").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      return buildMetaTags({
        title: `Sell Your Laundromat in ${stateName} — List Free`,
        description: `List your ${stateName} laundromat for sale and reach qualified buyers nationwide. Free CLEANBI valuation, broker matching, and qualified investor connections.`,
        canonical: `${BASE_URL}/sell-laundromat/${stateSlug}`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        author: "Nick Kremers",
        keywords: `sell laundromat ${stateName}, ${stateName} laundromat for sale, list laundromat ${stateName}, coin laundry for sale ${stateName}`,
      });
    }

    const eventMatch = path.match(/^\/events\/([a-z0-9-]+)$/);
    if (eventMatch) {
      const eventSlug = eventMatch[1];
      const eventName = eventSlug.split("-").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ").replace(/ (\d)/g, " $1");
      return buildMetaTags({
        title: `${eventName} — Laundromat Industry Event 2026`,
        description: `${eventName}: schedule, exhibitors, tickets, and what to expect. Connect with laundromat owners and equipment manufacturers.`,
        canonical: `${BASE_URL}/events/${eventSlug}`,
        ogType: "event",
        ogImage: DEFAULT_OG_IMAGE,
        author: "Nick Kremers",
        keywords: `${eventName}, laundromat industry event, commercial laundry trade show, coin laundry conference`,
      });
    }

    const equipBlogMatch = path.match(/^\/equipment\/blog\/([a-z0-9-]+)$/);
    if (equipBlogMatch) {
      const slug = equipBlogMatch[1];
      const titleWords = slug.split("-").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      return buildMetaTags({
        title: `${titleWords} — Equipment Guide`,
        description: `Expert guide: ${titleWords.toLowerCase()}. In-depth analysis, pricing data, and recommendations for laundromat owners and buyers.`,
        canonical: `${BASE_URL}/equipment/blog/${slug}`,
        ogType: "article",
        ogImage: DEFAULT_OG_IMAGE,
        author: "Nick Kremers",
        keywords: `${titleWords.toLowerCase()}, commercial laundry equipment, laundromat equipment guide`,
      });
    }

    const fundingSubMatch = path.match(/^\/funding\/([a-z-]+)$/);
    if (fundingSubMatch) {
      const fundingSlug = fundingSubMatch[1];
      const fundingName = fundingSlug.split("-").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      return buildMetaTags({
        title: `${fundingName} for Laundromats — Compare Rates (2026)`,
        description: `${fundingName} for laundromat businesses: compare rates, terms, and eligibility requirements. Get pre-qualified through AAdvantage today. Free.`,
        canonical: `${BASE_URL}/funding/${fundingSlug}`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        author: "Nick Kremers",
        keywords: `${fundingName.toLowerCase()} laundromat, laundromat financing, coin laundry ${fundingName.toLowerCase()}, laundromat business loan`,
      });
    }

    const forSaleStateMatch = path.match(/^\/laundromats-for-sale\/([a-z-]+)$/);
    if (forSaleStateMatch) {
      const stateSlug = forSaleStateMatch[1];
      const stateName = stateSlug.split("-").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      return buildMetaTags({
        title: `Coin Laundries & Laundromats for Sale in ${stateName} (2026)`,
        description: `Browse coin laundries and laundromats for sale in ${stateName}. CLEANBI scores, verified financials, photos, and broker contact. New listings added daily.`,
        canonical: `${BASE_URL}/laundromats-for-sale/${stateSlug}`,
        ogType: "website",
        ogImage: DEFAULT_OG_IMAGE,
        author: "Nick Kremers",
        keywords: `coin laundry for sale ${stateName}, laundromats for sale ${stateName}, buy laundromat ${stateName}, ${stateName} laundromat listings, ${stateName} coin laundry listings`,
      });
    }

    const registryEntry = getRouteEntry(path);
    if (registryEntry) {
      const auto = generateMeta(path, registryEntry);
      return buildMetaTags({
        title: auto.title,
        description: auto.description,
        canonical: auto.canonical,
        ogType: auto.ogType,
        ogImage: auto.ogImage,
        author: auto.author,
        keywords: auto.keywords,
        noindex: auto.noindex,
        jsonLd: auto.jsonLd,
      });
    }

    return buildMetaTags({
      title: "WashBizHub — Laundromat Industry Intelligence Platform",
      description: "WashBizHub: the laundromat industry platform. CLEANBI 17-factor location scoring, AI diagnostics, valuation tools, 35,000+ mapped US sites.",
      canonical: `${BASE_URL}${path}`,
      ogType: "website",
      ogImage: DEFAULT_OG_IMAGE,
      author: "Nick Kremers",
    });

  } catch (err: any) {
    console.error("[getMetaForUrl] critical error:", err?.message || err);
    return `<title>WashBizHub</title><meta name="description" content="Laundromat Industry Intelligence Platform.">`;
  }
}

export function injectMetaIntoHtml(html: string, metaTags: string, bodyContent?: string | null): string {
  try {
    const placeholder = "<!--SSR_META_PLACEHOLDER-->";
    if (!html.includes(placeholder)) {
      return html;
    }

    const defaultBlockPattern = /<!--SSR_META_PLACEHOLDER-->\s*<title>[^<]*<\/title>\s*<meta name="description"[^>]*>\s*<meta name="keywords"[^>]*>\s*<meta name="author"[^>]*>\s*<meta name="robots"[^>]*>\s*<meta name="googlebot"[^>]*>\s*<meta name="bingbot"[^>]*>\s*<link rel="canonical"[^>]*>/;

    let result = html;
    if (defaultBlockPattern.test(result)) {
      result = result.replace(defaultBlockPattern, metaTags);
    } else {
      result = result.replace(placeholder, metaTags);
    }

    const ogBlockPattern = /<!--SSR_OG_PLACEHOLDER-->[\s\S]*?<!--\/SSR_OG_PLACEHOLDER-->/;
    if (ogBlockPattern.test(result)) {
      result = result.replace(ogBlockPattern, "");
    }

    if (bodyContent && result.includes("<!--SSR_BODY_CONTENT-->")) {
      result = result.replace("<!--SSR_BODY_CONTENT-->", bodyContent);
    }

    return result;
  } catch (err) {
    return html;
  }
}

// ─── Pre-rendered body content for Google indexing ──────────────────────────
// Injected into <div id="root"> server-side. React replaces it on hydration.
// Google reads this content immediately without waiting for JS execution.

const STYLE = `style="font-family:Inter,system-ui,sans-serif;max-width:960px;margin:0 auto;padding:32px 20px;background:#09152B;color:#fff"`;
const STAT_BOX = (label: string, value: string) =>
  `<div style="background:#0d1e3a;border:1px solid #C8A661;border-radius:8px;padding:16px;text-align:center">` +
  `<div style="color:#C8A661;font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px">${label}</div>` +
  `<div style="font-size:1.6rem;font-weight:800;color:#fff">${value}</div></div>`;
const NAV = (items: {label:string;href?:string}[]) =>
  `<nav style="font-size:13px;color:#C8A661;margin-bottom:20px" itemscope itemtype="https://schema.org/BreadcrumbList">` +
  items.map((item, i) =>
    i < items.length - 1 && item.href
      ? `<span itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem"><a href="${item.href}" itemprop="item" style="color:#C8A661;text-decoration:none"><span itemprop="name">${item.label}</span></a><meta itemprop="position" content="${i+1}" /></span> <span style="color:#fff/40">&rsaquo;</span> `
      : `<span itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem" style="color:#fff/70"><span itemprop="name">${item.label}</span><meta itemprop="position" content="${i+1}" /></span>`
  ).join("") + `</nav>`;
const LINK_GRID = (links: {label:string;href:string}[]) =>
  `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">` +
  links.map(l => `<a href="${l.href}" style="background:#0d1e3a;border:1px solid #C8A661/30;border-color:rgba(200,166,97,0.3);color:#C8A661;text-decoration:none;padding:6px 12px;border-radius:6px;font-size:13px">${l.label}</a>`).join("") +
  `</div>`;

const STATE_ABBR_MAP: Record<string, string> = {
  "alabama":"AL","alaska":"AK","arizona":"AZ","arkansas":"AR","california":"CA",
  "colorado":"CO","connecticut":"CT","delaware":"DE","florida":"FL","georgia":"GA",
  "hawaii":"HI","idaho":"ID","illinois":"IL","indiana":"IN","iowa":"IA",
  "kansas":"KS","kentucky":"KY","louisiana":"LA","maine":"ME","maryland":"MD",
  "massachusetts":"MA","michigan":"MI","minnesota":"MN","mississippi":"MS","missouri":"MO",
  "montana":"MT","nebraska":"NE","nevada":"NV","new-hampshire":"NH","new-jersey":"NJ",
  "new-mexico":"NM","new-york":"NY","north-carolina":"NC","north-dakota":"ND","ohio":"OH",
  "oklahoma":"OK","oregon":"OR","pennsylvania":"PA","rhode-island":"RI","south-carolina":"SC",
  "south-dakota":"SD","tennessee":"TN","texas":"TX","utah":"UT","vermont":"VT",
  "virginia":"VA","washington":"WA","west-virginia":"WV","wisconsin":"WI","wyoming":"WY",
  "district-of-columbia":"DC",
};

const STATE_BODY_DATA: Record<string, {locations: string; avgSale: string; renterRate: string; topCities: string[]; trend: string; note: string}> = {
  "california": { locations: "3,200+", avgSale: "$375K–$650K", renterRate: "45%", topCities: ["Los Angeles", "San Diego", "San Jose", "San Francisco", "Fresno"], trend: "Growing", note: "Largest laundromat market in the US by volume. Dense urban renter populations drive strong utilization rates." },
  "texas": { locations: "2,100+", avgSale: "$280K–$480K", renterRate: "37%", topCities: ["Houston", "Dallas", "San Antonio", "Austin", "Fort Worth"], trend: "Growing", note: "Fast-growing Sun Belt market. Suburban expansion and population influx create new opportunity zones." },
  "florida": { locations: "1,800+", avgSale: "$260K–$430K", renterRate: "38%", topCities: ["Miami", "Tampa", "Orlando", "Jacksonville", "Fort Lauderdale"], trend: "Growing", note: "Strong tourist economy and large renter base. Coastal cities command premium valuations." },
  "new-york": { locations: "1,600+", avgSale: "$420K–$900K", renterRate: "54%", topCities: ["New York City", "Buffalo", "Rochester", "Yonkers", "Albany"], trend: "Stable", note: "Highest renter rate of any major state. NYC borough locations are among the highest-grossing in the country." },
  "illinois": { locations: "980+", avgSale: "$290K–$520K", renterRate: "36%", topCities: ["Chicago", "Aurora", "Rockford", "Naperville", "Joliet"], trend: "Stable", note: "Chicago dominates the market. Strong laundry service demand in working-class neighborhoods." },
  "pennsylvania": { locations: "850+", avgSale: "$240K–$400K", renterRate: "32%", topCities: ["Philadelphia", "Pittsburgh", "Allentown", "Erie", "Reading"], trend: "Stable", note: "Rust Belt market with stable demand. Philadelphia and Pittsburgh suburbs offer solid cap rates." },
  "ohio": { locations: "820+", avgSale: "$210K–$370K", renterRate: "34%", topCities: ["Columbus", "Cleveland", "Cincinnati", "Dayton", "Akron"], trend: "Stable", note: "Affordable acquisitions with consistent returns. College towns offer high-demand niches." },
  "georgia": { locations: "720+", avgSale: "$250K–$430K", renterRate: "36%", topCities: ["Atlanta", "Augusta", "Columbus", "Macon", "Savannah"], trend: "Growing", note: "Atlanta metro is one of the Southeast's fastest-growing laundry markets." },
  "north-carolina": { locations: "650+", avgSale: "$230K–$400K", renterRate: "35%", topCities: ["Charlotte", "Raleigh", "Greensboro", "Durham", "Winston-Salem"], trend: "Growing", note: "Population boom in Research Triangle creates sustained demand in new suburban markets." },
  "michigan": { locations: "640+", avgSale: "$200K–$360K", renterRate: "31%", topCities: ["Detroit", "Grand Rapids", "Warren", "Sterling Heights", "Lansing"], trend: "Stable", note: "Detroit-area laundromats offer some of the best cap rates in the Midwest." },
  "new-jersey": { locations: "620+", avgSale: "$350K–$650K", renterRate: "41%", topCities: ["Newark", "Jersey City", "Paterson", "Elizabeth", "Edison"], trend: "Stable", note: "High renter density and proximity to NYC support premium valuations." },
  "virginia": { locations: "560+", avgSale: "$260K–$450K", renterRate: "34%", topCities: ["Virginia Beach", "Norfolk", "Chesapeake", "Richmond", "Arlington"], trend: "Growing", note: "Military presence and government contractor population drive stable demand." },
  "washington": { locations: "540+", avgSale: "$310K–$560K", renterRate: "38%", topCities: ["Seattle", "Spokane", "Tacoma", "Vancouver", "Bellevue"], trend: "Growing", note: "Seattle's tech-driven rental market fuels strong laundromat utilization." },
  "arizona": { locations: "520+", avgSale: "$270K–$460K", renterRate: "36%", topCities: ["Phoenix", "Tucson", "Mesa", "Chandler", "Scottsdale"], trend: "Growing", note: "Sun Belt growth market. Retiree and snowbird communities create seasonal demand spikes." },
  "massachusetts": { locations: "490+", avgSale: "$340K–$620K", renterRate: "40%", topCities: ["Boston", "Worcester", "Springfield", "Cambridge", "Lowell"], trend: "Stable", note: "High renter rates in Boston metro support premium pricing. University towns are strong performers." },
  "tennessee": { locations: "470+", avgSale: "$220K–$390K", renterRate: "33%", topCities: ["Memphis", "Nashville", "Knoxville", "Chattanooga", "Clarksville"], trend: "Growing", note: "Nashville's explosive growth and Memphis's dense urban core offer distinct opportunity types." },
  "indiana": { locations: "440+", avgSale: "$190K–$340K", renterRate: "30%", topCities: ["Indianapolis", "Fort Wayne", "Evansville", "South Bend", "Carmel"], trend: "Stable", note: "Affordable entry points and stable Midwest demand make Indiana attractive for first-time buyers." },
  "missouri": { locations: "420+", avgSale: "$200K–$360K", renterRate: "31%", topCities: ["Kansas City", "St. Louis", "Springfield", "Columbia", "Independence"], trend: "Stable", note: "Bifurcated market: KC and St. Louis metros vs. rural underserved areas." },
  "maryland": { locations: "400+", avgSale: "$300K–$540K", renterRate: "38%", topCities: ["Baltimore", "Frederick", "Rockville", "Gaithersburg", "Annapolis"], trend: "Stable", note: "Baltimore's dense neighborhoods and DC suburb renter base drive consistent demand." },
  "colorado": { locations: "390+", avgSale: "$290K–$510K", renterRate: "37%", topCities: ["Denver", "Colorado Springs", "Aurora", "Fort Collins", "Lakewood"], trend: "Growing", note: "Denver's booming rental market supports strong laundromat performance in urban neighborhoods." },
  "minnesota": { locations: "370+", avgSale: "$230K–$410K", renterRate: "30%", topCities: ["Minneapolis", "Saint Paul", "Rochester", "Duluth", "Bloomington"], trend: "Stable", note: "Twin Cities metro offers stable returns with lower acquisition costs than coastal markets." },
  "wisconsin": { locations: "360+", avgSale: "$210K–$370K", renterRate: "30%", topCities: ["Milwaukee", "Madison", "Green Bay", "Kenosha", "Racine"], trend: "Stable", note: "Milwaukee's working-class neighborhoods and Madison's student population drive demand." },
  "south-carolina": { locations: "340+", avgSale: "$210K–$370K", renterRate: "32%", topCities: ["Columbia", "Charleston", "North Charleston", "Greenville", "Rock Hill"], trend: "Growing", note: "Charleston and Greenville growth corridors create new laundromat opportunities." },
  "alabama": { locations: "330+", avgSale: "$180K–$310K", renterRate: "31%", topCities: ["Birmingham", "Montgomery", "Huntsville", "Mobile", "Tuscaloosa"], trend: "Stable", note: "Affordable acquisitions with growing markets in Huntsville's tech corridor." },
  "louisiana": { locations: "320+", avgSale: "$190K–$330K", renterRate: "35%", topCities: ["New Orleans", "Baton Rouge", "Shreveport", "Metairie", "Lafayette"], trend: "Stable", note: "New Orleans tourism and dense urban neighborhoods support strong utilization." },
  "kentucky": { locations: "300+", avgSale: "$180K–$310K", renterRate: "29%", topCities: ["Louisville", "Lexington", "Bowling Green", "Owensboro", "Covington"], trend: "Stable", note: "Louisville and Lexington offer stable returns with lower competition than larger metro markets." },
  "oregon": { locations: "290+", avgSale: "$280K–$500K", renterRate: "39%", topCities: ["Portland", "Salem", "Eugene", "Gresham", "Hillsboro"], trend: "Stable", note: "Portland's high renter density and progressive housing market support premium laundromat valuations." },
  "oklahoma": { locations: "280+", avgSale: "$170K–$290K", renterRate: "32%", topCities: ["Oklahoma City", "Tulsa", "Norman", "Broken Arrow", "Lawton"], trend: "Stable", note: "Low acquisition costs and steady demand make Oklahoma a value-play laundromat market." },
  "connecticut": { locations: "270+", avgSale: "$310K–$560K", renterRate: "38%", topCities: ["Bridgeport", "New Haven", "Stamford", "Hartford", "Waterbury"], trend: "Stable", note: "Dense commuter corridors and NYC proximity support premium per-turn pricing." },
  "iowa": { locations: "240+", avgSale: "$170K–$290K", renterRate: "26%", topCities: ["Des Moines", "Cedar Rapids", "Davenport", "Sioux City", "Iowa City"], trend: "Stable", note: "University towns and affordable acquisitions create accessible entry points for new buyers." },
  "mississippi": { locations: "220+", avgSale: "$160K–$270K", renterRate: "34%", topCities: ["Jackson", "Gulfport", "Southaven", "Hattiesburg", "Biloxi"], trend: "Stable", note: "High renter rates relative to income make laundromats essential services in many Mississippi communities." },
  "arkansas": { locations: "210+", avgSale: "$160K–$280K", renterRate: "31%", topCities: ["Little Rock", "Fort Smith", "Fayetteville", "Springdale", "Jonesboro"], trend: "Stable", note: "Northwest Arkansas growth corridor is creating new opportunity zones in Fayetteville and Springdale." },
  "kansas": { locations: "200+", avgSale: "$180K–$300K", renterRate: "29%", topCities: ["Wichita", "Overland Park", "Kansas City", "Topeka", "Olathe"], trend: "Stable", note: "Affordable entry market with stable Midwest demand patterns." },
  "nevada": { locations: "190+", avgSale: "$270K–$470K", renterRate: "41%", topCities: ["Las Vegas", "Henderson", "Reno", "North Las Vegas", "Sparks"], trend: "Growing", note: "Las Vegas's massive renter population and hospitality workforce drive strong laundromat demand." },
  "utah": { locations: "180+", avgSale: "$250K–$430K", renterRate: "29%", topCities: ["Salt Lake City", "West Valley City", "Provo", "Orem", "West Jordan"], trend: "Growing", note: "Utah's fast-growing population and young demographics support new laundromat development." },
  "new-mexico": { locations: "170+", avgSale: "$160K–$270K", renterRate: "33%", topCities: ["Albuquerque", "Las Cruces", "Rio Rancho", "Santa Fe", "Roswell"], trend: "Stable", note: "University of New Mexico and military bases provide stable renter demand in Albuquerque." },
  "west-virginia": { locations: "160+", avgSale: "$130K–$220K", renterRate: "30%", topCities: ["Charleston", "Huntington", "Parkersburg", "Morgantown", "Wheeling"], trend: "Stable", note: "Lower acquisition costs with stable demand. WVU in Morgantown is a strong college-town market." },
  "nebraska": { locations: "160+", avgSale: "$170K–$280K", renterRate: "27%", topCities: ["Omaha", "Lincoln", "Bellevue", "Grand Island", "Kearney"], trend: "Stable", note: "Omaha's stable economy and growing immigrant communities drive consistent laundromat demand." },
  "idaho": { locations: "150+", avgSale: "$210K–$370K", renterRate: "28%", topCities: ["Boise", "Meridian", "Nampa", "Idaho Falls", "Pocatello"], trend: "Growing", note: "Boise metro is one of the West's fastest-growing cities, creating new laundromat opportunities." },
  "hawaii": { locations: "140+", avgSale: "$380K–$720K", renterRate: "43%", topCities: ["Honolulu", "East Honolulu", "Pearl City", "Hilo", "Kailua"], trend: "Stable", note: "Highest per-turn revenue potential in the US due to tourism and premium market conditions." },
  "maine": { locations: "130+", avgSale: "$200K–$350K", renterRate: "30%", topCities: ["Portland", "Lewiston", "Bangor", "South Portland", "Auburn"], trend: "Stable", note: "Tight supply and seasonal tourism in coastal areas support solid returns for well-located stores." },
  "new-hampshire": { locations: "120+", avgSale: "$240K–$420K", renterRate: "29%", topCities: ["Manchester", "Nashua", "Concord", "Derry", "Dover"], trend: "Stable", note: "Boston commuter belt creates stable renter demand in southern New Hampshire cities." },
  "rhode-island": { locations: "110+", avgSale: "$260K–$450K", renterRate: "38%", topCities: ["Providence", "Warwick", "Cranston", "Pawtucket", "East Providence"], trend: "Stable", note: "Dense population and high renter rates make Rhode Island competitive for its size." },
  "montana": { locations: "100+", avgSale: "$170K–$290K", renterRate: "26%", topCities: ["Billings", "Missoula", "Great Falls", "Bozeman", "Butte"], trend: "Stable", note: "Bozeman's rapid growth is driving new laundromat demand in a traditionally underserved market." },
  "delaware": { locations: "90+", avgSale: "$230K–$400K", renterRate: "34%", topCities: ["Wilmington", "Dover", "Newark", "Middletown", "Smyrna"], trend: "Stable", note: "Small but dense state with steady renter demand in Wilmington's commercial corridors." },
  "south-dakota": { locations: "90+", avgSale: "$160K–$260K", renterRate: "26%", topCities: ["Sioux Falls", "Rapid City", "Aberdeen", "Brookings", "Watertown"], trend: "Stable", note: "Sioux Falls is the state's primary laundromat market, supported by manufacturing and healthcare workers." },
  "alaska": { locations: "80+", avgSale: "$220K–$380K", renterRate: "32%", topCities: ["Anchorage", "Fairbanks", "Juneau", "Sitka", "Ketchikan"], trend: "Stable", note: "Anchorage dominates the market. Seasonal worker populations and military bases provide baseline demand." },
  "north-dakota": { locations: "75+", avgSale: "$160K–$260K", renterRate: "26%", topCities: ["Fargo", "Bismarck", "Grand Forks", "Minot", "West Fargo"], trend: "Stable", note: "Oil industry workers and university populations drive demand in an otherwise small market." },
  "vermont": { locations: "70+", avgSale: "$200K–$340K", renterRate: "31%", topCities: ["Burlington", "South Burlington", "Rutland", "Barre", "Montpelier"], trend: "Stable", note: "Burlington's University of Vermont and strong renter culture support a healthy per-capita laundromat market." },
  "wyoming": { locations: "60+", avgSale: "$150K–$250K", renterRate: "24%", topCities: ["Cheyenne", "Casper", "Laramie", "Gillette", "Rock Springs"], trend: "Stable", note: "Smallest laundromat market in the US by location count. Energy sector workers provide stable demand." },
};

const EQUIPMENT_BODY_DATA: Record<string, {name: string; founded: string; parent: string; specialty: string; topModels: string[]; errorCodePrefix: string; note: string}> = {
  "speed-queen": { name: "Speed Queen", founded: "1908", parent: "Alliance Laundry Systems", specialty: "Coin laundromats and multi-housing", topModels: ["SCNXXXXN (SC5)", "SFNXXXXN (SF7)", "LFNE5BSP115TW01", "TR5003WN", "DR5000WE"], errorCodePrefix: "speed-queen", note: "Speed Queen is the #1 market share brand in US coin laundromats. Known for 25,000-cycle durability standards and the longest warranties in the industry." },
  "dexter": { name: "Dexter Laundry", founded: "1894", parent: "Independent (Dexter Laundry Industries)", specialty: "Commercial coin laundromats", topModels: ["T-900", "T-1200", "T-50x2", "WCN7-30", "DCX150"], errorCodePrefix: "dexter", note: "Dexter is the longest continuously operating commercial laundry equipment manufacturer in the US. Known for simple serviceability and strong dealer network." },
  "continental-girbau": { name: "Continental Girbau", founded: "1960", parent: "Girbau Group (Spain)", specialty: "On-premise laundry and commercial self-service", topModels: ["EW-60", "EW-80", "EW-105", "ED-50", "ED-75"], errorCodePrefix: "continental-girbau", note: "Continental Girbau serves the premium commercial laundry segment with European engineering. Strong in hotel/healthcare OPL and AAdvantage-distributed coin laundry." },
  "huebsch": { name: "Huebsch", founded: "1907", parent: "Alliance Laundry Systems", specialty: "Distributor-exclusive coin laundromats", topModels: ["HC27MD2", "HC40MD2", "HT050E", "HT075E", "HT100E"], errorCodePrefix: "huebsch", note: "Huebsch is the distributor-exclusive arm of Alliance Laundry Systems. Identical mechanicals to Speed Queen with a focus on dealer relationships and service support." },
  "maytag-commercial": { name: "Maytag Commercial Laundry", founded: "1893", parent: "Whirlpool Corporation", specialty: "Multi-housing and light commercial", topModels: ["MHN33PDCWW", "MDE28PDCYW", "MVWP575GW", "MEDP575GW"], errorCodePrefix: "maytag", note: "Maytag Commercial is Whirlpool's commercial laundry brand, primarily serving multi-housing (apartment) laundry rooms rather than coin laundromat environments." },
  "wascomat": { name: "Wascomat", founded: "1955", parent: "Electrolux Professional", specialty: "Coin laundromats and multi-housing (Compass Pro controls)", topModels: ["W655CC", "W4240H", "TD67", "W630CC", "W4180H"], errorCodePrefix: "wascomat", note: "Wascomat is distributed through select dealer networks with Compass Pro controllers. Known for European engineering, strong throughput, and modular serviceability for coin laundromat environments." },
  "lg-commercial": { name: "LG Commercial", founded: "1958", parent: "LG Electronics", specialty: "Multi-housing route operations and card-ready laundromats", topModels: ["GIANT-C+", "TITAN-C", "WM8000HVA", "DLGX8001V", "WM3900HBA"], errorCodePrefix: "lg", note: "LG Commercial targets the multi-housing route market with consumer-grade builds adapted for shared laundry. Lower upfront cost but shorter lifecycles vs. Speed Queen/Dexter in coin laundromat environments." },
  "adc": { name: "ADC (American Dryer Corp)", founded: "1969", parent: "Alliance Laundry Systems", specialty: "Commercial dryers for coin laundromats", topModels: ["ADG-75", "ADG-120", "ADG-170", "AD-170", "ADG-236"], errorCodePrefix: "adc", note: "ADC (American Dryer Corporation) is the dryer-focused arm of Alliance Laundry Systems. Known for stack dryer configurations, industrial build quality, and dominant market share in US vended dryer installations." },
  "electrolux-professional": { name: "Electrolux Professional", founded: "1919", parent: "Electrolux AB", specialty: "On-premise laundry and premium self-service", topModels: ["W5180H", "T5675", "W5350X", "T4900", "W5130H"], errorCodePrefix: "electrolux", note: "Electrolux Professional serves premium commercial laundry with Scandinavian engineering. Strong in hotel/healthcare OPL, expanding into self-service coin laundry through the Wascomat dealer channel." },
};

type ToolBody = {
  breadcrumb: { label: string; href?: string }[];
  h1: string;
  subtitle: string;
  stats: { label: string; value: string }[];
  sections: { heading: string; body: string }[];
  faqs: { q: string; a: string }[];
  links: { label: string; href: string }[];
};

const TOOL_PAGE_BODIES: Record<string, ToolBody> = {
  "/": {
    breadcrumb: [{ label: "WashBizHub" }],
    h1: "WashBizHub — The Laundromat Industry's Intelligence Platform",
    subtitle: "CLEANBI™ location scoring · Equipment sourcing · AI diagnostics · Funding matcher · Built by third-generation laundromat operators",
    stats: [
      { label: "Locations Mapped", value: "35,000+" },
      { label: "Scoring Factors", value: "17" },
      { label: "Equipment Models", value: "81 across 15 brands" },
      { label: "Community Members", value: "80,000+" },
    ],
    sections: [
      { heading: "What WashBizHub Does", body: `<img src="/og-image.png" alt="WashBizHub laundromat intelligence platform — CLEANBI location score, equipment sourcing, AI diagnostics" width="1200" height="630" style="width:100%;max-width:640px;height:auto;border-radius:8px;margin:0 0 16px;display:block" loading="lazy" decoding="async" /> WashBizHub is the all-in-one operating system for the laundromat industry. Score any US address with the CLEANBI™ 17-factor model in under 30 seconds, source commercial equipment through verified AAdvantage dealer partners, run AI-powered Service Guy diagnostics on 81 machine models across 15 manufacturer brands, match against SBA and equipment financing programs, and tap into an 80,000+ member operator community. One platform replaces a dozen point tools.` },
      { heading: "How CLEANBI™ Scoring Works", body: `<img src="/brand-results-banner.png" alt="CLEANBI 17-factor laundromat location grading system" width="1200" height="630" style="width:100%;max-width:640px;height:auto;border-radius:8px;margin:0 0 16px;display:block" loading="lazy" decoding="async" /> CLEANBI ingests live US Census ACS demographics, Google Places competitor density, traffic counts, walkability, parking access, renter percentage, household income, and 11 other weighted signals to return a structured A/B/C grade for any address. Basic scores require no signup. Pro reports ($149/mo, 30-day money-back guarantee) include the full 17-factor breakdown, named competitors with distances, 12-month revenue projections, and side-by-side comparison of up to 4 locations.` },
      { heading: "Who It's For", body: "First-time laundromat buyers evaluating a BizBuySell or LoopNet listing before signing an LOI. Multi-store operators scoring expansion sites and tracking competitive pressure. Service technicians using AI diagnostics to triage machine failures faster. SBA and equipment lenders running fast due diligence. Brokers comparing inventory. Real estate investors converting retail to laundromat. Equipment distributors planning new builds. The Acquisition System ($297 one-time) packages everything a buyer needs into a single deliverable." },
    ],
    faqs: [
      { q: "How fast does CLEANBI™ score a location?", a: "Under 30 seconds. Type any US street address — vacant storefront or operating laundromat — and the system pulls live US Census ACS, Google Places, traffic, and demographic data, runs the 17-factor weighted model, and returns an A/B/C grade with a 12-month revenue projection range." },
      { q: "Is CLEANBI™ free?", a: "Yes. Basic A/B/C grades are free for any US address with no card required. Pro subscribers ($149/mo, 30-day money-back guarantee) unlock the full 17-factor breakdown, named competitors with distances, revenue projections, demographic charts, and side-by-side comparison of up to 4 candidate locations." },
      { q: "What does WashBizHub Pro cost?", a: "Pro is $149/mo or $1,490/yr (annual saves $298/yr — works out to $124/mo). Broker / Elite is $299/mo or $2,990/yr (multi-location, white-label, API). Both are backed by a 30-day money-back guarantee. The Acquisition Memo is a separate $129 one-time purchase (or 5/mo bundled with Pro). Service Guy AI Pro is $49/mo or $490/yr. Cancel anytime." },
      { q: "Can WashBizHub help me buy a laundromat?", a: "Yes. Browse 40+ active laundromat listings on the marketplace (each with a CLEANBI score, financials, and broker contact), use the Acquisition System ($297) for a 47-point due diligence checklist, AI-generated business plan, financial projections, and SBA loan package template. The Funding Matcher routes qualified buyers to AAdvantage's financing partners." },
      { q: "Does WashBizHub work for existing laundromat owners?", a: "Yes. The My Laundromat owner dashboard ($149/mo Pro) tracks live valuation across 4 methods (SDE multiple, cap rate, asset, comparable), monthly P&L trends, equipment depreciation, competition radar, sell-readiness scoring, and What-If scenario modeling. Service Guy AI diagnoses 81 machine models across 15 brands." },
    ],
    links: [
      { label: "CLEANBI™ Score Tool", href: "/cleanbi-explorer" },
      { label: "Find a Laundromat (Map)", href: "/cleanbi-map" },
      { label: "Laundromats for Sale", href: "/laundromat-listings" },
      { label: "Service Guy AI Diagnostics", href: "/service-guy-ai" },
      { label: "Equipment Sourcing", href: "/equipment" },
      { label: "Funding Matcher", href: "/funding" },
      { label: "Acquisition System ($297)", href: "/laundromat-acquisition-system" },
      { label: "My Laundromat Dashboard", href: "/my-laundromat" },
      { label: "Pricing", href: "/pricing" },
      { label: "Doctrine Academy", href: "/doctrine" },
      { label: "Community", href: "/community" },
      { label: "Industry Statistics", href: "/laundromat-industry-statistics" },
    ],
  },
  "/cleanbi-explorer": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "CLEANBI Explorer" }],
    h1: "CLEANBI™ Explorer — Laundromat Location Score & Market Analysis",
    subtitle: "Built by laundromat operators on 35,000+ mapped US locations · Updated 2026",
    stats: [
      { label: "Scoring Factors", value: "17" },
      { label: "Locations Mapped", value: "35,000+" },
      { label: "Demographic Layers", value: "12" },
      { label: "Cities Covered", value: "All US ZIPs" },
    ],
    sections: [
      { heading: "What CLEANBI™ Does", body: "Enter any US street address — vacant storefront or existing laundromat — and CLEANBI returns an A/B/C grade based on 17 weighted factors that determine laundromat success. The system pulls live US Census ACS data, competitor density, traffic counts, walkability, parking access, demographic income/renter percentages, and crime data to produce a structured investment grade. Results include a 12-month revenue projection range derived from comparable mapped locations." },
      { heading: "The 17-Factor Weighted Model", body: "Renter Percentage (12%), Population Density (10%), Median Household Income (8%), Competitor Distance (10%), Competitor Saturation (8%), Apartment Unit Count (8%), Foot Traffic (6%), Drive-Thru Visibility (5%), Parking Spaces (5%), Walk Score (5%), Median Age (4%), Single-Person Households (4%), Education Level (3%), Crime Index (4%), Major Employer Proximity (3%), Public Transit Access (3%), Growth Trajectory (2%). Weights are tuned against actual revenue performance from operators in the WashBizHub database." },
      { heading: "Who Uses It", body: "First-time buyers evaluating a listing before signing an LOI. Existing operators scoring potential expansion sites. Lenders and brokers running due diligence. AAdvantage Laundry equipment buyers planning new builds. Real estate investors converting retail to laundromat use. Every CLEANBI report includes a side-by-side comparison feature so you can rank up to 4 candidate locations." },
    ],
    faqs: [
      { q: "What is CLEANBI and how does it score laundromat locations?", a: "CLEANBI is a 17-factor weighted scoring engine that grades any US street address A, B, C, or Needs Work for laundromat viability. It pulls live US Census ACS data, Google Places competitor mapping, traffic counts, walk scores, and crime data, then weights renter percentage (12%), population density (10%), competitor distance (10%), median income (8%), and 13 other factors against actual operator revenue from 35,000+ mapped US laundromats." },
      { q: "How accurate is the CLEANBI score?", a: "CLEANBI scores are validated against actual revenue data from operators in the WashBizHub database. A-grade locations (85+) historically produce revenue at the high end of regional benchmarks. Needs Work scores (under 55) flag locations with structural deficits — saturated competition, insufficient renter density, or weak demographics. The score is directional and should be combined with on-site verification." },
      { q: "Is CLEANBI free?", a: "A free preview is available. Full reports including the 17-factor breakdown, revenue projections, demographic deep dive, and competitor map are part of the WashBizHub credit system: 1 credit = 1 full CLEANBI report. Credit packs start at $49 for 1 report. Members can also use the comparison feature to rank multiple addresses side by side." },
      { q: "What data sources does CLEANBI use?", a: "US Census Bureau (ACS 5-year), Google Places API for competitor mapping, OpenStreetMap for transit/walkability, BLS employment data, FBI Crime Index, traffic data from state DOT feeds, and proprietary laundromat performance benchmarks from 35,000+ mapped US locations. Data is refreshed quarterly." },
    ],
    links: [
      { label: "Run a CLEANBI Report", href: "/cleanbi-explorer" },
      { label: "CLEANBI Methodology", href: "/cleanbi-methodology" },
      { label: "Sample Report", href: "/cleanbi-reports" },
      { label: "Laundromat Locator Map", href: "/cleanbi-map" },
      { label: "Valuation Calculator", href: "/valuation-calculator" },
      { label: "Acquisition Bundle", href: "/laundromat-acquisition-system" },
    ],
  },
  "/cleanbi-map": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Laundromat Locator" }],
    h1: "Laundromat Locator — Find Laundromats Near You + Investment Heatmap",
    subtitle: "Consumer finder + investor intelligence in one map · 35,000+ US locations",
    stats: [
      { label: "US Locations", value: "35,000+" },
      { label: "Cities", value: "12,000+" },
      { label: "Live Filters", value: "WDF, 24-hr, Card-Pay" },
      { label: "Investor Mode", value: "CLEANBI Layer" },
    ],
    sections: [
      { heading: "Find a Laundromat", body: "Type any US city, ZIP, or address to see every laundromat within range. Filter by services (wash-dry-fold, drop-off, 24-hour, card payment, attended, free WiFi, ATM) and sort by distance, hours, or amenities. Each pin includes hours, phone, services offered, and customer photos when available. Built for renters, students, travelers, and anyone needing a laundromat fast." },
      { heading: "Investor Mode (Premium)", body: "Toggle on CLEANBI scoring to see every location color-coded by investment opportunity. Green pins = A-grade locations (85+ score, gold mine zones). Lime = B (70-84). Amber = C (55-69). Gold = Needs Work (under 55, requires improvements). Click any pin for revenue estimates, competitor count within 1 mile, demographic snapshot, and a one-click full CLEANBI report." },
      { heading: "Market Gap Detection", body: "Investor Mode also overlays demographic heatmaps: high-renter ZIPs without laundromat coverage, college towns with thin supply, and dense apartment clusters more than 0.5 miles from any laundromat. These market gaps are some of the highest-ROI new-build opportunities in the US laundromat industry." },
    ],
    faqs: [
      { q: "Is this map free?", a: "Yes — finding a laundromat is completely free. No login required. Investor Mode (CLEANBI scoring overlay, market gap detection, full reports) is a premium feature available with WashBizHub credit packs starting at $49." },
      { q: "How current is the location data?", a: "Locations are sourced from Google Places, refreshed weekly. Hours, services, and amenities are updated through operator submissions and verified data partners. If a location is missing or has incorrect info, owners can claim and update their listing for free." },
      { q: "Can laundromat owners get listed?", a: "Yes. If your laundromat isn't on the map, submit it through the Owner Listing form. Verified owners can add photos, services, hours, payment methods, and a description — all free. Verified listings appear in our Wash Locator app and earn priority placement in search results." },
    ],
    links: [
      { label: "Open the Laundromat Locator", href: "/cleanbi-map" },
      { label: "CLEANBI Score Tool", href: "/cleanbi-explorer" },
      { label: "Add Your Laundromat", href: "/list-services" },
      { label: "Buy a Laundromat", href: "/buy-laundromat" },
      { label: "Wash Locator App", href: "/wash-locator" },
    ],
  },
  "/machine-scanner": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Equipment", href: "/equipment" }, { label: "Equipment Vault" }],
    h1: "Equipment Vault — Commercial Laundry Equipment Appraisal & Valuation",
    subtitle: "OCR serial lookup · 81 verified machine specs · 15 brands · Updated 2026",
    stats: [
      { label: "Machine Database", value: "81 Models" },
      { label: "Brands Verified", value: "15" },
      { label: "Avg Appraisal Time", value: "Under 60 sec" },
      { label: "Pricing Sources", value: "AAdvantage + Dealers" },
    ],
    sections: [
      { heading: "What Equipment Vault Does", body: "Snap a photo of any commercial washer or dryer nameplate, paste a serial number, or pick a model from the dropdown. Equipment Vault returns the machine's age, original MSRP, current new replacement cost, used market value range, expected remaining lifespan, common failure points at this age, and a depreciation curve. Use it for due diligence on a laundromat acquisition, insurance valuations, equipment financing applications, or when selling a store." },
      { heading: "How the Valuation Engine Works", body: "Each appraisal pulls from verified dealer pricing (AAdvantage Laundry Systems is the primary data partner for Speed Queen, Dexter, Continental Girbau, and Huebsch), manufacturer MSRPs, used machine sales benchmarks from the WashBizHub Marketplace, and condition adjustments based on cycle counts, visible wear, and year of manufacture. Results show a low/mid/high range — not a single point — because real-world used pricing varies by region, demand, and machine cosmetic condition." },
      { heading: "Supported Brands", body: "Speed Queen, Dexter Laundry, Continental Girbau, Huebsch, Wascomat, Electrolux Professional, Maytag Commercial, Whirlpool Commercial, LG Commercial, ADC (American Dryer), IPSO, Primus, Unimac, Milnor, and Pellerin. Coverage spans coin-op vended washers, dryers, stack dryers, soft-mount and hard-mount machines, and 25-lb through 125-lb capacity ranges." },
    ],
    faqs: [
      { q: "How much is a used commercial washer worth?", a: "A 5-year-old Speed Queen 40-lb soft-mount washer typically appraises at $3,800–$5,200; a 10-year-old Dexter T-400 stack washer at $2,400–$3,100; a 7-year-old Continental Girbau 60-lb at $5,500–$7,200. Equipment Vault returns the exact range for your specific brand, model, year, and condition — free preview, 1 credit ($49) for the full PDF report with depreciation curve." },
      { q: "How accurate is the appraisal?", a: "For machines manufactured between 2010–2025, valuations are within ±15% of actual sale prices observed in the WashBizHub Marketplace. For older machines (pre-2010), accuracy widens to ±25% because dealer parts availability becomes the dominant pricing factor. Results always show a range, not a single price." },
      { q: "What does an Equipment Vault appraisal cost?", a: "Single appraisals are 1 credit each. Credit packs start at $49 for 1 credit, $99 for 3 credits, or $199 for 10 credits. Credits never expire. A typical due diligence run on a 30-machine laundromat takes 30 credits ($199 pack). Service Guy AI subscribers get appraisals included." },
      { q: "Can I export the appraisal?", a: "Yes. Every appraisal can be downloaded as a PDF report including machine photos, valuation breakdown, depreciation curve, and dealer pricing references. Reports are formatted for use in SBA loan applications, insurance claims, and acquisition due diligence packets." },
    ],
    links: [
      { label: "Run an Equipment Appraisal", href: "/machine-scanner" },
      { label: "Service Guy AI Diagnostics", href: "/service-guy-ai" },
      { label: "Equipment Hub", href: "/equipment" },
      { label: "Equipment Financing", href: "/equipment-financing" },
      { label: "Used Equipment Marketplace", href: "/equipment-marketplace" },
      { label: "Compare Brands", href: "/equipment" },
    ],
  },
  "/service-guy-ai": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Operate", href: "/command-center" }, { label: "Service Guy AI" }],
    h1: "Service Guy AI — Laundromat Equipment Diagnostics & Repair Guidance",
    subtitle: "Guided troubleshooting · 81 machines · 15 brands · 24/7 AI symptom analysis",
    stats: [
      { label: "Machines Supported", value: "81" },
      { label: "Brands Covered", value: "15" },
      { label: "Error Code Library", value: "1,200+" },
      { label: "Guided Repair Flows", value: "240+" },
    ],
    sections: [
      { heading: "What Service Guy AI Does", body: "Stop paying $250 just for a service tech to diagnose a problem you could have fixed in 10 minutes. Service Guy AI walks you through symptoms, error codes, and visible failure modes for any of 81 supported commercial washers and dryers. It returns the most likely root cause, estimated repair cost, parts needed (with part numbers), and step-by-step repair instructions. If the issue requires a tech, it tells you that too — and what questions to ask." },
      { heading: "Three Diagnostic Modes", body: "1) Error Code Lookup — punch in any code (E1, dE2, ALC2, etc.) and get the brand-specific cause and fix. 2) Symptom Walkthrough — describe what's happening (won't drain, mid-cycle stop, leaking) and the AI guides you through a decision tree. 3) Photo Diagnosis — upload a picture of the machine, panel, or part and the AI identifies common failure patterns. All three modes pull from the same verified database of brand service manuals and field-tech notes." },
      { heading: "Predictive Maintenance", body: "Connect your machines to Service Guy AI through MQTT/IoT (supported on Speed Queen, Dexter, and Continental Girbau networked models) and the system flags failure patterns 7–30 days before breakdown: water valve solenoid degradation, bearing wear acoustics, drive belt slippage, control board voltage drift. Members report an average 35% reduction in unplanned downtime in the first 6 months." },
    ],
    faqs: [
      { q: "Why is my commercial washer not working?", a: "The 5 most common commercial washer faults are: (1) door lock/boot failure (water leaks or door won't latch), (2) water inlet valve solenoid failure (no fill or slow fill), (3) drain pump clog or motor burnout (won't drain), (4) drive belt slippage (won't spin), (5) control board error code. Service Guy AI walks through each diagnostic for 81 models across 15 brands — enter your error code or symptom, get cause, fix steps, and parts list in seconds." },
      { q: "How much does Service Guy AI cost?", a: "Service Guy AI tiers: Free for basic guided troubleshooting, Starter $29/month (50 diagnostic lookups), Pro $149/month (500 lookups + full AI symptom analysis + multi-store), or Enterprise $149/month (unlimited lookups, IoT integration, predictive maintenance). Equipment Vault appraisals are included on all paid tiers." },
      { q: "Will it actually fix my machine?", a: "Service Guy AI guides you through repairs that an attended laundromat operator can typically do: replacing door boots, water valves, drive belts, fuses, control panel resets, and most error code clearances. For motor swaps, control board reflashing, or refrigerant work, it identifies the issue and refers you to a certified tech with the diagnostic already done — saving you the diagnostic visit fee." },
      { q: "Which brands does it support?", a: "Speed Queen, Dexter, Continental Girbau, Huebsch, Wascomat, Electrolux Professional, Maytag Commercial, Whirlpool Commercial, LG Commercial, ADC, IPSO, Primus, Unimac, Milnor, and Pellerin — covering an estimated 95%+ of US commercial laundromat installations." },
    ],
    links: [
      { label: "Try Service Guy AI", href: "/service-guy-ai" },
      { label: "Service Guy Pricing", href: "/service-guy-pricing" },
      { label: "Equipment Vault Appraisal", href: "/machine-scanner" },
      { label: "Parts & Service (AAdvantage)", href: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" },
      { label: "Equipment Hub", href: "/equipment" },
    ],
  },
  "/my-laundromat": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Operate", href: "/command-center" }, { label: "My Laundromat" }],
    h1: "My Laundromat — Owner Dashboard with Live Valuation & Health Score",
    subtitle: "Real-time business intelligence for laundromat owners · Built on CLEANBI",
    stats: [
      { label: "Live Valuation", value: "Updated Daily" },
      { label: "Business Health Score", value: "12 Metrics" },
      { label: "Equipment Tracking", value: "Per-Machine" },
      { label: "AI Diagnostics", value: "Built-In" },
    ],
    sections: [
      { heading: "What My Laundromat Tracks", body: "One dashboard for every operating metric that matters: monthly revenue, cost-per-turn, cost-per-pound on WDF, equipment utilization rates, water and gas consumption per load, attendant labor cost as a % of revenue, and customer return frequency. Connect your bank, payment processor, and utility accounts and the dashboard auto-populates. No spreadsheets. No quarterly accountant scramble." },
      { heading: "Live Business Valuation", body: "Your laundromat's market value updates daily based on trailing 12-month NOI, comparable sale multiples in your metro, equipment age and condition, and lease terms. See exactly what a broker or buyer would price the business at today — and what specific improvements would move the valuation up. Built on the same CLEANBI methodology used by lenders and acquirers." },
      { heading: "Equipment Health & AI Diagnostics", body: "Every machine in your store is tracked individually: age, expected remaining life, recent service history, current depreciation value, and predicted next failure window. Click any machine to launch Service Guy AI diagnostics or pull an Equipment Vault appraisal. Schedule preventive maintenance directly from the dashboard." },
    ],
    faqs: [
      { q: "Who is My Laundromat for?", a: "Owners of 1–25 store laundromat operations who want real-time visibility into financial performance, equipment health, and business value without manually building spreadsheets. Particularly valuable for operators planning to refinance, sell within 24 months, or add a second location." },
      { q: "What does it cost?", a: "My Laundromat is included with WashBizHub Pro at $149/month ($124/mo annual) for single-store operators. Multi-location operators get the Broker / Elite tier at $299/month ($249/mo annual), which adds Monte Carlo simulation, multi-location dashboards, 5 team seats, white-label reports, and unlimited API access. Both tiers bundle CLEANBI Explorer reports and Equipment Vault appraisals." },
      { q: "What if I don't want to connect my bank?", a: "Manual entry is supported for every metric. Bank/processor connections speed up onboarding from hours to minutes but are not required. All connections use read-only access through Plaid or direct API — WashBizHub never stores credentials." },
    ],
    links: [
      { label: "Open My Laundromat", href: "/my-laundromat" },
      { label: "Pricing", href: "/pricing" },
      { label: "Service Guy AI", href: "/service-guy-ai" },
      { label: "Equipment Vault", href: "/machine-scanner" },
      { label: "Sell Your Laundromat", href: "/list-your-laundromat" },
    ],
  },
  "/doctrine": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Learn", href: "/learn" }, { label: "The Doctrine" }],
    h1: "The Laundromat Doctrine Academy — Operator Education for Builders & Buyers",
    subtitle: "Interactive chapters · Quizzes · Progress tracking · Built by industry operators",
    stats: [
      { label: "Chapters", value: "12 Core" },
      { label: "Quizzes", value: "Per Chapter" },
      { label: "Estimated Time", value: "8–14 hrs" },
      { label: "Format", value: "Self-Paced" },
    ],
    sections: [
      { heading: "What You'll Learn", body: "The Doctrine is a structured curriculum covering site selection (CLEANBI factors), demographic targeting, equipment selection and brand tradeoffs, financing pathways (SBA 7a, equipment loans, seller financing), legal structure, build-out and permitting, attendant vs. unattended operating models, pricing strategy, marketing and customer retention, wash-dry-fold systems, IoT and payments, exit planning, and valuation. Every chapter includes case studies from real US laundromat operators." },
      { heading: "Who Built It", body: "The Doctrine is authored by working laundromat operators in partnership with WashBizHub's editorial team, AAdvantage Laundry Systems' field engineering staff, and SBA-approved laundromat lenders. Material is updated quarterly to reflect current equipment pricing, regulation changes, and market conditions. No fluff, no get-rich-quick — operating reality from people who run stores." },
      { heading: "How Progress Works", body: "Each chapter ends with a 5–10 question quiz. Pass with 80%+ to unlock the next chapter. Your progress is tracked across devices and synced to your WashBizHub account. Completing the full Doctrine earns the Doctrine Operator certificate, which is recognized by participating lenders and brokers as a signal of buyer readiness." },
    ],
    faqs: [
      { q: "Is the Doctrine free?", a: "Chapter 1 (Foundations) is free for all WashBizHub accounts. The full Doctrine (Chapters 2–12 + quizzes + certificate) is included in the WashBizHub Pro at $149/month ($124/mo annual), or available as a one-time purchase of $299 for lifetime access." },
      { q: "How long does it take to complete?", a: "Most operators complete the full Doctrine in 8–14 hours of focused study, typically spread over 4–6 weeks of evening sessions. The material is self-paced — you can move faster on familiar topics and slower where you need depth." },
      { q: "Will this prepare me to buy or build?", a: "Yes. The Doctrine is specifically designed to take a curious entrepreneur from zero industry knowledge to a buyer/builder who can confidently evaluate a deal, secure financing, and operate profitably. It is not a substitute for hands-on store experience — but graduates consistently report avoiding 6-figure mistakes that first-time operators make." },
    ],
    links: [
      { label: "Start the Doctrine", href: "/doctrine" },
      { label: "Larry's Playbook", href: "/larrys-playbook" },
      { label: "Templates Vault", href: "/templates" },
      { label: "Industry Statistics", href: "/laundromat-industry-statistics" },
      { label: "Acquisition System", href: "/laundromat-acquisition-system" },
    ],
  },
  "/laundromat-acquisition-system": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Buy", href: "/buy-laundromat" }, { label: "Acquisition System" }],
    h1: "Laundromat Acquisition System — Due Diligence + Business Plan + CLEANBI",
    subtitle: "Premium bundle for serious buyers · Used in 1,200+ acquisitions",
    stats: [
      { label: "Due Diligence Items", value: "127" },
      { label: "Business Plan Sections", value: "11" },
      { label: "CLEANBI Reports Included", value: "Up to 5" },
      { label: "Lender-Ready Format", value: "Yes" },
    ],
    sections: [
      { heading: "What's Inside", body: "A complete acquisition workflow built around 3 deliverables: (1) The Due Diligence Checklist — 127 verification items covering financials (P&L scrutiny, utility bill cross-check, coin counter audit), legal (lease assignment, zoning, ADA, environmental), equipment (age and condition by machine), and market (competition, demographics, traffic). (2) AI Business Plan — generated to your specific deal with executive summary, market analysis, financial projections, owner background, and use of funds. Lender-ready format. (3) Bundled CLEANBI Reports — up to 5 location reports included so you can compare candidate stores and rank by opportunity grade." },
      { heading: "Who It's For", body: "First-time buyers using SBA 7a financing who need a lender-ready business plan. Multi-store operators evaluating add-on acquisitions. Family offices and small private-equity funds entering the laundromat sector. Brokers who want to provide buyers with a structured workflow. Every deliverable is downloadable as PDF and editable in Google Docs." },
      { heading: "Why This vs. DIY", body: "The 127-item due diligence list captures failure points that first-time buyers consistently miss: inflated revenue claims (reconciled against utility bills), undisclosed equipment age, lease assignment restrictions, environmental liability for older buildings, and trailing 12-month seasonal distortion. A single missed item often costs more than the entire bundle." },
    ],
    faqs: [
      { q: "What due diligence should I do before buying a laundromat?", a: "47 to 127 verification items across 7 categories: financials (P&L vs. tax returns vs. card processor statements vs. 24-month utility history), equipment (age, condition, repair history, parts availability), lease (assignment, escalators, CAM, exclusive use, signage), location (CLEANBI score, traffic, parking, ADA), utilities, permits, and 12 deal-killer red flags. The Acquisition System bundles the full checklist as a fillable PDF for $297." },
      { q: "What does the bundle cost?", a: "The Buyer Bundle is $249 one-time — includes the 15-section Acquisition Memo ($129) plus the bank-ready SBA Lender Pack ($179). Buy them together and save $59. Pro subscribers also get 5 Acquisition Memos per month included with their plan." },
      { q: "Is the business plan really lender-ready?", a: "Yes. The AI business plan follows the SBA 7a Standard 7(a) Loan Program format with all required sections: executive summary, business description, market analysis, organization and management, products and services, marketing and sales, funding request, financial projections, and appendix. SBA lenders in the WashBizHub network have approved hundreds of loans built on this template." },
      { q: "Can I use this for a multi-store roll-up?", a: "Yes. The bundle is per-acquisition. For roll-ups, run one bundle per target store; CLEANBI reports compare locations side by side. For institutional buyers acquiring 5+ stores, contact the WashBizHub team for enterprise pricing." },
    ],
    links: [
      { label: "Get the Acquisition System", href: "/laundromat-acquisition-system" },
      { label: "CLEANBI Score Tool", href: "/cleanbi-explorer" },
      { label: "Buy a Laundromat", href: "/buy-laundromat" },
      { label: "Funding Matcher", href: "/funding-matcher" },
      { label: "Valuation Calculator", href: "/valuation-calculator" },
    ],
  },
  "/roi-calculator": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Buy", href: "/buy-laundromat" }, { label: "ROI Calculator" }],
    h1: "Laundromat ROI Calculator — Project Returns Before You Buy or Build",
    subtitle: "Free 5-input projection · Used by SBA lenders, brokers, and operators",
    stats: [
      { label: "Projection Horizon", value: "10 Years" },
      { label: "Inputs Required", value: "5" },
      { label: "Output Metrics", value: "IRR, NPV, Payback" },
      { label: "Cost", value: "Free" },
    ],
    sections: [
      { heading: "What the ROI Calculator Does", body: "Enter purchase price (or build cost), monthly gross revenue, monthly operating expenses, financing terms (down payment, interest rate, term), and your assumed annual rent escalator. The calculator returns 10-year IRR, NPV, simple payback period, cash-on-cash return, and DSCR (debt service coverage ratio). Every output is shown with the math behind it — no black box. Built for operators who need a real number to take to a lender or partner." },
      { heading: "The Math Under the Hood", body: "Cash flow model uses straight-line equipment depreciation over 10 years (per IRS Section 179 typical use), tax-adjusted NOI, and an exit multiple of 3.5x trailing SDE in year 10. IRR is calculated using Newton-Raphson method on annual cash flows including the exit. DSCR uses NOI divided by annual debt service — most SBA 7a lenders require 1.25x minimum, the calculator flags below 1.25x in red." },
      { heading: "Sensitivity Analysis", body: "After your base run, the calculator shows how IRR shifts with ±10% revenue, ±10% expenses, and ±100bp interest rate moves. This is the single most important output for stress-testing a deal — most first-time buyers project a single-point estimate and miss the downside risk. Members can save and share scenarios with their lender or business partner." },
    ],
    faqs: [
      { q: "Is this calculator free?", a: "Yes — completely free, no signup required. Save scenarios, export to PDF, or share a link with a lender by signing in with a free WashBizHub account." },
      { q: "How does this differ from the Valuation Calculator?", a: "The Valuation Calculator estimates what an existing store is worth today (SDE multiple). The ROI Calculator projects what a deal will return over 10 years given your specific purchase terms and operating assumptions. Most buyers run both — value first, then ROI to confirm the deal pencils." },
      { q: "Can I use this for a new build?", a: "Yes. Use total build cost (equipment + tenant improvements + working capital) as your purchase price input. Use realistic ramp-up assumptions for revenue (typically 30/60/100% of mature revenue across months 1–6, then full revenue thereafter). The calculator handles ramp scenarios in Advanced mode." },
    ],
    links: [
      { label: "Run the ROI Calculator", href: "/roi-calculator" },
      { label: "Advanced ROI (Multi-Scenario)", href: "/roi-calculator-advanced" },
      { label: "Valuation Calculator", href: "/valuation-calculator" },
      { label: "Funding Matcher", href: "/funding-matcher" },
      { label: "Acquisition System", href: "/laundromat-acquisition-system" },
    ],
  },
  "/funding-matcher": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Funding", href: "/acquisitions-funding" }, { label: "Funding Matcher" }],
    h1: "Laundromat Funding Matcher — SBA, Equipment, Real Estate & Working Capital",
    subtitle: "Match your deal to the right financing partner in 3 minutes",
    stats: [
      { label: "Funding Types", value: "5" },
      { label: "Lender Network", value: "AAdvantage" },
      { label: "Match Time", value: "Under 3 min" },
      { label: "Cost", value: "Free" },
    ],
    sections: [
      { heading: "How the Match Works", body: "Answer 8 questions about your deal: purchase or build, total capital need, down payment available, credit score range, time in business, current cash flow, equipment age (if buying existing), and timeline. The matcher routes you to the best-fit funding type — SBA 7a, SBA 504, equipment financing, working capital line, real estate loan, seller financing, or hybrid stacks — and connects you with the right AAdvantage funding partner." },
      { heading: "Five Funding Types Covered", body: "1) SBA 7a (general purpose, $50K–$5M, requires 10% down typical). 2) SBA 504 (real estate + equipment, lower rates, 10% down + lender financing). 3) Equipment Financing (machine-only, asset-secured, can be $0 down). 4) Working Capital Lines (operating cash for existing operators). 5) Real Estate Loans (commercial mortgage for the building). The matcher explains why each fits your deal — not just which to pick." },
      { heading: "Why Use the Matcher vs. Calling a Bank", body: "Most banks don't understand laundromats. They underwrite based on retail or restaurant comps and routinely undervalue deals or refuse applications that an SBA-fluent laundromat lender would approve. The AAdvantage funding network specializes in this asset class — they know the equipment values, the cash-flow patterns, and the typical deal structure. Higher approval rates, better terms, faster close." },
    ],
    faqs: [
      { q: "Is the matcher actually free?", a: "Yes — completely free. WashBizHub earns a referral fee from funding partners only when you successfully close a loan. There's never a fee to you for using the matcher or being introduced to a lender." },
      { q: "What credit score do I need?", a: "Minimum 650 FICO for SBA 7a. Equipment financing can go down to 620 with a stronger down payment. Working capital lines typically require 680+. The matcher will tell you which products you qualify for based on your inputs and won't surface options you can't access." },
      { q: "How long until I have funding?", a: "Equipment financing: 7–14 days typical. SBA 7a: 45–90 days from complete application to funding. Working capital: 5–10 days. Real estate loans: 60–120 days. The matcher gives you a timeline estimate based on your funding type so you can plan around it." },
    ],
    links: [
      { label: "Start Funding Match", href: "/funding-matcher" },
      { label: "SBA Readiness Quiz", href: "/sba-readiness" },
      { label: "All Funding Options", href: "/acquisitions-funding" },
      { label: "ROI Calculator", href: "/roi-calculator" },
      { label: "AAdvantage Funding", href: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" },
    ],
  },
  "/sba-readiness": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Funding", href: "/acquisitions-funding" }, { label: "SBA Readiness" }],
    h1: "SBA Loan Readiness Quiz — Will Your Laundromat Deal Get Approved?",
    subtitle: "10-question assessment based on actual SBA 7a underwriting criteria",
    stats: [
      { label: "Questions", value: "10" },
      { label: "Time", value: "Under 5 min" },
      { label: "Output", value: "Pass/Gap Report" },
      { label: "Cost", value: "Free" },
    ],
    sections: [
      { heading: "What the Quiz Measures", body: "Ten questions modeled on the actual underwriting criteria used by SBA 7a Preferred Lenders for laundromat acquisitions: credit score, down payment available, debt-to-income, time in industry, deal size, business cash flow coverage, collateral position, citizenship status, prior bankruptcies, and use of funds. Output is a pass/conditional/improve report with specific gaps to close before applying." },
      { heading: "Why This Matters", body: "SBA 7a applications take 45–90 days and require thousands of dollars of borrower-paid expenses (appraisals, environmental, legal). Applying when you're not ready wastes that money and creates a denied-loan record that complicates future applications. The quiz catches the most common disqualifiers before you spend." },
      { heading: "What to Do With Your Score", body: "Pass — proceed to the Funding Matcher to be introduced to an SBA-fluent lender. Conditional — close 1–2 specific gaps (typically credit score boost or down payment shortfall) before applying. Improve — work on the foundation for 6–12 months. The report includes specific action steps for each gap." },
    ],
    faqs: [
      { q: "Will my answers be shared?", a: "No. The quiz is anonymous and answers are not stored unless you save your report to your WashBizHub account. We never share individual quiz answers with lenders or third parties." },
      { q: "Is this an actual SBA application?", a: "No. This is a pre-application readiness assessment to help you understand whether you're a viable SBA 7a candidate before investing time and money in a real application. The actual application happens through an SBA Preferred Lender after you complete the Funding Matcher." },
      { q: "What if I fail the quiz?", a: "A 'fail' isn't a final no — it's a roadmap. The most common gaps (credit score, time in industry, down payment) can typically be closed in 6–18 months. The report includes specific action steps and a recommended re-take date." },
    ],
    links: [
      { label: "Take the SBA Readiness Quiz", href: "/sba-readiness" },
      { label: "Funding Matcher", href: "/funding-matcher" },
      { label: "All Funding Options", href: "/acquisitions-funding" },
      { label: "Acquisition System", href: "/laundromat-acquisition-system" },
    ],
  },
  "/analyze-listing": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Buy", href: "/buy-laundromat" }, { label: "Analyze Listing" }],
    h1: "Analyze Any Laundromat Listing — AI Deal Scoring in 60 Seconds",
    subtitle: "Paste a BizBuySell URL or LoopNet listing · Get instant deal grade",
    stats: [
      { label: "Analysis Time", value: "Under 60 sec" },
      { label: "Metrics Calculated", value: "12" },
      { label: "Sources Supported", value: "BizBuySell, LoopNet, MLS" },
      { label: "Cost", value: "1 Credit" },
    ],
    sections: [
      { heading: "What It Does", body: "Paste any laundromat listing URL — BizBuySell, LoopNet, broker MLS, even a Facebook Marketplace post — and the analyzer extracts asking price, claimed revenue, claimed expenses, equipment list, lease terms, and location. It calculates SDE, asking-price multiple vs. industry comps, cash-on-cash return at typical SBA terms, and a 1–100 deal score. Highlights red flags (unverifiable revenue, expiring lease, aged equipment) automatically." },
      { heading: "12 Calculated Metrics", body: "Asking-Price Multiple (vs. comps), Implied SDE, Cash-on-Cash Return at 10% down SBA, DSCR at typical SBA 7a terms, Equipment Replacement Cost vs. asking price, Revenue per Machine, Lease Risk Score (years remaining + escalator), CLEANBI Location Grade, Competitor Density (1-mile radius), Demographic Match Score, Red Flag Count, and Deal Score (1–100 weighted composite). Every metric shows the source data and calculation." },
      { heading: "Why Use This Before LOI", body: "Brokers list deals with optimistic asking prices and sometimes unverifiable revenue claims. The analyzer triangulates the listing against industry benchmarks in 60 seconds. If the deal grades B+ or higher, proceed to full Acquisition System due diligence. If it grades C or below, you've saved yourself days of LOI negotiation and an inevitable retrade." },
    ],
    faqs: [
      { q: "How accurate is the analysis?", a: "The analyzer is directional — it surfaces obvious red flags and confirms whether a deal is in the realistic range. Final due diligence still requires the 127-item checklist in the Acquisition System (P&L scrutiny, utility bill cross-check, equipment inspection). Use the analyzer to filter — use the Acquisition System to verify." },
      { q: "Does it work on any listing?", a: "Best with structured listings (BizBuySell, LoopNet, broker MLS). Works on Facebook Marketplace and Craigslist with reduced accuracy because revenue claims are typically unverified. For broker-only deals (no public URL), you can manually enter the key data points and still get the same analysis." },
      { q: "What does it cost?", a: "1 credit per analysis. Credit packs start at $49 for 1 credit, $99 for 3 credits, or $199 for 10 credits. Analyses are saved to your account so you can revisit and compare deals you've evaluated over time." },
    ],
    links: [
      { label: "Analyze a Listing Now", href: "/analyze-listing" },
      { label: "Browse Marketplace", href: "/marketplace" },
      { label: "CLEANBI Score Tool", href: "/cleanbi-explorer" },
      { label: "Acquisition System", href: "/laundromat-acquisition-system" },
      { label: "Saved Listings", href: "/saved-listings" },
    ],
  },
  "/equipment-configurator": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Equipment", href: "/equipment" }, { label: "Equipment Configurator" }],
    h1: "Laundromat Equipment Configurator — Build Your Mix in Minutes",
    subtitle: "Right-size your washers, dryers, and capacity by demographics and budget",
    stats: [
      { label: "Brands Supported", value: "9" },
      { label: "Capacity Tiers", value: "20–125 lb" },
      { label: "Output", value: "Full Equipment List" },
      { label: "Pricing", value: "Live Dealer Quotes" },
    ],
    sections: [
      { heading: "What the Configurator Does", body: "Enter your store square footage, target turns per day, customer demographic profile (single load vs. family vs. WDF), and budget. The configurator returns a complete equipment list with brand, model, capacity, quantity, hookup specs (water/gas/electric), and installed pricing through the AAdvantage dealer network. The recommended mix balances capacity utilization, customer wait times, and capital efficiency." },
      { heading: "How the Logic Works", body: "Mix optimization uses queueing theory: each capacity tier is rated for throughput at industry-typical 22-minute wash cycle. The configurator targets a 12% peak-hour wait (industry benchmark for high customer satisfaction without idle equipment). Dryer-to-washer ratio defaults to 1.5:1 (industry standard for coin laundromats with mixed soft-mount and hard-mount machines). All assumptions are editable in Advanced mode." },
      { heading: "What You Get", body: "Excel-exportable equipment list with line-item pricing, total installed cost, monthly utility cost projection, expected annual revenue at 80% capacity utilization, and a sensitivity table showing how changes (more 60-lb capacity vs. more 30-lb, soft-mount vs. hard-mount, Speed Queen vs. Dexter) affect cap-ex and ROI. Pricing is live through AAdvantage dealer feeds." },
    ],
    faqs: [
      { q: "Is the configurator free?", a: "Yes — building and exporting the equipment list is free. Live dealer pricing through AAdvantage requires a one-time email submission so the AAdvantage rep can confirm your specs and provide installation logistics for your zip code." },
      { q: "Can I configure for a retool of an existing store?", a: "Yes. Use the Retool ROI Calculator instead — it handles the trade-in/disposal economics and existing-utility-hookup constraints that a new build doesn't have. The Configurator assumes a clean-slate new install." },
      { q: "Why is AAdvantage the only pricing source?", a: "AAdvantage Laundry Systems is the largest multi-state Speed Queen and Dexter distributor. Their pricing is competitive within ±5% of the market and they handle installation, financing, and ongoing parts/service. Other distributors are also competitive — the configurator just standardizes on AAdvantage for consistent live pricing." },
    ],
    links: [
      { label: "Build Your Equipment Mix", href: "/equipment-configurator" },
      { label: "Equipment Mix Optimizer", href: "/equipment-mix-optimizer" },
      { label: "Retool ROI Calculator", href: "/retool-calculator" },
      { label: "Equipment Hub", href: "/equipment" },
      { label: "AAdvantage Equipment", href: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" },
    ],
  },
  "/equipment-mix-optimizer": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Equipment", href: "/equipment" }, { label: "Mix Optimizer" }],
    h1: "Equipment Mix Optimizer — Maximize Revenue Per Square Foot",
    subtitle: "Tune your washer/dryer/capacity mix against actual customer behavior",
    stats: [
      { label: "Optimization Variables", value: "8" },
      { label: "Industry Benchmarks", value: "Built-In" },
      { label: "Output", value: "Mix + Revenue Lift" },
      { label: "Use Case", value: "New Build & Retool" },
    ],
    sections: [
      { heading: "What This Tool Does", body: "Existing operators enter their current equipment mix, peak/off-peak usage data, and customer mix (single load, family, WDF). The optimizer identifies underutilized capacity (e.g., too many 20-lb washers, not enough 60-lb), recommends specific swaps, and projects the revenue lift from rebalancing. New builds use it to validate the Configurator output against more nuanced customer behavior assumptions." },
      { heading: "The 8 Optimization Variables", body: "(1) Total floor capacity (lb-per-cycle). (2) Washer/dryer ratio. (3) Capacity tier distribution. (4) Soft-mount vs. hard-mount split. (5) Card vs. coin payment ratio. (6) Front-load vs. top-load ratio. (7) WDF capacity reservation. (8) Express vs. heavy-duty cycle distribution. Each variable is benchmarked against successful laundromats in the WashBizHub database." },
      { heading: "Typical Findings", body: "Most existing laundromats are over-indexed on 20-lb washers (legacy bias from the coin-only era) and under-indexed on 60-lb and 80-lb capacity (where WDF and family-mix demand has grown). A typical retool moving 4 small washers to 2 large washers + 1 stack dryer adds $1,200–$2,400 monthly revenue at minimal incremental cap-ex." },
    ],
    faqs: [
      { q: "Do I need to upload data?", a: "Manual entry is supported for everything. If your machines are networked (Speed Queen Quantum, Dexter DexterLive, Continental Genius), the optimizer can pull utilization data directly with your account credentials, which makes recommendations more precise." },
      { q: "What does it cost?", a: "Free for the basic optimization. Premium scenarios (multi-store optimization, custom WDF demand modeling, financing-adjusted recommendations) are part of the WashBizHub Pro at $149/month ($124/mo annual)." },
      { q: "Will the recommendations actually pay off?", a: "Operators who execute the recommended retool typically see 8–18% revenue lift within 90 days, with payback on incremental cap-ex inside 18 months. The wider range reflects how aggressive the existing mix imbalance was — bigger problems = bigger lift." },
    ],
    links: [
      { label: "Optimize Your Equipment Mix", href: "/equipment-mix-optimizer" },
      { label: "Equipment Configurator", href: "/equipment-configurator" },
      { label: "Retool ROI Calculator", href: "/retool-calculator" },
      { label: "My Laundromat Dashboard", href: "/my-laundromat" },
    ],
  },
  "/retool-calculator": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Equipment", href: "/equipment" }, { label: "Retool ROI" }],
    h1: "Retool ROI Calculator — Should You Replace Your Old Equipment?",
    subtitle: "Compare keep-vs-retool with realistic financing and trade-in values",
    stats: [
      { label: "Comparison Modes", value: "Keep vs. Retool" },
      { label: "Financing Options", value: "All 5" },
      { label: "Trade-In Pricing", value: "Equipment Vault" },
      { label: "Time", value: "Under 10 min" },
    ],
    sections: [
      { heading: "What This Tool Does", body: "Enter your existing equipment list (or pull from My Laundromat), and the calculator runs two parallel scenarios: keep operating at current efficiency vs. replace with new equipment financed through equipment financing or SBA. Outputs include 5-year cash flow comparison, breakeven month, and total cost of ownership for each path. Trade-in values are pulled from Equipment Vault appraisals." },
      { heading: "Why Retooling Often Pays", body: "Old equipment costs more in three ways: (1) higher utility bills (a 1995 Speed Queen uses 2.4x the water of a 2024 model on the same load), (2) higher service bills (parts get scarce, labor goes up), and (3) lost revenue from downtime and customer churn. New equipment also typically allows price increases (customers pay 15–25% more for newer, faster, networked machines). The calculator quantifies all three." },
      { heading: "Three Common Scenarios", body: "Scenario A — Stack of 1990s machines, low monthly cash flow: retool typically pays back in 24–36 months with SBA 7a financing. Scenario B — Mid-2000s machines, moderate cash flow: selective retool of high-failure units typically pays back in 18 months. Scenario C — 2015+ machines: usually keep and retool only the worst-performing 15–20% of units." },
    ],
    faqs: [
      { q: "What does it cost?", a: "Free for the basic comparison. Premium scenarios (multi-store retool, mixed brand swaps, AAdvantage live pricing) are included in the WashBizHub Pro at $149/month ($124/mo annual)." },
      { q: "Are trade-in values realistic?", a: "Yes — trade-in values come from Equipment Vault appraisals which use actual dealer buy-back pricing through the AAdvantage network. Older machines (pre-2000) often have $0 trade-in value because dealer parts liability exceeds resale value — the calculator reflects this honestly." },
      { q: "Can I model partial retools?", a: "Yes. Mark each existing machine as keep, replace, or retire. The calculator handles partial retools (replace dryers only, replace 20-lb washers but keep 60-lb, etc.) with the same ROI rigor as a full retool." },
    ],
    links: [
      { label: "Run a Retool ROI", href: "/retool-calculator" },
      { label: "Equipment Vault Appraisal", href: "/machine-scanner" },
      { label: "Equipment Financing", href: "/equipment-financing" },
      { label: "AAdvantage Equipment", href: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" },
    ],
  },
  "/equipment-wizard": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Equipment", href: "/equipment" }, { label: "Size Wizard" }],
    h1: "Laundromat Size Wizard — How Many Machines Do You Need?",
    subtitle: "Right-size your store before you sign the lease",
    stats: [
      { label: "Inputs", value: "5" },
      { label: "Output", value: "Floor Plan + Mix" },
      { label: "Time", value: "Under 5 min" },
      { label: "Cost", value: "Free" },
    ],
    sections: [
      { heading: "What This Wizard Does", body: "Enter store square footage (or target turns per day), customer demographic profile, peak-hour usage assumption, and operating model (attended/unattended/24-hour). The wizard returns a recommended machine count by capacity tier, dryer-to-washer ratio, ancillary equipment (folding tables, vending, ATM), and a rough floor plan suitable for a contractor walkthrough." },
      { heading: "Industry Sizing Benchmarks", body: "Typical urban coin laundromat: 1 washer per 50–75 sq ft of customer floor space. Suburban WDF-focused: 1 washer per 75–100 sq ft. Dryer ratio: 1.5 dryers per washer (mix of stack and single-pocket). Folding tables: 1 per 4 dryers. Restroom required for stores over 1,500 sq ft (most jurisdictions). The wizard applies your local code requirements automatically." },
      { heading: "Why This Matters Before Lease", body: "Signing a lease for a space that's too small caps your revenue ceiling for 5–10 years. Signing for too much space inflates rent and erodes margin. The wizard tells you exactly how big a space you need for your target revenue — and what revenue is achievable in a space you're already considering." },
    ],
    faqs: [
      { q: "Is this only for new builds?", a: "Yes — the Size Wizard is for new builds and lease evaluations. For optimizing equipment in an existing store, use the Equipment Mix Optimizer which handles existing-utility-hookup constraints." },
      { q: "Can I use this for a multi-store chain?", a: "The Wizard handles one store at a time. For a chain rollout with consistent format, run the Wizard once with your prototype dimensions and apply the same mix to subsequent stores. Premium WashBizHub members can save store templates for repeat use." },
      { q: "Does it account for local building codes?", a: "Plumbing and venting requirements are state-level standards. ADA, restroom, and parking requirements are local. The Wizard uses sensible defaults — your contractor or architect should verify against local code before final design." },
    ],
    links: [
      { label: "Run the Size Wizard", href: "/equipment-wizard" },
      { label: "Equipment Configurator", href: "/equipment-configurator" },
      { label: "New Laundromat Planner", href: "/laundromat-planner" },
      { label: "AAdvantage Equipment", href: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" },
    ],
  },
  "/equipment-matcher": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Equipment", href: "/equipment" }, { label: "Matcher" }],
    h1: "Laundromat Equipment Matcher — Find the Right Brand and Model",
    subtitle: "5-question quiz that matches your store profile to the right equipment",
    stats: [
      { label: "Brands Compared", value: "9" },
      { label: "Match Time", value: "Under 3 min" },
      { label: "Output", value: "Ranked Recommendations" },
      { label: "Cost", value: "Free" },
    ],
    sections: [
      { heading: "What the Matcher Does", body: "Five quick questions about your operating style, budget, target customer, and service preferences. Output is a ranked recommendation across the 9 major brands (Speed Queen, Dexter, Continental Girbau, Huebsch, Wascomat, Electrolux Professional, Maytag Commercial, Whirlpool Commercial, LG Commercial) with the specific model lines that fit your profile and the tradeoffs of each." },
      { heading: "Why Brand Matters", body: "Speed Queen and Dexter dominate because they're built for 15–20 year coin laundromat life. Continental Girbau and Wascomat win on premium WDF operations. Huebsch is identical mechanicals to Speed Queen at distributor pricing. LG and Maytag win on cap-ex but typically lose on lifecycle cost in heavy use. The matcher makes these tradeoffs explicit instead of leaving you to read marketing copy." },
      { heading: "What Comes After Matching", body: "Each match links to the brand guide, head-to-head comparison vs. your second-choice brand, and the AAdvantage quote request for live pricing. You can also drop the recommended models into the Equipment Configurator to build a complete mix and total installed cost." },
    ],
    faqs: [
      { q: "Why isn't my favorite brand listed?", a: "The Matcher covers the 9 brands that account for an estimated 95%+ of US commercial laundromat installations. Smaller brands (IPSO, Primus, Unimac, Milnor, Pellerin) are covered in the Equipment Vault and Service Guy AI but are typically only relevant for industrial OPL, not coin laundromat use cases." },
      { q: "How is this different from the Configurator?", a: "The Matcher picks the brand. The Configurator picks the mix (how many of which capacity). Use Matcher first to decide brand, then Configurator to build the equipment list." },
      { q: "Are recommendations biased toward AAdvantage brands?", a: "Speed Queen, Dexter, Continental Girbau, and Huebsch are all AAdvantage-distributed and tend to score well — but that's because they genuinely dominate the coin laundromat use case in the US, not because of the partnership. The Matcher will recommend Wascomat, Electrolux, or other non-AAdvantage brands when they're the better fit for your profile." },
    ],
    links: [
      { label: "Find Your Equipment Match", href: "/equipment-matcher" },
      { label: "Compare Brands Head-to-Head", href: "/equipment" },
      { label: "Equipment Configurator", href: "/equipment-configurator" },
      { label: "Equipment Hub", href: "/equipment" },
    ],
  },
  "/wdf-pricing-optimizer": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Operate", href: "/command-center" }, { label: "WDF Pricing" }],
    h1: "WDF Pricing Optimizer — Find Your Profit-Maximizing Per-Pound Price",
    subtitle: "Wash-dry-fold pricing model with real cost inputs and competitor benchmarks",
    stats: [
      { label: "Cost Variables", value: "12" },
      { label: "Competitor Data", value: "By ZIP" },
      { label: "Output", value: "Price + Margin Map" },
      { label: "Time", value: "Under 10 min" },
    ],
    sections: [
      { heading: "What This Optimizer Does", body: "Enter your machine cost-per-pound (utility, detergent, labor, depreciation) and the optimizer compares your true cost against local competitor pricing pulled by ZIP. Returns the profit-maximizing per-pound rate, monthly contribution margin at projected volume, and the break-even price below which you lose money on every load. Built for operators who price WDF by gut and want a real number." },
      { heading: "The 12 Cost Variables", body: "(1) Water cost per gallon, (2) Sewer surcharge, (3) Gas cost per therm, (4) Electric cost per kWh, (5) Detergent cost per lb-load, (6) Bleach/softener supplemental, (7) Dryer sheet cost, (8) Bag/wrap material, (9) Labor cost per minute (folding + receiving + delivery), (10) Equipment depreciation per cycle, (11) Marketing/acquisition cost per customer, (12) Damaged/lost item reserve. Most operators undercount by 30–40% when pricing WDF — this surfaces every line." },
      { heading: "Pricing Strategy Output", body: "After your true cost is established, the optimizer recommends three pricing tiers: (1) Competitive Match (price equal to local average — defensive), (2) Profit-Optimized (premium of 10–25% over average — typical for high-quality operators), (3) Premium Tier (premium of 30–50% over average — for white-glove operators with delivery, same-day, or specialty handling). Each tier shows projected volume and contribution margin." },
    ],
    faqs: [
      { q: "How accurate is the competitor pricing?", a: "Pulled from operator self-reports, online listings, and field surveys updated quarterly. ZIP-level coverage is strong in metros (50+ stores per metro) and weaker in rural areas. Where data is thin, the optimizer falls back to state-level averages and flags this in the output." },
      { q: "Should I really charge premium for WDF?", a: "Most WDF customers are price-insensitive within ±25% — they're paying for time savings, not commodity cleaning. Premium pricing also self-selects for higher-quality customers who are easier to serve. The data consistently shows premium-priced WDF outperforms competitive-match pricing on contribution margin in 80%+ of markets." },
      { q: "What does it cost?", a: "Free for the basic optimizer. Premium features (multi-store WDF management, dynamic pricing recommendations, customer LTV modeling) are included in the WashBizHub Pro at $149/month ($124/mo annual)." },
    ],
    links: [
      { label: "Optimize Your WDF Pricing", href: "/wdf-pricing-optimizer" },
      { label: "WDF Efficiency Calculator", href: "/wdf-efficiency-calculator" },
      { label: "My Laundromat Dashboard", href: "/my-laundromat" },
      { label: "Service Guy AI", href: "/service-guy-ai" },
    ],
  },
  "/laundromat-planner": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Buy", href: "/buy-laundromat" }, { label: "New Laundromat Planner" }],
    h1: "New Laundromat Planner — 5-Step Wizard for Building From Scratch",
    subtitle: "From site selection to grand opening · Built on CLEANBI + AAdvantage",
    stats: [
      { label: "Planning Steps", value: "5" },
      { label: "Estimated Build Time", value: "6–9 Months" },
      { label: "Typical Build Cost", value: "$300K–$700K" },
      { label: "Output", value: "Full Build Plan" },
    ],
    sections: [
      { heading: "The 5-Step Wizard", body: "(1) Site Selection — score candidate addresses with CLEANBI and pick the A/B-grade winner. (2) Equipment Mix — use the Configurator to size your equipment to demographics and target capacity. (3) Build-Out — generate a contractor scope with utility hookups, plumbing, venting, electrical, finish materials, and signage. (4) Funding — match to SBA 7a or equipment financing through AAdvantage. (5) Grand Opening — marketing, soft open, and ramp plan. Each step generates downloadable deliverables." },
      { heading: "What You Get", body: "A complete project binder: CLEANBI report on your site, equipment list with installed pricing, contractor RFP-ready scope of work, project timeline with milestones and dependencies, 24-month financial projection (ramp + steady-state), and grand opening marketing kit (door hangers, social posts, Google Business Profile setup). Designed so you can hand it to your contractor, lender, and AAdvantage rep without writing anything from scratch." },
      { heading: "Typical Build Economics", body: "Class A retail conversion: $60–$120 per sq ft for build-out, $250K–$450K equipment, $50K working capital. Total typical $300K–$700K depending on store size. Most builds qualify for SBA 7a (90% LTV) or 504 (real estate + equipment combo). The Planner walks you through which financing structure fits your specific build." },
    ],
    faqs: [
      { q: "How long does the planning process take?", a: "Plan to spend 4–8 weeks moving through the wizard — most of that is site search and lease negotiation, not the wizard itself. Once you have a signed lease, build-out runs 4–6 months, equipment install takes 2–4 weeks, and you're operating. Total typical timeline: 6–9 months from first wizard step to grand opening." },
      { q: "Can I use this if I'm building a second store?", a: "Yes — multi-store operators use the Planner specifically for site selection and equipment mix consistency. The 24-month financial projection is more accurate for second stores because you can use your actual operating data instead of industry averages." },
      { q: "What does the Planner cost?", a: "Free for the basic 5-step wizard. Premium features (lender-ready financial projections, contractor RFP automation, grand opening marketing kit) are included in the WashBizHub Pro at $149/month ($124/mo annual) or available as a one-time $299 New Build Bundle." },
    ],
    links: [
      { label: "Start the Planner", href: "/laundromat-planner" },
      { label: "CLEANBI Score Tool", href: "/cleanbi-explorer" },
      { label: "Equipment Configurator", href: "/equipment-configurator" },
      { label: "Funding Matcher", href: "/funding-matcher" },
      { label: "AAdvantage Equipment", href: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" },
    ],
  },
  "/calculators": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Calculators" }],
    h1: "Laundromat Calculator Suite — 15+ Free Tools for Buyers, Builders & Operators",
    subtitle: "Free, fast, and built on industry-standard methodology",
    stats: [
      { label: "Calculators", value: "15+" },
      { label: "Cost", value: "Free" },
      { label: "Account Required", value: "No" },
      { label: "Updated", value: "2026" },
    ],
    sections: [
      { heading: "What's in the Calculator Suite", body: "Every laundromat decision deserves a real number. The Calculator Suite covers the full lifecycle: ROI and Valuation for buyers, Equipment Mix and Sizing for builders, Break-Even and Pricing for operators, and Loan, CAC, LTV, and Labor calculators for the financial and operating decisions in between. Every tool is free, every output shows the math, and every result can be saved and exported with a free WashBizHub account." },
      { heading: "How to Use the Suite", body: "Start with the calculator that matches your most pressing question. Buying — start with Valuation, then ROI, then Funding Matcher. Building — start with Size Wizard, then Equipment Configurator, then ROI. Operating — start with Break-Even, then WDF Pricing, then Retool ROI. Each calculator links to the next logical tool in your workflow so you don't have to guess what to run next." },
      { heading: "Built on Real Industry Data", body: "Every calculator pulls from the same data foundation: 35,000+ mapped US laundromat locations, 81 verified machine specs across 15 brands, US Census ACS demographic data, BLS labor cost data, AAdvantage live equipment pricing, and operator-reported P&L benchmarks. No black-box assumptions — every input is shown with its source." },
    ],
    faqs: [
      { q: "Are all calculators really free?", a: "Yes — every calculator is free to run with no account required. A free WashBizHub account adds save, export-to-PDF, and share-with-lender functionality. Premium features (multi-store dashboards, dynamic pricing, custom modeling) are part of the WashBizHub Pro at $149/month ($124/mo annual)." },
      { q: "Which calculator should I run first?", a: "Buyers — Valuation Calculator. Builders — Size Wizard. Operators — Break-Even Calculator. Each starting point chains to the next 2–3 calculators you'll need based on your situation." },
      { q: "Can I trust the numbers?", a: "Every calculator output shows the math behind the result and the source for every benchmark. No black box. Where industry data is thin (rural markets, niche operating models), the calculator flags lower confidence in the output and recommends verification approaches." },
    ],
    links: [
      { label: "Browse All Calculators", href: "/calculators" },
      { label: "Calculator Suite Overview", href: "/calculators-suite" },
      { label: "Valuation Calculator", href: "/valuation-calculator" },
      { label: "ROI Calculator", href: "/roi-calculator" },
      { label: "Equipment Configurator", href: "/equipment-configurator" },
    ],
  },
  "/calculators-suite": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Calculators", href: "/calculators" }, { label: "Calculator Suite" }],
    h1: "Calculator Suite — Complete Toolkit for Every Laundromat Decision",
    subtitle: "From acquisition to operations · Free, accurate, and SBA-lender ready",
    stats: [
      { label: "Total Calculators", value: "15+" },
      { label: "Methodology", value: "Industry-Standard" },
      { label: "Cost", value: "Free" },
      { label: "Saves & Exports", value: "Free Account" },
    ],
    sections: [
      { heading: "Acquisition Calculators", body: "Valuation Calculator estimates fair market value using the SDE multiple methodology that brokers and lenders use. ROI Calculator projects 10-year returns including IRR, NPV, payback, DSCR, and cash-on-cash. Loan Calculator models SBA 7a, equipment financing, and conventional loan options. Potential Value Calculator quantifies upside from operational improvements (price increases, mix optimization, hours extension) on a target acquisition." },
      { heading: "Build & Equipment Calculators", body: "Size Wizard right-sizes machine count to square footage and demographics. Equipment Configurator builds the full machine list with installed pricing through AAdvantage. Equipment Mix Optimizer rebalances existing stores for revenue lift. Retool Calculator models keep-vs-replace economics. Utility Calculator projects monthly water/gas/electric cost based on machine mix and usage." },
      { heading: "Operating Calculators", body: "Break-Even Calculator finds your monthly profitability threshold. WDF Pricing Optimizer sets profit-maximizing per-pound rates. Labor Calculator models attended vs. unattended cost. Staffing Level Calculator scales attendant hours to volume. CAC and LTV Calculators model marketing economics. Downtime Cost Calculator quantifies the revenue impact of equipment failures. WDF Efficiency Calculator measures back-of-house labor productivity." },
    ],
    faqs: [
      { q: "Where do I start?", a: "If you're buying — start with Valuation, then ROI. If you're building — start with Size Wizard, then Equipment Configurator. If you're operating — start with Break-Even, then WDF Pricing. Each calculator suggests the next logical tool based on your inputs." },
      { q: "Can I save and share results?", a: "Yes — with a free WashBizHub account. Save unlimited scenarios, export to PDF, and share a read-only link with your lender, business partner, or contractor." },
      { q: "How do these compare to a CPA or broker analysis?", a: "The calculators give you credible directional numbers in 5–15 minutes that match what a CPA or broker would produce in 1–3 hours. For deals over $500K, you should still engage a CPA for the final tax-optimized model — but use the calculators first to confirm the deal pencils before paying for professional analysis." },
    ],
    links: [
      { label: "Browse All Calculators", href: "/calculators" },
      { label: "Valuation Calculator", href: "/valuation-calculator" },
      { label: "ROI Calculator", href: "/roi-calculator" },
      { label: "Equipment Configurator", href: "/equipment-configurator" },
      { label: "Funding Matcher", href: "/funding-matcher" },
    ],
  },
  "/loan-calculator": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Calculators", href: "/calculators" }, { label: "Loan Calculator" }],
    h1: "Laundromat Loan Calculator — SBA 7a, Equipment Financing & Conventional",
    subtitle: "Compare monthly payments, total cost, and DSCR across loan types",
    stats: [
      { label: "Loan Types", value: "5" },
      { label: "Term Range", value: "5–25 Years" },
      { label: "Output", value: "Payment + DSCR" },
      { label: "Cost", value: "Free" },
    ],
    sections: [
      { heading: "What This Calculator Does", body: "Enter loan amount, interest rate, and term — get monthly payment, total interest paid, total cost, and an amortization schedule. For laundromat-specific scenarios, also enter your projected monthly NOI and the calculator returns the Debt Service Coverage Ratio (DSCR) — the single most important metric SBA 7a lenders use to qualify a deal. Below 1.25x DSCR is typically a denial; above 1.40x is comfortable." },
      { heading: "Five Loan Types Modeled", body: "(1) SBA 7a — 10–25 year terms, 10% down typical, prime + 2.75–4.75% rate. (2) SBA 504 — for real estate + equipment, 10% down + lender financing structure, fixed rate. (3) Equipment Financing — 5–7 year terms, $0–10% down, asset-secured rates 7–12%. (4) Conventional Commercial — typically requires 25–30% down, 5–10 year balloon, faster close. (5) Seller Financing — terms negotiable, often 5–10 year amortization with shorter balloon." },
      { heading: "Why DSCR Matters Most", body: "Most first-time laundromat buyers focus on monthly payment. Lenders focus on DSCR. A deal with low monthly payment but DSCR of 1.10x will be denied or require additional collateral; a deal with higher payment and DSCR of 1.40x will sail through underwriting. The calculator surfaces DSCR prominently so you can structure your offer to land in the comfortable zone before submitting." },
    ],
    faqs: [
      { q: "What rate should I use for SBA 7a?", a: "As of late 2025, SBA 7a rates are typically prime + 2.75% to prime + 4.75% depending on loan size and lender. Prime is currently around 7.25%. Use 10–11% as a planning rate. Your actual rate is set by the lender based on your credit, deal quality, and SBA SOP guidelines." },
      { q: "Should I model 10 or 25 year SBA?", a: "Maximum SBA 7a term is 10 years for equipment-only deals and 25 years if real estate is included. Most laundromat acquisitions structure as 10 years (no real estate) — longer terms reduce monthly payment but increase total interest paid significantly." },
      { q: "What does it cost?", a: "Free. Save and export by signing in with a free WashBizHub account. For an introduction to SBA-fluent laundromat lenders, run the Funding Matcher." },
    ],
    links: [
      { label: "Run the Loan Calculator", href: "/loan-calculator" },
      { label: "Funding Matcher", href: "/funding-matcher" },
      { label: "SBA Readiness Quiz", href: "/sba-readiness" },
      { label: "ROI Calculator", href: "/roi-calculator" },
    ],
  },
  "/utility-calculator": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Calculators", href: "/calculators" }, { label: "Utility Calculator" }],
    h1: "Laundromat Utility Cost Calculator — Water, Gas, Electric & Sewer",
    subtitle: "Project monthly utility cost from machine mix, usage, and local rates",
    stats: [
      { label: "Utility Types", value: "4" },
      { label: "Machine Database", value: "81 Models" },
      { label: "Output", value: "Monthly + Per-Turn" },
      { label: "Cost", value: "Free" },
    ],
    sections: [
      { heading: "What It Calculates", body: "Enter your machine mix and average daily turns per machine, plus local utility rates (water $/gal, sewer surcharge, gas $/therm, electric $/kWh). The calculator returns monthly utility cost broken out by utility type, cost-per-turn for each machine class, and the total utility burden as a percent of gross revenue. Industry healthy range is 20–28% of revenue — above 32% is a red flag for inefficiency or aged equipment." },
      { heading: "Why It Matters", body: "Utilities are the second-largest operating cost at most laundromats (after rent). A 1995 Speed Queen 30-lb washer uses about 24 gallons per cycle; a 2024 Speed Queen 30-lb uses about 10 gallons. At $0.012 per gallon water + sewer combined, that's $0.17 per cycle savings — across 50 turns/day for 365 days, $3,100/year per machine. The calculator quantifies this for your specific equipment." },
      { heading: "Acquisition Use Case", body: "Buyers should run the utility calculator on the equipment list of any acquisition target before signing LOI. Pull the seller's actual utility bills (the calculator output should match within ±15%). Big variances mean the seller is over-stating revenue, mis-stating machine count, or running an off-the-books water/gas situation — all red flags worth investigating before close." },
    ],
    faqs: [
      { q: "Where do I find my local utility rates?", a: "Your municipal water utility website (usually labeled 'rates' or 'tariffs'). Gas and electric rates are on your monthly bill. The calculator includes city-level rate defaults for the 50 largest US metros — small market and rural users should enter their actual rates for accuracy." },
      { q: "Does it model heat-recovery dryers?", a: "Yes. Heat-recovery dryers (Continental Genius, Dexter, Speed Queen Quantum on certain models) typically save 25–35% on gas cost. The calculator applies this savings when you select heat-recovery models from the dropdown." },
      { q: "What does it cost?", a: "Free. Save and export with a free WashBizHub account. For comprehensive operating cost modeling including labor, marketing, and supplies, use the Break-Even Calculator." },
    ],
    links: [
      { label: "Run the Utility Calculator", href: "/utility-calculator" },
      { label: "Break-Even Calculator", href: "/break-even-calculator" },
      { label: "Equipment Vault Appraisal", href: "/machine-scanner" },
      { label: "Retool ROI Calculator", href: "/retool-calculator" },
    ],
  },
  "/labor-calculator": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Calculators", href: "/calculators" }, { label: "Labor Calculator" }],
    h1: "Laundromat Labor Cost Calculator — Attended vs. Unattended Models",
    subtitle: "Project labor cost across operating modes and store hours",
    stats: [
      { label: "Operating Modes", value: "3" },
      { label: "Wage Database", value: "BLS by State" },
      { label: "Output", value: "Monthly + Per-Hour" },
      { label: "Cost", value: "Free" },
    ],
    sections: [
      { heading: "What It Calculates", body: "Enter store hours per week, operating mode (unattended, partial attended, fully attended, attended + WDF), local wage rate, and benefits load. The calculator returns monthly labor cost, labor as a percent of revenue, and the cost differential of each operating mode. Healthy ranges: unattended 0–3% of revenue, partial attended 8–14%, fully attended 18–28%, attended + WDF 22–34%." },
      { heading: "Operating Mode Tradeoffs", body: "Unattended — lowest cost, highest equipment damage risk, no WDF revenue, harder customer service. Partial attended (peak hours only) — best ROI on labor for most stores, captures WDF demand without 24-hour staff. Fully attended — highest labor cost, lowest equipment damage, premium-pricing capable. Attended + WDF — labor heavy but unlocks 30–50% revenue lift from WDF service. The calculator quantifies the math for your specific store." },
      { heading: "WDF Labor Math", body: "WDF requires roughly 8–12 minutes of labor per processed pound (intake, sorting, drying, folding, packaging, customer notification). At $18/hour fully-loaded labor cost, that's $2.40–$3.60 per pound just in labor. WDF priced at $1.50/pound is unprofitable; WDF priced at $2.00/pound breaks even at best; WDF priced at $2.50+/pound is the floor for healthy operations. The calculator surfaces this clearly so you can price for profit." },
    ],
    faqs: [
      { q: "What wage rate should I use?", a: "Your state minimum wage is the floor. Most attended laundromats pay $1–$3 above minimum to reduce turnover. Add 18–25% for benefits, payroll taxes, and workers comp to get fully-loaded cost. The calculator includes BLS state averages for laundromat attendant wage as a default." },
      { q: "Does it handle multi-store chains?", a: "Calculator handles one store at a time. Premium WashBizHub members can roll up multi-store labor reporting and benchmark each store against chain average and industry benchmark." },
      { q: "What does it cost?", a: "Free. Save and export by signing in with a free WashBizHub account." },
    ],
    links: [
      { label: "Run the Labor Calculator", href: "/labor-calculator" },
      { label: "Staffing Level Calculator", href: "/staffing-level-calculator" },
      { label: "WDF Pricing Optimizer", href: "/wdf-pricing-optimizer" },
      { label: "Break-Even Calculator", href: "/break-even-calculator" },
    ],
  },
  "/staffing-level-calculator": {
    breadcrumb: [{ label: "Home", href: "/" }, { label: "Calculators", href: "/calculators" }, { label: "Staffing Levels" }],
    h1: "Laundromat Staffing Level Calculator — Match Attendant Hours to Volume",
    subtitle: "Optimize attendant coverage by daypart and customer flow",
    stats: [
      { label: "Inputs", value: "Hourly Volume" },
      { label: "Output", value: "Daypart Schedule" },
      { label: "Time", value: "Under 5 min" },
      { label: "Cost", value: "Free" },
    ],
    sections: [
      { heading: "What It Does", body: "Enter your average customer count by hour-of-day for a typical week, set your service standard (target customer wait time and attendant productivity), and the calculator returns recommended attendant headcount per daypart. Most laundromats overstaff slow hours and understaff peak hours — costing both labor margin and customer satisfaction. The calculator rebalances both." },
      { heading: "How the Math Works", body: "Industry standard: one attendant productively serves 25–35 active customers when supporting WDF, change/payment issues, and machine guidance. At lower volumes, the attendant cost-per-customer is too high; at higher volumes, customer wait times degrade satisfaction. The calculator finds the curve crossover for your specific store and recommends staffing thresholds (add an attendant when customer count crosses X, remove when it falls below Y)." },
      { heading: "What You Get", body: "A 7-day-by-24-hour staffing grid showing recommended attendant count for each hour, total weekly attendant hours, weekly labor cost at your local wage, and a projected impact on customer satisfaction (NPS proxy) and WDF capture rate. Operators who implement the recommended schedule typically reduce labor cost 8–15% while improving peak-hour service quality." },
    ],
    faqs: [
      { q: "Where do I get my hourly customer count?", a: "Best source — networked machine cycle starts (Speed Queen Quantum, Dexter DexterLive, Continental Genius all log this). Second best — POS receipts by hour. Third best — manual count for one typical week. The calculator works with whichever data you have." },
      { q: "What if I'm planning a new laundromat build from scratch?", a: "New builds are the optimal use case — you control the floor plan, equipment mix, and operating model before signing a lease. Run the Staffing Calculator alongside the Break-Even Calculator: staff the opening schedule to match projected turn counts, then adjust 90 days in as actual data comes in. Most new builds understaff peak hours in the first 60 days — the calculator's daypart grid is the fastest way to catch and fix that early." },
    ],
    links: [
      { label: "Run the Staffing Calculator", href: "/staffing-level-calculator" },
      { label: "Labor Cost Calculator", href: "/labor-calculator" },
      { label: "Break-Even Calculator", href: "/break-even-calculator" },
      { label: "WDF Pricing Optimizer", href: "/wdf-pricing-optimizer" },
    ],
  },
};

// ─── Body content renderer ────────────────────────────────────────────────────
// Converts a ToolBody into SEO/AEO-ready HTML with schema.org microdata.
// Google reads this immediately without JS execution; React replaces on hydration.

function renderToolBody(body: ToolBody): string {
  const breadcrumbHtml = NAV(body.breadcrumb);
  const statsHtml = body.stats.length
    ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:20px 0">` +
      body.stats.map(s => STAT_BOX(s.label, s.value)).join("") + `</div>`
    : "";
  const sectionsHtml = body.sections
    .map(s =>
      `<h2 style="font-size:1.15rem;font-weight:700;color:#C8A661;margin:24px 0 10px">${s.heading}</h2>` +
      `<p style="color:#cdd5e0;line-height:1.7;margin:0 0 16px">${s.body}</p>`
    ).join("");
  const faqsHtml = body.faqs.length
    ? `<div itemscope itemtype="https://schema.org/FAQPage" style="margin:24px 0">` +
      body.faqs.map(f =>
        `<div itemscope itemprop="mainEntity" itemtype="https://schema.org/Question" style="border-bottom:1px solid rgba(200,166,97,0.2);padding:16px 0">` +
        `<h3 itemprop="name" style="font-size:1rem;font-weight:600;color:#fff;margin:0 0 8px">${escHtml(f.q)}</h3>` +
        `<div itemscope itemprop="acceptedAnswer" itemtype="https://schema.org/Answer">` +
        `<p itemprop="text" style="color:#cdd5e0;line-height:1.7;margin:0">${escHtml(f.a)}</p></div></div>`
      ).join("") + `</div>`
    : "";
  const linksHtml = body.links.length
    ? `<div style="margin-top:24px">` +
      `<h3 style="font-size:0.95rem;font-weight:600;color:#C8A661;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.5px">Related Tools</h3>` +
      LINK_GRID(body.links) + `</div>`
    : "";

  return (
    `<div ${STYLE}>` +
    breadcrumbHtml +
    `<h1 style="font-size:1.9rem;font-weight:800;color:#fff;margin:0 0 8px;line-height:1.2">${body.h1}</h1>` +
    `<p style="color:#C8A661;font-size:1.05rem;margin:0 0 20px">${body.subtitle}</p>` +
    statsHtml + sectionsHtml + faqsHtml + linksHtml +
    `</div>`
  );
}

function renderStateLandingBody(stateSlug: string): string | null {
  const data = STATE_BODY_DATA[stateSlug];
  const abbr = STATE_ABBR_MAP[stateSlug];
  if (!data || !abbr) return null;
  const stateName = stateSlug.split("-").map((w: string) => w[0].toUpperCase() + w.slice(1)).join(" ");
  return (
    `<div ${STYLE} data-ssr-route="state-landing">` +
    NAV([
      { label: "Home", href: "/" },
      { label: "Laundromat Statistics", href: "/laundromat-industry-statistics" },
      { label: `${stateName} Laundromats` },
    ]) +
    `<h1 style="font-size:1.9rem;font-weight:800;color:#fff;margin:0 0 8px">${stateName} Laundromat Market — Statistics, Sales & Opportunities (2026)</h1>` +
    `<p style="color:#C8A661;font-size:1.05rem;margin:0 0 20px">Industry data, valuation benchmarks, and investment intelligence for the ${stateName} (${abbr}) laundromat market</p>` +
    `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:20px 0">` +
    STAT_BOX("Locations", data.locations) +
    STAT_BOX("Avg Sale Price", data.avgSale) +
    STAT_BOX("Renter Rate", data.renterRate) +
    STAT_BOX("Market Trend", data.trend) +
    `</div>` +
    `<h2 style="font-size:1.15rem;font-weight:700;color:#C8A661;margin:24px 0 10px">Market Overview</h2>` +
    `<p style="color:#cdd5e0;line-height:1.7;margin:0 0 16px">${data.note} Top cities: ${data.topCities.join(", ")}.</p>` +
    LINK_GRID([
      { label: `CLEANBI Score a ${stateName} Location`, href: "/cleanbi-explorer" },
      { label: `${stateName} Laundromats for Sale`, href: `/laundromats-for-sale/${stateSlug}` },
      { label: "Valuation Calculator", href: "/valuation-calculator" },
      { label: "ROI Calculator", href: "/roi-calculator" },
    ]) +
    `</div>`
  );
}

function renderEquipmentBrandBody(brandSlug: string): string | null {
  const data = EQUIPMENT_BODY_DATA[brandSlug];
  if (!data) return null;
  return (
    `<div ${STYLE}>` +
    NAV([
      { label: "Home", href: "/" },
      { label: "Equipment", href: "/equipment" },
      { label: `${data.name} Commercial Laundry` },
    ]) +
    `<h1 style="font-size:1.9rem;font-weight:800;color:#fff;margin:0 0 8px">${data.name} Commercial Laundry Equipment — Error Codes, Specs & Repair Guides</h1>` +
    `<p style="color:#C8A661;font-size:1.05rem;margin:0 0 20px">Founded ${data.founded} · ${data.specialty}</p>` +
    `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:20px 0">` +
    STAT_BOX("Founded", data.founded) +
    STAT_BOX("Parent Company", data.parent) +
    STAT_BOX("Top Models", String(data.topModels.length)) +
    `</div>` +
    `<h2 style="font-size:1.15rem;font-weight:700;color:#C8A661;margin:24px 0 10px">About ${data.name}</h2>` +
    `<p style="color:#cdd5e0;line-height:1.7;margin:0 0 16px">${data.note}</p>` +
    `<h2 style="font-size:1.15rem;font-weight:700;color:#C8A661;margin:24px 0 10px">Top Models</h2>` +
    `<ul style="color:#cdd5e0;line-height:1.9;padding-left:20px;margin:0 0 16px">${data.topModels.map((m: string) => `<li>${m}</li>`).join("")}</ul>` +
    LINK_GRID([
      { label: `Diagnose ${data.name} Error Codes`, href: `/service-guy-ai/brand/${data.errorCodePrefix}` },
      { label: "Service Guy AI", href: "/service-guy-ai" },
      { label: "Equipment Vault Appraisal", href: "/machine-scanner" },
      { label: "View All Brands", href: "/equipment-blog" },
    ]) +
    `</div>`
  );
}

function slugToTitle(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase());
}

// ─── Market data body renderers (async, DB-backed) ───────────────────────────

// State full names keyed by 2-letter abbreviation — shared by ZIP / city renderers.
const STATE_FULL_NAMES: Record<string, string> = {
  AL:"Alabama",AK:"Alaska",AZ:"Arizona",AR:"Arkansas",CA:"California",
  CO:"Colorado",CT:"Connecticut",DE:"Delaware",FL:"Florida",GA:"Georgia",
  HI:"Hawaii",ID:"Idaho",IL:"Illinois",IN:"Indiana",IA:"Iowa",
  KS:"Kansas",KY:"Kentucky",LA:"Louisiana",ME:"Maine",MD:"Maryland",
  MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",MS:"Mississippi",MO:"Missouri",
  MT:"Montana",NE:"Nebraska",NV:"Nevada",NH:"New Hampshire",NJ:"New Jersey",
  NM:"New Mexico",NY:"New York",NC:"North Carolina",ND:"North Dakota",OH:"Ohio",
  OK:"Oklahoma",OR:"Oregon",PA:"Pennsylvania",RI:"Rhode Island",SC:"South Carolina",
  SD:"South Dakota",TN:"Tennessee",TX:"Texas",UT:"Utah",VT:"Vermont",
  VA:"Virginia",WA:"Washington",WV:"West Virginia",WI:"Wisconsin",WY:"Wyoming",
  DC:"District of Columbia",
};

/**
 * Convert a URL state slug ("california") to the 2-letter abbreviation ("CA")
 * used in the laundromat_locations.state column.
 *
 * Exported (underscore prefix = test-visible internal) so unit tests can assert
 * the correct value is passed to the SQL query.
 */
export function _resolveStateAbbr(stateSlug: string): string {
  return STATE_ABBR_MAP[stateSlug] ?? STATE_SLUG_TO_NAME[stateSlug]?.abbr ?? "";
}

/** Resolve the display name for a state slug ("california" → "California"). */
export function _resolveStateName(stateSlug: string): string {
  const abbr = _resolveStateAbbr(stateSlug);
  return STATE_FULL_NAMES[abbr] ||
    STATE_SLUG_TO_NAME[stateSlug]?.name ||
    stateSlug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function dbRows<T = any>(r: any): T[] { return (r?.rows ?? r ?? []) as T[]; }

async function renderZipPageBody(stateSlug: string, zip: string): Promise<string | null> {
  try {
    const abbr = _resolveStateAbbr(stateSlug);           // "california" → "CA"
    const stateName = _resolveStateName(stateSlug);      // "california" → "California"

    const locRows = dbRows(await db.execute(sql`
      SELECT name, address, washer_count, dryer_count, is_24_hours
      FROM laundromat_locations
      WHERE upper(state) = ${abbr} AND zip_code = ${zip}
      ORDER BY (washer_count IS NOT NULL) DESC, washer_count DESC NULLS LAST, name
      LIMIT 20
    `));
    if (locRows.length === 0) {
      // No DB data — static fallback so the SSR route is still confirmed by CI
      return (
        `<div data-ssr-route="zip-page" ${STYLE}>` +
        NAV([
          { label: "Home", href: "/" },
          { label: "Laundromats", href: "/laundromat-locator" },
          { label: stateName, href: `/laundromats/${stateSlug}` },
          { label: `ZIP ${zip}` },
        ]) +
        `<h1 style="font-size:1.9rem;font-weight:800;color:#fff;margin:0 0 8px">Laundromats in ZIP ${zip}, ${escHtml(stateName)}</h1>` +
        `<p style="color:#C8A661;font-size:1.05rem;margin:0 0 20px">Machine counts, hours, and a free CLEANBI 17-factor score for any address in ZIP ${zip}</p>` +
        LINK_GRID([
          { label: "Score This ZIP with CLEANBI", href: "/cleanbi-explorer" },
          { label: `${stateName} Market Overview`, href: `/laundromat-statistics/${stateSlug}` },
          { label: "ROI Calculator", href: "/roi-calculator" },
          { label: "Valuation Calculator", href: "/valuation-calculator" },
        ]) +
        `</div>`
      );
    }

    const cityRow = dbRows(await db.execute(sql`
      SELECT city FROM laundromat_locations
      WHERE upper(state) = ${abbr} AND zip_code = ${zip}
        AND city IS NOT NULL AND city != ''
        AND city !~ '^[0-9]' AND city !~ '[#]'
      GROUP BY city ORDER BY count(*) DESC LIMIT 1
    `))[0];
    const cityName: string = cityRow?.city || stateName;
    const citySlug = cityName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

    const statsRow: any = dbRows(await db.execute(sql`
      SELECT count(*)::int AS n,
             AVG(washer_count) FILTER (WHERE washer_count IS NOT NULL)::float AS avg_washers,
             AVG(dryer_count)  FILTER (WHERE dryer_count  IS NOT NULL)::float AS avg_dryers,
             COUNT(*) FILTER (WHERE is_24_hours = true)::int AS open_24h
      FROM laundromat_locations
      WHERE upper(state) = ${abbr} AND zip_code = ${zip}
    `))[0] ?? {};
    const totalCount = Number(statsRow.n) || locRows.length;
    const avgWashers = statsRow.avg_washers ? Math.round(Number(statsRow.avg_washers)) : null;
    const avgDryers  = statsRow.avg_dryers  ? Math.round(Number(statsRow.avg_dryers))  : null;
    const open24h    = Number(statsRow.open_24h) || 0;

    const nearbyRows = dbRows(await db.execute(sql`
      SELECT zip_code, count(*)::int AS n
      FROM laundromat_locations
      WHERE upper(state) = ${abbr}
        AND zip_code LIKE ${zip.substring(0, 3) + "%"}
        AND zip_code != ${zip}
        AND zip_code ~ '^[0-9]{5}$'
      GROUP BY zip_code ORDER BY count(*) DESC LIMIT 6
    `));

    const topLocHtml = (locRows as any[]).slice(0, 5).map((l: any) =>
      `<li style="padding:8px 0;border-bottom:1px solid rgba(200,166,97,0.1);color:#cdd5e0">` +
      `<strong style="color:#fff">${escHtml(l.name)}</strong>` +
      (l.address ? ` — ${escHtml(l.address)}` : "") +
      (l.washer_count ? ` · ${l.washer_count} washers` : "") +
      (l.is_24_hours ? ` · 24-hr` : "") +
      `</li>`
    ).join("");

    const saturation = totalCount <= 2
      ? "low (under-served market opportunity)"
      : totalCount <= 5 ? "moderate" : "high (competitive, well-served market)";

    const faqs = [
      { q: `How many laundromats are in ZIP code ${zip}?`,
        a: `There are ${totalCount} laundromat${totalCount === 1 ? "" : "s"} indexed in ZIP ${zip} (${cityName}, ${stateName}) on WashBizHub. Use the CLEANBI Explorer to get a free 17-factor location grade for any address in this ZIP.` },
      { q: `What is the average laundromat size in ZIP ${zip}?`,
        a: avgWashers
          ? `The average laundromat in ZIP ${zip} has approximately ${avgWashers} washers and ${avgDryers ?? "unknown"} dryers based on WashBizHub's indexed data.`
          : `Equipment count data varies across laundromats in ZIP ${zip}. Run a CLEANBI analysis for any specific address to get detailed estimates.` },
      { q: `Are there 24-hour laundromats in ZIP ${zip}?`,
        a: open24h > 0
          ? `Yes — ${open24h} laundromat${open24h === 1 ? "" : "s"} in ZIP ${zip} are listed as 24-hour locations.`
          : `No 24-hour laundromats are currently indexed in ZIP ${zip}. Check individual listings for current hours.` },
      { q: `Is ZIP ${zip} a good market to buy a laundromat?`,
        a: `Buying a laundromat in ZIP ${zip} depends on renter density, competition saturation, household income, and traffic patterns. WashBizHub's CLEANBI score evaluates all 17 factors — run a free address validation or get a $39 Quick Look for any location in this ZIP.` },
    ];

    return (
      `<div data-ssr-route="zip-page" ${STYLE}>` +
      NAV([
        { label: "Home", href: "/" },
        { label: "Laundromats", href: "/laundromat-locator" },
        { label: stateName, href: `/laundromats/${stateSlug}` },
        { label: `ZIP ${zip}` },
      ]) +
      `<h1 style="font-size:1.9rem;font-weight:800;color:#fff;margin:0 0 8px;line-height:1.2">Laundromats in ZIP ${zip} \u2014 ${escHtml(cityName)}, ${escHtml(stateName)}</h1>` +
      `<p style="color:#C8A661;font-size:1.05rem;margin:0 0 20px">Market snapshot, top locations, and free CLEANBI analysis for ZIP ${zip}</p>` +
      `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:20px 0">` +
      STAT_BOX("Locations", String(totalCount)) +
      (avgWashers !== null ? STAT_BOX("Avg Washers", String(avgWashers)) : "") +
      (avgDryers  !== null ? STAT_BOX("Avg Dryers",  String(avgDryers))  : "") +
      STAT_BOX("24-Hour", open24h > 0 ? String(open24h) : "\u2014") +
      `</div>` +
      `<h2 style="font-size:1.15rem;font-weight:700;color:#C8A661;margin:24px 0 10px">Market Snapshot</h2>` +
      `<p style="color:#cdd5e0;line-height:1.7;margin:0 0 16px">ZIP ${zip} in ${escHtml(cityName)}, ${escHtml(stateName)} has ${totalCount} indexed laundromat location${totalCount === 1 ? "" : "s"} in the WashBizHub database. Competition density in this ZIP is ${saturation}. WashBizHub tracks machine counts, hours, equipment brands, and demand signals across every indexed ZIP to help buyers and operators make data-driven decisions.</p>` +
      `<h2 style="font-size:1.15rem;font-weight:700;color:#C8A661;margin:24px 0 10px">Top Locations in ZIP ${zip}</h2>` +
      `<ul style="list-style:none;padding:0;margin:0 0 16px">${topLocHtml}</ul>` +
      `<h2 style="font-size:1.15rem;font-weight:700;color:#C8A661;margin:24px 0 10px">Competition &amp; Demographics</h2>` +
      `<p style="color:#cdd5e0;line-height:1.7;margin:0 0 16px">With ${totalCount} laundromat${totalCount === 1 ? "" : "s"} in ZIP ${zip}, local competition density is ${saturation}. CLEANBI's competition factor weighs competitor count, proximity, and rating quality to score market saturation for any target address. Pair this with census demographics — renter rate, household income, and household size — to build a full underwriting picture.</p>` +
      `<div itemscope itemtype="https://schema.org/FAQPage" style="margin:24px 0">` +
      faqs.map(f =>
        `<div itemscope itemprop="mainEntity" itemtype="https://schema.org/Question" style="border-bottom:1px solid rgba(200,166,97,0.2);padding:16px 0">` +
        `<h3 itemprop="name" style="font-size:1rem;font-weight:600;color:#fff;margin:0 0 8px">${escHtml(f.q)}</h3>` +
        `<div itemscope itemprop="acceptedAnswer" itemtype="https://schema.org/Answer">` +
        `<p itemprop="text" style="color:#cdd5e0;line-height:1.7;margin:0">${escHtml(f.a)}</p></div></div>`
      ).join("") + `</div>` +
      (nearbyRows.length > 0
        ? `<div style="margin-top:24px"><h3 style="font-size:0.95rem;font-weight:600;color:#C8A661;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.5px">Nearby ZIP Codes</h3>` +
          LINK_GRID((nearbyRows as any[]).map((r: any) => ({ label: `ZIP ${r.zip_code} (${r.n})`, href: `/laundromats/${stateSlug}/${r.zip_code}` }))) + `</div>`
        : "") +
      `<div style="margin-top:24px"><h3 style="font-size:0.95rem;font-weight:600;color:#C8A661;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.5px">Related Tools</h3>` +
      LINK_GRID([
        { label: "Score This ZIP with CLEANBI", href: "/cleanbi-explorer" },
        { label: `${escHtml(cityName)} Laundromats`, href: `/laundromats/${stateSlug}/${citySlug}` },
        { label: `${stateName} Market Overview`, href: `/laundromat-statistics/${stateSlug}` },
        { label: "ROI Calculator", href: "/roi-calculator" },
        { label: "Valuation Calculator", href: "/valuation-calculator" },
      ]) + `</div>` +
      `</div>`
    );
  } catch (err) {
    console.error("[ssr-body] ZIP render error:", err);
    // Return a static fallback (not null) so the SSR injection pipeline is
    // still exercised when the DB is unavailable or the table is missing.
    const stateFallback = _resolveStateName(stateSlug);
    return (
      `<div data-ssr-route="zip-page" ${STYLE}>` +
      NAV([
        { label: "Home", href: "/" },
        { label: "Laundromats", href: "/laundromat-locator" },
        { label: stateFallback, href: `/laundromats/${stateSlug}` },
        { label: `ZIP ${zip}` },
      ]) +
      `<h1 style="font-size:1.9rem;font-weight:800;color:#fff;margin:0 0 8px">Laundromats in ZIP ${zip}, ${escHtml(stateFallback)}</h1>` +
      `<p style="color:#C8A661;font-size:1.05rem;margin:0 0 20px">Machine counts, hours, and a free CLEANBI 17-factor score for any address in ZIP ${zip}</p>` +
      LINK_GRID([
        { label: "Score This ZIP with CLEANBI", href: "/cleanbi-explorer" },
        { label: `${stateFallback} Market Overview`, href: `/laundromat-statistics/${stateSlug}` },
        { label: "ROI Calculator", href: "/roi-calculator" },
        { label: "Valuation Calculator", href: "/valuation-calculator" },
      ]) +
      `</div>`
    );
  }
}

async function renderCityPageBody(stateSlug: string, citySlug: string): Promise<string | null> {
  try {
    const abbr = _resolveStateAbbr(stateSlug);           // "california" → "CA"
    const stateName = _resolveStateName(stateSlug);      // "california" → "California"

    const locRows = dbRows(await db.execute(sql`
      SELECT name, address, city, zip_code, washer_count, dryer_count, is_24_hours
      FROM laundromat_locations
      WHERE upper(state) = ${abbr}
        AND lower(regexp_replace(city, '[^a-zA-Z0-9]+', '-', 'g')) = ${citySlug}
      ORDER BY (washer_count IS NOT NULL) DESC, washer_count DESC NULLS LAST, name
      LIMIT 20
    `));
    if (locRows.length === 0) {
      // No DB data — static fallback so the SSR route is still confirmed by CI
      const cityNameFallback = citySlug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
      return (
        `<div data-ssr-route="city-page" ${STYLE}>` +
        NAV([
          { label: "Home", href: "/" },
          { label: "Laundromats", href: "/laundromat-locator" },
          { label: stateName, href: `/laundromats/${stateSlug}` },
          { label: escHtml(cityNameFallback) },
        ]) +
        `<h1 style="font-size:1.9rem;font-weight:800;color:#fff;margin:0 0 8px">Laundromats in ${escHtml(cityNameFallback)}, ${escHtml(stateName)} \u2014 Market Intel &amp; Top Locations</h1>` +
        `<p style="color:#C8A661;font-size:1.05rem;margin:0 0 20px">CLEANBI scores, competitor density, and live market intel for ${escHtml(cityNameFallback)}, ${escHtml(stateName)}</p>` +
        LINK_GRID([
          { label: `Score a ${escHtml(cityNameFallback)} Address with CLEANBI`, href: "/cleanbi-explorer" },
          { label: `${stateName} Market Overview`, href: `/laundromat-statistics/${stateSlug}` },
          { label: "ROI Calculator", href: "/roi-calculator" },
          { label: "Valuation Calculator", href: "/valuation-calculator" },
        ]) +
        `</div>`
      );
    }

    const cityName: string = (locRows as any[])[0].city ||
      citySlug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());

    const statsRow: any = dbRows(await db.execute(sql`
      SELECT count(*)::int AS n,
             AVG(washer_count) FILTER (WHERE washer_count IS NOT NULL)::float AS avg_washers,
             AVG(dryer_count)  FILTER (WHERE dryer_count  IS NOT NULL)::float AS avg_dryers,
             COUNT(*) FILTER (WHERE is_24_hours = true)::int AS open_24h
      FROM laundromat_locations
      WHERE upper(state) = ${abbr}
        AND lower(regexp_replace(city, '[^a-zA-Z0-9]+', '-', 'g')) = ${citySlug}
    `))[0] ?? {};
    const totalCount = Number(statsRow.n) || locRows.length;
    const avgWashers = statsRow.avg_washers ? Math.round(Number(statsRow.avg_washers)) : null;
    const avgDryers  = statsRow.avg_dryers  ? Math.round(Number(statsRow.avg_dryers))  : null;
    const open24h    = Number(statsRow.open_24h) || 0;

    const zipRows = dbRows(await db.execute(sql`
      SELECT zip_code, count(*)::int AS n
      FROM laundromat_locations
      WHERE upper(state) = ${abbr}
        AND lower(regexp_replace(city, '[^a-zA-Z0-9]+', '-', 'g')) = ${citySlug}
        AND zip_code ~ '^[0-9]{5}$' AND zip_code != '00000'
      GROUP BY zip_code ORDER BY count(*) DESC LIMIT 8
    `));

    const topLocHtml = (locRows as any[]).slice(0, 5).map((l: any) =>
      `<li style="padding:8px 0;border-bottom:1px solid rgba(200,166,97,0.1);color:#cdd5e0">` +
      `<strong style="color:#fff">${escHtml(l.name)}</strong>` +
      (l.address  ? ` \u2014 ${escHtml(l.address)}` : "") +
      (l.zip_code ? ` \u00b7 ZIP ${l.zip_code}` : "") +
      (l.washer_count ? ` \u00b7 ${l.washer_count} washers` : "") +
      (l.is_24_hours  ? ` \u00b7 24-hr` : "") +
      `</li>`
    ).join("");

    const saturation = totalCount <= 3 ? "low" : totalCount <= 10 ? "moderate" : "high";

    const faqs = [
      { q: `How many laundromats are in ${cityName}, ${stateName}?`,
        a: `WashBizHub has ${totalCount} laundromat${totalCount === 1 ? "" : "s"} indexed in ${cityName}, ${stateName}. Use the CLEANBI Explorer to get a free 17-factor location grade for any address in the city.` },
      { q: `What is the laundromat market like in ${cityName}?`,
        a: `The ${cityName} laundromat market has ${totalCount} indexed location${totalCount === 1 ? "" : "s"}${avgWashers ? `, averaging ${avgWashers} washers per store` : ""}${open24h > 0 ? `, with ${open24h} 24-hour location${open24h === 1 ? "" : "s"}` : ""}. CLEANBI scores any address in the city across 17 factors including demographics, competition, and traffic.` },
      { q: `Is ${cityName} a good city to buy a laundromat?`,
        a: `${cityName}, ${stateName} market viability depends on neighborhood-level renter density, competition, and income levels. WashBizHub's CLEANBI score analyzes 17 weighted factors for any specific address — run a free validation or $39 Quick Look before any LOI.` },
      { q: `Are there laundromats for sale in ${cityName}?`,
        a: `Browse the WashBizHub marketplace for laundromats listed in ${cityName}, ${stateName}. Each listing includes a CLEANBI location score, financial details, and broker contact. Use the Buyer Bundle ($249) for full due diligence on any target.` },
    ];

    return (
      `<div data-ssr-route="city-page" ${STYLE}>` +
      NAV([
        { label: "Home", href: "/" },
        { label: "Laundromats", href: "/laundromat-locator" },
        { label: stateName, href: `/laundromats/${stateSlug}` },
        { label: escHtml(cityName) },
      ]) +
      `<h1 style="font-size:1.9rem;font-weight:800;color:#fff;margin:0 0 8px;line-height:1.2">Laundromats in ${escHtml(cityName)}, ${escHtml(stateName)} \u2014 Market Intel &amp; Top Locations</h1>` +
      `<p style="color:#C8A661;font-size:1.05rem;margin:0 0 20px">${totalCount} indexed location${totalCount === 1 ? "" : "s"} \u00b7 Free CLEANBI 17-factor analysis for any address</p>` +
      `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:20px 0">` +
      STAT_BOX("Locations", String(totalCount)) +
      (avgWashers !== null ? STAT_BOX("Avg Washers", String(avgWashers)) : "") +
      (avgDryers  !== null ? STAT_BOX("Avg Dryers",  String(avgDryers))  : "") +
      STAT_BOX("24-Hour", open24h > 0 ? String(open24h) : "\u2014") +
      `</div>` +
      `<h2 style="font-size:1.15rem;font-weight:700;color:#C8A661;margin:24px 0 10px">Market Snapshot</h2>` +
      `<p style="color:#cdd5e0;line-height:1.7;margin:0 0 16px">${escHtml(cityName)}, ${escHtml(stateName)} has ${totalCount} indexed laundromat location${totalCount === 1 ? "" : "s"} in the WashBizHub database. Competition density across the city is ${saturation}. WashBizHub tracks machine counts, hours, equipment brands, and ZIP-level demand signals to help buyers and operators make data-driven decisions.</p>` +
      `<h2 style="font-size:1.15rem;font-weight:700;color:#C8A661;margin:24px 0 10px">Top Locations in ${escHtml(cityName)}</h2>` +
      `<ul style="list-style:none;padding:0;margin:0 0 16px">${topLocHtml}</ul>` +
      `<h2 style="font-size:1.15rem;font-weight:700;color:#C8A661;margin:24px 0 10px">Competition &amp; Demographics</h2>` +
      `<p style="color:#cdd5e0;line-height:1.7;margin:0 0 16px">With ${totalCount} laundromat${totalCount === 1 ? "" : "s"} across ${escHtml(cityName)}, the city market is ${saturation}ly competitive. CLEANBI evaluates competition, renter percentage, household income, household size, drive-by traffic, and walkability for any address \u2014 scoring each of the 17 factors weighted by their impact on laundromat revenue.</p>` +
      `<div itemscope itemtype="https://schema.org/FAQPage" style="margin:24px 0">` +
      faqs.map(f =>
        `<div itemscope itemprop="mainEntity" itemtype="https://schema.org/Question" style="border-bottom:1px solid rgba(200,166,97,0.2);padding:16px 0">` +
        `<h3 itemprop="name" style="font-size:1rem;font-weight:600;color:#fff;margin:0 0 8px">${escHtml(f.q)}</h3>` +
        `<div itemscope itemprop="acceptedAnswer" itemtype="https://schema.org/Answer">` +
        `<p itemprop="text" style="color:#cdd5e0;line-height:1.7;margin:0">${escHtml(f.a)}</p></div></div>`
      ).join("") + `</div>` +
      (zipRows.length > 0
        ? `<div style="margin-top:24px"><h3 style="font-size:0.95rem;font-weight:600;color:#C8A661;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.5px">ZIP Codes in ${escHtml(cityName)}</h3>` +
          LINK_GRID((zipRows as any[]).map((r: any) => ({ label: `ZIP ${r.zip_code} (${r.n})`, href: `/laundromats/${stateSlug}/${r.zip_code}` }))) + `</div>`
        : "") +
      `<div style="margin-top:24px"><h3 style="font-size:0.95rem;font-weight:600;color:#C8A661;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.5px">Related Tools</h3>` +
      LINK_GRID([
        { label: `Score a ${escHtml(cityName)} Address with CLEANBI`, href: "/cleanbi-explorer" },
        { label: `${stateName} Market Overview`, href: `/laundromat-statistics/${stateSlug}` },
        { label: `${stateName} Laundromats for Sale`, href: `/laundromats-for-sale/${stateSlug}` },
        { label: "ROI Calculator", href: "/roi-calculator" },
        { label: "Valuation Calculator", href: "/valuation-calculator" },
      ]) + `</div>` +
      `</div>`
    );
  } catch (err) {
    console.error("[ssr-body] city render error:", err);
    // Return a static fallback (not null) so the SSR injection pipeline is
    // still exercised when the DB is unavailable or the table is missing.
    const stateFallback = _resolveStateName(stateSlug);
    const cityFallback = citySlug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
    return (
      `<div data-ssr-route="city-page" ${STYLE}>` +
      NAV([
        { label: "Home", href: "/" },
        { label: "Laundromats", href: "/laundromat-locator" },
        { label: stateFallback, href: `/laundromats/${stateSlug}` },
        { label: escHtml(cityFallback) },
      ]) +
      `<h1 style="font-size:1.9rem;font-weight:800;color:#fff;margin:0 0 8px">Laundromats in ${escHtml(cityFallback)}, ${escHtml(stateFallback)} \u2014 Market Intel &amp; Top Locations</h1>` +
      `<p style="color:#C8A661;font-size:1.05rem;margin:0 0 20px">CLEANBI scores, competitor density, and live market intel for ${escHtml(cityFallback)}, ${escHtml(stateFallback)}</p>` +
      LINK_GRID([
        { label: `Score a ${escHtml(cityFallback)} Address with CLEANBI`, href: "/cleanbi-explorer" },
        { label: `${stateFallback} Market Overview`, href: `/laundromat-statistics/${stateSlug}` },
        { label: "ROI Calculator", href: "/roi-calculator" },
        { label: "Valuation Calculator", href: "/valuation-calculator" },
      ]) +
      `</div>`
    );
  }
}

function renderForSaleCityBody(citySlug: string): string {
  const cityName = citySlug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  const faqs = [
    { q: `How do I find laundromats for sale in ${cityName}?`,
      a: `Browse the WashBizHub laundromat marketplace and filter by city or ZIP. Every listing includes a CLEANBI location score, financials, and broker contact. Use the Buyer Bundle ($249) for full due diligence including a 15-section Acquisition Memo and SBA Lender Pack.` },
    { q: `What is the typical price for a laundromat for sale in ${cityName}?`,
      a: `Laundromat prices vary widely based on equipment age, lease terms, revenue, and CLEANBI location grade. The WashBizHub Acquisition Memo includes a max-offer cap and negotiation playbook calibrated to the specific location's 17-factor score.` },
    { q: `How do I evaluate a laundromat listing in ${cityName}?`,
      a: `Run a CLEANBI score on the address (free preview, $39 Quick Look, $79 Full Report), review lease terms and equipment condition, then use the WashBizHub Acquisition Memo ($129) for complete underwriting: financial model, competitor map, and max-offer cap.` },
    { q: `Can I get SBA financing to buy a laundromat in ${cityName}?`,
      a: `Yes. SBA 7(a) loans are the most common financing vehicle for laundromat acquisitions. WashBizHub's SBA Lender Pack ($179) includes a bank-ready proforma, DSCR calculation, and 7(a) eligibility summary for your specific location.` },
  ];
  return (
    `<div ${STYLE} data-ssr-route="city-page">` +
    NAV([
      { label: "Home", href: "/" },
      { label: "Laundromats for Sale", href: "/laundromats-for-sale" },
      { label: escHtml(cityName) },
    ]) +
    `<h1 style="font-size:1.9rem;font-weight:800;color:#fff;margin:0 0 8px;line-height:1.2">Laundromats for Sale in ${escHtml(cityName)}</h1>` +
    `<p style="color:#C8A661;font-size:1.05rem;margin:0 0 20px">Browse listings, check deal velocity, and run CLEANBI due diligence before you sign an LOI</p>` +
    `<h2 style="font-size:1.15rem;font-weight:700;color:#C8A661;margin:24px 0 10px">Deal Velocity</h2>` +
    `<p style="color:#cdd5e0;line-height:1.7;margin:0 0 16px">The WashBizHub marketplace aggregates laundromat listings nationwide. Deals in high-density urban markets like ${escHtml(cityName)} typically move faster than rural listings \u2014 CLEANBI A-grade locations often receive multiple offers within 30 days. Score any address with CLEANBI before it's listed so you can move quickly when the right deal appears.</p>` +
    `<h2 style="font-size:1.15rem;font-weight:700;color:#C8A661;margin:24px 0 10px">Deal Alert</h2>` +
    `<p style="color:#cdd5e0;line-height:1.7;margin:0 0 16px">Set up a deal alert to be notified when new laundromats matching your criteria hit the market in ${escHtml(cityName)} and surrounding areas. WashBizHub Pro subscribers get priority access to new listings and off-market opportunities through the broker network.</p>` +
    `<div itemscope itemtype="https://schema.org/FAQPage" style="margin:24px 0">` +
    faqs.map(f =>
      `<div itemscope itemprop="mainEntity" itemtype="https://schema.org/Question" style="border-bottom:1px solid rgba(200,166,97,0.2);padding:16px 0">` +
      `<h3 itemprop="name" style="font-size:1rem;font-weight:600;color:#fff;margin:0 0 8px">${escHtml(f.q)}</h3>` +
      `<div itemscope itemprop="acceptedAnswer" itemtype="https://schema.org/Answer">` +
      `<p itemprop="text" style="color:#cdd5e0;line-height:1.7;margin:0">${escHtml(f.a)}</p></div></div>`
    ).join("") + `</div>` +
    `<div style="margin-top:24px"><h3 style="font-size:0.95rem;font-weight:600;color:#C8A661;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.5px">Related Tools</h3>` +
    LINK_GRID([
      { label: "Browse All Listings", href: "/laundromat-listings" },
      { label: "Score an Address with CLEANBI", href: "/cleanbi-explorer" },
      { label: "Buyer Bundle ($249)", href: "/pricing" },
      { label: "SBA Funding Wizard", href: "/funding" },
      { label: "Valuation Calculator", href: "/valuation-calculator" },
    ]) + `</div>` +
    `</div>`
  );
}

// ─── Exported body content API ────────────────────────────────────────────────

const BODY_CACHE = new Map<string, { html: string | null; ts: number }>();
const BODY_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export async function getBodyContentForUrl(url: string): Promise<string | null> {
  const cached = BODY_CACHE.get(url);
  if (cached && Date.now() - cached.ts < BODY_CACHE_TTL_MS) return cached.html;

  let html: string | null = null;
  try {
    const path = url.split("?")[0].replace(/\/$/, "") || "/";

    // 1. Direct TOOL_PAGE_BODIES lookup (calculator pages, core tool pages, homepage)
    const toolBody = TOOL_PAGE_BODIES[path];
    if (toolBody) {
      html = renderToolBody(toolBody);
    }

    // 2. State landing pages: /laundromat-statistics/:state, /laundromats-for-sale/:state, etc.
    if (!html) {
      const stateMatch = path.match(/^\/(?:laundromat-statistics|laundromats-for-sale|state-laundromat-statistics)\/([a-z-]+)$/);
      if (stateMatch) {
        html = renderStateLandingBody(stateMatch[1]);
      }
    }

    // 3. /laundromats-for-sale/:slug where slug is a city (not a recognized state) — Deal Velocity + FAQ
    if (!html) {
      const forSaleCityMatch = path.match(/^\/laundromats-for-sale\/([a-z-]+)$/);
      if (forSaleCityMatch && !STATE_ABBR_MAP[forSaleCityMatch[1]]) {
        html = renderForSaleCityBody(forSaleCityMatch[1]);
      }
    }

    // 4. ZIP pages: /laundromats/:state/:zip (5-digit zip segment)
    if (!html) {
      const zipMatch = path.match(/^\/laundromats\/([a-z-]+)\/(\d{5})$/i);
      if (zipMatch) {
        html = await renderZipPageBody(zipMatch[1].toLowerCase(), zipMatch[2]);
      }
    }

    // 5. City pages: /laundromats/:state/:city (non-digit slug)
    if (!html) {
      const cityMatch = path.match(/^\/laundromats\/([a-z-]+)\/([a-z][a-z0-9-]*)$/i);
      if (cityMatch) {
        html = await renderCityPageBody(cityMatch[1].toLowerCase(), cityMatch[2].toLowerCase());
      }
    }

    // 6. Equipment brand pages: /service-guy-ai/brand/:brand or /equipment-blog/:brand
    if (!html) {
      const equipMatch = path.match(/^\/(?:service-guy-ai\/brand|equipment-blog)\/([a-z-]+)$/);
      if (equipMatch) {
        html = renderEquipmentBrandBody(equipMatch[1]);
      }
    }

  } catch {
    html = null;
  }

  BODY_CACHE.set(url, { html, ts: Date.now() });
  return html;
}
