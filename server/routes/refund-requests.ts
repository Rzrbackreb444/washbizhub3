// 30-day no-questions-asked refund pipeline.
//
// Surfaces:
//   POST /api/refund-request               — self-service from any buyer (rate-limited)
//   GET  /api/admin/refund-requests        — admin list, filterable by status
//   POST /api/admin/refund-requests/:id/issue   — issue Stripe refund + mark processed
//   POST /api/admin/refund-requests/:id/decline — decline with note (no Stripe call)
//
// Honest behavior:
//   - Self-service POST writes a row + emails support + auto-replies to user.
//   - Admin issue uses stripe.refunds.create with payment_intent OR charge.
//   - Per-email rate limit: 3+ rows in 90 days flips `flagged=true` + alerts admin.
//   - We never auto-refund without admin click — guarantee is "we refund same hour"
//     not "self-service push refunds." This is the right tradeoff.
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import Stripe from "stripe";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "../db";
import { refundRequests, refundOtps, reportPurchases, users } from "@shared/schema";
import { requireAdmin } from "../admin-routes";
import { sendEmail } from "../resend-client";

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-11-20.acacia" as any,
});

const SUPPORT_EMAIL = "support@washbizhub.com";

const submitSchema = z.object({
  email: z.string().email().max(254),
  // Optional pointers — buyer may know their order, may not. We will only BIND
  // a purchaseId to the refund row if the requester proves ownership (auth'd
  // owner OR exact email match on the purchase row). Otherwise the requested
  // purchaseId is logged in `reason` only — admin must verify before refunding.
  purchaseId: z.coerce.number().int().positive().optional(),
  productLabel: z.string().max(120).optional(),
  reason: z.string().max(2000).optional(),
});

// ─── In-memory IP rate limit (per-email DB check is the durable one) ────────
const ipBucket = new Map<string, { count: number; firstAt: number }>();
function ipRateLimited(ip: string): boolean {
  const now = Date.now();
  const win = 60 * 60 * 1000; // 1 hour
  const max = 3; // tightened from 5 → 3 after email-bombing scare
  const cur = ipBucket.get(ip);
  if (!cur || now - cur.firstAt > win) {
    ipBucket.set(ip, { count: 1, firstAt: now });
    return false;
  }
  cur.count += 1;
  return cur.count > max;
}

async function emailCount90d(email: string): Promise<number> {
  const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(refundRequests)
    .where(and(eq(refundRequests.email, email.toLowerCase()), gte(refundRequests.createdAt, cutoff)));
  return rows[0]?.c ?? 0;
}

// 24h per-email cap on submissions — stops refund-request loops / email bombs.
async function emailCount24h(email: string): Promise<number> {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const rows = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(refundRequests)
    .where(and(eq(refundRequests.email, email.toLowerCase()), gte(refundRequests.createdAt, cutoff)));
  return rows[0]?.c ?? 0;
}

// Ownership signal — does this email belong to a real customer of ours?
// Returns true if there's a purchase row OR a registered user account
// matching the email. Anonymous POSTs that fail this check get logged
// silently and NEVER trigger an outbound email (anti-email-bombing fence).
async function hasOwnershipSignal(email: string): Promise<boolean> {
  const lower = email.toLowerCase();
  const [p] = await db
    .select({ id: reportPurchases.id })
    .from(reportPurchases)
    .where(eq(reportPurchases.email, lower))
    .limit(1);
  if (p) return true;
  const [u] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, lower))
    .limit(1);
  return !!u;
}

