import { Router } from "express";
import { z } from "zod";
import { eq, and, desc, sql } from "drizzle-orm";
import { db } from "../db";
import { reviews } from "@shared/schema";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { unifiedAuth } from "../services/unified-auth";

const router = Router();

const ALLOWED_TARGETS = new Set([
  "cleanbi_report",
  "acquisition_memo",
  "service_guy_diagnosis",
  "consulting_session",
  "equipment_listing",
  "laundromat_listing",
  "vendor",
  "broker",
  "course",
  "calculator",
]);

const submitSchema = z.object({
  targetType: z.string().min(2).max(48).refine((v) => ALLOWED_TARGETS.has(v), "Unknown target type"),
  targetId:   z.string().min(1).max(256),
  rating:     z.number().int().min(1).max(5),
  comment:    z.string().trim().max(600).optional(),
});

router.post(
  "/reviews",
  rateLimitMiddleware(15, 60 * 60 * 1000, "review-submit"),
  async (req, res) => {
    try {
      const parsed = submitSchema.parse(req.body);
      const authResult = await unifiedAuth.authenticate(req).catch(() => ({ authenticated: false, user: undefined }));
      const currentUser = authResult.authenticated ? authResult.user : null;
      const userId = currentUser?.id ?? null;

      const trimmedComment = parsed.comment && parsed.comment.length > 0 ? parsed.comment : null;

      if (userId) {
        const existing = await db
          .select({ id: reviews.id })
          .from(reviews)
          .where(
            and(
              eq(reviews.targetType, parsed.targetType),
              eq(reviews.targetId, parsed.targetId),
              eq(reviews.userId, userId),
            ),
          )
          .limit(1);
        if (existing.length > 0) {
          return res.status(200).json({ ok: true, alreadyReviewed: true });
        }
      }

      const [row] = await db
        .insert(reviews)
        .values({
          userId,
          targetType: parsed.targetType,
          targetId:   parsed.targetId,
          rating:     parsed.rating,
          content:    trimmedComment ?? "",
          verified:   userId !== null,
        })
        .returning({ id: reviews.id });

      return res.status(201).json({ ok: true, id: row.id });
    } catch (err: any) {
      if (err?.issues) return res.status(400).json({ error: err.issues[0]?.message ?? "Invalid review" });
      console.error("[reviews] submit failed", err);
      return res.status(500).json({ error: "Could not save review" });
    }
  },
);

// Showcase: best (4-5 star) reviews with non-empty comments across ALL targets
// of a given type. Powers landing-page social proof — "what operators are saying
// about CLEANBI / Memo / Service Guy". Cached softly via short max-age.
router.get(
  "/reviews/:targetType/showcase",
  rateLimitMiddleware(120, 60 * 1000, "review-showcase"),
  async (req, res) => {
    try {
      const { targetType } = req.params;
      if (!ALLOWED_TARGETS.has(targetType)) {
        return res.status(400).json({ error: "Unknown target type" });
      }
      const limit = Math.min(parseInt(String(req.query.limit ?? "6"), 10) || 6, 12);

      const rows = await db
        .select({
          rating:    reviews.rating,
          content:   reviews.content,
          createdAt: reviews.createdAt,
          verified:  reviews.verified,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.targetType, targetType),
            sql`${reviews.rating} >= 4`,
            sql`length(coalesce(${reviews.content}, '')) >= 12`,
          ),
        )
        .orderBy(desc(reviews.createdAt))
        .limit(limit);

      res.set("Cache-Control", "public, max-age=120");
      // PRIVACY: never expose targetId on the public showcase. CLEANBI uses
      // raw addresses as targetId; even a 28-char slice leaks PII to anon
      // users. The client doesn't need it for social proof anyway.
      return res.json({
        items: rows.map((r) => ({
          rating:    r.rating,
          comment:   (r.content ?? "").slice(0, 280),
          verified:  r.verified,
          createdAt: r.createdAt,
        })),
      });
    } catch (err) {
      console.error("[reviews] showcase failed", err);
      return res.status(500).json({ error: "Could not load showcase" });
    }
  },
);

router.get("/reviews/:targetType/:targetId/summary", rateLimitMiddleware(120, 60 * 1000, "review-summary"), async (req, res) => {
  try {
    const { targetType, targetId } = req.params;
    if (!ALLOWED_TARGETS.has(targetType)) {
      return res.status(400).json({ error: "Unknown target type" });
    }

    const [agg] = await db
      .select({
        count: sql<number>`count(*)::int`,
        avg:   sql<number>`coalesce(avg(${reviews.rating}), 0)::float`,
      })
      .from(reviews)
      .where(and(eq(reviews.targetType, targetType), eq(reviews.targetId, targetId)));

    const recent = await db
      .select({
        rating:    reviews.rating,
        content:   reviews.content,
        createdAt: reviews.createdAt,
        verified:  reviews.verified,
      })
      .from(reviews)
      .where(and(eq(reviews.targetType, targetType), eq(reviews.targetId, targetId)))
      .orderBy(desc(reviews.createdAt))
      .limit(3);

    return res.json({
      count: agg?.count ?? 0,
      avg:   Number((agg?.avg ?? 0).toFixed(2)),
      recent: recent.map((r) => ({
        rating:    r.rating,
        comment:   r.content?.slice(0, 240) ?? "",
        verified:  r.verified,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    console.error("[reviews] summary failed", err);
    return res.status(500).json({ error: "Could not load review summary" });
  }
});

export default router;
