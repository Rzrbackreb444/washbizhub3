import { getErrorMessage } from "../utils/errors";
import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, requireAdmin } from "../services/unified-auth";
import { requireTier } from "../middleware/tier-enforcement";
import { notifyNewSubscription } from "../notifications";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { z } from "zod";
import { db } from "../db";
import { eq, desc, and, sql } from "drizzle-orm";
import { partialLeadSaves, newsletterSubscribers, insertNewsletterCampaignSchema, leads } from "@shared/schema";
import { readClientIdFromRequest } from "./homepage-analytics";
import { objectStorageClient } from "../objectStorage";
import Stripe from "stripe";
import multer from "multer";

/**
 * Idempotent upsert into the `leads` table for attribution purposes.
 * The /admin/homepage-analytics anonymous conversion query joins on
 * `leads`, so newsletter-style lead-capture endpoints (which previously
 * only wrote to email_subscribers) need to drop a row here too — and
 * stamp it with the visitor's wbh_cid client_id so the click → lead
 * sequence can be credited even when no email cookie was present.
 *
 * Preserves a previously-stored client_id when present (only fills in
 * when missing) so we never overwrite a richer match with a weaker one.
 */
export async function upsertLeadForAttribution(args: {
  email: string;
  source: string;
  clientId: string | null | undefined;
  name?: string | null;
  phone?: string | null;
}): Promise<void> {
  const email = args.email.trim().toLowerCase();
  if (!email) return;
  const clientId = args.clientId || null;
  const existing = await db.select().from(leads).where(eq(leads.email, email)).limit(1);
  if (existing.length === 0) {
    await db.insert(leads).values({
      // `name` is NOT NULL in the schema. Most newsletter-style captures
      // don't collect a name; fall back to the email so we always have a
      // displayable label without inventing PII.
      name: args.name?.trim() || email,
      email,
      phone: args.phone?.trim() || undefined,
      source: args.source,
      clientId: clientId || undefined,
      lastActivityAt: new Date(),
    });
    return;
  }
  const row = existing[0];
  // Only update if we have something new to add — avoids needless writes.
  const newClientId = row.clientId || clientId || undefined;
  const newPhone = row.phone || args.phone?.trim() || undefined;
  await db.update(leads)
    .set({
      lastActivityAt: new Date(),
      clientId: newClientId,
      phone: newPhone,
    })
    .where(eq(leads.email, email));
}

const multerImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, GIF, WebP) are allowed'));
    }
  }
});

async function getCurrentUser(req: any): Promise<{ userId: string; user: any; isAdmin: boolean } | null> {
  if (!req.user) {
    return null;
  }
  const userSub = (req.user as any)?.claims?.sub || req.user?.sub;
  if (!userSub) {
    return null;
  }
  const userId = req.user?.sub || (req.user as any)?.claims?.sub;
  const user = await storage.getUser(userId);
  if (!user) {
    return null;
  }
  return {
    userId,
    user,
    isAdmin: user.isAdmin || false,
  };
}

const router = Router();

// ==================== NEWSLETTER ====================
  
