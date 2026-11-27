/**
 * CONTENT FRESHENER
 * Monthly Gemini Flash service that lightly refreshes blog post content
 * to maintain search ranking freshness signals for all 800+ posts.
 *
 * Strategy:
 * - Processes BATCH_SIZE posts per daily run
 * - ~20 posts/day = full 852-post library refreshed in ~43 days, then restarts
 * - Uses gemini-2.5-flash (virtually free)
 * - Updates date_modified, submits freshened slugs to IndexNow
 * - Never re-freshens a post within 25 days
 * - Sanity-checks output length to prevent AI hallucination replacing content
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import { db } from "./db";
import { sql } from "drizzle-orm";
import { submitBlogPostsToIndexNow } from "./auto-indexing";

if (!process.env.GEMINI_API_KEY) {
  console.warn("[FRESHENER] GEMINI_API_KEY not set — content freshener disabled");
}

const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const BATCH_SIZE = 20;
const DAILY_INTERVAL_MS = 24 * 60 * 60 * 1000;
const FRESHNESS_WINDOW_MS = 25 * 24 * 60 * 60 * 1000; // don't re-freshen within 25 days
const INTER_REQUEST_DELAY_MS = 800; // ms between Gemini calls

let isRunning = false;
let dailyTimerId: NodeJS.Timeout | null = null;

// ─── Core freshener function ────────────────────────────────────────────────

async function freshenPostContent(post: {
  id: number;
  title: string;
  slug: string;
  content: string;
}): Promise<string | null> {
  if (!genAI) return null;

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.toLocaleString("default", { month: "long" });

    const prompt = `You are an expert content editor for WashBizHub, the #1 laundromat industry platform.

Your task: lightly freshen this blog post for ${currentMonth} ${currentYear} to maintain Google ranking freshness and improve internal SEO.

STRICT RULES — follow exactly:
1. DO NOT rewrite, restructure, or significantly change any content
2. Make these specific minimal updates:
   - Replace obvious outdated year references (e.g. "In 2024" → "In ${currentYear}" where factually appropriate)
   - In the very first paragraph, naturally work in "${currentMonth} ${currentYear}" OR "${currentYear}" once if not already present
   - If the post has a "last updated" or "as of [year]" phrase, update it to ${currentYear}
3. INTERNAL LINKING — if the post mentions any of these topics without linking to them, add ONE relevant internal link (max 2 new links per post):
   - Starting/buying a laundromat → <a href="/cleanbi-explorer">CLEANBI Explorer</a>
   - Equipment or machines → <a href="/equipment">Equipment Hub</a>
   - Listing or marketplace → <a href="/marketplace">Laundromat Marketplace</a>
   - Troubleshooting or repair → <a href="/service-guy-ai">Service Guy AI</a>
   - Funding or financing → <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry">equipment financing</a>
   - Location analysis or demographics → <a href="/cleanbi-explorer">location analysis tool</a>
   - Business valuation → <a href="/valuation-calculator">valuation calculator</a>
   - Due diligence → <a href="/analyze-listing">Analyze Any Listing</a>
   Only add links where they flow naturally in existing sentences. Never force a link.
4. Return ONLY the updated HTML — no markdown, no explanation, no preamble
5. Preserve every HTML tag, class attribute, href, and data attribute exactly as-is
6. If the content already feels current and no changes are warranted, return it unchanged

POST TITLE: ${post.title}

CONTENT (first 10,000 chars):
${post.content.slice(0, 10000)}`;

    const result = await model.generateContent(prompt);
    const updated = result.response.text().trim();

    // Safety: reject if output is drastically shorter or longer than input
    const inputLen = Math.min(post.content.length, 10000);
    const outputLen = updated.length;
    const ratio = outputLen / inputLen;

    if (ratio < 0.6 || ratio > 1.5) {
      console.warn(
        `[FRESHENER] Skipping ${post.slug} — output length ratio suspicious (${ratio.toFixed(2)})`
      );
      return null;
    }

    // Safety: reject if output looks like a refusal or preamble
    if (
      updated.startsWith("I cannot") ||
      updated.startsWith("I'm sorry") ||
      updated.startsWith("```") ||
      updated.length < 200
    ) {
      console.warn(`[FRESHENER] Skipping ${post.slug} — output looks like a refusal`);
      return null;
    }

    return updated;
  } catch (err: any) {
    const msg: string = err?.message ?? String(err);
    // Fatal upstream conditions — re-throw so the batch runner aborts the
    // whole run instead of marching through 19 more posts that will all fail
    // the exact same way and spam the logs.
    //   403 "denied access" → key revoked / billing disabled — needs a human
    //   429 "quota"          → daily free-tier quota gone — won't recover today
    if (/\b403\b|denied access|API key not valid|PERMISSION_DENIED/i.test(msg)) {
      const e: any = new Error(`FRESHENER_FATAL_403: ${msg}`);
      e.fatal = true;
      throw e;
    }
    if (/\b429\b|quota|RESOURCE_EXHAUSTED|rate.?limit/i.test(msg)) {
      const e: any = new Error(`FRESHENER_FATAL_429: ${msg}`);
      e.fatal = true;
      throw e;
    }
    console.error(`[FRESHENER] Gemini error on ${post.slug}:`, msg);
    return null;
  }
}

// ─── Batch runner ────────────────────────────────────────────────────────────

async function runBatch(): Promise<void> {
  if (isRunning) {
    console.log("[FRESHENER] Batch already in progress — skipping");
    return;
  }

  isRunning = true;
  const cutoffDate = new Date(Date.now() - FRESHNESS_WINDOW_MS);

  try {
    const result = await db.execute(sql`
      SELECT id, title, slug, content, meta_description
      FROM blog_posts
      WHERE status = 'published'
        AND (date_modified IS NULL OR date_modified < ${cutoffDate.toISOString()})
      ORDER BY
        CASE WHEN date_modified IS NULL THEN 0 ELSE 1 END,
        date_modified ASC
      LIMIT ${BATCH_SIZE}
    `);

    const posts = result.rows as Array<{
      id: number;
      title: string;
      slug: string;
      content: string;
      meta_description: string | null;
    }>;

    if (posts.length === 0) {
      console.log("[FRESHENER] All posts are fresh — nothing to do today");
      return;
    }

    console.log(`[FRESHENER] Starting batch: ${posts.length} posts`);
    const freshSlugs: string[] = [];
    const currentYear = new Date().getFullYear();

    for (const post of posts) {
      let updatedContent: string | null;
      try {
        updatedContent = await freshenPostContent(post);
      } catch (err: any) {
        if (err?.fatal) {
          // Gemini key revoked or daily quota gone — stop the batch entirely.
          // The next 24h tick will retry naturally if conditions have changed.
          console.warn(
            `[FRESHENER] Aborting batch after ${freshSlugs.length}/${posts.length} posts — ${err.message}`,
          );
          break;
        }
        // Unknown error — log and skip this post but continue the batch.
        console.error(`[FRESHENER] Unexpected error on ${post.slug}:`, err?.message ?? err);
        updatedContent = null;
      }

      let metaUpdate = post.meta_description;
      if (metaUpdate) {
        const prevYears = new RegExp(`\\b(20[2-9]\\d)\\b`, "g");
        metaUpdate = metaUpdate.replace(prevYears, (match) => {
          const yr = parseInt(match);
          return yr < currentYear ? String(currentYear) : match;
        });
      }

      const contentChanged = updatedContent && updatedContent !== post.content;
      const metaChanged = metaUpdate && metaUpdate !== post.meta_description;

      if (contentChanged || metaChanged) {
        await db.execute(sql`
          UPDATE blog_posts
          SET content = ${contentChanged ? updatedContent : post.content},
              meta_description = ${metaUpdate || post.meta_description},
              date_modified = NOW()
          WHERE id = ${post.id}
        `);
        console.log(`[FRESHENER] ✓ ${contentChanged ? "Content + " : ""}${metaChanged ? "Meta + " : ""}date updated: ${post.slug}`);
      } else {
        await db.execute(sql`
          UPDATE blog_posts
          SET date_modified = NOW()
          WHERE id = ${post.id}
        `);
        console.log(`[FRESHENER] ✓ Date signal bumped (no content changes): ${post.slug}`);
      }

      freshSlugs.push(post.slug);

      // Throttle Gemini calls
      await new Promise((r) => setTimeout(r, INTER_REQUEST_DELAY_MS));
    }

    // Submit all freshened slugs to IndexNow in one batch
    if (freshSlugs.length > 0) {
      try {
        await submitBlogPostsToIndexNow(freshSlugs);
        console.log(`[FRESHENER] ✓ IndexNow: ${freshSlugs.length} URLs submitted`);
      } catch (err) {
        console.error("[FRESHENER] IndexNow submission error:", err);
      }
    }

    console.log(`[FRESHENER] Batch complete — ${freshSlugs.length} posts freshened`);
  } catch (err) {
    console.error("[FRESHENER] Batch runner error:", err);
  } finally {
    isRunning = false;
  }
}

// ─── Public API ──────────────────────────────────────────────────────────────

export function startContentFreshener(): void {
  if (!genAI) {
    console.warn("[FRESHENER] Disabled — no GEMINI_API_KEY");
    return;
  }

  if (process.env.ENABLE_CONTENT_FRESHENER !== "1") {
    console.log("[FRESHENER] Disabled — set ENABLE_CONTENT_FRESHENER=1 on ONE dedicated instance to enable (prevents per-instance Gemini quota burn on Autoscale + dev)");
    return;
  }

  console.log("[FRESHENER] Starting — 20 posts/day, full library refreshed every ~43 days");

  // First run: 3 minutes after startup (let server fully boot)
  setTimeout(() => runBatch(), 3 * 60 * 1000);

  // Then every 24 hours
  dailyTimerId = setInterval(() => runBatch(), DAILY_INTERVAL_MS);
}

export function stopContentFreshener(): void {
  if (dailyTimerId) {
    clearInterval(dailyTimerId);
    dailyTimerId = null;
  }
}

/** Manual trigger — called from admin API route */
export async function triggerFreshenerBatch(): Promise<{
  started: boolean;
  message: string;
}> {
  if (isRunning) {
    return { started: false, message: "Batch already in progress" };
  }
  runBatch().catch(console.error); // fire-and-forget
  return { started: true, message: `Processing next ${BATCH_SIZE} posts with Gemini Flash` };
}

export async function getFreshenerStatus(): Promise<{
  isRunning: boolean;
  postsStale: number;
  postsTotal: number;
  nextRunApprox: string;
}> {
  const cutoffDate = new Date(Date.now() - FRESHNESS_WINDOW_MS);

  const [staleResult, totalResult] = await Promise.all([
    db.execute(sql`
      SELECT COUNT(*) AS count FROM blog_posts
      WHERE status = 'published'
        AND (date_modified IS NULL OR date_modified < ${cutoffDate.toISOString()})
    `),
    db.execute(sql`SELECT COUNT(*) AS count FROM blog_posts WHERE status = 'published'`),
  ]);

  const stale = parseInt((staleResult.rows[0] as any)?.count ?? "0");
  const total = parseInt((totalResult.rows[0] as any)?.count ?? "0");
  const daysToComplete = Math.ceil(stale / BATCH_SIZE);

  return {
    isRunning,
    postsStale: stale,
    postsTotal: total,
    nextRunApprox:
      stale === 0 ? "All fresh!" : `~${daysToComplete} day(s) to complete current cycle`,
  };
}
