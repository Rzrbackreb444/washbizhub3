/**
 * /api/share-your-story — S7 customer-facing testimonial submission.
 *
 * Lands a row in `cleanbiTestimonials` with status='pending'. Admin reviews
 * + approves via the existing testimonials admin tooling — no auto-publish
 * here so we never leak fabricated/junk submissions onto the homepage.
 *
 * Replaces the prior "/contact?subject=case-study" funnel that landed
 * customer stories in a generic contact-form inbox.
 *
 * Rate-limited to 3 submissions / hour / IP to deter spam without blocking
 * legitimate operators.
 */

import { Router } from "express";
import { z } from "zod";
import crypto from "crypto";
import { db } from "../db";
import { cleanbiTestimonials } from "@shared/schema";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { getUserId } from "../services/unified-auth";
import { getResendClient } from "../resend-client";

const router = Router();

const submitSchema = z.object({
  displayName: z.string().trim().min(2).max(64),
  business: z.string().trim().max(120).optional().or(z.literal("")),
  cityState: z.string().trim().max(64).optional().or(z.literal("")),
  email: z.string().trim().email().max(255),
  rating: z.coerce.number().int().min(1).max(5),
  quote: z.string().trim().min(40, "Tell us a bit more — at least 40 characters.").max(2000),
  photoUrl: z
    .string()
    .trim()
    .url("Please paste a full URL starting with https://")
    .max(500)
    .optional()
    .or(z.literal("")),
  consent: z.literal(true, {
    errorMap: () => ({ message: "Please confirm we can publish your story." }),
  }),
});

router.post(
  "/api/share-your-story/submit",
  rateLimitMiddleware(3, 60 * 60 * 1000, "share-your-story"),
  async (req, res) => {
    try {
      const data = submitSchema.parse(req.body);

      const userId = getUserId(req as any) ?? null;
      const ip =
        (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
        req.ip ||
        "0.0.0.0";
      const ipHash = crypto.createHash("sha256").update(ip).digest("hex").slice(0, 64);

      const [row] = await db
        .insert(cleanbiTestimonials)
        .values({
          displayName: data.displayName,
          business: data.business || null,
          cityState: data.cityState || null,
          email: data.email,
          rating: data.rating,
          quote: data.quote,
          photoUrl: data.photoUrl || null,
          userId,
          ipHash,
          source: "share-your-story",
        })
        .returning({ id: cleanbiTestimonials.id });

      // Best-effort admin notification — never block the user response on this.
      const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL;
      if (adminEmail) {
        try {
          const resend = getResendClient();
          if (resend) {
            await resend.emails.send({
              from: "WashBizHub <noreply@washbizhub.com>",
              to: adminEmail,
              subject: `New customer story submitted (#${row.id}) — ${data.displayName}`,
              html: `
                <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0A1628">
                  <h2 style="color:#C8A661;margin:0 0 16px">New customer story for review</h2>
                  <p style="margin:0 0 8px"><strong>Name:</strong> ${escapeHtml(data.displayName)}</p>
                  ${data.business ? `<p style="margin:0 0 8px"><strong>Business:</strong> ${escapeHtml(data.business)}</p>` : ""}
                  ${data.cityState ? `<p style="margin:0 0 8px"><strong>Location:</strong> ${escapeHtml(data.cityState)}</p>` : ""}
                  <p style="margin:0 0 8px"><strong>Email:</strong> ${escapeHtml(data.email)}</p>
                  <p style="margin:0 0 8px"><strong>Rating:</strong> ${data.rating}/5</p>
                  ${data.photoUrl ? `<p style="margin:0 0 8px"><strong>Photo:</strong> <a href="${escapeHtml(data.photoUrl)}">${escapeHtml(data.photoUrl)}</a></p>` : ""}
                  <div style="background:#F1F5F9;padding:16px;border-left:3px solid #C8A661;margin:16px 0">
                    <p style="margin:0;white-space:pre-wrap">${escapeHtml(data.quote)}</p>
                  </div>
                  <p style="font-size:12px;color:#64748b;margin:16px 0 0">
                    Status: <code>pending</code> — review &amp; approve in the admin testimonials tool.
                  </p>
                </div>
              `,
            });
          }
        } catch (mailErr) {
          console.error("[share-your-story] admin email failed (non-fatal)", mailErr);
        }
      }

      return res.json({
        success: true,
        id: row.id,
        message:
          "Thanks — your story is in. We'll review it within a few business days. Once approved, we'll email you to set up your 1-year Pro free.",
      });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: err.errors[0]?.message || "Invalid submission",
          field: err.errors[0]?.path?.[0],
        });
      }
      console.error("[share-your-story] error", err);
      return res
        .status(500)
        .json({ success: false, error: "Could not save your story. Please try again." });
    }
  },
);

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default router;
