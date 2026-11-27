/**
 * "Was this helpful?" feedback for blog posts.
 *
 * POST /api/blog/:postId/feedback  → { helpful: boolean }   (anonymous OK)
 * GET  /api/blog/:postId/feedback  → { helpful, notHelpful, total }
 *
 * Dedupe model:
 *   - Authenticated: (post_id, user_id) — partial unique WHERE user_id IS NOT NULL
 *   - Anonymous:     (post_id, ip_hash)  — partial unique WHERE user_id IS NULL
 *
 * Two different logged-in users behind the same NAT'd IP must NOT conflict, so
 * we leave ip_hash NULL on authed inserts and use a salted SHA-256 (with
 * SESSION_SECRET as salt) to make the anon hash less trivially spoofable.
 */
import express, { type Request, type Response } from "express";
import { z } from "zod";
import crypto from "crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { blogPostFeedback } from "@shared/schema";

const router = express.Router();

const Body = z.object({ helpful: z.boolean() });

function ipHashFor(req: Request, postId: string): string {
  const ip =
    (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
    req.socket.remoteAddress ||
    "unknown";
  const salt = process.env.SESSION_SECRET || "wbh-fallback-salt";
  return crypto.createHash("sha256").update(`${salt}::${ip}::${postId}`).digest("hex");
}

router.post("/:postId/feedback", async (req: Request, res: Response) => {
  const postId = String(req.params.postId);
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_payload" });
  const helpful = parsed.data.helpful;
  const userId =
    (req as any).user?.id ||
    (req as any).user?.claims?.sub ||
    null;

  try {
    if (userId) {
      // Authed path — ip_hash stays NULL so the anon partial index doesn't apply.
      await db
        .insert(blogPostFeedback)
        .values({ postId, userId, helpful, ipHash: null })
        .onConflictDoUpdate({
          target: [blogPostFeedback.postId, blogPostFeedback.userId],
          targetWhere: sql`user_id IS NOT NULL`,
          set: { helpful, createdAt: sql`now()` },
        });
    } else {
      // Anon path — userId stays NULL, conflict only against the anon partial index.
      const ipHash = ipHashFor(req, postId);
      await db
        .insert(blogPostFeedback)
        .values({ postId, userId: null, helpful, ipHash })
        .onConflictDoUpdate({
          target: [blogPostFeedback.postId, blogPostFeedback.ipHash],
          targetWhere: sql`user_id IS NULL`,
          set: { helpful, createdAt: sql`now()` },
        });
    }
    res.json({ ok: true });
  } catch (err: any) {
    console.error("[blog-feedback] insert failed:", err.message);
    res.status(500).json({ error: "save_failed" });
  }
});

router.get("/:postId/feedback", async (req: Request, res: Response) => {
  const postId = String(req.params.postId);
  try {
    const rows = await db
      .select({ helpful: blogPostFeedback.helpful })
      .from(blogPostFeedback)
      .where(eq(blogPostFeedback.postId, postId));
    const helpful = rows.filter((r) => r.helpful).length;
    const notHelpful = rows.length - helpful;
    res.json({ helpful, notHelpful, total: rows.length });
  } catch (err: any) {
    console.error("[blog-feedback] fetch failed:", err.message);
    res.status(500).json({ error: "fetch_failed" });
  }
});

export default router;
