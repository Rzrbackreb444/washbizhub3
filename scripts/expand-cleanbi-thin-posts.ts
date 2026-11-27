/**
 * Take the top-30 thin cleanbi-score-* posts (already getting some traction)
 * and expand them with two substantive AI-generated sections inserted right
 * before the FAQ:
 *   1) "Why Location Matters for [bizType] in [city]" — local market context
 *   2) "What CLEANBI Analyzes for [city] Locations" — the 17 factors, applied locally
 *
 * Uses Gemini 2.5 Flash directly (no SDK). Estimated cost: <$0.05 total.
 *
 * Usage:
 *   npx tsx scripts/expand-cleanbi-thin-posts.ts                # dry run (1 post)
 *   npx tsx scripts/expand-cleanbi-thin-posts.ts --top 30       # dry run 30
 *   npx tsx scripts/expand-cleanbi-thin-posts.ts --top 30 --apply
 */

import { db } from "../server/db";
import { blogPosts } from "../shared/schema";
import { and, eq, isNull, or, asc, desc } from "drizzle-orm";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
if (!GEMINI_API_KEY) { console.error("GEMINI_API_KEY missing"); process.exit(1); }

const APPLY = process.argv.includes("--apply");
const topIdx = process.argv.indexOf("--top");
const TOP = topIdx >= 0 ? Number(process.argv[topIdx + 1]) : 1;
const FAQ_MARKER = "<h2>Frequently Asked Questions</h2>";

function parseSlug(slug: string): { bizType: string; city: string; country: string } | null {
  // cleanbi-score-{bizType}-{city}-{country}-{year}
  // bizType can be multi-word (retail-store, single-family-home), country is 2-letter
  const m = slug.match(/^cleanbi-score-(.+)-([a-z]{2})-\d{4}$/);
  if (!m) return null;
  const rest = m[1];
  const country = m[2].toUpperCase();
  // Heuristic: last 1-3 tokens of rest = city. For known multi-word bizTypes, peel off front first.
  const knownBiz = ["retail-store", "single-family-home", "condo", "restaurant"];
  for (const biz of knownBiz) {
    if (rest.startsWith(biz + "-")) {
      const city = rest.slice(biz.length + 1).split("-").map(w => w[0].toUpperCase() + w.slice(1)).join(" ");
      return { bizType: biz.replace(/-/g, " "), city, country };
    }
  }
  // Fallback: first token = bizType, rest = city
  const parts = rest.split("-");
  return { bizType: parts[0], city: parts.slice(1).map(w => w[0].toUpperCase() + w.slice(1)).join(" "), country };
}

async function generateExpansion(bizType: string, city: string, country: string): Promise<string> {
  const prompt = `Write two HTML sections (no <html>/<body>, just <h2>...</h2><p>...</p>... blocks) that expand a blog post about evaluating ${bizType} locations in ${city}, ${country} using a tool called CLEANBI.

Constraints:
- ~600-800 words total across both sections
- Use real, verifiable facts about ${city} (population scale, known commercial districts, demographic trends). NEVER fabricate specific statistics, dollar figures, or census numbers — speak in qualitative terms ("a dense urban core", "established mid-density neighborhoods") rather than fake precision.
- Section 1: <h2>Why Location Matters for ${bizType} in ${city}</h2> — discuss what makes a ${bizType} site succeed or fail in this specific city (foot traffic patterns, competing density, residential vs commercial mix, transit access). Mention 2-3 ${city} neighborhoods or districts by real name.
- Section 2: <h2>What CLEANBI Analyzes for ${city} Locations</h2> — explain how CLEANBI's 17-factor scoring (demand density, competitor saturation, demographic fit, accessibility, parking, visibility, traffic, signage potential, ingress/egress, anchors, complementary businesses, residential rooftops, income, commute patterns, growth trajectory, zoning, lease economics) applies to ${city}. Use a <ul> for the list of factors most relevant locally.
- Tone: confident, professional, NO marketing fluff, NO emoji, NO em-dashes, NO "in today's market" or "in the modern era" filler.
- End Section 2 with one short paragraph linking to <a href="/cleanbi-explorer">the CLEANBI Explorer</a> for hands-on use.
- Output ONLY the HTML. No prose before or after, no \`\`\`html fences.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 4000,
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const j = await res.json();
  const text = j?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  return text.replace(/^```html?\s*/i, "").replace(/```\s*$/i, "").trim();
}

async function main() {
  console.log(`\n=== Expand cleanbi thin posts ${APPLY ? "(APPLY)" : "(dry run)"}  top=${TOP} ===\n`);

  const posts = await db
    .select({
      id: blogPosts.id, slug: blogPosts.slug, content: blogPosts.content,
      views: blogPosts.views, published: blogPosts.published,
      redirectTo: blogPosts.redirectTo, status: blogPosts.status,
    })
    .from(blogPosts)
    .where(and(eq(blogPosts.published, true), or(isNull(blogPosts.redirectTo), eq(blogPosts.redirectTo, ""))))
    .orderBy(desc(blogPosts.views));

  const candidates = posts
    .filter(p => (p.status || "published") === "published")
    .filter(p => p.slug?.startsWith("cleanbi-score-") && (p.content || "").length < 5000)
    .filter(p => (p.content || "").includes(FAQ_MARKER))
    .slice(0, TOP);

  console.log(`Eligible candidates: ${candidates.length}\n`);

  let ok = 0, skipped = 0, failed = 0;
  for (const p of candidates) {
    const parsed = parseSlug(p.slug!);
    if (!parsed) { console.log(`SKIP  ${p.slug}  (unparseable slug)`); skipped++; continue; }

    try {
      const expansion = await generateExpansion(parsed.bizType, parsed.city, parsed.country);
      if (!expansion || expansion.length < 800) {
        console.log(`SKIP  ${p.slug}  (gen returned ${expansion.length} chars, too short)`);
        skipped++; continue;
      }

      const before = p.content || "";
      const after = before.replace(FAQ_MARKER, expansion + "\n\n" + FAQ_MARKER);
      console.log(`OK    ${p.slug}  ${before.length} → ${after.length} (+${after.length - before.length})`);

      if (APPLY) {
        await db.update(blogPosts).set({ content: after }).where(eq(blogPosts.id, p.id));
      } else if (ok === 0) {
        console.log("\n--- Sample of generated content (first post only) ---");
        console.log(expansion.slice(0, 1200) + "...\n--- end sample ---\n");
      }
      ok++;
      await new Promise(r => setTimeout(r, 800)); // gentle rate limit
    } catch (e: any) {
      console.log(`FAIL  ${p.slug}  ${e?.message || e}`);
      failed++;
    }
  }

  console.log(`\nResult: ok=${ok}  skipped=${skipped}  failed=${failed}`);
  console.log(APPLY ? "Written to DB." : "Dry run only — re-run with --apply to write.");
  process.exit(0);
}

main().catch(e => { console.error("FAILED:", e); process.exit(1); });
