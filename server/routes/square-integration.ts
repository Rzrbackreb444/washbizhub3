/**
 * Square POS integration routes.
 * Per-user OAuth: each WashBizHub owner connects their own Square account.
 *
 * Endpoints (all gated by requireAuth except the OAuth callback):
 *   GET  /api/integrations/square/status          → list this user's connections + last sync
 *   GET  /api/integrations/square/connect         → 302 to Square authorize URL
 *   GET  /api/integrations/square/callback        → exchanges code, persists encrypted tokens
 *   POST /api/integrations/square/sync            → pull last 30d revenue
 *   POST /api/integrations/square/select-locations→ choose which Square locations to track
 *   POST /api/integrations/square/disconnect      → revoke + delete connection
 *   GET  /api/integrations/square/revenue/:laundromatId?days=30 → live revenue series
 */

import { Router, type Request, type Response } from "express";
import crypto from "crypto";
import { db } from "../db";
import { eq, and, desc, gte, lt, sql } from "drizzle-orm";
import { squareConnections, squareDailyRevenue, laundromats } from "@shared/schema";
import { getUserId } from "../services/unified-auth";
import { requireAuth } from "../middleware/tier-gate";
import { encrypt, decrypt } from "../lib/square-crypto";
import {
  isSquareConfigured,
  buildAuthorizeUrl,
  exchangeCodeForToken,
  refreshAccessToken,
  revokeToken,
  listLocations,
  fetchDailyRevenue,
  computeBaseUrl,
  SQUARE_SCOPES,
} from "../lib/square-client";

const router = Router();
const STATE_TTL_MS = 15 * 60 * 1000;
// In-memory state store: state -> { userId, expiresAt, redirectUri, returnTo }
// 15-min TTL is plenty for an OAuth round-trip; restart loses pending requests, which is acceptable.
const pendingStates = new Map<string, { userId: string; expiresAt: number; redirectUri: string; returnTo: string }>();

function pruneStates() {
  const now = Date.now();
  for (const [k, v] of pendingStates.entries()) if (v.expiresAt < now) pendingStates.delete(k);
}

function callbackUrl(req: Request): string {
  return `${computeBaseUrl(req)}/api/integrations/square/callback`;
}

async function ensureFreshToken(connId: string): Promise<string | null> {
  const [conn] = await db.select().from(squareConnections).where(eq(squareConnections.id, connId));
  if (!conn) return null;
  // Refresh 5 min before expiry
  if (conn.tokenExpiresAt && conn.tokenExpiresAt.getTime() - Date.now() > 5 * 60_000) {
    return decrypt(conn.accessTokenEnc);
  }
  try {
    const refreshTok = decrypt(conn.refreshTokenEnc);
    const refreshed = await refreshAccessToken(refreshTok);
    await db.update(squareConnections).set({
      accessTokenEnc: encrypt(refreshed.access_token),
      refreshTokenEnc: encrypt(refreshed.refresh_token),
      tokenExpiresAt: new Date(refreshed.expires_at),
      status: "active",
      updatedAt: new Date(),
    }).where(eq(squareConnections.id, connId));
    return refreshed.access_token;
  } catch (e: any) {
    await db.update(squareConnections).set({
      status: "expired",
      lastSyncError: `Token refresh failed: ${e?.message || e}`.slice(0, 500),
      updatedAt: new Date(),
    }).where(eq(squareConnections.id, connId));
    return null;
  }
}

router.get("/status", requireAuth, async (req: Request, res: Response) => {
  const userId = getUserId(req)!;
  const conns = await db.select({
    id: squareConnections.id,
    merchantId: squareConnections.merchantId,
    merchantName: squareConnections.merchantName,
    laundromatId: squareConnections.laundromatId,
    selectedLocationIds: squareConnections.selectedLocationIds,
    locationsCache: squareConnections.locationsCache,
    environment: squareConnections.environment,
    lastSyncedAt: squareConnections.lastSyncedAt,
    lastSyncError: squareConnections.lastSyncError,
    status: squareConnections.status,
    createdAt: squareConnections.createdAt,
  }).from(squareConnections).where(eq(squareConnections.userId, userId)).orderBy(desc(squareConnections.createdAt));
  res.json({
    configured: isSquareConfigured(),
    connections: conns,
  });
});

