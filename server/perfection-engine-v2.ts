/**
 * PERFECTION ENGINE v2
 *
 * Goes beyond meta-description tweaks. Detects thin sections in published
 * blog posts, regenerates them with an AI, scores EEAT/AEO/SEO on the actual
 * rendered HTML, and persists every run with a before/after snapshot so it
 * can be audited and reverted.
 */
import { db } from "./db";
import { blogPosts, perfectionRuns, type BlogPost } from "@shared/schema";
import { eq, and, desc, gte, sql } from "drizzle-orm";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { submitToIndexNow, submitToGoogle } from "./auto-indexing";

const BASE_URL = "https://washbizhub.com";
const THIN_PARAGRAPH_CHARS = 300;
const MIN_BODY_CHARS = 1500;

const gemini = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

export interface PerfectionScore {
  total: number; // 0-100
  seo: number;
  aeo: number;
  eeat: number;
  technical: number;
  notes: string[];
}

/**
 * Score a blog post on the actual content. This is real — not a UI mock.
 */
export function scoreBlogPost(post: Pick<BlogPost,
  "title" | "content" | "excerpt" | "metaTitle" | "metaDescription"
  | "focusKeyphrases" | "schemaMarkup" | "authorName" | "datePublished"
  | "dateModified" | "featuredImage" | "ogImage"
>): PerfectionScore {
  const notes: string[] = [];
  const content = post.content || "";
  const wordCount = content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;

  // ---- SEO (25 pts) ----
  let seo = 0;
  if (post.metaTitle && post.metaTitle.length >= 40 && post.metaTitle.length <= 65) seo += 5;
  else notes.push(`metaTitle ${post.metaTitle?.length ?? 0} chars (target 40-65)`);
  if (post.metaDescription && post.metaDescription.length >= 130 && post.metaDescription.length <= 165) seo += 5;
  else notes.push(`metaDescription ${post.metaDescription?.length ?? 0} chars (target 130-165)`);
  const kw = Array.isArray(post.focusKeyphrases) ? (post.focusKeyphrases as string[])[0] : null;
  if (kw && content.toLowerCase().includes(kw.toLowerCase())) seo += 5;
  else if (kw) notes.push(`Primary keyword "${kw}" missing in body`);
  if (wordCount >= 1200) seo += 5; else notes.push(`Body only ${wordCount} words (target 1200+)`);
  if (/<h2[^>]*>/i.test(content) && /<h3[^>]*>/i.test(content)) seo += 5;
  else notes.push("Missing H2/H3 heading structure");

  // ---- AEO (25 pts) — Answer Engine Optimization ----
  let aeo = 0;
  if (/<(ul|ol)[^>]*>/i.test(content)) aeo += 5; else notes.push("No lists (poor for snippets)");
  if (/<table[^>]*>/i.test(content)) aeo += 5; else notes.push("No comparison tables");
  // FAQ detection
  if (/(FAQ|Frequently Asked|Questions)/i.test(content) || /<h[23][^>]*>[^<]*\?[^<]*<\/h[23]>/i.test(content)) aeo += 5;
  else notes.push("No FAQ section");
  // Direct-answer paragraphs (short paragraph right after H2 question)
  if (/<h2[^>]*>[^<]*\?[^<]*<\/h2>\s*<p[^>]*>[^<]{40,300}<\/p>/i.test(content)) aeo += 5;
  else notes.push("No direct-answer paragraphs after question H2s");
  if (post.schemaMarkup && Object.keys(post.schemaMarkup as object).length > 0) aeo += 5;
  else notes.push("No schema.org markup");

  // ---- EEAT (25 pts) ----
  let eeat = 0;
  if (post.authorName && post.authorName !== "WashBizHub Research Team") eeat += 5;
  else if (post.authorName) eeat += 3;
  else notes.push("No author byline");
  if (post.datePublished) eeat += 3;
  if (post.dateModified) {
    const ageDays = (Date.now() - new Date(post.dateModified).getTime()) / 86400000;
    if (ageDays < 90) eeat += 5;
    else if (ageDays < 365) eeat += 3;
    else notes.push(`Last updated ${Math.round(ageDays)} days ago`);
  }
  if (/(source|study|report|according to|research)/i.test(content)) eeat += 5;
  else notes.push("No external citations or sources");
  if (/<a[^>]*href=["'][^"']*washbizhub[^"']*["']/i.test(content) || /<a[^>]*href=["']\//i.test(content)) eeat += 4;
  else notes.push("No internal links");
  if (post.featuredImage) eeat += 3; else notes.push("No featured image");

  // ---- Technical (25 pts) ----
  let technical = 0;
  if (post.ogImage) technical += 5; else notes.push("No OG image");
  if (post.excerpt && post.excerpt.length >= 100) technical += 5; else notes.push("Excerpt too short");
  // Thin paragraphs
  const paragraphs = (content.match(/<p[^>]*>[\s\S]*?<\/p>/gi) || []).map(p => p.replace(/<[^>]+>/g, "").trim());
  const thinCount = paragraphs.filter(p => p.length > 0 && p.length < THIN_PARAGRAPH_CHARS).length;
  const thinRatio = paragraphs.length > 0 ? thinCount / paragraphs.length : 0;
  if (thinRatio < 0.3) technical += 5;
  else notes.push(`${thinCount}/${paragraphs.length} paragraphs are thin (<300 chars)`);
  if (content.length >= MIN_BODY_CHARS) technical += 5;
  if (!/<h1/i.test(content)) technical += 5; // H1 should come from page, not content body
  else notes.push("Body contains <h1> (should be page-level only)");

  return {
    seo,
    aeo,
    eeat,
    technical,
    total: seo + aeo + eeat + technical,
    notes,
  };
}

/**
 * Find published posts that are below the score threshold and queue rewrites.
 * Returns ids that were touched.
 */
export async function detectThinPosts(maxScore = 70, limit = 20): Promise<BlogPost[]> {
  const posts = await db.select()
    .from(blogPosts)
    .where(eq(blogPosts.published, true))
    .orderBy(desc(blogPosts.dateModified))
    .limit(200);

  return posts.filter(p => scoreBlogPost(p).total < maxScore).slice(0, limit);
}

/**
 * Rewrite thin paragraphs in a post using Gemini, then re-score and persist diff.
 * Returns the perfection_run row id.
 */
export async function perfectBlogPost(postId: string, opts: {
  trigger?: "auto" | "manual" | "scheduled";
  triggeredBy?: string;
  dryRun?: boolean;
} = {}): Promise<{ runId: string; before: PerfectionScore; after: PerfectionScore; changed: boolean }> {
  const [post] = await db.select().from(blogPosts).where(eq(blogPosts.id, postId)).limit(1);
  if (!post) throw new Error("Post not found");

  const before = scoreBlogPost(post);
  const beforeSnapshot = {
    title: post.title,
    metaTitle: post.metaTitle,
    metaDescription: post.metaDescription,
    excerpt: post.excerpt,
    content: post.content,
    dateModified: post.dateModified,
  };

  const updates: Partial<BlogPost> = {};
  const changes: { field: string; reason: string }[] = [];

  // 1. Fix thin metaDescription
  if (!post.metaDescription || post.metaDescription.length < 130 || post.metaDescription.length > 165) {
    const kw = Array.isArray(post.focusKeyphrases) ? (post.focusKeyphrases as string[])[0] : "laundromat";
    const desc = `${post.title.replace(/\s*[\|\-—].*$/, "")} — ${post.excerpt?.slice(0, 100) || `Practical ${kw} guidance`}. Use WashBizHub to plan, score, and underwrite the deal.`;
    updates.metaDescription = desc.slice(0, 162);
    changes.push({ field: "metaDescription", reason: "Out-of-range length" });
  }

  // 2. Rewrite thin paragraphs with Gemini
  if (gemini && !opts.dryRun) {
    const paragraphs = post.content.match(/<p[^>]*>[\s\S]*?<\/p>/gi) || [];
    const thin = paragraphs
      .map((html, idx) => ({ idx, html, text: html.replace(/<[^>]+>/g, "").trim() }))
      .filter(p => p.text.length > 30 && p.text.length < THIN_PARAGRAPH_CHARS)
      .slice(0, 3); // cap to 3 rewrites per run for cost control

    if (thin.length > 0) {
      let newContent = post.content;
      for (const p of thin) {
        try {
          const kw = Array.isArray(post.focusKeyphrases) ? (post.focusKeyphrases as string[])[0] : "";
          const prompt = `You are a senior laundromat-industry editor. Expand the following paragraph to 2-3 sentences (180-280 characters total), keeping the same meaning, adding specific facts/numbers where reasonable, and naturally incorporating the keyword "${kw}" if it fits. Output ONLY the rewritten paragraph as plain HTML wrapped in <p>...</p>, no markdown, no commentary.\n\nOriginal:\n${p.html}`;
          const model = gemini.getGenerativeModel({ model: "gemini-2.5-flash" });
          const result = await model.generateContent(prompt);
          const rewritten = (result.response.text() || "").trim();
          if (rewritten.startsWith("<p") && rewritten.endsWith("</p>") && rewritten.length > p.html.length) {
            newContent = newContent.replace(p.html, rewritten);
            changes.push({ field: `paragraph_${p.idx}`, reason: `Expanded ${p.text.length}→${rewritten.replace(/<[^>]+>/g, "").length} chars` });
          }
        } catch (e) {
          console.warn(`[Perfection v2] paragraph rewrite failed for post ${postId}:`, e);
        }
      }
      if (newContent !== post.content) {
        updates.content = newContent;
      }
    }
  }

  // 3. Always touch dateModified if anything changed
  let changed = Object.keys(updates).length > 0;
  if (changed) {
    updates.dateModified = new Date();
    if (!opts.dryRun) {
      await db.update(blogPosts).set(updates).where(eq(blogPosts.id, postId));
    }
  }

  // 4. Re-score
  const afterPost = { ...post, ...updates };
  const after = scoreBlogPost(afterPost);

  // 5. Log perfection run
  const [run] = await db.insert(perfectionRuns).values({
    targetType: "blog_post",
    targetId: postId,
    targetUrl: `${BASE_URL}/blog/${post.slug}`,
    stage: changes.some(c => c.field.startsWith("paragraph")) ? "body" : "meta",
    trigger: opts.trigger || "manual",
    beforeScore: before.total,
    afterScore: after.total,
    beforeSnapshot,
    afterSnapshot: { ...beforeSnapshot, ...updates },
    changesSummary: changes.length > 0
      ? changes.map(c => `${c.field}: ${c.reason}`).join("; ")
      : "No changes — already meeting thresholds",
    changesJson: { changes, beforeNotes: before.notes, afterNotes: after.notes },
    status: changed ? "applied" : "applied",
    triggeredBy: opts.triggeredBy || "system",
  }).returning();

  // 6. Notify search engines if content was published-modified
  if (changed && !opts.dryRun) {
    submitToIndexNow([`${BASE_URL}/blog/${post.slug}`]).catch(() => {});
    submitToGoogle(`${BASE_URL}/blog/${post.slug}`).catch(() => {});
  }

  return { runId: run.id, before, after, changed };
}

/**
 * Revert a perfection run by restoring beforeSnapshot.
 */
export async function revertPerfectionRun(runId: string): Promise<boolean> {
  const [run] = await db.select().from(perfectionRuns).where(eq(perfectionRuns.id, runId)).limit(1);
  if (!run || run.status !== "applied" || run.targetType !== "blog_post" || !run.targetId) return false;

  const snap = run.beforeSnapshot as any;
  if (!snap) return false;

  await db.update(blogPosts)
    .set({
      title: snap.title,
      metaTitle: snap.metaTitle,
      metaDescription: snap.metaDescription,
      excerpt: snap.excerpt,
      content: snap.content,
      dateModified: snap.dateModified ? new Date(snap.dateModified) : new Date(),
    })
    .where(eq(blogPosts.id, run.targetId));

  await db.update(perfectionRuns)
    .set({ status: "reverted", revertedAt: new Date() })
    .where(eq(perfectionRuns.id, runId));

  return true;
}

/**
 * Run a full pass over thin posts. Capped to avoid API blowups.
 */
export async function runBatchPerfection(opts: { limit?: number; trigger?: "auto" | "scheduled" } = {}): Promise<{
  scanned: number;
  improved: number;
  unchanged: number;
  errors: number;
  totalScoreDelta: number;
}> {
  const targets = await detectThinPosts(70, opts.limit ?? 5);
  let improved = 0, unchanged = 0, errors = 0, delta = 0;

  for (const post of targets) {
    try {
      const r = await perfectBlogPost(post.id, { trigger: opts.trigger || "auto", triggeredBy: "system" });
      if (r.changed) {
        improved++;
        delta += (r.after.total - r.before.total);
      } else {
        unchanged++;
      }
    } catch (e) {
      errors++;
      console.warn("[Perfection v2] batch run error:", e);
    }
  }

  return { scanned: targets.length, improved, unchanged, errors, totalScoreDelta: delta };
}

/**
 * Recent runs for dashboard display.
 */
export async function getRecentRuns(limit = 50) {
  return db.select()
    .from(perfectionRuns)
    .orderBy(desc(perfectionRuns.runAt))
    .limit(limit);
}

/**
 * Aggregated stats for the command bar.
 */
export async function getPerfectionStats() {
  const dayAgo = new Date(Date.now() - 86400000);
  const recent = await db.select().from(perfectionRuns).where(gte(perfectionRuns.runAt, dayAgo));
  const improved = recent.filter(r => (r.afterScore ?? 0) > (r.beforeScore ?? 0)).length;
  const totalDelta = recent.reduce((acc, r) => acc + ((r.afterScore ?? 0) - (r.beforeScore ?? 0)), 0);
  const lastRun = recent[0]?.runAt ?? null;
  return {
    runs24h: recent.length,
    postsImproved24h: improved,
    totalScoreDelta24h: totalDelta,
    lastRunAt: lastRun,
  };
}
