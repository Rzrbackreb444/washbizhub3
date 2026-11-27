// Daily scan: people who ran a free CLEANBI score 24-48h ago and never
// bought the $49 report or upgraded to Pro. We have their email if either:
//   1. cleanbi_usage.user_id is set (look up users.email)
//   2. cleanbi_usage.metadata.email is set (anonymous lead capture)
//
// Skip if:
//   - No email available
//   - Already has a paid report_purchase OR active subscription
//   - Already opted out (notification_preferences or email_subscribers)
//   - Already received this email for THIS address (sent_lifecycle_emails)

import { db } from "../db";
import { sql } from "drizzle-orm";
import { sendCleanbiScoreFollowupEmail } from "../email/cleanbi-score-followup";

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

async function alreadySent(kind: string, key: string): Promise<boolean> {
  const r = rows<any>(await db.execute(sql`
    SELECT 1 FROM sent_lifecycle_emails WHERE kind = ${kind} AND key = ${key} LIMIT 1
  `));
  return r.length > 0;
}

async function markSent(kind: string, key: string): Promise<void> {
  await db.execute(sql`
    INSERT INTO sent_lifecycle_emails (kind, key) VALUES (${kind}, ${key})
    ON CONFLICT (kind, key) DO NOTHING
  `);
}

async function isOptedOut(email: string, userId: string | null): Promise<boolean> {
  try {
    if (userId) {
      const r = rows<any>(await db.execute(sql`
        SELECT email_enabled FROM notification_preferences WHERE user_id = ${userId} LIMIT 1
      `).catch(() => ({ rows: [] })));
      if (r.length > 0 && r[0].email_enabled === false) return true;
    }
    const r2 = rows<any>(await db.execute(sql`
      SELECT status FROM email_subscribers WHERE email = ${email} LIMIT 1
    `).catch(() => ({ rows: [] })));
    if (r2.length > 0 && r2[0].status && r2[0].status !== "active") return true;
  } catch { /* fail-open */ }
  return false;
}

interface RunSummary {
  scanned: number;
  sent: number;
  skipped: number;
  errors: number;
  ranAt: string;
}

let lastRun: RunSummary | null = null;
export function getLastCleanbiFollowupRun(): RunSummary | null { return lastRun; }

export async function runCleanbiScoreFollowupScan(): Promise<RunSummary> {
  const summary: RunSummary = { scanned: 0, sent: 0, skipped: 0, errors: 0, ranAt: new Date().toISOString() };
  try {
    await ensureTable();

    // Pull free CLEANBI scores from 24-48h ago. Join users for email if userId set;
    // otherwise pull metadata->>'email'. Exclude paid users and prior-sent dedupe handled below.
    // Paginated via offset/limit batches so a heavy day (>500 candidates) doesn't silently
    // drop overflow recipients on the floor when this window passes.
    const PAGE = 500;
    const HARD_CAP = 5000;  // safety: never blast >5k follow-ups in one run
    const allCandidates: any[] = [];
    for (let offset = 0; offset < HARD_CAP; offset += PAGE) {
      const page = rows<any>(await db.execute(sql`
        SELECT
          cu.id            AS usage_id,
          cu.user_id       AS user_id,
          cu.address_scored AS address,
          cu.metadata      AS metadata,
          cu.timestamp     AS scored_at,
          u.email          AS user_email,
          u.first_name     AS first_name,
          u.subscription_tier AS sub_tier,
          u.subscription_status AS sub_status
        FROM cleanbi_usage cu
        LEFT JOIN users u ON u.id = cu.user_id
        WHERE cu.timestamp BETWEEN NOW() - INTERVAL '48 hours' AND NOW() - INTERVAL '24 hours'
          AND cu.address_scored IS NOT NULL
          AND cu.address_scored <> ''
        ORDER BY cu.timestamp DESC
        LIMIT ${PAGE} OFFSET ${offset}
      `));
      if (page.length === 0) break;
      allCandidates.push(...page);
      if (page.length < PAGE) break;
    }

    for (const row of allCandidates) {
      summary.scanned++;
      try {
        // Resolve email — prefer attached user.email, fall back to anonymous metadata.email
        let email: string | null = row.user_email || null;
        if (!email && row.metadata) {
          try {
            const md = typeof row.metadata === "string" ? JSON.parse(row.metadata) : row.metadata;
            if (md?.email && typeof md.email === "string") email = md.email;
          } catch { /* ignore malformed metadata */ }
        }
        if (!email) { summary.skipped++; continue; }

        // Skip already-paying customers
        if (row.sub_tier && ["pro", "business", "enterprise"].includes(row.sub_tier) && row.sub_status === "active") {
          summary.skipped++; continue;
        }

        // Skip if they already bought ANY report (don't nag buyers)
        const purchaseCheck = rows<any>(await db.execute(sql`
          SELECT 1 FROM report_purchases
          WHERE LOWER(email) = LOWER(${email}) AND status = 'paid'
          LIMIT 1
        `).catch(() => ({ rows: [] })));
        if (purchaseCheck.length > 0) { summary.skipped++; continue; }

        // Opt-out
        if (await isOptedOut(email, row.user_id)) { summary.skipped++; continue; }

        // Dedupe: one nudge per (email, address)
        const dedupeKey = `${email.toLowerCase()}|${String(row.address).toLowerCase().slice(0, 200)}`;
        if (await alreadySent("cleanbi_score_followup", dedupeKey)) { summary.skipped++; continue; }

        // Pull grade from metadata if available
        let grade: string | null = null;
        if (row.metadata) {
          try {
            const md = typeof row.metadata === "string" ? JSON.parse(row.metadata) : row.metadata;
            if (md?.grade && typeof md.grade === "string") grade = md.grade;
            else if (md?.letter && typeof md.letter === "string") grade = md.letter;
          } catch { /* ignore */ }
        }

        const ok = await sendCleanbiScoreFollowupEmail({
          to: email,
          address: row.address,
          grade,
          firstName: row.first_name,
        });
        if (ok) {
          await markSent("cleanbi_score_followup", dedupeKey);
          summary.sent++;
        } else {
          summary.errors++;
        }
      } catch (err: any) {
        summary.errors++;
        console.error("[cleanbi-followup-cron] row error:", err?.message);
      }
    }
  } catch (err: any) {
    summary.errors++;
    console.error("[cleanbi-followup-cron] scan error:", err?.message);
  }
  lastRun = summary;
  console.log(`[cleanbi-followup-cron] scanned=${summary.scanned} sent=${summary.sent} skipped=${summary.skipped} errors=${summary.errors}`);
  return summary;
}
