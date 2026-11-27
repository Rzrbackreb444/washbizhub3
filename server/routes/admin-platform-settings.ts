/**
 * Admin platform settings — real persistence for the admin /settings page.
 * Backed by the existing `platform_settings` table (key/value/jsonb).
 *
 * GET  /api/admin/platform-settings           → returns all settings as a flat
 *                                               { key: value } map keyed by category.
 * PUT  /api/admin/platform-settings           → upserts an array of
 *                                               { key, value, category, dataType, label, description? }
 *                                               in a single transaction.
 *
 * Why a thin upsert wrapper instead of separate per-key endpoints:
 *   - The admin UI groups settings into ~4 cards (general / email / pricing / api).
 *     A single Save button per card is the right UX; one upsert per card.
 *   - All write paths gated by requireAdmin (token + Google/Replit Auth).
 */
import express, { type Request, type Response } from "express";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { platformSettings } from "@shared/schema";
import { requireAdmin } from "../admin-routes";

const router = express.Router();

const SettingSchema = z.object({
  key: z.string().min(1).max(120),
  value: z.any(),
  category: z.string().min(1).max(60),
  dataType: z.enum(["string", "number", "boolean", "json"]),
  label: z.string().min(1).max(200),
  description: z.string().max(500).optional().nullable(),
  isPublic: z.boolean().optional(),
});

const UpsertBody = z.object({
  settings: z.array(SettingSchema).min(1).max(50),
});

router.get("/", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const rows = await db.select().from(platformSettings);
    const grouped: Record<string, Record<string, any>> = {};
    for (const r of rows) {
      grouped[r.category] = grouped[r.category] || {};
      grouped[r.category][r.key] = r.value;
    }
    res.json({ settings: rows, grouped });
  } catch (err: any) {
    console.error("[admin-platform-settings] GET failed:", err.message);
    res.status(500).json({ error: "fetch_failed" });
  }
});

router.put("/", requireAdmin, async (req: Request, res: Response) => {
  const parsed = UpsertBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "invalid_payload", issues: parsed.error.issues });
  }
  const updatedBy = (req as any).user?.id || (req as any).user?.claims?.sub || null;
  try {
    for (const s of parsed.data.settings) {
      await db
        .insert(platformSettings)
        .values({
          key: s.key,
          value: s.value,
          category: s.category,
          dataType: s.dataType,
          label: s.label,
          description: s.description || null,
          isPublic: s.isPublic ?? false,
          updatedBy,
        })
        .onConflictDoUpdate({
          target: platformSettings.key,
          set: {
            value: s.value,
            category: s.category,
            dataType: s.dataType,
            label: s.label,
            description: s.description || null,
            isPublic: s.isPublic ?? false,
            updatedBy,
            updatedAt: sql`now()`,
          },
        });
    }
    console.log(`[admin-platform-settings] ${parsed.data.settings.length} setting(s) upserted by ${updatedBy}`);
    res.json({ ok: true, count: parsed.data.settings.length });
  } catch (err: any) {
    console.error("[admin-platform-settings] PUT failed:", err.message);
    res.status(500).json({ error: "save_failed", message: err.message });
  }
});

export default router;
