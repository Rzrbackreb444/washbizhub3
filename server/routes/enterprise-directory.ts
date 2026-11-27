import { getErrorMessage } from "../utils/errors";
import { Router } from "express";
import { db } from "../db";
import { storage } from "../storage";
import { requireAuth } from "../services/unified-auth";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { readClientIdFromRequest } from "./homepage-analytics";
import { z } from "zod";
import crypto from "crypto";
import Stripe from "stripe";
import {
  businessListings,
  businessListingCategories,
  businessListingInquiries,
  businessListingAnalytics,
  savedItems,
  recentlyViewed,
  designServiceCatalog,
  designQuotes,
  designOrders,
  insertBusinessListingSchema,
  insertBusinessListingInquirySchema,
  insertDesignQuoteSchema,
  insertDesignOrderSchema,
  affiliateClicks,
  insertAffiliateClickSchema,
  partsCatalog,
  inventoryItems,
  inventoryUsage,
  purchaseOrders,
  insertPartsCatalogSchema,
  insertInventoryItemSchema,
  insertInventoryUsageSchema,
  insertPurchaseOrderSchema,
  insertDashboardLayoutSchema,
  enterpriseDistributors,
  distributorBranding,
  distributorSettings,
  distributorUsers,
  distributorCustomers,
  enterpriseFleetAssets,
  enterpriseServiceTickets,
  distributorParts,
  enterprisePricingPlans,
  savedSearches,
} from "@shared/schema";
import { eq, or, and, desc, asc, sql, ilike, gte, inArray } from "drizzle-orm";

const router = Router();

const isProduction = process.env.NODE_ENV === 'production' || process.env.REPLIT_DEPLOYMENT === '1';
let stripe: Stripe | null = null;
if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2024-06-20" as any,
  });
}

async function getCurrentUser(req: any): Promise<{ userId: string; user: any; isAdmin: boolean } | null> {
  if (!req.user) return null;
  const userSub = (req.user as any)?.claims?.sub || req.user?.sub;
  if (!userSub) return null;
  const userId = req.user?.sub || (req.user as any)?.claims?.sub;
  const user = await storage.getUser(userId);
  if (!user) return null;
  return { userId, user, isAdmin: user.isAdmin || false };
}

function generateDirectorySlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
}

router.get("/directory/categories", async (req, res) => {
  try {
    const categories = await db
      .select()
      .from(businessListingCategories)
      .where(eq(businessListingCategories.isActive, true))
      .orderBy(businessListingCategories.sortOrder, businessListingCategories.name);
    
    res.json(categories);
  } catch (error: unknown) {
    console.error("Error fetching directory categories:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch categories" });
  }
});

router.get("/directory/listings", async (req, res) => {
  try {
    const { category, city, state, tier, search } = req.query;
    let { limit = "20", offset = "0" } = req.query;
    
    const parsedLimit = Math.min(parseInt(limit as string) || 20, 50);
    const parsedOffset = parseInt(offset as string) || 0;
    
    const conditions: any[] = [eq(businessListings.status, "active")];
    
    if (category && category !== "all") {
      conditions.push(eq(businessListings.categoryId, category as string));
    }
    if (city) {
      conditions.push(sql`${businessListings.city} ILIKE ${city}`);
    }
    if (state) {
      conditions.push(sql`${businessListings.state} ILIKE ${state}`);
    }
    if (tier && tier !== "all") {
      conditions.push(eq(businessListings.tier, tier as string));
    }
    if (search) {
      conditions.push(
        or(
          sql`${businessListings.businessName} ILIKE ${'%' + search + '%'}`,
          sql`${businessListings.description} ILIKE ${'%' + search + '%'}`,
          sql`${businessListings.city} ILIKE ${'%' + search + '%'}`
        )
      );
    }
    
    const whereClause = conditions.length > 0 
      ? and(...conditions) 
      : undefined;
    
    const listings = await db
      .select()
      .from(businessListings)
      .where(whereClause)
      .orderBy(
        desc(businessListings.isPrioritySearch),
        desc(businessListings.isFeatured),
        desc(businessListings.createdAt)
      )
      .limit(parsedLimit)
      .offset(parsedOffset);
    
    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(businessListings)
      .where(whereClause);
    
    res.json({
      listings,
      total: countResult?.count || 0,
      limit: parsedLimit,
      offset: parsedOffset
    });
  } catch (error: unknown) {
    console.error("Error fetching directory listings:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch listings" });
  }
});

router.get("/directory/listings/featured", async (req, res) => {
  try {
    let { limit = "6" } = req.query;
    const parsedLimit = Math.min(parseInt(limit as string) || 6, 20);
    
    const featured = await db
      .select()
      .from(businessListings)
      .where(
        and(
          eq(businessListings.status, "active"),
          eq(businessListings.isFeatured, true)
        )
      )
      .orderBy(desc(businessListings.isHomepageHero), desc(businessListings.createdAt))
      .limit(parsedLimit);
    
    res.json(featured);
  } catch (error: unknown) {
    console.error("Error fetching featured listings:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch featured listings" });
  }
});

router.get("/directory/listings/:slug", async (req, res) => {
  try {
    const { slug } = req.params;
    
    const [listing] = await db
      .select()
      .from(businessListings)
      .where(eq(businessListings.slug, slug));
    
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }
    
    await db
      .update(businessListings)
      .set({ viewCount: sql`${businessListings.viewCount} + 1` })
      .where(eq(businessListings.id, listing.id));
    
    const [category] = listing.categoryId ? await db
      .select()
      .from(businessListingCategories)
      .where(eq(businessListingCategories.id, listing.categoryId)) : [null];
    
    res.json({ ...listing, category });
  } catch (error: unknown) {
    console.error("Error fetching listing by slug:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch listing" });
  }
});

router.post("/directory/listings/:id/track", rateLimitMiddleware(30, 60000, "dir-track"), async (req, res) => {
  try {
    const { id } = req.params;
    const bodySchema = z.object({ type: z.enum(["website", "phone", "email"]), source: z.string().max(200).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid click type. Must be website, phone, or email" });
    const { type, source } = parsed.data;
    
    const [listing] = await db
      .select()
      .from(businessListings)
      .where(eq(businessListings.id, id));
    
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }
    
    await db
      .update(businessListings)
      .set({ clickCount: sql`${businessListings.clickCount} + 1` })
      .where(eq(businessListings.id, id));
    
    if (listing.showAnalytics) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const [existingAnalytics] = await db
        .select()
        .from(businessListingAnalytics)
        .where(
          and(
            eq(businessListingAnalytics.listingId, id),
            sql`DATE(${businessListingAnalytics.date}) = DATE(${today})`
          )
        );
      
      if (existingAnalytics) {
        await db
          .update(businessListingAnalytics)
          .set({ clicks: sql`${businessListingAnalytics.clicks} + 1` })
          .where(eq(businessListingAnalytics.id, existingAnalytics.id));
      } else {
        await db.insert(businessListingAnalytics).values({
          listingId: id,
          date: today,
          clicks: 1,
          source: source || "directory"
        });
      }
    }
    
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("Error tracking click:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to track click" });
  }
});

router.post("/directory/inquiries", rateLimitMiddleware(10, 60000, "dir-inquiry"), async (req, res) => {
  try {
    const validated = insertBusinessListingInquirySchema.parse(req.body);

    const [listing] = await db
      .select()
      .from(businessListings)
      .where(eq(businessListings.id, validated.listingId));

    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    const visitorClientId = (validated as any).clientId || readClientIdFromRequest(req);
    const [inquiry] = await db.insert(businessListingInquiries).values({
      ...validated,
      clientId: visitorClientId || undefined,
    }).returning();
    
    await db
      .update(businessListings)
      .set({ inquiryCount: sql`${businessListings.inquiryCount} + 1` })
      .where(eq(businessListings.id, validated.listingId));
    
    if (listing.showAnalytics) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const [existingAnalytics] = await db
        .select()
        .from(businessListingAnalytics)
        .where(
          and(
            eq(businessListingAnalytics.listingId, validated.listingId),
            sql`DATE(${businessListingAnalytics.date}) = DATE(${today})`
          )
        );
      
      if (existingAnalytics) {
        await db
          .update(businessListingAnalytics)
          .set({ inquiries: sql`${businessListingAnalytics.inquiries} + 1` })
          .where(eq(businessListingAnalytics.id, existingAnalytics.id));
      } else {
        await db.insert(businessListingAnalytics).values({
          listingId: validated.listingId,
          date: today,
          inquiries: 1,
          source: validated.source || "directory"
        });
      }
    }
    
    res.json(inquiry);
  } catch (error: unknown) {
    console.error("Error submitting inquiry:", error);
    res.status(400).json({ error: getErrorMessage(error) || "Failed to submit inquiry" });
  }
});

router.get("/directory/my-listings", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const listings = await db
      .select()
      .from(businessListings)
      .where(eq(businessListings.ownerId, currentUser.userId))
      .orderBy(desc(businessListings.createdAt));
    
    res.json(listings);
  } catch (error: unknown) {
    console.error("Error fetching user listings:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch your listings" });
  }
});

router.post("/directory/listings", rateLimitMiddleware(10, 60000, "dir-listing-create"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const validated = insertBusinessListingSchema.parse(req.body);
    const slug = generateDirectorySlug(validated.businessName);
    
    const [listing] = await db.insert(businessListings).values({
      ...validated,
      ownerId: currentUser.userId,
      ownerEmail: validated.ownerEmail || currentUser.user.email || "",
      slug,
      tier: "free",
      status: "pending"
    }).returning();
    
    res.json(listing);
  } catch (error: unknown) {
    console.error("Error creating listing:", error);
    res.status(400).json({ error: getErrorMessage(error) || "Failed to create listing" });
  }
});

router.put("/directory/listings/:id", requireAuth, rateLimitMiddleware(20, 60000, "dir-listing-edit"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const { id } = req.params;
    
    const [existing] = await db
      .select()
      .from(businessListings)
      .where(eq(businessListings.id, id));
    
    if (!existing) {
      return res.status(404).json({ error: "Listing not found" });
    }
    
    if (existing.ownerId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only edit your own listings" });
    }
    
    const validated = insertBusinessListingSchema.partial().parse(req.body);
    
    const [updated] = await db
      .update(businessListings)
      .set({
        ...validated,
        updatedAt: new Date()
      })
      .where(eq(businessListings.id, id))
      .returning();
    
    res.json(updated);
  } catch (error: unknown) {
    console.error("Error updating listing:", error);
    res.status(400).json({ error: getErrorMessage(error) || "Failed to update listing" });
  }
});

