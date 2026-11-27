/**
 * Unified report library + data export for the logged-in user.
 *
 * GET  /api/account/my-reports   — every paid item across 4 tables, scoped to user
 * GET  /api/account/export-data  — full data export (JSON download)
 *
 * Auto-claim runs first: any anonymous purchase made under this user's
 * verified email gets linked to user_id BEFORE we list. So a user who
 * paid anonymously, then signed up later with the same email, sees
 * those purchases the first time they open the page.
 */
import { Router, type Request, type Response } from "express";
import { db } from "../db";
import {
  users,
  acquisitionMemos,
  reportPurchases,
  cleanbiAddonPurchases,
  sbaLenderPackPurchases,
  documentOrders,
  notificationPreferences,
  emailSubscribers,
  savedAlerts,
  reportCreditPurchases,
  reportCreditUsage,
} from "@shared/schema";
import { eq, and, or, sql, isNull, desc } from "drizzle-orm";
import { requireAuth, getUserId } from "../services/unified-auth";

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
  cleanbi_location: "CLEANBI Location Intelligence Report",
  cleanbi: "CLEANBI Report",
  acquisition_memo: "Acquisition Memo",
  market_intel: "Market Intelligence Report",
};

/**
 * Best-effort one-shot claim: link any anonymous purchase made under
 * this user's verified email to the user_id. Each statement is atomic
 * via WHERE userId IS NULL — safe to re-run, no race window.
 *
 * SECURITY: callers MUST only invoke this when user.emailVerified === true.
 * Otherwise an attacker could sign up with someone else's email and steal
 * their anonymous purchases.
 */
async function autoClaimByEmail(userId: string, email: string): Promise<void> {
  const e = email.toLowerCase().trim();
  if (!e) return;
  try {
    await db
      .update(reportPurchases)
      .set({ userId })
      .where(and(eq(reportPurchases.email, e), isNull(reportPurchases.userId)));
  } catch (err: any) {
    console.error("[account-reports] claim reportPurchases failed:", err?.message);
  }
  try {
    await db
      .update(acquisitionMemos)
      .set({ userId })
      .where(and(eq(acquisitionMemos.email, e), isNull(acquisitionMemos.userId)));
  } catch (err: any) {
    console.error("[account-reports] claim acquisitionMemos failed:", err?.message);
  }
  try {
    await db
      .update(cleanbiAddonPurchases)
      .set({ userId })
      .where(and(eq(cleanbiAddonPurchases.email, e), isNull(cleanbiAddonPurchases.userId)));
  } catch (err: any) {
    console.error("[account-reports] claim cleanbiAddonPurchases failed:", err?.message);
  }
  try {
    await db
      .update(sbaLenderPackPurchases)
      .set({ userId })
      .where(and(eq(sbaLenderPackPurchases.email, e), isNull(sbaLenderPackPurchases.userId)));
  } catch (err: any) {
    console.error("[account-reports] claim sbaLenderPackPurchases failed:", err?.message);
  }
  try {
    await db
      .update(documentOrders)
      .set({ userId })
      .where(and(eq(documentOrders.email, e), isNull(documentOrders.userId)));
  } catch (err: any) {
    console.error("[account-reports] claim documentOrders failed:", err?.message);
  }
}

interface ReportItem {
  kind: "acquisition_memo" | "report_purchase" | "cleanbi_addon" | "sba_lender_pack" | "landlord_prospectus" | "project_binder";
  id: string;
  label: string;
  address: string;
  status: string;
  purchasedAt: string | null;
  amountCents: number | null;
  url: string;
  pdfUrl: string | null;
}

