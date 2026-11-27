// Admin-only re-engagement blast tool. Lets an admin compose a one-off
// HTML email and send it to a named segment, rate-limited so Resend
// doesn't throttle and we don't spam churned users twice. Every send
// is logged via sent_lifecycle_emails (kind = "blast:<slug>") so a
// re-run with the same slug is idempotent for individual recipients.

import type { Express, Request, Response } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";
import { sendEmail } from "../resend-client";
import { requireAdmin } from "../services/unified-auth";

function rows<T = any>(r: any): T[] {
  return (r?.rows ?? r ?? []) as T[];
}

async function ensureTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS sent_lifecycle_emails (
      id SERIAL PRIMARY KEY,
      kind VARCHAR(64) NOT NULL,
      key TEXT NOT NULL,
      sent_at TIMESTAMP NOT NULL DEFAULT NOW(),
      UNIQUE(kind, key)
    )
  `);
}

type SegmentId =
  | "all_users"
  | "free_scorers_no_purchase"
  | "churned_pro"
  | "anon_purchasers"
  | "engaged_pro_no_academy";

// Engaged-Pro segment threshold: minimum number of READY (non-showcase)
// acquisition memos a user must have generated to qualify. Tuned to "1+"
// because anyone who's run the memo flow once has demonstrated buyer-intent;
// raise this to 2/3 to be more selective.
const ENGAGED_PRO_MIN_MEMOS = 1;
const ENGAGED_PRO_MIN_DAYS_ACTIVE = 30;

interface SegmentResult {
  emails: Array<{ email: string; firstName?: string | null }>;
}

async function loadSegment(segment: SegmentId): Promise<SegmentResult> {
  switch (segment) {
    case "all_users": {
      const r = rows<any>(await db.execute(sql`
        SELECT DISTINCT LOWER(email) AS email, MAX(first_name) AS first_name
        FROM users
        WHERE email IS NOT NULL AND email <> ''
        GROUP BY LOWER(email)
        LIMIT 50000
      `));
      return { emails: r.map(x => ({ email: x.email, firstName: x.first_name })) };
    }
    case "free_scorers_no_purchase": {
      const r = rows<any>(await db.execute(sql`
        SELECT DISTINCT LOWER(u.email) AS email, MAX(u.first_name) AS first_name
        FROM cleanbi_usage cu
        JOIN users u ON u.id = cu.user_id
        WHERE u.email IS NOT NULL
          AND COALESCE(u.subscription_tier,'free') NOT IN ('pro','business','enterprise')
          AND NOT EXISTS (
            SELECT 1 FROM report_purchases rp
            WHERE LOWER(rp.email) = LOWER(u.email) AND rp.status = 'paid'
          )
        GROUP BY LOWER(u.email)
        LIMIT 50000
      `));
      return { emails: r.map(x => ({ email: x.email, firstName: x.first_name })) };
    }
    case "churned_pro": {
      const r = rows<any>(await db.execute(sql`
        SELECT DISTINCT LOWER(email) AS email, MAX(first_name) AS first_name
        FROM users
        WHERE email IS NOT NULL
          AND (subscription_status IN ('canceled','past_due','unpaid')
               OR (subscription_tier IN ('pro','business','enterprise')
                   AND subscription_status NOT IN ('active','trialing')))
        GROUP BY LOWER(email)
        LIMIT 50000
      `));
      return { emails: r.map(x => ({ email: x.email, firstName: x.first_name })) };
    }
    case "engaged_pro_no_academy": {
      // T4 — Doctrine Academy ($499) push to engaged Pro users.
      // Pro/Business/Enterprise tier AND subscribed >30d AND has run >=1
      // ready (non-showcase) acquisition memo AND has NOT already enrolled
      // in Doctrine Academy via either the enrollments table or a paid
      // report_purchase. Fail-closed: any join condition uncertainty
      // excludes the recipient.
      const r = rows<any>(await db.execute(sql`
        SELECT DISTINCT LOWER(u.email) AS email,
               MAX(u.first_name)     AS first_name
        FROM users u
        WHERE u.email IS NOT NULL AND u.email <> ''
          AND LOWER(COALESCE(u.subscription_tier, '')) IN ('pro','business','enterprise')
          AND u.subscription_updated_at IS NOT NULL
          AND u.subscription_updated_at < NOW() - (${ENGAGED_PRO_MIN_DAYS_ACTIVE} || ' days')::interval
          AND (
            SELECT COUNT(*) FROM acquisition_memos am
            WHERE am.user_id = u.id
              AND am.status = 'ready'
              AND am.is_showcase = false
          ) >= ${ENGAGED_PRO_MIN_MEMOS}
          AND NOT EXISTS (
            SELECT 1 FROM enrollments e
            WHERE e.user_id = u.id AND e.course_id = 'doctrine-academy'
          )
          AND NOT EXISTS (
            SELECT 1 FROM report_purchases rp
            WHERE LOWER(rp.email) = LOWER(u.email)
              AND rp.report_type = 'doctrine_academy'
              AND rp.status = 'paid'
          )
        GROUP BY LOWER(u.email)
        LIMIT 50000
      `));
      return { emails: r.map(x => ({ email: x.email, firstName: x.first_name })) };
    }
    case "anon_purchasers": {
      const r = rows<any>(await db.execute(sql`
        SELECT DISTINCT LOWER(rp.email) AS email
        FROM report_purchases rp
        LEFT JOIN users u ON LOWER(u.email) = LOWER(rp.email)
        WHERE rp.status = 'paid'
          AND rp.email IS NOT NULL
          AND u.id IS NULL
        LIMIT 50000
      `));
      return { emails: r.map(x => ({ email: x.email })) };
    }
    default:
      return { emails: [] };
  }
}

// Promotional sends MUST fail CLOSED — if we can't verify opt-out state we
// skip the recipient rather than risk emailing someone who unsubscribed.
// Two checks:
//   1. email_subscribers.status (newsletter-style suppression)
//   2. notification_preferences.email_enabled (per-account global opt-out)
// Either one false/unsubscribed → suppress.
async function isOptedOut(email: string): Promise<boolean> {
  // Check 1 — email_subscribers
  try {
    const r = rows<any>(await db.execute(sql`
      SELECT status FROM email_subscribers WHERE LOWER(email) = LOWER(${email}) LIMIT 1
    `));
    if (r.length > 0 && r[0].status && r[0].status !== "active") return true;
  } catch (e: any) {
    console.warn("[admin-blast] email_subscribers lookup failed, treating as opted-out (fail-closed):", e?.message);
    return true;
  }
  // Check 2 — notification_preferences (joined via users.email)
  try {
    const r = rows<any>(await db.execute(sql`
      SELECT np.email_enabled
      FROM users u
      LEFT JOIN notification_preferences np ON np.user_id = u.id
      WHERE LOWER(u.email) = LOWER(${email})
      LIMIT 1
    `));
    if (r.length > 0 && r[0].email_enabled === false) return true;
  } catch (e: any) {
    console.warn("[admin-blast] notification_preferences lookup failed, treating as opted-out (fail-closed):", e?.message);
    return true;
  }
  return false;
}

const BASE = "https://washbizhub.com";

function wrapWithBranding(bodyHtml: string, recipientEmail: string): string {
  const unsub = `${BASE}/unsubscribe?email=${encodeURIComponent(recipientEmail)}`;
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;background:#0A1628;color:#fff;border-radius:12px;overflow:hidden;">
      <div style="padding:24px;text-align:center;border-bottom:2px solid #C8A661;">
        <img src="${BASE}/washbizhub-logo.png" alt="WashBizHub" width="180" style="max-width:180px;height:auto;" />
      </div>
      <div style="padding:28px;color:#ffffffe6;font-size:15px;line-height:1.65;">
        ${bodyHtml}
      </div>
      <div style="padding:18px 28px;border-top:1px solid #1f2a3d;text-align:center;">
        <p style="color:#64748b;font-size:11px;margin:0;">
          <a href="${unsub}" style="color:#64748b;text-decoration:underline;">Unsubscribe</a> · WashBizHub · washbizhub.com
        </p>
      </div>
    </div>
  `.trim();
}

