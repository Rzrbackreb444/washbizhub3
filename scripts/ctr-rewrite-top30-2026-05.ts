/**
 * Top-30 CTR offender rewrite — done right.
 *
 * For each top-30 offender by missed-clicks (90d GSC pull):
 *   1. Pull top 5 queries actually driving impressions.
 *   2. Pull current meta_title / meta_description / H1 / lead paragraph.
 *   3. Ask Claude (Sonnet) to draft:
 *      - new meta_title (≤60 chars, leads with $/#/year-range, exact-match top query)
 *      - new meta_description (≤155 chars, specific numbers, no fluff)
 *      - new H1 (matches the new title's promise)
 *      - new lead paragraph (40-70 words, direct quick-answer that AI Overview
 *        will cite — leads with the number the searcher is looking for).
 *   4. Diff to stdout. With --apply, write back to DB.
 *
 * Voice doctrine (from replit.md): plain everyday language; talk directly to
 * user; 3rd-gen operator credibility; no AI-feeling copy; specifics over
 * adjectives. No emojis.
 */
import { db } from "../server/db";
import { blogPosts } from "../shared/schema";
import { eq, inArray } from "drizzle-orm";
import { fetchSearchPerformance } from "../server/search-console";
import jwt from "jsonwebtoken";
import Anthropic from "@anthropic-ai/sdk";
import fs from "fs";

const APPLY = process.argv.includes("--apply");
const DRY = !APPLY;

// ── GSC AUTH ───────────────────────────────────────────────────────────────
async function getToken() {
  const creds = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!);
  const pk = creds.private_key.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const assertion = jwt.sign(
    {
      iss: creds.client_email,
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    },
    pk,
    { algorithm: "RS256" }
  );
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  return (await r.json()).access_token as string;
}

const SITE = "sc-domain:washbizhub.com";
const fmt = (d: Date) => d.toISOString().split("T")[0];

function expectedCTR(pos: number): number {
  if (pos <= 1.5) return 0.32;
  if (pos <= 2.5) return 0.16;
  if (pos <= 3.5) return 0.10;
  if (pos <= 4.5) return 0.07;
  if (pos <= 5.5) return 0.054;
  if (pos <= 6.5) return 0.043;
  if (pos <= 7.5) return 0.033;
  if (pos <= 8.5) return 0.027;
  if (pos <= 9.5) return 0.022;
  if (pos <= 10.5) return 0.019;
  if (pos <= 20) return 0.012;
  return 0.005;
}

async function gscQueriesForPage(token: string, page: string, start: string, end: string) {
  const r = await fetch(
    `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        startDate: start,
        endDate: end,
        dimensions: ["query"],
        dimensionFilterGroups: [{ filters: [{ dimension: "page", operator: "equals", expression: page }] }],
        rowLimit: 10,
      }),
    }
  );
  const j: any = await r.json();
  if (!j.rows) return [];
  return (j.rows as any[])
    .map((row) => ({ query: row.keys[0] as string, impressions: row.impressions as number, clicks: row.clicks as number, position: row.position as number }))
    .sort((a, b) => b.impressions - a.impressions);
}

// ── HTML helpers ────────────────────────────────────────────────────────────
function extractH1(html: string): { h1: string; tagFull: string } | null {
  const m = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (!m) return null;
  const inner = m[1].replace(/<[^>]+>/g, "").trim();
  return { h1: inner, tagFull: m[0] };
}

function extractFirstParagraph(html: string): { text: string; tagFull: string } | null {
  // first <p> after the H1
  const idx = html.search(/<h1[^>]*>[\s\S]*?<\/h1>/i);
  const after = idx >= 0 ? html.slice(idx) : html;
  const m = after.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  if (!m) return null;
  const inner = m[1].replace(/<[^>]+>/g, "").trim();
  return { text: inner, tagFull: m[0] };
}

// ── CLAUDE REWRITE ──────────────────────────────────────────────────────────
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

const SYSTEM_PROMPT = `You are Nick Kremers, 3rd-generation laundromat operator and founder of WashBizHub. You rewrite SEO copy so it ACTUALLY EARNS THE CLICK on Google — even when Google's AI Overview is sitting at the top of the SERP eating clicks.

Voice doctrine (do not violate):
- Plain everyday language. Talk directly to the buyer/owner. No corporate-speak.
- 3rd-gen operator credibility. Specifics over adjectives. Real dollar amounts, real percentages, real timeframes.
- NO emojis. NO em-dashes used as stylistic flourishes (em-dashes for actual interruption are fine, used sparingly).
- NO "ultimate guide", "complete guide", "everything you need to know" framing — those are AI-content tells.
- NO hype words: "revolutionary", "game-changing", "must-read".
- Trust-first: earn the click by being more useful than the AI summary, not by being louder.

Output rules:
- meta_title: ≤60 characters HARD LIMIT. Lead with the specific dollar amount, percent, or number the searcher wants. Include the year range "2025-2026" or current year if it matches the query. Match the top GSC query wording as closely as possible without keyword stuffing.
- meta_description: 140-155 characters. Open with the specific answer (dollar amount, range, count). Then ONE concrete proof point (real comp, real rate, real timeframe). End with the action (free tool / free PDF / free calculator).
- h1: matches the title's promise. Slightly longer than meta_title OK (90 chars max). NO repeating the meta_title verbatim.
- lead_paragraph: 50-80 words. FIRST sentence must directly answer the top-query intent with a specific number — this is what AI Overview cites. Second sentence gives the credibility hook (e.g. "Built by a 3rd-gen operator who's bought 8 stores"). Third sentence sets up what's in the rest of the article.

Return ONLY a JSON object with keys: meta_title, meta_description, h1, lead_paragraph. No prose, no markdown fences, no preamble.`;

async function rewriteOne(input: {
  slug: string;
  topQueries: { query: string; impressions: number; position: number }[];
  currentTitle: string;
  currentMeta: string;
  currentH1: string;
  currentLead: string;
}): Promise<{ meta_title: string; meta_description: string; h1: string; lead_paragraph: string } | null> {
  const userPrompt = `Page slug: ${input.slug}

TOP GSC QUERIES (last 90d, sorted by impressions):
${input.topQueries.slice(0, 5).map((q) => `  - "${q.query}" — pos ${q.position.toFixed(1)}, ${q.impressions} imp`).join("\n")}

CURRENT meta_title: ${input.currentTitle}
CURRENT meta_description: ${input.currentMeta}
CURRENT h1: ${input.currentH1}
CURRENT lead_paragraph: ${input.currentLead}

Rewrite all four to win the click from the #1 query above. Return JSON only.`;

  try {
    const resp = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1200,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userPrompt }],
    });
    const text = resp.content
      .filter((b) => b.type === "text")
      .map((b: any) => b.text)
      .join("");
    // strip code fences if any
    const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
    const obj = JSON.parse(cleaned);
    if (!obj.meta_title || !obj.meta_description || !obj.h1 || !obj.lead_paragraph) return null;
    return obj;
  } catch (err) {
    console.error(`  [${input.slug}] rewrite failed:`, (err as Error).message);
    return null;
  }
}

