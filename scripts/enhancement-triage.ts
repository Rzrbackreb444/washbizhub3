/**
 * Enhancement triage: rank still-published blog posts by improvement ROI so
 * the writer knows which to expand first. No DB writes — output only.
 *
 * Score = impactSignal × thinnessFactor × topicalFit
 *   impactSignal  : log scale of views (existing traction = quick wins)
 *                   + bonus for slug containing high-intent terms
 *                   (cleanbi, valuation, sba, financing, dexter, calculator)
 *   thinnessFactor: 1.0 if <4000 chars, 0.7 if 4-6k, 0.3 if 6-10k, 0.1 if 10k+
 *   topicalFit    : +25% for hub-category posts (cleanbi-explorer, funding,
 *                   equipment, my-laundromat) — these convert
 *
 * Usage:
 *   npx tsx scripts/enhancement-triage.ts                   # top 30 to stdout
 *   npx tsx scripts/enhancement-triage.ts --top 100         # show 100
 *   npx tsx scripts/enhancement-triage.ts --csv-out PATH    # save full sorted list
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { db } from "../server/db";
import { blogPosts } from "../shared/schema";
import { and, eq, isNull, or } from "drizzle-orm";

interface PostRow {
  slug: string;
  title: string;
  category: string | null;
  views: number;
  contentChars: number;
  metaTitle: string | null;
  metaDescription: string | null;
}

const HIGH_INTENT_TERMS = [
  "cleanbi", "valuation", "sba", "financing", "dexter", "calculator",
  "deal", "buy", "sell", "memo", "score", "explorer", "appraisal",
];

const HUB_CATEGORIES = new Set([
  "business_scoring", "location", "funding", "equipment", "buying",
  "operations", "selling",
]);

function thinnessFactor(chars: number): number {
  if (chars < 4000) return 1.0;
  if (chars < 6000) return 0.7;
  if (chars < 10000) return 0.3;
  return 0.1;
}

function impactSignal(p: PostRow): number {
  const viewBoost = Math.log10((p.views || 0) + 1) * 10; // 0..30+ range
  const slugLower = (p.slug || "").toLowerCase();
  const intentBoost = HIGH_INTENT_TERMS.filter((t) => slugLower.includes(t)).length * 5;
  return Math.max(1, viewBoost) + intentBoost;
}

function topicalFit(category: string | null): number {
  return category && HUB_CATEGORIES.has(category) ? 1.25 : 1.0;
}

function flagIssues(p: PostRow): string[] {
  const issues: string[] = [];
  if (!p.metaTitle || p.metaTitle.length < 30) issues.push("META_TITLE_THIN");
  if (p.metaTitle && p.metaTitle.length > 70) issues.push("META_TITLE_LONG");
  if (!p.metaDescription || p.metaDescription.length < 120) issues.push("META_DESC_THIN");
  if (p.metaDescription && p.metaDescription.length > 160) issues.push("META_DESC_LONG");
  if (p.contentChars < 4000) issues.push("CONTENT_THIN");
  if (p.contentChars < 2500) issues.push("CONTENT_VERY_THIN");
  return issues;
}

async function main() {
  const args = process.argv.slice(2);
  const topIdx = args.indexOf("--top");
  const top = topIdx >= 0 ? Number(args[topIdx + 1]) : 30;
  const csvOutIdx = args.indexOf("--csv-out");
  const csvOut = csvOutIdx >= 0 ? args[csvOutIdx + 1] : null;

  console.log(`\n=== Enhancement Triage — top ${top} posts by ROI ===\n`);

  const posts = await db
    .select({
      slug: blogPosts.slug,
      title: blogPosts.title,
      category: blogPosts.category,
      views: blogPosts.views,
      content: blogPosts.content,
      metaTitle: blogPosts.metaTitle,
      metaDescription: blogPosts.metaDescription,
      published: blogPosts.published,
      redirectTo: blogPosts.redirectTo,
      status: blogPosts.status,
    })
    .from(blogPosts)
    .where(and(eq(blogPosts.published, true), or(isNull(blogPosts.redirectTo), eq(blogPosts.redirectTo, ""))));

  const rows: (PostRow & { score: number; issues: string[] })[] = posts
    .filter((p) => (p.status || "published") === "published")
    .map((p) => {
      const r: PostRow = {
        slug: p.slug || "",
        title: p.title || "",
        category: p.category,
        views: p.views || 0,
        contentChars: (p.content || "").length,
        metaTitle: p.metaTitle,
        metaDescription: p.metaDescription,
      };
      const score = impactSignal(r) * thinnessFactor(r.contentChars) * topicalFit(r.category);
      return { ...r, score, issues: flagIssues(r) };
    })
    .sort((a, b) => b.score - a.score);

  console.log(`Total still-published posts analyzed: ${rows.length}\n`);

  console.log("Top by enhancement score:");
  console.log("score   views  chars  cat                   slug                                                  issues");
  console.log("-".repeat(140));
  for (const r of rows.slice(0, top)) {
    console.log(
      `${r.score.toFixed(1).padStart(5)}   ${String(r.views).padStart(4)}  ${String(r.contentChars).padStart(5)}  ${(r.category || "-").padEnd(20).slice(0, 20)}  ${r.slug.padEnd(54).slice(0, 54)}  ${r.issues.join(",")}`,
    );
  }

  if (csvOut) {
    const out = ["score,views,chars,category,slug,title,issues"];
    for (const r of rows) {
      out.push([
        r.score.toFixed(2),
        r.views,
        r.contentChars,
        r.category || "",
        r.slug,
        JSON.stringify(r.title),
        r.issues.join("|"),
      ].join(","));
    }
    writeFileSync(csvOut, out.join("\n"));
    console.log(`\nWrote full sorted list to ${csvOut}`);
  }

  // Quick aggregate
  const issueCounts: Record<string, number> = {};
  for (const r of rows) for (const i of r.issues) issueCounts[i] = (issueCounts[i] || 0) + 1;
  console.log("\nIssue tally across all still-published posts:");
  for (const [k, v] of Object.entries(issueCounts).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${k.padEnd(20)} ${v}`);
  }

  process.exit(0);
}

main().catch((e) => {
  console.error("FAILED:", e);
  process.exit(1);
});
