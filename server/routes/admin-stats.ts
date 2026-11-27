/**
 * Admin stats endpoints — forum metrics and academy enrollment metrics.
 *
 * GET /api/admin/forum/stats     → topic count, active users, replies this month, recent topics
 * GET /api/admin/academy/stats   → enrollment counts per academy, revenue, recent enrollments
 *
 * Read-only, requireAdmin gated. Powers admin/forum.tsx and admin/courses.tsx.
 */
import express, { type Request, type Response } from "express";
import { sql, gte, desc } from "drizzle-orm";
import { db } from "../db";
import { forumTopics, forumReplies, users, reportPurchases } from "@shared/schema";
import { requireAdmin } from "../admin-routes";

const router = express.Router();

router.get("/forum/stats", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const monthAgo = new Date(Date.now() - 30 * 24 * 3600 * 1000);

    const [{ totalTopics }] = await db
      .select({ totalTopics: sql<number>`count(*)::int` })
      .from(forumTopics);

    const activeRows = await db
      .select({ userId: forumReplies.userId })
      .from(forumReplies)
      .where(gte(forumReplies.createdAt, monthAgo))
      .groupBy(forumReplies.userId);
    const activeUsers = activeRows.length;

    const [{ postsThisMonth }] = await db
      .select({ postsThisMonth: sql<number>`count(*)::int` })
      .from(forumReplies)
      .where(gte(forumReplies.createdAt, monthAgo));

    const recent = await db
      .select({
        id: forumTopics.id,
        title: forumTopics.title,
        slug: forumTopics.slug,
        userId: forumTopics.userId,
        replyCount: forumTopics.replyCount,
        lastActivityAt: forumTopics.lastActivityAt,
        pinned: forumTopics.pinned,
      })
      .from(forumTopics)
      .orderBy(desc(forumTopics.pinned), desc(forumTopics.lastActivityAt))
      .limit(20);

    const userIds = Array.from(new Set(recent.map((r) => r.userId).filter(Boolean) as string[]));
    const userEmails = new Map<string, string>();
    if (userIds.length > 0) {
      const us = await db
        .select({ id: users.id, email: users.email })
        .from(users)
        .where(sql`${users.id} = ANY(${userIds})`);
      for (const u of us) userEmails.set(u.id, u.email || "—");
    }

    res.json({
      totalTopics: totalTopics || 0,
      activeUsers,
      postsThisMonth: postsThisMonth || 0,
      recentTopics: recent.map((r) => ({
        id: r.id,
        title: r.title,
        slug: r.slug,
        authorEmail: r.userId ? userEmails.get(r.userId) || "—" : "—",
        replyCount: r.replyCount || 0,
        lastActivityAt: r.lastActivityAt?.toISOString() || new Date().toISOString(),
        pinned: !!r.pinned,
        flagged: false,
      })),
    });
  } catch (err: any) {
    console.error("[admin-stats:forum] failed:", err.message);
    res.status(500).json({ error: "fetch_failed", message: err.message });
  }
});

router.get("/academy/stats", requireAdmin, async (_req: Request, res: Response) => {
  try {
    // Doctrine + Forensic Investor Academy purchases live in report_purchases
    // keyed by reportType. Best-effort: count by reportType, fall back to 0
    // cleanly when no rows exist yet so the UI stays usable.
    const rows = await db
      .select({
        reportType: reportPurchases.reportType,
        amount: reportPurchases.amount,
        email: reportPurchases.email,
        createdAt: reportPurchases.createdAt,
      })
      .from(reportPurchases)
      .where(sql`${reportPurchases.reportType} IN ('doctrine_academy', 'forensic_academy')`)
      .orderBy(desc(reportPurchases.createdAt))
      .limit(500);

    const doctrineEnrolled = rows.filter((r) => r.reportType === "doctrine_academy").length;
    const forensicEnrolled = rows.filter((r) => r.reportType === "forensic_academy").length;
    const totalRevenue = Math.round(rows.reduce((s, r) => s + (r.amount || 0), 0) / 100);

    const recentEnrollments = rows.slice(0, 20).map((r) => ({
      email: r.email || "—",
      product: r.reportType === "doctrine_academy" ? "Doctrine Academy" : "Forensic Investor Academy",
      date: r.createdAt?.toISOString() || new Date().toISOString(),
    }));

    res.json({ doctrineEnrolled, forensicEnrolled, totalRevenue, recentEnrollments });
  } catch (err: any) {
    console.error("[admin-stats:academy] fallback to zero:", err.message);
    res.json({ doctrineEnrolled: 0, forensicEnrolled: 0, totalRevenue: 0, recentEnrollments: [] });
  }
});

export default router;