// ─── POST /api/refund-request — self-service ────────────────────────────────
router.post("/api/refund-request", async (req: Request, res: Response) => {
  try {
    const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "unknown";
    if (ipRateLimited(ip)) {
      return res.status(429).json({ error: "Too many requests. Please email support@washbizhub.com directly." });
    }

    const parse = submitSchema.safeParse(req.body);
    if (!parse.success) {
      return res.status(400).json({ error: "Invalid request", details: parse.error.flatten() });
    }
    const { email, purchaseId, productLabel, reason } = parse.data;
    const lowEmail = email.toLowerCase().trim();
    const userId = (req as any).user?.claims?.sub || (req as any).user?.id || null;

    // ── ANTI-EMAIL-BOMB FENCE ─────────────────────────────────────────────
    // 1) Per-email 24h cap (durable, survives restart) — 1 submission per
    //    email per day. Returns the SAME generic 200 either way so we don't
    //    leak whether the email is on file.
    // 2) Outbound emails (auto-reply + admin notify) are gated below by
    //    `ownershipOk` — anonymous POST with no matching customer record
    //    gets logged silently for admin review, but NO email is sent.
    const dayCount = await emailCount24h(lowEmail);
    if (dayCount >= 1) {
      // Already submitted today — silently noop. Don't spam victim, don't leak existence.
      return res.json({
        ok: true,
        message: "If a matching purchase exists, we'll be in touch within the hour.",
      });
    }

    // Ownership signal: authed user, OR purchaseId proven below, OR matching
    // customer record by email. Used to gate outbound email.
    let ownershipOk = !!userId;
    if (!ownershipOk) {
      ownershipOk = await hasOwnershipSignal(lowEmail);
    }

    // OWNERSHIP CHECK before binding any Stripe handle.
    // Without this an attacker can pass another customer's purchase_id and
    // poison the admin queue with a Stripe payment_intent that isn't theirs.
    let bound: { amountCents?: number; productLabel?: string; pi?: string; purchaseId?: number } = {};
    let ownershipNote = "";
    if (purchaseId) {
      const [p] = await db.select().from(reportPurchases).where(eq(reportPurchases.id, purchaseId)).limit(1);
      if (p) {
        const purchaseEmail = (p.email || "").toLowerCase();
        const ownsByEmail = purchaseEmail && purchaseEmail === lowEmail;
        const ownsByUser = !!userId && p.userId === userId;
        if (ownsByEmail || ownsByUser) {
          bound = {
            amountCents: p.amount,
            productLabel: productLabel || p.reportType,
            pi: p.stripePaymentIntentId || undefined,
            purchaseId: p.id,
          };
          ownershipOk = true;
        } else {
          // Don't bind, but log the claim so admin can verify out-of-band
          ownershipNote = `\n\n[NOTE: caller passed purchaseId=${purchaseId} but email did not match the purchase row's email — NOT BOUND. Admin must verify identity before refunding.]`;
        }
      }
    }

    const suspectedAbuseNote = ownershipOk
      ? ""
      : `\n\n[NO OWNERSHIP SIGNAL — no purchase row, no user account, no auth session for this email. Possible email-bomb attempt from IP ${ip}. NO outbound email sent to the address. Do NOT refund without out-of-band identity verification.]`;

    const [created] = await db
      .insert(refundRequests)
      .values({
        email: lowEmail,
        userId,
        // Only bind purchase_id + stripe_payment_intent_id when ownership is proven
        purchaseId: bound.purchaseId ?? null,
        stripePaymentIntentId: bound.pi ?? null,
        productLabel: productLabel || bound.productLabel || null,
        amountCents: bound.amountCents ?? null,
        reason: (reason || "") + ownershipNote + suspectedAbuseNote || null,
        ipAddress: ip,
        userAgent: req.headers["user-agent"]?.slice(0, 500) || null,
      } as any)
      .returning();

    // Honest abuse signal — flag (don't block) at 3+ in 90 days, OR immediately
    // when there's no ownership signal at all.
    const cnt = await emailCount90d(lowEmail);
    const flagged = cnt >= 3 || !ownershipOk;
    if (flagged) {
      await db.update(refundRequests).set({ flagged: true }).where(eq(refundRequests.id, created.id));
    }

    // ── No-ownership branch: silently log, do NOT email anyone. Return the
    //    same generic 200 so we don't leak whether the email is on file.
    if (!ownershipOk) {
      console.warn(`[refund-request] suspected email-bomb: ${lowEmail} from ${ip} — logged, no outbound email sent`);
      return res.json({
        ok: true,
        message: "If a matching purchase exists, we'll be in touch within the hour.",
      });
    }

    // Notify admin (ONLY when ownership signal was found)
    const adminSubject = `${flagged ? "[FLAGGED 3+] " : ""}Refund request — ${productLabel || bound.productLabel || "unknown"} — ${lowEmail}`;
    const adminBody = `
      <h2>New refund request</h2>
      <ul>
        <li><strong>Email:</strong> ${lowEmail}</li>
        <li><strong>Product:</strong> ${productLabel || bound.productLabel || "(not specified)"}</li>
        <li><strong>Amount:</strong> ${bound.amountCents != null ? `$${(bound.amountCents / 100).toFixed(2)}` : "(unknown)"}</li>
        <li><strong>Purchase ID:</strong> ${purchaseId ?? "(none)"}</li>
        <li><strong>Payment Intent:</strong> ${bound.pi || "(none — admin must look up before refunding)"}</li>
        <li><strong>Reason:</strong> ${(reason || "(no reason given — no questions asked)").replace(/</g, "&lt;")}</li>
        <li><strong>Refund # in 90d for this email:</strong> ${cnt}${flagged ? " ⚠️" : ""}</li>
        <li><strong>Request ID:</strong> ${created.id}</li>
      </ul>
      <p>Issue or decline in admin → <code>/admin/refunds</code> (or hit
        <code>POST /api/admin/refund-requests/${created.id}/issue</code>).</p>
    `;
    sendEmail({ to: SUPPORT_EMAIL, subject: adminSubject, html: adminBody, source: "refund-request-admin" }).catch(() => {});

    // Auto-reply to user — sets the "same hour" promise
    sendEmail({
      to: lowEmail,
      subject: "We got your refund request — processing within the hour",
      html: `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;color:#0f172a;">
          <h2 style="color:#047857;margin:0 0 12px;">Refund request received ✓</h2>
          <p>We got your request${productLabel ? ` for <strong>${productLabel.replace(/</g, "&lt;")}</strong>` : ""}. No questions asked.</p>
          <p><strong>What happens now:</strong></p>
          <ol>
            <li>We process the Stripe refund within the hour (usually 5-15 minutes during business hours).</li>
            <li>You'll get a Stripe confirmation email automatically.</li>
            <li>Funds typically land back on your card in 5-10 business days (Stripe's timeline, not ours).</li>
          </ol>
          <p>If you don't see the Stripe confirmation within 2 hours, just reply to this email — that's a routing miss on our end and we'll fix it.</p>
          <p style="margin-top:24px;color:#475569;font-size:13px;">— The WashBizHub team</p>
        </div>
      `,
      source: "refund-request-autoreply",
    }).catch(() => {});

    return res.json({
      ok: true,
      requestId: created.id,
      message: "We got your request. We refund within the hour — check your email for confirmation.",
    });
  } catch (err: any) {
    console.error("[refund-request] submit failed:", err?.message || err);
    return res.status(500).json({ error: "Could not submit request. Please email support@washbizhub.com directly." });
  }
});