router.get("/connect", requireAuth, (req: Request, res: Response) => {
  if (!isSquareConfigured()) {
    return res.status(503).json({ error: "Square is not configured on this server (missing SQUARE_APPLICATION_ID/SECRET)" });
  }
  pruneStates();
  const userId = getUserId(req)!;
  const state = crypto.randomBytes(24).toString("base64url");
  const redirectUri = callbackUrl(req);
  const returnTo = String(req.query.returnTo || "/my-laundromat?square=connected");
  pendingStates.set(state, { userId, expiresAt: Date.now() + STATE_TTL_MS, redirectUri, returnTo });
  res.redirect(buildAuthorizeUrl(state, redirectUri));
});

router.get("/callback", async (req: Request, res: Response) => {
  pruneStates();
  const code = String(req.query.code || "");
  const state = String(req.query.state || "");
  const errorParam = String(req.query.error || "");
  const pending = pendingStates.get(state);
  if (!pending) {
    return res.status(400).send(renderResultPage("Square connection failed", "The authorization session expired or is invalid. Please try again.", "/my-laundromat"));
  }
  pendingStates.delete(state);
  if (errorParam) {
    return res.redirect(`${pending.returnTo}${pending.returnTo.includes("?") ? "&" : "?"}square_error=${encodeURIComponent(errorParam)}`);
  }
  if (!code) {
    return res.status(400).send(renderResultPage("Square connection failed", "No authorization code returned.", pending.returnTo));
  }
  try {
    const tok = await exchangeCodeForToken(code, pending.redirectUri);
    // Try to fetch merchant name + locations (best effort)
    const locations = await listLocations(tok.access_token).catch(() => null);
    const merchantName = locations && locations.length > 0
      ? (locations[0]?.name || `Merchant ${tok.merchant_id.slice(0, 6)}`)
      : `Merchant ${tok.merchant_id.slice(0, 6)}`;

    // Upsert by (userId, merchantId)
    const existing = await db.select().from(squareConnections)
      .where(and(eq(squareConnections.userId, pending.userId), eq(squareConnections.merchantId, tok.merchant_id)));
    if (existing.length > 0) {
      await db.update(squareConnections).set({
        accessTokenEnc: encrypt(tok.access_token),
        refreshTokenEnc: encrypt(tok.refresh_token),
        tokenExpiresAt: new Date(tok.expires_at),
        merchantName,
        scopes: SQUARE_SCOPES,
        environment: (process.env.SQUARE_ENVIRONMENT || "sandbox").toLowerCase(),
        locationsCache: locations || [],
        status: "active",
        lastSyncError: null,
        updatedAt: new Date(),
      }).where(eq(squareConnections.id, existing[0].id));
    } else {
      await db.insert(squareConnections).values({
        userId: pending.userId,
        merchantId: tok.merchant_id,
        merchantName,
        accessTokenEnc: encrypt(tok.access_token),
        refreshTokenEnc: encrypt(tok.refresh_token),
        tokenExpiresAt: new Date(tok.expires_at),
        scopes: SQUARE_SCOPES,
        environment: (process.env.SQUARE_ENVIRONMENT || "sandbox").toLowerCase(),
        selectedLocationIds: locations && locations.length === 1 ? [locations[0].id] : [],
        locationsCache: locations || [],
        status: "active",
      });
    }
    return res.redirect(pending.returnTo);
  } catch (e: any) {
    console.error("[square-callback]", e);
    return res.status(500).send(renderResultPage("Square connection failed", e?.message || "Unknown error", pending.returnTo));
  }
});

