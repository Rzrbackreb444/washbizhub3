/**
 * Larry's Consulting Command Center API Routes
 * Handles consultations, leads, notifications, and revenue tracking
 */

import { Router, Request, Response } from "express";
import { db } from "../db";
import { larryConsultations, sessionRecordings, revenueSplitPayouts, larryEmailTemplates, leads, leadActivities, socialMediaConnections, larrysContentItems } from "@shared/schema";
import { eq, desc, sql, and, gte, lte } from "drizzle-orm";
import { sendEmail } from "../resend-client";
import { z } from "zod";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { readClientIdFromRequest } from "./homepage-analytics";
// Twilio disabled - too expensive. Using email notifications only for now.

const router = Router();

// Owner emails for access control (from environment or defaults)
const OWNER_EMAILS = (process.env.OWNER_EMAILS || "thelaundromatfb@gmail.com,rzrbackreb444@gmail.com,nick@washbizhub.com,larry@washbizhub.com").split(",").map(e => e.trim().toLowerCase());

// Middleware to check if user is owner
function requireOwner(req: Request, res: Response, next: Function) {
  const user = (req as any).user;
  if (!user || !user.email) {
    return res.status(401).json({ error: "Authentication required" });
  }
  
  const userEmail = user.email.toLowerCase();
  if (!OWNER_EMAILS.includes(userEmail)) {
    return res.status(403).json({ error: "Owner access required" });
  }
  
  next();
}

// Check if current user is owner
router.get("/check-owner", (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!user || !user.email) {
    return res.json({ isOwner: false });
  }
  
  const userEmail = user.email.toLowerCase();
  const isOwner = OWNER_EMAILS.includes(userEmail);
  res.json({ isOwner });
});

// ============================================================================
// CONSULTATIONS
// ============================================================================

// Get all consultations (owner only)
router.get("/consultations", requireOwner, async (req: Request, res: Response) => {
  try {
    const consultations = await db.select().from(larryConsultations)
      .orderBy(desc(larryConsultations.scheduledAt))
      .limit(100);
    
    res.json(consultations);
  } catch (error) {
    console.error("[Consultations] Error fetching:", error);
    res.status(500).json({ error: "Failed to fetch consultations" });
  }
});

