/**
 * Deal Alerts REST API.
 *
 * Buy boxes are stored in `saved_alerts` with `alert_type = 'deal_alert'`.
 * Matches live in `deal_alert_matches`. All routes require an authenticated
 * Pro+ user. Free users get 401 → frontend shows the FeatureGate upsell.
 */

import { Router, type Request, type Response } from "express";
import { db } from "../db";
import { savedAlerts, dealAlertMatches, users, marketplaceListings, equipmentListings } from "@shared/schema";
import { eq, and, desc, isNull, sql, inArray } from "drizzle-orm";
import { z } from "zod";
import { requireAuth } from "../services/unified-auth";
import { runDealAlertScan } from "../deal-alerts/scan-job";
import { verifyDealAlertUnsubscribeToken } from "../email/deal-alert-digest";
import { getErrorMessage } from "../utils/errors";

const router = Router();

const PRO_TIERS = new Set(["pro", "business", "enterprise"]);
const ALERT_TYPE = "deal_alert";

async function ensurePro(req: Request, res: Response): Promise<{ userId: string; email: string | null } | null> {
  const auth = (req as any).user;
  const userId = auth?.userId || auth?.claims?.sub;
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return null;
  }
  const [u] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!u) {
    res.status(401).json({ error: "User not found" });
    return null;
  }
  const tier = (u.subscriptionTier || "free").toLowerCase();
  if (!PRO_TIERS.has(tier)) {
    res.status(403).json({ error: "Pro subscription required for Deal Alerts", upgradeRequired: true });
    return null;
  }
  return { userId: u.id, email: u.email ?? null };
}

const buyBoxCriteriaSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  sourceTypes: z.array(z.enum(["laundromat", "equipment"])).optional(),
  states: z.array(z.string().length(2)).optional(),
  cities: z.array(z.string().min(1).max(60)).optional(),
  zips: z.array(z.string().min(3).max(10)).optional(),
  minPrice: z.number().int().min(0).optional(),
  maxPrice: z.number().int().min(0).optional(),
  minCleanbiGrade: z.enum(["A", "B", "C", "D"]).optional(),
  keywords: z.array(z.string().min(1).max(40)).max(10).optional(),
});

const createBuyBoxSchema = z.object({
  name: z.string().min(1).max(100),
  criteria: buyBoxCriteriaSchema,
});

const updateBuyBoxSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  criteria: buyBoxCriteriaSchema.optional(),
  active: z.boolean().optional(),
});

// -------------------- Buy boxes CRUD --------------------

router.get("/buy-boxes", requireAuth, async (req, res) => {
  try {
    const me = await ensurePro(req, res);
    if (!me) return;

    const boxes = await db
      .select()
      .from(savedAlerts)
      .where(and(eq(savedAlerts.userId, me.userId), eq(savedAlerts.alertType, ALERT_TYPE)))
      .orderBy(desc(savedAlerts.createdAt));

    // Enrich with match counts.
    const enriched = await Promise.all(boxes.map(async (b) => {
      const [counts] = await db.execute(sql`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE notified_at IS NULL)::int AS unseen,
          COUNT(*) FILTER (WHERE dismissed_at IS NULL)::int AS active
        FROM deal_alert_matches WHERE buy_box_id = ${b.id}
      `).then(r => r.rows as Array<{ total: number; unseen: number; active: number }>);
      return { ...b, stats: counts };
    }));

    res.json({ buyBoxes: enriched });
  } catch (err) {
    console.error("[Deal Alerts] list error:", err);
    res.status(500).json({ error: getErrorMessage(err) });
  }
});

router.post("/buy-boxes", requireAuth, async (req, res) => {
  try {
    const me = await ensurePro(req, res);
    if (!me) return;
    if (!me.email) {
      return res.status(400).json({ error: "Add an email to your account before creating Deal Alerts" });
    }

    const data = createBuyBoxSchema.parse(req.body);
    const [box] = await db.insert(savedAlerts).values({
      userId: me.userId,
      email: me.email,
      alertType: ALERT_TYPE,
      criteria: { name: data.name, ...data.criteria },
      active: true,
    }).returning();

    res.status(201).json(box);
  } catch (err: any) {
    if (err?.name === "ZodError") return res.status(400).json({ error: err.errors });
    console.error("[Deal Alerts] create error:", err);
    res.status(500).json({ error: getErrorMessage(err) });
  }
});

router.patch("/buy-boxes/:id", requireAuth, async (req, res) => {
  try {
    const me = await ensurePro(req, res);
    if (!me) return;
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid id" });

    const data = updateBuyBoxSchema.parse(req.body);
    const [existing] = await db.select().from(savedAlerts)
      .where(and(eq(savedAlerts.id, id), eq(savedAlerts.userId, me.userId), eq(savedAlerts.alertType, ALERT_TYPE)))
      .limit(1);
    if (!existing) return res.status(404).json({ error: "Buy box not found" });

    const updates: any = {};
    if (data.criteria !== undefined || data.name !== undefined) {
      const curr = (existing.criteria || {}) as any;
      updates.criteria = {
        ...curr,
        ...(data.criteria || {}),
        ...(data.name ? { name: data.name } : {}),
      };
    }
    if (data.active !== undefined) updates.active = data.active;

    const [updated] = await db.update(savedAlerts).set(updates).where(eq(savedAlerts.id, id)).returning();
    res.json(updated);
  } catch (err: any) {
    if (err?.name === "ZodError") return res.status(400).json({ error: err.errors });
    console.error("[Deal Alerts] update error:", err);
    res.status(500).json({ error: getErrorMessage(err) });
  }
});