router.get("/directory/listings/:id/analytics", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const { id } = req.params;
    const { days = "30" } = req.query;
    const parsedDays = Math.min(parseInt(days as string) || 30, 90);
    
    const [listing] = await db
      .select()
      .from(businessListings)
      .where(eq(businessListings.id, id));
    
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }
    
    if (listing.ownerId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only view analytics for your own listings" });
    }
    
    if (!listing.showAnalytics && listing.tier === "free") {
      return res.status(403).json({ 
        error: "Analytics not available",
        message: "Upgrade to Boost tier or higher to access detailed analytics",
        upgradeUrl: `/directory/upgrade/${id}`
      });
    }
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parsedDays);
    
    const analytics = await db
      .select()
      .from(businessListingAnalytics)
      .where(
        and(
          eq(businessListingAnalytics.listingId, id),
          sql`${businessListingAnalytics.date} >= ${startDate}`
        )
      )
      .orderBy(desc(businessListingAnalytics.date));
    
    const totals = {
      views: listing.viewCount || 0,
      clicks: listing.clickCount || 0,
      inquiries: listing.inquiryCount || 0
    };
    
    res.json({
      listing: {
        id: listing.id,
        businessName: listing.businessName,
        tier: listing.tier
      },
      totals,
      dailyStats: analytics,
      periodDays: parsedDays
    });
  } catch (error: unknown) {
    console.error("Error fetching listing analytics:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

const DIRECTORY_TIER_PRICING: Record<string, { priceId: string; name: string; amount: number }> = {
  boost: {
    priceId: process.env.STRIPE_DIRECTORY_BOOST_PRICE_ID || "",
    name: "Boost",
    amount: 2900
  },
  spotlight: {
    priceId: process.env.STRIPE_DIRECTORY_SPOTLIGHT_PRICE_ID || "",
    name: "Spotlight",
    amount: 7900
  },
  pro: {
    priceId: process.env.STRIPE_DIRECTORY_PRO_PRICE_ID || "",
    name: "Pro",
    amount: 14900
  }
};

router.post("/directory/listings/:id/upgrade", requireAuth, rateLimitMiddleware(10, 60000, "dir-upgrade"), async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment processing is not configured" });
    }
    
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const { id } = req.params;
    const bodySchema = z.object({ tier: z.enum(["boost", "spotlight", "pro"]), successUrl: z.string().url().max(2000).optional(), cancelUrl: z.string().url().max(2000).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid tier. Must be boost, spotlight, or pro" });
    const { tier, successUrl, cancelUrl } = parsed.data;
    
    const [listing] = await db
      .select()
      .from(businessListings)
      .where(eq(businessListings.id, id));
    
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }
    
    if (listing.ownerId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only upgrade your own listings" });
    }
    
    const pricing = DIRECTORY_TIER_PRICING[tier];
    if (!pricing.priceId) {
      return res.status(503).json({ error: `Pricing for ${tier} tier is not configured` });
    }
    
    let customerId = listing.stripeCustomerId;
    if (!customerId && currentUser.user.stripeCustomerId) {
      customerId = currentUser.user.stripeCustomerId;
    }
    
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: currentUser.user.email || listing.ownerEmail,
        metadata: {
          userId: currentUser.userId,
          listingId: id
        }
      });
      customerId = customer.id;
      
      await db
        .update(businessListings)
        .set({ stripeCustomerId: customerId })
        .where(eq(businessListings.id, id));
    }
    
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [
        {
          price: pricing.priceId,
          quantity: 1
        }
      ],
      success_url: successUrl || `${req.headers.origin}/directory/upgrade-success?session_id={CHECKOUT_SESSION_ID}&listing_id=${id}`,
      cancel_url: cancelUrl || `${req.headers.origin}/directory/${listing.slug}`,
      metadata: {
        listingId: id,
        tier,
        userId: currentUser.userId
      },
      subscription_data: {
        metadata: {
          listingId: id,
          tier,
          userId: currentUser.userId
        }
      }
    });
    
    res.json({ 
      checkoutUrl: session.url,
      sessionId: session.id
    });
  } catch (error: unknown) {
    console.error("Error creating checkout session:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to create checkout session" });
  }
});

router.get("/marketplace/listings", async (req, res) => {
  try {
    const { category, status = 'approved', limit = 50 } = req.query;
    const statusStr = String(status);
    const limitNum = Number(limit);
    
    let result;
    if (category && category !== 'all') {
      const categoryStr = String(category);
      result = await db.execute(sql`
        SELECT * FROM marketplace_listings 
        WHERE status = ${statusStr} AND category = ${categoryStr}
        ORDER BY featured DESC, created_at DESC 
        LIMIT ${limitNum}
      `);
    } else {
      result = await db.execute(sql`
        SELECT * FROM marketplace_listings 
        WHERE status = ${statusStr}
        ORDER BY featured DESC, created_at DESC 
        LIMIT ${limitNum}
      `);
    }
    
    res.json(result.rows || []);
  } catch (error: unknown) {
    console.error("Error fetching marketplace listings:", error);
    res.status(500).json({ error: "Failed to fetch listings" });
  }
});

router.get("/marketplace/listings/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.execute(
      sql`SELECT * FROM marketplace_listings WHERE id = ${id}`
    );
    
    if (!result.rows?.length) {
      return res.status(404).json({ error: "Listing not found" });
    }
    
    await db.execute(
      sql`UPDATE marketplace_listings SET views = views + 1 WHERE id = ${id}`
    );
    
    res.json(result.rows[0]);
  } catch (error: unknown) {
    console.error("Error fetching listing:", error);
    res.status(500).json({ error: "Failed to fetch listing" });
  }
});

router.post("/marketplace/listings", rateLimitMiddleware(10, 60000, "mkt-listings"), async (req, res) => {
  try {
    const mktSchema = z.object({ sellerName: z.string().min(1).max(200), sellerEmail: z.string().email().max(254), sellerPhone: z.string().max(30).optional(), title: z.string().min(1).max(500), description: z.string().min(1).max(5000), category: z.string().min(1).max(100), subcategory: z.string().max(100).optional(), price: z.any().optional(), priceType: z.string().max(50).optional(), city: z.string().max(200).optional(), state: z.string().max(100).optional(), country: z.string().max(50).optional(), zipCode: z.string().max(20).optional(), manufacturer: z.string().max(200).optional(), model: z.string().max(200).optional(), yearMade: z.any().optional(), quantity: z.any().optional(), condition: z.string().max(50).optional(), images: z.array(z.string()).optional() });
    const mkp = mktSchema.safeParse(req.body);
    if (!mkp.success) return res.status(400).json({ error: mkp.error.issues[0]?.message || "Missing required fields" });
    const { sellerName, sellerEmail, sellerPhone, title, description, category, subcategory, price, priceType, city, state, country, zipCode, manufacturer, model, yearMade, quantity, condition, images } = mkp.data;
    
    const approvalToken = crypto.randomBytes(32).toString('hex');
    
    const imagesArray = images && images.length > 0 ? images : [];
    const imagesJson = JSON.stringify(imagesArray);
    
    const result = await db.execute(sql`
      INSERT INTO marketplace_listings (
        seller_name, seller_email, seller_phone,
        title, description, category, subcategory,
        price, price_type, city, state, country, zip_code,
        manufacturer, model, year_made, quantity, condition,
        images, approval_token, status
      ) VALUES (
        ${sellerName}, ${sellerEmail}, ${sellerPhone || null},
        ${title}, ${description}, ${category}, ${subcategory || null},
        ${price ? Number(price) : null}, ${priceType || 'fixed'}, ${city || null}, ${state || null}, ${country || 'USA'}, ${zipCode || null},
        ${manufacturer || null}, ${model || null}, ${yearMade ? Number(yearMade) : null}, ${quantity ? Number(quantity) : 1}, ${condition || null},
        ARRAY[]::text[], ${approvalToken}, 'pending'
      )
      RETURNING id
    `);
    
    const listingId = result.rows?.[0]?.id;
    const baseUrl = process.env.BASE_URL || 'https://washbizhub.com';
    const approveUrl = `${baseUrl}/api/marketplace/approve/${approvalToken}`;
    const denyUrl = `${baseUrl}/api/marketplace/deny/${approvalToken}`;
    
    const ownerSmsEmail = '4792769325@txt.att.net';
    const ownerEmail = 'info@washbizhub.com';
    
    try {
      const { Resend } = await import('resend');
      const resend = new Resend(process.env.RESEND_API_KEY);
      
      await resend.emails.send({
        from: 'WashBizHub <listings@washbizhub.com>',
        to: ownerSmsEmail,
        subject: 'New Listing',
        text: `NEW: "${title}" - ${category} from ${sellerName}. Approve: ${approveUrl.substring(0, 50)}...`
      });
      
      await resend.emails.send({
        from: 'WashBizHub Marketplace <listings@washbizhub.com>',
        to: ownerEmail,
        subject: `[ACTION REQUIRED] New Marketplace Listing: ${title}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #001F3F 0%, #0d4f8b 100%); padding: 20px; text-align: center;">
              <h1 style="color: #b8860b; margin: 0;">New Marketplace Listing</h1>
            </div>
            
            <div style="padding: 20px; background: #f5f5f5;">
              <h2 style="color: #001F3F; margin-top: 0;">${title}</h2>
              
              <table style="width: 100%; border-collapse: collapse;">
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #ddd;"><strong>Category:</strong></td><td>${category}${subcategory ? ` > ${subcategory}` : ''}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #ddd;"><strong>Seller:</strong></td><td>${sellerName}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #ddd;"><strong>Email:</strong></td><td>${sellerEmail}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #ddd;"><strong>Phone:</strong></td><td>${sellerPhone || 'Not provided'}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #ddd;"><strong>Location:</strong></td><td>${city || ''} ${state || ''} ${zipCode || ''}</td></tr>
                <tr><td style="padding: 8px 0; border-bottom: 1px solid #ddd;"><strong>Price:</strong></td><td>${price ? `$${Number(price).toLocaleString()}` : 'Call for pricing'}</td></tr>
              </table>
              
              <div style="margin: 20px 0; padding: 15px; background: white; border-radius: 5px;">
                <strong>Description:</strong>
                <p style="margin: 10px 0 0;">${description}</p>
              </div>
              
              ${manufacturer ? `<p><strong>Manufacturer:</strong> ${manufacturer}</p>` : ''}
              ${model ? `<p><strong>Model:</strong> ${model}</p>` : ''}
              ${yearMade ? `<p><strong>Year:</strong> ${yearMade}</p>` : ''}
              ${condition ? `<p><strong>Condition:</strong> ${condition}</p>` : ''}
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${approveUrl}" style="display: inline-block; background: #28a745; color: white; padding: 15px 40px; text-decoration: none; border-radius: 5px; margin: 5px; font-weight: bold;">
                  APPROVE
                </a>
                <a href="${denyUrl}" style="display: inline-block; background: #dc3545; color: white; padding: 15px 40px; text-decoration: none; border-radius: 5px; margin: 5px; font-weight: bold;">
                  DENY
                </a>
              </div>
            </div>
            
            <div style="background: #001F3F; color: white; padding: 15px; text-align: center; font-size: 12px;">
              WashBizHub Marketplace - Equipment, Services & Businesses for Sale
            </div>
          </div>
        `
      });
      
    } catch (emailError) {
      console.error("Failed to send notifications:", emailError);
    }
    
    res.json({ 
      success: true, 
      listingId,
      message: "Listing submitted successfully! You'll receive an email once it's approved."
    });
  } catch (error: unknown) {
    console.error("Error creating marketplace listing:", error);
    res.status(500).json({ error: "Failed to create listing" });
  }
});

