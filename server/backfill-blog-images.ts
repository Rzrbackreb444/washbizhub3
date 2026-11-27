import fs from "fs";
import path from "path";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { blogPosts } from "@shared/schema";

// ============================================================================
// BLOG IMAGE BACKFILL
// ----------------------------------------------------------------------------
// Many published posts reference hero images that never made it into the deploy
// bundle: missing `/attached_assets/generated_images/*.png`, stale-timestamp
// `/attached_assets/*` paths, empty fields, or object-storage heroes that 500.
// In production those render as a broken/blank image.
//
// This backfill assigns each *provably broken* post a relevant, committed hero
// image from `client/public/blog-images/cat-*.png` (deployed via the Vite build,
// so it always serves). It is boot-safe and idempotent: it only UPDATEs rows
// whose current image is broken, and once fixed (pointing at /blog-images/...)
// they no longer match the broken-detection rules, so reruns are no-ops.
//
// NOTE: prod DB is read-only to tooling; this runs at server boot so the fix
// reaches production on the next deploy.
// ============================================================================

// Curated category hero images committed under client/public/blog-images/.
const CAT_IMAGES = {
  funding: "/blog-images/cat-sba-funding.png",
  location: "/blog-images/cat-location-intelligence.png",
  equipment: "/blog-images/cat-equipment.png",
  buying: "/blog-images/cat-buying.png",
  cityGuide: "/blog-images/cat-city-guide.png",
  tools: "/blog-images/cat-tools-analytics.png",
  operations: "/blog-images/cat-operations.png",
  startup: "/blog-images/cat-startup.png",
  scoring: "/blog-images/cat-scoring.png",
  laundromat: "/blog-images/cat-laundromat-generic.png",
  selling: "/blog-images/cat-selling.png",
  marketing: "/blog-images/cat-marketing.png",
  guides: "/blog-images/cat-guides.png",
} as const;

const CAT_ALT: Record<string, string> = {
  funding: "Small-business loan application and financing documents on a desk",
  location: "City map with location pins representing laundromat market analysis",
  equipment: "Row of modern stainless-steel commercial washing machines in a clean laundromat",
  buying: "Two professionals shaking hands to close a small-business purchase",
  cityGuide: "Welcoming neighborhood laundromat storefront on a sunny city street",
  tools: "Laptop showing a business analytics dashboard with charts and ROI graphs",
  operations: "Laundromat owner managing a bright modern self-service laundromat",
  startup: "Interior of a brand-new laundromat on opening day with gleaming machines",
  scoring: "Business score gauge and grade rating data visualization",
  laundromat: "Bright modern laundromat interior with customers doing laundry",
  selling: "Handing over shop keys with a rising value growth chart, business exit concept",
  marketing: "Smartphone showing five-star customer reviews and a local map listing",
  guides: "Open notebook with a coffee cup and a small washing machine model on a desk",
};

// Object-storage heroes confirmed broken (500/503) in production. Keyed by slug.
const KNOWN_BROKEN_OBJSTORE = new Set<string>([
  "dexter-vs-speed-queen-continental-equipment-2026",
  "how-to-increase-laundromat-revenue-strategies-2026",
  "laundromat-ai-consultation-council-expert-guide-2026",
  "laundromat-business-intelligence-complete-guide",
  "laundromat-funding-marketplace-capital-guide-2026",
  "laundromat-google-business-profile-local-seo-2026",
  "laundromat-marketplace-buyer-guide-2026",
  "laundromat-passive-income-honest-analysis-2026",
  "laundromat-route-optimization-delivery-2026",
  "laundromat-sba-loan-qualification-guide-2026",
  "service-guy-ai-laundromat-repair-guide-2026",
  "speed-queen-error-codes-complete-list-troubleshooting",
]);

function dedupe(arr: string[]): string[] {
  return arr.filter((p, i) => arr.indexOf(p) === i);
}

// Static files are served from dist/public in production (Vite build output) and
// from client/public in dev. attached_assets is served from the repo root in both.
// Check every plausible root so we never misclassify a served file as missing.
const PUBLIC_ROOTS = dedupe([
  path.resolve(import.meta.dirname, "public"), // dist/public when the built server runs from dist/
  path.resolve(import.meta.dirname, "..", "client", "public"), // dev source tree
  path.resolve(process.cwd(), "dist", "public"),
  path.resolve(process.cwd(), "client", "public"),
]);
const ATTACHED_ROOTS = dedupe([
  path.resolve(process.cwd(), "attached_assets"),
  path.resolve(import.meta.dirname, "..", "attached_assets"),
]);

