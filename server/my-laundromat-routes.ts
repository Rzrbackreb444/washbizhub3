import { Router, Request, Response } from "express";
import { db } from "./db";
import { ownerProperties, ownerFinancialSnapshots, ownerEquipment, ownerScenarios, equipmentMaintenanceLogs, users, insertOwnerPropertySchema, insertOwnerFinancialSnapshotSchema, insertOwnerEquipmentSchema, insertEquipmentMaintenanceLogSchema } from "@shared/schema";
import { eq, and, desc, asc, sql } from "drizzle-orm";
import multer from "multer";
import { createHmac, timingSafeEqual } from "crypto";
import { ObjectStorageService, objectStorageClient, parseObjectPath } from "./objectStorage";
import { getUserId as getUnifiedUserId } from "./services/unified-auth";
import { requireTier } from "./middleware/tier-gate";

// 30-day HMAC-signed share token for the Banker Report. Stateless on
// purpose — no DB row needed, signature alone proves the token was issued by
// us. Format: `${propertyId}.${expiresAt}.${signature}` (base64url body, hex
// signature). If SESSION_SECRET ever rotates, all outstanding shares
// invalidate immediately, which is the desired security posture.
const SHARE_SECRET = process.env.SESSION_SECRET || "dev-banker-share-fallback-not-secure";
const SHARE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function signBankerShareToken(propertyId: number, expiresAt: number): string {
  const body = `${propertyId}.${expiresAt}`;
  const sig = createHmac("sha256", SHARE_SECRET).update(body).digest("hex");
  return `${body}.${sig}`;
}

function verifyBankerShareToken(token: string): { propertyId: number } | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [pidStr, expStr, sig] = parts;
  const propertyId = parseInt(pidStr);
  const expiresAt = parseInt(expStr);
  if (!Number.isFinite(propertyId) || !Number.isFinite(expiresAt)) return null;
  if (Date.now() > expiresAt) return null;
  const expected = createHmac("sha256", SHARE_SECRET).update(`${pidStr}.${expStr}`).digest("hex");
  const a = Buffer.from(sig, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return { propertyId };
}

const objectStorage = new ObjectStorageService();
const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    cb(null, allowed.includes(file.mimetype));
  },
});

const router = Router();

// MONETIZATION GATE (May 2026 lockdown). The "My Laundromat" owner suite —
// properties, financials, equipment, maintenance, valuation, scenarios, AI
// action items, competitor maps — is the headline Pro feature ($149/mo).
// Free auth alone would let any logged-in tourist run the full dashboard for
// free. Apply requireTier('pro') as router-level middleware on the data
// prefixes so every route under them is enforced server-side. Free routes
// (preferences, watchlist unsubscribe, onboarding-status) stay unguarded.
// Banker-share bypass: a valid HMAC token in the x-internal-banker-share
// header injects the property owner's userId into the request session, so
// the downstream requireTier('pro') + requireAuth checks pass for the
// SINGLE valuation route only. Mounted BEFORE requireTier so the bypass
// runs first. Anything else (mutations, listing properties, etc.) is
// untouched — the token only proves "this exact propertyId can be read".
router.use("/api/my-laundromat/properties", async (req, res, next) => {
  const tok = req.headers["x-internal-banker-share"];
  if (typeof tok !== "string" || !tok) return next();
  const decoded = verifyBankerShareToken(tok);
  if (!decoded) return next();
  // req.path here is relative to the /api/my-laundromat/properties mount —
  // we only allow GET ...:id/valuation, nothing else.
  if (req.method !== "GET") return next();
  const m = req.path.match(/^\/(\d+)\/valuation$/);
  if (!m || parseInt(m[1]) !== decoded.propertyId) return next();
  try {
    const [own] = await db.select({ userId: ownerProperties.userId })
      .from(ownerProperties).where(eq(ownerProperties.id, decoded.propertyId));
    if (!own) return next();
    // CRITICAL: do NOT mutate req.session — express-session persists session
    // changes back to the visitor's cookie store, which would hijack the
    // visitor's identity as the property owner across future requests.
    // Only set req.user (per-request, not persisted) — requireAuth and
    // requireTier both honor (req as any).user.id first.
    (req as any).user = { id: own.userId, claims: { sub: own.userId } };
    (req as any).__bankerShareBypass = true;
  } catch {}
  return next();
});

router.use("/api/my-laundromat/properties", requireTier("pro"));
router.use("/api/my-laundromat/financials", requireTier("pro"));
router.use("/api/my-laundromat/equipment", requireTier("pro"));
router.use("/api/my-laundromat/maintenance", requireTier("pro"));
router.use("/api/my-laundromat/portfolio", requireTier("pro"));

function getUserId(req: Request): string | null {
  return getUnifiedUserId(req) || (req as any).session?.userId || null;
}

function requireAuth(req: Request, res: Response): string | null {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ message: "Authentication required" });
    return null;
  }
  return userId;
}

// Watchlist Digest preferences (toggle weekly auto-rescore email).
router.get("/api/my-laundromat/preferences", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const [user] = await db.select({
      watchlistDigestEnabled: sql<boolean>`COALESCE(watchlist_digest_enabled, TRUE)`,
    }).from(users).where(eq(users.id, userId));
    res.json({ watchlistDigestEnabled: user?.watchlistDigestEnabled ?? true });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.patch("/api/my-laundromat/preferences", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const enabled = !!req.body?.watchlistDigestEnabled;
    await db.execute(sql`UPDATE users SET watchlist_digest_enabled = ${enabled} WHERE id = ${userId}`);
    res.json({ watchlistDigestEnabled: enabled });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

// One-click unsubscribe link from the watchlist digest email — token-signed
// so it works without auth.
router.get("/api/watchlist/unsubscribe", async (req, res) => {
  try {
    const { verifyWatchlistUnsubscribeToken } = await import("./email/property-watchlist-digest");
    const token = String(req.query.token || "");
    const userId = verifyWatchlistUnsubscribeToken(token);
    if (!userId) {
      return res.status(400).send(
        "<html><body style='font-family:sans-serif;padding:40px;text-align:center;'><h2>Invalid unsubscribe link</h2><p>This link has expired. <a href='/'>Return home</a>.</p></body></html>"
      );
    }
    await db.execute(sql`UPDATE users SET watchlist_digest_enabled = FALSE WHERE id = ${userId}`);
    res.send(
      "<html><body style='font-family:sans-serif;padding:40px;text-align:center;background:#0A1628;color:#fff;min-height:100vh;'><h2 style='color:#C8A661;'>Unsubscribed</h2><p>You won't receive any more weekly watchlist emails. <a href='/' style='color:#C8A661;'>Return to WashBizHub</a></p></body></html>"
    );
  } catch (e: any) {
    res.status(500).send("Error: " + e.message);
  }
});

router.get("/api/my-laundromat/properties", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const properties = await db.select().from(ownerProperties)
      .where(eq(ownerProperties.userId, userId))
      .orderBy(desc(ownerProperties.createdAt));
    res.json(properties);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/api/my-laundromat/properties", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const data = { ...req.body, userId };
    const [property] = await db.insert(ownerProperties).values(data).returning();
    res.json(property);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.patch("/api/my-laundromat/properties/:id", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [existing] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, id), eq(ownerProperties.userId, userId)));
    if (!existing) return res.status(404).json({ message: "Property not found" });
    // Whitelist fields with the insert schema and strip caller-supplied userId/id
    // so an attacker cannot pivot ownership of the property to another account.
    const parsed = insertOwnerPropertySchema.partial().omit({ userId: true } as any).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "Invalid property data" });
    const [updated] = await db.update(ownerProperties)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(ownerProperties.id, id))
      .returning();
    res.json(updated);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.delete("/api/my-laundromat/properties/:id", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [existing] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, id), eq(ownerProperties.userId, userId)));
    if (!existing) return res.status(404).json({ message: "Property not found" });
    await db.delete(ownerEquipment).where(eq(ownerEquipment.propertyId, id));
    await db.delete(ownerFinancialSnapshots).where(eq(ownerFinancialSnapshots.propertyId, id));
    await db.delete(ownerProperties).where(eq(ownerProperties.id, id));
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/api/my-laundromat/properties/:id/financials", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, id), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Property not found" });
    const snapshots = await db.select().from(ownerFinancialSnapshots)
      .where(eq(ownerFinancialSnapshots.propertyId, id))
      .orderBy(asc(ownerFinancialSnapshots.month));
    res.json(snapshots);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/api/my-laundromat/properties/:id/financials", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const propertyId = parseInt(req.params.id);
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Property not found" });

    const grossRevenue = (req.body.coinRevenue || 0) + (req.body.wdfRevenue || 0) +
      (req.body.deliveryRevenue || 0) + (req.body.vendingRevenue || 0) + (req.body.otherRevenue || 0);
    const totalExpenses = (req.body.utilities || 0) + (req.body.rent || 0) + (req.body.labor || 0) +
      (req.body.supplies || 0) + (req.body.maintenance || 0) + (req.body.insurance || 0) +
      (req.body.marketing || 0) + (req.body.otherExpenses || 0);
    const netIncome = grossRevenue - totalExpenses;

    const data = {
      ...req.body,
      propertyId,
      grossRevenue,
      netIncome,
      month: new Date(req.body.month),
    };
    const [snapshot] = await db.insert(ownerFinancialSnapshots).values(data).returning();
    res.json(snapshot);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

