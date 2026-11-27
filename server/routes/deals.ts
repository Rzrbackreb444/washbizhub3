import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { sql } from "drizzle-orm";
import { ownerProperties } from "@shared/schema";
import { requireAuth } from "../middleware/tier-gate";
import { getUserId } from "../services/unified-auth";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { getNextCTA, type NextCtaState, type DealProgress } from "@shared/next-cta";
import {
  upsertDealByAddress,
  getDeal,
  getUserDeals,
  updateDeal,
  getDealByShareToken,
  getShowcaseDeal,
  generateShareToken,
  stageRank,
} from "../deals/deal-store";
import { deals as dealsTable, type Deal } from "@shared/schema";
import { eq, and } from "drizzle-orm";

// Map a stored deal to the forward-only progress flags the funnel helper reads.
// Stage-aware: a deal that has advanced past a step counts as having completed
// it even if the per-step artifact timestamp is missing, so the next-CTA can
// never regress a later-stage deal back to an earlier tool.
function dealProgress(deal: Deal): DealProgress {
  const rank = stageRank(deal.stage);
  return {
    id: deal.id,
    address: deal.address,
    stage: deal.stage,
    hasSimulated: !!deal.simulatedAt || rank >= stageRank("simulated"),
    hasMemo: !!deal.memoId || deal.memoStatus === "ready" || !!deal.memoSlug || rank >= stageRank("memo"),
    hasSba: !!deal.hasSbaPack || rank >= stageRank("sba"),
    hasConsultation: !!deal.consultedAt,
  };
}

// Allowlist serializer for PUBLIC deal payloads (/demo, /share/:token).
// Never leak owner identity, internal routing keys, private notes, or the
// share token itself to unauthenticated callers.
function publicDeal(deal: Deal) {
  return {
    id: deal.id,
    name: deal.name,
    address: deal.address,
    lat: deal.lat,
    lng: deal.lng,
    stage: deal.stage,
    status: deal.status,
    cleanbiScore: deal.cleanbiScore,
    cleanbiGrade: deal.cleanbiGrade,
    cleanbiData: deal.cleanbiData,
    askingPrice: deal.askingPrice,
    monthlyRent: deal.monthlyRent,
    annualRevenue: deal.annualRevenue,
    simulatorData: deal.simulatorData,
    scoredAt: deal.scoredAt,
    simulatedAt: deal.simulatedAt,
    memoId: deal.memoId,
    memoSlug: deal.memoSlug,
    memoStatus: deal.memoStatus,
    hasSbaPack: deal.hasSbaPack,
    valuationLow: deal.valuationLow,
    valuationHigh: deal.valuationHigh,
    valuationData: deal.valuationData,
    valuedAt: deal.valuedAt,
    equipmentValue: deal.equipmentValue,
    equipmentData: deal.equipmentData,
    equipmentAppraisedAt: deal.equipmentAppraisedAt,
    isShowcase: deal.isShowcase,
    createdAt: deal.createdAt,
    updatedAt: deal.updatedAt,
  };
}

const router = Router();

// List the authenticated user's deals (buy-side pipeline).
router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req)!;
    const list = await getUserDeals(userId);
    res.json(list);
  } catch (err) {
    console.error("[deals] list error:", err);
    res.status(500).json({ error: "Failed to load deals" });
  }
});

// Public showcase deal (end-to-end demo). Must precede "/:id".
router.get("/demo", async (_req, res) => {
  try {
    const deal = await getShowcaseDeal();
    if (!deal) return res.status(404).json({ error: "No demo deal available" });
    res.json(publicDeal(deal));
  } catch (err) {
    console.error("[deals] demo error:", err);
    res.status(500).json({ error: "Failed to load demo deal" });
  }
});

// Public share by token. Must precede "/:id".
router.get("/share/:token", async (req, res) => {
  try {
    const deal = await getDealByShareToken(req.params.token);
    if (!deal) return res.status(404).json({ error: "Deal not found" });
    res.json(publicDeal(deal));
  } catch (err) {
    console.error("[deals] share error:", err);
    res.status(500).json({ error: "Failed to load shared deal" });
  }
});

// Single deal, owner-scoped.
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req)!;
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    const deal = await getDeal(id, userId);
    if (!deal) return res.status(404).json({ error: "Deal not found" });
    res.json(deal);
  } catch (err) {
    console.error("[deals] get error:", err);
    res.status(500).json({ error: "Failed to load deal" });
  }
});

// Deal-aware next step — THIS target's next Gauntlet action, server-computed.
router.get("/:id/next-cta", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req)!;
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    const deal = await getDeal(id, userId);
    if (!deal) return res.status(404).json({ error: "Deal not found" });

    let tier = "free";
    try {
      const r: any = await db.execute(
        sql`SELECT LOWER(COALESCE(subscription_tier, 'free')) AS tier FROM users WHERE id = ${userId} LIMIT 1`,
      );
      tier = String((r?.rows ?? r ?? [])[0]?.tier || "free");
    } catch {
      /* default free — the only state field the per-deal path reads is tier (close gate) */
    }

    const state: NextCtaState = {
      tier,
      daysActive: 0,
      memoCount: 0,
      hasSba: false,
      hasBundle: false,
      hasAcademy: false,
      hasLandlordProspectus: false,
      hasProjectBinder: false,
    };
    res.json({ cta: getNextCTA(state, dealProgress(deal)) });
  } catch (err) {
    console.error("[deals] next-cta error:", err);
    res.status(500).json({ error: "Failed to compute next step" });
  }
});

