import { getErrorMessage } from "../utils/errors";
import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, getUserId } from '../services/unified-auth';
import { db } from "../db";
import { listings, listingFinancials, listingEquipment, savedSearches, recentlyViewed, analyticsEvents, blogPosts, adminActivityLog, insertListingSchema, insertListingMediaSchema, savedItems } from "@shared/schema";
import { eq, desc, and, or, sql, inArray } from "drizzle-orm";
import { ObjectStorageService } from "../objectStorage";
import { registerPendingUpload, validateAndConsumePendingUpload } from "../uploadTokenStore";
import { triggerListingIndexing } from "../content-indexing-hooks";
import {
  generateListingBlog,
  submitToIndexNow as submitSingleUrlToIndexNow,
  submitToGoogleIndexing
} from "../visibility-automation";
import multer from "multer";
import crypto from "crypto";
import Stripe from "stripe";
import { z } from "zod";
import { rateLimitMiddleware } from "../redis-rate-limiter";

const router = Router();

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

const isProduction = process.env.NODE_ENV === 'production' || process.env.REPLIT_DEPLOYMENT === '1';
let stripe: Stripe | null = null;

if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2024-06-20" as any,
  });
}

async function getCurrentUser(req: any): Promise<{ userId: string; id: string; user: any; isAdmin: boolean } | null> {
  if (!req.user) return null;
  const userSub = (req.user as any)?.claims?.sub || req.user?.sub;
  if (!userSub) return null;
  const userId = req.user?.sub || (req.user as any)?.claims?.sub;
  const user = await storage.getUser(userId);
  if (!user) return null;
  return { userId, id: userId, user, isAdmin: user.isAdmin || false };
}

export const LISTING_TIER_BENEFITS = {
  free: { mediaLimit: 5, videoLimit: 0, featured: false, prioritySearch: false, analytics: false },
  basic: { mediaLimit: 15, videoLimit: 2, featured: false, prioritySearch: false, analytics: true },
  showcase: { mediaLimit: 30, videoLimit: 5, featured: true, prioritySearch: true, analytics: true },
  diamond: { mediaLimit: 999, videoLimit: 20, featured: true, prioritySearch: true, analytics: true, homepageCarousel: true }
};

const LISTING_TIER_PRICING: Record<string, { name: string; amount: number; priceId?: string }> = {
  basic: { name: 'Basic Listing', amount: 0, priceId: process.env.STRIPE_LISTING_BASIC_PRICE_ID },
  showcase: { name: 'Showcase Listing', amount: 9900, priceId: process.env.STRIPE_LISTING_SHOWCASE_PRICE_ID },
  diamond: { name: 'Diamond Listing', amount: 29900, priceId: process.env.STRIPE_LISTING_DIAMOND_PRICE_ID },
};

interface TierAutomationResult {
  tier: string;
  benefitsApplied: string[];
  blogGenerated?: { id: string; slug: string; title: string };
  indexNowSubmitted?: boolean;
  googleIndexingSubmitted?: boolean;
  errors: string[];
}

async function applyTierBenefits(
  listingId: string,
  tier: string,
  previousTier?: string | null
): Promise<TierAutomationResult> {
  const result: TierAutomationResult = {
    tier,
    benefitsApplied: [],
    errors: [],
  };


  if (tier === 'free' || tier === 'basic') {
    return result;
  }

  if (previousTier && previousTier === tier) {
    return result;
  }

  const [listing] = await db.select().from(listings).where(eq(listings.id, listingId)).limit(1);
  if (!listing) {
    result.errors.push('Listing not found');
    console.error(`❌ [TIER AUTOMATION] Listing ${listingId} not found`);
    return result;
  }

  const baseUrl = process.env.BASE_URL || 'https://washbizhub.com';
  const listingUrl = `${baseUrl}/buy-laundromat/${listingId}`;

  try {
    if (tier === 'showcase' || tier === 'diamond') {
      const visibilityLevel = tier === 'diamond' ? 5 : 3;

      await db.update(listings)
        .set({
          featured: true,
          carouselFeatured: true,
          carouselFeaturedAt: new Date(),
          prioritySearch: true,
          visibilityBoost: visibilityLevel,
        })
        .where(eq(listings.id, listingId));

      result.benefitsApplied.push(`featured: true`);
      result.benefitsApplied.push(`carouselFeatured: true`);
      result.benefitsApplied.push(`prioritySearch: true`);
      result.benefitsApplied.push(`visibilityBoost: ${visibilityLevel}`);

    }

    if (tier === 'diamond') {
      result.benefitsApplied.push('autoBlog: queued');
      result.benefitsApplied.push('indexNow: queued');
      result.benefitsApplied.push('googleIndexing: queued');


      setImmediate(async () => {
        try {

          const blog = await generateListingBlog({
            id: listing.id,
            title: listing.title || 'Laundromat Listing',
            description: listing.description,
            city: listing.city,
            state: listing.region,
            price: listing.priceOriginal?.toString() || null,
            brokerName: listing.brokerName,
          });

          const [savedBlog] = await db.insert(blogPosts).values({
            title: blog.title,
            slug: blog.slug,
            content: blog.content,
            excerpt: blog.excerpt,
            metaTitle: blog.metaTitle,
            metaDescription: blog.metaDescription,
            category: 'listings',
            authorName: 'WashBizHub AI',
            published: true,
            tenantId: listing.tenantId,
          }).returning();

          await db.update(listings)
            .set({
              autoBlogEnabled: true,
              autoBlogPostId: savedBlog?.id,
              autoBlogGeneratedAt: new Date(),
            })
            .where(eq(listings.id, listingId));


          const blogUrl = `${baseUrl}/blog/${blog.slug}`;
          submitSingleUrlToIndexNow(blogUrl).catch(e => console.error(`❌ [TIER AUTOMATION/ASYNC] Blog IndexNow failed:`, e.message));

        } catch (blogError: unknown) {
          console.error(`❌ [TIER AUTOMATION/ASYNC] Blog generation failed:`, getErrorMessage(blogError));
        }
      });

      setImmediate(async () => {
        try {
          const indexNowResult = await submitSingleUrlToIndexNow(listingUrl);
        } catch (indexError: unknown) {
          console.error(`❌ [TIER AUTOMATION/ASYNC] IndexNow error:`, getErrorMessage(indexError));
        }
      });

      setImmediate(async () => {
        try {
          const googleResult = await submitToGoogleIndexing(listingUrl);
        } catch (googleError: unknown) {
          console.error(`❌ [TIER AUTOMATION/ASYNC] Google Indexing error:`, getErrorMessage(googleError));
        }
      });
    }

  } catch (error: unknown) {
    result.errors.push(`Automation failed: ${getErrorMessage(error)}`);
    console.error(`❌ [TIER AUTOMATION] Fatal error:`, error);
  }

  return result;
}