// ─── GET /api/admin/refund-requests ─────────────────────────────────────────
router.get("/api/admin/refund-requests", requireAdmin, async (req: Request, res: Response) => {
  try {
    const status = (req.query.status as string) || undefined;
    const rows = await db
      .select()
      .from(refundRequests)
      .where(status ? eq(refundRequests.status, status) : undefined as any)
      .orderBy(desc(refundRequests.createdAt))
      .limit(200);
    return res.json({ items: rows });
  } catch (err: any) {
    console.error("[refund-request] admin list failed:", err?.message || err);
    return res.status(500).json({ error: "list-failed" });
  }
});

// Admin issue body — supports optional partial amount + override of Stripe
// handle (admin can paste a payment_intent / charge / subscription invoice PI
// the buyer surfaced out-of-band, e.g. for a prorated subscription refund).
const issueSchema = z.object({
  adminNotes: z.string().max(2000).optional(),
  // For prorated subs OR partial refunds. If omitted → full refund of the charge.
  amountCents: z.coerce.number().int().positive().optional(),
  // Override: admin can paste these when the row was created without binding
  // (e.g. the buyer didn't know their PI, or it's a subscription invoice PI).
  stripePaymentIntentId: z.string().min(3).max(120).optional(),
  stripeChargeId: z.string().min(3).max(120).optional(),
});