// Book a consultation (public)
router.post("/consultations/book", rateLimitMiddleware(10, 60000, "larryconsultations-1"), async (req: Request, res: Response) => {
  try {
    const bookSchema = z.object({
      clientName: z.string().min(1, "Client name is required").max(200),
      clientEmail: z.string().email("Valid email is required"),
      clientPhone: z.string().max(30).optional(),
      consultationType: z.string().min(1, "Consultation type is required").max(50),
      scheduledAt: z.string().min(1, "Scheduled date is required"),
      notes: z.string().max(5000).optional(),
      source: z.string().max(100).default("website"),
      clientId: z.string().max(64).optional(),
    });
    const parsed = bookSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { clientName, clientEmail, clientPhone, consultationType, scheduledAt, notes, source } = parsed.data;
    // Prefer body clientId; fall back to wbh_cid cookie so anonymous-click
    // → lead attribution still works for callers that haven't been updated.
    const visitorClientId = parsed.data.clientId || readClientIdFromRequest(req);

    // Get pricing based on type
    const PRICES: Record<string, { price: number; duration: number }> = {
      "phone": { price: 197, duration: 30 },
      "video": { price: 397, duration: 60 },
      "deep-dive": { price: 1997, duration: 0 },
      "vip-day": { price: 4997, duration: 0 }
    };

    const typeInfo = PRICES[consultationType];
    if (!typeInfo) {
      return res.status(400).json({ error: "Invalid consultation type" });
    }

    const price = typeInfo.price;
    const duration = typeInfo.duration;
    const larryShare = price / 2;
    const nickShare = price / 2;

    // Create consultation
    const [consultation] = await db.insert(larryConsultations).values({
      clientName,
      clientEmail,
      clientPhone,
      consultationType,
      duration,
      price: price.toString(),
      larryShare: larryShare.toString(),
      nickShare: nickShare.toString(),
      scheduledAt: new Date(scheduledAt),
      status: "scheduled",
      sessionNotes: notes,
      clientId: visitorClientId || undefined,
    }).returning();

    // Create/update lead
    const existingLead = await db.select().from(leads).where(eq(leads.email, clientEmail)).limit(1);
    
    if (existingLead.length === 0) {
      await db.insert(leads).values({
        name: clientName,
        email: clientEmail,
        phone: clientPhone,
        source,
        consultationInterest: true,
        preferredConsultationType: consultationType,
        smsSubscribed: !!clientPhone,
        clientId: visitorClientId || undefined,
      });
    } else {
      await db.update(leads)
        .set({ 
          consultationInterest: true,
          preferredConsultationType: consultationType,
          lastActivityAt: new Date(),
          phone: clientPhone || existingLead[0].phone,
          clientId: existingLead[0].clientId || visitorClientId || undefined,
        })
        .where(eq(leads.email, clientEmail));
    }

    // Send confirmation email to client
    const consultationDate = new Date(scheduledAt);
    const dateStr = consultationDate.toLocaleDateString('en-US', { 
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    });
    const timeStr = consultationDate.toLocaleTimeString('en-US', { 
      hour: 'numeric', minute: '2-digit', hour12: true 
    });

    const typeNames: Record<string, string> = {
      "phone": "Quick Call (30 min)",
      "video": "Strategy Session (1 hr)",
      "deep-dive": "VIP Annual Access",
      "vip-day": "Enterprise Retainer"
    };

    await sendEmail({
      to: clientEmail,
      subject: `Your ${typeNames[consultationType]} with Larry Larsen is Confirmed!`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0A1628; color: #fff; padding: 40px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #C8A661; margin: 0;">WashBizHub</h1>
            <p style="color: #94a3b8;">The #1 Laundromat Resource</p>
          </div>
          
          <h2 style="color: #C8A661;">Your Consultation is Confirmed!</h2>
          
          <p>Hi ${clientName},</p>
          
          <p>Thank you for booking a consultation with Larry Larsen, a 50+ year veteran of the laundromat industry!</p>
          
          <div style="background: #1e293b; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #C8A661; margin-top: 0;">Session Details</h3>
            <p><strong>Type:</strong> ${typeNames[consultationType]}</p>
            <p><strong>Date:</strong> ${dateStr}</p>
            <p><strong>Time:</strong> ${timeStr}</p>
            <p><strong>Duration:</strong> ${duration} minutes</p>
            <p><strong>Investment:</strong> $${price}</p>
          </div>
          
          <p>We'll send you a meeting link 24 hours before your session.</p>
          
          <p style="margin-top: 30px;">Looking forward to helping you succeed!</p>
          
          <p>Best,<br/>
          <strong>Larry Larsen & Nick Kremers</strong><br/>
          WashBizHub</p>
        </div>
      `
    });

    // Send notification emails to owners
    await sendEmail({
      to: ["consult@washbizhub.com", "info@washbizhub.com"],
      subject: `New ${typeNames[consultationType]} Booked: ${clientName}`,
      html: `
        <div style="font-family: Arial, sans-serif;">
          <h2>New Consultation Booked!</h2>
          <p><strong>Client:</strong> ${clientName}</p>
          <p><strong>Email:</strong> ${clientEmail}</p>
          <p><strong>Phone:</strong> ${clientPhone || 'Not provided'}</p>
          <p><strong>Type:</strong> ${typeNames[consultationType]}</p>
          <p><strong>Date:</strong> ${dateStr} at ${timeStr}</p>
          <p><strong>Revenue:</strong> $${price} (Larry: $${larryShare}, Nick: $${nickShare})</p>
          ${notes ? `<p><strong>Notes:</strong> ${notes}</p>` : ''}
          <p><a href="https://washbizhub.com/larrys-command-center">View in Command Center</a></p>
        </div>
      `
    });

    // SMS disabled - Twilio too expensive. Using email notifications only.

    res.json({ 
      success: true, 
      consultation,
      message: "Consultation booked successfully!" 
    });
  } catch (error) {
    console.error("[Consultations] Booking error:", error);
    res.status(500).json({ error: "Failed to book consultation" });
  }
});

// Update consultation status (owner only)
router.patch("/consultations/:id", rateLimitMiddleware(20, 60000, "larryconsultations-2"), requireOwner, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const [updated] = await db.update(larryConsultations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(larryConsultations.id, id))
      .returning();

    res.json(updated);
  } catch (error) {
    console.error("[Consultations] Update error:", error);
    res.status(500).json({ error: "Failed to update consultation" });
  }
});

// ============================================================================
// LEADS / SUBSCRIBERS
// ============================================================================

// Subscribe a new lead (public)
router.post("/leads/subscribe", rateLimitMiddleware(10, 60000, "larryconsultations-3"), async (req: Request, res: Response) => {
  try {
    const subscribeSchema = z.object({
      name: z.string().min(1, "Name is required").max(200),
      email: z.string().email("Valid email is required"),
      phone: z.string().max(30).optional(),
      source: z.string().max(100).default("website"),
      interests: z.array(z.string()).default([]),
      persona: z.string().max(100).optional(),
      smsSubscribed: z.boolean().default(false),
      utmSource: z.string().max(200).optional(),
      utmMedium: z.string().max(200).optional(),
      utmCampaign: z.string().max(200).optional(),
      referrer: z.string().max(500).optional(),
      clientId: z.string().max(64).optional(),
    });
    const parsed = subscribeSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { name, email, phone, source, interests, persona, smsSubscribed, utmSource, utmMedium, utmCampaign, referrer } = parsed.data;
    const visitorClientId = parsed.data.clientId || readClientIdFromRequest(req);

    // Check if lead exists
    const existing = await db.select().from(leads).where(eq(leads.email, email)).limit(1);
    
    if (existing.length > 0) {
      // Update existing lead
      await db.update(leads)
        .set({ 
          lastActivityAt: new Date(),
          smsSubscribed: smsSubscribed || existing[0].smsSubscribed,
          phone: phone || existing[0].phone,
          interests: interests.length > 0 ? interests : existing[0].interests,
          clientId: existing[0].clientId || visitorClientId || undefined,
        })
        .where(eq(leads.email, email));

      return res.json({ success: true, message: "Subscription updated!" });
    }

    // Create new lead
    const [lead] = await db.insert(leads).values({
      name,
      email,
      phone,
      source,
      interests,
      persona,
      smsSubscribed,
      utmSource,
      utmMedium,
      utmCampaign,
      referrer,
      clientId: visitorClientId || undefined,
    }).returning();

    // Log activity
    await db.insert(leadActivities).values({
      leadId: lead.id,
      activityType: "subscribed",
      activityData: { source, interests },
    });

    // Send welcome email
    await sendEmail({
      to: email,
      subject: "Welcome to WashBizHub - The #1 Laundromat Resource!",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0A1628; color: #fff; padding: 40px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #C8A661; margin: 0;">WashBizHub</h1>
            <p style="color: #94a3b8;">The #1 Laundromat Resource</p>
          </div>
          
          <h2 style="color: #C8A661;">Welcome, ${name}!</h2>
          
          <p>You've just joined the most comprehensive laundromat resource on the web, powered by Larry Larsen's 50+ years of industry expertise.</p>
          
          <div style="background: #1e293b; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #C8A661; margin-top: 0;">What You'll Get:</h3>
            <ul style="list-style: none; padding: 0;">
              <li style="margin: 10px 0;">✓ Industry insights from a 50-year veteran</li>
              <li style="margin: 10px 0;">✓ CLEANBI location analysis tools</li>
              <li style="margin: 10px 0;">✓ Valuation & ROI calculators</li>
              <li style="margin: 10px 0;">✓ Market trends & opportunities</li>
              <li style="margin: 10px 0;">✓ Exclusive consulting access</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://washbizhub.com/consult-with-larry" 
               style="background: #C8A661; color: #0A1628; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold;">
              Book a Consultation with Larry
            </a>
          </div>
          
          <p>Welcome aboard!</p>
          
          <p>Best,<br/>
          <strong>Larry Larsen & Nick Kremers</strong><br/>
          WashBizHub</p>
        </div>
      `
    });

    // SMS disabled - using email only

    // Alert owners
    await sendEmail({
      to: ["info@washbizhub.com"],
      subject: `New Subscriber: ${name}`,
      html: `
        <h2>New Lead Captured!</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
        <p><strong>Source:</strong> ${source}</p>
        <p><strong>SMS Opted In:</strong> ${smsSubscribed ? 'Yes' : 'No'}</p>
      `
    });

    res.json({ success: true, message: "Welcome to WashBizHub!" });
  } catch (error) {
    console.error("[Leads] Subscribe error:", error);
    res.status(500).json({ error: "Failed to subscribe" });
  }
});