const upsertSchema = z.object({
  address: z.string().min(3),
  name: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  stage: z.string().optional(),
  cleanbiScore: z.number().optional(),
  cleanbiGrade: z.string().optional(),
  cleanbiData: z.any().optional(),
  askingPrice: z.number().optional(),
  monthlyRent: z.number().optional(),
  annualRevenue: z.number().optional(),
});

// Create or non-destructively merge a deal keyed on address.
router.post("/", rateLimitMiddleware(30, 60000, "deals-upsert"), requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req)!;
    const parsed = upsertSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid data", details: parsed.error.format() });
    }
    const deal = await upsertDealByAddress({ userId, ...parsed.data });
    res.status(201).json(deal);
  } catch (err) {
    console.error("[deals] upsert error:", err);
    res.status(500).json({ error: "Failed to save deal" });
  }
});

const patchSchema = z.object({
  name: z.string().optional(),
  stage: z.string().optional(),
  status: z.string().optional(),
  notes: z.string().optional(),
  askingPrice: z.number().optional(),
  monthlyRent: z.number().optional(),
  annualRevenue: z.number().optional(),
  simulatorData: z.any().optional(),
  // Supplemental value tools (Valuation Calculator + Equipment Appraiser).
  valuationLow: z.number().optional(),
  valuationHigh: z.number().optional(),
  valuationData: z.any().optional(),
  equipmentValue: z.number().optional(),
  equipmentData: z.any().optional(),
});

router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req)!;
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    const parsed = patchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid data", details: parsed.error.format() });
    }
    const patch: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.simulatorData != null) patch.simulatedAt = new Date();
    if (parsed.data.valuationData != null || parsed.data.valuationLow != null) patch.valuedAt = new Date();
    if (parsed.data.equipmentData != null || parsed.data.equipmentValue != null) patch.equipmentAppraisedAt = new Date();
    const updated = await updateDeal(id, userId, patch as never);
    if (!updated) return res.status(404).json({ error: "Deal not found" });
    res.json(updated);
  } catch (err) {
    console.error("[deals] patch error:", err);
    res.status(500).json({ error: "Failed to update deal" });
  }
});

// Mint (or reuse) a public share token for a deal.
router.post("/:id/share", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req)!;
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    const existing = await getDeal(id, userId);
    if (!existing) return res.status(404).json({ error: "Deal not found" });
    const token = existing.shareToken || generateShareToken();
    const updated = await updateDeal(id, userId, { shareToken: token } as never);
    res.json({ shareToken: token, deal: updated });
  } catch (err) {
    console.error("[deals] share-mint error:", err);
    res.status(500).json({ error: "Failed to create share link" });
  }
});

// Graduate a deal into an owned property (buy-side → owner dashboard).
// Creates an ownerProperties row from the deal snapshot, links it back, and
// advances the deal to stage=owned / status=converted. Idempotent: if already
// graduated, returns the existing linkage.
router.post("/:id/graduate", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req)!;
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    // Atomic + idempotent: lock the deal row, re-check linkage inside the txn,
    // and only create the owned property if one hasn't been created yet. Two
    // concurrent graduate calls serialize on the row lock, so the second sees
    // ownerPropertyId already set and returns the existing linkage.
    const result = await db.transaction(async (tx) => {
      const [deal] = await tx
        .select()
        .from(dealsTable)
        .where(and(eq(dealsTable.id, id), eq(dealsTable.userId, userId)))
        .for("update");
      if (!deal) return { notFound: true as const };
      if (deal.ownerPropertyId) {
        return { ownerPropertyId: deal.ownerPropertyId, property: null, deal };
      }

      const [property] = await tx
        .insert(ownerProperties)
        .values({
          userId,
          name: deal.name || deal.address,
          address: deal.address,
          lat: deal.lat ?? undefined,
          lng: deal.lng ?? undefined,
          monthlyRent: deal.monthlyRent ?? undefined,
          purchasePrice: deal.askingPrice ?? undefined,
          cleanbiScore: deal.cleanbiScore ?? undefined,
          cleanbiGrade: deal.cleanbiGrade ?? undefined,
          cleanbiData: deal.cleanbiData ?? undefined,
        })
        .returning();

      const [updated] = await tx
        .update(dealsTable)
        .set({ stage: "owned", status: "converted", ownerPropertyId: property.id, updatedAt: new Date() })
        .where(and(eq(dealsTable.id, id), eq(dealsTable.userId, userId)))
        .returning();

      return { ownerPropertyId: property.id, property, deal: updated };
    });

    if ("notFound" in result) return res.status(404).json({ error: "Deal not found" });
    res.status(201).json(result);
  } catch (err) {
    console.error("[deals] graduate error:", err);
    res.status(500).json({ error: "Failed to graduate deal" });
  }
});

export default router;