router.delete("/buy-boxes/:id", requireAuth, async (req, res) => {
  try {
    const me = await ensurePro(req, res);
    if (!me) return;
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid id" });

    const result = await db.delete(savedAlerts)
      .where(and(eq(savedAlerts.id, id), eq(savedAlerts.userId, me.userId), eq(savedAlerts.alertType, ALERT_TYPE)))
      .returning();
    if (result.length === 0) return res.status(404).json({ error: "Buy box not found" });
    res.json({ ok: true });
  } catch (err) {
    console.error("[Deal Alerts] delete error:", err);
    res.status(500).json({ error: getErrorMessage(err) });
  }
});

// -------------------- Matches --------------------

router.get("/buy-boxes/:id/matches", requireAuth, async (req, res) => {
  try {
    const me = await ensurePro(req, res);
    if (!me) return;
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid id" });

    const [box] = await db.select().from(savedAlerts)
      .where(and(eq(savedAlerts.id, id), eq(savedAlerts.userId, me.userId), eq(savedAlerts.alertType, ALERT_TYPE)))
      .limit(1);
    if (!box) return res.status(404).json({ error: "Buy box not found" });

    const matches = await db.select().from(dealAlertMatches)
      .where(eq(dealAlertMatches.buyBoxId, id))
      .orderBy(desc(dealAlertMatches.matchedAt))
      .limit(100);

    // Hydrate listings.
    const mlIds = matches.filter(m => m.sourceTable === "marketplace_listings").map(m => m.listingId);
    const elIds = matches.filter(m => m.sourceTable === "equipment_listings").map(m => m.listingId);
    const ml = mlIds.length ? await db.select().from(marketplaceListings).where(inArray(marketplaceListings.id, mlIds)) : [];
    const el = elIds.length ? await db.select().from(equipmentListings).where(inArray(equipmentListings.id, elIds)) : [];
    const mlMap = new Map(ml.map(l => [l.id, l]));
    const elMap = new Map(el.map(l => [l.id, l]));

    const hydrated = matches.map(m => {
      const listing = m.sourceTable === "equipment_listings" ? elMap.get(m.listingId) : mlMap.get(m.listingId);
      return {
        ...m,
        listing: listing ? {
          id: listing.id,
          title: listing.title,
          price: listing.price,
          city: listing.city,
          state: listing.state,
          zipCode: (listing as any).zipCode,
          createdAt: listing.createdAt,
        } : null,
      };
    });

    res.json({ matches: hydrated });
  } catch (err) {
    console.error("[Deal Alerts] matches error:", err);
    res.status(500).json({ error: getErrorMessage(err) });
  }
});

router.post("/matches/:matchId/dismiss", requireAuth, async (req, res) => {
  try {
    const me = await ensurePro(req, res);
    if (!me) return;
    const matchId = parseInt(req.params.matchId, 10);
    if (!Number.isFinite(matchId)) return res.status(400).json({ error: "Invalid matchId" });

    // Ensure ownership via join.
    const [row] = await db.execute(sql`
      SELECT m.id FROM deal_alert_matches m
      JOIN saved_alerts s ON s.id = m.buy_box_id
      WHERE m.id = ${matchId} AND s.user_id = ${me.userId} AND s.alert_type = 'deal_alert'
      LIMIT 1
    `).then(r => r.rows as Array<{ id: number }>);
    if (!row) return res.status(404).json({ error: "Match not found" });

    await db.update(dealAlertMatches).set({ dismissedAt: new Date() }).where(eq(dealAlertMatches.id, matchId));
    res.json({ ok: true });
  } catch (err) {
    console.error("[Deal Alerts] dismiss error:", err);
    res.status(500).json({ error: getErrorMessage(err) });
  }
});

// -------------------- Manual scan + unsubscribe --------------------

router.post("/scan-now", requireAuth, async (req, res) => {
  try {
    const me = await ensurePro(req, res);
    if (!me) return;
    // Fire-and-forget so the request doesn't hang on slow scans.
    runDealAlertScan().catch(e => console.error("[Deal Alerts] manual scan error:", e));
    res.json({ ok: true, message: "Scan queued" });
  } catch (err) {
    res.status(500).json({ error: getErrorMessage(err) });
  }
});

router.get("/unsubscribe", async (req, res) => {
  const token = String(req.query.token || "");
  const userId = verifyDealAlertUnsubscribeToken(token);
  if (!userId) {
    return res.status(400).send("<h1>Invalid unsubscribe link</h1>");
  }
  await db
    .update(savedAlerts)
    .set({ active: false })
    .where(and(eq(savedAlerts.userId, userId), eq(savedAlerts.alertType, ALERT_TYPE)));
  res.send(`<!doctype html><html><body style="font-family:sans-serif;text-align:center;padding:60px 20px;">
    <h1 style="color:#0A1628;">Unsubscribed</h1>
    <p>All your Deal Alert buy boxes have been paused. You can re-enable them anytime in <a href="/deal-alerts" style="color:#C8A661;">your Deal Alerts</a>.</p>
  </body></html>`);
});

export default router;
