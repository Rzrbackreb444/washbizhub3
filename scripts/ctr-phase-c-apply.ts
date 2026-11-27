/**
 * Phase C — apply rewrites from /tmp/ctr-phase-b.json to the DB.
 *
 * Sanitizes title char-count echoes like " (50)" added by the model.
 * Updates meta_title, meta_description, and rewrites H1 + first <p> in content.
 */
import { db } from "../server/db";
import { blogPosts } from "../shared/schema";
import { eq } from "drizzle-orm";
import fs from "fs";

const APPLY = process.argv.includes("--apply");
const sliceArg = process.argv.find((a) => a.startsWith("--slice="));
const SLICE = sliceArg ? sliceArg.split("=")[1] : null; // "0-12" or "12-25"

function sanitizeTitle(t: string): string {
  // Strip trailing " (NN)" or " (NNN)" where N is 1-3 digit char-count echo.
  // Years are 4 digits, so those are preserved.
  return t.replace(/\s*\(\d{1,3}\)\s*$/, "").trim();
}

function replaceH1(html: string, newH1: string): string {
  const re = /(<h1[^>]*>)([\s\S]*?)(<\/h1>)/i;
  if (!re.test(html)) return html;
  return html.replace(re, (_, open, _inner, close) => `${open}${newH1}${close}`);
}

function replaceFirstP(html: string, newP: string): string {
  const h1Idx = html.search(/<h1[^>]*>[\s\S]*?<\/h1>/i);
  if (h1Idx < 0) return html;
  // Find first <p> AFTER the h1
  const after = html.slice(h1Idx);
  const pRe = /(<p[^>]*>)([\s\S]*?)(<\/p>)/i;
  const m = after.match(pRe);
  if (!m) return html;
  const absStart = h1Idx + after.indexOf(m[0]);
  return html.slice(0, absStart) + `${m[1]}${newP}${m[3]}` + html.slice(absStart + m[0].length);
}

(async () => {
  console.log(`\n${"=".repeat(80)}`);
  console.log(`Phase C: ${APPLY ? "APPLYING" : "DRY-RUN"} rewrites`);
  console.log(`${"=".repeat(80)}\n`);

  const data = JSON.parse(fs.readFileSync("/tmp/ctr-phase-b.json", "utf-8"));
  let items = data.filter((x: any) => x.rewrite);
  if (SLICE) {
    const [s, e] = SLICE.split("-").map(Number);
    items = items.slice(s, e);
    console.log(`SLICE ${s}-${e}: ${items.length} items\n`);
  } else {
    console.log(`Items with rewrites: ${items.length}\n`);
  }

  let applied = 0;
  const log: any[] = [];

  for (const { task, rewrite } of items) {
    const title = sanitizeTitle(rewrite.meta_title);
    const titleChanged = title !== rewrite.meta_title;
    const h1 = sanitizeTitle(rewrite.h1);

    const oldTitle = task.post.metaTitle || task.post.title;
    const oldMeta = task.post.metaDescription || "";

    console.log(`─── ${task.slug}`);
    console.log(`  gap=${Math.round(task.gap)} | imp=${task.impressions} clk=${task.clicks} pos=${task.position.toFixed(1)}`);
    console.log(`  top query: "${task.queries[0]?.query}"`);
    console.log(`  OLD T: ${oldTitle}`);
    console.log(`  NEW T: ${title}  (${title.length}${titleChanged ? ", sanitized" : ""})`);
    console.log(`  NEW M: ${rewrite.meta_description}  (${rewrite.meta_description.length})`);

    log.push({
      slug: task.slug,
      gap_missed_clicks: Math.round(task.gap),
      top_query: task.queries[0]?.query,
      old: { meta_title: oldTitle, meta_description: oldMeta },
      new: {
        meta_title: title,
        meta_description: rewrite.meta_description,
        h1,
        lead_paragraph: rewrite.lead_paragraph,
      },
    });

    if (APPLY) {
      let content = task.post.content as string;
      content = replaceH1(content, h1);
      content = replaceFirstP(content, rewrite.lead_paragraph);
      let lastErr: any = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          await db
            .update(blogPosts)
            .set({
              metaTitle: title,
              metaDescription: rewrite.meta_description,
              content,
              dateModified: new Date(),
            })
            .where(eq(blogPosts.id, task.post.id));
          applied++;
          lastErr = null;
          break;
        } catch (e) {
          lastErr = e;
          console.log(`    retry ${attempt}/3 after error: ${(e as Error).message.slice(0, 80)}`);
          await new Promise((r) => setTimeout(r, 500 * attempt));
        }
      }
      if (lastErr) console.log(`    ✗ GIVE UP after 3 attempts: ${task.slug}`);
      // small inter-row pause to be nice to neon
      await new Promise((r) => setTimeout(r, 150));
    }
  }

  fs.writeFileSync(
    "/tmp/ctr-rewrites-applied.json",
    JSON.stringify(log, null, 2),
  );

  console.log(`\n${"=".repeat(80)}`);
  console.log(APPLY ? `Applied ${applied}/${items.length} rewrites.` : `DRY RUN: ${items.length} ready. Run with --apply.`);
  console.log(`Diff log saved: /tmp/ctr-rewrites-applied.json`);
  console.log(`${"=".repeat(80)}\n`);
  process.exit(0);
})();