// Get all leads (owner only)
router.get("/leads", requireOwner, async (req: Request, res: Response) => {
  try {
    const allLeads = await db.select().from(leads)
      .orderBy(desc(leads.createdAt))
      .limit(500);
    
    res.json(allLeads);
  } catch (error) {
    console.error("[Leads] Error fetching:", error);
    res.status(500).json({ error: "Failed to fetch leads" });
  }
});

// ============================================================================
// REVENUE TRACKING
// ============================================================================

// Get revenue summary (owner only)
router.get("/revenue/summary", requireOwner, async (req: Request, res: Response) => {
  try {
    // Get all completed consultations
    const consultations = await db.select().from(larryConsultations)
      .where(eq(larryConsultations.status, "completed"));

    const totalRevenue = consultations.reduce((sum, c) => sum + parseFloat(c.price || "0"), 0);
    const larryTotal = consultations.reduce((sum, c) => sum + parseFloat(c.larryShare || "0"), 0);
    const nickTotal = consultations.reduce((sum, c) => sum + parseFloat(c.nickShare || "0"), 0);

    // This month's revenue
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonthConsultations = consultations.filter(c => 
      c.completedAt && new Date(c.completedAt) >= startOfMonth
    );
    const thisMonth = thisMonthConsultations.reduce((sum, c) => sum + parseFloat(c.price || "0"), 0);

    // Last month's revenue
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    const lastMonthConsultations = consultations.filter(c => 
      c.completedAt && 
      new Date(c.completedAt) >= startOfLastMonth && 
      new Date(c.completedAt) <= endOfLastMonth
    );
    const lastMonth = lastMonthConsultations.reduce((sum, c) => sum + parseFloat(c.price || "0"), 0);

    // Growth percentage
    const growth = lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth) * 100 : 0;

    // Revenue by type
    const byType = ["phone", "video", "deep-dive", "vip-day"].map(type => {
      const typeConsultations = consultations.filter(c => c.consultationType === type);
      return {
        type,
        amount: typeConsultations.reduce((sum, c) => sum + parseFloat(c.price || "0"), 0),
        count: typeConsultations.length
      };
    });

    res.json({
      totalRevenue,
      larryTotal,
      nickTotal,
      thisMonth,
      lastMonth,
      growth,
      byType,
      totalConsultations: consultations.length
    });
  } catch (error) {
    console.error("[Revenue] Error fetching summary:", error);
    res.status(500).json({ error: "Failed to fetch revenue summary" });
  }
});