// ── MAIN ────────────────────────────────────────────────────────────────────
(async () => {
  console.log(`\n${"=".repeat(80)}`);
  console.log(`Top-30 CTR offender rewrite — ${APPLY ? "APPLY" : "DRY RUN"}`);
  console.log(`${"=".repeat(80)}\n`);

  const token = await getToken();
  const end = new Date(Date.now() - 2 * 86400000);
  const start = new Date(Date.now() - 92 * 86400000);

  // 1. Pull page-level performance, score, take top 30 offenders
  console.log("Pulling 90d GSC page performance…");
  const pages = await fetchSearchPerformance(token, SITE, fmt(start), fmt(end), ["page"]);
  const scored = pages
    .filter((r) => r.impressions >= 100)
    .map((r) => {
      const expected = expectedCTR(r.position);
      const actualCTR = r.clicks / r.impressions;
      const gap = r.impressions * expected - r.clicks;
      return { ...r, expected, actualCTR, gap };
    })
    .filter((r) => r.gap > 5 && r.actualCTR < r.expected * 0.5)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 30);

  console.log(`Found ${scored.length} offenders. Pulling per-page queries…\n`);

  // 2. For each, get top queries (parallel, capped)
  const withQueries = await Promise.all(
    scored.map(async (p) => ({
      ...p,
      queries: await gscQueriesForPage(token, p.page, fmt(start), fmt(end)),
    }))
  );

  // 3. Pull DB rows (only those that map to a blog post)
  const slugs = withQueries
    .map((p) => {
      const m = p.page.match(/\/blog\/([^/?#]+)/);
      return m ? m[1] : null;
    })
    .filter((s): s is string => !!s);

  console.log(`${slugs.length} of ${scored.length} offenders are blog posts. (Non-blog pages skipped — handled elsewhere.)\n`);

  if (slugs.length === 0) {
    console.log("No blog-post slugs in offender list. Exiting.");
    process.exit(0);
  }

  const posts = await db
    .select({
      id: blogPosts.id,
      slug: blogPosts.slug,
      title: blogPosts.title,
      metaTitle: blogPosts.metaTitle,
      metaDescription: blogPosts.metaDescription,
      content: blogPosts.content,
    })
    .from(blogPosts)
    .where(inArray(blogPosts.slug, slugs));

  const bySlug = new Map(posts.map((p) => [p.slug!, p]));

  // 4. Rewrite in parallel (small batch to respect Anthropic rate limits)
  const concurrency = 5;
  const tasks: Array<{
    slug: string;
    page: string;
    impressions: number;
    clicks: number;
    position: number;
    gap: number;
    topQuery: string;
    post: typeof posts[number];
    queries: { query: string; impressions: number; position: number }[];
  }> = [];

  for (const item of withQueries) {
    const m = item.page.match(/\/blog\/([^/?#]+)/);
    if (!m) continue;
    const post = bySlug.get(m[1]);
    if (!post) {
      console.log(`MISSING IN DB: ${m[1]}`);
      continue;
    }
    tasks.push({
      slug: m[1],
      page: item.page,
      impressions: item.impressions,
      clicks: item.clicks,
      position: item.position,
      gap: item.gap,
      topQuery: item.queries[0]?.query || "(no query data)",
      post,
      queries: item.queries,
    });
  }

  console.log(`Sending ${tasks.length} rewrites to Claude (concurrency=${concurrency})…\n`);

  const results: Array<{ task: typeof tasks[number]; out: Awaited<ReturnType<typeof rewriteOne>> }> = [];
  for (let i = 0; i < tasks.length; i += concurrency) {
    const batch = tasks.slice(i, i + concurrency);
    const batchOut = await Promise.all(
      batch.map(async (t) => {
        const h1 = extractH1(t.post.content) || { h1: t.post.title, tagFull: "" };
        const lead = extractFirstParagraph(t.post.content) || { text: "", tagFull: "" };
        const out = await rewriteOne({
          slug: t.slug,
          topQueries: t.queries,
          currentTitle: t.post.metaTitle || t.post.title,
          currentMeta: t.post.metaDescription || "",
          currentH1: h1.h1,
          currentLead: lead.text,
        });
        return { task: t, out };
      })
    );
    results.push(...batchOut);
    process.stdout.write(`  batch ${i / concurrency + 1}/${Math.ceil(tasks.length / concurrency)} done\n`);
  }

  // 5. Diff + apply
  let applied = 0;
  let failed = 0;
  const diffs: any[] = [];

  for (const { task, out } of results) {
    console.log(`\n${"─".repeat(80)}`);
    console.log(`${task.slug}`);
    console.log(`  gap=${task.gap.toFixed(0)} missed | imp=${task.impressions} clk=${task.clicks} pos=${task.position.toFixed(1)}`);
    console.log(`  top query: "${task.topQuery}"`);
    if (!out) {
      console.log(`  ✗ REWRITE FAILED`);
      failed++;
      continue;
    }
    console.log(`\n  OLD title: ${task.post.metaTitle || task.post.title}`);
    console.log(`  NEW title: ${out.meta_title}  (${out.meta_title.length} chars)`);
    console.log(`\n  OLD meta:  ${(task.post.metaDescription || "").slice(0, 160)}`);
    console.log(`  NEW meta:  ${out.meta_description}  (${out.meta_description.length} chars)`);

    diffs.push({ slug: task.slug, old: { meta_title: task.post.metaTitle, meta_description: task.post.metaDescription }, new: out, gsc: { gap: task.gap, impressions: task.impressions, topQuery: task.topQuery } });

    if (APPLY) {
      // Rebuild content: swap H1 inner + first <p> inner
      let newContent = task.post.content;
      const h1Match = newContent.match(/(<h1[^>]*>)([\s\S]*?)(<\/h1>)/i);
      if (h1Match) {
        newContent = newContent.replace(h1Match[0], `${h1Match[1]}${out.h1}${h1Match[3]}`);
      }
      const pIdx = newContent.search(/<h1[^>]*>[\s\S]*?<\/h1>/i);
      const after = pIdx >= 0 ? newContent.slice(pIdx) : newContent;
      const pMatch = after.match(/(<p[^>]*>)([\s\S]*?)(<\/p>)/i);
      if (pMatch && pIdx >= 0) {
        const absoluteStart = pIdx + after.indexOf(pMatch[0]);
        newContent =
          newContent.slice(0, absoluteStart) +
          `${pMatch[1]}${out.lead_paragraph}${pMatch[3]}` +
          newContent.slice(absoluteStart + pMatch[0].length);
      }

      await db
        .update(blogPosts)
        .set({
          metaTitle: out.meta_title,
          metaDescription: out.meta_description,
          content: newContent,
          dateModified: new Date(),
        })
        .where(eq(blogPosts.id, task.post.id));
      applied++;
    }
  }

  fs.writeFileSync("/tmp/ctr-rewrites-2026-05.json", JSON.stringify(diffs, null, 2));

  console.log(`\n${"=".repeat(80)}`);
  console.log(`${APPLY ? `Applied ${applied} rewrites.` : `DRY RUN: ${results.length - failed} ready to apply.`}  Failed: ${failed}.`);
  console.log(`Diff log: /tmp/ctr-rewrites-2026-05.json`);
  console.log(`${"=".repeat(80)}\n`);
  process.exit(0);
})();
