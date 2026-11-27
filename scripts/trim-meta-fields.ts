/**
 * Mechanical fix: trim metaTitle to 68 chars and metaDescription to 158 chars
 * at a clean word/sentence boundary so Google stops truncating with ellipses.
 *
 * Targets only still-published posts that are not redirected.
 *
 * Usage:
 *   npx tsx scripts/trim-meta-fields.ts            # dry run
 *   npx tsx scripts/trim-meta-fields.ts --apply    # write to DB
 */

import { db } from "../server/db";
import { blogPosts } from "../shared/schema";
import { and, eq, isNull, or } from "drizzle-orm";

const TITLE_MAX = 68;
const DESC_MAX = 158;
const APPLY = process.argv.includes("--apply");

function trimAtBoundary(text: string, max: number): string {
  if (!text || text.length <= max) return text;
  const slice = text.slice(0, max + 1);
  const sentenceEnd = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("! "), slice.lastIndexOf("? "));
  if (sentenceEnd > max * 0.6) return text.slice(0, sentenceEnd + 1).trim();
  const lastSpace = slice.lastIndexOf(" ");
  if (lastSpace > 0) return text.slice(0, lastSpace).trim().replace(/[,;:\-–—]+$/, "");
  return text.slice(0, max).trim();
}

async function main() {
  console.log(`\n=== Meta-field trim ${APPLY ? "(APPLY mode — writing to DB)" : "(dry run)"} ===\n`);

  const posts = await db
    .select({
      id: blogPosts.id,
      slug: blogPosts.slug,
      metaTitle: blogPosts.metaTitle,
      metaDescription: blogPosts.metaDescription,
      published: blogPosts.published,
      redirectTo: blogPosts.redirectTo,
      status: blogPosts.status,
    })
    .from(blogPosts)
    .where(and(eq(blogPosts.published, true), or(isNull(blogPosts.redirectTo), eq(blogPosts.redirectTo, ""))));

  let titleFixed = 0;
  let descFixed = 0;
  const samples: string[] = [];

  for (const p of posts) {
    if ((p.status || "published") !== "published") continue;
    const updates: Record<string, string> = {};
    if (p.metaTitle && p.metaTitle.length > 70) {
      const trimmed = trimAtBoundary(p.metaTitle, TITLE_MAX);
      if (trimmed !== p.metaTitle) {
        updates.metaTitle = trimmed;
        titleFixed++;
        if (samples.length < 5) samples.push(`TITLE  ${p.slug}\n  was: "${p.metaTitle}" (${p.metaTitle.length})\n  new: "${trimmed}" (${trimmed.length})`);
      }
    }
    if (p.metaDescription && p.metaDescription.length > 160) {
      const trimmed = trimAtBoundary(p.metaDescription, DESC_MAX);
      if (trimmed !== p.metaDescription) {
        updates.metaDescription = trimmed;
        descFixed++;
        if (samples.length < 10) samples.push(`DESC   ${p.slug}\n  was: "${p.metaDescription}" (${p.metaDescription.length})\n  new: "${trimmed}" (${trimmed.length})`);
      }
    }
    if (APPLY && Object.keys(updates).length > 0) {
      await db.update(blogPosts).set(updates).where(eq(blogPosts.id, p.id));
    }
  }

  console.log("Sample changes:\n" + samples.join("\n\n") + "\n");
  console.log(`metaTitle trimmed:       ${titleFixed}`);
  console.log(`metaDescription trimmed: ${descFixed}`);
  console.log(APPLY ? "\nWritten to DB." : "\nDry run only — re-run with --apply to write.");
  process.exit(0);
}

main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
