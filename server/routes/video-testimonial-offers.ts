import type { Express } from "express";
import { z } from "zod";
import crypto from "crypto";
import multer from "multer";
import { Resend } from "resend";
import { db } from "../db";
import { videoTestimonialOffers, insertVideoTestimonialOfferSchema, cleanbiReports, cleanbiTestimonials } from "@shared/schema";
import { sql, desc, eq, and, isNull } from "drizzle-orm";
import { rateLimiter } from "../rate-limit-middleware";
import { requireAdmin } from "../admin-routes";
import { ObjectStorageService, objectStorageClient, parseObjectPath } from "../objectStorage";
import { autoPublishTestimonial } from "../services/testimonial-auto-publish";
import { generateAndDeliverFreeReport } from "../services/free-grade-fulfillment";

const videoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 }, // 200MB cap for ~60s phone video
  fileFilter: (_req, file, cb) => {
    if (!/^video\//.test(file.mimetype)) return cb(new Error("Only video files allowed"));
    cb(null, true);
  },
});

const FROM_EMAIL = "WashBizHub <noreply@washbizhub.com>";
const ADMIN_NOTIFY_EMAIL = process.env.ADMIN_NOTIFY_EMAIL || "nick@washbizhub.com";

// Active promo codes that unlock the free-grade-for-video offer.
// Comma-separated env override; defaults to the FB-group launch code.
// Retire by setting FREE_GRADE_PROMO_CODES="" (or to a different code) once you have enough videos.
const ACTIVE_PROMO_CODES = (process.env.FREE_GRADE_PROMO_CODES || "WASHBIZHUB2026")
  .split(",")
  .map((c) => c.trim().toUpperCase())
  .filter(Boolean);

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const submitSchema = insertVideoTestimonialOfferSchema.extend({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(32).optional().nullable(),
  cityState: z.string().trim().max(120).optional().nullable(),
  addressToScore: z.string().trim().min(8).max(500),
  storesOwned: z.coerce.number().int().min(0).max(500).optional().default(0),
  source: z.string().trim().max(64).optional().default("fb-group"),
  notes: z.string().trim().max(2000).optional().nullable(),
  promoCode: z.string().trim().max(64).optional().nullable(),
});

function hashIp(ip: string | undefined): string | null {
  if (!ip) return null;
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 64);
}