// DATA-CORRECTION LOOP (Pro). Owners know their own location better than any
// dataset — when CLEANBI's demographics/factors look wrong, let the owner flag
// the value with their correction + note. This feeds the same admin review
// pipeline as crowdsourced location_suggestions, so a human verifies before it
// changes anything. Pro-gated by the router-level requireTier('pro') on
// /api/my-laundromat/properties. We scope locationId to the owner property so
// reviewers can trace it, and validate the data point against a known set.
router.post("/api/my-laundromat/properties/:id/data-correction", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const propertyId = parseInt(req.params.id);
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Property not found" });

    const { z } = await import("zod");
    const schema = z.object({
      field: z.enum([
        "population", "medianIncome", "renterPercent", "householdSize",
        "walkScore", "transitScore", "competitorCount", "trafficVolume", "other",
      ]),
      suggestedValue: z.string().min(1).max(2000),
      note: z.string().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "Invalid correction" });

    const { locationSuggestions } = await import("@shared/schema");
    const [row] = await db.insert(locationSuggestions).values({
      locationId: `owner-prop:${propertyId}`,
      field: `cleanbi:${parsed.data.field}`,
      suggestedValue: parsed.data.suggestedValue,
      submitterNote: parsed.data.note || null,
    }).returning();
    res.json({ success: true, id: row.id });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.patch("/api/my-laundromat/financials/:id", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [snap] = await db.select().from(ownerFinancialSnapshots)
      .where(eq(ownerFinancialSnapshots.id, id));
    if (!snap) return res.status(404).json({ message: "Snapshot not found" });
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, snap.propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Not authorized" });

    // Whitelist fields and strip caller-supplied propertyId so an attacker
    // cannot move financial snapshots between properties (or onto someone
    // else's property they don't own).
    const parsed = insertOwnerFinancialSnapshotSchema.partial().omit({ propertyId: true } as any).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "Invalid snapshot data" });
    const updates: any = { ...parsed.data };
    if (req.body.month) updates.month = new Date(req.body.month);
    const grossRevenue = (updates.coinRevenue ?? snap.coinRevenue ?? 0) + (updates.wdfRevenue ?? snap.wdfRevenue ?? 0) +
      (updates.deliveryRevenue ?? snap.deliveryRevenue ?? 0) + (updates.vendingRevenue ?? snap.vendingRevenue ?? 0) +
      (updates.otherRevenue ?? snap.otherRevenue ?? 0);
    const totalExpenses = (updates.utilities ?? snap.utilities ?? 0) + (updates.rent ?? snap.rent ?? 0) +
      (updates.labor ?? snap.labor ?? 0) + (updates.supplies ?? snap.supplies ?? 0) +
      (updates.maintenance ?? snap.maintenance ?? 0) + (updates.insurance ?? snap.insurance ?? 0) +
      (updates.marketing ?? snap.marketing ?? 0) + (updates.otherExpenses ?? snap.otherExpenses ?? 0);
    updates.grossRevenue = grossRevenue;
    updates.netIncome = grossRevenue - totalExpenses;

    const [updated] = await db.update(ownerFinancialSnapshots)
      .set(updates)
      .where(eq(ownerFinancialSnapshots.id, id))
      .returning();
    res.json(updated);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.delete("/api/my-laundromat/financials/:id", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [snap] = await db.select().from(ownerFinancialSnapshots)
      .where(eq(ownerFinancialSnapshots.id, id));
    if (!snap) return res.status(404).json({ message: "Snapshot not found" });
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, snap.propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Not authorized" });
    await db.delete(ownerFinancialSnapshots).where(eq(ownerFinancialSnapshots.id, id));
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/api/my-laundromat/properties/:id/equipment", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const propertyId = parseInt(req.params.id);
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Property not found" });
    const items = await db.select().from(ownerEquipment)
      .where(eq(ownerEquipment.propertyId, propertyId))
      .orderBy(desc(ownerEquipment.createdAt));
    res.json(items);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/api/my-laundromat/properties/:id/equipment", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const propertyId = parseInt(req.params.id);
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Property not found" });
    const data = {
      ...req.body,
      propertyId,
      purchaseDate: req.body.purchaseDate ? new Date(req.body.purchaseDate) : null,
      lastServiceDate: req.body.lastServiceDate ? new Date(req.body.lastServiceDate) : null,
      warrantyExpDate: req.body.warrantyExpDate ? new Date(req.body.warrantyExpDate) : null,
      installDate: req.body.installDate ? new Date(req.body.installDate) : null,
    };
    const [item] = await db.insert(ownerEquipment).values(data).returning();
    res.json(item);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.patch("/api/my-laundromat/equipment/:id", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [item] = await db.select().from(ownerEquipment)
      .where(eq(ownerEquipment.id, id));
    if (!item) return res.status(404).json({ message: "Equipment not found" });
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, item.propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Not authorized" });
    const updates = { ...req.body };
    if (req.body.purchaseDate) updates.purchaseDate = new Date(req.body.purchaseDate);
    if (req.body.lastServiceDate) updates.lastServiceDate = new Date(req.body.lastServiceDate);
    if (req.body.warrantyExpDate) updates.warrantyExpDate = new Date(req.body.warrantyExpDate);
    if (req.body.installDate) updates.installDate = new Date(req.body.installDate);
    const [updated] = await db.update(ownerEquipment)
      .set(updates)
      .where(eq(ownerEquipment.id, id))
      .returning();
    res.json(updated);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/api/my-laundromat/portfolio/rollup", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const props = await db.select().from(ownerProperties)
      .where(eq(ownerProperties.userId, userId))
      .orderBy(asc(ownerProperties.name));

    if (props.length === 0) {
      return res.json({ propertyCount: 0, properties: [] });
    }

    const propIds = props.map((p) => p.id);
    const twelveMonthsAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    const allSnaps = await db.select().from(ownerFinancialSnapshots)
      .where(sql`${ownerFinancialSnapshots.propertyId} = ANY(${propIds}) AND ${ownerFinancialSnapshots.month} >= ${twelveMonthsAgo}`)
      .orderBy(desc(ownerFinancialSnapshots.month));
    const allEquip = await db.select().from(ownerEquipment)
      .where(sql`${ownerEquipment.propertyId} = ANY(${propIds})`);

    const now = Date.now();
    const properties = props.map((p) => {
      const propSnaps = allSnaps.filter((s) => s.propertyId === p.id).slice(0, 12);
      const propEquip = allEquip.filter((e) => e.propertyId === p.id);

      const annualRevenue = propSnaps.reduce((sum, s) => sum + Number(s.grossRevenue || 0), 0);
      const annualExpenses = propSnaps.reduce(
        (sum, s) =>
          sum +
          Number(s.utilities || 0) +
          Number(s.rent || 0) +
          Number(s.labor || 0) +
          Number(s.supplies || 0) +
          Number(s.maintenance || 0) +
          Number(s.insurance || 0) +
          Number(s.otherExpenses || 0),
        0,
      );
      const noi = annualRevenue - annualExpenses;
      const sde = noi + annualRevenue * 0.05;
      const profitMargin = annualRevenue > 0 ? Math.round((noi / annualRevenue) * 100) : 0;
      const valuationMid = Math.round(((annualRevenue * 2.75) + (sde * 2.75) + (noi > 0 ? noi / 0.20 : 0)) / 3);

      let equipmentValue = 0;
      let eolCount = 0;
      for (const e of propEquip) {
        const appraised = e.currentValue != null ? Number(e.currentValue) : null;
        if (appraised != null && appraised > 0) {
          equipmentValue += appraised;
        } else if (e.purchasePrice && e.purchaseDate) {
          const ageYears = (now - new Date(e.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
          const life = e.expectedLifeYears || 15;
          equipmentValue += Math.round(Number(e.purchasePrice) * (1 - Math.min(1, ageYears / life) * 0.7));
          if (ageYears >= life) eolCount += 1;
        }
      }

      return {
        id: p.id,
        name: p.name,
        address: p.address,
        city: p.city,
        state: p.state,
        squareFootage: p.squareFootage,
        snapshotCount: propSnaps.length,
        equipmentCount: propEquip.length,
        eolEquipmentCount: eolCount,
        annualRevenue,
        annualExpenses,
        noi,
        sde,
        profitMargin,
        valuationMid: valuationMid > 0 ? valuationMid : 0,
        equipmentValue: Math.round(equipmentValue),
      };
    });

    const totals = properties.reduce(
      (acc, p) => {
        acc.annualRevenue += p.annualRevenue;
        acc.annualExpenses += p.annualExpenses;
        acc.noi += p.noi;
        acc.sde += p.sde;
        acc.equipmentCount += p.equipmentCount;
        acc.eolEquipmentCount += p.eolEquipmentCount;
        acc.equipmentValue += p.equipmentValue;
        acc.valuationMid += p.valuationMid;
        return acc;
      },
      { annualRevenue: 0, annualExpenses: 0, noi: 0, sde: 0, equipmentCount: 0, eolEquipmentCount: 0, equipmentValue: 0, valuationMid: 0 },
    );

    const blendedMargin = totals.annualRevenue > 0 ? Math.round((totals.noi / totals.annualRevenue) * 100) : 0;

    // Cross-property alerts rollup: surface the highest-priority items from
    // every property in one list so a multi-store owner doesn't have to drill
    // into each location separately.
    type RollupAlert = {
      id: string;
      severity: "high" | "medium" | "low";
      category: "financial" | "equipment" | "maintenance";
      title: string;
      detail: string;
      propertyId: number;
      propertyName: string;
    };
    const alerts: RollupAlert[] = [];
    for (const p of props) {
      const propSnaps = allSnaps.filter((s) => s.propertyId === p.id).slice(0, 12);
      const propEquip = allEquip.filter((e) => e.propertyId === p.id);
      const propLabel = p.name || `${p.address || ""}`.slice(0, 40) || `Property ${p.id}`;

      // NOI variance alert (last vs prior month)
      if (propSnaps.length >= 2) {
        const last = propSnaps[0];
        const prev = propSnaps[1];
        const lastNoi = Number(last.grossRevenue || 0) - (
          Number(last.utilities || 0) + Number(last.rent || 0) + Number(last.labor || 0) +
          Number(last.supplies || 0) + Number(last.maintenance || 0) + Number(last.insurance || 0) +
          Number(last.marketing || 0) + Number(last.otherExpenses || 0)
        );
        const prevNoi = Number(prev.grossRevenue || 0) - (
          Number(prev.utilities || 0) + Number(prev.rent || 0) + Number(prev.labor || 0) +
          Number(prev.supplies || 0) + Number(prev.maintenance || 0) + Number(prev.insurance || 0) +
          Number(prev.marketing || 0) + Number(prev.otherExpenses || 0)
        );
        if (prevNoi > 0) {
          const variancePct = ((lastNoi - prevNoi) / prevNoi) * 100;
          if (variancePct <= -10) {
            alerts.push({
              id: `noi-drop-${p.id}-${last.month}`,
              severity: variancePct <= -25 ? "high" : "medium",
              category: "financial",
              title: `${propLabel}: NOI dropped ${Math.abs(Math.round(variancePct))}%`,
              detail: `Latest month NOI $${Math.round(lastNoi).toLocaleString()} vs prior $${Math.round(prevNoi).toLocaleString()}.`,
              propertyId: p.id,
              propertyName: propLabel,
            });
          }
        }
      }

      // Equipment EOL + overdue maintenance
      for (const e of propEquip) {
        if (e.purchaseDate) {
          const ageYears = (now - new Date(e.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
          const life = e.expectedLifeYears || 15;
          if (ageYears / life >= 1.0) {
            alerts.push({
              id: `eol-${e.id}`,
              severity: "high",
              category: "equipment",
              title: `${propLabel}: ${e.brand}${e.model ? ` ${e.model}` : ""} past EOL`,
              detail: `${ageYears.toFixed(1)} yrs old vs ${life}-yr expected life.`,
              propertyId: p.id,
              propertyName: propLabel,
            });
          }
        }
        if (e.lastServiceDate) {
          const days = (now - new Date(e.lastServiceDate).getTime()) / (24 * 60 * 60 * 1000);
          if (days > 365) {
            alerts.push({
              id: `maint-${e.id}`,
              severity: days > 540 ? "high" : "medium",
              category: "maintenance",
              title: `${propLabel}: ${e.brand}${e.model ? ` ${e.model}` : ""} overdue for service`,
              detail: `Last serviced ${Math.round(days / 30)} months ago.`,
              propertyId: p.id,
              propertyName: propLabel,
            });
          }
        }
      }
    }

    alerts.sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      return order[a.severity] - order[b.severity];
    });

    res.json({
      propertyCount: props.length,
      totals: { ...totals, blendedMargin },
      properties,
      alerts: alerts.slice(0, 20),
    });
  } catch (e: any) {
    console.error("Portfolio rollup error:", e);
    res.status(500).json({ message: e.message });
  }
});

// Public Banker Report download via signed share token. The HMAC signature
// + 30-day expiry are the entire authorization. The internal /valuation
// loopback succeeds because the bypass middleware above injects the
// property owner's userId when this same token is presented in the
// x-internal-banker-share header.
router.get("/api/banker-report/share/:token", async (req, res) => {
  try {
    const decoded = verifyBankerShareToken(req.params.token);
    if (!decoded) return res.status(403).send("This share link is invalid or has expired.");

    const [prop] = await db.select().from(ownerProperties).where(eq(ownerProperties.id, decoded.propertyId));
    if (!prop) return res.status(404).send("Report no longer available.");

    // INTERNAL LOOPBACK PORT — must match the port server/index.ts actually
    // binds to. We CANNOT read process.env.PORT here: Replit's dev shell
    // leaks PORT=24678 (the Vite HMR port from .replit) which breaks this
    // self-fetch with ECONNREFUSED. Mirror the index.ts boot logic exactly.
    const loopbackPort = app.get("env") === "production" ? 23637 : 5000;
    const valuationRes = await fetch(
      `http://127.0.0.1:${loopbackPort}/api/my-laundromat/properties/${decoded.propertyId}/valuation`,
      { headers: { "x-internal-banker-share": req.params.token } },
    );
    if (!valuationRes.ok) return res.status(500).send("Could not load report data.");
    const valuation = await valuationRes.json();
    if (!valuation?.hasData) return res.status(400).send("Report has no financial data yet.");

    const { buildBankerReportPDF } = await import("./banker-report/pdf-builder");
    const pdf = buildBankerReportPDF({
      property: { name: prop.name, address: prop.address, city: prop.city, state: prop.state, zipCode: prop.zipCode, squareFootage: prop.squareFootage },
      valuation,
    });
    const filename = `banker-report-${(prop.name || prop.address || "property").replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 40)}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
    res.setHeader("Content-Length", String(pdf.length));
    res.send(pdf);
  } catch (e: any) {
    console.error("Public banker share error:", e);
    res.status(500).send("Could not generate report.");
  }
});

// Build the Banker Report PDF for a property. Shared by the authenticated
// download route, the email-me route, and the public share-link route — so
// the bytes are identical no matter which surface delivered the report.
async function buildBankerReportForProperty(
  propertyId: number,
  cookieHeader: string,
): Promise<{ pdf: Buffer; prop: typeof ownerProperties.$inferSelect; filename: string } | { error: string; status: number }> {
  const [prop] = await db.select().from(ownerProperties).where(eq(ownerProperties.id, propertyId));
  if (!prop) return { error: "Property not found", status: 404 };

  // INTERNAL LOOPBACK PORT — see /api/banker-report/share/:token handler
  // above for why we ignore process.env.PORT.
  const loopbackPort =
    process.env.NODE_ENV === "production" ? 23637 : 5000;
  const valuationRes = await fetch(
    `http://127.0.0.1:${loopbackPort}/api/my-laundromat/properties/${propertyId}/valuation`,
    { headers: { cookie: cookieHeader || "" } },
  );
  if (!valuationRes.ok) return { error: "Could not load valuation data", status: 500 };
  const valuation = await valuationRes.json();
  if (!valuation?.hasData) return { error: "Add at least one financial snapshot before generating a banker report.", status: 400 };

  const { buildBankerReportPDF } = await import("./banker-report/pdf-builder");
  const pdf = buildBankerReportPDF({
    property: {
      name: prop.name,
      address: prop.address,
      city: prop.city,
      state: prop.state,
      zipCode: prop.zipCode,
      squareFootage: prop.squareFootage,
    },
    valuation,
  });
  const filename = `banker-report-${(prop.name || prop.address || "property").replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 40)}-${new Date().toISOString().slice(0, 10)}.pdf`;
  return { pdf, prop, filename };
}

router.get("/api/my-laundromat/properties/:id/banker-report.pdf", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [own] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, id), eq(ownerProperties.userId, userId)));
    if (!own) return res.status(404).json({ message: "Property not found" });

    const out = await buildBankerReportForProperty(id, req.headers.cookie || "");
    if ("error" in out) return res.status(out.status).json({ message: out.error });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${out.filename}"`);
    res.setHeader("Content-Length", String(out.pdf.length));
    res.send(out.pdf);
  } catch (e: any) {
    console.error("Banker report error:", e);
    res.status(500).json({ message: e.message });
  }
});