async function gatherForUser(userId: string, email: string | null, baseUrl: string): Promise<ReportItem[]> {
  const items: ReportItem[] = [];
  const emailLc = (email || "").toLowerCase().trim();
  // Safe ownership: rows owned by me OR rows that are still anonymous (userId
  // IS NULL) but were paid for under my verified email. We never read rows
  // already linked to a different user_id even if email happens to match.
  const ownerOr = emailLc
    ? or(
        eq(acquisitionMemos.userId, userId),
        and(eq(acquisitionMemos.email, emailLc), isNull(acquisitionMemos.userId)),
      )
    : eq(acquisitionMemos.userId, userId);

  const memos = await db
    .select()
    .from(acquisitionMemos)
    .where(ownerOr!)
    .orderBy(desc(acquisitionMemos.createdAt));
  for (const m of memos) {
    const tokenSuffix = m.shareToken ? `?t=${encodeURIComponent(m.shareToken)}` : "";
    items.push({
      kind: "acquisition_memo",
      id: String(m.id),
      label: "Acquisition Memo",
      address: m.address || "",
      status: m.status,
      purchasedAt: (m.generatedAt || m.createdAt)?.toISOString?.() || null,
      amountCents: 24900,
      url: `${baseUrl}/acquisition-memo/${encodeURIComponent(m.slug)}${tokenSuffix}`,
      pdfUrl: m.status === "ready" ? `${baseUrl}/api/acquisition-memo/${encodeURIComponent(m.slug)}/pdf${tokenSuffix}` : null,
    });
  }

  const repWhere = emailLc
    ? or(
        eq(reportPurchases.userId, userId),
        and(eq(reportPurchases.email, emailLc), isNull(reportPurchases.userId)),
      )
    : eq(reportPurchases.userId, userId);
  const reps = await db
    .select()
    .from(reportPurchases)
    .where(repWhere!)
    .orderBy(desc(reportPurchases.createdAt));
  for (const r of reps) {
    if (r.status !== "paid" && r.status !== "completed") continue;
    const ctx = (r.reportContext || {}) as Record<string, any>;
    items.push({
      kind: "report_purchase",
      id: String(r.id),
      label: REPORT_LABELS[r.reportType || ""] || `Report (${r.reportType})`,
      address: ctx.address || ctx.location || "",
      status: r.status || "paid",
      purchasedAt: (r.purchasedAt || r.createdAt)?.toISOString?.() || null,
      amountCents: r.amount ?? null,
      url: `${baseUrl}/report-success?session_id=${encodeURIComponent(r.stripeSessionId || "")}&type=${encodeURIComponent(r.reportType || "")}&token=${encodeURIComponent(r.accessToken || "")}`,
      pdfUrl: null,
    });
  }

  const adWhere = emailLc
    ? or(
        eq(cleanbiAddonPurchases.userId, userId),
        and(eq(cleanbiAddonPurchases.email, emailLc), isNull(cleanbiAddonPurchases.userId)),
      )
    : eq(cleanbiAddonPurchases.userId, userId);
  const adns = await db
    .select()
    .from(cleanbiAddonPurchases)
    .where(adWhere!)
    .orderBy(desc(cleanbiAddonPurchases.createdAt));
  for (const a of adns) {
    if (a.status !== "paid" || !a.accessToken) continue;
    items.push({
      kind: "cleanbi_addon",
      id: String(a.id),
      label: `CLEANBI Add-on: ${ADDON_LABELS[a.addonType] || a.addonType}`,
      address: a.address || "",
      status: a.status,
      purchasedAt: (a.purchasedAt || a.createdAt)?.toISOString?.() || null,
      amountCents: a.amount ?? null,
      url: `${baseUrl}/cleanbi-addon-success?session_id=${encodeURIComponent(a.stripeSessionId || "")}&token=${encodeURIComponent(a.accessToken)}`,
      pdfUrl: null,
    });
  }

  const sbaWhere = emailLc
    ? or(
        eq(sbaLenderPackPurchases.userId, userId),
        and(eq(sbaLenderPackPurchases.email, emailLc), isNull(sbaLenderPackPurchases.userId)),
      )
    : eq(sbaLenderPackPurchases.userId, userId);
  const sbas = await db
    .select()
    .from(sbaLenderPackPurchases)
    .where(sbaWhere!)
    .orderBy(desc(sbaLenderPackPurchases.createdAt));
  for (const s of sbas) {
    if (s.status !== "paid" || !s.accessToken) continue;
    items.push({
      kind: "sba_lender_pack",
      id: String(s.id),
      label: "SBA Lender Pack",
      address: s.address || "",
      status: s.status,
      purchasedAt: (s.purchasedAt || s.createdAt)?.toISOString?.() || null,
      amountCents: s.amount ?? 19900,
      url: `${baseUrl}/sba-lender-pack/success?session_id=${encodeURIComponent(s.stripeSessionId || "")}&token=${encodeURIComponent(s.accessToken)}`,
      pdfUrl: null,
    });
  }

  // Hand-touched document orders (Landlord Prospectus + Project Binder)
  const docWhere = emailLc
    ? or(
        eq(documentOrders.userId, userId),
        and(eq(documentOrders.email, emailLc), isNull(documentOrders.userId)),
      )
    : eq(documentOrders.userId, userId);
  const docs = await db
    .select()
    .from(documentOrders)
    .where(docWhere!)
    .orderBy(desc(documentOrders.createdAt));
  for (const d of docs) {
    if (d.status === "pending") continue;
    const isLandlord =
      d.productType === "landlord_prospectus" ||
      d.productType === "landlord_prospectus_founder";
    const label = isLandlord
      ? d.productType === "landlord_prospectus_founder"
        ? "Landlord Prospectus — Founder-Reviewed"
        : "Landlord Prospectus"
      : "Project Binder";
    const downloadUrl = d.accessToken
      ? `${baseUrl}/api/document-orders/download?token=${encodeURIComponent(d.accessToken)}`
      : null;
    // Remap status so the shared StatusBadge renders correctly:
    //   paid       → "in_queue"  (founder hasn't picked it up yet)
    //   in_review  → "in_review" (already mapped to Processing badge)
    //   ready      → "in_review" (still not delivered to buyer)
    //   delivered  → "delivered"
    const uiStatus =
      d.status === "delivered"
        ? "delivered"
        : d.status === "in_review" || d.status === "ready"
          ? "in_review"
          : "in_queue";
    items.push({
      kind: isLandlord ? "landlord_prospectus" : "project_binder",
      id: String(d.id),
      label: d.status === "delivered" ? `${label} — Ready` : `${label} — In Queue`,
      address: d.address || "",
      status: uiStatus,
      purchasedAt: (d.purchasedAt || d.createdAt)?.toISOString?.() || null,
      amountCents: d.amount ?? null,
      url: d.status === "delivered" && downloadUrl ? downloadUrl : `${baseUrl}/my-reports`,
      pdfUrl: d.status === "delivered" ? downloadUrl : null,
    });
  }

  items.sort((a, b) => {
    const ta = a.purchasedAt ? new Date(a.purchasedAt).getTime() : 0;
    const tb = b.purchasedAt ? new Date(b.purchasedAt).getTime() : 0;
    return tb - ta;
  });
  return items;
}