// POST /api/newsletter/subscribe - Subscribe to newsletter
router.post("/newsletter/subscribe", rateLimitMiddleware(5, 60000, "newsletter"), async (req, res) => {
    try {
      const subscribeSchema = z.object({
        email: z.string().email("Valid email is required"),
        firstName: z.string().max(200).optional(),
        source: z.string().max(100).optional(),
        clientId: z.string().max(64).optional(),
      });
      const parsed = subscribeSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      const { email, firstName, source } = parsed.data;

      // Check if already subscribed
      const existing = await storage.getEmailSubscriber(email);
      if (existing) {
        return res.json({ message: "Already subscribed", subscriber: existing });
      }

      const subscriber = await storage.createEmailSubscriber({
        email,
        firstName: firstName || null,
        source: source || 'website',
        status: 'active',
        clientId: req.body?.clientId || readClientIdFromRequest(req) || undefined,
      });

      // 🚨 INSTANT NOTIFICATION: SMS + Email to admin (Nick)
      notifyNewSubscription({
        email,
        firstName: firstName || undefined,
        source: source || 'website',
      }).catch(err => {
        console.error('Failed to send notification:', err);
        // Don't block the response if notification fails
      });

      res.json({ message: "Successfully subscribed", subscriber });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

router.post("/lead-capture", rateLimitMiddleware(10, 60000, "lead-capture"), async (req, res) => {
    try {
      const leadCaptureSchema = z.object({
        email: z.string().email("Valid email is required"),
        address: z.string().max(500).optional(),
        // Optional source override — lets path-aware capture surfaces (e.g. the
        // acquisition-memo exit-intent variant) route subscribers to the
        // correct drip track instead of being lumped into cleanbi_lead_gate.
        // Whitelist enforced below before write.
        source: z.string().max(64).optional(),
        sourceUrl: z.string().max(500).optional(),
        // Accepted for forward-compat: lets callers forward the wbh_cid
        // anonymous client id so any future leads-row insert here can
        // persist it. The 24h click back-fill below already reads the
        // cookie server-side, so this is opportunistic.
        clientId: z.string().max(64).optional(),
      });
      const parsed = leadCaptureSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      const { email, address, source: rawSource, sourceUrl: rawSourceUrl } = parsed.data;

      // Whitelist of sources that may be passed by the client. Anything else
      // falls back to the historical default so callers can't enroll users in
      // arbitrary tracks (e.g. pro_trial) by spoofing the field.
      const ALLOWED_SOURCES = new Set([
        "cleanbi_lead_gate",
        "acquisition_memo_verdict",
        "acquisition_memo_preview",
        "exit_intent_cheat_sheet",
      ]);
      const safeSource = rawSource && ALLOWED_SOURCES.has(rawSource) ? rawSource : "cleanbi_lead_gate";

      const normalizedEmail = email.trim().toLowerCase();
      const enrollSourceUrl = rawSourceUrl && rawSourceUrl.startsWith("/")
        ? rawSourceUrl
        : address ? `/cleanbi-explorer?address=${encodeURIComponent(address)}` : "/";
      const existing = await storage.getEmailSubscriber(normalizedEmail);

      if (!existing) {
        await storage.createEmailSubscriber({
          email: normalizedEmail,
          source: safeSource,
          sourceUrl: enrollSourceUrl,
          status: "active",
          primaryIndustry: "laundromat",
          industries: JSON.stringify(["laundromat"]),
          language: "en",
          frequency: "weekly",
          emailFormat: "html",
          clientId: req.body?.clientId || readClientIdFromRequest(req) || undefined,
        });

        notifyNewSubscription({
          email: normalizedEmail,
          source: safeSource,
        }).catch(() => {});
      }

      // Back-fill any anonymous homepage tool-card clicks made by the same
      // visitor in the last 24h with this email so /admin/homepage-analytics
      // can attribute the click → lead sequence. Fire-and-forget.
      void import("./homepage-analytics").then(({ backfillHomepageClicksForLeadEmail }) =>
        backfillHomepageClicksForLeadEmail(req, normalizedEmail),
      ).catch(() => {});

      // Upsert into the `leads` table so the homepage-analytics anonymous
      // conversion query (which joins on `leads`) can credit this lead.
      // We need a row with `client_id` set (and/or email) for the EXISTS
      // branches to fire. Best-effort, never blocks the response.
      const visitorClientId = parsed.data.clientId || readClientIdFromRequest(req);
      void upsertLeadForAttribution({
        email: normalizedEmail,
        source: safeSource,
        clientId: visitorClientId,
      }).catch((err) => {
        console.warn("[Lead Capture] leads upsert failed:", (err as Error)?.message);
      });

      // ALWAYS enroll/touch — even for emails we've seen before. enrollLeadInDrip
      // is idempotent: it leaves in-flight drips alone and only re-enrolls
      // completed/never-enrolled subscribers. This recovers known emails who
      // opted in again from a higher-intent surface (e.g. memo verdict) by
      // re-attributing them to the correct source-mapped track.
      const { enrollLeadInDrip } = await import("../welcome-drip");
      enrollLeadInDrip(normalizedEmail, safeSource, enrollSourceUrl).catch(err =>
        console.error("[Lead Capture] Failed to enroll lead in drip:", err)
      );

      // Cheat-sheet exit-intent: deliver the lead magnet immediately by email.
      // Fire-and-forget — sendEmail has its own 24h dedupe window so re-submits
      // from the same address won't double-fire.
      if (safeSource === "exit_intent_cheat_sheet") {
        void import("../email/error-code-cheat-sheet").then(({ sendErrorCodeCheatSheetEmail }) =>
          sendErrorCodeCheatSheetEmail({ to: normalizedEmail }),
        ).catch((err) => {
          console.error("[Lead Capture] cheat sheet email failed:", (err as Error)?.message);
        });
      }

      res.json({ success: true, existing: !!existing });
    } catch (error: unknown) {
      console.error("[Lead Capture] Error:", getErrorMessage(error));
      res.status(500).json({ error: "Failed to capture lead" });
    }
  });

// GET /api/newsletter/subscribers - Get all subscribers (admin only)
router.get("/newsletter/subscribers", requireAdmin, async (req, res) => {
    try {
      const status = req.query.status as string | undefined;
      const filters = status ? { status } : undefined;
      const subscribers = await storage.getEmailSubscribers(filters);
      res.json(subscribers);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/newsletter/unsubscribe - Unsubscribe from newsletter
router.post("/newsletter/unsubscribe", rateLimitMiddleware(10, 60000, "newsletteremail-3"), async (req, res) => {
    try {
      const unsubSchema = z.object({ email: z.string().email("Valid email is required") });
      const parsed = unsubSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      const { email } = parsed.data;

      await storage.unsubscribeEmail(email);
      res.json({ message: "Successfully unsubscribed" });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// GET /api/newsletter/unsubscribe - One-click unsubscribe from email links (CAN-SPAM compliant)
router.get("/newsletter/unsubscribe", async (req, res) => {
    try {
      const { email } = req.query as { email?: string };
      if (!email) {
        return res.redirect('/?unsubscribe=missing');
      }
      const decoded = decodeURIComponent(email);
      await storage.unsubscribeEmail(decoded);
      res.redirect(`/unsubscribe?email=${encodeURIComponent(decoded)}&success=true`);
    } catch (error: unknown) {
      res.redirect('/unsubscribe?error=true');
    }
  });

// POST /api/contact - Contact Form Submission
router.post("/contact", rateLimitMiddleware(5, 60000, "contact"), async (req, res) => {
    try {
      const contactSchema = z.object({
        name: z.string().min(1, "Name is required").max(200),
        email: z.string().email("Valid email is required"),
        subject: z.string().max(500).optional(),
        message: z.string().min(1, "Message is required").max(5000),
        clientId: z.string().max(64).optional(),
      });
      const parsed = contactSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      const { name, email, subject, message } = parsed.data;

      // Import notification function
      const { notifyContactForm } = await import('../notifications');
      
      // Send SMS + Email notification to admin
      await notifyContactForm({
        name,
        email,
        subject: subject || undefined,
        message,
      });

      // Also subscribe to newsletter if not already subscribed
      const existing = await storage.getEmailSubscriber(email);
      if (!existing) {
        await storage.createEmailSubscriber({
          email,
          firstName: name.split(' ')[0] || null,
          source: 'contact_form',
          status: 'active',
          clientId: req.body?.clientId || readClientIdFromRequest(req) || undefined,
        });
      }

      res.json({ success: true, message: "Message sent successfully" });
    } catch (error: unknown) {
      console.error('Contact form error:', error);
      res.status(500).json({ error: "Failed to send message. Please try again." });
    }
  });

// GET /api/test/cart-abandonment - Preview cart-abandonment email HTML in browser.
// Dev/admin-only design tool. In production, requires admin auth so we don't
// leak the rendered template (and to keep the surface aligned with our
// admin-route convention).
router.get("/test/cart-abandonment", async (req, res) => {
  try {
    if (process.env.NODE_ENV === "production") {
      const session = req.user as any;
      const userId = session?.claims?.sub || session?.sub;
      const user = userId ? await storage.getUser(userId) : null;
      if (!user?.isAdmin) {
        return res.status(404).send("Not found");
      }
    }
    const { renderCartAbandonmentEmail } = await import("../email/cart-abandonment");
    const productName = (req.query.product as string) || "Acquisition Memo";
    const priceLabel = (req.query.price as string) || "$99";
    const checkoutUrl =
      (req.query.checkoutUrl as string) ||
      "https://checkout.stripe.com/c/pay/cs_test_preview_session";
    const { html } = renderCartAbandonmentEmail({
      to: "preview@washbizhub.com",
      productName,
      priceLabel,
      checkoutUrl,
    });
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.send(html);
  } catch (error: unknown) {
    console.error("[Cart Abandonment Preview] Error:", getErrorMessage(error));
    res.status(500).send("Failed to render preview");
  }
});

// POST /api/leads - CLEANBI Demo Lead Capture
router.post("/leads", rateLimitMiddleware(10, 60000, "leads"), async (req, res) => {
    try {
      const leadsSchema = z.object({
        email: z.string().email("Valid email is required"),
        name: z.string().max(200).optional(),
        phone: z.string().max(30).optional(),
        address: z.string().max(500).optional(),
        source: z.string().max(100).optional(),
        action: z.string().max(100).optional(),
        score: z.union([z.string(), z.number()]).optional(),
        projectedRevenue: z.union([z.string(), z.number()]).optional(),
        data: z.record(z.any()).optional(),
        // Anonymous wbh_cid client id. Forwarded from the client cookie
        // so an anonymous click → leads-form sequence can be attributed
        // even when no email cookie was set yet.
        clientId: z.string().max(64).optional(),
      });
      const parsed = leadsSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      const { email, name, phone, address, source, action, score, projectedRevenue, data } = parsed.data;

      // Persist to the leads table (with the visitor's wbh_cid if any) so
      // the homepage-analytics anonymous conversion query can credit this
      // submission. Best-effort, never blocks the response.
      const visitorClientId = parsed.data.clientId || readClientIdFromRequest(req);
      void upsertLeadForAttribution({
        email,
        source: source || "cleanbi_demo",
        clientId: visitorClientId,
        name,
        phone,
      }).catch((err) => {
        console.warn("[Leads] upsert failed:", (err as Error)?.message);
      });

      // Also subscribe to newsletter
      const existing = await storage.getEmailSubscriber(email);
      if (!existing) {
        await storage.createEmailSubscriber({
          email,
          firstName: name?.split(' ')[0] || null,
          source: source || 'cleanbi_demo',
          status: 'active',
          clientId: req.body?.clientId || readClientIdFromRequest(req) || undefined,
        });
      }

      // Handle funding matcher leads specially
      if (source === 'funding-matcher' && data) {
        // Notify admin of funding lead
        notifyNewSubscription({
          email,
          source: `FUNDING LEAD - ${name} - $${data.loanAmount} - ${data.loanPurpose} - Credit: ${data.creditScore}`,
        }).catch(err => console.error('Funding lead notification failed:', err));

        
        // Sync to Google Sheets (async, don't block response)
        (async () => {
          try {
            const { appendFundingLead } = await import('../lib/google-sheets');
            await appendFundingLead({
              timestamp: new Date().toISOString(),
              name: name || '',
              email,
              phone: phone || '',
              loanAmount: data.loanAmount || '',
              loanPurpose: data.loanPurpose || '',
              creditScore: data.creditScore || '',
              creditScoreNumeric: data.creditScoreNumeric,
              timeInBusiness: data.timeInBusiness || '',
              annualRevenue: data.annualRevenue || '',
              urgency: data.urgency || '',
              topMatches: '',
              matchScores: '',
              source: 'funding-matcher'
            });
          } catch (sheetsError) {
            console.error('Google Sheets sync failed:', sheetsError);
          }
        })();
      } else {
        // Standard CLEANBI lead notification
        notifyNewSubscription({
          email,
          source: `CLEANBI Demo - ${action} - Score: ${score} - ${projectedRevenue} - Address: ${address}`,
        }).catch(err => console.error('Lead notification failed:', err));

      }
      
      res.json({ success: true, message: "Lead captured successfully" });
    } catch (error: unknown) {
      console.error('Lead capture error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/leads/equipment-quote - AAdvantage Equipment Quote Request
router.post("/leads/equipment-quote", rateLimitMiddleware(5, 60000, "equipment-quote"), async (req, res) => {
    try {
      // Validate request body with Zod schema
      const equipmentQuoteSchema = z.object({
        name: z.string().min(2, "Name must be at least 2 characters"),
        email: z.string().email("Valid email is required"),
        phone: z.string().optional(),
        businessName: z.string().optional(),
        state: z.string().optional(),
        projectType: z.string().optional(),
        equipmentNeeds: z.string().optional(),
        message: z.string().optional(),
        source: z.enum(['aadvantage', 'blue-whale']).optional(),
        clientId: z.string().max(64).optional(),
      });
      
      const validationResult = equipmentQuoteSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: "Validation failed", 
          details: validationResult.error.flatten().fieldErrors 
        });
      }
      
      const { name, email, phone, businessName, state, projectType, equipmentNeeds, message, source } = validationResult.data;
      const isBlueWhale = source === 'blue-whale';
      const subscriberSource = isBlueWhale ? 'blue_whale_equipment_quote' : 'aadvantage_equipment_quote';
      const emailSubject = isBlueWhale
        ? `Equipment - Nick Kremers`
        : `New Equipment Quote Request - ${projectType || 'General'} - ${state || 'Unknown State'}`;
      const recipients = isBlueWhale
        ? ["larry@washbizhub.com", "nick@washbizhub.com"]
        : "consult@washbizhub.com";
      const headerLabel = isBlueWhale ? 'Blue Whale USA Equipment Inquiry' : 'AAdvantage Dexter Equipment Inquiry';

      // Subscribe to newsletter
      const existing = await storage.getEmailSubscriber(email);
      if (!existing) {
        await storage.createEmailSubscriber({
          email,
          firstName: name.split(' ')[0] || null,
          source: subscriberSource,
          status: 'active',
          clientId: req.body?.clientId || readClientIdFromRequest(req) || undefined,
        });
      }

      // Send notification email to consult@washbizhub.com
      const { Resend } = await import("resend");
      const resend = new Resend(process.env.RESEND_API_KEY);
      
      await resend.emails.send({
        from: "WashBizHub <notifications@washbizhub.com>",
        to: recipients,
        replyTo: email,
        subject: emailSubject,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #0A1628 0%, #1a2744 100%); padding: 20px; border-radius: 8px 8px 0 0;">
              <h1 style="color: #C8A661; margin: 0; font-size: 24px;">${isBlueWhale ? 'New Blue Whale USA Quote Request' : 'New Equipment Quote Request'}</h1>
              <p style="color: #ffffff; margin: 5px 0 0 0; opacity: 0.8;">${headerLabel}</p>
            </div>
            <div style="background: #f8f9fa; padding: 25px; border: 1px solid #e9ecef;">
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057; width: 120px;">Name:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${name}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Email:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6;"><a href="mailto:${email}" style="color: #0066cc;">${email}</a></td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Phone:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6;"><a href="tel:${phone}" style="color: #0066cc;">${phone || 'Not provided'}</a></td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">State:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${state || 'Not specified'}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Business:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${businessName || 'Not specified'}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Project Type:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${projectType || 'Not specified'}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Equipment Needs:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${equipmentNeeds || 'Not specified'}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; font-weight: bold; color: #495057; vertical-align: top;">Message:</td>
                  <td style="padding: 10px 0; color: #212529;">${message || 'No additional message'}</td>
                </tr>
              </table>
            </div>
            <div style="background: #0A1628; padding: 15px; border-radius: 0 0 8px 8px; text-align: center;">
              <p style="color: #C8A661; margin: 0; font-size: 12px;">WashBizHub - The #1 Laundromat Resource Platform</p>
            </div>
          </div>
        `
      });

      // Also send SMS notification to owner
      const ownerPhone = "4792769325";
      const smsMessage = `NEW EQUIPMENT QUOTE: ${name} | ${state || 'Unknown'} | ${projectType || 'General'} | ${email}`;
      
      // Log the lead

      res.json({ success: true, message: "Quote request submitted successfully" });
    } catch (error: unknown) {
      console.error('Equipment quote error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/funding-wizard/notify - Email consult@washbizhub.com with funding wizard results
router.post("/funding-wizard/notify", rateLimitMiddleware(10, 60000, "newsletteremail-7"), async (req, res) => {
    try {
      const schema = z.object({
        applicant: z.object({
          name: z.string(),
          email: z.string().email(),
          phone: z.string().optional(),
        }),
        profile: z.object({
          fundingType: z.array(z.string()),
          fundingAmount: z.number(),
          businessStage: z.string(),
          annualRevenue: z.string(),
          creditScore: z.string(),
          state: z.string(),
          timeline: z.string(),
        }),
        matchedPartners: z.array(z.object({
          name: z.string(),
          type: z.string(),
          matchScore: z.number(),
        })),
      });

      const data = schema.parse(req.body);
      const { applicant, profile, matchedPartners } = data;

      const partnerRows = matchedPartners.map(p =>
        `<tr>
          <td style="padding: 8px; border-bottom: 1px solid #dee2e6; color: #212529;">${p.name}</td>
          <td style="padding: 8px; border-bottom: 1px solid #dee2e6; color: #495057;">${p.type}</td>
          <td style="padding: 8px; border-bottom: 1px solid #dee2e6; color: #212529; font-weight: bold;">${p.matchScore}%</td>
        </tr>`
      ).join('');

      const fundingTypes = profile.fundingType.join(', ') || 'Not specified';
      const fundingAmountFormatted = profile.fundingAmount ? `$${profile.fundingAmount.toLocaleString()}` : 'Not specified';

      const { Resend } = await import("resend");
      const resend = new Resend(process.env.RESEND_API_KEY);

      await resend.emails.send({
        from: "WashBizHub <notifications@washbizhub.com>",
        to: "consult@washbizhub.com",
        replyTo: applicant.email,
        subject: `Funding Wizard Match - ${applicant.name} - ${profile.state} - ${fundingAmountFormatted}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #0A1628 0%, #1a2744 100%); padding: 20px; border-radius: 8px 8px 0 0;">
              <h1 style="color: #C8A661; margin: 0; font-size: 24px;">Funding Wizard Match</h1>
              <p style="color: #ffffff; margin: 5px 0 0 0; opacity: 0.8;">New applicant matched with ${matchedPartners.length} funding partners</p>
            </div>
            <div style="background: #f8f9fa; padding: 25px; border: 1px solid #e9ecef;">
              <h3 style="color: #0A1628; margin-top: 0;">Applicant Info</h3>
              <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057; width: 140px;">Name:</td><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${applicant.name}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Email:</td><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;"><a href="mailto:${applicant.email}" style="color: #0066cc;">${applicant.email}</a></td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Phone:</td><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;"><a href="tel:${applicant.phone}" style="color: #0066cc;">${applicant.phone || 'Not provided'}</a></td></tr>
              </table>
              <h3 style="color: #0A1628;">Funding Profile</h3>
              <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057; width: 140px;">Funding Type:</td><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${fundingTypes}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Amount:</td><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${fundingAmountFormatted}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Business Stage:</td><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${profile.businessStage}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Annual Revenue:</td><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${profile.annualRevenue}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Credit Score:</td><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${profile.creditScore}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">State:</td><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${profile.state}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Timeline:</td><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${profile.timeline}</td></tr>
              </table>
              <h3 style="color: #0A1628;">Matched Partners (${matchedPartners.length})</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr style="background: #0A1628;">
                  <th style="padding: 10px; color: #C8A661; text-align: left;">Partner</th>
                  <th style="padding: 10px; color: #C8A661; text-align: left;">Type</th>
                  <th style="padding: 10px; color: #C8A661; text-align: left;">Match</th>
                </tr>
                ${partnerRows}
              </table>
            </div>
            <div style="background: #0A1628; padding: 15px; border-radius: 0 0 8px 8px; text-align: center;">
              <p style="color: #C8A661; margin: 0; font-size: 12px;">WashBizHub Funding Wizard - Automated Match Notification</p>
            </div>
          </div>
        `
      });

      
      // Subscribe to newsletter
      const existing = await storage.getEmailSubscriber(applicant.email);
      if (!existing) {
        await storage.createEmailSubscriber({
          email: applicant.email,
          firstName: applicant.name.split(' ')[0] || null,
          source: 'funding_wizard',
          status: 'active',
          clientId: req.body?.clientId || readClientIdFromRequest(req) || undefined,
        });
      }

      res.json({ success: true });
    } catch (error: unknown) {
      console.error('[FUNDING WIZARD] Notification error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/equipment-inquiry - Equipment Configurator Quote Form
router.post("/equipment-inquiry", rateLimitMiddleware(10, 60000, "newsletteremail-8"), async (req, res) => {
    try {
      const schema = z.object({
        name: z.string().min(2),
        email: z.string().email(),
        phone: z.string().min(7),
        state: z.string().optional(),
        message: z.string().optional(),
        brand: z.string(),
        projectType: z.string(),
        squareFootage: z.string(),
        storeName: z.string().optional(),
        equipmentList: z.string(),
        clientId: z.string().max(64).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten().fieldErrors });
      }
      const data = parsed.data;

      const existing = await storage.getEmailSubscriber(data.email);
      if (!existing) {
        await storage.createEmailSubscriber({
          email: data.email,
          firstName: data.name.split(' ')[0] || null,
          source: 'equipment_configurator',
          status: 'active',
          clientId: data.clientId || readClientIdFromRequest(req) || undefined,
        });
      }

      try {
        const { Resend } = await import("resend");
        const resend = new Resend(process.env.RESEND_API_KEY);
        await resend.emails.send({
          from: "WashBizHub Equipment <noreply@washbizhub.com>",
          to: "info@washbizhub.com",
          replyTo: data.email,
          subject: `Equipment Configurator Quote: ${data.name} — ${data.brand} ${data.projectType} — ${data.state || 'Unknown State'}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: #09152B; padding: 20px; border-radius: 8px 8px 0 0;">
                <h1 style="color: #fff; margin: 0; font-size: 22px;">Equipment Configurator Quote</h1>
                <p style="color: #aaa; margin: 5px 0 0 0; font-size: 14px;">via WashBizHub &rarr; AAdvantage Laundry Systems</p>
              </div>
              <div style="padding: 20px; background: #fff;">
                <table style="width: 100%; border-collapse: collapse;">
                  <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; font-weight: bold; color: #555;">Name:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${data.name}</td></tr>
                  <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; font-weight: bold; color: #555;">Email:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><a href="mailto:${data.email}">${data.email}</a></td></tr>
                  <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; font-weight: bold; color: #555;">Phone:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${data.phone}</td></tr>
                  <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; font-weight: bold; color: #555;">State:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${data.state || 'Not specified'}</td></tr>
                  <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; font-weight: bold; color: #555;">Brand:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>${data.brand}</strong></td></tr>
                  <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; font-weight: bold; color: #555;">Project:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${data.projectType}</td></tr>
                  <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; font-weight: bold; color: #555;">Store:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${data.storeName || 'Not named'} — ${data.squareFootage}</td></tr>
                  <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; font-weight: bold; color: #555; vertical-align: top;">Message:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${data.message || 'None'}</td></tr>
                </table>
                <div style="margin-top: 20px; padding: 15px; background: #f8f9fa; border-radius: 6px; border-left: 4px solid #184788;">
                  <h3 style="margin: 0 0 10px 0; color: #184788; font-size: 15px;">Equipment Configuration</h3>
                  <pre style="white-space: pre-wrap; font-size: 13px; color: #333; margin: 0; font-family: monospace;">${data.equipmentList}</pre>
                </div>
              </div>
              <div style="background: #09152B; padding: 12px; border-radius: 0 0 8px 8px; text-align: center;">
                <p style="color: #888; margin: 0; font-size: 11px;">WashBizHub Equipment Configurator — Route to AAdvantage Laundry Systems regional distributor</p>
              </div>
            </div>
          `,
        });
      } catch (emailErr) {
        console.error("[EQUIPMENT-INQUIRY] Email failed:", emailErr);
      }

      res.json({ success: true });
    } catch (error: unknown) {
      console.error('Equipment inquiry error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/leads/get-started - Get Into The Business Consultation Request
router.post("/leads/get-started", rateLimitMiddleware(5, 60000, "get-started"), async (req, res) => {
    try {
      const getStartedSchema = z.object({
        firstName: z.string().min(2, "First name required"),
        lastName: z.string().optional(),
        email: z.string().email("Valid email is required"),
        phone: z.string().optional(),
        state: z.string().optional(),
        experienceLevel: z.string().optional(),
        investmentRange: z.string().optional(),
        timeline: z.string().optional(),
        goals: z.string().optional(),
        questions: z.string().optional(),
        clientId: z.string().max(64).optional(),
      });
      
      const validationResult = getStartedSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: "Validation failed", 
          details: validationResult.error.flatten().fieldErrors 
        });
      }
      
      const data = validationResult.data;
      const fullName = `${data.firstName}${data.lastName ? ' ' + data.lastName : ''}`;

      // Subscribe to newsletter
      const existing = await storage.getEmailSubscriber(data.email);
      if (!existing) {
        await storage.createEmailSubscriber({
          email: data.email,
          firstName: data.firstName || null,
          source: 'get_started_consultation',
          status: 'active',
          clientId: data.clientId || readClientIdFromRequest(req) || undefined,
        });
      }

      // Send notification email to consult@washbizhub.com
      const { Resend } = await import("resend");
      const resend = new Resend(process.env.RESEND_API_KEY);
      
      await resend.emails.send({
        from: "WashBizHub <notifications@washbizhub.com>",
        to: "consult@washbizhub.com",
        replyTo: data.email,
        subject: `NEW PROSPECT: ${fullName} - ${data.experienceLevel || 'Unknown Level'} - ${data.investmentRange || 'Budget TBD'}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #0A1628 0%, #1a2744 100%); padding: 20px; border-radius: 8px 8px 0 0;">
              <h1 style="color: #C8A661; margin: 0; font-size: 24px;">🎯 New Laundromat Prospect</h1>
              <p style="color: #ffffff; margin: 5px 0 0 0; opacity: 0.8;">Get Into The Business Consultation Request</p>
            </div>
            <div style="background: #f8f9fa; padding: 25px; border: 1px solid #e9ecef;">
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057; width: 140px;">Name:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${fullName}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Email:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6;"><a href="mailto:${data.email}" style="color: #0066cc;">${data.email}</a></td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Phone:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6;"><a href="tel:${data.phone}" style="color: #0066cc;">${data.phone || 'Not provided'}</a></td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">State/Region:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${data.state || 'Not specified'}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Experience Level:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; color: #212529; font-weight: bold;">${data.experienceLevel || 'Not specified'}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Investment Budget:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; color: #212529; font-weight: bold;">${data.investmentRange || 'Not specified'}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Timeline:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${data.timeline || 'Not specified'}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057; vertical-align: top;">Goals:</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid #dee2e6; color: #212529;">${data.goals || 'Not provided'}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; font-weight: bold; color: #495057; vertical-align: top;">Questions:</td>
                  <td style="padding: 10px 0; color: #212529;">${data.questions || 'No questions submitted'}</td>
                </tr>
              </table>
            </div>
            <div style="background: #0A1628; padding: 15px; border-radius: 0 0 8px 8px; text-align: center;">
              <p style="color: #C8A661; margin: 0; font-size: 12px;">WashBizHub - The #1 Laundromat Resource Platform</p>
            </div>
          </div>
        `
      });

      // Log the lead

      res.json({ success: true, message: "Consultation request submitted successfully" });
    } catch (error: unknown) {
      console.error('Get started lead error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/lead-qualifier/submit - Universal Lead Qualifier Form Submission
router.post("/lead-qualifier/submit", rateLimitMiddleware(10, 60000, "lead-qualifier"), async (req, res) => {
    try {
      const leadSchema = z.object({
        mainNeed: z.string().min(1, "Main need is required"),
        name: z.string().min(2, "Name is required"),
        email: z.string().email("Valid email is required"),
        phone: z.string().optional(),
        fbProfile: z.string().optional(),
        stage: z.string().optional(),
        timeline: z.string().optional(),
        howHeard: z.string().optional(),
        additionalNotes: z.string().optional(),
        consent: z.boolean(),
        // Funding fields
        fundingType: z.string().optional(),
        fundingAmount: z.string().optional(),
        creditRange: z.string().optional(),
        fundingDetails: z.string().optional(),
        // Equipment fields
        equipmentBrands: z.array(z.string()).optional(),
        equipmentNewOrUpgrade: z.string().optional(),
        equipmentBudget: z.string().optional(),
        equipmentScope: z.string().optional(),
        // Location fields
        locationCityStateZip: z.string().optional(),
        locationConcerns: z.array(z.string()).optional(),
        locationOtherConcern: z.string().optional(),
        // Buying/Selling fields
        buyingSelling: z.string().optional(),
        buyingSellingDetails: z.string().optional(),
        // Other fields
        consultingTopic: z.string().optional(),
        vendorType: z.string().optional(),
        aiToolInterest: z.string().optional(),
        calculatorType: z.string().optional(),
        otherDescription: z.string().optional(),
        // Source tracking
        source: z.string().optional(),
        blogSlug: z.string().optional(),
        // Resume token (if submitted from a resumed session)
        resumeToken: z.string().nullable().optional(),
        clientId: z.string().max(64).optional(),
      });
      
      const validationResult = leadSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: "Validation failed", 
          details: validationResult.error.flatten().fieldErrors 
        });
      }
      
      const data = validationResult.data;
      
      // Determine if this should redirect to a tool or capture as lead
      const redirectNeeds = ['ai-tools', 'calculators'];
      const shouldRedirect = redirectNeeds.includes(data.mainNeed);
      
      // Map mainNeed to readable label
      const needLabels: Record<string, string> = {
        'funding': '💰 Funding / Financing',
        'equipment': '⚙️ Equipment Purchase / Retool',
        'location': '📍 Location / Site Analysis',
        'buying-selling': '🏢 Buying or Selling',
        'consulting': '👥 Consulting / Expert Advice',
        'vendor': '🤝 Vendor / Partner Connections',
        'ai-tools': '🤖 AI Tools / Diagnostics',
        'calculators': '📊 Calculators / Projections',
        'other': '💬 Other',
      };

      // Subscribe to newsletter
      const existing = await storage.getEmailSubscriber(data.email);
      if (!existing) {
        await storage.createEmailSubscriber({
          email: data.email,
          firstName: data.name.split(' ')[0] || null,
          source: `lead_qualifier_${data.mainNeed}`,
          status: 'active',
          clientId: data.clientId || readClientIdFromRequest(req) || undefined,
        });
      }

      // Build details section based on mainNeed
      let detailsHtml = '';
      
      if (data.mainNeed === 'funding') {
        detailsHtml = `
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Funding Type:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.fundingType || 'Not specified'}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Amount Needed:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #28a745;">${data.fundingAmount || 'Not specified'}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Credit Range:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.creditRange || 'Not specified'}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057; vertical-align: top;">Project Details:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.fundingDetails || 'Not provided'}</td></tr>
        `;
      } else if (data.mainNeed === 'equipment') {
        detailsHtml = `
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Preferred Brands:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.equipmentBrands?.join(', ') || 'No preference'}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">New or Upgrade:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.equipmentNewOrUpgrade === 'new' ? 'New Installation' : 'Upgrade/Retool'}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Budget Range:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #28a745;">${data.equipmentBudget || 'Not specified'}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057; vertical-align: top;">Scope:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.equipmentScope || 'Not provided'}</td></tr>
        `;
      } else if (data.mainNeed === 'location') {
        detailsHtml = `
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Location:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.locationCityStateZip || 'Not specified'}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Concerns:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.locationConcerns?.join(', ') || 'None specified'}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Other Concerns:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.locationOtherConcern || 'None'}</td></tr>
        `;
      } else if (data.mainNeed === 'buying-selling') {
        detailsHtml = `
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Looking to:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold;">${data.buyingSelling === 'buy' ? '🔍 Buy a Laundromat' : data.buyingSelling === 'sell' ? '💼 Sell My Laundromat' : '🔄 Both Buy & Sell'}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057; vertical-align: top;">Details:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.buyingSellingDetails || 'Not provided'}</td></tr>
        `;
      } else if (data.mainNeed === 'consulting') {
        detailsHtml = `
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057; vertical-align: top;">Consulting Topic:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.consultingTopic || 'Not specified'}</td></tr>
        `;
      } else if (data.mainNeed === 'vendor') {
        detailsHtml = `
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057; vertical-align: top;">Vendor Type Needed:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.vendorType || 'Not specified'}</td></tr>
        `;
      } else if (data.mainNeed === 'other') {
        detailsHtml = `
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057; vertical-align: top;">Description:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.otherDescription || 'Not provided'}</td></tr>
        `;
      }

      // Send notification email to consultation recipients
      const { sendEmail } = await import("../resend-client");
      
      // Send to both nick@washbizhub.com and laundromat123@gmail.com
      await sendEmail({
        to: ["laundromat123@gmail.com", "nick@washbizhub.com"],
        replyTo: data.email,
        subject: `nick kremers referral - ${needLabels[data.mainNeed] || data.mainNeed} - ${data.name}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #0A1628 0%, #1a2744 100%); padding: 25px; border-radius: 8px 8px 0 0; text-align: center;">
              <img src="https://washbizhub.com/logo.png" alt="WashBizHub" style="height: 40px; margin-bottom: 10px;" />
              <h1 style="color: #C8A661; margin: 0; font-size: 22px;">${needLabels[data.mainNeed] || 'New Lead'}</h1>
              <p style="color: #ffffff; margin: 8px 0 0 0; opacity: 0.9;">Lead Qualifier Submission</p>
            </div>
            <div style="background: #f8f9fa; padding: 25px; border: 1px solid #e9ecef;">
              <h3 style="color: #0A1628; margin: 0 0 15px 0; border-bottom: 2px solid #C8A661; padding-bottom: 8px;">Contact Information</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057; width: 130px;">Name:</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-size: 16px; font-weight: bold;">${data.name}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Email:</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;"><a href="mailto:${data.email}" style="color: #0066cc;">${data.email}</a></td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Phone:</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;"><a href="tel:${data.phone}" style="color: #0066cc;">${data.phone || 'Not provided'}</a></td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Facebook:</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.fbProfile || 'Not provided'}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Business Stage:</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.stage || 'Not specified'}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">Timeline:</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.timeline || 'Not specified'}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #dee2e6; font-weight: bold; color: #495057;">How Heard:</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #dee2e6;">${data.howHeard || 'Not specified'}</td></tr>
              </table>
              
              ${detailsHtml ? `
              <h3 style="color: #0A1628; margin: 20px 0 15px 0; border-bottom: 2px solid #C8A661; padding-bottom: 8px;">Request Details</h3>
              <table style="width: 100%; border-collapse: collapse;">${detailsHtml}</table>
              ` : ''}
              
              ${data.additionalNotes ? `
              <h3 style="color: #0A1628; margin: 20px 0 15px 0; border-bottom: 2px solid #C8A661; padding-bottom: 8px;">Additional Notes</h3>
              <p style="background: #fff; padding: 15px; border-radius: 6px; border: 1px solid #dee2e6; margin: 0;">${data.additionalNotes}</p>
              ` : ''}
              
              ${data.source || data.blogSlug ? `
              <p style="margin: 15px 0 0 0; font-size: 12px; color: #6c757d;">
                Source: ${data.source || 'Direct'} ${data.blogSlug ? `| Blog: ${data.blogSlug}` : ''}
              </p>
              ` : ''}
            </div>
            <div style="background: #0A1628; padding: 15px; border-radius: 0 0 8px 8px; text-align: center;">
              <p style="color: #C8A661; margin: 0; font-size: 12px;">WashBizHub.com - Built for Laundromat Professionals</p>
            </div>
          </div>
        `
      });

      // Mark the specific resumed save as completed (or most recent if no token)
      try {
        const { partialLeadSaves } = await import("@shared/schema");
        
        if (data.resumeToken) {
          // If we have a resume token, mark that specific record as completed
          await db.update(partialLeadSaves)
            .set({ status: "completed" })
            .where(eq(partialLeadSaves.resumeToken, data.resumeToken));
        } else {
          // Fallback: mark the most recent pending save for this email as completed
          const pendingSave = await db.query.partialLeadSaves.findFirst({
            where: and(
              eq(partialLeadSaves.email, data.email),
              eq(partialLeadSaves.status, "pending")
            ),
            orderBy: [desc(partialLeadSaves.createdAt)],
          });
          if (pendingSave) {
            await db.update(partialLeadSaves)
              .set({ status: "completed" })
              .where(eq(partialLeadSaves.id, pendingSave.id));
          }
        }
      } catch (e) {
        // Non-critical, just log
      }

      // Log the lead

      // Return redirect URL for AI tools/calculators, otherwise success
      if (shouldRedirect) {
        const redirectUrls: Record<string, string> = {
          'ai-tools': '/service-guy-ai',
          'calculators': '/calculators',
        };
        res.json({ 
          success: true, 
          redirect: redirectUrls[data.mainNeed],
          message: "Thank you! Redirecting you to the tool..." 
        });
      } else {
        res.json({ success: true, message: "Submission received! Our team will reach out within 24-48 hours." });
      }
    } catch (error: unknown) {
      console.error('Lead qualifier error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/lead-qualifier/save - Save partial form for resume later
router.post("/lead-qualifier/save", rateLimitMiddleware(10, 60000, "newsletteremail-11"), async (req, res) => {
    try {
      const saveSchema = z.object({
        email: z.string().email("Valid email is required"),
        name: z.string().optional(),
        mainNeed: z.string().optional(),
        currentStep: z.number().default(1),
        formData: z.record(z.any()),
        source: z.string().optional(),
        utmSource: z.string().optional(),
        utmCampaign: z.string().optional(),
        clientId: z.string().max(64).optional(),
      });
      
      const validationResult = saveSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: "Validation failed", 
          details: validationResult.error.flatten().fieldErrors 
        });
      }
      
      const data = validationResult.data;
      
      // Generate unique resume token
      const resumeToken = `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 15)}`;
      
      // Set expiry to 7 days from now
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      
      // Save to database
      const { partialLeadSaves } = await import("@shared/schema");
      const saved = await db.insert(partialLeadSaves).values({
        resumeToken,
        email: data.email,
        name: data.name || null,
        mainNeed: data.mainNeed || null,
        currentStep: data.currentStep,
        formData: data.formData,
        source: data.source || null,
        utmSource: data.utmSource || null,
        utmCampaign: data.utmCampaign || null,
        expiresAt,
        status: "pending",
        clientId: data.clientId || readClientIdFromRequest(req) || undefined,
      }).returning();
      
      // Send resume email
      const { sendEmail } = await import("../resend-client");
      const resumeUrl = `https://washbizhub.com/get-help?resume=${resumeToken}`;
      
      await sendEmail({
        to: data.email,
        subject: "Continue Your WashBizHub Consultation Request",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #0A1628 0%, #1a2744 100%); padding: 25px; border-radius: 8px 8px 0 0; text-align: center;">
              <h1 style="color: #C8A661; margin: 0; font-size: 22px;">Continue Your Request</h1>
              <p style="color: #ffffff; margin: 8px 0 0 0; opacity: 0.9;">Your progress has been saved</p>
            </div>
            <div style="background: #f8f9fa; padding: 25px; border: 1px solid #e9ecef;">
              <p style="color: #212529; margin: 0 0 15px 0;">Hi${data.name ? ` ${data.name.split(' ')[0]}` : ''},</p>
              <p style="color: #495057; margin: 0 0 20px 0;">
                You started a consultation request on WashBizHub. Click the button below to pick up where you left off:
              </p>
              <div style="text-align: center; margin: 25px 0;">
                <a href="${resumeUrl}" style="background: #C8A661; color: #0A1628; padding: 14px 30px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">
                  Continue My Request
                </a>
              </div>
              <p style="color: #6c757d; font-size: 13px; margin: 20px 0 0 0;">
                This link expires in 7 days. If you have any questions, reply to this email or reach out to us at consult@washbizhub.com.
              </p>
            </div>
            <div style="background: #0A1628; padding: 15px; border-radius: 0 0 8px 8px; text-align: center;">
              <p style="color: #C8A661; margin: 0; font-size: 12px;">WashBizHub.com - Built for Laundromat Professionals</p>
            </div>
          </div>
        `
      });
      
      
      res.json({ 
        success: true, 
        resumeToken,
        message: "Progress saved! Check your email for a link to continue." 
      });
    } catch (error: unknown) {
      console.error('Lead save error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// GET /api/lead-qualifier/resume/:token - Resume saved form
router.get("/lead-qualifier/resume/:token", async (req, res) => {
    try {
      const { token } = req.params;
      
      const { partialLeadSaves } = await import("@shared/schema");
      const saved = await db.query.partialLeadSaves.findFirst({
        where: eq(partialLeadSaves.resumeToken, token),
      });
      
      if (!saved) {
        return res.status(404).json({ error: "Resume link not found or expired" });
      }
      
      // Check if expired
      if (saved.expiresAt && new Date(saved.expiresAt) < new Date()) {
        return res.status(410).json({ error: "This resume link has expired" });
      }
      
      // Check if already completed
      if (saved.status === "completed") {
        return res.status(410).json({ error: "This form has already been submitted" });
      }
      
      // Mark as resumed
      await db.update(partialLeadSaves)
        .set({ status: "resumed", resumedAt: new Date() })
        .where(eq(partialLeadSaves.resumeToken, token));
      
      res.json({
        success: true,
        data: {
          email: saved.email,
          name: saved.name,
          mainNeed: saved.mainNeed,
          currentStep: saved.currentStep,
          formData: saved.formData,
        }
      });
    } catch (error: unknown) {
      console.error('Lead resume error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/affiliate-click - Track affiliate link clicks for funding partners
router.post("/affiliate-click", rateLimitMiddleware(10, 60000, "newsletteremail-12"), async (req, res) => {
    try {
      const { partnerId, partnerName, creditScore, loanAmount, loanPurpose } = req.body;
      const userId = req.user?.id?.toString();
      const sessionId = req.sessionID;


      // Sync to Google Sheets (async, don't block response)
      (async () => {
        try {
          const { appendAffiliateClick } = await import('../lib/google-sheets');
          await appendAffiliateClick({
            timestamp: new Date().toISOString(),
            partnerId,
            partnerName,
            userId,
            creditScore,
            loanAmount,
            loanPurpose,
            sessionId
          });
        } catch (sheetsError) {
          console.error('Google Sheets affiliate click sync failed:', sheetsError);
        }
      })();

      res.json({ success: true });
    } catch (error: unknown) {
      console.error('Affiliate click tracking error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/business-plan/create-checkout - Create Stripe checkout for business plan (requires Starter tier)
router.post("/business-plan/create-checkout", rateLimitMiddleware(10, 60000, "newsletteremail-13"), requireAuth, requireTier("pro"), async (req, res) => {
    try {
      const { businessName, email } = req.body;
      
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
        apiVersion: "2025-04-30.basil",
      });

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: "AI Business Plan Generator",
                description: `SBA-Ready Business Plan${businessName ? ` for ${businessName}` : ""}`,
              images: ['https://washbizhub.com/washbizhub-logo-square.png'],
              },
              unit_amount: 29900, // $299.00
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${req.protocol}://${req.get("host")}/business-plan-generator?payment=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${req.protocol}://${req.get("host")}/business-plan-generator?payment=cancelled`,
        metadata: {
          product: "business_plan_generator",
          businessName: businessName || "",
        },
      });

      
      // Return both sessionId and the checkout URL for direct redirect
      res.json({ sessionId: session.id, url: session.url });
    } catch (error: unknown) {
      console.error("Checkout session error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/business-plan/verify-payment - Verify Stripe payment before generating plan (requires Starter tier)
router.post("/business-plan/verify-payment", rateLimitMiddleware(10, 60000, "newsletteremail-14"), requireAuth, requireTier("pro"), async (req, res) => {
    try {
      const { sessionId } = req.body;
      
      if (!sessionId) {
        return res.status(400).json({ error: "Session ID required", verified: false });
      }

      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
        apiVersion: "2025-04-30.basil",
      });

      const session = await stripe.checkout.sessions.retrieve(sessionId);
      
      if (session.payment_status === "paid") {
        res.json({ 
          verified: true, 
          email: session.customer_email,
          metadata: session.metadata 
        });
      } else {
        res.json({ verified: false, status: session.payment_status });
      }
    } catch (error: unknown) {
      console.error("Payment verification error:", error);
      res.status(500).json({ error: "An unexpected error occurred", verified: false });
    }
  });

// POST /api/business-plan/generate - AI Business Plan Generator (requires Starter tier + verified payment)
router.post("/business-plan/generate", rateLimitMiddleware(10, 60000, "newsletteremail-15"), requireAuth, requireTier("pro"), async (req, res) => {
    try {
      const {
        businessName,
        address,
        purchasePrice,
        downPayment,
        monthlyRevenue,
        monthlyExpenses,
        numWashers,
        numDryers,
        squareFeet,
        loanType,
        ownerExperience,
        businessDescription,
        sessionId, // Required for payment verification
      } = req.body;

      // Verify payment before generating plan
      if (!sessionId) {
        return res.status(403).json({ error: "Payment required. Please complete checkout first." });
      }

      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
        apiVersion: "2025-04-30.basil",
      });

      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.payment_status !== "paid") {
          return res.status(403).json({ error: "Payment not completed. Please complete checkout." });
        }
      } catch (stripeError: unknown) {
        console.error("Stripe session verification failed:", stripeError);
        return res.status(403).json({ error: "Invalid payment session. Please try again." });
      }

      // Calculate key financial metrics
      const purchasePriceNum = parseFloat(purchasePrice) || 0;
      const downPaymentNum = parseFloat(downPayment) || 0;
      const monthlyRevenueNum = parseFloat(monthlyRevenue) || 0;
      const monthlyExpensesNum = parseFloat(monthlyExpenses) || 0;
      const annualRevenue = monthlyRevenueNum * 12;
      const annualExpenses = monthlyExpensesNum * 12;
      const annualProfit = annualRevenue - annualExpenses;
      const loanAmount = purchasePriceNum - downPaymentNum;
      const cashOnCash = downPaymentNum > 0 ? ((annualProfit / downPaymentNum) * 100).toFixed(1) : 0;
      const capRate = purchasePriceNum > 0 ? ((annualProfit / purchasePriceNum) * 100).toFixed(1) : 0;

      // Generate business plan sections
      const businessPlan = {
        executiveSummary: {
          businessName: businessName || "Laundromat Acquisition",
          location: address,
          purchasePrice: purchasePriceNum,
          loanRequested: loanAmount,
          projectedAnnualRevenue: annualRevenue,
          projectedAnnualProfit: annualProfit,
        },
        financialProjections: {
          yearOne: {
            revenue: annualRevenue,
            expenses: annualExpenses,
            netIncome: annualProfit,
          },
          yearTwo: {
            revenue: annualRevenue * 1.05,
            expenses: annualExpenses * 1.02,
            netIncome: (annualRevenue * 1.05) - (annualExpenses * 1.02),
          },
          yearThree: {
            revenue: annualRevenue * 1.10,
            expenses: annualExpenses * 1.04,
            netIncome: (annualRevenue * 1.10) - (annualExpenses * 1.04),
          },
          yearFour: {
            revenue: annualRevenue * 1.15,
            expenses: annualExpenses * 1.06,
            netIncome: (annualRevenue * 1.15) - (annualExpenses * 1.06),
          },
          yearFive: {
            revenue: annualRevenue * 1.20,
            expenses: annualExpenses * 1.08,
            netIncome: (annualRevenue * 1.20) - (annualExpenses * 1.08),
          },
        },
        keyMetrics: {
          cashOnCashReturn: cashOnCash,
          capRate: capRate,
          debtServiceCoverageRatio: annualProfit > 0 ? (annualProfit / (loanAmount * 0.08)).toFixed(2) : 0,
        },
        equipmentProfile: {
          washers: parseInt(numWashers) || 0,
          dryers: parseInt(numDryers) || 0,
          squareFeet: parseInt(squareFeet) || 0,
        },
        loanDetails: {
          type: loanType,
          amount: loanAmount,
          downPayment: downPaymentNum,
          downPaymentPercent: ((downPaymentNum / purchasePriceNum) * 100).toFixed(1),
        },
      };


      res.json({ 
        success: true, 
        plan: businessPlan,
        message: "Business plan generated successfully"
      });
    } catch (error: unknown) {
      console.error('Business plan generation error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/gokapital-inquiry - GoKapital Real Estate Financing Form
router.post("/gokapital-inquiry", rateLimitMiddleware(10, 60000, "newsletteremail-16"), async (req, res) => {
    try {
      const {
        propertyAddress,
        propertyType,
        transactionType,
        purchasePrice,
        downPayment,
        estimatedValue,
        amountOwed,
        closingEntity,
        liquidAssets,
        propertiesOwned,
        creditScore,
        generatingIncome,
        rateTermExpectations,
        contactName,
        contactEmail,
        contactPhone,
      } = req.body;
      
      if (!propertyAddress || !contactEmail || !contactName) {
        return res.status(400).json({ error: "Property address, contact name, and email are required" });
      }

      // Build email content
      const emailHtml = `
        <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #001F3F, #003366); padding: 24px; text-align: center;">
            <h1 style="color: #39CCCC; margin: 0; font-size: 24px;">GoKapital Real Estate Financing Inquiry</h1>
            <p style="color: #fff; margin: 8px 0 0;">Referred by: Nicholas Kremers (WashBizHub)</p>
          </div>
          
          <div style="padding: 24px; background: #f9fafb;">
            <h2 style="color: #001F3F; font-size: 18px; margin: 0 0 16px;">Contact Information</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; color: #666;">Name:</td><td style="padding: 8px 0; font-weight: bold;">${contactName}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Email:</td><td style="padding: 8px 0; font-weight: bold;">${contactEmail}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Phone:</td><td style="padding: 8px 0; font-weight: bold;">${contactPhone || 'Not provided'}</td></tr>
            </table>
          </div>
          
          <div style="padding: 24px; background: #fff;">
            <h2 style="color: #001F3F; font-size: 18px; margin: 0 0 16px;">Property Details</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee;">1. Property Address:</td><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #eee;">${propertyAddress}</td></tr>
              <tr><td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee;">2. Property Type:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${propertyType || 'Not specified'}</td></tr>
              <tr><td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee;">3. Transaction Type:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${transactionType || 'Not specified'}</td></tr>
              ${transactionType === 'purchase' ? `
              <tr><td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee;">Purchase Price:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${purchasePrice || 'Not specified'}</td></tr>
              <tr><td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee;">Down Payment:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${downPayment || 'Not specified'}</td></tr>
              ` : ''}
              ${transactionType === 'refinance' || transactionType === 'cash-out' ? `
              <tr><td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee;">Estimated Value:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${estimatedValue || 'Not specified'}</td></tr>
              <tr><td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee;">Amount Owed:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${amountOwed || 'Not specified'}</td></tr>
              ` : ''}
              <tr><td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee;">5. Closing Entity:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${closingEntity || 'Not specified'}</td></tr>
              <tr><td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee;">6. Liquid Assets:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${liquidAssets || 'Not specified'}</td></tr>
              <tr><td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee;">7. Properties Owned (36 mo):</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${propertiesOwned || 'Not specified'}</td></tr>
              <tr><td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee;">8. Credit Score:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${creditScore || 'Not specified'}</td></tr>
              <tr><td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee;">9. Income Status:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${generatingIncome || 'Not specified'}</td></tr>
            </table>
            
            ${rateTermExpectations ? `
            <div style="margin-top: 16px; padding: 12px; background: #f0f9ff; border-left: 4px solid #39CCCC;">
              <strong style="color: #001F3F;">10. Rate & Term Expectations:</strong>
              <p style="margin: 8px 0 0; color: #333;">${rateTermExpectations}</p>
            </div>
            ` : ''}
          </div>
          
          <div style="padding: 16px 24px; background: #001F3F; color: #fff; text-align: center; font-size: 12px;">
            <p style="margin: 0;">Referral ID: Nicholas Kremers — WashBizHub Partner Program</p>
            <p style="margin: 8px 0 0; color: #39CCCC;">Submitted: ${new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })}</p>
          </div>
        </div>
      `;

      const emailText = `
GoKapital Real Estate Financing Inquiry
Referred by: Nicholas Kremers (WashBizHub)
========================================

CONTACT INFORMATION
Name: ${contactName}
Email: ${contactEmail}
Phone: ${contactPhone || 'Not provided'}

PROPERTY DETAILS
1. Property Address: ${propertyAddress}
2. Property Type: ${propertyType || 'Not specified'}
3. Transaction Type: ${transactionType || 'Not specified'}
${transactionType === 'purchase' ? `Purchase Price: ${purchasePrice || 'Not specified'}
Down Payment: ${downPayment || 'Not specified'}` : ''}
${transactionType === 'refinance' || transactionType === 'cash-out' ? `Estimated Value: ${estimatedValue || 'Not specified'}
Amount Owed: ${amountOwed || 'Not specified'}` : ''}
5. Closing Entity: ${closingEntity || 'Not specified'}
6. Liquid Assets: ${liquidAssets || 'Not specified'}
7. Properties Owned (36 mo): ${propertiesOwned || 'Not specified'}
8. Credit Score: ${creditScore || 'Not specified'}
9. Income Status: ${generatingIncome || 'Not specified'}
10. Rate & Term Expectations: ${rateTermExpectations || 'Not specified'}

Referral ID: Nicholas Kremers
Submitted: ${new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })}
      `.trim();

      // Send to BOTH email addresses per user specification
      const recipients = ['deals@gokapital.com', 'funding@washbizhub.com'];
      const apiKey = process.env.RESEND_API_KEY;
      
      if (!apiKey) {
        console.error('Resend API key not configured');
        return res.status(500).json({ error: "Email service not configured" });
      }

      const sendResults = await Promise.allSettled(
        recipients.map(async (recipient) => {
          const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: 'WashBizHub <noreply@washbizhub.com>',
              to: recipient,
              subject: `GoKapital Financing Inquiry: ${propertyAddress} - ${contactName}`,
              text: emailText,
              html: emailHtml,
            }),
          });
          
          if (!response.ok) {
            const error = await response.text();
            throw new Error(`Failed to send to ${recipient}: ${error}`);
          }
          
          return recipient;
        })
      );

      const successful = sendResults.filter(r => r.status === 'fulfilled').length;
      const failed = sendResults.filter(r => r.status === 'rejected');
      
      if (failed.length > 0) {
        console.error('Some emails failed:', failed);
      }

      
      res.json({ success: true, message: "Application submitted successfully" });
    } catch (error: unknown) {
      console.error('GoKapital inquiry error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/newsletter/send - Send newsletter to all active subscribers (admin only)
// ==================== NEWSLETTER CAMPAIGNS (ADMIN) ====================
  
router.get("/admin/newsletter/campaigns", requireAdmin, async (req, res) => {
    try {
      const status = req.query.status as string | undefined;
      const campaigns = await storage.getNewsletterCampaigns({ status });
      res.json(campaigns);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

router.get("/admin/newsletter/campaigns/:id", requireAdmin, async (req, res) => {
    try {
      const campaign = await storage.getNewsletterCampaign(req.params.id);
      if (!campaign) {
        return res.status(404).json({ error: "Campaign not found" });
      }
      res.json(campaign);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

router.post("/admin/newsletter/campaigns", rateLimitMiddleware(10, 60000, "newsletteremail-17"), requireAdmin, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const validated = insertNewsletterCampaignSchema.parse(req.body);
      const campaign = await storage.createNewsletterCampaign({
        ...validated,
        createdBy: currentUser.userId,
      });
      res.json(campaign);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

router.patch("/admin/newsletter/campaigns/:id", rateLimitMiddleware(20, 60000, "newsletteremail-18"), requireAdmin, async (req, res) => {
    try {
      const validated = insertNewsletterCampaignSchema.omit({ id: true, createdBy: true, createdAt: true }).partial().parse(req.body);
      const updated = await storage.updateNewsletterCampaign(req.params.id, validated);
      if (!updated) {
        return res.status(404).json({ error: "Campaign not found" });
      }
      res.json(updated);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

router.delete("/admin/newsletter/campaigns/:id", rateLimitMiddleware(20, 60000, "newsletteremail-19"), requireAdmin, async (req, res) => {
    try {
      await storage.deleteNewsletterCampaign(req.params.id);
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// ── Content Freshener Admin Routes ─────────────────────────────────────────
router.get("/admin/content-freshener/status", requireAdmin, async (_req, res) => {
    try {
      const { getFreshenerStatus } = await import('../content-freshener');
      const status = await getFreshenerStatus();
      res.json(status);
    } catch (err: unknown) {
      res.status(500).json({ error: getErrorMessage(err) });
    }
  });

router.post("/admin/content-freshener/run", rateLimitMiddleware(10, 60000, "newsletteremail-20"), requireAdmin, async (_req, res) => {
    try {
      const { triggerFreshenerBatch } = await import('../content-freshener');
      const result = await triggerFreshenerBatch();
      res.json(result);
    } catch (err: unknown) {
      res.status(500).json({ error: getErrorMessage(err) });
    }
  });

router.post("/newsletter/send", rateLimitMiddleware(10, 60000, "newsletteremail-21"), requireAdmin, async (req, res) => {
    try {
      const { subject, content } = req.body;
      
      if (!subject || !content) {
        return res.status(400).json({ error: "Subject and content are required" });
      }

      // Get all active subscribers
      const subscribers = await storage.getEmailSubscribers({ status: 'active' });
      
      if (subscribers.length === 0) {
        return res.status(400).json({ error: "No active subscribers to send to" });
      }

      // Send via Resend
      const { getResendClient } = await import('../resend-client');
      const { client, fromEmail } = await getResendClient();

      // Send to each subscriber (Resend supports batch sending)
      const emailPromises = subscribers.map(subscriber => 
        client.emails.send({
          from: fromEmail,
          to: subscriber.email,
          subject,
          text: content,
        })
      );

      const results = await Promise.allSettled(emailPromises);
      
      // Check for failures
      const failures = results.filter(r => r.status === 'rejected');
      const successes = results.filter(r => r.status === 'fulfilled');

      if (failures.length > 0) {
        console.error(`❌ Resend errors: ${failures.length} failed out of ${subscribers.length}`);
        return res.status(500).json({ 
          error: `Failed to send ${failures.length} emails. ${successes.length} sent successfully.`,
          failedCount: failures.length,
          successCount: successes.length
        });
      }

      
      res.json({ 
        message: "Newsletter sent successfully",
        recipientCount: subscribers.length
      });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// POST /api/admin/newsletter/upload-image - Upload image for newsletter
router.post("/admin/newsletter/upload-image", rateLimitMiddleware(10, 60000, "newsletteremail-22"), requireAdmin, multerImageUpload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const file = req.file;
      
      // Validate MIME type - only allow images
      const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedMimes.includes(file.mimetype)) {
        return res.status(400).json({ error: "Only image files (JPEG, PNG, GIF, WebP) are allowed" });
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        return res.status(400).json({ error: "File size must be less than 5MB" });
      }

      const bucketName = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
      
      if (!bucketName) {
        return res.status(500).json({ error: "Object storage not configured" });
      }

      // Generate unique filename with sanitized extension
      const extMatch = file.originalname.match(/\.(jpg|jpeg|png|gif|webp)$/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'png';
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substring(2, 10);
      const filename = `public/newsletter-images/${timestamp}-${randomId}.${ext}`;

      // Upload to object storage
      const bucket = objectStorageClient.bucket(bucketName);
      const blob = bucket.file(filename);
      await blob.save(file.buffer, {
        contentType: file.mimetype,
        public: true,
      });

      // Get the public URL
      const publicUrl = `https://storage.googleapis.com/${bucketName}/${filename}`;

      res.json({ 
        success: true, 
        url: publicUrl,
        filename: file.originalname
      });
    } catch (error: unknown) {
      console.error("Newsletter image upload error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to upload image" });
    }
  });

// POST /api/admin/newsletter/subscribers/import - Import subscribers from CSV
router.post("/admin/newsletter/subscribers/import", rateLimitMiddleware(10, 60000, "newsletteremail-23"), requireAdmin, async (req, res) => {
    try {
      const { subscribers } = req.body;
      
      if (!Array.isArray(subscribers) || subscribers.length === 0) {
        return res.status(400).json({ error: "No subscribers provided" });
      }

      let imported = 0;
      let skipped = 0;

      for (const sub of subscribers) {
        if (!sub.email || !sub.email.includes('@')) {
          skipped++;
          continue;
        }
        
        try {
          // Check if already exists using the correct method name
          const existing = await storage.getEmailSubscriber(sub.email.toLowerCase().trim());
          if (existing) {
            skipped++;
            continue;
          }
          
          await storage.createEmailSubscriber({
            email: sub.email.toLowerCase().trim(),
            firstName: sub.firstName || sub.name || null,
            source: 'csv_import',
            status: 'active',
          });
          imported++;
        } catch (e) {
          skipped++;
        }
      }

      res.json({ 
        success: true, 
        imported, 
        skipped,
        total: subscribers.length 
      });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// GET /api/admin/newsletter/subscribers/export - Export subscribers as CSV
router.get("/admin/newsletter/subscribers/export", requireAdmin, async (req, res) => {
    try {
      const subscribers = await storage.getEmailSubscribers({});
      
      // Build CSV content
      const headers = ['email', 'firstName', 'status', 'source', 'subscribedAt'];
      const rows = subscribers.map(s => [
        s.email,
        s.firstName || '',
        s.status,
        s.source || '',
        s.subscribedAt?.toISOString() || ''
      ]);
      
      const csv = [
        headers.join(','),
        ...rows.map(r => r.map(cell => `"${(cell || '').replace(/"/g, '""')}"`).join(','))
      ].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=newsletter-subscribers.csv');
      res.send(csv);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// GET /api/listing-alerts/test — dry-run for listing alerts (admin)
router.get("/listing-alerts/test", requireAdmin, async (_req, res) => {
    try {
      const { dryRunListingAlerts } = await import("../listing-alerts");
      const result = await dryRunListingAlerts();
      res.json(result);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

// GET /api/admin/drip-stats — step-by-step drip funnel stats
router.get("/admin/drip-stats", requireAdmin, async (_req, res) => {
    try {
      const stepCounts = await db.execute(sql`
        SELECT
          drip_step,
          COUNT(*) as count
        FROM newsletter_subscribers
        WHERE drip_step IS NOT NULL
        GROUP BY drip_step
        ORDER BY drip_step
      `);
      const completedResult = await db.select({ count: sql<number>`count(*)` })
        .from(newsletterSubscribers)
        .where(sql`drip_completed_at IS NOT NULL`);
      const activeResult = await db.select({ count: sql<number>`count(*)` })
        .from(newsletterSubscribers)
        .where(sql`drip_step IS NOT NULL AND drip_completed_at IS NULL`);
      const totalResult = await db.select({ count: sql<number>`count(*)` })
        .from(newsletterSubscribers);
      const leadsResult = await db.select({ count: sql<number>`count(*)` })
        .from(newsletterSubscribers)
        .where(eq(newsletterSubscribers.source, "cleanbi_lead_gate"));
      res.json({
        steps: stepCounts,
        active: Number(activeResult[0]?.count) || 0,
        completed: Number(completedResult[0]?.count) || 0,
        total: Number(totalResult[0]?.count) || 0,
        leads: Number(leadsResult[0]?.count) || 0,
      });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

export default router;