// In-memory rate limit: max 10 banker-report emails per user per rolling
// hour. Cheap protection against an authenticated user weaponizing this
// route to spam attachments from washbizhub.com.
const bankerEmailHits = new Map<string, number[]>();
function recordEmailSendOrThrottle(userId: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const arr = (bankerEmailHits.get(userId) || []).filter((t) => now - t < windowMs);
  if (arr.length >= 10) {
    bankerEmailHits.set(userId, arr);
    return false;
  }
  arr.push(now);
  bankerEmailHits.set(userId, arr);
  return true;
}

// Email the Banker Report PDF to the owner (or an explicit `to` email they
// supply, e.g. forwarding to their lender).
router.post("/api/my-laundromat/properties/:id/banker-report.email", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [own] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, id), eq(ownerProperties.userId, userId)));
    if (!own) return res.status(404).json({ message: "Property not found" });

    const [me] = await db.select({ email: users.email }).from(users).where(eq(users.id, userId)).limit(1);
    const to = String(req.body?.to || me?.email || "").trim();
    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return res.status(400).json({ message: "Valid recipient email required" });
    }

    if (!recordEmailSendOrThrottle(userId)) {
      return res.status(429).json({ message: "Too many Banker Report emails sent in the last hour. Try again later." });
    }

    const out = await buildBankerReportForProperty(id, req.headers.cookie || "");
    if ("error" in out) return res.status(out.status).json({ message: out.error });

    const expiresAt = Date.now() + SHARE_TTL_MS;
    const token = signBankerShareToken(id, expiresAt);
    const baseUrl = process.env.REPLIT_DEV_DOMAIN
      ? (process.env.REPLIT_DEV_DOMAIN.startsWith("http") ? process.env.REPLIT_DEV_DOMAIN : `https://${process.env.REPLIT_DEV_DOMAIN}`)
      : "https://washbizhub.com";
    const shareUrl = `${baseUrl}/api/banker-report/share/${token}`;

    const { sendBankerReportEmail } = await import("./email/banker-report-ready");
    await sendBankerReportEmail({
      to,
      propertyName: own.name || "",
      address: [own.address, own.city, own.state].filter(Boolean).join(", "),
      pdf: out.pdf,
      filename: out.filename,
      shareUrl,
    });
    res.json({ success: true, sentTo: to });
  } catch (e: any) {
    console.error("Banker report email error:", e);
    res.status(500).json({ message: e.message || "Email failed" });
  }
});