// ============================================================================
// RECORDINGS
// ============================================================================

// Get all recordings (owner only)
router.get("/recordings", requireOwner, async (req: Request, res: Response) => {
  try {
    const recordings = await db.select().from(sessionRecordings)
      .orderBy(desc(sessionRecordings.recordedAt))
      .limit(100);
    
    res.json(recordings);
  } catch (error) {
    console.error("[Recordings] Error fetching:", error);
    res.status(500).json({ error: "Failed to fetch recordings" });
  }
});

// Save a new recording (owner only)
router.post("/recordings", rateLimitMiddleware(10, 60000, "larryconsultations-4"), requireOwner, async (req: Request, res: Response) => {
  try {
    const recordingSchema = z.object({
      consultationId: z.string().optional(),
      title: z.string().min(1, "Title is required").max(500),
      recordingUrl: z.string().max(2000).optional(),
      duration: z.number().int().optional(),
      fileSize: z.string().optional(),
      transcript: z.string().optional(),
      summary: z.string().optional(),
      recordedAt: z.string().optional(),
    });
    const parsed = recordingSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const data = parsed.data;
    const [recording] = await db.insert(sessionRecordings)
      .values(data)
      .returning();
    
    res.json(recording);
  } catch (error) {
    console.error("[Recordings] Error saving:", error);
    res.status(500).json({ error: "Failed to save recording" });
  }
});