// Returns true/false if any root resolves; null when NO root exists (can't tell →
// caller must be conservative and treat the image as NOT broken to avoid clobbering).
function existsInAnyRoot(roots: string[], rel: string): boolean | null {
  const present = roots.filter((r) => fs.existsSync(r));
  if (present.length === 0) return null;
  return present.some((r) => fs.existsSync(path.join(r, rel)));
}

/** Decide which category image best fits a post. */
function pickCategory(category: string | null, subcategory: string | null, slug: string): keyof typeof CAT_IMAGES {
  const c = (category || "").toLowerCase().trim();
  const s = (subcategory || "").toLowerCase().trim();
  const slugL = (slug || "").toLowerCase();

  if (c === "funding" || slugL.includes("loan") || slugL.includes("sba") || slugL.includes("financing")) return "funding";
  if (c === "location" || c === "location intelligence") return "location";
  if (c === "equipment" || s.includes("maintenance") || s.includes("retool") || s === "service_guy" || slugL.includes("error-codes") || slugL.includes("repair")) return "equipment";
  if (c === "buying" || c === "business_buying") return "buying";
  if (c === "city-guide") return "cityGuide";
  if (c === "tools") return "tools";
  if (c === "operations") return "operations";
  if (c === "startup") return "startup";
  if (c === "business_scoring" || c.includes("scoring") || c.includes("intelligence")) return "scoring";
  if (c === "selling") return "selling";
  if (c === "marketing") return "marketing";
  if (c === "guides" || c === "tutorials") return "guides";
  return "laundromat";
}

/** True when the current featured image will not render (broken/missing/empty). */
function isBrokenImage(img: string | null, slug: string): boolean {
  if (!img || img.trim() === "") return true;
  const url = img.trim();

  // Object-storage heroes confirmed missing in prod — but ONLY treat as broken
  // while the post still points at that object-storage URL. Once repaired to a
  // /blog-images/... path (or manually re-assigned), leave it alone.
  if (url.startsWith("/api/public-objects/")) {
    return KNOWN_BROKEN_OBJSTORE.has(slug);
  }

  if (url.startsWith("/attached_assets/")) {
    const rel = decodeURIComponent(url.replace(/^\/attached_assets\//, ""));
    const exists = existsInAnyRoot(ATTACHED_ROOTS, rel);
    return exists === null ? false : !exists; // conservative when no root resolves
  }

  if (url.startsWith("/blog-images/") || url.startsWith("/images/")) {
    const rel = decodeURIComponent(url.replace(/^\//, ""));
    const exists = existsInAnyRoot(PUBLIC_ROOTS, rel);
    return exists === null ? false : !exists; // conservative when no root resolves
  }

  // Working object storage (200) and http(s) refs are left untouched.
  return false;
}

export async function backfillBlogImages(): Promise<void> {
  const rows = await db
    .select({
      id: blogPosts.id,
      slug: blogPosts.slug,
      category: blogPosts.category,
      subcategory: blogPosts.subcategory,
      featuredImage: blogPosts.featuredImage,
    })
    .from(blogPosts)
    .where(eq(blogPosts.published, true));

  let fixed = 0;
  for (const row of rows) {
    if (!isBrokenImage(row.featuredImage, row.slug)) continue;
    const key = pickCategory(row.category, row.subcategory, row.slug);
    const image = CAT_IMAGES[key];
    const alt = CAT_ALT[key];
    await db
      .update(blogPosts)
      .set({
        featuredImage: image,
        featuredImageAlt: alt,
        ogImage: image,
        twitterImage: image,
        twitterCard: "summary_large_image",
      })
      .where(eq(blogPosts.id, row.id));
    fixed++;
  }

  console.log(`🖼️  Blog image backfill complete — repaired ${fixed} of ${rows.length} published posts.`);
}

// Run directly: `tsx server/backfill-blog-images.ts`
if (import.meta.url === `file://${process.argv[1]}`) {
  backfillBlogImages()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