// Mint a 30-day share link the owner can hand to a lender or buyer. The
// recipient can download the PDF without a WashBizHub account; the link
// expires (HMAC-signed timestamp) and rotates whenever SESSION_SECRET does.
router.post("/api/my-laundromat/properties/:id/banker-report.share", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [own] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, id), eq(ownerProperties.userId, userId)));
    if (!own) return res.status(404).json({ message: "Property not found" });

    const expiresAt = Date.now() + SHARE_TTL_MS;
    const token = signBankerShareToken(id, expiresAt);
    const baseUrl = process.env.REPLIT_DEV_DOMAIN
      ? (process.env.REPLIT_DEV_DOMAIN.startsWith("http") ? process.env.REPLIT_DEV_DOMAIN : `https://${process.env.REPLIT_DEV_DOMAIN}`)
      : "https://washbizhub.com";
    res.json({
      shareUrl: `${baseUrl}/api/banker-report/share/${token}`,
      expiresAt,
      ttlDays: 30,
    });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.delete("/api/my-laundromat/equipment/:id", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [item] = await db.select().from(ownerEquipment)
      .where(eq(ownerEquipment.id, id));
    if (!item) return res.status(404).json({ message: "Equipment not found" });
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, item.propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Not authorized" });
    await db.delete(equipmentMaintenanceLogs).where(eq(equipmentMaintenanceLogs.equipmentId, id));
    await db.delete(ownerEquipment).where(eq(ownerEquipment.id, id));
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/api/my-laundromat/equipment/:id/maintenance", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const equipmentId = parseInt(req.params.id);
    const [item] = await db.select().from(ownerEquipment).where(eq(ownerEquipment.id, equipmentId));
    if (!item) return res.status(404).json({ message: "Equipment not found" });
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, item.propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Not authorized" });
    const logs = await db.select().from(equipmentMaintenanceLogs)
      .where(eq(equipmentMaintenanceLogs.equipmentId, equipmentId))
      .orderBy(desc(equipmentMaintenanceLogs.completedAt));
    res.json(logs);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/api/my-laundromat/equipment/:id/maintenance", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const equipmentId = parseInt(req.params.id);
    const [item] = await db.select().from(ownerEquipment).where(eq(ownerEquipment.id, equipmentId));
    if (!item) return res.status(404).json({ message: "Equipment not found" });
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, item.propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Not authorized" });
    const data = {
      ...req.body,
      equipmentId,
      propertyId: item.propertyId,
      completedAt: req.body.completedAt ? new Date(req.body.completedAt) : new Date(),
      nextDueDate: req.body.nextDueDate ? new Date(req.body.nextDueDate) : null,
    };
    const [log] = await db.insert(equipmentMaintenanceLogs).values(data).returning();
    await db.update(ownerEquipment)
      .set({ lastServiceDate: new Date(data.completedAt) })
      .where(eq(ownerEquipment.id, equipmentId));
    res.json(log);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.delete("/api/my-laundromat/maintenance/:id", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const logId = parseInt(req.params.id);
    const [log] = await db.select().from(equipmentMaintenanceLogs).where(eq(equipmentMaintenanceLogs.id, logId));
    if (!log) return res.status(404).json({ message: "Log not found" });
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, log.propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Not authorized" });
    await db.delete(equipmentMaintenanceLogs).where(eq(equipmentMaintenanceLogs.id, logId));
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/api/my-laundromat/properties/:id/maintenance-summary", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const propertyId = parseInt(req.params.id);
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Property not found" });

    const equipmentItems = await db.select().from(ownerEquipment)
      .where(eq(ownerEquipment.propertyId, propertyId));
    const allLogs = await db.select().from(equipmentMaintenanceLogs)
      .where(eq(equipmentMaintenanceLogs.propertyId, propertyId))
      .orderBy(desc(equipmentMaintenanceLogs.completedAt));

    const now = new Date();
    const ninetyDaysFromNow = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    const warrantyAlerts = equipmentItems.filter(e => {
      if (!e.warrantyExpDate) return false;
      const exp = new Date(e.warrantyExpDate);
      return exp > now && exp <= ninetyDaysFromNow;
    }).map(e => ({
      equipmentId: e.id,
      brand: e.brand,
      model: e.model,
      expiresAt: e.warrantyExpDate,
      daysRemaining: Math.ceil((new Date(e.warrantyExpDate!).getTime() - now.getTime()) / (24 * 60 * 60 * 1000)),
    }));

    const endOfLifeAlerts = equipmentItems.filter(e => {
      if (!e.purchaseDate) return false;
      const ageYears = (now.getTime() - new Date(e.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      return ageYears >= (e.expectedLifeYears || 15);
    }).map(e => ({
      equipmentId: e.id,
      brand: e.brand,
      model: e.model,
      ageYears: Math.round((now.getTime() - new Date(e.purchaseDate!).getTime()) / (365.25 * 24 * 60 * 60 * 1000) * 10) / 10,
      expectedLife: e.expectedLifeYears || 15,
    }));

    const totalRepairCost = allLogs.reduce((sum, l) => sum + (l.cost || 0), 0);
    const repairsByEquipment: Record<number, { count: number; totalCost: number; brand: string; model: string | null }> = {};
    allLogs.forEach(l => {
      if (!repairsByEquipment[l.equipmentId]) {
        const eq = equipmentItems.find(e => e.id === l.equipmentId);
        repairsByEquipment[l.equipmentId] = { count: 0, totalCost: 0, brand: eq?.brand || "Unknown", model: eq?.model || null };
      }
      repairsByEquipment[l.equipmentId].count++;
      repairsByEquipment[l.equipmentId].totalCost += (l.cost || 0);
    });

    const upcomingMaintenance = allLogs.filter(l => l.nextDueDate && new Date(l.nextDueDate) > now)
      .sort((a, b) => new Date(a.nextDueDate!).getTime() - new Date(b.nextDueDate!).getTime())
      .slice(0, 10)
      .map(l => {
        const eq = equipmentItems.find(e => e.id === l.equipmentId);
        return {
          logId: l.id,
          equipmentId: l.equipmentId,
          brand: eq?.brand || "Unknown",
          model: eq?.model || null,
          title: l.title,
          dueDate: l.nextDueDate,
          daysUntilDue: Math.ceil((new Date(l.nextDueDate!).getTime() - now.getTime()) / (24 * 60 * 60 * 1000)),
        };
      });

    const avgFleetAge = equipmentItems.length > 0
      ? equipmentItems.reduce((sum, e) => {
          if (!e.purchaseDate) return sum;
          return sum + (now.getTime() - new Date(e.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
        }, 0) / equipmentItems.filter(e => e.purchaseDate).length || 0
      : 0;

    const warrantyCount = equipmentItems.filter(e => e.warrantyExpDate && new Date(e.warrantyExpDate) > now).length;
    const warrantyCoverage = equipmentItems.length > 0 ? Math.round((warrantyCount / equipmentItems.length) * 100) : 0;

    res.json({
      totalRepairCost,
      totalLogs: allLogs.length,
      repairsByEquipment: Object.values(repairsByEquipment).sort((a, b) => b.totalCost - a.totalCost),
      warrantyAlerts,
      endOfLifeAlerts,
      upcomingMaintenance,
      avgFleetAge: Math.round(avgFleetAge * 10) / 10,
      warrantyCoverage,
      warrantyCount,
      equipmentCount: equipmentItems.length,
    });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/api/my-laundromat/properties/:id/valuation", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const propertyId = parseInt(req.params.id);
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Property not found" });

    const snapshots = await db.select().from(ownerFinancialSnapshots)
      .where(eq(ownerFinancialSnapshots.propertyId, propertyId))
      .orderBy(desc(ownerFinancialSnapshots.month))
      .limit(12);

    const equipmentItems = await db.select().from(ownerEquipment)
      .where(eq(ownerEquipment.propertyId, propertyId));

    if (snapshots.length === 0) {
      return res.json({
        hasData: false,
        message: "Add monthly financials to see your valuation",
      });
    }

    const annualRevenue = snapshots.length >= 12
      ? snapshots.reduce((sum, s) => sum + (s.grossRevenue || 0), 0)
      : (snapshots.reduce((sum, s) => sum + (s.grossRevenue || 0), 0) / snapshots.length) * 12;

    const annualExpenses = snapshots.length >= 12
      ? snapshots.reduce((sum, s) => {
          const exp = (s.utilities || 0) + (s.rent || 0) + (s.labor || 0) + (s.supplies || 0) +
            (s.maintenance || 0) + (s.insurance || 0) + (s.marketing || 0) + (s.otherExpenses || 0);
          return sum + exp;
        }, 0)
      : (snapshots.reduce((sum, s) => {
          const exp = (s.utilities || 0) + (s.rent || 0) + (s.labor || 0) + (s.supplies || 0) +
            (s.maintenance || 0) + (s.insurance || 0) + (s.marketing || 0) + (s.otherExpenses || 0);
          return sum + exp;
        }, 0) / snapshots.length) * 12;

    const noi = annualRevenue - annualExpenses;
    const ownerSalary = annualRevenue * 0.05;
    const sde = noi + ownerSalary;

    let appraisedValueCount = 0;
    const totalEquipmentValue = equipmentItems.reduce((sum, e) => {
      const appraised = e.currentValue != null ? Number(e.currentValue) : null;
      if (appraised != null && Number.isFinite(appraised) && appraised > 0) {
        appraisedValueCount += 1;
        return sum + appraised;
      }
      if (!e.purchasePrice || !e.purchaseDate) return sum + (e.purchasePrice || 0);
      const ageYears = (Date.now() - new Date(e.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      const usefulLife = e.expectedLifeYears || 15;
      const depreciation = Math.min(1, ageYears / usefulLife);
      const depreciatedValue = Math.round(Number(e.purchasePrice) * (1 - depreciation * 0.7));
      return sum + depreciatedValue;
    }, 0);

    const revenueMultipleLow = annualRevenue * 2.0;
    const revenueMultipleHigh = annualRevenue * 3.5;
    const sdeMultipleLow = sde * 2.0;
    const sdeMultipleHigh = sde * 4.0;
    const capRateLow = noi / 0.12;
    const capRateHigh = noi / 0.06;
    const assetBased = totalEquipmentValue + (noi * 1.5);

    const allValues = [revenueMultipleLow, revenueMultipleHigh, sdeMultipleLow, sdeMultipleHigh, capRateLow, capRateHigh, assetBased];
    const avgValue = allValues.reduce((a, b) => a + b, 0) / allValues.length;
    const lowValue = Math.min(...allValues);
    const highValue = Math.max(...allValues);

    const profitMargin = annualRevenue > 0 ? (noi / annualRevenue) * 100 : 0;
    const revenuePerSqFt = prop.squareFootage ? annualRevenue / prop.squareFootage : null;
    const revenuePerMachine = prop.machineCount ? annualRevenue / prop.machineCount : null;

    const monthlyTrend = snapshots.reverse().map(s => ({
      month: s.month,
      revenue: s.grossRevenue || 0,
      expenses: (s.utilities || 0) + (s.rent || 0) + (s.labor || 0) + (s.supplies || 0) +
        (s.maintenance || 0) + (s.insurance || 0) + (s.marketing || 0) + (s.otherExpenses || 0),
      netIncome: s.netIncome || 0,
      coinRevenue: s.coinRevenue || 0,
      wdfRevenue: s.wdfRevenue || 0,
      deliveryRevenue: s.deliveryRevenue || 0,
      vendingRevenue: s.vendingRevenue || 0,
    }));

    let valuationTrend: any[] = [];
    if (snapshots.length >= 3) {
      let runningSnapshots: typeof snapshots = [];
      for (const snap of snapshots) {
        runningSnapshots.push(snap);
        const avgRev = (runningSnapshots.reduce((s, r) => s + (r.grossRevenue || 0), 0) / runningSnapshots.length) * 12;
        const avgExp = (runningSnapshots.reduce((s, r) => {
          return s + (r.utilities || 0) + (r.rent || 0) + (r.labor || 0) + (r.supplies || 0) +
            (r.maintenance || 0) + (r.insurance || 0) + (r.marketing || 0) + (r.otherExpenses || 0);
        }, 0) / runningSnapshots.length) * 12;
        const noiCalc = avgRev - avgExp;
        const sdeCalc = noiCalc + avgRev * 0.05;
        const midVal = (sdeCalc * 3.0 + noiCalc / 0.09) / 2;
        valuationTrend.push({ month: snap.month, value: Math.round(midVal) });
      }
    }

    const latestMonthRevenue = snapshots[snapshots.length - 1]?.grossRevenue || 0;
    const prevMonthRevenue = snapshots.length >= 2 ? snapshots[snapshots.length - 2]?.grossRevenue || 0 : 0;
    const revenueGrowth = prevMonthRevenue > 0 ? ((latestMonthRevenue - prevMonthRevenue) / prevMonthRevenue) * 100 : 0;

    const totalUtilities = snapshots.reduce((s, r) => s + (r.utilities || 0), 0);
    const totalLabor = snapshots.reduce((s, r) => s + (r.labor || 0), 0);
    const totalRent = snapshots.reduce((s, r) => s + (r.rent || 0), 0);
    const totalMaintenance = snapshots.reduce((s, r) => s + (r.maintenance || 0), 0);
    const totalSupplies = snapshots.reduce((s, r) => s + (r.supplies || 0), 0);
    const totalInsurance = snapshots.reduce((s, r) => s + (r.insurance || 0), 0);
    const totalMarketing = snapshots.reduce((s, r) => s + (r.marketing || 0), 0);
    const totalGrossRevForPct = snapshots.reduce((s, r) => s + (r.grossRevenue || 0), 0);
    const utilityPercent = totalGrossRevForPct > 0 ? (totalUtilities / totalGrossRevForPct) * 100 : 0;
    const laborPercent = totalGrossRevForPct > 0 ? (totalLabor / totalGrossRevForPct) * 100 : 0;
    const rentPercent = totalGrossRevForPct > 0 ? (totalRent / totalGrossRevForPct) * 100 : 0;
    const maintenancePercent = totalGrossRevForPct > 0 ? (totalMaintenance / totalGrossRevForPct) * 100 : 0;

    const turnsPerDayValues = snapshots.filter(s => s.turnsPerDay != null).map(s => s.turnsPerDay as number);
    const avgTurnsPerDay = turnsPerDayValues.length > 0 ? turnsPerDayValues.reduce((a, b) => a + b, 0) / turnsPerDayValues.length : null;

    const expenseBreakdown = [
      { category: "Utilities", amount: Math.round((totalUtilities / snapshots.length) * 12), percent: Math.round(utilityPercent * 10) / 10, industryAvg: 18 },
      { category: "Rent", amount: Math.round((totalRent / snapshots.length) * 12), percent: Math.round(rentPercent * 10) / 10, industryAvg: 22 },
      { category: "Labor", amount: Math.round((totalLabor / snapshots.length) * 12), percent: Math.round(laborPercent * 10) / 10, industryAvg: 12 },
      { category: "Maintenance", amount: Math.round((totalMaintenance / snapshots.length) * 12), percent: Math.round(maintenancePercent * 10) / 10, industryAvg: 5 },
      { category: "Supplies", amount: Math.round((totalSupplies / snapshots.length) * 12), percent: totalGrossRevForPct > 0 ? Math.round((totalSupplies / totalGrossRevForPct) * 1000) / 10 : 0, industryAvg: 3 },
      { category: "Insurance", amount: Math.round((totalInsurance / snapshots.length) * 12), percent: totalGrossRevForPct > 0 ? Math.round((totalInsurance / totalGrossRevForPct) * 1000) / 10 : 0, industryAvg: 2 },
      { category: "Marketing", amount: Math.round((totalMarketing / snapshots.length) * 12), percent: totalGrossRevForPct > 0 ? Math.round((totalMarketing / totalGrossRevForPct) * 1000) / 10 : 0, industryAvg: 2 },
    ];

    let healthScore = 50;
    if (profitMargin >= 35) healthScore += 15;
    else if (profitMargin >= 25) healthScore += 10;
    else if (profitMargin >= 15) healthScore += 5;
    else healthScore -= 5;
    if (revenueGrowth > 5) healthScore += 10;
    else if (revenueGrowth > 0) healthScore += 5;
    else if (revenueGrowth < -5) healthScore -= 10;
    else if (revenueGrowth < 0) healthScore -= 5;
    if (utilityPercent < 20) healthScore += 5;
    else if (utilityPercent > 25) healthScore -= 5;
    if (laborPercent < 15) healthScore += 5;
    else if (laborPercent > 20) healthScore -= 5;
    if (revenuePerSqFt && revenuePerSqFt >= 200) healthScore += 5;
    if (revenuePerMachine && revenuePerMachine >= 12000) healthScore += 5;
    if (snapshots.length >= 6) healthScore += 5;
    healthScore = Math.max(0, Math.min(100, healthScore));

    const healthGrade = healthScore >= 85 ? "A" : healthScore >= 70 ? "B" : healthScore >= 55 ? "C" : "Needs Work";

    // ---- Smart alerts ----
    const alerts: Array<{
      id: string;
      severity: "high" | "medium" | "low";
      category: "financial" | "equipment" | "maintenance";
      title: string;
      detail: string;
      equipmentId?: number;
    }> = [];

    if (snapshots.length >= 2) {
      const sortedAsc = [...monthlyTrend];
      const last = sortedAsc[sortedAsc.length - 1];
      const prev = sortedAsc[sortedAsc.length - 2];
      const lastNoi = (last?.revenue || 0) - (last?.expenses || 0);
      const prevNoi = (prev?.revenue || 0) - (prev?.expenses || 0);
      if (prevNoi > 0) {
        const variancePct = ((lastNoi - prevNoi) / prevNoi) * 100;
        if (variancePct <= -10) {
          alerts.push({
            id: `noi-drop-${last.month}`,
            severity: variancePct <= -25 ? "high" : "medium",
            category: "financial",
            title: `NOI dropped ${Math.abs(Math.round(variancePct))}% month-over-month`,
            detail: `${last.month}: $${Math.round(lastNoi).toLocaleString()} vs ${prev.month}: $${Math.round(prevNoi).toLocaleString()}. Review expense breakdown for the spike.`,
          });
        } else if (variancePct >= 25) {
          alerts.push({
            id: `noi-jump-${last.month}`,
            severity: "low",
            category: "financial",
            title: `NOI jumped ${Math.round(variancePct)}% month-over-month`,
            detail: `${last.month}: $${Math.round(lastNoi).toLocaleString()} vs ${prev.month}: $${Math.round(prevNoi).toLocaleString()}. Confirm this is sustainable, not a timing artifact.`,
          });
        }
      }
    }

    const now = Date.now();
    for (const e of equipmentItems) {
      if (!e.purchaseDate) continue;
      const ageYears = (now - new Date(e.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      const life = e.expectedLifeYears || 15;
      const eolPct = ageYears / life;
      const label = `${e.brand}${e.model ? ` ${e.model}` : ""}`;
      if (eolPct >= 1.0) {
        alerts.push({
          id: `eol-${e.id}`,
          severity: "high",
          category: "equipment",
          title: `${label} is past end-of-life`,
          detail: `${ageYears.toFixed(1)} yrs old vs ${life}-yr expected life. Plan replacement and price it into next year's CapEx.`,
          equipmentId: e.id,
        });
      } else if (eolPct >= 0.85) {
        alerts.push({
          id: `eol-soon-${e.id}`,
          severity: "medium",
          category: "equipment",
          title: `${label} approaching end-of-life`,
          detail: `${ageYears.toFixed(1)} of ${life} yrs (${Math.round(eolPct * 100)}%). Start budgeting for replacement.`,
          equipmentId: e.id,
        });
      }
    }

    for (const e of equipmentItems) {
      const last = e.lastServiceDate ? new Date(e.lastServiceDate).getTime() : null;
      if (!last) continue;
      const daysSince = (now - last) / (24 * 60 * 60 * 1000);
      if (daysSince > 365) {
        alerts.push({
          id: `maint-overdue-${e.id}`,
          severity: daysSince > 540 ? "high" : "medium",
          category: "maintenance",
          title: `${e.brand}${e.model ? ` ${e.model}` : ""} hasn't been serviced in ${Math.round(daysSince / 30)} months`,
          detail: `Last service: ${new Date(last).toLocaleDateString()}. Schedule preventive maintenance before a breakdown.`,
          equipmentId: e.id,
        });
      }
    }

    alerts.sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      return order[a.severity] - order[b.severity];
    });

    res.json({
      hasData: true,
      valuation: {
        low: Math.round(lowValue),
        mid: Math.round(avgValue),
        high: Math.round(highValue),
        methods: {
          revenueMultiple: { low: Math.round(revenueMultipleLow), high: Math.round(revenueMultipleHigh) },
          sdeMultiple: { low: Math.round(sdeMultipleLow), high: Math.round(sdeMultipleHigh) },
          capRate: { low: Math.round(capRateLow), high: Math.round(capRateHigh) },
          assetBased: Math.round(assetBased),
        },
      },
      financials: {
        annualRevenue: Math.round(annualRevenue),
        annualExpenses: Math.round(annualExpenses),
        noi: Math.round(noi),
        sde: Math.round(sde),
        profitMargin: Math.round(profitMargin * 10) / 10,
        revenuePerSqFt: revenuePerSqFt ? Math.round(revenuePerSqFt) : null,
        revenuePerMachine: revenuePerMachine ? Math.round(revenuePerMachine) : null,
        revenueGrowth: Math.round(revenueGrowth * 10) / 10,
        latestMonthRevenue,
        utilityPercent: Math.round(utilityPercent * 10) / 10,
        laborPercent: Math.round(laborPercent * 10) / 10,
        rentPercent: Math.round(rentPercent * 10) / 10,
        maintenancePercent: Math.round(maintenancePercent * 10) / 10,
        avgTurnsPerDay: avgTurnsPerDay ? Math.round(avgTurnsPerDay * 10) / 10 : null,
        expenseBreakdown,
      },
      healthScore,
      healthGrade,
      equipment: {
        count: equipmentItems.length,
        totalValue: totalEquipmentValue,
        appraisedCount: appraisedValueCount,
        items: equipmentItems,
      },
      trends: {
        monthly: monthlyTrend,
        valuation: valuationTrend,
      },
      snapshots: snapshots.length,
      monthsCovered: snapshots.length,
      alerts,
    });
  } catch (e: any) {
    console.error("Valuation error:", e);
    res.status(500).json({ message: e.message });
  }
});

router.get("/api/my-laundromat/properties/:id/action-items", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const propertyId = parseInt(req.params.id);
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Property not found" });

    const snapshots = await db.select().from(ownerFinancialSnapshots)
      .where(eq(ownerFinancialSnapshots.propertyId, propertyId))
      .orderBy(desc(ownerFinancialSnapshots.month))
      .limit(12);

    const equipmentItems = await db.select().from(ownerEquipment)
      .where(eq(ownerEquipment.propertyId, propertyId));

    const actionItems: { priority: "high" | "medium" | "low"; category: string; title: string; description: string; impact: string }[] = [];

    if (snapshots.length === 0) {
      actionItems.push({ priority: "high", category: "Data", title: "Start tracking monthly financials", description: "Add your first monthly revenue and expense snapshot to unlock live valuation, trend analysis, and AI-powered insights.", impact: "Unlocks all financial intelligence features" });
    }

    if (equipmentItems.length === 0) {
      actionItems.push({ priority: "high", category: "Equipment", title: "Add your equipment inventory", description: "Document your washers, dryers, and other machines to track depreciation, plan replacements, and get accurate asset-based valuations.", impact: "Improves valuation accuracy by 15-25%" });
    }

    if (snapshots.length > 0) {
      const totalGross = snapshots.reduce((s, r) => s + (r.grossRevenue || 0), 0);
      const totalUtilities = snapshots.reduce((s, r) => s + (r.utilities || 0), 0);
      const totalLabor = snapshots.reduce((s, r) => s + (r.labor || 0), 0);
      const totalRent = snapshots.reduce((s, r) => s + (r.rent || 0), 0);
      const utilPct = totalGross > 0 ? (totalUtilities / totalGross) * 100 : 0;
      const laborPct = totalGross > 0 ? (totalLabor / totalGross) * 100 : 0;
      const rentPct = totalGross > 0 ? (totalRent / totalGross) * 100 : 0;

      if (utilPct > 22) {
        actionItems.push({ priority: "high", category: "Expenses", title: "Utility costs are above industry average", description: `Your utilities are ${utilPct.toFixed(1)}% of revenue (industry avg: 18%). Consider LED lighting, high-efficiency machines, or renegotiating utility rates.`, impact: `Potential savings of $${Math.round(totalGross * 0.04 / snapshots.length)}/month` });
      }
      if (laborPct > 16) {
        actionItems.push({ priority: "medium", category: "Operations", title: "Optimize labor costs", description: `Labor is ${laborPct.toFixed(1)}% of revenue (industry avg: 12%). Consider adjusting staffing during off-peak hours or implementing self-service options.`, impact: `Could save $${Math.round(totalGross * 0.03 / snapshots.length)}/month` });
      }
      if (rentPct > 28) {
        actionItems.push({ priority: "medium", category: "Lease", title: "Rent-to-revenue ratio is high", description: `Rent is ${rentPct.toFixed(1)}% of revenue (target: <25%). When your lease renews, negotiate based on your tracked financials or explore subletting unused space.`, impact: "Healthier cash flow and improved valuation" });
      }

      const latest = snapshots[0];
      const prev = snapshots.length >= 2 ? snapshots[1] : null;
      if (prev && latest.grossRevenue && prev.grossRevenue) {
        const growth = ((latest.grossRevenue - prev.grossRevenue) / prev.grossRevenue) * 100;
        if (growth < -5) {
          actionItems.push({ priority: "high", category: "Revenue", title: "Revenue declined last month", description: `Revenue dropped ${Math.abs(growth).toFixed(1)}% from the previous month. Review pricing, marketing spend, and check for equipment downtime that may have impacted throughput.`, impact: "Stabilize revenue to protect business value" });
        }
      }

      if (snapshots.length < 6) {
        actionItems.push({ priority: "medium", category: "Data", title: `Track ${6 - snapshots.length} more months of financials`, description: "6+ months of data significantly improves valuation accuracy and unlocks trend analysis. Keep adding monthly snapshots.", impact: "More accurate valuation and better sell-timing insights" });
      }

      const annualRev = (totalGross / snapshots.length) * 12;
      if (prop.machineCount && annualRev / prop.machineCount < 10000) {
        actionItems.push({ priority: "medium", category: "Revenue", title: "Revenue per machine is below average", description: `At $${Math.round(annualRev / prop.machineCount).toLocaleString()}/machine/year, you're below the $12-14k industry average. Consider raising vend prices or improving machine utilization.`, impact: "Boost revenue without adding machines" });
      }

      if (!latest.wdfRevenue || latest.wdfRevenue === 0) {
        actionItems.push({ priority: "low", category: "Growth", title: "Consider adding Wash-Dry-Fold service", description: "WDF typically adds 25-40% revenue with modest labor investment. It also increases customer retention and differentiates you from competitors.", impact: "Potential 25-40% revenue increase" });
      }
    }

    const agingEquipment = equipmentItems.filter(e => {
      if (!e.purchaseDate) return false;
      const ageYears = (Date.now() - new Date(e.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      return ageYears > 10;
    });
    if (agingEquipment.length > 0) {
      actionItems.push({ priority: "high", category: "Equipment", title: `${agingEquipment.length} machine(s) approaching end of useful life`, description: `${agingEquipment.map(e => `${e.brand} ${e.model || ""}`).join(", ")} — machines over 10 years old have higher breakdown risk and lower efficiency. Start planning replacements.`, impact: "Avoid costly emergency repairs and downtime" });
    }

    const poorCondition = equipmentItems.filter(e => e.condition === "poor");
    if (poorCondition.length > 0) {
      actionItems.push({ priority: "high", category: "Equipment", title: `${poorCondition.length} machine(s) in poor condition`, description: `${poorCondition.map(e => `${e.brand} ${e.model || ""}`).join(", ")} need attention. Poor-condition machines hurt customer experience and can lead to negative reviews.`, impact: "Prevent customer loss and negative reviews" });
    }

    if (!prop.squareFootage) {
      actionItems.push({ priority: "low", category: "Data", title: "Add your square footage", description: "Square footage enables revenue-per-sqft benchmarking against industry averages.", impact: "Better benchmarking and valuation context" });
    }

    actionItems.sort((a, b) => {
      const p = { high: 0, medium: 1, low: 2 };
      return p[a.priority] - p[b.priority];
    });

    res.json({ actionItems: actionItems.slice(0, 8) });
  } catch (e: any) {
    console.error("Action items error:", e);
    res.status(500).json({ message: e.message });
  }
});

router.get("/api/my-laundromat/properties/:id/cleanbi", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [property] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, id), eq(ownerProperties.userId, userId)));
    if (!property) return res.status(404).json({ message: "Property not found" });

    const address = property.address;
    const lat = property.lat;
    const lng = property.lng;

    const analyzeBody: any = { address };
    if (lat && lng) {
      analyzeBody.lat = lat;
      analyzeBody.lng = lng;
    }

    const protocol = req.headers["x-forwarded-proto"] || "http";
    const host = req.headers.host;
    const baseUrl = `${protocol}://${host}`;

    const analyzeRes = await fetch(`${baseUrl}/api/cleanbi-explorer/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: req.headers.cookie || "" },
      body: JSON.stringify(analyzeBody),
    });

    if (!analyzeRes.ok) {
      const errorText = await analyzeRes.text();
      return res.status(analyzeRes.status).json({ error: errorText });
    }

    const result = await analyzeRes.json();
    res.json(result);
  } catch (e: any) {
    console.error("CLEANBI proxy error:", e);
    res.status(500).json({ error: e.message });
  }
});

router.get("/api/my-laundromat/properties/:id/competitors", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [property] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, id), eq(ownerProperties.userId, userId)));
    if (!property) return res.status(404).json({ message: "Property not found" });

    const protocol = req.headers["x-forwarded-proto"] || "http";
    const host = req.headers.host;
    const baseUrl = `${protocol}://${host}`;

    const body: any = { address: property.address };
    if (property.lat && property.lng) {
      body.lat = property.lat;
      body.lng = property.lng;
    }

    try {
      const compRes = await fetch(`${baseUrl}/api/cleanbi-explorer/analyze-competitor`, {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: req.headers.cookie || "" },
        body: JSON.stringify(body),
      });

      if (compRes.ok) {
        const compData = await compRes.json();
        const competitors = (compData.competitors || []).map((c: any) => ({
          name: c.name || c.businessName || "Unknown",
          rating: c.rating || c.googleRating || null,
          reviewCount: c.reviewCount || c.totalReviews || null,
          distance: c.distance || null,
          threat: c.threatLevel || c.threat || (c.rating >= 4.2 ? "High" : c.rating >= 3.5 ? "Moderate" : "Low"),
          address: c.address || null,
        }));

        const highCount = competitors.filter((c: any) => c.threat === "High").length;
        const saturation = competitors.length > 8 ? "high" : competitors.length > 4 ? "moderate" : "low";

        const advantages: string[] = [];
        if (property.squareFootage && property.squareFootage > 2000) advantages.push("Larger facility gives you capacity to handle peak hours");
        if (property.businessType === "combo" || property.businessType === "pickup") advantages.push("Full-service model differentiates from self-service only competitors");
        if (property.machineCount && property.machineCount > 25) advantages.push("High machine count reduces customer wait times");
        if (highCount === 0) advantages.push("No high-threat competitors nearby — strong market position");

        res.json({ competitors, saturation, advantages, count: competitors.length });
      } else {
        res.json({ competitors: [], saturation: "unknown", advantages: [], count: 0, note: "Competitor data temporarily unavailable" });
      }
    } catch {
      res.json({ competitors: [], saturation: "unknown", advantages: [], count: 0 });
    }
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/api/my-laundromat/properties/:id/create-listing", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [property] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, id), eq(ownerProperties.userId, userId)));
    if (!property) return res.status(404).json({ message: "Property not found" });

    const snapshots = await db.select().from(ownerFinancialSnapshots)
      .where(eq(ownerFinancialSnapshots.propertyId, id))
      .orderBy(desc(ownerFinancialSnapshots.month));

    const equipmentItems = await db.select().from(ownerEquipment)
      .where(eq(ownerEquipment.propertyId, id));

    const latestRevenue = snapshots.length > 0 ? snapshots[0].grossRevenue || 0 : 0;
    const annualRevenue = latestRevenue * 12;

    res.json({
      success: true,
      listing: {
        title: property.name,
        address: property.address,
        businessType: property.businessType,
        squareFootage: property.squareFootage,
        machineCount: property.machineCount,
        yearEstablished: property.yearEstablished,
        askingPrice: property.purchasePrice,
        annualRevenue,
        equipmentCount: equipmentItems.length,
        description: `${property.name} — a ${property.businessType || "self-service"} laundromat located at ${property.address}. ${property.squareFootage ? `${property.squareFootage} sq ft facility` : ""} ${property.machineCount ? `with ${property.machineCount} machines` : ""}. ${property.yearEstablished ? `Established ${property.yearEstablished}.` : ""}`,
      },
    });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/api/my-laundromat/properties/:id/photos", photoUpload.single("photo"), async (req: any, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [property] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, id), eq(ownerProperties.userId, userId)));
    if (!property) return res.status(404).json({ message: "Property not found" });
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const safeName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
    const fileName = `my-laundromat/${id}/${Date.now()}-${safeName}`;
    const publicDir = objectStorage.getPublicObjectSearchPaths()[0];
    const fullPath = `${publicDir}/${fileName}`;
    const { bucketName, objectName } = parseObjectPath(fullPath);
    const bucket = objectStorageClient.bucket(bucketName);
    const fileRef = bucket.file(objectName);
    await fileRef.save(req.file.buffer, {
      contentType: req.file.mimetype,
      metadata: { cacheControl: "public, max-age=31536000" },
    });
    const publicUrl = `/api/public-objects/${fileName}`;

    const currentPhotos = property.photos || [];
    const updatedPhotos = [...currentPhotos, publicUrl];
    const [updated] = await db.update(ownerProperties)
      .set({ photos: updatedPhotos, updatedAt: new Date() })
      .where(eq(ownerProperties.id, id))
      .returning();
    res.json({ url: publicUrl, photos: updated.photos });
  } catch (e: any) {
    console.error("Photo upload error:", e);
    res.status(500).json({ message: e.message });
  }
});