// ============================================================================
// EMAIL TEMPLATES
// ============================================================================

// Get email templates (owner only)
router.get("/email-templates", requireOwner, async (req: Request, res: Response) => {
  try {
    const templates = await db.select().from(larryEmailTemplates)
      .where(eq(larryEmailTemplates.isActive, true))
      .orderBy(larryEmailTemplates.name);
    
    res.json(templates);
  } catch (error) {
    console.error("[Templates] Error fetching:", error);
    res.status(500).json({ error: "Failed to fetch templates" });
  }
});

// Send templated email (owner only)
router.post("/email/send", rateLimitMiddleware(10, 60000, "larryconsultations-5"), requireOwner, async (req: Request, res: Response) => {
  try {
    const emailSchema = z.object({
      to: z.union([z.string().email(), z.array(z.string().email())]),
      subject: z.string().min(1, "Subject is required").max(500),
      body: z.string().min(1, "Body is required"),
      templateId: z.string().optional(),
    });
    const parsed = emailSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { to, subject, body, templateId } = parsed.data;

    const result = await sendEmail({
      to,
      subject,
      html: body.replace(/\n/g, '<br/>')
    });

    if (templateId) {
      await db.update(larryEmailTemplates)
        .set({ 
          timesUsed: sql`${larryEmailTemplates.timesUsed} + 1`,
          lastUsedAt: new Date()
        })
        .where(eq(larryEmailTemplates.id, templateId));
    }

    res.json(result);
  } catch (error) {
    console.error("[Email] Error sending:", error);
    res.status(500).json({ error: "Failed to send email" });
  }
});

// ============================================================================
// SOCIAL MEDIA
// ============================================================================

// Get social connections (owner only)
router.get("/social/connections", requireOwner, async (req: Request, res: Response) => {
  try {
    const connections = await db.select().from(socialMediaConnections);
    res.json(connections);
  } catch (error) {
    console.error("[Social] Error fetching:", error);
    res.status(500).json({ error: "Failed to fetch connections" });
  }
});

// ============================================================================
// LARRY'S CONTENT EMPIRE - Content Management
// ============================================================================

// Get all content items (owner only)
router.get("/content", requireOwner, async (req: Request, res: Response) => {
  try {
    const { type, status, monetization } = req.query;
    
    let query = db.select().from(larrysContentItems);
    
    const items = await query.orderBy(desc(larrysContentItems.updatedAt)).limit(200);
    
    // Filter in memory for now (can optimize with dynamic where later)
    let filtered = items;
    if (type && type !== 'all') {
      filtered = filtered.filter(item => item.type === type);
    }
    if (status && status !== 'all') {
      filtered = filtered.filter(item => item.status === status);
    }
    if (monetization && monetization !== 'all') {
      filtered = filtered.filter(item => item.monetization === monetization);
    }
    
    res.json(filtered);
  } catch (error) {
    console.error("[Content] Error fetching:", error);
    res.status(500).json({ error: "Failed to fetch content items" });
  }
});

// Get single content item (owner only)
router.get("/content/:id", requireOwner, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const [item] = await db.select().from(larrysContentItems).where(eq(larrysContentItems.id, id));
    
    if (!item) {
      return res.status(404).json({ error: "Content item not found" });
    }
    
    res.json(item);
  } catch (error) {
    console.error("[Content] Error fetching item:", error);
    res.status(500).json({ error: "Failed to fetch content item" });
  }
});