router.get("/my-reports", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: "Not authenticated" });

    const [u] = await db
      .select({ email: users.email, emailVerified: users.emailVerified })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const email = u?.email || null;
    // Email-based ownership (claim + read) gates on verified email so a
    // bad actor can't sign up with someone else's email to inherit their
    // anonymous purchases. Same gate as /api/credit-balance.
    const emailForOwnership = u?.emailVerified ? email : null;

    if (emailForOwnership) await autoClaimByEmail(userId, emailForOwnership);

    const items = await gatherForUser(userId, emailForOwnership, getBaseUrl());
    res.json({ ok: true, items, total: items.length });
  } catch (err: any) {
    console.error("[my-reports] failed:", err?.message || err);
    res.status(500).json({ error: "Failed to load reports" });
  }
});

router.get("/export-data", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: "Not authenticated" });

    const [u] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!u) return res.status(404).json({ error: "User not found" });
    // Only honor email-based ownership when the email is verified.
    const emailLc = u.emailVerified ? (u.email || "").toLowerCase().trim() : "";
    if (emailLc) await autoClaimByEmail(userId, emailLc);

    const [memos, reports, addons, sba, prefs, subs, alerts, credits, creditUse] = await Promise.all([
      db.select().from(acquisitionMemos).where(emailLc ? or(eq(acquisitionMemos.userId, userId), and(eq(acquisitionMemos.email, emailLc), isNull(acquisitionMemos.userId)))! : eq(acquisitionMemos.userId, userId)),
      db.select().from(reportPurchases).where(emailLc ? or(eq(reportPurchases.userId, userId), and(eq(reportPurchases.email, emailLc), isNull(reportPurchases.userId)))! : eq(reportPurchases.userId, userId)),
      db.select().from(cleanbiAddonPurchases).where(emailLc ? or(eq(cleanbiAddonPurchases.userId, userId), and(eq(cleanbiAddonPurchases.email, emailLc), isNull(cleanbiAddonPurchases.userId)))! : eq(cleanbiAddonPurchases.userId, userId)),
      db.select().from(sbaLenderPackPurchases).where(emailLc ? or(eq(sbaLenderPackPurchases.userId, userId), and(eq(sbaLenderPackPurchases.email, emailLc), isNull(sbaLenderPackPurchases.userId)))! : eq(sbaLenderPackPurchases.userId, userId)),
      db.select().from(notificationPreferences).where(eq(notificationPreferences.userId, userId)).catch(() => []),
      emailLc ? db.select().from(emailSubscribers).where(eq(emailSubscribers.email, emailLc)).catch(() => []) : Promise.resolve([]),
      db.select().from(savedAlerts).where(eq(savedAlerts.userId, userId)).catch(() => []),
      db.select().from(reportCreditPurchases).where(eq(reportCreditPurchases.userId, userId)).catch(() => []),
      db.select().from(reportCreditUsage).where(eq(reportCreditUsage.userId, userId)).catch(() => []),
    ]);

    // Strip secrets / sensitive fields from the user record before exporting.
    const { password, passwordHash, stripeCustomerId, ...safeUser } = u as any;

    const payload = {
      exportedAt: new Date().toISOString(),
      schemaVersion: 1,
      account: safeUser,
      acquisition_memos: memos,
      report_purchases: reports,
      cleanbi_addon_purchases: addons,
      sba_lender_pack_purchases: sba,
      notification_preferences: prefs,
      email_subscriber_record: subs,
      saved_alerts: alerts,
      report_credit_purchases: credits,
      report_credit_usage: creditUse,
    };

    const filename = `washbizhub-data-${userId.slice(0, 12)}-${new Date().toISOString().slice(0, 10)}.json`;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(JSON.stringify(payload, null, 2));
  } catch (err: any) {
    console.error("[export-data] failed:", err?.message || err);
    res.status(500).json({ error: "Failed to export data" });
  }
});

export default router;
