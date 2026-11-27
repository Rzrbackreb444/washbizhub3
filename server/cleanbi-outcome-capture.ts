import { db } from "./db";
import { cleanbiUsage, users } from "@shared/schema";
import { and, eq, isNotNull, gte, lte, sql } from "drizzle-orm";
import { sendEmail } from "./resend-client";

const PROD_URL = "https://washbizhub.com";

const wrap = (inner: string, email: string) => `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0A1628; color: #ffffff;">
    <div style="padding: 36px 30px; text-align: center; border-bottom: 2px solid #C8A661;">
      <img src="${PROD_URL}/washbizhub-logo.png" alt="WashBizHub" width="200" height="60" style="display: inline-block; max-width: 200px; height: auto;" />
      <p style="color: #ffffff99; font-size: 13px; margin: 8px 0 0;">Laundromat Intelligence Platform</p>
    </div>
    <div style="padding: 30px;">${inner}</div>
    <div style="padding: 18px 30px; border-top: 1px solid #ffffff15; text-align: center;">
      <p style="color: #ffffff44; font-size: 12px; margin: 0;">
        WashBizHub — Built by operators, for operators.<br/>
        <a href="${PROD_URL}/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}" style="color: #ffffff44;">Unsubscribe</a>
      </p>
    </div>
  </div>
`;

function buildOutcomeCaptureEmail(params: {
  firstName: string | null;
  address: string;
  grade: string;
  score: number;
  usageId: string;
  email: string;
}) {
  const { firstName, address, grade, score, usageId, email } = params;
  const hello = firstName ? `Hey ${firstName},` : "Hey,";

  const pursuingUrl = `${PROD_URL}/outcome-feedback?id=${encodeURIComponent(usageId)}&outcome=pursuing&utm_source=email&utm_medium=outcome_capture`;
  const passedUrl = `${PROD_URL}/outcome-feedback?id=${encodeURIComponent(usageId)}&outcome=passed&utm_source=email&utm_medium=outcome_capture`;

  const inner = `
    <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 14px;">${hello}</h2>
    <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 16px;">
      A week ago you scored <strong style="color: #ffffff;">${address}</strong> — it graded as a
      <strong style="color: #C8A661;">Grade ${grade} (${score})</strong> on the 17-factor model.
    </p>
    <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 22px;">
      Quick question: what happened?
    </p>

    <div style="margin: 0 0 28px; display: flex; gap: 12px;">
      <a href="${pursuingUrl}" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 28px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px; margin-right: 12px;">
        Still pursuing it
      </a>
      <a href="${passedUrl}" style="display: inline-block; background: transparent; color: #C8A661; padding: 14px 28px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px; border: 1px solid #C8A66155;">
        I passed on it
      </a>
    </div>

    <p style="color: #ffffff66; font-size: 13px; line-height: 1.6; margin: 24px 0 0;">
      Your answer directly improves the model for everyone. If the score was off, I want to know — reply to this email and tell me what the model got wrong.
    </p>
    <p style="color: #ffffff55; font-size: 12px; line-height: 1.6; margin: 12px 0 0;">— Nick, founder, WashBizHub</p>
  `;
  return wrap(inner, email);
}

export async function sendCleanbiOutcomeCapture(): Promise<{ scanned: number; sent: number; skipped: number }> {
  const now = Date.now();
  const since = new Date(now - 8 * 24 * 60 * 60 * 1000);
  const until = new Date(now - 6 * 24 * 60 * 60 * 1000);

  let scanned = 0;
  let sent = 0;
  let skipped = 0;

  try {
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
          sql`(${cleanbiUsage.metadata} ->> 'outcomeCaptureStatus') IS NULL`,
        ),
      )
      .orderBy(sql`${cleanbiUsage.timestamp} ASC`)
      .limit(300);

    scanned = rows.length;

    const sentKeys = new Set<string>();

    for (const row of rows) {
      const userId = row.userId as string;
      const address = row.addressScored as string;
      const meta = row.metadata as Record<string, unknown> | null;
      const grade = (meta?.grade as string) || "C";
      const score = typeof meta?.score === "number" ? meta.score : 0;

      const dedupeKey = `${userId}::${address.toLowerCase()}`;

      if (sentKeys.has(dedupeKey)) {
        skipped++;
        await db.update(cleanbiUsage)
          .set({ metadata: sql`COALESCE(${cleanbiUsage.metadata}, '{}'::jsonb) || jsonb_build_object('outcomeCaptureStatus', 'duplicate'::text)` })
          .where(eq(cleanbiUsage.id, row.id));
        continue;
      }

      const priorSent = await db
        .select({ id: cleanbiUsage.id })
        .from(cleanbiUsage)
        .where(and(
          eq(cleanbiUsage.userId, userId),
          sql`LOWER(${cleanbiUsage.addressScored}) = ${address.toLowerCase()}`,
          sql`(${cleanbiUsage.metadata} ->> 'outcomeCaptureStatus') = 'sent'`,
        ))
        .limit(1);

      if (priorSent.length > 0) {
        skipped++;
        await db.update(cleanbiUsage)
          .set({ metadata: sql`COALESCE(${cleanbiUsage.metadata}, '{}'::jsonb) || jsonb_build_object('outcomeCaptureStatus', 'duplicate'::text)` })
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
          subject: `You scored ${address} a week ago — what happened?`,
          html: buildOutcomeCaptureEmail({
            firstName: user.firstName ?? null,
            address,
            grade,
            score,
            usageId: row.id as string,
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

        await db.update(cleanbiUsage)
          .set({ metadata: sql`COALESCE(${cleanbiUsage.metadata}, '{}'::jsonb) || jsonb_build_object('outcomeCaptureStatus', ${status}::text, 'outcomeCaptureAt', ${new Date().toISOString()}::text)` })
          .where(eq(cleanbiUsage.id, row.id));

        if (result?.success) {
          await db.update(cleanbiUsage)
            .set({ metadata: sql`COALESCE(${cleanbiUsage.metadata}, '{}'::jsonb) || jsonb_build_object('outcomeCaptureStatus', 'duplicate'::text)` })
            .where(and(
              eq(cleanbiUsage.userId, userId),
              sql`LOWER(${cleanbiUsage.addressScored}) = ${address.toLowerCase()}`,
              sql`(${cleanbiUsage.metadata} ->> 'outcomeCaptureStatus') IS NULL`,
            ));
        }
      } catch (err) {
        console.error("[CLEANBI Outcome Capture] Send error:", err);
        skipped++;
      }
    }

    console.log(`[CLEANBI Outcome Capture] scanned=${scanned} sent=${sent} skipped=${skipped}`);
  } catch (err) {
    console.error("[CLEANBI Outcome Capture] Job error:", err);
  }

  return { scanned, sent, skipped };
}