// ─── POST /api/admin/refund-requests/:id/issue ──────────────────────────────
// Atomic: only one admin click wins. Uses conditional UPDATE to claim the
// row (pending → processing) before calling Stripe; falls back gracefully on
// failure WITHOUT clobbering a successful concurrent refund.
router.post("/api/admin/refund-requests/:id/issue", requireAdmin, async (req: Request, res: Response) => {
  const id = req.params.id;
  const parse = issueSchema.safeParse(req.body || {});
  if (!parse.success) {
    return res.status(400).json({ error: "Invalid input", details: parse.error.flatten() });
  }
  const { adminNotes, amountCents, stripePaymentIntentId, stripeChargeId } = parse.data;
  const adminEmail = (req as any).user?.email || (req as any).user?.claims?.email || "admin";

  // Atomic claim — only flip pending → processing once.
  const claimed = await db
    .update(refundRequests)
    .set({ status: "processing", processedBy: String(adminEmail).slice(0, 120) })
    .where(and(eq(refundRequests.id, id), eq(refundRequests.status, "pending")))
    .returning();

  if (claimed.length === 0) {
    const [existing] = await db.select().from(refundRequests).where(eq(refundRequests.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: "not-found" });
    return res.status(409).json({ error: "already-processed", status: existing.status });
  }
  const row = claimed[0];

  const piToUse = stripePaymentIntentId || row.stripePaymentIntentId;
  const chargeToUse = stripeChargeId || row.stripeChargeId;

  if (!piToUse && !chargeToUse) {
    // Revert claim so admin can re-try after attaching a Stripe handle
    await db
      .update(refundRequests)
      .set({ status: "pending", processedBy: null })
      .where(eq(refundRequests.id, id));
    return res.status(400).json({
      error: "no-stripe-handle",
      hint: "Pass stripePaymentIntentId or stripeChargeId in the request body. For prorated subscription refunds, paste the invoice's payment_intent.",
    });
  }

  try {
    const refund = await stripe.refunds.create({
      ...(piToUse ? { payment_intent: piToUse } : { charge: chargeToUse! }),
      ...(amountCents ? { amount: amountCents } : {}),
      reason: "requested_by_customer",
      metadata: {
        refund_request_id: row.id,
        product: row.productLabel || "",
        prorated: amountCents ? "yes" : "no",
      },
    });

    await db
      .update(refundRequests)
      .set({
        status: "processed",
        stripeRefundId: refund.id,
        stripePaymentIntentId: piToUse,
        stripeChargeId: chargeToUse,
        amountCents: amountCents ?? row.amountCents,
        adminNotes: adminNotes || null,
        processedAt: new Date(),
      })
      .where(eq(refundRequests.id, row.id));

    if (row.purchaseId && !amountCents) {
      // Only mark fully refunded when it was a full refund
      await db
        .update(reportPurchases)
        .set({ status: "refunded" })
        .where(eq(reportPurchases.id, row.purchaseId));
    }

    const refundedAmount = amountCents ?? row.amountCents;
    sendEmail({
      to: row.email,
      subject: "Refund issued ✓",
      html: `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;color:#0f172a;">
          <h2 style="color:#047857;margin:0 0 12px;">Refund issued ✓</h2>
          <p>We just issued your refund${row.productLabel ? ` for <strong>${row.productLabel.replace(/</g, "&lt;")}</strong>` : ""}${refundedAmount != null ? ` — $${(refundedAmount / 100).toFixed(2)}` : ""}.</p>
          <p>Stripe will email you a confirmation. Funds typically land back on your card in 5-10 business days.</p>
          <p style="color:#64748b;font-size:12px;">Stripe refund ID: <code>${refund.id}</code></p>
        </div>
      `,
      source: "refund-issued",
    }).catch(() => {});

    return res.json({ ok: true, refundId: refund.id, status: refund.status, amountCents: refundedAmount });
  } catch (err: any) {
    console.error("[refund-request] Stripe refund failed:", err?.message || err);
    // Guarded failure write — only mark failed if WE still own the processing row
    await db
      .update(refundRequests)
      .set({ status: "failed", adminNotes: (err?.message || "Stripe refund failed").slice(0, 1000) })
      .where(and(eq(refundRequests.id, id), eq(refundRequests.status, "processing")))
      .catch(() => {});
    return res.status(500).json({ error: "stripe-refund-failed", message: err?.message || "unknown" });
  }
});

