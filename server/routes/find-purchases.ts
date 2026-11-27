/**
 * Self-service purchase recovery.
 *
 * POST /api/account/find-purchases { email }
 *
 * Built specifically for the "I paid but can't find my report" customer
 * (think Anant Patel — anonymous Stripe checkout, never linked to a login).
 * Always returns 200 with a generic message to prevent email enumeration.
 * Email is sent only if rows actually exist for that address.
 *
 * Aggregates across all 4 paid product tables: acquisition_memos,
 * report_purchases, cleanbi_addon_purchases, sba_lender_pack_purchases.
 *
 * Rate-limited 5/hr per IP. The lookup itself is cheap (4 indexed
 * queries) but the real cost protection is the email send — Resend
 * has its own monthly quota.
 */
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { db } from "../db";
import {
  acquisitionMemos,
  reportPurchases,
  cleanbiAddonPurchases,
  sbaLenderPackPurchases,
} from "@shared/schema";
import { eq, and, isNotNull } from "drizzle-orm";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { sendFindPurchasesEmail, type PurchaseRecord } from "../email/find-purchases";

const router = Router();

function getBaseUrl(): string {
  return (
    process.env.BASE_URL ||
    (process.env.REPLIT_DEV_DOMAIN
      ? process.env.REPLIT_DEV_DOMAIN.startsWith("http")
        ? process.env.REPLIT_DEV_DOMAIN
        : `https://${process.env.REPLIT_DEV_DOMAIN}`
      : "https://washbizhub.com")
  );
}

const ADDON_LABELS: Record<string, string> = {
  dscr: "DSCR Lender Check",
  utility: "Utility Cost Forecast",
  lease: "Lease Risk Grader",
  equipment: "Equipment Lifespan Audit",
  bundle: "Full Diligence Pack",
  save_deal: "Make This Deal Work Pack",
};

const REPORT_LABELS: Record<string, string> = {
  cleanbi_pdf: "CLEANBI Full PDF Report",
  acquisition_memo: "Acquisition Memo",
  market_intel: "Market Intelligence Report",
};

