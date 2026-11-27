// ============================================================================
// FREE-GRADE-FOR-VIDEO REPORT FULFILLMENT
// ============================================================================
// Purpose: when a /free-grade-for-video offer is captured, run the SAME
// CLEANBI engine paid customers get (standard tier — 17-factor score, Walk
// Score, demographics, competitor mapping, 12-page PDF) and email the
// recipient a token-gated download link.
//
// Why this matters: the testimonials we collect are about the actual product
// we sell. If the free flow shipped a different/lesser report, every video
// would be technically dishonest social proof. Same engine = same output =
// honest testimonials.
//
// Guarantees:
//   1. Product parity — calls generateCleanbiReport(address, 'standard'),
//      identical to /api/cleanbi/reports paid flow.
//   2. Idempotent — CAS update gates on report_status='queued' so a retried
//      POST or duplicate kickoff cannot double-bill the APIs.
//   3. Honest failure — if the engine throws, the offer is marked failed,
//      the recipient gets an apology email with Nick's manual fallback,
//      and admin is notified. No silent black hole.
//   4. Token isolation — uses report_token (separate from upload_token) so
//      forwarding the PDF link doesn't burn the customer's video upload slot.
// ============================================================================
import crypto from "crypto";
import { Resend } from "resend";
import { eq, and } from "drizzle-orm";
import { db } from "../db";
import { videoTestimonialOffers } from "@shared/schema";
import { generateCleanbiReport } from "../cleanbi-report-generator";
import { objectStorageClient, parseObjectPath } from "../objectStorage";

const FROM_EMAIL = "WashBizHub <noreply@washbizhub.com>";
const ADMIN_NOTIFY_EMAIL = process.env.ADMIN_NOTIFY_EMAIL || "nick@washbizhub.com";
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || "https://washbizhub.com";
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface GenerateAndDeliverInput {
  offerId: number;
  address: string;
  recipientName: string;
  recipientEmail: string;
}

export interface GenerateAndDeliverResult {
  ok: boolean;
  reason?: "claim_failed_already_in_progress" | "engine_failed" | "save_failed";
  pdfPath?: string;   // GCS path stored on offer.report_url
  downloadUrl?: string; // public token-gated URL emailed to recipient
}

/**
 * Generates a Standard-tier CLEANBI PDF for the offer's address using the
 * same engine paid customers use, stores it in private object storage, and
 * emails the recipient a token-gated download link. Safe to call from a
 * setImmediate fire-and-forget hook — all errors are caught and logged, and
 * the recipient gets an honest failure email if the engine breaks.
 */