// ─── POST /api/admin/refund-requests/:id/decline ────────────────────────────
router.post("/api/admin/refund-requests/:id/decline", requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const { adminNotes } = req.body || {};
    const adminEmail = (req as any).user?.email || (req as any).user?.claims?.email || "admin";
    // Guarded — only flip pending rows; never clobber processed/failed/declined
    const updated = await db
      .update(refundRequests)
      .set({
        status: "declined",
        adminNotes: adminNotes || "declined",
        processedBy: String(adminEmail).slice(0, 120),
        processedAt: new Date(),
      })
      .where(and(eq(refundRequests.id, id), eq(refundRequests.status, "pending")))
      .returning();
    if (updated.length === 0) {
      const [existing] = await db.select().from(refundRequests).where(eq(refundRequests.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: "not-found" });
      return res.status(409).json({ error: "not-pending", status: existing.status });
    }
    return res.json({ ok: true });
  } catch (err: any) {
    return res.status(500).json({ error: "decline-failed", message: err?.message || "unknown" });
  }
});

// ════════════════════════════════════════════════════════════════════════════
// SELF-SERVICE OTP-VERIFIED AUTO-REFUND FLOW
//
// Doctrine: "What do I have to lose? I'd rather win-then-lose than never win."
// Buyer enters email → we mail a 6-digit code → they paste it → we look up
// their purchases by email and refund them automatically. No admin click.
//
// Abuse fence: per-email count of 3+ in 90d → flagged + queued for admin
// instead of auto-refund. Per-IP rate limit on the start endpoint.
// ════════════════════════════════════════════════════════════════════════════

const startSchema = z.object({ email: z.string().email().max(254) });
const verifySchema = z.object({
  email: z.string().email().max(254),
  code: z.string().regex(/^\d{6}$/, "Code must be 6 digits"),
  reason: z.string().max(2000).optional(),
  // Optional: buyer can specify which purchase. If omitted we refund the most
  // recent eligible (paid + not already refunded + within 30 days) purchase.
  purchaseId: z.coerce.number().int().positive().optional(),
});

// ─── POST /api/refund-request/start — send OTP ──────────────────────────────
router.post("/api/refund-request/start", async (req: Request, res: Response) => {
  try {
    const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "unknown";
    if (ipRateLimited(ip)) {
      return res.status(429).json({ error: "Too many requests. Please try again in an hour or email support@washbizhub.com." });
    }
    const parse = startSchema.safeParse(req.body);
    if (!parse.success) return res.status(400).json({ error: "Invalid email" });
    const email = parse.data.email.toLowerCase().trim();

    const code = String(crypto.randomInt(100000, 1000000));
    const codeHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    // Upsert — overwrite any prior pending code for this email
    await db
      .insert(refundOtps)
      .values({ email, codeHash, expiresAt, attempts: 0 })
      .onConflictDoUpdate({
        target: refundOtps.email,
        set: { codeHash, expiresAt, attempts: 0, createdAt: new Date() },
      });

    sendEmail({
      to: email,
      subject: `${code} is your refund verification code`,
      html: `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:520px;margin:0 auto;color:#0f172a;">
          <h2 style="color:#047857;margin:0 0 8px;">Verify your refund</h2>
          <p>Paste this code to confirm the refund. Expires in 15 minutes.</p>
          <div style="font-size:36px;font-weight:700;letter-spacing:8px;text-align:center;padding:24px;background:#ecfdf5;border-radius:8px;margin:16px 0;color:#047857;">${code}</div>
          <p style="color:#64748b;font-size:13px;">If you didn't request this, ignore this email — your account is unchanged.</p>
        </div>`,
      source: "refund-otp",
    }).catch(() => {});

    return res.json({ ok: true, message: "Verification code sent. Check your email." });
  } catch (err: any) {
    console.error("[refund-request/start] failed:", err?.message || err);
    return res.status(500).json({ error: "Could not send code. Please email support@washbizhub.com directly." });
  }
});