router.post("/select-locations", requireAuth, async (req: Request, res: Response) => {
  const userId = getUserId(req)!;
  const { connectionId, locationIds, laundromatId } = req.body || {};
  if (!connectionId || !Array.isArray(locationIds)) {
    return res.status(400).json({ error: "connectionId and locationIds[] required" });
  }
  const [conn] = await db.select().from(squareConnections).where(and(eq(squareConnections.id, connectionId), eq(squareConnections.userId, userId)));
  if (!conn) return res.status(404).json({ error: "Connection not found" });

  // If laundromatId supplied, verify ownership
  if (laundromatId) {
    const [l] = await db.select().from(laundromats).where(and(eq(laundromats.id, laundromatId), eq(laundromats.userId, userId)));
    if (!l) return res.status(403).json({ error: "Laundromat not owned by this user" });
  }

  await db.update(squareConnections).set({
    selectedLocationIds: locationIds,
    laundromatId: laundromatId || conn.laundromatId,
    updatedAt: new Date(),
  }).where(eq(squareConnections.id, connectionId));
  res.json({ ok: true });
});

router.post("/sync", requireAuth, async (req: Request, res: Response) => {
  const userId = getUserId(req)!;
  const { connectionId, days } = req.body || {};
  if (!connectionId) return res.status(400).json({ error: "connectionId required" });
  const [conn] = await db.select().from(squareConnections).where(and(eq(squareConnections.id, connectionId), eq(squareConnections.userId, userId)));
  if (!conn) return res.status(404).json({ error: "Connection not found" });

  const accessToken = await ensureFreshToken(conn.id);
  if (!accessToken) {
    return res.status(401).json({ error: "Square token expired and could not refresh — please reconnect." });
  }

  const lookback = Math.min(Math.max(Number(days) || 30, 1), 90);
  const targetLocs = (conn.selectedLocationIds && conn.selectedLocationIds.length > 0)
    ? conn.selectedLocationIds
    : (Array.isArray(conn.locationsCache) ? (conn.locationsCache as any[]).map(l => l.id).filter(Boolean) : []);

  if (targetLocs.length === 0) {
    return res.status(400).json({ error: "No locations selected. POST /select-locations first." });
  }

  let totalRows = 0;
  const errors: string[] = [];
  for (const locId of targetLocs) {
    const rows = await fetchDailyRevenue(accessToken, locId, lookback);
    if (rows === null) {
      errors.push(`location ${locId}: fetch failed`);
      continue;
    }
    for (const r of rows) {
      // Upsert
      await db.insert(squareDailyRevenue).values({
        connectionId: conn.id,
        locationId: locId,
        laundromatId: conn.laundromatId || null,
        date: r.date,
        grossCents: r.grossCents,
        netCents: r.netCents,
        refundedCents: r.refundedCents,
        transactionCount: r.transactionCount,
      }).onConflictDoUpdate({
        target: [squareDailyRevenue.connectionId, squareDailyRevenue.locationId, squareDailyRevenue.date],
        set: {
          grossCents: r.grossCents,
          netCents: r.netCents,
          refundedCents: r.refundedCents,
          transactionCount: r.transactionCount,
          laundromatId: conn.laundromatId || null,
          syncedAt: new Date(),
        },
      });
      totalRows += 1;
    }
  }
  await db.update(squareConnections).set({
    lastSyncedAt: new Date(),
    lastSyncError: errors.length > 0 ? errors.join("; ").slice(0, 500) : null,
    updatedAt: new Date(),
  }).where(eq(squareConnections.id, conn.id));

  res.json({ ok: true, days: lookback, locations: targetLocs.length, rowsUpserted: totalRows, errors });
});

