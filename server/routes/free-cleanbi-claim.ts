// POST /api/cleanbi/claim-free-report — email-gated free 17-factor PDF.
//
// The wedge: anonymous visitor trades a real email for the same standard-tier
// CLEANBI PDF paying customers get ($49 retail). One lifetime claim per email
// AND per IP hash (two-axis anti-abuse — disposable-email farms still need
// fresh IPs). Reuses the same generateCleanbiReport engine so the free PDF
// is product-parity with paid (no second-class deliverable).
//
// Marketing-vs-reality contract: the "1 free CLEANBI 17-factor PDF (with
// email)" line in shared/subscription-tiers.ts and pricing.tsx ALWAYS_FREE
// MUST stay in sync with this enforcement. Don't promise it elsewhere if
// you change the rule here.

// May 2026: free-claim flow is sunset. We keep the existing claim-row
// reads (for grandfathered idempotent status checks + the public count
// endpoint) but no longer generate new reports for free. The PDF/object
// storage / drip-enrollment imports were removed with the generation
// path; restore them if the giveaway is ever re-enabled.
import type { Express, Request } from "express";
import crypto from "crypto";
import { eq, or } from "drizzle-orm";
import { db } from "../db";
import { freeReportClaims } from "@shared/schema";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { sql } from "drizzle-orm";
import { z } from "zod";

const claimBodySchema = z.object({
  email: z.string().email().max(254).transform((s) => s.trim().toLowerCase()),
  address: z.string().min(6).max(300).transform((s) => s.trim()),
});

// Throwaway-domain blocklist — minimal, conservative. Real abuse mitigation
// is the per-email + per-IP unique constraint; this just deters the laziest
// abuse path. Update if the abuse pattern shifts.
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "guerrillamail.com", "10minutemail.com",
  "tempmail.com", "throwawaymail.com", "yopmail.com", "trashmail.com",
  "sharklasers.com", "getnada.com", "maildrop.cc", "fakeinbox.com",
]);

function clientIpHash(req: Request): string {
  // Trust proxy header but cap fields used. Returning a hex hash means the
  // raw IP never lands in our DB.
  const xff = (req.headers["x-forwarded-for"] as string | undefined) || "";
  const ip = (xff.split(",")[0] || req.ip || "").trim() || "0.0.0.0";
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

// Lightweight cached count for the modal social-proof line. We only show the
// number client-side once it's >= 50 (honest — no "join 4 buyers" lies). 5-min
// cache keeps DB load near-zero even under traffic.
let _claimsCountCache: { value: number; expiresAt: number } | null = null;

export function registerFreeCleanbiClaimRoutes(app: Express) {
  app.get("/api/cleanbi/free-claims-count", async (_req, res) => {
    try {
      const now = Date.now();
      if (_claimsCountCache && _claimsCountCache.expiresAt > now) {
        return res.json({ count: _claimsCountCache.value, cached: true });
      }
      const rows = await db.execute(
        sql`SELECT COUNT(*)::int AS c FROM free_report_claims WHERE claimed_at > now() - interval '30 days'`
      );
      const value = Number((rows.rows?.[0] as any)?.c || 0);
      _claimsCountCache = { value, expiresAt: now + 5 * 60_000 };
      res.json({ count: value, cached: false });
    } catch {
      res.json({ count: 0, error: true });
    }
  });


  // 5 requests / 10 min / IP — generous enough for honest retries, tight enough
  // to make engine-spam useless. The DB UNIQUE indexes are the real enforcement.
  app.post("/api/cleanbi/claim-free-report", rateLimitMiddleware(5, 10 * 60 * 1000, "free-cleanbi-claim"), async (req, res) => {
    const parsed = claimBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: "Please enter a valid email and address.",
      });
    }
    const { email, address } = parsed.data;
    const domain = email.split("@")[1] || "";
    if (DISPOSABLE_DOMAINS.has(domain)) {
      return res.status(400).json({
        ok: false,
        error: "Please use a real email address — that's where we send the PDF.",
      });
    }

    const ipHash = clientIpHash(req);

    try {
      // Two-axis lifetime gate. Either match (email OR ip) means "already used".
      // We DO allow re-fetching status of the same active claim though.
      const existing = await db
        .select()
        .from(freeReportClaims)
        .where(or(eq(freeReportClaims.email, email), eq(freeReportClaims.ipHash, ipHash)))
        .limit(1);

      // GRANDFATHER: anyone who already has a claim row keeps full access to
      // their existing report (re-fetchable forever). NEW claims are paywalled
      // — the free-CLEANBI giveaway is sunset (May 2026 monetization pivot).
      if (existing.length > 0) {
        const e = existing[0];
        // Same email re-asking for same address: idempotent — return current status.
        if (e.email === email && e.address.toLowerCase() === address.toLowerCase()) {
          return res.status(200).json({
            ok: true,
            alreadyClaimed: true,
            status: e.status,
            grandfathered: true,
            message:
              e.status === "ready"
                ? "Your free report is already in your inbox. Check your email (and spam)."
                : "Your free report is generating — check your email in 1-2 minutes.",
          });
        }
        // Existing email/IP, NEW address → no longer free. Send to checkout.
        return res.status(402).json({
          ok: false,
          paywall: true,
          error:
            "We've sunset the free CLEANBI giveaway. Your address gets a full 17-factor analysis for $79 — or unlimited with Pro $149/mo.",
          checkoutUrl: `/pricing?intent=cleanbi&address=${encodeURIComponent(address)}`,
          upgradeUrl: "/pricing",
        });
      }

      // No existing claim and no Pro account → paywall the new request.
      // Demo address ("740 Myrtle Ave, Brooklyn") remains explorable on the
      // marketing surface; for any real address the user pays.
      return res.status(402).json({
        ok: false,
        paywall: true,
        error:
          "Free CLEANBI is sunset. Try the live demo on our showcase address, then run yours for $79 — or go unlimited with Pro $149/mo.",
        demoUrl: "/cleanbi-explorer?demo=1",
        checkoutUrl: `/pricing?intent=cleanbi&address=${encodeURIComponent(address)}`,
        upgradeUrl: "/pricing",
      });
    } catch (err: any) {
      console.error("[free-cleanbi-claim] error:", err);
      return res.status(500).json({
        ok: false,
        error: "Couldn't process the claim right now. Please try again in a moment.",
      });
    }
  });
}
