import { Router, Request, Response } from "express";
import crypto from "crypto";
import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { db } from "../db";
import { hoodSubscriptions } from "@shared/schema";
import { buildHoodReport } from "../services/hood-service";
import { sendEmail } from "../resend-client";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { readClientIdFromRequest } from "./homepage-analytics";
import { enforceFreeQuota, hashIp } from "../lib/quota";

const router = Router();
const ZIP_RE = /^\d{5}$/;

// ─── Hood Report weekly free-tier quota ────────────────────────────────
// Per-IP weekly cap on UNIQUE ZIPs viewed (DB-backed via usage_quotas):
//   - anonymous           → 1 ZIP / week
//   - free authed user    → 3 ZIPs / week
//   - pro / business / enterprise → unlimited
// Repeat views of an already-counted ZIP don't burn another slot.
async function canViewHood(ip: string, zip: string, tier: string | null, userId: string | null) {
  const isPro = tier === "pro" || tier === "business" || tier === "enterprise";
  if (isPro) return { allowed: true, remaining: -1, limit: -1 };
  const limit = tier ? 3 : 1;
  const identifier = userId ? `u:${userId}` : `ip:${hashIp(ip)}`;
  const result = await enforceFreeQuota({
    feature: "hood_report",
    identifier,
    period: "week",
    limit,
    uniqueKey: zip,
  });
  return { allowed: result.allowed, remaining: result.remaining, limit: result.limit };
}

// GET /api/hood/:zip — full hood report (6h in-process cache)
router.get(
  "/:zip",
  rateLimitMiddleware({ windowMs: 60 * 1000, maxRequests: 20, keyPrefix: "hood-get" }),
  async (req: Request, res: Response) => {
    try {
      const zip = String(req.params.zip || "").trim();
      if (!ZIP_RE.test(zip)) {
        return res.status(400).json({ error: "Invalid ZIP — must be 5 digits" });
      }

      const ip = req.ip || req.socket?.remoteAddress || "unknown";
      const user = (req as any).user;
      const tier: string | null = user?.subscriptionTier ?? (user ? "free" : null);
      const userId = user?.claims?.sub || user?.id || null;
      const quota = await canViewHood(ip, zip, tier, userId);
      res.setHeader("X-Hood-Weekly-Limit", String(quota.limit));
      res.setHeader("X-Hood-Weekly-Remaining", String(quota.remaining));
      if (!quota.allowed) {
        return res.status(429).json({
          error: "Hood Report weekly limit reached",
          message: tier
            ? "Free accounts get 3 ZIPs per week. Upgrade to Pro for unlimited Hood Reports, or use 1 credit."
            : "Anonymous visitors get 1 ZIP per week. Sign in for 3/week, or go Pro for unlimited.",
          limit: quota.limit,
          tier: tier ?? "anonymous",
          upgradeUrl: "/pricing?utm_source=hood_quota",
        });
      }

      const report = await buildHoodReport(zip);
      if (!report) {
        return res.status(404).json({ error: "Could not geocode that ZIP — Google Maps unavailable or ZIP not found." });
      }
      res.json(report);
    } catch (e: any) {
      console.error("[hood] GET error:", e?.message);
      res.status(500).json({ error: "Failed to build hood report" });
    }
  }
);

const subscribeSchema = z.object({
  email: z.string().email().max(255),
  clientId: z.string().max(64).optional(),
});

