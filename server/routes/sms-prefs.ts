/**
 * SMS preferences endpoint — lets a logged-in user view and toggle their
 * transactional-SMS opt-in plus update the phone number on file.
 *
 * Mounted at /api/me/sms-prefs. All access goes through requireAuth.
 *
 * Why a dedicated endpoint instead of folding into a generic profile PATCH:
 *   - TCPA-relevant changes deserve an explicit, audited code path with
 *     timestamped server-side logs of when consent was granted/revoked.
 *   - Phone-format normalization (digits-only stored) is owned in one place.
 */
import express, { type Request, type Response } from "express";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { users } from "@shared/schema";
import { requireAuth } from "../services/unified-auth";

const router = express.Router();

const PrefsSchema = z.object({
  phone: z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .transform((v) => (v ? v.replace(/[^\d+]/g, "") : v)),
  smsOptIn: z.boolean().optional(),
});

router.get("/", requireAuth, async (req: any, res: Response) => {
  const userId = req.user?.claims?.sub || req.user?.id;
  if (!userId) return res.status(401).json({ error: "auth_required" });
  const [row] = await db
    .select({ phone: users.phone, smsOptIn: users.smsOptIn })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!row) return res.status(404).json({ error: "user_not_found" });
  return res.json({ phone: row.phone || null, smsOptIn: !!row.smsOptIn });
});

router.patch("/", requireAuth, async (req: any, res: Response) => {
  const userId = req.user?.claims?.sub || req.user?.id;
  if (!userId) return res.status(401).json({ error: "auth_required" });
  const parsed = PrefsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "invalid_payload", issues: parsed.error.issues });
  }
  const { phone, smsOptIn } = parsed.data;

  // If a user is opting IN, they must have a phone number on file (either
  // already saved OR being supplied in this same request).
  if (smsOptIn === true) {
    const [existing] = await db
      .select({ phone: users.phone })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const phoneResolved = phone ?? existing?.phone ?? null;
    if (!phoneResolved || phoneResolved.replace(/\D/g, "").length < 10) {
      return res.status(400).json({
        error: "phone_required_for_opt_in",
        message: "A valid phone number (10+ digits) is required to opt in to SMS.",
      });
    }
  }

  const patch: Record<string, any> = {};
  if (phone !== undefined) patch.phone = phone || null;
  if (smsOptIn !== undefined) patch.smsOptIn = smsOptIn;
  if (Object.keys(patch).length === 0) {
    return res.status(400).json({ error: "no_fields_supplied" });
  }
  await db.update(users).set(patch).where(eq(users.id, userId));
  console.log(
    `[sms-prefs] user=${userId} updated:` +
      (patch.phone !== undefined ? ` phone=set` : "") +
      (patch.smsOptIn !== undefined ? ` optIn=${patch.smsOptIn}` : ""),
  );
  return res.json({ ok: true });
});

export default router;