export async function generateAndDeliverFreeReport(
  input: GenerateAndDeliverInput,
): Promise<GenerateAndDeliverResult> {
  const { offerId, address, recipientName, recipientEmail } = input;

  // ── Step 1: atomic claim — only one fulfillment may be in flight per offer.
  // CAS gates on report_status='queued' so concurrent kickoffs are no-ops.
  const claimed = await db
    .update(videoTestimonialOffers)
    .set({ reportStatus: "generating" })
    .where(
      and(
        eq(videoTestimonialOffers.id, offerId),
        eq(videoTestimonialOffers.reportStatus, "queued"),
      ),
    )
    .returning({ id: videoTestimonialOffers.id });

  if (claimed.length === 0) {
    console.log(`[free-grade-fulfillment] offer #${offerId} already claimed; skipping`);
    return { ok: false, reason: "claim_failed_already_in_progress" };
  }

  // Generate token now so we can build the download URL after the engine returns.
  const reportToken = crypto.randomBytes(24).toString("hex");

  try {
    console.log(`[free-grade-fulfillment] offer #${offerId} starting standard-tier CLEANBI for "${address}"`);

    // ── Step 2: SAME engine paid customers use ────────────────────────────
    // standard tier = $49 Location Intelligence: 17-factor CLEANBI, Walk
    // Score, demographics, competitor mapping (3-mile), 12-page PDF.
    const result = await generateCleanbiReport(address, "standard", undefined);

    // ── Step 3: store the PDF buffer at a path we control (so the
    // download endpoint can stream it back regardless of how the engine
    // chose to store its own copy).
    const privateDir = process.env.PRIVATE_OBJECT_DIR;
    if (!privateDir) {
      throw new Error("PRIVATE_OBJECT_DIR not configured");
    }
    const safeAddr = address.replace(/[^a-zA-Z0-9]/g, "_").substring(0, 50);
    const objectPath = `free-grade-reports/${offerId}/${Date.now()}_${safeAddr}.pdf`;
    const fullPath = `${privateDir}/${objectPath}`;
    const { bucketName, objectName } = parseObjectPath(fullPath);

    try {
      await objectStorageClient
        .bucket(bucketName)
        .file(objectName)
        .save(result.pdfBuffer, {
          contentType: "application/pdf",
          metadata: { cacheControl: "private, max-age=31536000" },
        });
    } catch (storageErr: any) {
      console.error(`[free-grade-fulfillment] offer #${offerId} storage save failed:`, storageErr);
      await markFailed(offerId, `storage: ${storageErr?.message || "save failed"}`);
      await sendFailureEmail(recipientName, recipientEmail, address);
      await sendAdminFailureNotify(offerId, recipientName, recipientEmail, address, `storage: ${storageErr?.message || "save failed"}`);
      return { ok: false, reason: "save_failed" };
    }

    const downloadUrl = `${PUBLIC_BASE_URL}/api/free-grade-for-video/report/${offerId}?token=${reportToken}`;

    // ── Step 4: persist (token + path + ready timestamp) atomically ──────
    await db
      .update(videoTestimonialOffers)
      .set({
        reportUrl: fullPath,
        reportToken,
        reportStatus: "ready",
        reportReadyAt: new Date(),
        status: "fulfilled",
        fulfilledAt: new Date(),
      })
      .where(eq(videoTestimonialOffers.id, offerId));

    // ── Step 5: deliver to recipient ─────────────────────────────────────
    // Track delivery outcome explicitly. The PDF is saved + status='ready'
    // regardless (so the customer can still hit the page or admin can resend),
    // but if delivery fails admin is paged so the link can be re-sent.
    let recipientEmailDelivered = false;
    if (!resend) {
      console.error(`[free-grade-fulfillment] offer #${offerId} report ready but RESEND_API_KEY missing — recipient was NOT emailed. Download URL: ${downloadUrl}`);
    }
    if (resend) {
      try {
        await resend.emails.send({
          from: FROM_EMAIL,
          to: recipientEmail,
          subject: `Your CLEANBI report for ${address} is ready`,
          html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0A1628;">
              <h1 style="color:#0A1628;margin:0 0 16px;">${escapeHtml(recipientName.split(" ")[0])}, your report is ready.</h1>
              <p style="font-size:16px;line-height:1.6;">
                We just ran a full <strong>17-factor CLEANBI Location Intelligence report</strong>
                on <strong>${escapeHtml(address)}</strong> — the exact same report paying
                customers receive ($49 retail). Letter grade, Walk Score, demographics,
                3-mile competitor mapping, and a 12-page PDF.
              </p>

              <p style="margin:24px 0;">
                <a href="${downloadUrl}"
                   style="display:inline-block;background:#C8A661;color:#0A1628;padding:14px 28px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:16px;">
                  Download your CLEANBI report (PDF)
                </a>
              </p>
              <p style="font-size:13px;color:#666;">Direct link: <a href="${downloadUrl}" style="color:#C8A661;">${downloadUrl}</a></p>

              <hr style="border:none;border-top:1px solid #eee;margin:32px 0;" />

              <h3 style="color:#C8A661;margin:0 0 12px;">Now — your side of the deal: a 60-second video</h3>
              <p style="font-size:15px;line-height:1.6;">
                Pop open the page you submitted from and you'll see an upload box.
                Selfie-mode is fine. Cover these four things in any order:
              </p>
              <ol style="font-size:15px;line-height:1.8;color:#0A1628;">
                <li>Your <strong>name</strong>, <strong>city/state</strong>, and how many stores you own.</li>
                <li>What you used the CLEANBI report <strong>for</strong>.</li>
                <li>One specific thing the report told you that you <strong>didn't already know</strong>.</li>
                <li>Whether you'd <strong>recommend WashBizHub</strong> to other operators.</li>
              </ol>
              <p style="font-size:13px;color:#666;font-style:italic;">
                No script. No production. No edit. Just real. Our AI watches the video and
                publishes it to washbizhub.com within ~30 seconds if it's clear and on-topic.
              </p>

              <p style="color:#999;font-size:12px;margin-top:32px;">— WashBizHub</p>
            </div>
          `,
        });
        recipientEmailDelivered = true;
      } catch (emailErr: any) {
        console.error(`[free-grade-fulfillment] offer #${offerId} recipient email FAILED — report saved but link not delivered:`, emailErr);
        // Page admin: PDF exists at downloadUrl, recipient never got it.
        await sendAdminFailureNotify(
          offerId,
          recipientName,
          recipientEmail,
          address,
          `delivery: recipient email send failed (${emailErr?.message || "unknown"}). Report IS ready at ${downloadUrl} — please forward manually.`,
        );
      }

      // Admin notify on success (best-effort)
      if (recipientEmailDelivered) try {
        await resend.emails.send({
          from: FROM_EMAIL,
          to: ADMIN_NOTIFY_EMAIL,
          subject: `[Report Delivered] Offer #${offerId} — ${recipientName}`,
          html: `
            <p>Standard CLEANBI report auto-generated + delivered for offer #${offerId}.</p>
            <p><strong>Recipient:</strong> ${escapeHtml(recipientName)} (${escapeHtml(recipientEmail)})</p>
            <p><strong>Address:</strong> ${escapeHtml(address)}</p>
            <p><strong>Score:</strong> ${result.reportData.cleanbiGrade} (${result.reportData.cleanbiScore})</p>
            <p><strong>Download:</strong> <a href="${downloadUrl}">${downloadUrl}</a></p>
          `,
        });
      } catch (err) {
        console.warn(`[free-grade-fulfillment] offer #${offerId} admin notify failed:`, err);
      }
    }

    console.log(`[free-grade-fulfillment] offer #${offerId} delivered grade=${result.reportData.cleanbiGrade} score=${result.reportData.cleanbiScore}`);
    return { ok: true, pdfPath: fullPath, downloadUrl };
  } catch (engineErr: any) {
    console.error(`[free-grade-fulfillment] offer #${offerId} engine failed:`, engineErr);
    await markFailed(offerId, `engine: ${engineErr?.message || "generation failed"}`);
    await sendFailureEmail(recipientName, recipientEmail, address);
    await sendAdminFailureNotify(offerId, recipientName, recipientEmail, address, engineErr?.message || String(engineErr));
    return { ok: false, reason: "engine_failed" };
  }
}

async function markFailed(offerId: number, reason: string) {
  try {
    await db
      .update(videoTestimonialOffers)
      .set({ reportStatus: "failed", reportError: reason.slice(0, 1000) })
      .where(eq(videoTestimonialOffers.id, offerId));
  } catch (err) {
    console.error(`[free-grade-fulfillment] failed to mark offer #${offerId} as failed:`, err);
  }
}

async function sendFailureEmail(name: string, email: string, address: string) {
  if (!resend) return;
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: `Your CLEANBI report for ${address} — quick heads-up`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0A1628;">
          <p style="font-size:16px;">Hi ${escapeHtml(name.split(" ")[0])},</p>
          <p style="font-size:15px;line-height:1.6;">
            Our automated CLEANBI engine hit a snag pulling the report on
            <strong>${escapeHtml(address)}</strong> — usually it's an address
            that didn't geocode cleanly, or a third-party data source briefly
            timing out.
          </p>
          <p style="font-size:15px;line-height:1.6;">
            <strong>Nick will personally pull this one within 24 hours</strong>
            and reply to this email with the PDF. Sorry for the wait.
          </p>
          <p style="font-size:13px;color:#666;">— WashBizHub</p>
        </div>
      `,
    });
  } catch (err) {
    console.warn("[free-grade-fulfillment] failure email send failed:", err);
  }
}

async function sendAdminFailureNotify(
  offerId: number,
  name: string,
  email: string,
  address: string,
  errorMsg: string,
) {
  if (!resend) return;
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: ADMIN_NOTIFY_EMAIL,
      subject: `[ACTION NEEDED] Free-grade #${offerId} — engine failed for ${name}`,
      html: `
        <p><strong>Offer:</strong> #${offerId}</p>
        <p><strong>Recipient:</strong> ${escapeHtml(name)} (${escapeHtml(email)})</p>
        <p><strong>Address:</strong> ${escapeHtml(address)}</p>
        <p><strong>Error:</strong> <code>${escapeHtml(errorMsg.slice(0, 500))}</code></p>
        <p>Recipient was sent the apology + 24h fallback email. Pull manually and reply.</p>
      `,
    });
  } catch (err) {
    console.warn("[free-grade-fulfillment] admin failure notify failed:", err);
  }
}
