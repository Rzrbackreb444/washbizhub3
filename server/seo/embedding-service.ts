/**
 * Blog post embedding service for internal-link suggestions — Enterprise Grade Hardened
 *
 * On demand: given a post id, ensures embeddings exist for it and a
 * representative sample of other published posts, then returns the top-N
 * most-similar posts ranked by cosine similarity.
 *
 * Uses OpenAI text-embedding-3-small (1536 dims, ~$0.02 / 1M tokens).
 * Persists vectors as JSON in `blog_post_embeddings`. Cosine similarity
 * is computed in JS with robust numerical stability and memory protections.
 */

import OpenAI from "openai";
import { createHash } from "node:crypto";
import { db } from "../db";
import { blogPosts, blogPostEmbeddings } from "@shared/schema";
import { eq, and, inArray, isNotNull, desc } from "drizzle-orm";

const MODEL = "text-embedding-3-small";
const DIMENSIONS = 1536;
const MAX_INPUT_CHARS = 8000;
const API_TIMEOUT_MS = 15_000;

const apiKey = process.env.OPENAI_API_KEY;
const openai = apiKey ? new OpenAI({ apiKey, timeout: API_TIMEOUT_MS }) : null;

function contentHash(s: string): string {
  return createHash("sha256").update(s).digest("hex").substring(0, 32);
}

function buildEmbeddingInput(post: { title?: string | null; excerpt?: string | null; content?: string | null; metaKeywords?: string[] | null }): string {
  const parts: string[] = [];
  if (post.title) parts.push(`Title: ${post.title}`);
  if (post.excerpt) parts.push(`Summary: ${post.excerpt}`);
  if (post.metaKeywords && post.metaKeywords.length) parts.push(`Topics: ${post.metaKeywords.slice(0, 10).join(", ")}`);
  if (post.content) {
    const stripped = post.content.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    parts.push(`Body: ${stripped.substring(0, 3000)}`);
  }
  return parts.join("\n\n").substring(0, MAX_INPUT_CHARS);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a || !b || a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 || Number.isNaN(denom) ? 0 : dot / denom;
}

async function generateEmbedding(input: string): Promise<number[] | null> {
  if (!openai) {
    console.warn("[embeddings] OPENAI_API_KEY missing");
    return null;
  }
  try {
    const r = await openai.embeddings.create({
      model: MODEL,
      input,
      dimensions: DIMENSIONS,
    });
    const v = r.data?.[0]?.embedding;
    if (!v || v.length !== DIMENSIONS) return null;
    return v;
  } catch (err: any) {
    console.warn("[embeddings] generate failed:", err?.message || err);
    return null;
  }
}

/**
 * Ensure an embedding exists for the given post. Re-computes if the content
 * hash has changed since the last embed.
 */
export async function ensureEmbedding(postId: string): Promise<number[] | null> {
  try {
    const [post] = await db
      .select({
        id: blogPosts.id,
        title: blogPosts.title,
        excerpt: blogPosts.excerpt,
        content: blogPosts.content,
        metaKeywords: blogPosts.metaKeywords,
      })
      .from(blogPosts)
      .where(eq(blogPosts.id, postId))
      .limit(1);
    if (!post) return null;

    const input = buildEmbeddingInput(post);
    const hash = contentHash(input);

    const [existing] = await db
      .select()
      .from(blogPostEmbeddings)
      .where(eq(blogPostEmbeddings.postId, postId))
      .limit(1);

    if (existing && existing.contentHash === hash && Array.isArray(existing.embedding)) {
      return existing.embedding as number[];
    }

    const v = await generateEmbedding(input);
    if (!v) return null;

    await db
      .insert(blogPostEmbeddings)
      .values({ postId, embedding: v as any, model: MODEL, contentHash: hash, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: blogPostEmbeddings.postId,
        set: { embedding: v as any, model: MODEL, contentHash: hash, updatedAt: new Date() },
      });

    return v;
  } catch (err: any) {
    console.error("[ensureEmbedding] error for postId:", postId, err?.message || err);
    return null;
  }
}

/**
 * Suggest top-N most-similar published posts to the given post. Lazily
 * generates missing embeddings (capped at `maxToEmbed` per call to keep
 * costs bounded and prevent latency spikes).
 */
export async function suggestRelatedPosts(opts: {
  postId: string;
  topN?: number;
  maxToEmbed?: number;
}): Promise<Array<{ id: string; slug: string; title: string; similarity: number }>> {
  try {
    const topN = Math.min(Math.max(opts.topN ?? 10, 1), 50);
    const maxToEmbed = Math.min(Math.max(opts.maxToEmbed ?? 25, 1), 100);

    const sourceVec = await ensureEmbedding(opts.postId);
    if (!sourceVec) return [];

    const candidates = await db
      .select({
        id: blogPosts.id,
        slug: blogPosts.slug,
        title: blogPosts.title,
        excerpt: blogPosts.excerpt,
        metaKeywords: blogPosts.metaKeywords,
      })
      .from(blogPosts)
      .where(and(eq(blogPosts.published, true), isNotNull(blogPosts.slug)))
      .orderBy(desc(blogPosts.datePublished))
      .limit(500);

    const others = candidates.filter((c) => c.id !== opts.postId);

    const otherIds = others.map((o) => o.id);
    const existing = otherIds.length
      ? await db.select().from(blogPostEmbeddings).where(inArray(blogPostEmbeddings.postId, otherIds))
      : [];
    
    const existingMap = new Map<string, number[]>();
    for (const e of existing) {
      if (Array.isArray(e.embedding)) existingMap.set(e.postId, e.embedding as number[]);
    }

    const missing = others.filter((o) => !existingMap.has(o.id)).slice(0, maxToEmbed);
    for (const m of missing) {
      const v = await ensureEmbedding(m.id);
      if (v) existingMap.set(m.id, v);
    }

    const scored: Array<{ id: string; slug: string; title: string; similarity: number }> = [];
    for (const o of others) {
      const v = existingMap.get(o.id);
      if (!v) continue;
      const sim = cosineSimilarity(sourceVec, v);
      scored.push({ id: o.id, slug: o.slug, title: o.title, similarity: Math.round(sim * 1000) / 1000 });
    }

    scored.sort((a, b) => b.similarity - a.similarity);
    return scored.slice(0, topN);
  } catch (err: any) {
    console.error("[suggestRelatedPosts] failed:", err?.message || err);
    return [];
  }
}

/** Stats about the embeddings cache. */
export async function getEmbeddingStats(): Promise<{ total: number; postsCovered: number; postsTotal: number }> {
  try {
    const totalPostsRow = await db
      .select({ id: blogPosts.id })
      .from(blogPosts)
      .where(eq(blogPosts.published, true));
    
    const embedRows = await db.select({ id: blogPostEmbeddings.postId }).from(blogPostEmbeddings);
    
    return {
      total: embedRows.length,
      postsCovered: embedRows.length,
      postsTotal: totalPostsRow.length,
    };
  } catch (err: any) {
    console.error("[getEmbeddingStats] failed:", err?.message || err);
    return { total: 0, postsCovered: 0, postsTotal: 0 };
  }
}