async function gatherPurchases(email: string, baseUrl: string): Promise<PurchaseRecord[]> {
  const out: PurchaseRecord[] = [];

  // Acquisition memos — buyer can deep-link via share_token.
  const memos = await db
    .select({
      slug: acquisitionMemos.slug,
      address: acquisitionMemos.address,
      shareToken: acquisitionMemos.shareToken,
      status: acquisitionMemos.status,
      generatedAt: acquisitionMemos.generatedAt,
      createdAt: acquisitionMemos.createdAt,
    })
    .from(acquisitionMemos)
    .where(and(eq(acquisitionMemos.email, email), isNotNull(acquisitionMemos.shareToken)));
  for (const m of memos) {
    if (m.status !== "ready" && m.status !== "paid") continue;
    out.push({
      kind: "acquisition_memo",
      label: "Acquisition Memo",
      address: m.address || "",
      purchasedAt: m.generatedAt || m.createdAt,
      amountCents: 24900,
      url: `${baseUrl}/acquisition-memo/${encodeURIComponent(m.slug)}?t=${encodeURIComponent(m.shareToken!)}`,
    });
  }

  // Generic report_purchases — open via /report-success which validates access_token.
  const reports = await db
    .select({
      id: reportPurchases.id,
      reportType: reportPurchases.reportType,
      reportContext: reportPurchases.reportContext,
      accessToken: reportPurchases.accessToken,
      status: reportPurchases.status,
      amountCents: reportPurchases.amountCents,
      purchasedAt: reportPurchases.purchasedAt,
      createdAt: reportPurchases.createdAt,
    })
    .from(reportPurchases)
    .where(eq(reportPurchases.email, email));
  for (const r of reports) {
    if (r.status !== "paid" && r.status !== "completed") continue;
    const ctx = (r.reportContext || {}) as Record<string, any>;
    const addr = ctx.address || ctx.location || "";
    out.push({
      kind: "report_purchase",
      label: REPORT_LABELS[r.reportType || ""] || `Report (${r.reportType})`,
      address: addr,
      purchasedAt: r.purchasedAt || r.createdAt,
      amountCents: r.amountCents,
      url: `${baseUrl}/report-success?token=${encodeURIComponent(r.accessToken)}`,
    });
  }

  // CLEANBI add-ons — deliverable URL is the addon page + access token.
  const addons = await db
    .select()
    .from(cleanbiAddonPurchases)
    .where(eq(cleanbiAddonPurchases.email, email));
  for (const a of addons) {
    if (a.status !== "paid" || !a.accessToken) continue;
    out.push({
      kind: "cleanbi_addon",
      label: `CLEANBI Add-on: ${ADDON_LABELS[a.addonType] || a.addonType}`,
      address: a.address || "",
      purchasedAt: a.purchasedAt || a.createdAt,
      amountCents: a.amount,
      url: `${baseUrl}/cleanbi-addon-success?session_id=${encodeURIComponent(a.stripeSessionId || "")}&token=${encodeURIComponent(a.accessToken)}`,
    });
  }

  // SBA Lender Pack — deep-link to success page with session_id.
  const sba = await db
    .select()
    .from(sbaLenderPackPurchases)
    .where(eq(sbaLenderPackPurchases.email, email));
  for (const s of sba) {
    if (s.status !== "paid" || !s.accessToken) continue;
    out.push({
      kind: "sba_lender_pack",
      label: "SBA Lender Pack",
      address: s.address || "",
      purchasedAt: s.purchasedAt || s.createdAt,
      amountCents: s.amount ?? 19900,
      url: `${baseUrl}/sba-lender-pack/success?session_id=${encodeURIComponent(s.stripeSessionId || "")}&token=${encodeURIComponent(s.accessToken)}`,
    });
  }

  // Sort newest first.
  out.sort((a, b) => {
    const ta = a.purchasedAt ? new Date(a.purchasedAt).getTime() : 0;
    const tb = b.purchasedAt ? new Date(b.purchasedAt).getTime() : 0;
    return tb - ta;
  });

  return out;
}

router.post(
  "/account/find-purchases",
  rateLimitMiddleware(5, 60 * 60 * 1000, "find-purchases"),
  async (req: Request, res: Response) => {
    const parsed = z
      .object({ email: z.string().trim().toLowerCase().email().max(254) })
      .safeParse(req.body);

    // Anti-enumeration: never tell the caller whether the email exists.
    // Always return the same 200 response shape regardless of outcome.
    const SAFE_RESPONSE = {
      ok: true,
      message:
        "If we have purchases for that email, you'll receive an email within a few minutes with direct links to every report.",
    };

    if (!parsed.success) {
      // Even on bad input, return the safe response so a probe can't tell
      // valid from invalid emails. We just don't send.
      return res.json(SAFE_RESPONSE);
    }

    const email = parsed.data.email;

    try {
      const baseUrl = getBaseUrl();
      const purchases = await gatherPurchases(email, baseUrl);

      if (purchases.length === 0) {
        // No rows. Don't send anything. Don't reveal absence.
        return res.json(SAFE_RESPONSE);
      }

      // Fire-and-forget the email — we don't block the response on Resend
      // latency, and we don't leak a Resend failure to the caller.
      sendFindPurchasesEmail({ to: email, baseUrl, purchases }).catch((err) => {
        console.error("[find-purchases] email send failed:", err?.message || err);
      });

      return res.json(SAFE_RESPONSE);
    } catch (err: any) {
      console.error("[find-purchases] lookup failed:", err?.message || err);
      // Same safe response on infra error — don't surface details to caller.
      return res.json(SAFE_RESPONSE);
    }
  },
);

export default router;