router.delete("/api/my-laundromat/properties/:id/photos", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const id = parseInt(req.params.id);
    const [property] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, id), eq(ownerProperties.userId, userId)));
    if (!property) return res.status(404).json({ message: "Property not found" });

    const { url } = req.body;
    const currentPhotos = property.photos || [];
    const updatedPhotos = currentPhotos.filter((p: string) => p !== url);
    const [updated] = await db.update(ownerProperties)
      .set({ photos: updatedPhotos, updatedAt: new Date() })
      .where(eq(ownerProperties.id, id))
      .returning();
    res.json({ photos: updated.photos });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/api/my-laundromat/properties/:id/scenarios", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const propertyId = parseInt(req.params.id);
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Property not found" });
    const scenarios = await db.select().from(ownerScenarios)
      .where(and(eq(ownerScenarios.propertyId, propertyId), eq(ownerScenarios.userId, userId)))
      .orderBy(desc(ownerScenarios.createdAt));
    res.json(scenarios);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/api/my-laundromat/properties/:id/scenarios", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const propertyId = parseInt(req.params.id);
    const [prop] = await db.select().from(ownerProperties)
      .where(and(eq(ownerProperties.id, propertyId), eq(ownerProperties.userId, userId)));
    if (!prop) return res.status(404).json({ message: "Property not found" });
    const { name, variables, results } = req.body;
    if (!name || !variables || !results) return res.status(400).json({ message: "name, variables, and results are required" });
    const [scenario] = await db.insert(ownerScenarios).values({
      propertyId, userId, name, variables, results,
    }).returning();
    res.json(scenario);
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.delete("/api/my-laundromat/properties/:id/scenarios/:scenarioId", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const propertyId = parseInt(req.params.id);
    const scenarioId = parseInt(req.params.scenarioId);
    const [scenario] = await db.select().from(ownerScenarios)
      .where(and(eq(ownerScenarios.id, scenarioId), eq(ownerScenarios.propertyId, propertyId), eq(ownerScenarios.userId, userId)));
    if (!scenario) return res.status(404).json({ message: "Scenario not found" });
    await db.delete(ownerScenarios).where(eq(ownerScenarios.id, scenarioId));
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

// ===== Owner onboarding flag =====
// Returns whether this user has completed the owner first-run wizard.
router.get("/api/my-laundromat/onboarding-status", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const [u] = await db.select({ onboardingCompleted: users.onboardingCompleted })
      .from(users).where(eq(users.id, userId)).limit(1);
    const propCount = await db.select({ id: ownerProperties.id })
      .from(ownerProperties).where(eq(ownerProperties.userId, userId)).limit(1);
    res.json({
      onboardingCompleted: !!u?.onboardingCompleted,
      hasProperties: propCount.length > 0,
    });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/api/my-laundromat/onboarding-complete", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    await db.update(users)
      .set({ onboardingCompleted: true })
      .where(eq(users.id, userId));
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
