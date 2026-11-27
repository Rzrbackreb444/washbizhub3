/**
 * Public + admin routes for the pricing experiment system.
 *
 *   Public:
 *     GET  /api/pricing/experiment              -> active experiment + visitor's variant
 *     POST /api/pricing/experiment/expose       -> log an exposure (fire-and-forget)
 *
 *   Admin (requireAdmin):
 *     GET    /api/admin/pricing-experiments
 *     POST   /api/admin/pricing-experiments     -> create experiment + variants
 *     PATCH  /api/admin/pricing-experiments/:id/status
 *     GET    /api/admin/pricing-experiments/:id/stats
 *
 * The public assignment endpoint also SETS a wbh_cid cookie if the visitor
 * doesn't have one yet — so server-side bucketing works even before the
 * client-side analytics cookie initializer fires.
 */

import { Router, type Request, type Response } from "express";
import crypto from "crypto";
import { z } from "zod";
import { db } from "../db";
import { eq, desc } from "drizzle-orm";
import {
  pricingExperiments,
  pricingExperimentVariants,
  insertPricingExperimentSchema,
  insertPricingExperimentVariantSchema,
} from "@shared/schema";
import { requireAdmin } from "../services/unified-auth";
import {
  getActiveExperiment,
  getOrAssignVariant,
  recordEvent,
  getExperimentStats,
  setExperimentStatus,
  invalidateExperimentCache,
} from "../lib/pricing-experiments";

const router = Router();

const VISITOR_COOKIE = "wbh_cid";
const ONE_YEAR_SECS = 60 * 60 * 24 * 365;

function readVisitorId(req: Request): string | undefined {
  const v = (req as any).cookies?.[VISITOR_COOKIE];
  return typeof v === "string" && v.length > 0 && v.length <= 64 ? v : undefined;
}

function ensureVisitorCookie(req: Request, res: Response): string {
  const existing = readVisitorId(req);
  if (existing) return existing;
  const cid = `c_${Date.now().toString(36)}_${crypto.randomBytes(6).toString("hex")}`;
  res.cookie(VISITOR_COOKIE, cid, {
    httpOnly: false, // matches client-side `document.cookie` reader in analytics.ts
    sameSite: "lax",
    secure: req.protocol === "https",
    maxAge: ONE_YEAR_SECS * 1000,
    path: "/",
  });
  return cid;
}

// ------------------------------ Public ------------------------------

router.get("/pricing/experiment", async (req: Request, res: Response) => {
  try {
    const visitorId = ensureVisitorCookie(req, res);
    const userId = (req as any).user?.id ?? (req as any).user?.claims?.sub ?? null;
    const resolved = await getOrAssignVariant(visitorId, userId);
    if (!resolved) return res.json({ experiment: null });
    return res.json({
      experiment: {
        id: resolved.experiment.id,
        slug: resolved.experiment.slug,
        name: resolved.experiment.name,
        surfaces: resolved.experiment.surfaces,
      },
      variant: {
        slug: resolved.variant.slug,
        label: resolved.variant.label,
        overrides: resolved.variant.overrides ?? {},
      },
    });
  } catch (err: any) {
    console.error("[pricing-exp] /experiment error:", err?.message);
    return res.json({ experiment: null });
  }
});

const exposureSchema = z.object({
  surface: z.string().min(1).max(32),
  tierId: z.string().min(1).max(32).optional(),
  intervalKey: z.enum(["month", "year"]).optional(),
});
router.post("/pricing/experiment/expose", async (req: Request, res: Response) => {
  try {
    const parsed = exposureSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "invalid" });
    const visitorId = readVisitorId(req);
    if (!visitorId) return res.json({ ok: false }); // can't bucket -> no event
    const userId = (req as any).user?.id ?? (req as any).user?.claims?.sub ?? null;
    const resolved = await getOrAssignVariant(visitorId, userId);
    if (!resolved) return res.json({ ok: false });
    void recordEvent({
      experimentId: resolved.experiment.id,
      variantSlug: resolved.variant.slug,
      eventType: "exposure",
      visitorId,
      userId,
      surface: parsed.data.surface,
      tierId: parsed.data.tierId ?? null,
      intervalKey: parsed.data.intervalKey ?? null,
    });
    return res.json({ ok: true });
  } catch (err: any) {
    console.error("[pricing-exp] /expose error:", err?.message);
    return res.json({ ok: false });
  }
});