router.get("/listings/tier-benefits", (_req, res) => {
  res.json(LISTING_TIER_BENEFITS);
});

router.post("/listing-submissions", rateLimitMiddleware(10, 60000, "marketplace-1"), async (req, res) => {
  try {
    const submissionSchema = z.object({
      businessName: z.string().min(1, "Business name is required").max(500),
      address: z.string().min(1, "Address is required").max(500),
      city: z.string().min(1, "City is required").max(200),
      state: z.string().min(1, "State is required").max(100),
      zipCode: z.string().min(1, "Zip code is required").max(20),
      askingPrice: z.string().min(1, "Asking price is required").max(100),
      monthlyRevenue: z.string().max(100).optional(),
      squareFootage: z.string().max(100).optional(),
      numberOfMachines: z.string().max(100).optional(),
      yearEstablished: z.string().max(10).optional(),
      leaseRemaining: z.string().max(100).optional(),
      ownerName: z.string().min(1, "Owner name is required").max(200),
      email: z.string().email("Valid email is required"),
      phone: z.string().min(1, "Phone is required").max(30),
      description: z.string().min(1, "Description is required").max(10000),
      sellingReason: z.string().max(2000).optional(),
      listingType: z.string().max(50).optional(),
    });
    const parsed = submissionSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const {
      businessName, address, city, state, zipCode,
      askingPrice, monthlyRevenue, squareFootage, numberOfMachines,
      yearEstablished, leaseRemaining, ownerName, email, phone,
      description, sellingReason, listingType
    } = parsed.data;

    const slugify = (text: string) => text.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .substring(0, 50);

    const shortId = Math.random().toString(36).substring(2, 8);
    const slug = `${slugify(businessName)}-${slugify(city)}-${shortId}`;

    const priceNum = parseFloat(askingPrice.replace(/[$,]/g, '')) || 0;

    const listing = await storage.createListing({
      businessType: "laundromat",
      listingType: listingType || "owner",
      title: businessName,
      description: `${description}\n\nSelling Reason: ${sellingReason || 'Not specified'}`,
      tagline: `${city}, ${state} - ${numberOfMachines ? numberOfMachines + ' machines' : ''} ${squareFootage ? squareFootage + ' sq ft' : ''}`.trim(),
      priceOriginal: priceNum.toString(),
      currency: "USD",
      priceInUSD: priceNum.toString(),
      priceVisibility: "public",
      country: "US",
      region: state,
      city: city,
      generalLocation: `${city}, ${state}`,
      exactAddress: `${address}, ${city}, ${state} ${zipCode}`,
      addressVisibility: "general",
      status: "pending",
      slug,
      seoTitle: `${businessName} For Sale - ${city}, ${state}`,
      seoDescription: description.substring(0, 160),
      detailLevel: "standard",
      completenessScore: 50,
    });

    try {
      const { sendEmail } = await import('../email-service');
      await sendEmail({
        to: 'consult@washbizhub.com',
        subject: `New Listing Submission: ${businessName}`,
        html: `
          <h2>New Laundromat Listing Submission</h2>
          <p><strong>Business:</strong> ${businessName}</p>
          <p><strong>Location:</strong> ${address}, ${city}, ${state} ${zipCode}</p>
          <p><strong>Asking Price:</strong> ${askingPrice}</p>
          <p><strong>Monthly Revenue:</strong> ${monthlyRevenue || 'Not provided'}</p>
          <p><strong>Square Feet:</strong> ${squareFootage || 'Not provided'}</p>
          <p><strong>Machines:</strong> ${numberOfMachines || 'Not provided'}</p>
          <p><strong>Year Established:</strong> ${yearEstablished || 'Not provided'}</p>
          <p><strong>Lease Remaining:</strong> ${leaseRemaining || 'Not provided'}</p>
          <hr/>
          <p><strong>Contact:</strong> ${ownerName}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Phone:</strong> ${phone}</p>
          <hr/>
          <p><strong>Description:</strong></p>
          <p>${description}</p>
          <p><strong>Reason for Selling:</strong> ${sellingReason || 'Not provided'}</p>
        `,
      });
    } catch (emailError) {
      console.error('Failed to send listing notification email:', emailError);
    }

    res.json({ success: true, listingId: listing.id });
  } catch (error: unknown) {
    console.error('Listing submission error:', error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/listings", async (req, res) => {
  try {
    let status = req.query.status as string | undefined;
    const state = req.query.state as string | undefined;
    const slug = req.query.slug as string | undefined;

    // Only admins can query non-active statuses (e.g. pending scout finds).
    if (status && status !== "active") {
      const user = (req as any).user;
      if (!user?.isAdmin) {
        status = "active";
      }
    }

    const allListings = await storage.getListings(status, state);

    if (slug) {
      const filtered = allListings.filter(l => l.slug === slug);
      return res.json(filtered);
    }

    res.json(allListings);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/marketplace/search", async (req, res) => {
  try {
    let allListings = await storage.getListings('active');

    const {
      priceMin, priceMax,
      capRateMin, capRateMax,
      annualRevenueMin, annualRevenueMax,
      isAttended,
      hasPickupDelivery,
      leaseYearsMin,
      primaryCategory,
      dealType,
      financingTags,
      cleanbiGrade,
      cleanbiScoreMin,
      lat, lng, radiusMiles,
      search,
      state
    } = req.query;

    let filtered = allListings.filter(listing => {
      if (priceMin || priceMax) {
        const price = parseFloat(listing.priceInUSD || listing.priceOriginal || '0');
        if (priceMin && price < parseFloat(priceMin as string)) return false;
        if (priceMax && price > parseFloat(priceMax as string)) return false;
      }

      if (capRateMin || capRateMax) {
        const capRate = parseFloat((listing as any).capRate || '0');
        if (capRateMin && capRate < parseFloat(capRateMin as string)) return false;
        if (capRateMax && capRate > parseFloat(capRateMax as string)) return false;
      }

      if (annualRevenueMin || annualRevenueMax) {
        const revenue = parseFloat((listing as any).annualRevenue || '0');
        if (annualRevenueMin && revenue < parseFloat(annualRevenueMin as string)) return false;
        if (annualRevenueMax && revenue > parseFloat(annualRevenueMax as string)) return false;
      }

      if (isAttended !== undefined) {
        const attended = (listing as any).isAttended;
        if (isAttended === 'true' && attended !== true) return false;
        if (isAttended === 'false' && attended !== false) return false;
      }

      if (hasPickupDelivery === 'true' && (listing as any).hasPickupDelivery !== true) return false;

      if (leaseYearsMin) {
        const years = (listing as any).leaseYearsRemaining || 0;
        if (years < parseInt(leaseYearsMin as string)) return false;
      }

      if (primaryCategory && (listing as any).primaryCategory !== primaryCategory) return false;

      if (dealType && (listing as any).dealType !== dealType) return false;

      if (financingTags) {
        const tags = (financingTags as string).split(',');
        const listingTags = (listing as any).financingTags || [];
        if (!tags.some(tag => listingTags.includes(tag))) return false;
      }

      if (cleanbiGrade && (listing as any).cleanbiGrade !== cleanbiGrade) return false;

      if (cleanbiScoreMin) {
        const score = (listing as any).cleanbiScore || 0;
        if (score < parseInt(cleanbiScoreMin as string)) return false;
      }

      if (state && listing.region?.toLowerCase() !== (state as string).toLowerCase()) return false;

      if (search) {
        const query = (search as string).toLowerCase();
        const searchFields = [
          listing.title,
          listing.city,
          listing.region,
          listing.description,
          (listing as any).brokerName
        ].filter(Boolean).join(' ').toLowerCase();
        if (!searchFields.includes(query)) return false;
      }

      return true;
    });

    if (lat && lng && radiusMiles) {
      const centerLat = parseFloat(lat as string);
      const centerLng = parseFloat(lng as string);
      const radius = parseFloat(radiusMiles as string);

      filtered = filtered.filter(listing => {
        if (!listing.latitude || !listing.longitude) return false;
        const listingLat = parseFloat(listing.latitude);
        const listingLng = parseFloat(listing.longitude);

        const R = 3959;
        const dLat = (listingLat - centerLat) * Math.PI / 180;
        const dLng = (listingLng - centerLng) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(centerLat * Math.PI / 180) * Math.cos(listingLat * Math.PI / 180) *
                  Math.sin(dLng/2) * Math.sin(dLng/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        const distance = R * c;

        return distance <= radius;
      });
    }

    filtered.sort((a, b) => {
      if (a.featured && !b.featured) return -1;
      if (!a.featured && b.featured) return 1;
      if (a.prioritySearch && !b.prioritySearch) return -1;
      if (!a.prioritySearch && b.prioritySearch) return 1;
      return 0;
    });

    res.json({
      listings: filtered,
      total: filtered.length,
      filters: {
        priceMin, priceMax, capRateMin, capRateMax,
        annualRevenueMin, annualRevenueMax, isAttended,
        hasPickupDelivery, leaseYearsMin, primaryCategory,
        dealType, financingTags, cleanbiGrade, cleanbiScoreMin,
        lat, lng, radiusMiles, search, state
      }
    });
  } catch (error: unknown) {
    console.error('Marketplace search error:', error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/saved-searches", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const searches = await db.select()
      .from(savedSearches)
      .where(eq(savedSearches.userId, currentUser.id))
      .orderBy(desc(savedSearches.createdAt));

    res.json(searches);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/saved-searches", rateLimitMiddleware(10, 60000, "marketplace-2"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const savedSearchSchema = z.object({
      name: z.string().min(1, "Name is required").max(200),
      filters: z.record(z.any()).refine(val => Object.keys(val).length > 0, "Filters are required"),
      alertFrequency: z.string().max(50).optional(),
    });
    const parsed = savedSearchSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { name, filters, alertFrequency } = parsed.data;

    const [search] = await db.insert(savedSearches)
      .values({
        userId: currentUser.id,
        name,
        filters,
        alertFrequency: alertFrequency || 'daily',
        isActive: true
      })
      .returning();

    res.json(search);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.delete("/saved-searches/:id", rateLimitMiddleware(20, 60000, "marketplace-3"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const search = await db.select()
      .from(savedSearches)
      .where(eq(savedSearches.id, req.params.id))
      .limit(1);

    if (!search.length || search[0].userId !== currentUser.id) {
      return res.status(404).json({ error: "Saved search not found" });
    }

    await db.delete(savedSearches)
      .where(eq(savedSearches.id, req.params.id));

    res.json({ success: true });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.patch("/saved-searches/:id", rateLimitMiddleware(20, 60000, "marketplace-4"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const search = await db.select()
      .from(savedSearches)
      .where(eq(savedSearches.id, req.params.id))
      .limit(1);

    if (!search.length || search[0].userId !== currentUser.id) {
      return res.status(404).json({ error: "Saved search not found" });
    }

    const { alertFrequency, isActive } = req.body;

    const [updated] = await db.update(savedSearches)
      .set({
        alertFrequency: alertFrequency ?? search[0].alertFrequency,
        isActive: isActive ?? search[0].isActive,
        updatedAt: new Date()
      })
      .where(eq(savedSearches.id, req.params.id))
      .returning();

    res.json(updated);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/listings/compare", async (req, res) => {
  try {
    const idsParam = req.query.ids as string;
    const externalIdsParam = req.query.externalIds as string;
    if (!idsParam && !externalIdsParam) return res.status(400).json({ error: "Missing ids parameter" });
    
    const ids = idsParam ? idsParam.split(",").filter(Boolean).slice(0, 3) : [];
    const externalIds = externalIdsParam ? externalIdsParam.split(",").filter(Boolean) : [];
    
    if (externalIds.length > 0 && !req.user?.id) {
      return res.status(401).json({ error: "Authentication required to compare external analyses" });
    }

    const regularListingIds = ids.filter(id => !externalIds.includes(id));
    
    let matchedListings: any[] = [];
    if (regularListingIds.length > 0) {
      matchedListings = await db
        .select()
        .from(listings)
        .where(inArray(listings.id, regularListingIds));
    }

    let externalResults: any[] = [];
    if (externalIds.length > 0) {
      const externalSaved = await db
        .select()
        .from(savedItems)
        .where(
          and(
            inArray(savedItems.itemId, externalIds),
            eq(savedItems.itemType, "external_analysis"),
            eq(savedItems.userId, req.user.id)
          )
        );
      
      externalResults = externalSaved.map(s => {
        const data = s.itemData as any;
        const listing = data?.listing || {};
        const financials = data?.financials || {};
        const assessment = data?.assessment || {};
        return {
          id: s.itemId,
          title: s.title || listing.listingTitle || `${listing.city || ""}, ${listing.state || ""}`.trim() || "External Analysis",
          city: listing.city || null,
          region: listing.state || null,
          priceInUSD: listing.askingPrice?.toString() || null,
          priceOriginal: listing.askingPrice?.toString() || null,
          currency: "USD",
          subscriptionTier: null,
          cleanbiScore: assessment.score || null,
          cleanbiGrade: assessment.grade || null,
          squareFootage: listing.squareFootage || null,
          leaseYearsRemaining: listing.leaseYearsRemaining || null,
          capRate: financials.capRate?.toString() || null,
          annualRevenue: (listing.annualRevenue || (listing.monthlyRevenue ? listing.monthlyRevenue * 12 : null))?.toString() || null,
          isAttended: null,
          hasPickupDelivery: null,
          dealType: null,
          primaryCategory: null,
          featuredImage: null,
          tagline: listing.address || null,
          slug: null,
          isExternalAnalysis: true,
          financials: {
            grossRevenueOriginal: listing.annualRevenue?.toString() || (listing.monthlyRevenue ? (listing.monthlyRevenue * 12).toString() : null),
            cashFlowOriginal: financials.annualCashFlow?.toString() || null,
            netIncomeOriginal: null,
            ebitdaOriginal: null,
            profitMargin: financials.profitMargin?.toString() || null,
            roi: financials.roi?.toString() || null,
            paybackPeriodMonths: financials.paybackMonths?.toString() || null,
            totalExpensesOriginal: listing.monthlyExpenses ? (listing.monthlyExpenses * 12).toString() : null,
            rentOriginal: listing.monthlyRent?.toString() || null,
          },
          equipment: listing.totalMachines ? {
            totalMachines: listing.totalMachines,
            washers: listing.washerCount || 0,
            dryers: listing.dryerCount || 0,
          } : null,
        };
      });
    }

    const totalItems = matchedListings.length + externalResults.length;
    if (totalItems < 2) {
      return res.status(404).json({ error: "Could not find enough listings to compare" });
    }

    const financialsRows = regularListingIds.length > 0 ? await db
      .select()
      .from(listingFinancials)
      .where(inArray(listingFinancials.listingId, regularListingIds)) : [];

    const financialsMap: Record<string, any> = {};
    financialsRows.forEach(f => {
      if (f.listingId) financialsMap[f.listingId] = f;
    });

    let equipmentMap: Record<string, { totalMachines: number; washers: number; dryers: number }> = {};
    try {
      if (regularListingIds.length > 0) {
        const equipRows = await db
          .select()
          .from(listingEquipment)
          .where(inArray(listingEquipment.listingId, regularListingIds));

        equipRows.forEach(eqRow => {
          if (!eqRow.listingId) return;
          if (!equipmentMap[eqRow.listingId]) {
            equipmentMap[eqRow.listingId] = { totalMachines: 0, washers: 0, dryers: 0 };
          }
          const qty = eqRow.quantity || 0;
          equipmentMap[eqRow.listingId].totalMachines += qty;
          if (eqRow.equipmentType === "washer") equipmentMap[eqRow.listingId].washers += qty;
          if (eqRow.equipmentType === "dryer") equipmentMap[eqRow.listingId].dryers += qty;
        });
      }
    } catch (eqErr) {
      console.error("Equipment lookup failed:", eqErr);
    }

    const result = matchedListings.map(l => {
      const fin = financialsMap[l.id] || null;
      const equip = equipmentMap[l.id] || null;
      return {
        id: l.id,
        title: l.title,
        city: l.city,
        region: l.region,
        priceInUSD: l.priceInUSD,
        priceOriginal: l.priceOriginal,
        currency: l.currency,
        subscriptionTier: l.subscriptionTier,
        cleanbiScore: l.cleanbiScore,
        cleanbiGrade: l.cleanbiGrade,
        squareFootage: l.squareFootage,
        leaseYearsRemaining: l.leaseYearsRemaining,
        capRate: l.capRate,
        annualRevenue: l.annualRevenue,
        isAttended: l.isAttended,
        hasPickupDelivery: l.hasPickupDelivery,
        dealType: l.dealType,
        primaryCategory: l.primaryCategory,
        featuredImage: l.featuredImage,
        tagline: l.tagline,
        slug: l.slug,
        financials: fin ? {
          grossRevenueOriginal: fin.grossRevenueOriginal,
          cashFlowOriginal: fin.cashFlowOriginal,
          netIncomeOriginal: fin.netIncomeOriginal,
          ebitdaOriginal: fin.ebitdaOriginal,
          profitMargin: fin.profitMargin,
          roi: fin.roi,
          paybackPeriodMonths: fin.paybackPeriodMonths,
          totalExpensesOriginal: fin.totalExpensesOriginal,
          rentOriginal: fin.rentOriginal,
        } : null,
        equipment: equip,
      };
    });

    res.json({ listings: [...result, ...externalResults] });
  } catch (error: unknown) {
    console.error("Compare listings error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/listings/featured-carousel", async (_req, res) => {
  try {
    const carouselListings = await db
      .select({
        id: listings.id,
        title: listings.title,
        city: listings.city,
        region: listings.region,
        country: listings.country,
        priceInUSD: listings.priceInUSD,
        priceOriginal: listings.priceOriginal,
        currency: listings.currency,
        priceVisibility: listings.priceVisibility,
        featuredImage: listings.featuredImage,
        featured: listings.featured,
        carouselFeatured: listings.carouselFeatured,
        subscriptionTier: listings.subscriptionTier,
        tagline: listings.tagline,
        slug: listings.slug,
        exactAddress: listings.exactAddress,
        brokerName: listings.brokerName,
        brokerPhone: listings.brokerPhone,
        status: listings.status,
        visibilityBoost: listings.visibilityBoost,
        cleanbiScore: listings.cleanbiScore,
        cleanbiGrade: listings.cleanbiGrade,
      })
      .from(listings)
      .where(
        and(
          eq(listings.status, 'active'),
          or(
            eq(listings.subscriptionTier, 'diamond'),
            eq(listings.subscriptionTier, 'showcase'),
            eq(listings.carouselFeatured, true),
            eq(listings.featured, true)
          )
        )
      )
      .orderBy(
        sql`CASE WHEN ${listings.subscriptionTier} = 'diamond' THEN 1 ELSE 0 END DESC`,
        desc(listings.carouselFeatured),
        sql`CASE WHEN ${listings.subscriptionTier} = 'showcase' THEN 1 ELSE 0 END DESC`,
        desc(listings.visibilityBoost),
        desc(listings.featured),
        desc(listings.createdAt)
      )
      .limit(8);

    const listingIds = carouselListings.map(l => l.id);

    let financialsMap: Record<string, any> = {};
    if (listingIds.length > 0) {
      const financials = await db
        .select({
          listingId: listingFinancials.listingId,
          monthlyGross: listingFinancials.averageMonthlyRevenueOriginal,
          annualRevenue: listingFinancials.grossRevenueOriginal,
          cashFlow: listingFinancials.cashFlowOriginal,
          roi: listingFinancials.roi,
          netIncomeUSD: listingFinancials.netIncomeUSD,
          cashFlowUSD: listingFinancials.cashFlowUSD,
        })
        .from(listingFinancials)
        .where(inArray(listingFinancials.listingId, listingIds));

      financials.forEach(f => {
        if (f.listingId) {
          financialsMap[f.listingId] = {
            monthlyGross: f.monthlyGross,
            annualRevenue: f.annualRevenue,
            cashFlow: f.cashFlow,
            roi: f.roi,
            netIncomeUSD: f.netIncomeUSD,
            cashFlowUSD: f.cashFlowUSD,
          };
        }
      });
    }

    const result = carouselListings.map(listing => ({
      ...listing,
      financials: financialsMap[listing.id] || null,
    }));

    res.json(result);
  } catch (error: unknown) {
    console.error("Error fetching carousel listings:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/listings/my-expired", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const expiredListings = await db
      .select()
      .from(listings)
      .where(
        and(
          eq(listings.userId, currentUser.userId),
          eq(listings.status, 'expired')
        )
      )
      .orderBy(desc(listings.expiresAt));

    res.json(expiredListings);
  } catch (error: unknown) {
    console.error("Error fetching expired listings:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/listings/:id", async (req, res) => {
  try {
    const listing = await storage.getListing(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }
    res.json(listing);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/listings/:id/view", rateLimitMiddleware(10, 60000, "marketplace-5"), async (req, res) => {
  try {
    const { id } = req.params;
    await db.update(listings).set({ viewCount: sql`${listings.viewCount} + 1` }).where(eq(listings.id, id));

    const userId = getUserId(req);
    if (userId) {
      const existing = await db.select().from(recentlyViewed).where(
        and(eq(recentlyViewed.userId, userId), eq(recentlyViewed.itemId, id), eq(recentlyViewed.itemType, "listing"))
      ).limit(1);
      if (existing.length > 0) {
        await db.update(recentlyViewed).set({ viewCount: sql`${recentlyViewed.viewCount} + 1`, viewedAt: new Date() })
          .where(eq(recentlyViewed.id, existing[0].id));
      } else {
        await db.insert(recentlyViewed).values({ userId, itemType: "listing", itemId: id, title: "", viewCount: 1 });
      }
    }

    const viewSchema = z.object({
      sessionId: z.string().max(500).optional(),
      source: z.string().max(100).optional(),
    });
    const parsed = viewSchema.safeParse(req.body || {});
    const viewData = parsed.success ? parsed.data : {};

    const { logEvent: _logListingView } = await import("../lib/analytics-events");
    _logListingView({
      event: "listing_view",
      category: "acquisition",
      page: `/listings/${id}`,
      sessionId: viewData.sessionId || null,
      userId: userId,
      meta: { listingId: id, source: viewData.source || "direct" },
    });

    res.json({ success: true });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/listings", rateLimitMiddleware(10, 60000, "marketplace-6"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const validated = insertListingSchema.parse(req.body);

    const slugify = (text: string) => text.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .substring(0, 50);

    const shortId = Math.random().toString(36).substring(2, 8);
    const titleSlug = slugify(validated.title || 'listing');
    const regionSlug = slugify(validated.region || '');
    const slug = regionSlug ? `${titleSlug}-${regionSlug}-${shortId}` : `${titleSlug}-${shortId}`;

    let score = 0;
    if (validated.title && validated.title.length >= 5) score += 15;
    if (validated.tagline && validated.tagline.length >= 50) score += 15;
    if (validated.description && validated.description.length >= 100) score += 15;
    if (validated.region && validated.city) score += 15;
    if (validated.priceOriginal) score += 15;
    if (validated.businessType) score += 10;
    if (validated.listingType) score += 5;
    if (validated.ownerFinancing || validated.includesRealEstate) score += 5;
    if (validated.generalLocation) score += 5;

    const seoTitle = `${validated.title} | ${validated.city || ''} ${validated.region || ''} — WashBizHub`.trim();
    const seoDescription = validated.tagline || validated.description?.substring(0, 160) ||
      `${validated.businessType} for sale in ${validated.city || validated.region || 'your area'}. Contact for details.`;

    const tier = validated.subscriptionTier || 'free';
    const { calculateExpirationDate } = await import('../listing-expiration-scheduler');
    const expiresAt = calculateExpirationDate(tier);

    const listing = await storage.createListing({
      ...validated,
      userId: currentUser.userId,
      slug,
      completenessScore: score,
      seoTitle: seoTitle.substring(0, 70),
      seoDescription: seoDescription.substring(0, 160),
      subscriptionTier: tier,
      expiresAt,
      subscriptionStartDate: new Date(),
    });

    if (listing.status === 'active') {
      triggerListingIndexing(listing.id, listing.slug || undefined);
    }

    if (tier === 'showcase' || tier === 'diamond') {
      applyTierBenefits(listing.id, tier).catch((err) => {
        console.error(`❌ [POST /api/listings] Tier automation failed:`, err);
      });
    }

    res.json(listing);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.put("/listings/:id", rateLimitMiddleware(20, 60000, "marketplace-7"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const existing = await storage.getListing(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (existing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only edit your own listings" });
    }

    const validated = insertListingSchema.partial().parse(req.body);

    const merged = { ...existing, ...validated };
    let score = 0;
    if (merged.title && merged.title.length >= 5) score += 15;
    if (merged.tagline && merged.tagline.length >= 50) score += 15;
    if (merged.description && merged.description.length >= 100) score += 15;
    if (merged.region && merged.city) score += 15;
    if (merged.priceOriginal) score += 15;
    if (merged.businessType) score += 10;
    if (merged.listingType) score += 5;
    if (merged.ownerFinancing || merged.includesRealEstate) score += 5;
    if (merged.generalLocation) score += 5;

    const updated = await storage.updateListing(req.params.id, {
      ...validated,
      completenessScore: score,
    });

    const wasNotActive = existing.status !== 'active';
    const isNowActive = updated.status === 'active';
    if (wasNotActive && isNowActive) {
      triggerListingIndexing(updated.id, updated.slug || undefined);
    }

    const previousTier = existing.subscriptionTier || 'free';
    const newTier = validated.subscriptionTier || updated.subscriptionTier || 'free';
    if ((newTier === 'showcase' || newTier === 'diamond') && previousTier !== newTier) {
      applyTierBenefits(updated.id, newTier, previousTier).catch((err) => {
        console.error(`❌ [PUT /api/listings/:id] Tier automation failed:`, err);
      });
    }

    res.json(updated);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.patch("/listings/:id", rateLimitMiddleware(20, 60000, "marketplace-8"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const existing = await storage.getListing(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (existing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only edit your own listings" });
    }

    const validated = insertListingSchema.partial().parse(req.body);

    const merged = { ...existing, ...validated };
    let score = 0;
    if (merged.title && merged.title.length >= 5) score += 15;
    if (merged.tagline && merged.tagline.length >= 50) score += 15;
    if (merged.description && merged.description.length >= 100) score += 15;
    if (merged.region && merged.city) score += 15;
    if (merged.priceOriginal) score += 15;
    if (merged.businessType) score += 10;
    if (merged.listingType) score += 5;
    if (merged.ownerFinancing || merged.includesRealEstate) score += 5;
    if (merged.generalLocation) score += 5;

    const updated = await storage.updateListing(req.params.id, {
      ...validated,
      completenessScore: score,
    });

    const wasNotActive = existing.status !== 'active';
    const isNowActive = updated.status === 'active';
    if (wasNotActive && isNowActive) {
      triggerListingIndexing(updated.id, updated.slug || undefined);
    }

    const previousTier = existing.subscriptionTier || 'free';
    const newTier = validated.subscriptionTier || updated.subscriptionTier || 'free';
    if ((newTier === 'showcase' || newTier === 'diamond') && previousTier !== newTier) {
      applyTierBenefits(updated.id, newTier, previousTier).catch((err) => {
        console.error(`❌ [PATCH /api/listings/:id] Tier automation failed:`, err);
      });
    }

    res.json(updated);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.delete("/listings/:id", rateLimitMiddleware(20, 60000, "marketplace-9"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const existing = await storage.getListing(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (existing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only delete your own listings" });
    }

    await storage.deleteListing(req.params.id);
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/listings/:id/subscribe", rateLimitMiddleware(10, 60000, "marketplace-10"), requireAuth, async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }

    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const listing = await storage.getListing(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (listing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only subscribe to your own listings" });
    }

    const subscribeSchema = z.object({
      tierId: z.enum(["basic", "showcase", "diamond"], { required_error: "Tier ID is required" }),
    });
    const parsed = subscribeSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid tier. Must be one of: basic, showcase, diamond" });
    const { tierId } = parsed.data;

    const tier = LISTING_TIER_PRICING[tierId];
    if (!tier) {
      return res.status(400).json({ error: "Tier not found" });
    }

    const baseUrl = process.env.BASE_URL || 'https://washbizhub.com';

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        tier.priceId ?
          { price: tier.priceId, quantity: 1 } :
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: tier.name,
                description: `Monthly subscription to ${tier.name} for listing "${listing.title}"`,
              images: ['https://washbizhub.com/washbizhub-logo-square.png'],
              },
              recurring: { interval: 'month' },
              unit_amount: tier.amount,
            },
            quantity: 1,
          },
      ],
      success_url: `${baseUrl}/listing/${listing.slug || listing.id}?subscription_success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/listing/${listing.slug || listing.id}?subscription_cancelled=true`,
      metadata: {
        listingId: listing.id,
        tierId,
        userId: currentUser.userId,
        type: 'listing_subscription',
      },
      allow_promotion_codes: true,
    });

    res.json({
      checkoutUrl: session.url,
      sessionId: session.id
    });
  } catch (error: unknown) {
    console.error('Listing subscription checkout error:', error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/listings/:id/subscription", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const listing = await storage.getListing(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (listing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only view subscriptions for your own listings" });
    }

    const tier = (listing.subscriptionTier as keyof typeof LISTING_TIER_BENEFITS) || 'free';
    const benefits = LISTING_TIER_BENEFITS[tier] || LISTING_TIER_BENEFITS.free;

    res.json({
      listingId: listing.id,
      currentTier: tier,
      stripeSubscriptionId: listing.stripeSubscriptionId,
      subscriptionStartDate: listing.subscriptionStartDate,
      subscriptionEndDate: listing.subscriptionEndDate,
      mediaLimit: listing.mediaLimit,
      videoLimit: listing.videoLimit,
      benefits,
      isActive: tier !== 'free' && listing.stripeSubscriptionId !== null,
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/listings/:id/renew", rateLimitMiddleware(10, 60000, "marketplace-renew"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const listing = await storage.getListing(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (listing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only renew your own listings" });
    }

    if (listing.status !== 'expired' && listing.status !== 'active') {
      return res.status(400).json({ error: "Only expired or active listings can be renewed" });
    }

    const { reactivateListing } = await import('../listing-expiration-scheduler');
    const result = await reactivateListing(req.params.id, 'free');

    if (!result.success) {
      return res.status(500).json({ error: result.error || "Failed to renew listing" });
    }

    try {
      const { sendRenewalConfirmationEmail } = await import('../email-templates');
      await sendRenewalConfirmationEmail(
        currentUser.userId,
        listing.id,
        listing.title,
        result.expiresAt
      );
    } catch (emailErr) {
      console.error("Failed to send renewal email:", emailErr);
    }

    const updated = await storage.getListing(req.params.id);
    res.json({ success: true, listing: updated, expiresAt: result.expiresAt });
  } catch (error: unknown) {
    console.error("Error renewing listing:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/listings/:id/relist", rateLimitMiddleware(10, 60000, "marketplace-relist"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const listing = await storage.getListing(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (listing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only relist your own listings" });
    }

    if (listing.status !== 'expired') {
      return res.status(400).json({ error: "Only expired listings can be relisted" });
    }

    const relistSchema = z.object({
      title: z.string().max(500).optional(),
      description: z.string().max(10000).optional(),
      priceOriginal: z.string().max(100).optional(),
      tier: z.enum(['free', 'basic', 'showcase', 'diamond']).optional(),
    });

    const parsed = relistSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    }

    const { title, description, priceOriginal, tier } = parsed.data;
    const selectedTier = tier || 'free';

    const updates: Record<string, any> = {};
    if (title) updates.title = title;
    if (description) updates.description = description;
    if (priceOriginal) {
      updates.priceOriginal = priceOriginal;
      const priceNum = parseFloat(priceOriginal.replace(/[$,]/g, ''));
      if (!isNaN(priceNum)) updates.priceInUSD = priceNum.toString();
    }

    if (Object.keys(updates).length > 0) {
      await storage.updateListing(req.params.id, updates);
    }

    const { reactivateListing } = await import('../listing-expiration-scheduler');
    const result = await reactivateListing(req.params.id, selectedTier);

    if (!result.success) {
      return res.status(500).json({ error: result.error || "Failed to relist listing" });
    }

    if (selectedTier === 'showcase' || selectedTier === 'diamond') {
      applyTierBenefits(req.params.id, selectedTier, 'free').catch((err) => {
        console.error(`Tier automation failed for relist:`, err);
      });
    }

    try {
      const { sendRenewalConfirmationEmail } = await import('../email-templates');
      await sendRenewalConfirmationEmail(
        currentUser.userId,
        listing.id,
        title || listing.title,
        result.expiresAt
      );
    } catch (emailErr) {
      console.error("Failed to send relist email:", emailErr);
    }

    const updated = await storage.getListing(req.params.id);
    res.json({ success: true, listing: updated, expiresAt: result.expiresAt, tier: selectedTier });
  } catch (error: unknown) {
    console.error("Error relisting listing:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/listings/:id/media", async (req, res) => {
  try {
    const media = await storage.getListingMedia(req.params.id);
    res.json(media);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/listings/:id/media/upload-url", rateLimitMiddleware(10, 60000, "marketplace-11"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const listing = await storage.getListing(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (listing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only upload media to your own listings" });
    }

    const objectStorageService = new ObjectStorageService();
    const { uploadURL, objectPath } = await objectStorageService.getObjectEntityUploadInfo();
    registerPendingUpload(objectPath, currentUser.userId, "image/jpeg");
    res.json({ uploadURL });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/listings/:id/media/upload-direct", rateLimitMiddleware(10, 60000, "marketplace-12"), requireAuth, multerImageUpload.single('file'), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const listing = await storage.getListing(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (listing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only upload media to your own listings" });
    }

    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "No file provided" });
    }


    const type = req.body.type || 'image';
    const title = req.body.title || file.originalname.replace(/\.[^/.]+$/, '');
    const sortOrder = parseInt(req.body.sortOrder, 10) || 0;
    const requiresNDA = req.body.requiresNDA === 'true' || req.body.requiresNDA === true;

    const objectId = crypto.randomUUID();
    const ext = file.originalname.split('.').pop() || 'jpg';
    const fileName = `uploads/${objectId}.${ext}`;

    const objectStorageService = new ObjectStorageService();
    let normalizedUrl: string;
    let storageType: string;

    try {
      const privateDir = objectStorageService.getPrivateObjectDir();
      const { Storage } = await import("@google-cloud/storage");

      const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";
      const gcsStorage = new Storage({
        credentials: {
          audience: "replit",
          subject_token_type: "access_token",
          token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
          type: "external_account",
          credential_source: {
            url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
            format: { type: "json", subject_token_field_name: "access_token" },
          },
          universe_domain: "googleapis.com",
        },
        projectId: "",
      });

      const pathParts = privateDir.split('/').filter(Boolean);
      const bucketName = pathParts[0];
      const objectPath = [...pathParts.slice(1), fileName].join('/');


      const bucket = gcsStorage.bucket(bucketName);
      const blob = bucket.file(objectPath);

      await blob.save(file.buffer, {
        contentType: file.mimetype,
        metadata: {
          cacheControl: requiresNDA ? 'private, max-age=3600' : 'public, max-age=31536000',
        },
      });

      const gcsUrl = `https://storage.googleapis.com/${bucketName}/${objectPath}`;

      await objectStorageService.trySetObjectEntityAclPolicy(gcsUrl, {
        owner: currentUser.userId,
        visibility: requiresNDA ? "private" : "public",
      });

      normalizedUrl = objectStorageService.normalizeObjectEntityPath(gcsUrl);
      storageType = 'gcs';

    } catch (gcsError: unknown) {
      console.error("[Upload Direct] GCS upload failed:", getErrorMessage(gcsError));
      console.error("[Upload Direct] GCS error details:", gcsError instanceof Error ? gcsError.stack : undefined);

      throw new Error(`Upload failed: Object storage unavailable. ${getErrorMessage(gcsError)}`);
    }

    const mediaRecord = await storage.createListingMedia({
      listingId: req.params.id,
      type,
      url: normalizedUrl,
      title,
      sortOrder,
      requiresNDA,
    });


    res.json({
      success: true,
      media: mediaRecord,
      storageType,
      url: normalizedUrl,
    });
  } catch (error: unknown) {
    console.error("[Upload Direct] Error:", getErrorMessage(error));
    console.error("[Upload Direct] Stack:", error.stack);
    res.status(500).json({
      message: "Upload failed",
      error: getErrorMessage(error),
      code: error.code
    });
  }
});

router.post("/listings/:id/media", rateLimitMiddleware(10, 60000, "marketplace-13"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const listing = await storage.getListing(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (listing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only add media to your own listings" });
    }

    const mediaSchema = z.object({
      type: z.string().min(1, "Type is required").max(50),
      url: z.string().min(1, "URL is required").max(2000),
      title: z.string().max(500).optional(),
      sortOrder: z.number().int().optional(),
      requiresNDA: z.boolean().optional(),
      platform: z.string().max(50).optional(),
      videoId: z.string().max(200).optional(),
      originalUrl: z.string().max(2000).optional(),
    });
    const parsed = mediaSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { type, url, title, sortOrder, requiresNDA, platform, videoId, originalUrl } = parsed.data;

    if (type === 'video_embed') {
      if (!url.includes('youtube.com/embed') && !url.includes('player.vimeo.com')) {
        return res.status(400).json({ error: "Invalid video embed URL" });
      }

      const media = await storage.createListingMedia({
        listingId: req.params.id,
        type: 'video_embed',
        url,
        title: title || `${platform === 'vimeo' ? 'Vimeo' : 'YouTube'} Video`,
        sortOrder: sortOrder || 0,
        requiresNDA: requiresNDA || false,
      });

      return res.json(media);
    }

    const validated = insertListingMediaSchema.parse({
      ...req.body,
      listingId: req.params.id,
    });

    const objectStorageService = new ObjectStorageService();
    const normalizedUrl = objectStorageService.normalizeObjectEntityPath(validated.url);

    const tokenResult = validateAndConsumePendingUpload(normalizedUrl, currentUser.userId);
    if (!tokenResult.approved) {
      return res.status(403).json({ error: "Upload session not found or expired. Please request a new upload URL." });
    }

    await objectStorageService.trySetObjectEntityAclPolicy(validated.url, {
      owner: currentUser.userId,
      visibility: validated.requiresNDA ? "private" : "public",
    });

    const media = await storage.createListingMedia({
      ...validated,
      url: normalizedUrl,
    });

    res.json(media);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.patch("/listings/:id/media/reorder", rateLimitMiddleware(20, 60000, "marketplace-14"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const listing = await storage.getListing(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (listing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only reorder media for your own listings" });
    }

    const { mediaIds } = req.body;
    if (!Array.isArray(mediaIds)) {
      return res.status(400).json({ error: "mediaIds must be an array" });
    }

    await storage.reorderListingMedia(req.params.id, mediaIds);
    res.json({ success: true });
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.delete("/listings/:id/media/:mediaId", rateLimitMiddleware(20, 60000, "marketplace-15"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const listing = await storage.getListing(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (listing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only delete media from your own listings" });
    }

    const media = await storage.getListingMediaItem(req.params.mediaId);
    if (!media) {
      return res.status(404).json({ error: "Media not found" });
    }

    if (media.listingId !== req.params.id) {
      return res.status(400).json({ error: "Media does not belong to this listing" });
    }

    await storage.deleteListingMedia(req.params.mediaId);
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.patch("/listings/:id/media/:mediaId", rateLimitMiddleware(20, 60000, "marketplace-16"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const listing = await storage.getListing(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    if (listing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only update media for your own listings" });
    }

    const media = await storage.getListingMediaItem(req.params.mediaId);
    if (!media) {
      return res.status(404).json({ error: "Media not found" });
    }

    if (media.listingId !== req.params.id) {
      return res.status(400).json({ error: "Media does not belong to this listing" });
    }

    const updates = req.body;
    const updated = await storage.updateListingMedia(req.params.mediaId, updates);
    res.json(updated);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

export default router;