router.get("/marketplace/approve/:token", async (req, res) => {
  try {
    const { token } = req.params;
    
    const result = await db.execute(sql`
      UPDATE marketplace_listings 
      SET status = 'approved', approved_at = NOW(), expires_at = NOW() + INTERVAL '90 days'
      WHERE approval_token = ${token} AND status = 'pending'
      RETURNING id, title, seller_email, seller_name
    `);
    
    if (!result.rows?.length) {
      return res.send(`
        <html>
          <head><title>Already Processed</title></head>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h1>Listing Already Processed</h1>
            <p>This listing has already been approved or denied.</p>
            <a href="/" style="color: #b8860b;">Return to WashBizHub</a>
          </body>
        </html>
      `);
    }
    
    const listing = result.rows[0];
    
    try {
      const { Resend } = await import('resend');
      const resend = new Resend(process.env.RESEND_API_KEY);
      
      await resend.emails.send({
        from: 'WashBizHub Marketplace <listings@washbizhub.com>',
        to: listing.seller_email,
        subject: `Your listing "${listing.title}" has been approved!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #001F3F 0%, #0d4f8b 100%); padding: 20px; text-align: center;">
              <h1 style="color: #b8860b; margin: 0;">Listing Approved!</h1>
            </div>
            <div style="padding: 20px;">
              <p>Hi ${listing.seller_name},</p>
              <p>Great news! Your listing "<strong>${listing.title}</strong>" has been approved and is now live on the WashBizHub Marketplace.</p>
              <p style="text-align: center; margin: 30px 0;">
                <a href="https://washbizhub.com/marketplace" style="background: #b8860b; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px;">
                  View Your Listing
                </a>
              </p>
              <p>Your listing will be active for 90 days. We'll notify you before it expires.</p>
              <p>Thanks for using WashBizHub!</p>
            </div>
          </div>
        `
      });
    } catch (e) {
      console.error("Failed to send approval email:", e);
    }
    
    res.send(`
      <html>
        <head>
          <title>Listing Approved</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: #f5f5f5; }
            .card { background: white; max-width: 500px; margin: 0 auto; padding: 40px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            h1 { color: #28a745; }
            a { color: #b8860b; }
          </style>
        </head>
        <body>
          <div class="card">
            <h1>Listing Approved!</h1>
            <p><strong>"${listing.title}"</strong> is now live on the marketplace.</p>
            <p>The seller has been notified via email.</p>
            <p style="margin-top: 30px;"><a href="/marketplace">View Marketplace</a></p>
          </div>
        </body>
      </html>
    `);
  } catch (error: unknown) {
    console.error("Error approving listing:", error);
    res.status(500).send("Error processing approval");
  }
});