// POST /api/hood/:zip/subscribe — capture email for weekly digest
router.post(
  "/:zip/subscribe",
  rateLimitMiddleware({ windowMs: 60 * 1000, maxRequests: 5, keyPrefix: "hood-sub" }),
  async (req: Request, res: Response) => {
    try {
      const zip = String(req.params.zip || "").trim();
      if (!ZIP_RE.test(zip)) {
        return res.status(400).json({ error: "Invalid ZIP — must be 5 digits" });
      }
      const parsed = subscribeSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Valid email required", details: parsed.error.flatten() });
      }

      const email = parsed.data.email.toLowerCase().trim();
      const existing = await db.select().from(hoodSubscriptions)
        .where(and(eq(hoodSubscriptions.email, email), eq(hoodSubscriptions.zip, zip)))
        .limit(1);

      if (existing.length) {
        return res.json({
          success: true,
          alreadySubscribed: true,
          message: `You're already subscribed to ${zip}.`,
        });
      }

      const unsubToken = crypto.randomBytes(24).toString("hex");
      const visitorClientId = parsed.data.clientId || readClientIdFromRequest(req);
      await db.insert(hoodSubscriptions).values({
        email,
        zip,
        unsubToken,
        source: "hood-page",
        confirmed: true,
        clientId: visitorClientId || undefined,
      });

      // Best-effort welcome email (non-blocking on failure)
      try {
        await sendEmail({
          to: email,
          subject: `You're on the ${zip} Hood Report list`,
          html: `
            <div style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0A1628;">
              <div style="background:#0A1628;color:#fff;padding:20px;border-radius:6px 6px 0 0;">
                <div style="color:#C8A661;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:bold;">WashBizHub Hood Report</div>
                <h1 style="margin:8px 0 0;font-size:24px;color:#fff;">${zip} subscription confirmed</h1>
              </div>
              <div style="padding:24px;background:#fff;border:1px solid #eee;border-top:none;border-radius:0 0 6px 6px;">
                <p>You'll get a weekly digest every Monday: new openings, rating shifts, closures, and anything noteworthy in the ${zip} laundromat market.</p>
                <p style="text-align:center;margin:24px 0;">
                  <a href="https://washbizhub.com/hood/${zip}" style="background:#C8A661;color:#0A1628;padding:12px 24px;border-radius:4px;text-decoration:none;font-weight:bold;">View live ${zip} Hood Report</a>
                </p>
                <p style="font-size:12px;color:#888;border-top:1px solid #eee;padding-top:16px;margin-top:24px;">
                  Don't want this? <a href="https://washbizhub.com/api/hood/unsubscribe/${unsubToken}" style="color:#888;">Unsubscribe with one click</a>.
                </p>
              </div>
            </div>
          `,
          text: `You're subscribed to the WashBizHub Hood Report for ${zip}.\n\nWeekly digest every Monday: new openings, rating shifts, closures.\n\nView live: https://washbizhub.com/hood/${zip}\nUnsubscribe: https://washbizhub.com/api/hood/unsubscribe/${unsubToken}`,
        });
      } catch (emailErr: any) {
        console.error("[hood] welcome email failed (non-fatal):", emailErr?.message);
      }

      res.json({ success: true, message: `Subscribed. First ${zip} digest goes out Monday.` });
    } catch (e: any) {
      console.error("[hood] POST subscribe error:", e?.message);
      res.status(500).json({ error: "Subscription failed — try again in a moment." });
    }
  }
);

const TOKEN_RE = /^[a-f0-9]{48}$/i;

// Tiny HTML escape so user-derived ZIPs/state never break out of the response page.
function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

// GET /api/hood/unsubscribe/:token — one-click unsub (no auth, no body)
router.get(
  "/unsubscribe/:token",
  rateLimitMiddleware({ windowMs: 60 * 1000, maxRequests: 10, keyPrefix: "hood-unsub" }),
  async (req: Request, res: Response) => {
    try {
      const token = String(req.params.token || "");
      if (!TOKEN_RE.test(token)) {
        return res.status(400).send("Invalid token format");
      }
      const removed = await db.delete(hoodSubscriptions)
        .where(eq(hoodSubscriptions.unsubToken, token))
        .returning();
      const zip = removed[0]?.zip ? escapeHtml(removed[0].zip) : "";
      const wasRemoved = removed.length > 0;
      const heading = wasRemoved ? `Unsubscribed from ${zip}` : "Already unsubscribed";
      const subText = wasRemoved
        ? "You won't receive any more weekly digests for this ZIP."
        : "That email is no longer on the list.";
      res.send(`<!DOCTYPE html><html><head><title>${heading}</title><meta name="viewport" content="width=device-width,initial-scale=1"></head>
        <body style="font-family:-apple-system,sans-serif;background:#0A1628;color:#fff;padding:60px 20px;text-align:center;margin:0;min-height:100vh;">
          <div style="max-width:480px;margin:0 auto;">
            <div style="color:#C8A661;font-size:11px;letter-spacing:3px;text-transform:uppercase;margin-bottom:12px;">WashBizHub Hood Report</div>
            <h1 style="font-size:32px;margin:0 0 12px;">${heading}</h1>
            <p style="color:#aaa;font-size:14px;">${subText}</p>
            <p style="margin-top:32px;"><a href="https://washbizhub.com" style="color:#C8A661;">Back to WashBizHub</a></p>
          </div>
        </body></html>`);
    } catch (e: any) {
      console.error("[hood] unsubscribe error:", e?.message);
      res.status(500).send("Unsubscribe failed — please contact support@washbizhub.com");
    }
  }
);

export default router;