async function sleep(ms: number): Promise<void> { return new Promise(r => setTimeout(r, ms)); }

export function registerAdminBlastRoutes(app: Express): void {
  // GET /api/admin/blast/segments — counts only (preview before sending)
  app.get("/api/admin/blast/segments", requireAdmin, async (_req, res) => {
    try {
      const ids: SegmentId[] = ["all_users", "free_scorers_no_purchase", "churned_pro", "anon_purchasers", "engaged_pro_no_academy"];
      const out: Record<string, number> = {};
      for (const id of ids) {
        const seg = await loadSegment(id);
        out[id] = seg.emails.length;
      }
      res.json({ segments: out, generatedAt: new Date().toISOString() });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || "segments failed" });
    }
  });

  // POST /api/admin/blast/send — actually deliver
  app.post("/api/admin/blast/send", requireAdmin, async (req: Request, res: Response) => {
    try {
      await ensureTable();
      const { segment, subject, bodyHtml, slug, dryRun } = req.body || {};
      if (!segment || !subject || !bodyHtml || !slug) {
        return res.status(400).json({ error: "segment, subject, bodyHtml, slug required" });
      }
      if (typeof slug !== "string" || !/^[a-z0-9_-]{3,64}$/.test(slug)) {
        return res.status(400).json({ error: "slug must be 3-64 chars: a-z 0-9 _ -" });
      }
      const seg = await loadSegment(segment as SegmentId);
      if (seg.emails.length === 0) {
        return res.json({ ok: true, sent: 0, skipped: 0, errors: 0, total: 0, dryRun: !!dryRun });
      }

      let sent = 0, skipped = 0, errors = 0;
      const kind = `blast:${slug}`;

      // Rate limit: ~2/sec default (well below Resend free-tier 100/day-ish + 10/sec
      // limits). Admin can raise via body.paceMs (min 100ms = 10/sec) for paid plans.
      const requestedPace = Number(req.body?.paceMs);
      const PACE_MS = Number.isFinite(requestedPace) && requestedPace >= 100 ? requestedPace : 500;
      for (const recipient of seg.emails) {
        try {
          if (await isOptedOut(recipient.email)) { skipped++; continue; }
          // Idempotency — slug+email pair sent only once
          const key = recipient.email.toLowerCase();
          const exists = rows<any>(await db.execute(sql`
            SELECT 1 FROM sent_lifecycle_emails WHERE kind = ${kind} AND key = ${key} LIMIT 1
          `));
          if (exists.length > 0) { skipped++; continue; }

          if (dryRun) {
            sent++;
            continue;
          }

          const html = wrapWithBranding(bodyHtml, recipient.email);
          const ok = await sendEmail({
            to: recipient.email,
            subject,
            html,
            source: kind,
          });
          if (ok.success) {
            await db.execute(sql`
              INSERT INTO sent_lifecycle_emails (kind, key) VALUES (${kind}, ${key})
              ON CONFLICT (kind, key) DO NOTHING
            `);
            sent++;
          } else {
            errors++;
          }
          await sleep(PACE_MS);
        } catch (e: any) {
          errors++;
          console.error("[admin-blast] recipient error:", e?.message);
        }
      }

      res.json({ ok: true, sent, skipped, errors, total: seg.emails.length, dryRun: !!dryRun });
    } catch (err: any) {
      console.error("[admin-blast] send error:", err?.message);
      res.status(500).json({ error: err?.message || "blast failed" });
    }
  });

  // POST /api/admin/blast/doctrine-academy-push — one-click cohort blast for
  // T4 (May 2026 Doctrine Academy push). Pre-baked subject + body + slug so
  // admin can fire the campaign without re-typing copy. Idempotent per
  // recipient via the shared sent_lifecycle_emails(kind, key) table.
  app.post("/api/admin/blast/doctrine-academy-push", requireAdmin, async (req: Request, res: Response) => {
    const { DOCTRINE_ACADEMY_PRICE_DOLLARS } = await import("@shared/subscription-tiers");
    const price = DOCTRINE_ACADEMY_PRICE_DOLLARS;
    const subject = `You've underwritten ${"{{memos}}"}+ deals — ready for the doctrine?`;
    const bodyHtml = `
      <p style="font-size:20px;color:#C8A661;margin:0 0 12px;font-weight:700;">You've run the numbers. Now learn the doctrine.</p>
      <p>You've put real addresses through the Acquisition Memo and seen what the underwriting actually looks like. That's the first half of the work.</p>
      <p>The other half — the half that separates buyers who build generational wealth from buyers who get stuck — is the playbook itself: how lease terms compound, how equipment mix changes your payback, when to walk away from a "good" deal, how to underwrite a turnaround vs a stabilized store.</p>
      <p>The <b>Doctrine Academy</b> is the full thing: 12 chapters, the underwriting workshop, the templates we use internally, and a <b>year of Pro included</b> ($1,490 value) so you can apply every chapter against real deals as you go.</p>
      <p style="text-align:center;margin:28px 0;">
        <a href="https://washbizhub.com/doctrine?utm_source=blast&utm_medium=email&utm_campaign=doctrine_academy_push_2026_05"
           style="background:#C8A661;color:#0A1628;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:700;font-size:16px;display:inline-block;">
          Enroll for $${price}
        </a>
      </p>
      <p style="color:#94a3b8;font-size:13px;text-align:center;">One payment. Lifetime access. Pro included.</p>
      <p style="color:#94a3b8;font-size:13px;">— The WashBizHub team</p>
    `.trim();

    const dryRun = req.body?.dryRun === true;
    const paceMs = Number(req.body?.paceMs);
    // Re-use the main send route by calling it via the internal segment loader.
    // We can't do an in-process re-route cleanly, so duplicate the minimal send loop here.
    try {
      await ensureTable();
      const seg = await loadSegment("engaged_pro_no_academy");
      if (seg.emails.length === 0) {
        return res.json({ ok: true, sent: 0, skipped: 0, errors: 0, total: 0, dryRun });
      }
      let sent = 0, skipped = 0, errors = 0;
      const kind = `blast:doctrine_academy_push_2026_05`;
      const PACE_MS = Number.isFinite(paceMs) && paceMs >= 100 ? paceMs : 500;

      for (const recipient of seg.emails) {
        try {
          if (await isOptedOut(recipient.email)) { skipped++; continue; }
          const key = recipient.email.toLowerCase();
          const exists = rows<any>(await db.execute(sql`
            SELECT 1 FROM sent_lifecycle_emails WHERE kind = ${kind} AND key = ${key} LIMIT 1
          `));
          if (exists.length > 0) { skipped++; continue; }
          if (dryRun) { sent++; continue; }

          // Per-recipient memo count for the {{memos}} placeholder
          const memoCount = rows<any>(await db.execute(sql`
            SELECT COUNT(*)::int AS n
            FROM acquisition_memos am
            JOIN users u ON u.id = am.user_id
            WHERE LOWER(u.email) = ${key}
              AND am.status = 'ready' AND am.is_showcase = false
          `))[0]?.n ?? 1;

          const personalSubject = subject.replace("{{memos}}", String(memoCount));
          const html = wrapWithBranding(bodyHtml, recipient.email);
          const ok = await sendEmail({
            to: recipient.email,
            subject: personalSubject,
            html,
            source: kind,
          });
          if (ok.success) {
            await db.execute(sql`
              INSERT INTO sent_lifecycle_emails (kind, key) VALUES (${kind}, ${key})
              ON CONFLICT (kind, key) DO NOTHING
            `);
            sent++;
          } else {
            errors++;
          }
          await sleep(PACE_MS);
        } catch (e: any) {
          errors++;
          console.error("[doctrine-academy-push] recipient error:", e?.message);
        }
      }
      res.json({ ok: true, sent, skipped, errors, total: seg.emails.length, dryRun, slug: "doctrine_academy_push_2026_05" });
    } catch (err: any) {
      console.error("[doctrine-academy-push] error:", err?.message);
      res.status(500).json({ error: err?.message || "doctrine push failed" });
    }
  });
}