router.get("/revenue", requireAuth, async (req: Request, res: Response) => {
  const userId = getUserId(req)!;
  const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
  const sinceDate = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  const conns = await db.select({ id: squareConnections.id }).from(squareConnections).where(eq(squareConnections.userId, userId));
  if (conns.length === 0) return res.json({ days, totals: { grossCents: 0, netCents: 0, transactionCount: 0 }, series: [] });

  const connIds = conns.map(c => c.id);
  const rows = await db.select().from(squareDailyRevenue)
    .where(and(
      sql`${squareDailyRevenue.connectionId} = ANY(${connIds})`,
      gte(squareDailyRevenue.date, sinceDate),
    ))
    .orderBy(squareDailyRevenue.date);

  // Aggregate across locations into one date series
  const byDate = new Map<string, { grossCents: number; netCents: number; transactionCount: number }>();
  for (const r of rows) {
    const cur = byDate.get(r.date) || { grossCents: 0, netCents: 0, transactionCount: 0 };
    cur.grossCents += r.grossCents;
    cur.netCents += r.netCents;
    cur.transactionCount += r.transactionCount;
    byDate.set(r.date, cur);
  }
  const series = Array.from(byDate.entries()).map(([date, v]) => ({ date, ...v })).sort((a, b) => a.date.localeCompare(b.date));
  const totals = series.reduce((acc, r) => ({
    grossCents: acc.grossCents + r.grossCents,
    netCents: acc.netCents + r.netCents,
    transactionCount: acc.transactionCount + r.transactionCount,
  }), { grossCents: 0, netCents: 0, transactionCount: 0 });
  res.json({ days, totals, series });
});

// Monthly aggregate for a single calendar month (YYYY-MM), summed across all
// of this user's Square connections. Powers the "Pull from Square" button in
// the My Laundromat financials modal so owners can drop real POS card revenue
// straight into the valuation instead of typing it. Aggregates across
// connections (not by laundromatId) to mirror /revenue and avoid a mismatched
// join against ownerProperties.
router.get("/monthly", requireAuth, async (req: Request, res: Response) => {
  const userId = getUserId(req)!;
  const month = String(req.query.month || "");
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return res.status(400).json({ error: "month must be YYYY-MM" });
  }
  const [y, m] = month.split("-").map(Number);
  const start = `${month}-01`;
  const nextY = m === 12 ? y + 1 : y;
  const nextM = m === 12 ? 1 : m + 1;
  const nextStart = `${nextY}-${String(nextM).padStart(2, "0")}-01`;

  const conns = await db.select({ id: squareConnections.id }).from(squareConnections).where(eq(squareConnections.userId, userId));
  if (conns.length === 0) {
    return res.json({ month, grossCents: 0, netCents: 0, transactionCount: 0, hasData: false });
  }
  const connIds = conns.map(c => c.id);
  const rows = await db.select().from(squareDailyRevenue)
    .where(and(
      sql`${squareDailyRevenue.connectionId} = ANY(${connIds})`,
      gte(squareDailyRevenue.date, start),
      lt(squareDailyRevenue.date, nextStart),
    ));
  const totals = rows.reduce((acc, r) => ({
    grossCents: acc.grossCents + r.grossCents,
    netCents: acc.netCents + r.netCents,
    transactionCount: acc.transactionCount + r.transactionCount,
  }), { grossCents: 0, netCents: 0, transactionCount: 0 });
  res.json({ month, ...totals, hasData: rows.length > 0 });
});

router.post("/disconnect", requireAuth, async (req: Request, res: Response) => {
  const userId = getUserId(req)!;
  const { connectionId } = req.body || {};
  if (!connectionId) return res.status(400).json({ error: "connectionId required" });
  const [conn] = await db.select().from(squareConnections).where(and(eq(squareConnections.id, connectionId), eq(squareConnections.userId, userId)));
  if (!conn) return res.status(404).json({ error: "Connection not found" });
  try {
    const tok = decrypt(conn.accessTokenEnc);
    await revokeToken(tok, conn.merchantId);
  } catch {}
  await db.delete(squareConnections).where(eq(squareConnections.id, conn.id));
  res.json({ ok: true });
});

function renderResultPage(title: string, body: string, returnTo: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><meta name="robots" content="noindex"><style>body{font-family:system-ui,sans-serif;max-width:560px;margin:48px auto;padding:0 16px;color:#0c1428}h1{font-size:20px;margin:0 0 12px}p{color:#3a4254;line-height:1.55}a{display:inline-block;margin-top:16px;background:#09152B;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none}</style></head><body><h1>${title}</h1><p>${body}</p><a href="${returnTo}">Return to dashboard</a></body></html>`;
}

export default router;
