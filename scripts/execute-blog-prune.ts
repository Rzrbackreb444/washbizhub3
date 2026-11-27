/**
 * Execute blog SEO prune actions from .local/seo-audit/02-actions.csv
 *
 * Usage:
 *   npx tsx scripts/execute-blog-prune.ts                  # dry run (default)
 *   npx tsx scripts/execute-blog-prune.ts --apply          # actually apply
 *   npx tsx scripts/execute-blog-prune.ts --apply --only DELETE,FIX_TITLE
 *
 * Actions handled:
 *   DELETE             → status='archived', published=false  (route returns 410)
 *   NOINDEX_REDIRECT   → redirect_to=/blog/category/<cat>, published=false (route returns 301)
 *   FIX_TITLE          → no-op here; already applied via SQL on 2026-05-13
 *   KEEP / WAIT / REVIEW → no-op
 *
 * Safety: dry-run by default. Prints exactly what will change. Never deletes
 * rows — uses soft-delete via status + published flags so we can roll back.
 */

import { readFileSync } from "node:fs";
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
  // Skip header
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    // Naive CSV split that respects quoted fields containing commas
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

// Map a category to a sensible blog hub URL for 301 redirects.
function redirectTargetForCategory(category: string): string {
  const cat = (category || "").toLowerCase();
  // Project-wide blog index works as a safe fallback for anything we don't
  // explicitly route. /blog/category/<slug> isn't a known SSR route, so
  // sending to /blog (which IS a route) is safer than a 404.
  const knownCategoryHubs: Record<string, string> = {
    business_scoring: "/cleanbi-explorer",
    location: "/cleanbi-explorer",
    funding: "/funding",
    equipment: "/equipment",
    laundromat: "/laundromat-listings",
    atm_placement: "/blog",
    guides: "/learn",
    buying: "/for-buyers",
    operations: "/my-laundromat",
    selling: "/for-sellers",
    startup: "/learn",
    industry: "/blog",
    tools: "/calculators",
  };
  return knownCategoryHubs[cat] || "/blog";
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const onlyArg = args.find((a) => a.startsWith("--only"));
  const onlyActions = onlyArg
    ? (onlyArg.includes("=") ? onlyArg.split("=")[1] : args[args.indexOf(onlyArg) + 1] || "")
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
    : null;

  console.log(`\n=== Blog Prune ${apply ? "APPLY" : "DRY RUN"} ===`);
  if (onlyActions) console.log(`Filter: only actions = ${onlyActions.join(", ")}`);
  console.log(`CSV: ${CSV_PATH}\n`);

  const csv = readFileSync(CSV_PATH, "utf8");
  const rows = parseCsv(csv);

  const buckets: Record<string, CsvRow[]> = {};
  for (const r of rows) {
    if (onlyActions && !onlyActions.includes(r.action)) continue;
    (buckets[r.action] ||= []).push(r);
  }

  console.log("Plan:");
  for (const [action, list] of Object.entries(buckets)) {
    console.log(`  ${action.padEnd(18)} ${list.length} posts`);
  }
  console.log("");

  let changed = 0;

  // DELETE → soft-archive
  for (const r of buckets.DELETE || []) {
    const summary = `[DELETE  → 410] ${r.slug}  (views=${r.views})`;
    if (apply) {
      await db
        .update(blogPosts)
        .set({ status: "archived", published: false, dateModified: sql`NOW()` })
        .where(eq(blogPosts.slug, r.slug));
      changed++;
    }
    console.log(summary);
  }

  // NOINDEX_REDIRECT → redirect_to + unpublish
  for (const r of buckets.NOINDEX_REDIRECT || []) {
    const target = redirectTargetForCategory(r.category);
    const summary = `[REDIR 301] ${r.slug}  →  ${target}`;
    if (apply) {
      await db
        .update(blogPosts)
        .set({ redirectTo: target, published: false, dateModified: sql`NOW()` })
        .where(eq(blogPosts.slug, r.slug));
      changed++;
    }
    console.log(summary);
  }

  // FIX_TITLE / KEEP / WAIT / REVIEW → already handled or no-op
  for (const action of ["FIX_TITLE", "KEEP", "WAIT", "REVIEW"]) {
    const list = buckets[action] || [];
    if (list.length) {
      console.log(`\n[${action}] ${list.length} posts — no DB action (already fixed or human review).`);
    }
  }

  console.log(`\nTotal rows considered: ${rows.length}`);
  console.log(`Rows changed in DB:    ${apply ? changed : 0}${apply ? "" : "  (dry run — pass --apply to commit)"}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("FAILED:", err);
  process.exit(1);
});
