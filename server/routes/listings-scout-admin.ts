import { Router, type Request, type Response } from "express";
import { db } from "../db";
import { sql, eq, and, desc } from "drizzle-orm";
import { marketplaceListings } from "@shared/schema";
import { requireAdmin } from "../admin-routes";
import { runListingsScoutScan } from "../services/listings-scout";

const router = Router();

// GET /api/admin/listings-scout/queue — pending scout listings
router.get("/queue", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(marketplaceListings)
      .where(and(eq(marketplaceListings.source, "scout"), eq(marketplaceListings.status, "pending")))
      .orderBy(desc(marketplaceListings.cleanbiScore), desc(marketplaceListings.createdAt))
      .limit(200);

    const summary: any = await db.execute(sql`
      SELECT
        COUNT(*)::int AS total_pending,
        COUNT(*) FILTER (WHERE cleanbi_grade = 'A')::int AS grade_a,
        COUNT(*) FILTER (WHERE cleanbi_grade = 'B')::int AS grade_b,
        COUNT(*) FILTER (WHERE cleanbi_grade = 'C')::int AS grade_c,
        MAX(created_at) AS last_scan
      FROM marketplace_listings
      WHERE source = 'scout' AND status = 'pending'
    `);
    const s = (summary?.rows ?? summary ?? [])[0] || {};

    res.json({
      summary: {
        totalPending: s.total_pending ?? 0,
        gradeA: s.grade_a ?? 0,
        gradeB: s.grade_b ?? 0,
        gradeC: s.grade_c ?? 0,
        lastScan: s.last_scan ?? null,
      },
      listings: rows,
    });
  } catch (err: any) {
    console.error("[listings-scout-admin] queue error:", err);
    res.status(500).json({ error: err?.message || "Failed to load queue" });
  }
});

// POST /api/admin/listings-scout/:id/approve
router.post("/:id/approve", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updated = await db
      .update(marketplaceListings)
      .set({ status: "approved", approvedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(marketplaceListings.id, id), eq(marketplaceListings.source, "scout")))
      .returning();
    if (updated.length === 0) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true, listing: updated[0] });
  } catch (err: any) {
    console.error("[listings-scout-admin] approve error:", err);
    res.status(500).json({ error: err?.message || "Failed to approve" });
  }
});

// POST /api/admin/listings-scout/:id/reject  body: { reason?: string }
router.post("/:id/reject", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const reason = typeof req.body?.reason === "string" ? req.body.reason.slice(0, 500) : null;
    const updated = await db
      .update(marketplaceListings)
      .set({ status: "denied", denialReason: reason, updatedAt: new Date() })
      .where(and(eq(marketplaceListings.id, id), eq(marketplaceListings.source, "scout")))
      .returning();
    if (updated.length === 0) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true, listing: updated[0] });
  } catch (err: any) {
    console.error("[listings-scout-admin] reject error:", err);
    res.status(500).json({ error: err?.message || "Failed to reject" });
  }
});

// POST /api/admin/listings-scout/run-now — manual trigger (returns immediately)
router.post("/run-now", requireAdmin, async (req: Request, res: Response) => {
  try {
    const regions = Array.isArray(req.body?.regions)
      ? req.body.regions.filter((r: unknown): r is string => typeof r === "string").slice(0, 8)
      : undefined;

    // Fire-and-forget — scan can take 30s+
    runListingsScoutScan(regions ? { regions } : undefined)
      .then(r => console.log("[Listings Scout] manual run complete:", r))
      .catch(e => console.error("[Listings Scout] manual run error:", e?.message));

    res.json({ ok: true, message: "Scan started — refresh in ~60s" });
  } catch (err: any) {
    console.error("[listings-scout-admin] run-now error:", err);
    res.status(500).json({ error: err?.message || "Failed to start scan" });
  }
});

export default router;
