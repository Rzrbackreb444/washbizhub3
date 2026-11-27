import { db } from "./db";
import { cleanbiUsage, users } from "@shared/schema";
import { and, eq, isNotNull, gte, lte, sql } from "drizzle-orm";
import { sendEmail } from "./resend-client";

// Wraps body in WashBizHub branded template (Navy + Gold).
const wrap = (inner: string, email: string) => `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0A1628; color: #ffffff;">
    <div style="padding: 36px 30px; text-align: center; border-bottom: 2px solid #C8A661;">
      <img src="https://washbizhub.com/washbizhub-logo.png" alt="WashBizHub" width="200" height="60" style="display: inline-block; max-width: 200px; height: auto;" />
      <p style="color: #ffffff99; font-size: 13px; margin: 8px 0 0;">Laundromat Intelligence Platform</p>
    </div>
    <div style="padding: 30px;">${inner}</div>
    <div style="padding: 18px 30px; border-top: 1px solid #ffffff15; text-align: center;">
      <p style="color: #ffffff44; font-size: 12px; margin: 0;">
        WashBizHub — 80,000+ laundromat professionals trust our data.<br/>
        <a href="https://washbizhub.com/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}" style="color: #ffffff44;">Unsubscribe</a>
      </p>
    </div>
  </div>
`;

const buildEmail = (params: { firstName: string | null; address: string; grade: string; score: number; email: string }) => {
  const { firstName, address, grade, score, email } = params;
  const hello = firstName ? `Hey ${firstName},` : "Hey,";
  const inner = `
    <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 14px;">${hello}</h2>
    <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 16px;">
      A few days ago you graded <strong style="color: #ffffff;">${address}</strong> as a <strong style="color: #C8A661;">Grade ${grade} (Score ${score})</strong>. That's a strong location — top tier in our 17-factor model.
    </p>
    <div style="background: #ffffff08; border: 1px solid #C8A66133; border-radius: 8px; padding: 18px; margin: 18px 0;">
      <p style="color: #C8A661; font-weight: 700; font-size: 13px; margin: 0 0 8px;">QUICK QUESTION:</p>
      <p style="color: #ffffffdd; font-size: 14px; line-height: 1.6; margin: 0;">
        Are you still looking at this address? Three things worth knowing if you are:
      </p>
      <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 10px 0 0;">
        <li>The full <strong>$49 PDF report</strong> includes competitor breakdown, demographics, and a 5-year revenue projection</li>
        <li>WashBizHub Pro members get <strong>unlimited grades</strong> and a saved deal dashboard for $149/mo (30-day money-back guarantee)</li>
        <li>If you want help with funding or equipment for this site, our partner <strong>AAdvantage Laundry</strong> handles both</li>
      </ul>
    </div>
    <div style="text-align: center; margin: 26px 0;">
      <a href="https://washbizhub.com/cleanbi-explorer?address=${encodeURIComponent(address)}&utm_source=email&utm_medium=reengagement&utm_campaign=grade_${grade.toLowerCase()}_followup" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
        Re-Open The Report
      </a>
    </div>
    <p style="color: #ffffff99; font-size: 13px; line-height: 1.6; margin: 18px 0 0;">
      Or reply to this email and tell me what you're working on — I read every reply.
    </p>
    <p style="color: #ffffff66; font-size: 12px; line-height: 1.6; margin: 18px 0 0;">— Larry, founder, WashBizHub</p>
  `;
  return wrap(inner, email);
};