router.get("/marketplace/deny/:token", async (req, res) => {
  try {
    const { token } = req.params;
    const reason = req.query.reason || "Did not meet marketplace guidelines";
    
    const result = await db.execute(sql`
      UPDATE marketplace_listings 
      SET status = 'denied', denial_reason = ${reason as string}
      WHERE approval_token = ${token} AND status = 'pending'
      RETURNING id, title, seller_email, seller_name
    `);
    
    if (!result.rows?.length) {
      return res.send(`
        <html>
          <head><title>Already Processed</title></head>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h1>Listing Already Processed</h1>
            <p>This listing has already been approved or denied.</p>
            <a href="/" style="color: #b8860b;">Return to WashBizHub</a>
          </body>
        </html>
      `);
    }
    
    const listing = result.rows[0];
    
    try {
      const { Resend } = await import('resend');
      const resend = new Resend(process.env.RESEND_API_KEY);
      
      await resend.emails.send({
        from: 'WashBizHub Marketplace <listings@washbizhub.com>',
        to: listing.seller_email,
        subject: `Update on your listing "${listing.title}"`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: #001F3F; padding: 20px; text-align: center;">
              <h1 style="color: white; margin: 0;">Listing Update</h1>
            </div>
            <div style="padding: 20px;">
              <p>Hi ${listing.seller_name},</p>
              <p>Unfortunately, your listing "<strong>${listing.title}</strong>" was not approved for our marketplace.</p>
              <p><strong>Reason:</strong> ${reason}</p>
              <p>If you believe this was an error or have questions, please reply to this email or contact us at listings@washbizhub.com.</p>
              <p>Thanks for your interest in WashBizHub!</p>
            </div>
          </div>
        `
      });
    } catch (e) {
      console.error("Failed to send denial email:", e);
    }
    
    res.send(`
      <html>
        <head>
          <title>Listing Denied</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: #f5f5f5; }
            .card { background: white; max-width: 500px; margin: 0 auto; padding: 40px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            h1 { color: #dc3545; }
            a { color: #b8860b; }
          </style>
        </head>
        <body>
          <div class="card">
            <h1>Listing Denied</h1>
            <p><strong>"${listing.title}"</strong> has been removed.</p>
            <p>The seller has been notified via email.</p>
            <p style="margin-top: 30px;"><a href="/marketplace">View Marketplace</a></p>
          </div>
        </body>
      </html>
    `);
  } catch (error: unknown) {
    console.error("Error denying listing:", error);
    res.status(500).send("Error processing denial");
  }
});

router.get("/marketplace/admin/pending", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const result = await db.execute(sql`
      SELECT * FROM marketplace_listings 
      WHERE status = 'pending'
      ORDER BY created_at DESC
    `);
    
    res.json(result.rows || []);
  } catch (error: unknown) {
    console.error("Error fetching pending listings:", error);
    res.status(500).json({ error: "Failed to fetch pending listings" });
  }
});

router.get("/marketplace/categories", async (req, res) => {
  try {
    const result = await db.execute(sql`
      SELECT category, subcategory, COUNT(*) as count
      FROM marketplace_listings 
      WHERE status = 'approved'
      GROUP BY category, subcategory
      ORDER BY category, subcategory
    `);
    
    res.json(result.rows || []);
  } catch (error: unknown) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

router.get("/buyer/saved-searches", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const searches = await storage.getSavedSearches(user.userId);
    res.json(searches);
  } catch (error: unknown) {
    console.error("Error fetching saved searches:", error);
    res.status(500).json({ error: "Failed to fetch saved searches" });
  }
});

router.post("/buyer/saved-searches", requireAuth, rateLimitMiddleware(20, 60000, "buyer-search-save"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const bodySchema = z.object({ name: z.string().min(1).max(200), filters: z.any(), alertFrequency: z.enum(["daily", "weekly", "instant"]).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { name, filters, alertFrequency } = parsed.data;
    const search = await storage.createSavedSearch({
      userId: user.userId,
      name,
      filters,
      alertFrequency: alertFrequency || "daily",
      isActive: true
    });
    
    res.json(search);
  } catch (error: unknown) {
    console.error("Error creating saved search:", error);
    res.status(500).json({ error: "Failed to create saved search" });
  }
});

router.put("/buyer/saved-searches/:id", requireAuth, rateLimitMiddleware(20, 60000, "buyer-search-edit"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const existing = await storage.getSavedSearch(req.params.id);
    if (!existing || existing.userId !== user.userId) {
      return res.status(404).json({ error: "Search not found" });
    }
    
    const updated = await storage.updateSavedSearch(req.params.id, req.body);
    res.json(updated);
  } catch (error: unknown) {
    console.error("Error updating saved search:", error);
    res.status(500).json({ error: "Failed to update saved search" });
  }
});

router.delete("/buyer/saved-searches/:id", requireAuth, rateLimitMiddleware(20, 60000, "buyer-search-del"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const existing = await storage.getSavedSearch(req.params.id);
    if (!existing || existing.userId !== user.userId) {
      return res.status(404).json({ error: "Search not found" });
    }
    
    await storage.deleteSavedSearch(req.params.id);
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("Error deleting saved search:", error);
    res.status(500).json({ error: "Failed to delete saved search" });
  }
});

router.get("/buyer/favorites", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const favorites = await storage.getFavoriteListingsWithDetails(user.userId);
    res.json(favorites);
  } catch (error: unknown) {
    console.error("Error fetching favorites:", error);
    res.status(500).json({ error: "Failed to fetch favorites" });
  }
});

router.post("/buyer/favorites/:listingId", requireAuth, rateLimitMiddleware(20, 60000, "buyer-fav-add"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const { listingId } = req.params;
    const bodySchema = z.object({ notes: z.string().max(2000).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { notes } = parsed.data;
    
    const isFavorited = await storage.isListingFavorited(user.userId, listingId);
    if (isFavorited) {
      return res.status(400).json({ error: "Already favorited" });
    }
    
    const favorite = await storage.addFavoriteListing({
      userId: user.userId,
      listingId,
      notes
    });
    
    res.json(favorite);
  } catch (error: unknown) {
    console.error("Error adding favorite:", error);
    res.status(500).json({ error: "Failed to add favorite" });
  }
});

router.delete("/buyer/favorites/:listingId", requireAuth, rateLimitMiddleware(20, 60000, "buyer-fav-del"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    await storage.removeFavoriteListing(user.userId, req.params.listingId);
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("Error removing favorite:", error);
    res.status(500).json({ error: "Failed to remove favorite" });
  }
});

router.get("/buyer/favorites/:listingId/check", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const isFavorited = await storage.isListingFavorited(user.userId, req.params.listingId);
    res.json({ isFavorited });
  } catch (error: unknown) {
    console.error("Error checking favorite:", error);
    res.status(500).json({ error: "Failed to check favorite" });
  }
});

router.patch("/buyer/favorites/:listingId/notes", requireAuth, rateLimitMiddleware(20, 60000, "buyer-fav-notes"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const { notes } = req.body;
    const favorite = await storage.updateFavoriteNotes(user.userId, req.params.listingId, notes);
    res.json(favorite);
  } catch (error: unknown) {
    console.error("Error updating favorite notes:", error);
    res.status(500).json({ error: "Failed to update notes" });
  }
});

router.get("/buyer/messages/threads", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const role = (req.query.role as 'buyer' | 'seller') || 'buyer';
    const threads = await storage.getMessageThreads(user.userId, role);
    res.json(threads);
  } catch (error: unknown) {
    console.error("Error fetching message threads:", error);
    res.status(500).json({ error: "Failed to fetch threads" });
  }
});

router.get("/buyer/messages/threads/:threadId", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const thread = await storage.getMessageThread(req.params.threadId);
    if (!thread || (thread.buyerId !== user.userId && thread.sellerId !== user.userId)) {
      return res.status(404).json({ error: "Thread not found" });
    }
    
    const messages = await storage.getMessages(req.params.threadId);
    await storage.markMessagesAsRead(req.params.threadId, user.userId);
    
    res.json({ thread, messages });
  } catch (error: unknown) {
    console.error("Error fetching thread:", error);
    res.status(500).json({ error: "Failed to fetch thread" });
  }
});

router.post("/buyer/messages/threads", requireAuth, rateLimitMiddleware(20, 60000, "buyer-thread-create"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const bodySchema = z.object({ listingId: z.string().min(1).max(200), subject: z.string().max(500).optional(), initialMessage: z.string().max(5000).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { listingId, subject, initialMessage } = parsed.data;
    
    const listing = await storage.getListing(listingId);
    if (!listing || !listing.userId) {
      return res.status(404).json({ error: "Listing not found" });
    }
    
    let thread = await storage.getMessageThreadByListing(listingId, user.userId);
    
    if (!thread) {
      thread = await storage.createMessageThread({
        listingId,
        buyerId: user.userId,
        sellerId: listing.userId,
        status: "active",
        subject
      });
    }
    
    if (initialMessage) {
      await storage.sendMessage({
        threadId: thread.id,
        senderId: user.userId,
        body: initialMessage
      });
    }
    
    res.json(thread);
  } catch (error: unknown) {
    console.error("Error creating thread:", error);
    res.status(500).json({ error: "Failed to create thread" });
  }
});

router.post("/buyer/messages/threads/:threadId", requireAuth, rateLimitMiddleware(20, 60000, "buyer-msg-send"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const thread = await storage.getMessageThread(req.params.threadId);
    if (!thread || (thread.buyerId !== user.userId && thread.sellerId !== user.userId)) {
      return res.status(404).json({ error: "Thread not found" });
    }
    
    const bodySchema = z.object({ body: z.string().min(1).max(10000), attachments: z.array(z.any()).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { body, attachments } = parsed.data;
    const message = await storage.sendMessage({
      threadId: req.params.threadId,
      senderId: user.userId,
      body,
      attachments
    });
    
    res.json(message);
  } catch (error: unknown) {
    console.error("Error sending message:", error);
    res.status(500).json({ error: "Failed to send message" });
  }
});

router.get("/buyer/messages/unread-count", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const role = (req.query.role as 'buyer' | 'seller') || 'buyer';
    const count = await storage.getUnreadMessageCount(user.userId, role);
    res.json({ count });
  } catch (error: unknown) {
    console.error("Error fetching unread count:", error);
    res.status(500).json({ error: "Failed to fetch count" });
  }
});

router.get("/buyer/comparisons", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const comparisons = await storage.getListingComparisons(user.userId);
    res.json(comparisons);
  } catch (error: unknown) {
    console.error("Error fetching comparisons:", error);
    res.status(500).json({ error: "Failed to fetch comparisons" });
  }
});

router.post("/buyer/comparisons", requireAuth, rateLimitMiddleware(20, 60000, "buyer-compare"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const bodySchema = z.object({ name: z.string().min(1).max(200), listingIds: z.array(z.string()).min(2).max(4), notes: z.string().max(2000).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Must compare between 2-4 listings" });
    const { name, listingIds, notes } = parsed.data;
    
    const comparison = await storage.createListingComparison({
      userId: user.userId,
      name,
      listingIds,
      notes
    });
    
    res.json(comparison);
  } catch (error: unknown) {
    console.error("Error creating comparison:", error);
    res.status(500).json({ error: "Failed to create comparison" });
  }
});

router.get("/buyer/comparisons/:id", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const comparison = await storage.getListingComparison(req.params.id);
    if (!comparison || comparison.userId !== user.userId) {
      return res.status(404).json({ error: "Comparison not found" });
    }
    
    const listingsData = await Promise.all(
      comparison.listingIds.map((id: string) => storage.getListing(id))
    );
    
    res.json({ comparison, listings: listingsData.filter(Boolean) });
  } catch (error: unknown) {
    console.error("Error fetching comparison:", error);
    res.status(500).json({ error: "Failed to fetch comparison" });
  }
});

router.delete("/buyer/comparisons/:id", requireAuth, rateLimitMiddleware(20, 60000, "buyer-compare-del"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const comparison = await storage.getListingComparison(req.params.id);
    if (!comparison || comparison.userId !== user.userId) {
      return res.status(404).json({ error: "Comparison not found" });
    }
    
    await storage.deleteListingComparison(req.params.id);
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("Error deleting comparison:", error);
    res.status(500).json({ error: "Failed to delete comparison" });
  }
});

router.post("/buyer/history/track", requireAuth, rateLimitMiddleware(30, 60000, "buyer-track"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const bodySchema = z.object({ listingId: z.string().min(1).max(200), timeSpent: z.number().int().min(0).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { listingId, timeSpent } = parsed.data;
    const history = await storage.trackListingView(user.userId, listingId, timeSpent);
    res.json(history);
  } catch (error: unknown) {
    console.error("Error tracking view:", error);
    res.status(500).json({ error: "Failed to track view" });
  }
});

router.get("/buyer/history/recent", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const limit = parseInt(req.query.limit as string) || 10;
    const history = await storage.getRecentlyViewedListings(user.userId, limit);
    res.json(history);
  } catch (error: unknown) {
    console.error("Error fetching history:", error);
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

router.get("/buyer/due-diligence/:ndaRequestId", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const tasks = await storage.getDueDiligenceTasks(req.params.ndaRequestId);
    res.json(tasks);
  } catch (error: unknown) {
    console.error("Error fetching due diligence tasks:", error);
    res.status(500).json({ error: "Failed to fetch tasks" });
  }
});

router.patch("/buyer/due-diligence/:taskId", requireAuth, rateLimitMiddleware(20, 60000, "buyer-dd-update"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const task = await storage.updateDueDiligenceTask(req.params.taskId, req.body);
    res.json(task);
  } catch (error: unknown) {
    console.error("Error updating task:", error);
    res.status(500).json({ error: "Failed to update task" });
  }
});

router.get("/buyer/dashboard-stats", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const [favorites, savedSearches, threads, recentViews, comparisons] = await Promise.all([
      storage.getFavoriteListings(user.userId),
      storage.getSavedSearches(user.userId),
      storage.getMessageThreads(user.userId, 'buyer'),
      storage.getBuyerListingHistory(user.userId, 5),
      storage.getListingComparisons(user.userId)
    ]);
    
    const unreadMessages = await storage.getUnreadMessageCount(user.userId, 'buyer');
    
    res.json({
      favoritesCount: favorites.length,
      savedSearchesCount: savedSearches.length,
      activeThreadsCount: threads.filter((t: any) => t.status === 'active').length,
      unreadMessages,
      recentViewsCount: recentViews.length,
      comparisonsCount: comparisons.length
    });
  } catch (error: unknown) {
    console.error("Error fetching dashboard stats:", error);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

router.get("/profile/saved", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const { type, pinned } = req.query;
    
    const conditions = [eq(savedItems.userId, user.userId)];
    if (type) {
      conditions.push(eq(savedItems.itemType, type as string));
    }
    if (pinned === 'true') {
      conditions.push(eq(savedItems.pinned, true));
    }
    
    const items = await db.select()
      .from(savedItems)
      .where(and(...conditions))
      .orderBy(desc(savedItems.pinned), desc(savedItems.createdAt));
    
    res.json(items);
  } catch (error: unknown) {
    console.error("Error fetching saved items:", error);
    res.status(500).json({ error: "Failed to fetch saved items" });
  }
});

router.post("/profile/saved", requireAuth, rateLimitMiddleware(20, 60000, "profile-save"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const bodySchema = z.object({ itemType: z.string().min(1).max(100), itemId: z.string().min(1).max(200), itemData: z.any().optional(), title: z.string().min(1).max(500), notes: z.string().max(2000).optional(), pinned: z.boolean().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "itemType, itemId, and title are required" });
    const { itemType, itemId, itemData, title, notes, pinned } = parsed.data;
    
    const [item] = await db.insert(savedItems).values({
      userId: user.userId,
      itemType,
      itemId,
      itemData: itemData || null,
      title,
      notes: notes || null,
      pinned: pinned || false,
    }).returning();
    
    res.status(201).json(item);
  } catch (error: unknown) {
    console.error("Error saving item:", error);
    res.status(500).json({ error: "Failed to save item" });
  }
});

router.delete("/profile/saved/:id", requireAuth, rateLimitMiddleware(20, 60000, "profile-save-del"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const { id } = req.params;
    
    const [deleted] = await db.delete(savedItems)
      .where(and(eq(savedItems.id, id), eq(savedItems.userId, user.userId)))
      .returning();
    
    if (!deleted) {
      return res.status(404).json({ error: "Item not found" });
    }
    
    res.json({ success: true, deleted });
  } catch (error: unknown) {
    console.error("Error deleting saved item:", error);
    res.status(500).json({ error: "Failed to delete saved item" });
  }
});

router.patch("/profile/saved/:id", requireAuth, rateLimitMiddleware(20, 60000, "profile-save-edit"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const { id } = req.params;
    const { notes, pinned, title } = req.body;
    
    const updates: Record<string, any> = {};
    if (notes !== undefined) updates.notes = notes;
    if (pinned !== undefined) updates.pinned = pinned;
    if (title !== undefined) updates.title = title;
    
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "No valid fields to update" });
    }
    
    const [updated] = await db.update(savedItems)
      .set(updates)
      .where(and(eq(savedItems.id, id), eq(savedItems.userId, user.userId)))
      .returning();
    
    if (!updated) {
      return res.status(404).json({ error: "Item not found" });
    }
    
    res.json(updated);
  } catch (error: unknown) {
    console.error("Error updating saved item:", error);
    res.status(500).json({ error: "Failed to update saved item" });
  }
});

router.get("/profile/recent", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    const { type } = req.query;
    
    const conditions = [eq(recentlyViewed.userId, user.userId)];
    if (type) {
      conditions.push(eq(recentlyViewed.itemType, type as string));
    }
    
    const items = await db.select()
      .from(recentlyViewed)
      .where(and(...conditions))
      .orderBy(desc(recentlyViewed.viewedAt))
      .limit(limit);
    
    res.json(items);
  } catch (error: unknown) {
    console.error("Error fetching recently viewed:", error);
    res.status(500).json({ error: "Failed to fetch recently viewed" });
  }
});

router.post("/profile/recent", requireAuth, rateLimitMiddleware(30, 60000, "profile-recent"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const bodySchema = z.object({ itemType: z.string().min(1).max(100), itemId: z.string().min(1).max(200), itemData: z.any().optional(), title: z.string().min(1).max(500), url: z.string().min(1).max(2000) });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "itemType, itemId, title, and url are required" });
    const { itemType, itemId, itemData, title, url } = parsed.data;
    
    const [existing] = await db.select()
      .from(recentlyViewed)
      .where(and(
        eq(recentlyViewed.userId, user.userId),
        eq(recentlyViewed.itemType, itemType),
        eq(recentlyViewed.itemId, itemId)
      ))
      .limit(1);
    
    if (existing) {
      const [updated] = await db.update(recentlyViewed)
        .set({
          viewedAt: sql`NOW()`,
          viewCount: sql`${recentlyViewed.viewCount} + 1`,
          itemData: itemData || existing.itemData,
          title: title || existing.title,
          url: url || existing.url,
        })
        .where(eq(recentlyViewed.id, existing.id))
        .returning();
      
      res.json(updated);
    } else {
      const [item] = await db.insert(recentlyViewed).values({
        userId: user.userId,
        itemType,
        itemId,
        itemData: itemData || null,
        title,
        url,
      }).returning();
      
      res.status(201).json(item);
    }
  } catch (error: unknown) {
    console.error("Error tracking view:", error);
    res.status(500).json({ error: "Failed to track view" });
  }
});

router.delete("/profile/recent/:id", requireAuth, rateLimitMiddleware(20, 60000, "profile-recent-del"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });
    
    const { id } = req.params;
    
    const [deleted] = await db.delete(recentlyViewed)
      .where(and(eq(recentlyViewed.id, id), eq(recentlyViewed.userId, user.userId)))
      .returning();
    
    if (!deleted) {
      return res.status(404).json({ error: "Item not found" });
    }
    
    res.json({ success: true, deleted });
  } catch (error: unknown) {
    console.error("Error deleting from history:", error);
    res.status(500).json({ error: "Failed to delete from history" });
  }
});

const CONSULTING_SERVICES = [
  {
    serviceKey: "feasibility",
    name: "Feasibility Study",
    description: "Complete market analysis and project viability assessment for your laundromat investment",
    priceType: "range",
    priceMin: "7500.00",
    priceMax: "15000.00",
    deliverables: [
      "Demographic analysis (1/3/5 mile rings)",
      "Competitor mapping and analysis",
      "Traffic count studies",
      "Revenue projections with scenarios",
      "Equipment mix recommendations",
      "Pro forma financials",
      "Investment grade presentation"
    ],
    timeline: "10-14 business days",
    displayOrder: 1
  },
  {
    serviceKey: "3d-design",
    name: "3D Design Package",
    description: "Professional 3D renderings and floor plans for your laundromat project",
    priceType: "range",
    priceMin: "4000.00",
    priceMax: "10000.00",
    deliverables: [
      "Full floor plan layout",
      "3D renderings (8-12 views)",
      "Equipment placement optimization",
      "Utility connection planning",
      "Customer flow analysis",
      "ADA compliance check",
      "Investor-ready presentation deck"
    ],
    timeline: "7-10 business days",
    displayOrder: 2
  },
  {
    serviceKey: "equipment-sourcing",
    name: "Equipment Sourcing & Procurement",
    description: "Leveraging distributor relationships to secure best pricing on commercial laundry equipment",
    priceType: "percentage",
    percentageBase: "equipment",
    percentageRate: "15.00",
    priceMin: "0",
    priceMax: "0",
    deliverables: [
      "Equipment mix optimization analysis",
      "Multi-distributor quote comparison",
      "Negotiated pricing (10-25% below retail)",
      "Delivery coordination and scheduling",
      "Installation oversight",
      "Warranty registration and tracking",
      "Section 179 documentation"
    ],
    timeline: "Ongoing (2-8 weeks typical)",
    displayOrder: 3
  },
  {
    serviceKey: "turnkey-pm",
    name: "Turnkey Project Management",
    description: "Full build-out management from permits to grand opening",
    priceType: "percentage",
    percentageBase: "project",
    percentageRate: "10.00",
    priceMin: "0",
    priceMax: "0",
    deliverables: [
      "GC selection and contract negotiation",
      "Permit acquisition management",
      "Utility coordination (water/gas/electric)",
      "Equipment delivery coordination",
      "Installation supervision",
      "Inspection scheduling",
      "Grand opening planning",
      "Staff training program"
    ],
    timeline: "3-6 months typical",
    displayOrder: 4
  },
  {
    serviceKey: "retool",
    name: "Existing Store Retool Roadmap",
    description: "Comprehensive upgrade plan for existing laundromats to maximize revenue and efficiency",
    priceType: "range",
    priceMin: "10000.00",
    priceMax: "25000.00",
    deliverables: [
      "Current state assessment",
      "Equipment age and efficiency audit",
      "Phased replacement schedule",
      "Revenue optimization recommendations",
      "WDF addition feasibility",
      "Technology upgrade plan (app payments)",
      "Financing options analysis"
    ],
    timeline: "10-14 business days",
    displayOrder: 5
  },
  {
    serviceKey: "retainer",
    name: "Monthly Advisory Retainer",
    description: "Ongoing strategic support for operators and investors",
    priceType: "monthly",
    priceMin: "2000.00",
    priceMax: "5000.00",
    deliverables: [
      "Monthly performance review calls",
      "KPI dashboard access",
      "Priority support response",
      "Quarterly market updates",
      "Equipment deal alerts",
      "Networking introductions",
      "Unlimited email support"
    ],
    timeline: "Ongoing monthly",
    displayOrder: 6
  }
];

router.get("/design/services", async (req, res) => {
  try {
    const services = await db.select().from(designServiceCatalog).where(eq(designServiceCatalog.isActive, true)).orderBy(asc(designServiceCatalog.displayOrder));
    
    if (services.length > 0) {
      res.json(services);
    } else {
      res.json(CONSULTING_SERVICES.map(s => ({
        ...s,
        id: s.serviceKey,
        isActive: true,
        isFeatured: false,
        createdAt: new Date(),
        updatedAt: new Date()
      })));
    }
  } catch (error: unknown) {
    console.error("Error fetching design services:", error);
    res.status(500).json({ error: "Failed to fetch design services" });
  }
});

function generateQuoteNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(10000 + Math.random() * 90000);
  return `WBH-Q-${year}-${random}`;
}

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(10000 + Math.random() * 90000);
  return `WBH-O-${year}-${random}`;
}

function calculateConsultingPrice(
  service: typeof CONSULTING_SERVICES[0],
  projectBudget?: number,
  equipmentBudget?: number
): { price: number; breakdown: any } {
  let price = 0;
  const breakdown: any = { serviceKey: service.serviceKey, serviceName: service.name };
  
  if (service.priceType === "range" || service.priceType === "monthly") {
    price = parseFloat(service.priceMin);
    breakdown.type = service.priceType;
    breakdown.minPrice = parseFloat(service.priceMin);
    breakdown.maxPrice = parseFloat(service.priceMax);
  } else if (service.priceType === "percentage") {
    const rate = parseFloat((service as any).percentageRate || "0") / 100;
    const base = (service as any).percentageBase === "equipment" 
      ? (equipmentBudget || 0) 
      : (projectBudget || 0);
    price = Math.round(base * rate);
    breakdown.type = "percentage";
    breakdown.rate = rate * 100;
    breakdown.base = (service as any).percentageBase;
    breakdown.baseAmount = base;
  }
  
  breakdown.calculatedPrice = price;
  return { price, breakdown };
}

router.post("/design/quote", rateLimitMiddleware(10, 60000, "design-quote"), async (req, res) => {
  try {
    const bodySchema = z.object({ serviceKey: z.string().min(1).max(200), projectBudget: z.any().optional(), equipmentBudget: z.any().optional(), squareFootage: z.any().optional(), packageSize: z.any().optional(), contactName: z.string().max(200).optional(), contactEmail: z.string().email().max(254), contactPhone: z.string().max(30).optional(), companyName: z.string().max(300).optional(), notes: z.string().max(5000).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "serviceKey and contactEmail are required" });
    const { 
      serviceKey, 
      projectBudget, 
      equipmentBudget, 
      squareFootage, 
      packageSize,
      contactName,
      contactEmail,
      contactPhone,
      companyName,
      notes
    } = parsed.data;

    const service = CONSULTING_SERVICES.find(s => s.serviceKey === serviceKey);
    if (!service) {
      return res.status(404).json({ error: "Service not found" });
    }

    const { price, breakdown } = calculateConsultingPrice(
      service, 
      parseFloat(projectBudget) || 0, 
      parseFloat(equipmentBudget) || 0
    );

    const user = await getCurrentUser(req);
    const quoteNumber = generateQuoteNumber();

    const [quote] = await db.insert(designQuotes).values({
      userId: user?.userId || null,
      quoteNumber,
      serviceKey,
      projectBudget: projectBudget?.toString() || null,
      equipmentBudget: equipmentBudget?.toString() || null,
      squareFootage: squareFootage || null,
      packageSize: packageSize || null,
      contactName: contactName || null,
      contactEmail,
      contactPhone: contactPhone || null,
      companyName: companyName || null,
      basePrice: service.priceMin,
      calculatedPrice: price.toString(),
      priceBreakdown: breakdown,
      status: "sent",
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      notes: notes || null,
    }).returning();

    res.status(201).json({
      success: true,
      quote: {
        ...quote,
        service: {
          name: service.name,
          description: service.description,
          deliverables: service.deliverables,
          timeline: service.timeline,
        }
      }
    });
  } catch (error: unknown) {
    console.error("Error creating design quote:", error);
    res.status(500).json({ error: "Failed to create quote" });
  }
});

router.post("/design/checkout", rateLimitMiddleware(10, 60000, "design-checkout"), async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment processing not available" });
    }

    const bodySchema = z.object({ serviceKey: z.string().min(1).max(200), projectBudget: z.any().optional(), equipmentBudget: z.any().optional(), quoteId: z.string().max(200).optional(), customerEmail: z.string().email().max(254), customerName: z.string().max(200).optional(), customerPhone: z.string().max(30).optional(), companyName: z.string().max(300).optional(), projectDetails: z.any().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "serviceKey and customerEmail are required" });
    const { 
      serviceKey, 
      projectBudget, 
      equipmentBudget, 
      quoteId,
      customerEmail,
      customerName,
      customerPhone,
      companyName,
      projectDetails
    } = parsed.data;

    const service = CONSULTING_SERVICES.find(s => s.serviceKey === serviceKey);
    if (!service) {
      return res.status(404).json({ error: "Service not found" });
    }

    const { price, breakdown } = calculateConsultingPrice(
      service, 
      parseFloat(projectBudget) || 0, 
      parseFloat(equipmentBudget) || 0
    );

    if (price <= 0) {
      return res.status(400).json({ error: "Invalid price calculation. Please provide budget details for percentage-based services." });
    }

    const user = await getCurrentUser(req);
    const orderNumber = generateOrderNumber();

    const [order] = await db.insert(designOrders).values({
      userId: user?.userId || null,
      quoteId: quoteId || null,
      orderNumber,
      serviceKey,
      serviceName: service.name,
      amount: price.toString(),
      currency: "usd",
      customerName: customerName || null,
      customerEmail,
      customerPhone: customerPhone || null,
      companyName: companyName || null,
      projectDetails: projectDetails || breakdown,
      paymentStatus: "pending",
      fulfillmentStatus: "pending",
    }).returning();

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      customer_email: customerEmail,
      line_items: [
        {
          price_data: {
            currency: "usd",
            unit_amount: Math.round(price * 100),
            product_data: {
              name: service.name,
              description: service.description,
              metadata: {
                serviceKey,
                orderNumber,
              images: ['https://washbizhub.com/washbizhub-logo-square.png'],
              },
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        orderId: order.id,
        orderNumber,
        serviceKey,
        type: "design_consulting",
      },
      success_url: `${process.env.BASE_URL || "https://washbizhub.com"}/consultation/success?session_id={CHECKOUT_SESSION_ID}&order=${orderNumber}`,
      cancel_url: `${process.env.BASE_URL || "https://washbizhub.com"}/consultation?canceled=true`,
    });

    await db.update(designOrders)
      .set({ stripeSessionId: session.id })
      .where(eq(designOrders.id, order.id));

    res.json({
      success: true,
      sessionId: session.id,
      sessionUrl: session.url,
      orderNumber,
      order: {
        id: order.id,
        amount: price,
        serviceName: service.name,
      },
    });
  } catch (error: unknown) {
    console.error("Error creating checkout session:", error);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
});

router.get("/design/orders/:id", async (req, res) => {
  try {
    const { id } = req.params;
    
    const [order] = await db.select()
      .from(designOrders)
      .where(or(eq(designOrders.id, id), eq(designOrders.orderNumber, id)))
      .limit(1);
    
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    res.json(order);
  } catch (error: unknown) {
    console.error("Error fetching order:", error);
    res.status(500).json({ error: "Failed to fetch order" });
  }
});

router.post("/affiliate/track", rateLimitMiddleware(30, 60000, "aff-track"), async (req, res) => {
  try {
    const bodySchema = z.object({ affiliateId: z.string().max(200).optional(), partnerId: z.string().max(200).optional(), url: z.string().max(2000).optional(), referrer: z.string().max(2000).optional(), page: z.string().max(2000).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { 
      affiliateId, 
      partnerId, 
      url, 
      referrer, 
      page 
    } = parsed.data;

    if (!partnerId && !affiliateId) {
      return res.status(400).json({ error: "partnerId or affiliateId required" });
    }

    const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.connection?.remoteAddress || null;
    const userAgent = req.headers['user-agent'] || null;

    let affId = affiliateId;
    if (!affId && partnerId) {
      const affiliate = await storage.getAffiliateByCode(partnerId);
      if (affiliate) {
        affId = affiliate.id;
      } else {
        const [click] = await db.insert(affiliateClicks).values({
          referralCode: partnerId,
          sourceUrl: referrer || null,
          landingPage: page || url || null,
          ipAddress,
          userAgent,
          conversionType: "click",
        }).returning();
        
        return res.json({ success: true, clickId: click.id });
      }
    }

    const click = await storage.trackAffiliateClick({
      affiliateId: affId,
      referralCode: partnerId || null,
      sourceUrl: referrer || null,
      landingPage: page || url || null,
      ipAddress,
      userAgent,
    });

    res.json({ success: true, clickId: click.id });
  } catch (error: unknown) {
    console.error("Error tracking affiliate click:", error);
    res.status(500).json({ error: "Failed to track click" });
  }
});

router.get("/parts-catalog", async (req, res) => {
  try {
    const { supplier, manufacturer, machineType, category, search, inStock } = req.query;
    
    const conditions: any[] = [eq(partsCatalog.isActive, true)];
    
    if (supplier) conditions.push(eq(partsCatalog.supplier, supplier));
    if (manufacturer) conditions.push(eq(partsCatalog.manufacturer, manufacturer));
    if (machineType) conditions.push(eq(partsCatalog.machineType, machineType));
    if (category) conditions.push(eq(partsCatalog.category, category));
    if (inStock === "true") conditions.push(eq(partsCatalog.inStock, true));
    if (search) {
      conditions.push(or(
        ilike(partsCatalog.name, `%${search}%`),
        ilike(partsCatalog.partNumber, `%${search}%`),
        ilike(partsCatalog.description, `%${search}%`)
      ));
    }

    const catalog = await db.select().from(partsCatalog).where(and(...conditions)).orderBy(desc(partsCatalog.createdAt));
    
    res.json(catalog);
  } catch (error: unknown) {
    console.error("Error fetching parts catalog:", error);
    res.status(500).json({ error: "Failed to fetch parts catalog" });
  }
});

router.post("/parts-catalog", requireAuth, rateLimitMiddleware(20, 60000, "parts-create"), async (req, res) => {
  try {
    const data = insertPartsCatalogSchema.parse(req.body);
    const [part] = await db.insert(partsCatalog).values(data).returning();
    res.status(201).json(part);
  } catch (error: unknown) {
    console.error("Error creating catalog part:", error);
    res.status(500).json({ error: "Failed to create catalog part" });
  }
});

router.patch("/parts-catalog/:id", requireAuth, rateLimitMiddleware(20, 60000, "parts-edit"), async (req, res) => {
  try {
    const { id } = req.params;
    const partsPatchSchema = z.object({ name: z.string().max(500).optional(), partNumber: z.string().max(200).optional(), description: z.string().max(5000).optional(), supplier: z.string().max(200).optional(), manufacturer: z.string().max(200).optional(), machineType: z.string().max(200).optional(), category: z.string().max(200).optional(), price: z.string().max(50).optional(), inStock: z.boolean().optional(), isActive: z.boolean().optional() }).strict();
    const ppp = partsPatchSchema.safeParse(req.body);
    if (!ppp.success) return res.status(400).json({ error: ppp.error.issues[0]?.message || "Invalid input" });
    const [updated] = await db.update(partsCatalog)
      .set({ ...ppp.data, updatedAt: new Date() })
      .where(eq(partsCatalog.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: "Part not found" });
    res.json(updated);
  } catch (error: unknown) {
    console.error("Error updating catalog part:", error);
    res.status(500).json({ error: "Failed to update catalog part" });
  }
});

router.delete("/parts-catalog/:id", requireAuth, rateLimitMiddleware(20, 60000, "parts-del"), async (req, res) => {
  try {
    const { id } = req.params;
    await db.update(partsCatalog).set({ isActive: false }).where(eq(partsCatalog.id, id));
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("Error deleting catalog part:", error);
    res.status(500).json({ error: "Failed to delete catalog part" });
  }
});

router.get("/inventory", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const { locationId, category, lowStock, search } = req.query;
    
    const conditions: any[] = [eq(inventoryItems.userId, user.userId)];
    
    if (locationId) conditions.push(eq(inventoryItems.locationId, locationId));
    if (category) conditions.push(eq(inventoryItems.category, category));
    if (search) {
      conditions.push(or(
        ilike(inventoryItems.name, `%${search}%`),
        ilike(inventoryItems.partNumber, `%${search}%`)
      ));
    }

    let items = await db.select().from(inventoryItems).where(and(...conditions)).orderBy(desc(inventoryItems.updatedAt));
    
    if (lowStock === "true") {
      items = items.filter(item => item.quantity <= item.reorderPoint);
    }
    
    res.json(items);
  } catch (error: unknown) {
    console.error("Error fetching inventory:", error);
    res.status(500).json({ error: "Failed to fetch inventory" });
  }
});

router.get("/inventory/alerts", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const items = await db.select().from(inventoryItems).where(eq(inventoryItems.userId, user.userId));
    const alerts = items.filter(item => item.quantity <= item.reorderPoint);
    
    res.json(alerts);
  } catch (error: unknown) {
    console.error("Error fetching inventory alerts:", error);
    res.status(500).json({ error: "Failed to fetch inventory alerts" });
  }
});

router.post("/inventory", requireAuth, rateLimitMiddleware(20, 60000, "inv-create"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const data = insertInventoryItemSchema.parse({ ...req.body, userId: user.userId });
    const [item] = await db.insert(inventoryItems).values(data).returning();
    res.status(201).json(item);
  } catch (error: unknown) {
    console.error("Error creating inventory item:", error);
    res.status(500).json({ error: "Failed to create inventory item" });
  }
});

router.patch("/inventory/:id", requireAuth, rateLimitMiddleware(20, 60000, "inv-edit"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const { id } = req.params;
    const invPatchSchema = z.object({ name: z.string().max(500).optional(), partNumber: z.string().max(200).optional(), category: z.string().max(200).optional(), quantity: z.number().optional(), reorderPoint: z.number().optional(), unitCost: z.string().max(50).optional(), supplier: z.string().max(200).optional(), locationId: z.string().max(200).optional(), locationName: z.string().max(500).optional() }).strict();
    const ivp = invPatchSchema.safeParse(req.body);
    if (!ivp.success) return res.status(400).json({ error: ivp.error.issues[0]?.message || "Invalid input" });
    const [item] = await db.select().from(inventoryItems).where(and(eq(inventoryItems.id, id), eq(inventoryItems.userId, user.userId))).limit(1);
    if (!item) return res.status(404).json({ error: "Item not found" });

    const [updated] = await db.update(inventoryItems)
      .set({ ...ivp.data, updatedAt: new Date() })
      .where(eq(inventoryItems.id, id))
      .returning();
    res.json(updated);
  } catch (error: unknown) {
    console.error("Error updating inventory item:", error);
    res.status(500).json({ error: "Failed to update inventory item" });
  }
});

router.delete("/inventory/:id", requireAuth, rateLimitMiddleware(20, 60000, "inv-del"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const { id } = req.params;
    await db.delete(inventoryItems).where(and(eq(inventoryItems.id, id), eq(inventoryItems.userId, user.userId)));
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("Error deleting inventory item:", error);
    res.status(500).json({ error: "Failed to delete inventory item" });
  }
});

router.post("/inventory/:id/use", requireAuth, rateLimitMiddleware(20, 60000, "inv-use"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const { id } = req.params;
    const usageSchema = z.object({ quantityUsed: z.number().min(1, "Quantity must be at least 1"), usageType: z.string().max(100).optional(), repairTicketId: z.string().max(200).optional(), machineId: z.string().max(200).optional(), machineName: z.string().max(500).optional(), notes: z.string().max(5000).optional() });
    const usp = usageSchema.safeParse(req.body);
    if (!usp.success) return res.status(400).json({ error: usp.error.issues[0]?.message || "Invalid input" });
    const { quantityUsed, usageType, repairTicketId, machineId, machineName, notes } = usp.data;

    const [item] = await db.select().from(inventoryItems).where(and(eq(inventoryItems.id, id), eq(inventoryItems.userId, user.userId))).limit(1);
    if (!item) return res.status(404).json({ error: "Item not found" });

    const [usage] = await db.insert(inventoryUsage).values({
      userId: user.userId,
      inventoryItemId: id,
      quantityUsed,
      usageType: usageType || "repair",
      repairTicketId,
      machineId,
      machineName,
      notes,
    }).returning();

    const newQty = Math.max(0, item.quantity - quantityUsed);
    await db.update(inventoryItems)
      .set({ quantity: newQty, lastUsedDate: new Date(), updatedAt: new Date() })
      .where(eq(inventoryItems.id, id));

    res.json({ usage, newQuantity: newQty });
  } catch (error: unknown) {
    console.error("Error recording inventory usage:", error);
    res.status(500).json({ error: "Failed to record usage" });
  }
});

router.get("/inventory/:id/usage", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const { id } = req.params;
    const history = await db.select().from(inventoryUsage)
      .where(and(eq(inventoryUsage.inventoryItemId, id), eq(inventoryUsage.userId, user.userId)))
      .orderBy(desc(inventoryUsage.usedAt));
    
    res.json(history);
  } catch (error: unknown) {
    console.error("Error fetching usage history:", error);
    res.status(500).json({ error: "Failed to fetch usage history" });
  }
});

router.get("/purchase-orders", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const { status, supplier } = req.query;
    
    const conditions: any[] = [eq(purchaseOrders.userId, user.userId)];
    if (status) conditions.push(eq(purchaseOrders.status, status));
    if (supplier) conditions.push(eq(purchaseOrders.supplierName, supplier));

    const orders = await db.select().from(purchaseOrders)
      .where(and(...conditions))
      .orderBy(desc(purchaseOrders.createdAt));
    
    res.json(orders);
  } catch (error: unknown) {
    console.error("Error fetching purchase orders:", error);
    res.status(500).json({ error: "Failed to fetch purchase orders" });
  }
});

router.get("/purchase-orders/:id", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const { id } = req.params;
    const [order] = await db.select().from(purchaseOrders)
      .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.userId, user.userId)))
      .limit(1);
    
    if (!order) return res.status(404).json({ error: "Order not found" });
    res.json(order);
  } catch (error: unknown) {
    console.error("Error fetching purchase order:", error);
    res.status(500).json({ error: "Failed to fetch purchase order" });
  }
});

router.post("/purchase-orders", requireAuth, rateLimitMiddleware(20, 60000, "po-create"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    const poNumber = `PO-${timestamp}-${random}`;

    const data = insertPurchaseOrderSchema.parse({
      ...req.body,
      userId: user.userId,
      poNumber,
    });

    const [order] = await db.insert(purchaseOrders).values(data).returning();
    res.status(201).json(order);
  } catch (error: unknown) {
    console.error("Error creating purchase order:", error);
    res.status(500).json({ error: "Failed to create purchase order" });
  }
});

router.patch("/purchase-orders/:id", requireAuth, rateLimitMiddleware(20, 60000, "po-edit"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const { id } = req.params;
    const poPatchSchema = z.object({ status: z.string().max(50).optional(), supplierName: z.string().max(500).optional(), totalCost: z.string().max(50).optional(), notes: z.string().max(5000).optional(), items: z.array(z.any()).optional() }).strict();
    const pop = poPatchSchema.safeParse(req.body);
    if (!pop.success) return res.status(400).json({ error: pop.error.issues[0]?.message || "Invalid input" });
    const [order] = await db.select().from(purchaseOrders)
      .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.userId, user.userId)))
      .limit(1);
    if (!order) return res.status(404).json({ error: "Order not found" });

    const [updated] = await db.update(purchaseOrders)
      .set({ ...pop.data, updatedAt: new Date() })
      .where(eq(purchaseOrders.id, id))
      .returning();
    res.json(updated);
  } catch (error: unknown) {
    console.error("Error updating purchase order:", error);
    res.status(500).json({ error: "Failed to update purchase order" });
  }
});

router.post("/purchase-orders/:id/receive", requireAuth, rateLimitMiddleware(20, 60000, "po-receive"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const { id } = req.params;
    const receiveSchema = z.object({ items: z.array(z.object({ partNumber: z.string(), quantity: z.number().min(1) })).min(1, "Items are required"), updateInventory: z.boolean().optional() });
    const rcp = receiveSchema.safeParse(req.body);
    if (!rcp.success) return res.status(400).json({ error: rcp.error.issues[0]?.message || "Invalid input" });
    const { items: receivedItems, updateInventory } = rcp.data;

    const [order] = await db.select().from(purchaseOrders)
      .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.userId, user.userId)))
      .limit(1);
    if (!order) return res.status(404).json({ error: "Order not found" });

    const orderItems = order.items as any[];
    let allReceived = true;
    let anyReceived = false;

    for (const ri of receivedItems) {
      const idx = orderItems.findIndex((i: any) => i.partNumber === ri.partNumber);
      if (idx >= 0) {
        orderItems[idx].receivedQty = (orderItems[idx].receivedQty || 0) + ri.quantity;
        if (orderItems[idx].receivedQty < orderItems[idx].quantity) allReceived = false;
        if (orderItems[idx].receivedQty > 0) anyReceived = true;

        if (updateInventory) {
          const existingItems = await db.select().from(inventoryItems)
            .where(and(
              eq(inventoryItems.userId, user.userId),
              eq(inventoryItems.partNumber, ri.partNumber)
            ));
          
          if (existingItems.length > 0) {
            const existing = existingItems[0];
            await db.update(inventoryItems)
              .set({ 
                quantity: existing.quantity + ri.quantity,
                lastPurchasePrice: orderItems[idx].unitPrice?.toString(),
                updatedAt: new Date()
              })
              .where(eq(inventoryItems.id, existing.id));
          } else {
            await db.insert(inventoryItems).values({
              userId: user.userId,
              partNumber: ri.partNumber,
              name: orderItems[idx].name,
              quantity: ri.quantity,
              unitCost: orderItems[idx].unitPrice?.toString() || "0",
              supplier: order.supplierName,
              locationId: order.locationId,
              locationName: order.locationName,
            });
          }
        }
      }
    }

    const newStatus = allReceived ? "received" : (anyReceived ? "partial" : order.status);

    const [updated] = await db.update(purchaseOrders)
      .set({ 
        items: orderItems,
        status: newStatus,
        receivedDate: allReceived ? new Date() : order.receivedDate,
        updatedAt: new Date()
      })
      .where(eq(purchaseOrders.id, id))
      .returning();

    res.json(updated);
  } catch (error: unknown) {
    console.error("Error receiving purchase order:", error);
    res.status(500).json({ error: "Failed to receive purchase order" });
  }
});

router.delete("/purchase-orders/:id", requireAuth, rateLimitMiddleware(20, 60000, "po-del"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const { id } = req.params;
    const [order] = await db.select().from(purchaseOrders)
      .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.userId, user.userId)))
      .limit(1);
    if (!order) return res.status(404).json({ error: "Order not found" });

    if (order.status === "received") {
      return res.status(400).json({ error: "Cannot delete received orders" });
    }

    await db.update(purchaseOrders)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(purchaseOrders.id, id));
    
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("Error deleting purchase order:", error);
    res.status(500).json({ error: "Failed to delete purchase order" });
  }
});

router.get("/inventory/reports/spend", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const { startDate, endDate } = req.query;
    
    const conditions: any[] = [
      eq(purchaseOrders.userId, user.userId),
      eq(purchaseOrders.status, "received")
    ];

    if (startDate) conditions.push(gte(purchaseOrders.orderDate, new Date(startDate as string)));

    const orders = await db.select().from(purchaseOrders).where(and(...conditions));
    
    const totalSpend = orders.reduce((sum, o) => sum + parseFloat(o.totalCost || "0"), 0);
    const bySupplier: Record<string, number> = {};
    
    for (const order of orders) {
      bySupplier[order.supplierName] = (bySupplier[order.supplierName] || 0) + parseFloat(order.totalCost || "0");
    }

    res.json({ totalSpend, bySupplier, orderCount: orders.length });
  } catch (error: unknown) {
    console.error("Error fetching spend report:", error);
    res.status(500).json({ error: "Failed to fetch spend report" });
  }
});

router.get("/inventory/reports/most-used", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const usage = await db.select().from(inventoryUsage)
      .where(eq(inventoryUsage.userId, user.userId))
      .orderBy(desc(inventoryUsage.usedAt));

    const byPart: Record<string, { itemId: string; totalUsed: number; usageCount: number }> = {};
    
    for (const u of usage) {
      if (!byPart[u.inventoryItemId]) {
        byPart[u.inventoryItemId] = { itemId: u.inventoryItemId, totalUsed: 0, usageCount: 0 };
      }
      byPart[u.inventoryItemId].totalUsed += u.quantityUsed;
      byPart[u.inventoryItemId].usageCount += 1;
    }

    const itemIds = Object.keys(byPart);
    if (itemIds.length > 0) {
      const items = await db.select().from(inventoryItems).where(inArray(inventoryItems.id, itemIds));
      const itemMap = new Map(items.map(i => [i.id, i]));
      
      const result = Object.values(byPart)
        .map(p => ({ ...p, item: itemMap.get(p.itemId) }))
        .sort((a, b) => b.totalUsed - a.totalUsed)
        .slice(0, 20);
      
      return res.json(result);
    }

    res.json([]);
  } catch (error: unknown) {
    console.error("Error fetching most used parts:", error);
    res.status(500).json({ error: "Failed to fetch most used parts" });
  }
});

router.get("/inventory/reports/valuation", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const items = await db.select().from(inventoryItems).where(eq(inventoryItems.userId, user.userId));
    
    let totalValue = 0;
    const byLocation: Record<string, number> = {};
    const byCategory: Record<string, number> = {};

    for (const item of items) {
      const itemValue = item.quantity * parseFloat(item.unitCost || "0");
      totalValue += itemValue;
      
      const loc = item.locationName || "Main Warehouse";
      byLocation[loc] = (byLocation[loc] || 0) + itemValue;
      
      const cat = item.category || "Uncategorized";
      byCategory[cat] = (byCategory[cat] || 0) + itemValue;
    }

    res.json({ totalValue, byLocation, byCategory, itemCount: items.length });
  } catch (error: unknown) {
    console.error("Error fetching valuation report:", error);
    res.status(500).json({ error: "Failed to fetch valuation report" });
  }
});

router.get("/inventory/suppliers", async (_req: any, res) => {
  try {
    const items = await db.select({ supplier: partsCatalog.supplier })
      .from(partsCatalog)
      .where(eq(partsCatalog.isActive, true));
    
    const suppliers = [...new Set(items.map(i => i.supplier))].filter(Boolean);
    res.json(suppliers);
  } catch (error: unknown) {
    console.error("Error fetching suppliers:", error);
    res.status(500).json({ error: "Failed to fetch suppliers" });
  }
});

router.get("/inventory/manufacturers", async (_req: any, res) => {
  try {
    const items = await db.select({ manufacturer: partsCatalog.manufacturer })
      .from(partsCatalog)
      .where(eq(partsCatalog.isActive, true));
    
    const manufacturers = [...new Set(items.map(i => i.manufacturer))].filter(Boolean);
    res.json(manufacturers);
  } catch (error: unknown) {
    console.error("Error fetching manufacturers:", error);
    res.status(500).json({ error: "Failed to fetch manufacturers" });
  }
});

router.get("/dashboard/layouts", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const layouts = await storage.getDashboardLayouts(user.userId);
    res.json(layouts);
  } catch (error: unknown) {
    console.error("Error fetching dashboard layouts:", error);
    res.status(500).json({ error: "Failed to fetch dashboard layouts" });
  }
});

router.get("/dashboard/layouts/default", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const layout = await storage.getDefaultDashboardLayout(user.userId);
    if (!layout) {
      return res.status(404).json({ error: "No default layout found" });
    }
    res.json(layout);
  } catch (error: unknown) {
    console.error("Error fetching default layout:", error);
    res.status(500).json({ error: "Failed to fetch default layout" });
  }
});

router.get("/dashboard/layouts/:id", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const layout = await storage.getDashboardLayout(req.params.id);
    if (!layout) {
      return res.status(404).json({ error: "Layout not found" });
    }
    
    if (layout.userId !== user.userId && !layout.isPublic) {
      return res.status(403).json({ error: "Access denied" });
    }
    
    res.json(layout);
  } catch (error: unknown) {
    console.error("Error fetching dashboard layout:", error);
    res.status(500).json({ error: "Failed to fetch dashboard layout" });
  }
});

router.post("/dashboard/layouts", requireAuth, rateLimitMiddleware(20, 60000, "dash-layout-create"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const validated = insertDashboardLayoutSchema.parse({
      ...req.body,
      userId: user.userId,
    });

    const layout = await storage.createDashboardLayout(validated);
    res.status(201).json(layout);
  } catch (error: unknown) {
    console.error("Error creating dashboard layout:", error);
    if (error.name === "ZodError") {
      return res.status(400).json({ error: "Invalid layout data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to create dashboard layout" });
  }
});

router.patch("/dashboard/layouts/:id", requireAuth, rateLimitMiddleware(20, 60000, "dash-layout-edit"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const existing = await storage.getDashboardLayout(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "Layout not found" });
    }
    
    if (existing.userId !== user.userId) {
      return res.status(403).json({ error: "Access denied" });
    }

    const layoutPatchSchema = z.object({ name: z.string().max(200).optional(), widgets: z.array(z.any()).optional(), isDefault: z.boolean().optional(), isPublic: z.boolean().optional() });
    const lpp = layoutPatchSchema.safeParse(req.body);
    if (!lpp.success) return res.status(400).json({ error: lpp.error.issues[0]?.message || "Invalid input" });
    const layout = await storage.updateDashboardLayout(req.params.id, lpp.data);
    res.json(layout);
  } catch (error: unknown) {
    console.error("Error updating dashboard layout:", error);
    res.status(500).json({ error: "Failed to update dashboard layout" });
  }
});

router.delete("/dashboard/layouts/:id", requireAuth, rateLimitMiddleware(20, 60000, "dash-layout-del"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Not authenticated" });

    const existing = await storage.getDashboardLayout(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "Layout not found" });
    }
    
    if (existing.userId !== user.userId) {
      return res.status(403).json({ error: "Access denied" });
    }

    await storage.deleteDashboardLayout(req.params.id);
    res.status(204).send();
  } catch (error: unknown) {
    console.error("Error deleting dashboard layout:", error);
    res.status(500).json({ error: "Failed to delete dashboard layout" });
  }
});

router.get("/enterprise/distributors", requireAuth, async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user || !user.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }

    const distributors = await db.select().from(enterpriseDistributors).orderBy(enterpriseDistributors.companyName);
    res.json(distributors);
  } catch (error: unknown) {
    console.error("Error fetching enterprise distributors:", error);
    res.status(500).json({ error: "Failed to fetch distributors" });
  }
});

router.get("/enterprise/distributors/:slug", async (req, res) => {
  try {
    const [distributor] = await db
      .select()
      .from(enterpriseDistributors)
      .where(eq(enterpriseDistributors.slug, req.params.slug))
      .limit(1);

    if (!distributor) {
      return res.status(404).json({ error: "Distributor not found" });
    }

    const [branding] = await db
      .select()
      .from(distributorBranding)
      .where(eq(distributorBranding.distributorId, distributor.id))
      .limit(1);

    res.json({ ...distributor, branding });
  } catch (error: unknown) {
    console.error("Error fetching distributor:", error);
    res.status(500).json({ error: "Failed to fetch distributor" });
  }
});

router.post("/enterprise/distributors", requireAuth, rateLimitMiddleware(10, 60000, "ent-dist-create"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user || !user.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }

    const bodySchema = z.object({ companyName: z.string().min(1).max(300), slug: z.string().min(1).max(200), primaryContactName: z.string().min(1).max(200), primaryContactEmail: z.string().email().max(254), primaryContactPhone: z.string().max(30).optional(), website: z.string().max(500).optional(), description: z.string().max(5000).optional(), address: z.string().max(500).optional(), city: z.string().max(200).optional(), state: z.string().max(100).optional(), zipCode: z.string().max(20).optional(), logo: z.string().max(1000).optional(), status: z.string().max(50).optional() }).passthrough();
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Missing required fields" });
    const { companyName, slug, primaryContactName, primaryContactEmail, primaryContactPhone, ...rest } = parsed.data;

    const apiKey = `wbh_${crypto.randomUUID().replace(/-/g, '')}`;
    const apiSecret = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');

    const [distributor] = await db
      .insert(enterpriseDistributors)
      .values({
        companyName,
        slug,
        primaryContactName,
        primaryContactEmail,
        primaryContactPhone,
        apiKey,
        apiSecret,
        ...rest,
      })
      .returning();

    await db.insert(distributorBranding).values({
      distributorId: distributor.id,
    });

    await db.insert(distributorSettings).values({
      distributorId: distributor.id,
    });

    res.status(201).json(distributor);
  } catch (error: unknown) {
    console.error("Error creating distributor:", error);
    if (error.code === '23505') {
      return res.status(400).json({ error: "Slug already exists" });
    }
    res.status(500).json({ error: "Failed to create distributor" });
  }
});

router.get("/enterprise/dashboard/:distributorId", async (req, res) => {
  try {
    const distributorId = req.params.distributorId;

    const [distributor] = await db
      .select()
      .from(enterpriseDistributors)
      .where(eq(enterpriseDistributors.id, distributorId))
      .limit(1);

    if (!distributor) {
      return res.status(404).json({ error: "Distributor not found" });
    }

    const fleetAssets = await db
      .select()
      .from(enterpriseFleetAssets)
      .where(eq(enterpriseFleetAssets.distributorId, distributorId));

    const customers = await db
      .select()
      .from(distributorCustomers)
      .where(eq(distributorCustomers.distributorId, distributorId));

    const technicians = await db
      .select()
      .from(distributorUsers)
      .where(and(
        eq(distributorUsers.distributorId, distributorId),
        eq(distributorUsers.role, "technician")
      ));

    const openTickets = await db
      .select()
      .from(enterpriseServiceTickets)
      .where(and(
        eq(enterpriseServiceTickets.distributorId, distributorId),
        inArray(enterpriseServiceTickets.status, ["open", "assigned", "in_progress"])
      ));

    const onlineMachines = fleetAssets.filter(m => m.status === "online").length;
    const offlineMachines = fleetAssets.filter(m => m.status === "offline").length;
    const maintenanceMachines = fleetAssets.filter(m => m.status === "maintenance").length;
    const warningMachines = fleetAssets.filter(m => m.status === "warning").length;

    const brandStats = fleetAssets.reduce((acc: any, m) => {
      if (!acc[m.brand]) {
        acc[m.brand] = { name: m.brand, count: 0, online: 0 };
      }
      acc[m.brand].count++;
      if (m.status === "online") acc[m.brand].online++;
      return acc;
    }, {});

    const dashboard = {
      distributor: {
        id: distributor.id,
        companyName: distributor.companyName,
        status: distributor.status,
      },
      fleet: {
        totalMachines: fleetAssets.length,
        online: onlineMachines,
        offline: offlineMachines,
        maintenance: maintenanceMachines,
        warning: warningMachines,
        uptime: fleetAssets.length > 0 ? ((onlineMachines / fleetAssets.length) * 100).toFixed(1) : 0,
        brands: Object.values(brandStats),
      },
      customers: {
        total: customers.length,
        active: customers.filter(c => c.status === "active").length,
      },
      technicians: {
        total: technicians.length,
        active: technicians.filter(t => t.status === "active").length,
      },
      tickets: {
        open: openTickets.length,
        critical: openTickets.filter(t => t.priority === "critical").length,
        high: openTickets.filter(t => t.priority === "high").length,
      },
    };

    res.json(dashboard);
  } catch (error: unknown) {
    console.error("Error fetching enterprise dashboard:", error);
    res.status(500).json({ error: "Failed to fetch dashboard data" });
  }
});

router.get("/enterprise/fleet/:distributorId", async (req, res) => {
  try {
    const distributorId = req.params.distributorId;
    const { brand, status, customerId, limit = 100 } = req.query;

    let query = db
      .select({
        asset: enterpriseFleetAssets,
        customer: distributorCustomers,
      })
      .from(enterpriseFleetAssets)
      .leftJoin(distributorCustomers, eq(enterpriseFleetAssets.customerId, distributorCustomers.id))
      .where(eq(enterpriseFleetAssets.distributorId, distributorId))
      .limit(Number(limit));

    const results = await query;

    const assets = results.map(r => ({
      ...r.asset,
      customerName: r.customer?.businessName,
      customerAddress: r.customer?.address,
    }));

    res.json(assets);
  } catch (error: unknown) {
    console.error("Error fetching fleet assets:", error);
    res.status(500).json({ error: "Failed to fetch fleet assets" });
  }
});

router.post("/enterprise/fleet/:distributorId", rateLimitMiddleware(10, 60000, "ent-fleet"), async (req, res) => {
  try {
    const distributorId = req.params.distributorId;
    const bodySchema = z.object({ machineId: z.string().min(1).max(200), serialNumber: z.string().max(200).optional(), brand: z.string().min(1).max(200), model: z.string().min(1).max(200), machineType: z.string().min(1).max(100), customerId: z.string().max(200).optional() }).passthrough();
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Missing required fields" });
    const { machineId, serialNumber, brand, model, machineType, customerId, ...rest } = parsed.data;

    const [asset] = await db
      .insert(enterpriseFleetAssets)
      .values({
        distributorId,
        machineId,
        serialNumber,
        brand,
        model,
        machineType,
        customerId,
        ...rest,
      })
      .returning();

    res.status(201).json(asset);
  } catch (error: unknown) {
    console.error("Error creating fleet asset:", error);
    res.status(500).json({ error: "Failed to create fleet asset" });
  }
});

router.get("/enterprise/tickets/:distributorId", async (req, res) => {
  try {
    const distributorId = req.params.distributorId;
    const { status, priority, limit = 50 } = req.query;

    let query = db
      .select({
        ticket: enterpriseServiceTickets,
        customer: distributorCustomers,
        asset: enterpriseFleetAssets,
        technician: distributorUsers,
      })
      .from(enterpriseServiceTickets)
      .leftJoin(distributorCustomers, eq(enterpriseServiceTickets.customerId, distributorCustomers.id))
      .leftJoin(enterpriseFleetAssets, eq(enterpriseServiceTickets.fleetAssetId, enterpriseFleetAssets.id))
      .leftJoin(distributorUsers, eq(enterpriseServiceTickets.assignedTechId, distributorUsers.id))
      .where(eq(enterpriseServiceTickets.distributorId, distributorId))
      .orderBy(desc(enterpriseServiceTickets.createdAt))
      .limit(Number(limit));

    const results = await query;

    const tickets = results.map(r => ({
      ...r.ticket,
      customerName: r.customer?.businessName,
      machineInfo: r.asset ? `${r.asset.brand} ${r.asset.model}` : null,
      technicianName: r.technician?.name,
    }));

    res.json(tickets);
  } catch (error: unknown) {
    console.error("Error fetching service tickets:", error);
    res.status(500).json({ error: "Failed to fetch tickets" });
  }
});

router.post("/enterprise/tickets/:distributorId", rateLimitMiddleware(10, 60000, "ent-ticket"), async (req, res) => {
  try {
    const distributorId = req.params.distributorId;
    const bodySchema = z.object({ issueDescription: z.string().min(1).max(5000), customerId: z.string().max(200).optional(), fleetAssetId: z.string().max(200).optional(), priority: z.string().max(50).optional(), source: z.string().max(50).optional(), callerName: z.string().max(200).optional(), callerPhone: z.string().max(30).optional() }).passthrough();
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Issue description required" });
    const { issueDescription, customerId, fleetAssetId, priority, source, callerName, callerPhone, ...rest } = parsed.data;

    const count = await db.select({ count: sql<number>`count(*)` })
      .from(enterpriseServiceTickets)
      .where(eq(enterpriseServiceTickets.distributorId, distributorId));
    
    const ticketNumber = `TKT-${new Date().getFullYear()}-${String(Number(count[0]?.count || 0) + 1).padStart(6, '0')}`;

    const [ticket] = await db
      .insert(enterpriseServiceTickets)
      .values({
        distributorId,
        ticketNumber,
        issueDescription,
        customerId,
        fleetAssetId,
        priority: priority || "medium",
        source: source || "manual",
        callerName,
        callerPhone,
        ...rest,
      })
      .returning();

    res.status(201).json(ticket);
  } catch (error: unknown) {
    console.error("Error creating service ticket:", error);
    res.status(500).json({ error: "Failed to create ticket" });
  }
});

router.patch("/enterprise/tickets/:ticketId", rateLimitMiddleware(10, 60000, "ent-ticket-update"), async (req, res) => {
  try {
    const { ticketId } = req.params;
    const updates = req.body;

    const [ticket] = await db
      .update(enterpriseServiceTickets)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(enterpriseServiceTickets.id, ticketId))
      .returning();

    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found" });
    }

    res.json(ticket);
  } catch (error: unknown) {
    console.error("Error updating ticket:", error);
    res.status(500).json({ error: "Failed to update ticket" });
  }
});

router.get("/enterprise/customers/:distributorId", async (req, res) => {
  try {
    const customers = await db
      .select()
      .from(distributorCustomers)
      .where(eq(distributorCustomers.distributorId, req.params.distributorId))
      .orderBy(distributorCustomers.businessName);

    res.json(customers);
  } catch (error: unknown) {
    console.error("Error fetching customers:", error);
    res.status(500).json({ error: "Failed to fetch customers" });
  }
});

router.post("/enterprise/customers/:distributorId", rateLimitMiddleware(10, 60000, "ent-customer"), async (req, res) => {
  try {
    const bodySchema = z.object({ businessName: z.string().min(1).max(300), address: z.string().min(1).max(500) }).passthrough();
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Business name and address required" });
    const { businessName, address, ...rest } = parsed.data;

    const [customer] = await db
      .insert(distributorCustomers)
      .values({
        distributorId: req.params.distributorId,
        businessName,
        address,
        ...rest,
      })
      .returning();

    res.status(201).json(customer);
  } catch (error: unknown) {
    console.error("Error creating customer:", error);
    res.status(500).json({ error: "Failed to create customer" });
  }
});

router.get("/enterprise/technicians/:distributorId", async (req, res) => {
  try {
    const technicians = await db
      .select()
      .from(distributorUsers)
      .where(and(
        eq(distributorUsers.distributorId, req.params.distributorId),
        eq(distributorUsers.role, "technician")
      ))
      .orderBy(distributorUsers.name);

    res.json(technicians);
  } catch (error: unknown) {
    console.error("Error fetching technicians:", error);
    res.status(500).json({ error: "Failed to fetch technicians" });
  }
});

router.get("/enterprise/parts/:distributorId", async (req, res) => {
  try {
    const { brand, category, search, limit = 100 } = req.query;

    let query = db
      .select()
      .from(distributorParts)
      .where(eq(distributorParts.distributorId, req.params.distributorId))
      .limit(Number(limit));

    const parts = await query;
    res.json(parts);
  } catch (error: unknown) {
    console.error("Error fetching parts:", error);
    res.status(500).json({ error: "Failed to fetch parts" });
  }
});

router.get("/enterprise/branding/:distributorId", async (req, res) => {
  try {
    const [branding] = await db
      .select()
      .from(distributorBranding)
      .where(eq(distributorBranding.distributorId, req.params.distributorId))
      .limit(1);

    res.json(branding || {});
  } catch (error: unknown) {
    console.error("Error fetching branding:", error);
    res.status(500).json({ error: "Failed to fetch branding" });
  }
});

router.patch("/enterprise/branding/:distributorId", rateLimitMiddleware(10, 60000, "ent-branding"), async (req, res) => {
  try {
    const updates = req.body;

    const [branding] = await db
      .update(distributorBranding)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(distributorBranding.distributorId, req.params.distributorId))
      .returning();

    res.json(branding);
  } catch (error: unknown) {
    console.error("Error updating branding:", error);
    res.status(500).json({ error: "Failed to update branding" });
  }
});

router.get("/enterprise/pricing-plans", async (_req: any, res) => {
  try {
    const plans = await db
      .select()
      .from(enterprisePricingPlans)
      .where(eq(enterprisePricingPlans.isActive, true))
      .orderBy(enterprisePricingPlans.sortOrder);

    res.json(plans);
  } catch (error: unknown) {
    console.error("Error fetching pricing plans:", error);
    res.status(500).json({ error: "Failed to fetch pricing plans" });
  }
});

export default router;
