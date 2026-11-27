/**
 * Sub-classify the 386 REVIEW posts from .local/seo-audit/02-actions.csv into
 * SALVAGE_KEEP / PRUNE_REDIRECT / PRUNE_DELETE buckets using the same signals
 * the original audit used (views, content length, slug pattern).
 *
 * Usage:
 *   npx tsx scripts/classify-review-bucket.ts                   # dry-run
 *   npx tsx scripts/classify-review-bucket.ts --apply           # write back
 *   npx tsx scripts/classify-review-bucket.ts --csv-out PATH    # save sub-actions
 *
 * Decision rules (conservative — when in doubt, KEEP):
 *   PRUNE_DELETE     : views == 0  AND  content_chars < 2000   (truly thin)
 *   PRUNE_REDIRECT   : views == 0  AND  content_chars < 5000   AND
 *                      slug matches a known programmatic template (cleanbi-score-*,
 *                      pfrg-*-startup-funding-*, atm-*-*, dexter-*, sec-*-loan-*)
 *   SALVAGE_KEEP     : everything else (any views OR ≥5000 chars OR not a
 *                      programmatic template)
 *
 * "Apply" writes redirect_to / status='archived' to DB using the same logic as
 * execute-blog-prune.ts. Re-uses category→hub map from that script.
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { db } from "../server/db";
import { blogPosts } from "../shared/schema";
import { eq, sql } from "drizzle-orm";

interface CsvRow {
  action: string;
  slug: string;
  title: string;
  category: string;
  views: number;
  created: string;
  content_chars: number;
}

const CSV_PATH = path.join(process.cwd(), ".local/seo-audit/02-actions.csv");

function parseCsv(text: string): CsvRow[] {
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  const rows: CsvRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const cells: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let j = 0; j < line.length; j++) {
      const c = line[j];
      if (c === '"') {
        if (inQuotes && line[j + 1] === '"') {
          cur += '"';
          j++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (c === "," && !inQuotes) {
        cells.push(cur);
        cur = "";
      } else {
        cur += c;
      }
    }
    cells.push(cur);
    if (cells.length < 7) continue;
    rows.push({
      action: cells[0].trim(),
      slug: cells[1].trim(),
      title: cells[2],
      category: cells[3].trim(),
      views: Number(cells[4]) || 0,
      created: cells[5].trim(),
      content_chars: Number(cells[6]) || 0,
    });
  }
  return rows;
}

const PROGRAMMATIC_PATTERNS = [
  /^cleanbi-score-/,
  /^pfrg-.*-startup-funding-/,
  /^pfrg-startup-funding-personal-credit-/,
  /^atm-(laundromat|hotel|gas-station|restaurant|convenience|bar|gym|retail|grocery|motel)-/,
  /^free-atm-/,
  /^dexter-laundry-equipment-/,
  /^sec-(sba|business-line|fast-capital|mca-consolidation)-/,
  /^bank-term-loans-/,
  /^revenue-based-funding-/,
  /^sba-loans-/,
  /^how-to-start-laundromat-/,
];

function isProgrammatic(slug: string): boolean {
  return PROGRAMMATIC_PATTERNS.some((re) => re.test(slug));
}

function classify(r: CsvRow): "PRUNE_DELETE" | "PRUNE_REDIRECT" | "SALVAGE_KEEP" {
  // The original audit's REVIEW bucket already excluded obvious junk; remaining
  // posts have median ~6.3k chars. Only the thinnest programmatic templates
  // with zero traction are worth pruning here. Substantial city-guides
  // (10k+ chars, no views yet) are kept for time-to-rank.
  if (r.views === 0 && r.content_chars < 2000) return "PRUNE_DELETE";
  if (r.views === 0 && r.content_chars < 6000 && isProgrammatic(r.slug)) return "PRUNE_REDIRECT";
  return "SALVAGE_KEEP";
}

function redirectTargetForCategory(category: string): string {
  const cat = (category || "").toLowerCase();
  const knownCategoryHubs: Record<string, string> = {
    business_scoring: "/cleanbi-explorer",
    location: "/cleanbi-explorer",
    "location intelligence": "/cleanbi-explorer",
    funding: "/funding",
    equipment: "/equipment",
    laundromat: "/laundromat-listings",
    "city-guide": "/learn",
    atm_placement: "/blog",
    guides: "/learn",
    buying: "/for-buyers",
    operations: "/my-laundromat",
    selling: "/for-sellers",
    startup: "/learn",
    industry: "/blog",
    "industry insights": "/blog",
    tools: "/calculators",
    tutorials: "/learn",
    marketing: "/blog",
  };
  return knownCategoryHubs[cat] || "/blog";
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const csvOutIdx = args.indexOf("--csv-out");
  const csvOutPath = csvOutIdx >= 0 ? args[csvOutIdx + 1] : null;

  console.log(`\n=== REVIEW Sub-Classification ${apply ? "APPLY" : "DRY RUN"} ===\n`);

  const csv = readFileSync(CSV_PATH, "utf8");
  const rows = parseCsv(csv);
  const reviewRows = rows.filter((r) => r.action === "REVIEW");

  console.log(`REVIEW posts: ${reviewRows.length}\n`);

  const buckets: Record<string, CsvRow[]> = {
    PRUNE_DELETE: [],
    PRUNE_REDIRECT: [],
    SALVAGE_KEEP: [],
  };
  for (const r of reviewRows) {
    buckets[classify(r)].push(r);
  }

  console.log("Sub-classification:");
  for (const [k, v] of Object.entries(buckets)) {
    console.log(`  ${k.padEnd(18)} ${v.length} posts`);
  }
  console.log("");

  if (csvOutPath) {
    const out = ["sub_action,slug,title,category,views,content_chars"];
    for (const [k, v] of Object.entries(buckets)) {
      for (const r of v) {
        out.push([k, r.slug, JSON.stringify(r.title), r.category, r.views, r.content_chars].join(","));
      }
    }
    writeFileSync(csvOutPath, out.join("\n"));
    console.log(`Wrote ${csvOutPath}`);
  }

  let changed = 0;

  // Show samples first (always)
  console.log("--- PRUNE_DELETE samples (first 10) ---");
  for (const r of buckets.PRUNE_DELETE.slice(0, 10)) {
    console.log(`  ${r.slug}  (views=${r.views}, chars=${r.content_chars})`);
  }
  console.log("\n--- PRUNE_REDIRECT samples (first 10) ---");
  for (const r of buckets.PRUNE_REDIRECT.slice(0, 10)) {
    console.log(`  ${r.slug}  →  ${redirectTargetForCategory(r.category)}  (views=${r.views}, chars=${r.content_chars})`);
  }
  console.log("\n--- SALVAGE_KEEP samples (first 10, by views desc) ---");
  for (const r of [...buckets.SALVAGE_KEEP].sort((a, b) => b.views - a.views).slice(0, 10)) {
    console.log(`  ${r.slug}  (views=${r.views}, chars=${r.content_chars}, cat=${r.category})`);
  }
  console.log("");

  if (apply) {
    for (const r of buckets.PRUNE_DELETE) {
      await db
        .update(blogPosts)
        .set({ status: "archived", published: false, dateModified: sql`NOW()` })
        .where(eq(blogPosts.slug, r.slug));
      changed++;
    }
    for (const r of buckets.PRUNE_REDIRECT) {
      await db
        .update(blogPosts)
        .set({ redirectTo: redirectTargetForCategory(r.category), published: false, dateModified: sql`NOW()` })
        .where(eq(blogPosts.slug, r.slug));
      changed++;
    }
  }

  console.log(`Total REVIEW posts: ${reviewRows.length}`);
  console.log(`Rows changed in DB: ${apply ? changed : 0}${apply ? "" : "  (dry run — pass --apply to commit)"}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("FAILED:", err);
  process.exit(1);
});