// Create content item (owner only)
router.post("/content", rateLimitMiddleware(10, 60000, "larryconsultations-6"), requireOwner, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const contentSchema = z.object({
      title: z.string().min(1, "Title is required").max(500),
      description: z.string().max(5000).optional(),
      type: z.string().min(1, "Type is required").max(50),
      monetization: z.string().max(50).optional(),
      price: z.union([z.string(), z.number()]).optional(),
      category: z.string().max(100).optional(),
      tags: z.array(z.string()).optional(),
      status: z.string().max(50).optional(),
      content: z.string().optional(),
      excerpt: z.string().max(2000).optional(),
      externalLink: z.string().max(2000).optional(),
      fileUrl: z.string().max(2000).optional(),
      thumbnailUrl: z.string().max(2000).optional(),
    });
    const parsed = contentSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { title, description, type, monetization, price, category, tags, status, content, excerpt, externalLink, fileUrl, thumbnailUrl } = parsed.data;
    
    const [newItem] = await db.insert(larrysContentItems).values({
      title,
      description,
      type,
      monetization: monetization || "free",
      price: price ? String(price) : null,
      category,
      tags: tags || [],
      status: status || "draft",
      content,
      excerpt,
      externalLink,
      fileUrl,
      thumbnailUrl,
      createdBy: user?.email?.includes("larry") ? "larry" : "nick",
      lastEditedBy: user?.email?.includes("larry") ? "larry" : "nick",
    }).returning();
    
    res.json(newItem);
  } catch (error) {
    console.error("[Content] Error creating:", error);
    res.status(500).json({ error: "Failed to create content item" });
  }
});

// Update content item (owner only)
router.patch("/content/:id", rateLimitMiddleware(20, 60000, "larryconsultations-7"), requireOwner, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = (req as any).user;
    const updates = req.body;
    
    // Convert price to string if present
    if (updates.price !== undefined) {
      updates.price = updates.price ? String(updates.price) : null;
    }
    
    // Set publishedAt if status changed to published
    if (updates.status === "published") {
      updates.publishedAt = new Date();
    }
    
    updates.lastEditedBy = user?.email?.includes("larry") ? "larry" : "nick";
    updates.updatedAt = new Date();
    
    const [updated] = await db.update(larrysContentItems)
      .set(updates)
      .where(eq(larrysContentItems.id, id))
      .returning();
    
    if (!updated) {
      return res.status(404).json({ error: "Content item not found" });
    }
    
    res.json(updated);
  } catch (error) {
    console.error("[Content] Error updating:", error);
    res.status(500).json({ error: "Failed to update content item" });
  }
});

// Delete content item (owner only)
router.delete("/content/:id", rateLimitMiddleware(20, 60000, "larryconsultations-8"), requireOwner, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const [deleted] = await db.delete(larrysContentItems)
      .where(eq(larrysContentItems.id, id))
      .returning();
    
    if (!deleted) {
      return res.status(404).json({ error: "Content item not found" });
    }
    
    res.json({ success: true, deleted });
  } catch (error) {
    console.error("[Content] Error deleting:", error);
    res.status(500).json({ error: "Failed to delete content item" });
  }
});

// Get content stats summary (owner only)
router.get("/content/stats/summary", requireOwner, async (req: Request, res: Response) => {
  try {
    const items = await db.select().from(larrysContentItems);
    
    const stats = {
      totalItems: items.length,
      published: items.filter(i => i.status === "published").length,
      drafts: items.filter(i => i.status === "draft").length,
      inReview: items.filter(i => i.status === "review").length,
      totalViews: items.reduce((sum, i) => sum + (i.views || 0), 0),
      totalRevenue: items.reduce((sum, i) => sum + parseFloat(String(i.revenue || 0)), 0),
      byType: {
        blog: items.filter(i => i.type === "blog").length,
        course: items.filter(i => i.type === "course").length,
        book: items.filter(i => i.type === "book").length,
        document: items.filter(i => i.type === "document").length,
        product: items.filter(i => i.type === "product").length,
        landing: items.filter(i => i.type === "landing").length,
        consultation: items.filter(i => i.type === "consultation").length,
      },
      byMonetization: {
        free: items.filter(i => i.monetization === "free").length,
        preview: items.filter(i => i.monetization === "preview").length,
        paid: items.filter(i => i.monetization === "paid").length,
        subscription: items.filter(i => i.monetization === "subscription").length,
      }
    };
    
    res.json(stats);
  } catch (error) {
    console.error("[Content Stats] Error:", error);
    res.status(500).json({ error: "Failed to fetch content stats" });
  }
});

export default router;