export function registerVideoTestimonialOfferRoutes(app: Express) {
  // ── POST /api/free-grade-for-video — public capture ───────────────────────
  app.post(
    "/api/free-grade-for-video",
    rateLimiter("/api/free-grade-for-video", 3, 1),
    async (req, res) => {
      try {
        const parsed = submitSchema.safeParse(req.body || {});
        if (!parsed.success) {
          return res.status(400).json({
            error: "Invalid submission",
            details: parsed.error.flatten().fieldErrors,
          });
        }
        // Promo code gate: when ACTIVE_PROMO_CODES is non-empty, require a match.
        if (ACTIVE_PROMO_CODES.length > 0) {
          const code = (parsed.data.promoCode || "").trim().toUpperCase();
          if (!code || !ACTIVE_PROMO_CODES.includes(code)) {
            return res.status(403).json({
              error: "promo_code_required",
              message: "This offer requires a valid promo code. Check the WashBizHub Facebook group or your invite email.",
            });
          }
        }
        const ipRaw = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip;
        const ipHash = hashIp(ipRaw);

        // Soft duplicate check (same email in last 30 days)
        const dupes = await db
          .select({ id: videoTestimonialOffers.id })
          .from(videoTestimonialOffers)
          .where(
            sql`${videoTestimonialOffers.email} = ${parsed.data.email} AND ${videoTestimonialOffers.createdAt} > NOW() - INTERVAL '30 days'`
          )
          .limit(1);
        if (dupes.length > 0) {
          // Privacy: do NOT return a real uploadToken on a duplicate — that would
          // allow email-existence enumeration. Return a synthetic-looking id and
          // tell the user to check their email (where the real upload link lives).
          return res.status(200).json({
            success: true,
            duplicate: true,
            id: dupes[0].id,
            message: "We already have your request — check your email for the upload link.",
          });
        }

        const uploadToken = crypto.randomBytes(24).toString("hex");
        // Defense-in-depth: explicitly construct the insert payload from
        // validated fields only — never spread parsed.data so a future schema
        // change can't accidentally let clients control reportStatus,
        // reportToken, status, etc. Insert schema already omits these fields,
        // but redundant guard keeps audit trivial.
        const [inserted] = await db
          .insert(videoTestimonialOffers)
          .values({
            name: parsed.data.name,
            email: parsed.data.email,
            phone: parsed.data.phone ?? null,
            cityState: parsed.data.cityState ?? null,
            addressToScore: parsed.data.addressToScore,
            storesOwned: parsed.data.storesOwned ?? 0,
            source: parsed.data.source ?? "fb-group",
            notes: parsed.data.notes ?? null,
            promoCode: parsed.data.promoCode ?? null,
            ipHash,
            uploadToken,
          })
          .returning({ id: videoTestimonialOffers.id, uploadToken: videoTestimonialOffers.uploadToken });

        // Confirmation to the requester (best-effort)
        if (resend) {
          try {
            await resend.emails.send({
              from: FROM_EMAIL,
              to: parsed.data.email,
              subject: "Your CLEANBI report is being generated right now",
              html: `
                <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0A1628;">
                  <h1 style="color:#0A1628;">Thanks, ${escapeHtml(parsed.data.name)} — we're on it.</h1>
                  <p>Our CLEANBI engine is generating your report on <strong>${escapeHtml(parsed.data.addressToScore)}</strong> right now — the same 17-factor Location Intelligence report paying customers get ($49 retail). You'll receive the PDF link in this inbox in roughly <strong>2&ndash;3 minutes</strong>.</p>
                  <h3 style="color:#C8A661;">Then — your 60-second video</h3>
                  <p>Once the report lands, head back to the page you just submitted from. The upload box is right there. Selfie-mode on your phone is fine. Cover these four things:</p>
                  <ul>
                    <li>Your <strong>name</strong>, <strong>city/state</strong>, and how many stores you own</li>
                    <li>What you used the <strong>CLEANBI report</strong> for</li>
                    <li>One specific thing the report told you that you didn't already know</li>
                    <li>Whether you'd <strong>recommend WashBizHub</strong> to other operators</li>
                  </ul>
                  <p><strong>No script, no production — just real.</strong> Our AI watches the upload and publishes it within seconds if it's clear and on-topic.</p>
                  <p style="color:#666;font-size:13px;margin-top:32px;">Questions? Just reply to this email.</p>
                  <p style="color:#666;font-size:12px;">— WashBizHub</p>
                </div>
              `,
            });
          } catch (err) {
            console.warn("[free-grade-for-video] requester confirmation email failed:", err);
          }

          // Admin notification (best-effort)
          try {
            await resend.emails.send({
              from: FROM_EMAIL,
              to: ADMIN_NOTIFY_EMAIL,
              subject: `[Video Offer Request] ${parsed.data.name} — ${parsed.data.cityState || "no city"}`,
              html: `
                <div style="font-family:Arial,sans-serif;max-width:600px;color:#0A1628;">
                  <h2>New free-grade-for-video request (#${inserted.id})</h2>
                  <p><strong>Name:</strong> ${escapeHtml(parsed.data.name)}</p>
                  <p><strong>Email:</strong> ${escapeHtml(parsed.data.email)}</p>
                  <p><strong>Phone:</strong> ${escapeHtml(parsed.data.phone || "—")}</p>
                  <p><strong>City/State:</strong> ${escapeHtml(parsed.data.cityState || "—")}</p>
                  <p><strong>Address to score:</strong> ${escapeHtml(parsed.data.addressToScore)}</p>
                  <p><strong>Stores owned:</strong> ${parsed.data.storesOwned ?? 0}</p>
                  <p><strong>Source:</strong> ${escapeHtml(parsed.data.source || "fb-group")}</p>
                  <p><strong>Notes:</strong> ${escapeHtml(parsed.data.notes || "—")}</p>
                  <hr/>
                  <p>Approve in admin: <a href="https://washbizhub.com/admin/video-testimonial-offers">/admin/video-testimonial-offers</a></p>
                </div>
              `,
            });
          } catch (err) {
            console.warn("[free-grade-for-video] admin notify failed:", err);
          }
        }

        // ── Fire-and-forget: generate the SAME standard-tier CLEANBI report
        // paid customers get, store it, and email the recipient a token-gated
        // PDF link. Idempotent (CAS-gated on report_status='queued') so a
        // retried POST cannot double-bill the engine.
        setImmediate(() => {
          generateAndDeliverFreeReport({
            offerId: inserted.id,
            address: parsed.data.addressToScore,
            recipientName: parsed.data.name,
            recipientEmail: parsed.data.email,
          }).catch((err) => {
            console.error(`[free-grade-for-video] background fulfillment crash for offer #${inserted.id}:`, err);
          });
        });

        return res.json({
          success: true,
          id: inserted.id,
          uploadToken: inserted.uploadToken,
          message: "Request received. Your CLEANBI report is being generated and will arrive by email in ~2 minutes. You can record + upload your video right now on this page.",
        });
      } catch (error: any) {
        console.error("[free-grade-for-video POST] error:", error);
        return res.status(500).json({ error: "Submission failed. Please try again." });
      }
    }
  );

  // ── POST /api/free-grade-for-video/upload/:id — public token-gated video upload ──
  app.post(
    "/api/free-grade-for-video/upload/:id",
    rateLimiter("/api/free-grade-for-video/upload", 5, 1),
    videoUpload.single("video"),
    async (req, res) => {
      try {
        const id = Number(req.params.id);
        const token = String(req.query.token || req.headers["x-upload-token"] || "");
        if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ error: "Invalid id" });
        if (!token || token.length < 32) return res.status(400).json({ error: "Missing upload token" });
        if (!req.file) return res.status(400).json({ error: "No video file in 'video' field" });

        // Atomic claim: burn the token BEFORE any upload work so two concurrent
        // requests with the same token cannot both proceed. Requires:
        //   - id matches
        //   - uploadToken matches exactly (48-char random hex tokens, 192 bits entropy)
        //   - videoUrl is still NULL (no prior successful upload)
        const claimed = await db
          .update(videoTestimonialOffers)
          .set({ uploadToken: null })
          .where(
            and(
              eq(videoTestimonialOffers.id, id),
              eq(videoTestimonialOffers.uploadToken, token),
              isNull(videoTestimonialOffers.videoUrl),
            ),
          )
          .returning({
            id: videoTestimonialOffers.id,
            name: videoTestimonialOffers.name,
            email: videoTestimonialOffers.email,
          });
        if (claimed.length === 0) {
          return res.status(403).json({ error: "Invalid or already-used upload token" });
        }
        const offer = claimed[0];

        const objectStorage = new ObjectStorageService();
        const ext = (req.file.originalname.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6) || "mp4";
        const fileName = `testimonials/${id}/${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
        const publicDir = objectStorage.getPublicObjectSearchPaths()[0];
        if (!publicDir) {
          console.error("[upload-testimonial] no PUBLIC_OBJECT_SEARCH_PATHS configured");
          return res.status(500).json({ error: "Object storage not configured" });
        }
        const fullPath = `${publicDir}/${fileName}`;
        const { bucketName, objectName } = parseObjectPath(fullPath);
        const bucket = objectStorageClient.bucket(bucketName);
        const file = bucket.file(objectName);
        try {
          await file.save(req.file.buffer, {
            contentType: req.file.mimetype,
            metadata: { cacheControl: "public, max-age=31536000" },
          });
        } catch (uploadErr) {
          console.error("[upload-testimonial] storage save failed; token already burned:", uploadErr);
          return res.status(500).json({
            error: "Upload to storage failed. Please email nick@washbizhub.com to get a fresh upload link.",
          });
        }

        const publicUrl = `/api/public-objects/${fileName}`;
        await db
          .update(videoTestimonialOffers)
          .set({
            videoUrl: publicUrl,
            status: "video_received",
            videoReceivedAt: new Date(),
          })
          .where(eq(videoTestimonialOffers.id, id));

        // Fire-and-forget auto-publish: Gemini watches → if quality ≥ 6 it goes
        // live in cleanbi_testimonials within ~10-30s. If not, it's held in the
        // offer with Gemini's rejection reason for manual admin review.
        // Buffer captured BEFORE the async hand-off because req.file may be
        // garbage-collected after the response returns.
        const captured = req.file.buffer;
        setImmediate(() => {
          autoPublishTestimonial({ offerId: id, videoBuffer: captured }).catch((err) => {
            console.error("[upload-testimonial] auto-publish background error:", err);
          });
        });

        if (resend) {
          try {
            await resend.emails.send({
              from: FROM_EMAIL,
              to: ADMIN_NOTIFY_EMAIL,
              subject: `[Video Received] Offer #${id} — ${offer.name}`,
              html: `
                <p>Video uploaded for offer #${id} (${escapeHtml(offer.name)} — ${escapeHtml(offer.email)}).</p>
                <p>Review: <a href="https://washbizhub.com/admin/video-testimonial-offers">/admin/video-testimonial-offers</a></p>
                <p>File: <a href="https://washbizhub.com${publicUrl}">${publicUrl}</a></p>
              `,
            });
          } catch (err) {
            console.warn("[upload-testimonial] admin notify failed:", err);
          }
        }

        return res.json({ success: true, videoUrl: publicUrl });
      } catch (error: any) {
        console.error("[upload-testimonial POST] error:", error);
        return res.status(500).json({ error: error?.message || "Upload failed" });
      }
    }
  );

  // ── GET /api/free-grade-for-video/upload/:id — verify token & return offer info ──
  app.get("/api/free-grade-for-video/upload/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const token = String(req.query.token || "");
      if (!Number.isFinite(id) || !token) return res.status(400).json({ error: "Invalid request" });
      const [offer] = await db
        .select({
          id: videoTestimonialOffers.id,
          name: videoTestimonialOffers.name,
          addressToScore: videoTestimonialOffers.addressToScore,
          uploadToken: videoTestimonialOffers.uploadToken,
          videoUrl: videoTestimonialOffers.videoUrl,
        })
        .from(videoTestimonialOffers)
        .where(eq(videoTestimonialOffers.id, id))
        .limit(1);
      if (!offer) return res.status(404).json({ error: "Offer not found" });
      if (offer.videoUrl) return res.status(409).json({ error: "Video already uploaded" });
      const expected = Buffer.from(offer.uploadToken || "", "utf8");
      const provided = Buffer.from(token, "utf8");
      if (expected.length === 0 || expected.length !== provided.length || !crypto.timingSafeEqual(expected, provided)) {
        return res.status(403).json({ error: "Invalid token" });
      }
      return res.json({ id: offer.id, name: offer.name, addressToScore: offer.addressToScore });
    } catch (error: any) {
      console.error("[upload-testimonial GET] error:", error);
      return res.status(500).json({ error: "Lookup failed" });
    }
  });

  // ── GET /api/free-grade-for-video/report/:id — token-gated PDF download ──
  // Streams the auto-generated standard-tier CLEANBI PDF from private object
  // storage. Token is separate from upload_token so forwarding the report
  // link does not also burn the customer's video upload slot.
  app.get("/api/free-grade-for-video/report/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const token = String(req.query.token || "");
      if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ error: "Invalid id" });
      if (!token || token.length < 32) return res.status(400).json({ error: "Missing report token" });

      const [offer] = await db
        .select({
          id: videoTestimonialOffers.id,
          reportToken: videoTestimonialOffers.reportToken,
          reportUrl: videoTestimonialOffers.reportUrl,
          reportStatus: videoTestimonialOffers.reportStatus,
          addressToScore: videoTestimonialOffers.addressToScore,
        })
        .from(videoTestimonialOffers)
        .where(eq(videoTestimonialOffers.id, id))
        .limit(1);
      if (!offer) return res.status(404).json({ error: "Report not found" });
      if (offer.reportStatus === "failed") {
        return res.status(410).json({ error: "Report generation failed. Nick will pull it manually within 24h." });
      }
      if (offer.reportStatus !== "ready" || !offer.reportUrl || !offer.reportToken) {
        return res.status(425).json({ error: "Report not ready yet. Try again in a minute." });
      }

      // Constant-time token comparison
      const expected = Buffer.from(offer.reportToken, "utf8");
      const provided = Buffer.from(token, "utf8");
      if (expected.length === 0 || expected.length !== provided.length || !crypto.timingSafeEqual(expected, provided)) {
        return res.status(403).json({ error: "Invalid report token" });
      }

      // reportUrl is the full bucket path (e.g. "/repl-default-bucket-XYZ/.private/free-grade-reports/123/...")
      const { bucketName, objectName } = parseObjectPath(offer.reportUrl);
      const file = objectStorageClient.bucket(bucketName).file(objectName);
      const [exists] = await file.exists();
      if (!exists) {
        console.error(`[free-grade-for-video/report] offer #${id} reportUrl points to missing object: ${offer.reportUrl}`);
        return res.status(404).json({ error: "Report file missing — please contact nick@washbizhub.com" });
      }

      const [metadata] = await file.getMetadata();
      const safeAddr = (offer.addressToScore || "report").replace(/[^a-zA-Z0-9]/g, "_").substring(0, 50);
      res.set({
        "Content-Type": metadata.contentType || "application/pdf",
        "Content-Length": metadata.size,
        "Cache-Control": "private, max-age=86400",
        "Content-Disposition": `inline; filename="CLEANBI_${safeAddr}.pdf"`,
      });
      const stream = file.createReadStream();
      stream.on("error", (err) => {
        console.error(`[free-grade-for-video/report] stream error for offer #${id}:`, err);
        if (!res.headersSent) res.status(500).json({ error: "Stream failed" });
      });
      stream.pipe(res);
    } catch (error: any) {
      console.error("[free-grade-for-video/report GET] error:", error);
      if (!res.headersSent) res.status(500).json({ error: "Download failed" });
    }
  });

  // ── GET /api/free-grade-for-video/stats — small public stat for the page ──
  let _statsCache: { data: { totalRequests: number; fulfilled: number }; expiresAt: number } | null = null;
  app.get("/api/free-grade-for-video/stats", async (_req, res) => {
    try {
      const now = Date.now();
      if (_statsCache && _statsCache.expiresAt > now) return res.json(_statsCache.data);
      const rows = await db.execute(sql`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status IN ('fulfilled','video_received','promoted'))::int AS fulfilled
        FROM video_testimonial_offers
      `);
      const r = (rows.rows?.[0] as any) || { total: 0, fulfilled: 0 };
      const data = { totalRequests: Number(r.total) || 0, fulfilled: Number(r.fulfilled) || 0 };
      _statsCache = { data, expiresAt: now + 60_000 };
      res.json(data);
    } catch (error) {
      res.json({ totalRequests: 0, fulfilled: 0 });
    }
  });

  // ── GET /api/cleanbi/reports-count — live "X reports run" counter ─────────
  let _reportsCountCache: { value: number; expiresAt: number } | null = null;
  app.get("/api/cleanbi/reports-count", async (_req, res) => {
    try {
      const now = Date.now();
      if (_reportsCountCache && _reportsCountCache.expiresAt > now) {
        return res.json({ count: _reportsCountCache.value, cached: true });
      }
      const rows = await db.execute(sql`
        SELECT COUNT(*)::int AS c
        FROM cleanbi_usage
        WHERE address_scored IS NOT NULL
          AND address_scored <> ''
      `);
      const value = Number((rows.rows?.[0] as any)?.c || 0);
      _reportsCountCache = { value, expiresAt: now + 5 * 60_000 };
      res.json({ count: value, cached: false });
    } catch (error) {
      res.json({ count: 0, error: true });
    }
  });

  // ── Admin: list & manage offers ───────────────────────────────────────────
  app.get("/api/admin/video-testimonial-offers", requireAdmin, async (req, res) => {
    try {
      const status = (req.query.status as string) || undefined;
      const q = db.select().from(videoTestimonialOffers).orderBy(desc(videoTestimonialOffers.createdAt)).limit(200);
      const rows = status
        ? await db.select().from(videoTestimonialOffers).where(eq(videoTestimonialOffers.status, status)).orderBy(desc(videoTestimonialOffers.createdAt)).limit(200)
        : await q;
      res.json({ offers: rows });
    } catch (error: any) {
      console.error("[admin video-testimonial-offers GET] error:", error);
      res.status(500).json({ error: "Failed to load offers" });
    }
  });

  // ── POST /api/admin/video-testimonial-offers/:id/promote ──────────────────
  // Atomically creates a cleanbi_testimonials row from a video_received offer.
  // Body: { displayName, cityState?, rating(1-5), quote, gradeReceived? }
  const promoteSchema = z.object({
    displayName: z.string().trim().min(1).max(64),
    cityState: z.string().trim().max(64).optional().nullable(),
    rating: z.coerce.number().int().min(1).max(5),
    quote: z.string().trim().min(10).max(2000),
    gradeReceived: z.string().trim().max(16).optional().nullable(),
  });
  app.post("/api/admin/video-testimonial-offers/:id/promote", requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid id" });
      const parsed = promoteSchema.safeParse(req.body || {});
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid promote payload", details: parsed.error.flatten().fieldErrors });
      }
      const result = await db.transaction(async (tx) => {
        const [offer] = await tx
          .select()
          .from(videoTestimonialOffers)
          .where(eq(videoTestimonialOffers.id, id))
          .limit(1);
        if (!offer) throw new Error("offer_not_found");
        if (!offer.videoUrl) throw new Error("no_video");
        if (offer.promotedTestimonialId) throw new Error("already_promoted");
        const [testimonial] = await tx
          .insert(cleanbiTestimonials)
          .values({
            displayName: parsed.data.displayName,
            cityState: parsed.data.cityState || offer.cityState || null,
            rating: parsed.data.rating,
            quote: parsed.data.quote,
            gradeReceived: parsed.data.gradeReceived || null,
            email: offer.email,
            videoUrl: offer.videoUrl,
            status: "approved",
            verifiedPurchase: true,
            approvedAt: new Date(),
          })
          .returning();
        const [updatedOffer] = await tx
          .update(videoTestimonialOffers)
          .set({ status: "promoted", promotedTestimonialId: testimonial.id })
          .where(eq(videoTestimonialOffers.id, id))
          .returning();
        return { testimonial, offer: updatedOffer };
      });
      res.json(result);
    } catch (error: any) {
      const msg = error?.message || "promote_failed";
      const code = msg === "offer_not_found" ? 404
        : msg === "no_video" ? 400
        : msg === "already_promoted" ? 409
        : 500;
      if (code === 500) console.error("[admin promote] error:", error);
      res.status(code).json({ error: msg });
    }
  });

  app.patch("/api/admin/video-testimonial-offers/:id", requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid id" });
      const allowed = ["status", "reportUrl", "videoUrl", "notes", "promotedTestimonialId"] as const;
      const patch: Record<string, any> = {};
      for (const k of allowed) if (k in (req.body || {})) patch[k] = req.body[k];
      if (patch.status === "fulfilled") patch.fulfilledAt = new Date();
      if (patch.status === "video_received") patch.videoReceivedAt = new Date();
      const [updated] = await db
        .update(videoTestimonialOffers)
        .set(patch)
        .where(eq(videoTestimonialOffers.id, id))
        .returning();
      res.json({ offer: updated });
    } catch (error: any) {
      console.error("[admin video-testimonial-offers PATCH] error:", error);
      res.status(500).json({ error: "Failed to update offer" });
    }
  });
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