// Sends a one-time follow-up to logged-in users who graded an address as A or B
// 5–7 days ago and haven't been emailed about that specific run yet.
// Idempotency: marks `metadata.reengagementSentAt` on the cleanbi_usage row, so
// subsequent runs skip it. We also dedupe per (userId, addressScored) so we
// never email the same user about the same address twice.
export async function sendCleanbiReengagement(): Promise<{ scanned: number; sent: number; skipped: number }> {
  const now = Date.now();
  const since = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const until = new Date(now - 5 * 24 * 60 * 60 * 1000);

  let scanned = 0;
  let sent = 0;
  let skipped = 0;

  try {
    // Pull A/B usage rows in the 5–7 day window for logged-in users that have
    // not yet been re-engagement-emailed. Oldest-first so the earliest grade
    // for a given (userId,address) wins when we dedupe.
    const rows = await db
      .select({
        id: cleanbiUsage.id,
        userId: cleanbiUsage.userId,
        addressScored: cleanbiUsage.addressScored,
        metadata: cleanbiUsage.metadata,
        timestamp: cleanbiUsage.timestamp,
      })
      .from(cleanbiUsage)
      .where(
        and(
          isNotNull(cleanbiUsage.userId),
          isNotNull(cleanbiUsage.addressScored),
          gte(cleanbiUsage.timestamp, since),
          lte(cleanbiUsage.timestamp, until),
          sql`${cleanbiUsage.metadata} ->> 'grade' IN ('A','B')`,
          sql`(${cleanbiUsage.metadata} ->> 'reengagementSentAt') IS NULL`,
        ),
      )
      .orderBy(sql`${cleanbiUsage.timestamp} ASC`)
      .limit(500);

    scanned = rows.length;

    // Cross-run dedupe per (userId, lowercased-address). A user that already
    // received a 'sent' follow-up email for this address — at ANY time, in any
    // prior scan — must never be emailed about it again. We do a SQL EXISTS
    // check before each send and also a bulk-mark sweep after each send so
    // every other unprocessed row for the same key is closed out as
    // 'duplicate' and never re-scanned.
    const sentKeys = new Set<string>();

    for (const row of rows) {
      const userId = row.userId as string;
      const address = row.addressScored as string;
      const grade = (row.metadata as any)?.grade;
      const score = (row.metadata as any)?.score;
      if (!grade || (grade !== "A" && grade !== "B")) {
        skipped++;
        continue;
      }

      const dedupeKey = `${userId}::${address.toLowerCase()}`;

      // In-run dedupe (already handled this key in this batch).
      if (sentKeys.has(dedupeKey)) {
        skipped++;
        await db
          .update(cleanbiUsage)
          .set({
            metadata: sql`COALESCE(${cleanbiUsage.metadata}, '{}'::jsonb) || jsonb_build_object('reengagementSentAt', ${new Date().toISOString()}::text, 'reengagementStatus', 'duplicate'::text)`,
          })
          .where(eq(cleanbiUsage.id, row.id));
        continue;
      }

      // Cross-run dedupe: has ANY prior cleanbi_usage row for this
      // (userId, lowercased-address) already been marked 'sent'? If so, this
      // user has already heard from us about this address — skip and close
      // out the row.
      const priorSent = await db
        .select({ id: cleanbiUsage.id })
        .from(cleanbiUsage)
        .where(
          and(
            eq(cleanbiUsage.userId, userId),
            sql`LOWER(${cleanbiUsage.addressScored}) = ${address.toLowerCase()}`,
            sql`(${cleanbiUsage.metadata} ->> 'reengagementStatus') = 'sent'`,
          ),
        )
        .limit(1);

      if (priorSent.length > 0) {
        skipped++;
        await db
          .update(cleanbiUsage)
          .set({
            metadata: sql`COALESCE(${cleanbiUsage.metadata}, '{}'::jsonb) || jsonb_build_object('reengagementSentAt', ${new Date().toISOString()}::text, 'reengagementStatus', 'duplicate'::text)`,
          })
          .where(eq(cleanbiUsage.id, row.id));
        sentKeys.add(dedupeKey);
        continue;
      }

      const [user] = await db
        .select({ email: users.email, firstName: users.firstName })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user?.email) {
        skipped++;
        continue;
      }

      try {
        const result = await sendEmail({
          to: user.email,
          subject: `That Grade ${grade} location — still looking at it?`,
          html: buildEmail({
            firstName: user.firstName ?? null,
            address,
            grade,
            score: typeof score === "number" ? score : 0,
            email: user.email,
          }),
        });

        const status = result?.success ? "sent" : "failed";
        if (result?.success) {
          sent++;
          sentKeys.add(dedupeKey);
        } else {
          skipped++;
        }

        // Mark THIS row first (the one that actually triggered the email).
        await db
          .update(cleanbiUsage)
          .set({
            metadata: sql`COALESCE(${cleanbiUsage.metadata}, '{}'::jsonb) || jsonb_build_object('reengagementSentAt', ${new Date().toISOString()}::text, 'reengagementStatus', ${status}::text)`,
          })
          .where(eq(cleanbiUsage.id, row.id));

        // On success, sweep ALL other unprocessed rows for the same
        // (userId, lowercased-address) and close them out. This is what
        // guarantees the one-email-per-(userId,address) invariant survives
        // even when duplicate grade rows span this scan's batch boundary or
        // future scans pick up additional rows for the same address.
        if (result?.success) {
          await db
            .update(cleanbiUsage)
            .set({
              metadata: sql`COALESCE(${cleanbiUsage.metadata}, '{}'::jsonb) || jsonb_build_object('reengagementSentAt', ${new Date().toISOString()}::text, 'reengagementStatus', 'duplicate'::text)`,
            })
            .where(
              and(
                eq(cleanbiUsage.userId, userId),
                sql`LOWER(${cleanbiUsage.addressScored}) = ${address.toLowerCase()}`,
                sql`(${cleanbiUsage.metadata} ->> 'reengagementSentAt') IS NULL`,
              ),
            );
        }
      } catch (err) {
        console.error("[CLEANBI Reengagement] Send error:", err);
        skipped++;
      }
    }

    console.log(`[CLEANBI Reengagement] scanned=${scanned} sent=${sent} skipped=${skipped}`);
  } catch (err) {
    console.error("[CLEANBI Reengagement] Job error:", err);
  }

  return { scanned, sent, skipped };
}