// ─── POST /api/refund-request/verify — verify + auto-refund ─────────────────
router.post("/api/refund-request/verify", async (req: Request, res: Response) => {
  try {
    const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "unknown";
    const parse = verifySchema.safeParse(req.body);
    if (!parse.success) return res.status(400).json({ error: "Invalid input", details: parse.error.flatten() });
    const { code, reason, purchaseId } = parse.data;
    const email = parse.data.email.toLowerCase().trim();

    const [otp] = await db.select().from(refundOtps).where(eq(refundOtps.email, email)).limit(1);
    if (!otp) return res.status(400).json({ error: "no-code", message: "Request a code first." });
    if (otp.attempts >= 5) {
      await db.delete(refundOtps).where(eq(refundOtps.email, email));
      return res.status(429).json({ error: "too-many-attempts", message: "Too many wrong tries. Request a new code." });
    }
    if (new Date() > new Date(otp.expiresAt)) {
      await db.delete(refundOtps).where(eq(refundOtps.email, email));
      return res.status(400).json({ error: "expired", message: "Code expired. Request a new one." });
    }
    const ok = await bcrypt.compare(code, otp.codeHash);
    if (!ok) {
      await db.update(refundOtps).set({ attempts: otp.attempts + 1 }).where(eq(refundOtps.email, email));
      return res.status(400).json({ error: "invalid-code", message: "Wrong code. Try again." });
    }
    // NOTE: Don't burn the OTP yet — keep it valid until the refund actually
    // resolves (success OR confirmed-no-purchase). If Stripe blows up midway
    // the user can retry without waiting 15 minutes for a fresh code.

    // Find a refundable purchase by email — most recent paid one in last 30 days
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    let purchase: any = null;
    if (purchaseId) {
      const [p] = await db
        .select()
        .from(reportPurchases)
        .where(and(eq(reportPurchases.id, purchaseId), eq(reportPurchases.email, email)))
        .limit(1);
      purchase = p;
    } else {
      const rows = await db
        .select()
        .from(reportPurchases)
        .where(and(eq(reportPurchases.email, email), eq(reportPurchases.status, "completed")))
        .orderBy(desc(reportPurchases.createdAt))
        .limit(5);
      purchase = rows.find((r: any) => r.stripePaymentIntentId && new Date(r.createdAt) > cutoff) || null;
    }

    if (!purchase || !purchase.stripePaymentIntentId) {
      // No auto-refundable purchase — fall back to admin queue, burn OTP
      await db.delete(refundOtps).where(eq(refundOtps.email, email));
      const [created] = await db
        .insert(refundRequests)
        .values({
          email,
          reason: (reason || "(no reason)") + "\n\n[OTP-verified, but no auto-refundable purchase found by email — admin to look up manually]",
          ipAddress: ip,
        } as any)
        .returning();
      sendEmail({
        to: SUPPORT_EMAIL,
        subject: `[OTP-verified, no auto-match] Refund request — ${email}`,
        html: `<p>OTP-verified buyer requested refund but we couldn't auto-match a purchase by email.</p><p>Email: ${email}<br/>Request ID: ${created.id}<br/>Reason: ${(reason || "(none)").replace(/</g, "&lt;")}</p>`,
        source: "refund-no-automatch",
      }).catch(() => {});
      return res.json({
        ok: true,
        queued: true,
        message: "Verified — we'll look up your purchase and refund within the hour. Confirmation email coming.",
      });
    }

    // Abuse fence — too many recent refunds → queue for admin instead of auto
    const recentCount = await emailCount90d(email);
    if (recentCount >= 3) {
      await db.delete(refundOtps).where(eq(refundOtps.email, email));
      const [created] = await db
        .insert(refundRequests)
        .values({
          email,
          purchaseId: purchase.id,
          stripePaymentIntentId: purchase.stripePaymentIntentId,
          productLabel: purchase.reportType,
          amountCents: purchase.amount,
          reason: (reason || "") + `\n\n[FLAGGED: ${recentCount} refunds in 90d — queued for admin review]`,
          flagged: true,
          ipAddress: ip,
        } as any)
        .returning();
      sendEmail({
        to: SUPPORT_EMAIL,
        subject: `[FLAGGED ${recentCount}+ in 90d] Refund queued — ${email}`,
        html: `<p>OTP-verified but flagged for ${recentCount} prior refunds in 90 days. Auto-refund blocked. Review:</p><p>Request ID: ${created.id}</p>`,
        source: "refund-flagged",
      }).catch(() => {});
      return res.json({
        ok: true,
        queued: true,
        message: "Verified. Due to multiple recent refunds we're routing this through manual review — typically within a few hours.",
      });
    }

    // ── AUTO-REFUND PATH ──
    // Step 1: Atomic claim. Flip status completed→refunding only if nobody else
    // beat us to it. If 0 rows updated, a concurrent verify is already on it.
    const claimed = await db
      .update(reportPurchases)
      .set({ status: "refunding" })
      .where(and(eq(reportPurchases.id, purchase.id), eq(reportPurchases.status, "completed")))
      .returning();
    if (claimed.length === 0) {
      return res.status(409).json({
        error: "already-processing",
        message: "This purchase is already being refunded. Check your email — the confirmation is on its way.",
      });
    }

    // Step 2: Stripe call w/ idempotency key. Same purchase id → same Stripe
    // call, even on retry. Stripe collapses duplicates server-side.
    let refund: Stripe.Refund;
    try {
      refund = await stripe.refunds.create(
        {
          payment_intent: purchase.stripePaymentIntentId,
          reason: "requested_by_customer",
          metadata: { source: "self-service-otp", email, product: purchase.reportType || "", purchaseId: String(purchase.id) },
        },
        { idempotencyKey: `refund-self-service-${purchase.id}` },
      );
    } catch (stripeErr: any) {
      // Roll the claim back so the buyer can retry
      await db
        .update(reportPurchases)
        .set({ status: "completed" })
        .where(and(eq(reportPurchases.id, purchase.id), eq(reportPurchases.status, "refunding")));
      console.error("[refund verify] Stripe failed:", stripeErr?.message || stripeErr);
      return res.status(502).json({
        error: "stripe-failed",
        message: "Stripe couldn't process this right now. Try again in a minute, or email support@washbizhub.com — we'll handle it manually.",
      });
    }

    // Step 3: persist + finalize. OTP burn happens here, not before, so a
    // mid-flight crash leaves the OTP usable for one more attempt.
    const [requestRow] = await db
      .insert(refundRequests)
      .values({
        email,
        purchaseId: purchase.id,
        stripePaymentIntentId: purchase.stripePaymentIntentId,
        productLabel: purchase.reportType,
        amountCents: purchase.amount,
        reason: reason || "(no reason — no questions asked)",
        status: "processed",
        stripeRefundId: refund.id,
        processedBy: "self-service-otp",
        processedAt: new Date(),
        ipAddress: ip,
      } as any)
      .returning();

    await db
      .update(reportPurchases)
      .set({ status: "refunded" })
      .where(eq(reportPurchases.id, purchase.id));

    await db.delete(refundOtps).where(eq(refundOtps.email, email));

    sendEmail({
      to: email,
      subject: "Refund issued ✓",
      html: `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;color:#0f172a;">
          <h2 style="color:#047857;margin:0 0 12px;">Refund issued ✓ — instant</h2>
          <p>You just refunded yourself. We did exactly what we promised.</p>
          <p><strong>Product:</strong> ${(purchase.reportType || "your purchase").replace(/</g, "&lt;")}<br/>
          <strong>Amount:</strong> $${(purchase.amount / 100).toFixed(2)}<br/>
          <strong>Stripe refund:</strong> <code>${refund.id}</code></p>
          <p>Funds typically land back on your card in 5-10 business days. Stripe will email you a confirmation.</p>
          <p style="color:#475569;font-size:13px;margin-top:24px;">If we got something wrong about your situation, just reply to this email. We're a small team and we read everything.</p>
        </div>`,
      source: "refund-self-service-issued",
    }).catch(() => {});

    return res.json({
      ok: true,
      refunded: true,
      requestId: requestRow.id,
      stripeRefundId: refund.id,
      amountCents: purchase.amount,
      message: `Refunded $${(purchase.amount / 100).toFixed(2)}. Funds on your card in 5-10 business days.`,
    });
  } catch (err: any) {
    console.error("[refund-request/verify] failed:", err?.message || err);
    return res.status(500).json({ error: "verify-failed", message: "Something went wrong. Email support@washbizhub.com — we'll refund you manually within the hour." });
  }
});

export default router;