// ------------------------------ Admin ------------------------------

router.get("/admin/pricing-experiments", requireAdmin, async (_req: Request, res: Response) => {
  const rows = await db
    .select()
    .from(pricingExperiments)
    .orderBy(desc(pricingExperiments.createdAt));
  return res.json({ experiments: rows });
});

const createExperimentSchema = insertPricingExperimentSchema.extend({
  variants: z.array(insertPricingExperimentVariantSchema.omit({ experimentId: true })).min(2),
});
router.post("/admin/pricing-experiments", requireAdmin, async (req: Request, res: Response) => {
  const parsed = createExperimentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "invalid" });
  }
  const { variants, ...exp } = parsed.data;

  // Sanity: weights must be positive and sum to 100 for clean reporting.
  const totalWeight = variants.reduce((s, v) => s + (v.weight ?? 0), 0);
  if (totalWeight !== 100) {
    return res.status(400).json({ error: `Variant weights must sum to 100 (got ${totalWeight})` });
  }
  if (!variants.some((v) => v.slug === "control")) {
    return res.status(400).json({ error: "At least one variant must have slug 'control'" });
  }

  // Coherence: a variant override that changes the displayed price MUST also
  // pin a Stripe price ID — otherwise checkout would charge the env default
  // ($149) while the page shows the test price ($129). Same in reverse: a
  // pinned Stripe price ID without a displayCents override would charge a
  // different amount than what the page shows. Block both at create time.
  for (const v of variants) {
    for (const [tierId, intervals] of Object.entries(v.overrides ?? {})) {
      for (const [intKey, ov] of Object.entries(intervals ?? {})) {
        if (!ov) continue;
        const hasDisplay = ov.displayCents != null;
        const hasPriceId = !!ov.stripePriceId;
        if (hasDisplay !== hasPriceId) {
          return res.status(400).json({
            error: `Variant '${v.slug}' override for ${tierId}/${intKey} must set BOTH displayCents and stripePriceId (got displayCents=${hasDisplay}, stripePriceId=${hasPriceId}). Mismatched overrides will display one price and charge another.`,
          });
        }
      }
    }
  }

  try {
    // Force draft on create; admin must explicitly activate via the status
    // PATCH endpoint, which goes through setExperimentStatus() and enforces
    // the single-active invariant. Allowing arbitrary status here would let a
    // typo create two concurrent active experiments.
    const [created] = await db.insert(pricingExperiments).values({
      ...exp,
      status: "draft",
    }).returning();
    await db.insert(pricingExperimentVariants).values(
      variants.map((v) => ({ ...v, experimentId: created.id })),
    );
    invalidateExperimentCache();
    return res.json({ experiment: created });
  } catch (err: any) {
    console.error("[pricing-exp] create failed:", err?.message);
    return res.status(500).json({ error: err?.message ?? "create failed" });
  }
});

const statusSchema = z.object({ status: z.enum(["draft", "active", "paused", "concluded"]) });
router.patch("/admin/pricing-experiments/:id/status", requireAdmin, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "invalid id" });
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid status" });
  try {
    await setExperimentStatus(id, parsed.data.status);
    return res.json({ ok: true });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message ?? "status update failed" });
  }
});

router.get("/admin/pricing-experiments/:id/stats", requireAdmin, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "invalid id" });
  try {
    const [exp] = await db.select().from(pricingExperiments).where(eq(pricingExperiments.id, id)).limit(1);
    if (!exp) return res.status(404).json({ error: "not found" });
    const variants = await getExperimentStats(id);
    return res.json({ experiment: exp, variants });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message ?? "stats failed" });
  }
});

export default router;
