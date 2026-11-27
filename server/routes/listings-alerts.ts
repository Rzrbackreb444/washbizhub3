import { getErrorMessage } from "../utils/errors";
import { Router } from "express";
import { storage } from "../storage";
import { requireAuth } from "../services/unified-auth";
import { db } from "../db";
import { z } from "zod";
import {
  listings,
  users,
  equipmentListings,
  sellerStorefronts,
  supplyListings,
  professionalDirectory,
  serviceListings,
  savedAlerts,
  insertSavedAlertSchema,
} from "@shared/schema";
import { eq, sql, desc, and } from "drizzle-orm";
import { rateLimiter } from "../rate-limit-middleware";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { notifyInsuranceLeadRequest } from "../notifications";
import { ObjectStorageService, objectStorageClient, parseObjectPath } from "../objectStorage";
import { LISTING_TIER_BENEFITS } from "./marketplace";
import multer from "multer";
import Stripe from "stripe";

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

// ==================== EMAIL ALERTS (SUPERSTORE) ====================

router.post("/alerts/price", rateLimiter("/api/alerts/price", 5, 1), async (req, res) => {
  try {
    const priceAlertSchema = z.object({ email: z.string().email().max(254), productASIN: z.string().min(1).max(20), productName: z.string().min(1).max(500), currentPrice: z.number(), targetPrice: z.number(), userId: z.string().or(z.number()).optional() });
    const pap = priceAlertSchema.safeParse(req.body);
    if (!pap.success) return res.status(400).json({ error: pap.error.issues[0]?.message || "Invalid input" });
    const { email, productASIN, productName, currentPrice, targetPrice, userId } = pap.data;

    if (targetPrice >= currentPrice) {
      return res.status(400).json({ error: "Target price must be lower than current price" });
    }

    const existing = await storage.getPriceAlerts({ email, productASIN });
    if (existing.length > 0) {
      return res.json({ 
        message: "You already have a price alert for this product", 
        alert: existing[0] 
      });
    }

    const alert = await storage.createPriceAlert({
      userId: userId || null,
      email,
      productASIN,
      productTitle: productName,
      currentPrice: currentPrice.toString(),
      targetPrice: targetPrice.toString(),
      alertSent: false,
    });

    res.status(201).json({ 
      message: "Price alert created! We'll notify you when the price drops.", 
      alert 
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.delete("/alerts/price/:id", rateLimitMiddleware(20, 60000, "alert-del"), async (req, res) => {
  try {
    await storage.deletePriceAlert(req.params.id);
    res.json({ message: "Price alert deleted successfully" });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/alerts/price", async (req, res) => {
  try {
    const email = req.query.email as string | undefined;
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;

    if (!email && !userId) {
      return res.status(400).json({ error: "Email or authentication required" });
    }

    const filters = email ? { email } : userId ? { userId } : undefined;
    const alerts = await storage.getPriceAlerts(filters);
    res.json(alerts);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/alerts/stock", rateLimiter("/api/alerts/stock", 5, 1), async (req, res) => {
  try {
    const stockAlertSchema = z.object({ email: z.string().email().max(254), productASIN: z.string().min(1).max(20), productName: z.string().min(1).max(500), userId: z.string().or(z.number()).optional() });
    const sap = stockAlertSchema.safeParse(req.body);
    if (!sap.success) return res.status(400).json({ error: sap.error.issues[0]?.message || "Invalid input" });
    const { email, productASIN, productName, userId } = sap.data;

    const existing = await storage.getStockAlerts({ email, productASIN });
    if (existing.length > 0) {
      return res.json({ 
        message: "You already have a stock alert for this product", 
        alert: existing[0] 
      });
    }

    const alert = await storage.createStockAlert({
      userId: userId || null,
      email,
      productASIN,
      productTitle: productName,
      alertSent: false,
    });

    res.status(201).json({ 
      message: "Stock alert created! We'll notify you when it's back in stock.", 
      alert 
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.delete("/alerts/stock/:id", rateLimitMiddleware(20, 60000, "alert-del-stock"), async (req, res) => {
  try {
    await storage.deleteStockAlert(req.params.id);
    res.json({ message: "Stock alert deleted successfully" });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/alerts/stock", async (req, res) => {
  try {
    const email = req.query.email as string | undefined;
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;

    if (!email && !userId) {
      return res.status(400).json({ error: "Email or authentication required" });
    }

    const filters = email ? { email } : userId ? { userId } : undefined;
    const alerts = await storage.getStockAlerts(filters);
    res.json(alerts);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/alerts/new-products", rateLimiter("/api/alerts/new-products", 5, 1), async (req, res) => {
  try {
    const newProdSchema = z.object({ email: z.string().email().max(254), category: z.string().min(1).max(200), userId: z.string().or(z.number()).optional() });
    const npp = newProdSchema.safeParse(req.body);
    if (!npp.success) return res.status(400).json({ error: npp.error.issues[0]?.message || "Invalid input" });
    const { email, category, userId } = npp.data;

    const existing = await storage.getNewProductAlerts({ email, category });
    if (existing.length > 0) {
      return res.json({ 
        message: "You're already subscribed to new product alerts for this category", 
        alert: existing[0] 
      });
    }

    const alert = await storage.createNewProductAlert({
      userId: userId || null,
      email,
      category,
    });

    res.status(201).json({ 
      message: `Subscribed to new product alerts for ${category}!`, 
      alert 
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.delete("/alerts/new-products/:id", rateLimitMiddleware(20, 60000, "alert-del-newprod"), async (req, res) => {
  try {
    await storage.deleteNewProductAlert(req.params.id);
    res.json({ message: "New product alert deleted successfully" });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/alerts/new-products", async (req, res) => {
  try {
    const email = req.query.email as string | undefined;
    const category = req.query.category as string | undefined;
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;

    if (!email && !userId) {
      return res.status(400).json({ error: "Email or authentication required" });
    }

    const filters: any = {};
    if (email) filters.email = email;
    if (category) filters.category = category;
    
    const alerts = await storage.getNewProductAlerts(filters);
    res.json(alerts);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/alerts/deals", rateLimiter("/api/alerts/deals", 5, 1), async (req, res) => {
  try {
    const dealSchema = z.object({ email: z.string().email().max(254), categories: z.array(z.string()).optional(), minDiscount: z.number().optional(), userId: z.string().or(z.number()).optional() });
    const dp = dealSchema.safeParse(req.body);
    if (!dp.success) return res.status(400).json({ error: dp.error.issues[0]?.message || "Invalid input" });
    const { email, categories, minDiscount, userId } = dp.data;

    const existing = await storage.getDealAlerts({ email });
    if (existing.length > 0) {
      return res.json({ 
        message: "You're already subscribed to deal alerts", 
        alert: existing[0] 
      });
    }

    const alert = await storage.createDealAlert({
      userId: userId || null,
      email,
      categories: categories || null,
      minDiscount: minDiscount || null,
    });

    res.status(201).json({ 
      message: "Subscribed to deal alerts! We'll notify you of great deals.", 
      alert 
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.delete("/alerts/deals/:id", rateLimitMiddleware(20, 60000, "alert-del-deals"), async (req, res) => {
  try {
    await storage.deleteDealAlert(req.params.id);
    res.json({ message: "Deal alert deleted successfully" });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/alerts/deals", async (req, res) => {
  try {
    const email = req.query.email as string | undefined;
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;

    if (!email && !userId) {
      return res.status(400).json({ error: "Email or authentication required" });
    }

    const filters = email ? { email } : undefined;
    const alerts = await storage.getDealAlerts(filters);
    res.json(alerts);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/alerts/browse-abandonment", rateLimitMiddleware(10, 60000, "browse-abandon"), async (req, res) => {
  try {
    const abandonSchema = z.object({
      sessionId: z.string().min(1, "Session ID is required").max(500),
      email: z.string().email().optional(),
      productASINs: z.array(z.string()).min(1, "Product ASINs are required"),
    });
    const parsed = abandonSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { sessionId, email, productASINs } = parsed.data;

    const existing = await storage.getBrowseAbandonment({ sessionId });
    
    if (existing.length > 0) {
      const updated = await storage.updateBrowseAbandonment(existing[0].id, {
        email: email || existing[0].email,
        productASINs: productASINs,
      });
      res.json({ message: "Browse session updated", abandonment: updated });
    } else {
      const abandonment = await storage.createBrowseAbandonment({
        sessionId,
        email: email || null,
        productASINs: productASINs,
        reminderSent: false,
      });
      res.status(201).json({ message: "Browse session tracked", abandonment });
    }
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ==================== INSURANCE LEADS ====================

router.post("/insurance-leads", rateLimitMiddleware(5, 60000, "insurance-leads"), async (req, res) => {
  try {
    const insSchema = z.object({ name: z.string().min(1).max(200), email: z.string().email().max(254), phone: z.string().min(1).max(30), location: z.string().max(500).optional(), businessType: z.string().max(100).optional(), message: z.string().max(2000).optional(), clientId: z.string().max(64).optional() });
    const ip = insSchema.safeParse(req.body);
    if (!ip.success) return res.status(400).json({ error: ip.error.issues[0]?.message || "Name, email, and phone are required" });
    const { name, email, phone, location, businessType, message } = ip.data;

    notifyInsuranceLeadRequest({
      name,
      email,
      phone,
      location: location || undefined,
      businessType: businessType || 'laundromat',
      message: message || undefined,
    }).catch(err => {
      console.error('Failed to send insurance lead notification:', err);
    });

    res.json({ message: "Quote request submitted successfully. We'll contact you soon!" });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ==================== BROKER DASHBOARD ====================

router.get("/brokers", async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const region = req.query.region as string;
    const specialty = req.query.specialty as string;

    let allProfiles: any[] = [];
    try {
      allProfiles = await storage.getAllBrokerProfiles();
    } catch (dbError: unknown) {
      console.warn("Database query failed for broker profiles, using featured brokers fallback:", getErrorMessage(dbError));
      allProfiles = [
        {
          id: "1",
          slug: "laundromat-larry",
          companyName: "Larry Larsen Commercial Brokerage",
          nickname: "Laundromat Larry",
          bio: "35+ years specializing in laundromat acquisitions and sales. The #1 laundromat broker in Southern California.",
          phone: "(800) 555-LAUNDRY",
          email: "larry@laundromatlarry.com",
          website: "https://laundromatlarry.com",
          licenseNumber: "DRE 49460",
          specializations: ["Laundromats", "Coin Laundry", "Wash & Fold"],
          yearsExperience: 35,
          regions: ["Southern California", "Los Angeles", "Orange County"],
          verified: true,
          profileImageUrl: null,
          totalListings: 127,
          activeListings: 23,
          soldListings: 104,
          storefrontEnabled: true,
        },
        {
          id: "2",
          slug: "premier-business-sales",
          companyName: "Premier Business Sales",
          nickname: null,
          bio: "Full-service business brokerage specializing in laundromats and car washes across the Southwest.",
          phone: "(602) 555-0123",
          email: "info@premierbiz.com",
          website: "https://premierbusinesssales.com",
          licenseNumber: "AZ-BR-12345",
          specializations: ["Laundromats", "Car Washes", "Self-Service"],
          yearsExperience: 18,
          regions: ["Arizona", "Nevada", "New Mexico"],
          verified: true,
          profileImageUrl: null,
          totalListings: 45,
          activeListings: 12,
          soldListings: 33,
          storefrontEnabled: true,
        },
        {
          id: "3",
          slug: "coastal-laundry-brokers",
          companyName: "Coastal Laundry Brokers",
          nickname: null,
          bio: "Specialists in coastal California laundromat transactions with expertise in high-traffic tourist locations.",
          phone: "(619) 555-7890",
          email: "sales@coastallaundry.com",
          website: "https://coastallaundrybrokers.com",
          licenseNumber: "DRE 87654",
          specializations: ["Laundromats", "Commercial Laundry", "Multi-Unit"],
          yearsExperience: 12,
          regions: ["San Diego", "Orange County", "Central Coast"],
          verified: true,
          profileImageUrl: null,
          totalListings: 32,
          activeListings: 8,
          soldListings: 24,
          storefrontEnabled: true,
        }
      ];
    }
    
    let publicProfiles = allProfiles.filter(p => p.storefrontEnabled);

    if (region && region !== "All Regions") {
      publicProfiles = publicProfiles.filter(p => 
        p.regions?.some((r: string) => r.toLowerCase().includes(region.toLowerCase()))
      );
    }
    
    if (specialty && specialty !== "All Specialties") {
      publicProfiles = publicProfiles.filter(p =>
        p.specializations?.some((s: string) => s.toLowerCase().includes(specialty.toLowerCase()))
      );
    }

    const total = publicProfiles.length;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;
    const paginatedProfiles = publicProfiles.slice(offset, offset + limit);

    const sanitizedProfiles = paginatedProfiles.map(p => ({
      id: p.id,
      slug: p.slug,
      companyName: p.companyName,
      nickname: p.nickname,
      bio: p.bio,
      phone: p.phone,
      email: p.email,
      website: p.website,
      licenseNumber: p.licenseNumber,
      specializations: p.specializations,
      yearsExperience: p.yearsExperience,
      regions: p.regions,
      verified: p.verified,
      profileImageUrl: p.profileImageUrl,
      totalListings: p.totalListings,
      activeListings: p.activeListings,
      soldListings: p.soldListings,
    }));

    res.json({
      brokers: sanitizedProfiles,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      }
    });
  } catch (error: unknown) {
    console.error("Error fetching brokers:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/brokers/:id/listings", async (req, res) => {
  try {
    const { id } = req.params;
    
    let brokerProfile = await storage.getBrokerProfileBySlug(id);
    if (!brokerProfile) {
      brokerProfile = await storage.getBrokerProfile(parseInt(id));
    }
    
    if (!brokerProfile) {
      return res.status(404).json({ error: "Broker not found" });
    }

    if (!brokerProfile.storefrontEnabled) {
      return res.status(404).json({ error: "Broker storefront is not public" });
    }

    const allListings = brokerProfile.userId 
      ? await storage.getListingsByUserId(brokerProfile.userId)
      : [];
    const activeListings = allListings.filter(l => l.status === "active");

    res.json({ listings: activeListings });
  } catch (error: unknown) {
    console.error("Error fetching broker listings:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/brokers/:slug/storefront", async (req, res) => {
  try {
    const { slug } = req.params;
    
    const brokerProfile = await storage.getBrokerProfileBySlug(slug);
    if (!brokerProfile) {
      return res.status(404).json({ error: "Broker not found" });
    }

    if (!brokerProfile.storefrontEnabled) {
      return res.status(404).json({ error: "Broker storefront is not public" });
    }

    const allListings = brokerProfile.userId 
      ? await storage.getListingsByUserId(brokerProfile.userId)
      : [];
    const activeListings = allListings.filter(l => l.status === "active");

    res.json({
      profile: {
        id: brokerProfile.id,
        companyName: brokerProfile.companyName,
        bio: brokerProfile.bio,
        phone: brokerProfile.phone,
        email: brokerProfile.email,
        website: brokerProfile.website,
        licenseNumber: brokerProfile.licenseNumber,
        specializations: brokerProfile.specializations,
        yearsExperience: brokerProfile.yearsExperience,
        regions: brokerProfile.regions,
        verified: brokerProfile.verified,
        profileImageUrl: brokerProfile.profileImageUrl,
        nickname: brokerProfile.nickname,
        storefrontBanner: brokerProfile.storefrontBanner,
        storefrontTheme: brokerProfile.storefrontTheme,
        testimonials: brokerProfile.testimonials,
        totalListings: brokerProfile.totalListings,
        activeListings: brokerProfile.activeListings,
        soldListings: brokerProfile.soldListings,
      },
      listings: activeListings,
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/brokers/my-profile", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const brokerProfile = await storage.getBrokerProfileByUserId(currentUser.userId);
    if (!brokerProfile) {
      return res.status(404).json({ error: "Broker profile not found" });
    }

    res.json(brokerProfile);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.put("/brokers/my-profile", requireAuth, rateLimitMiddleware(20, 60000, "broker-profile"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const brokerProfile = await storage.getBrokerProfileByUserId(currentUser.userId);
    if (!brokerProfile) {
      return res.status(404).json({ error: "Broker profile not found" });
    }

    const updatedProfile = await storage.updateBrokerProfile(brokerProfile.id, req.body);
    res.json(updatedProfile);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/brokers/my-listings", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const brokerListings = await storage.getListingsByUserId(currentUser.userId);
    
    const listingsWithStats = brokerListings.map(listing => {
      const daysListed = listing.listedAt 
        ? Math.floor((Date.now() - new Date(listing.listedAt).getTime()) / (1000 * 60 * 60 * 24))
        : undefined;
      
      return {
        ...listing,
        daysListed,
      };
    });

    res.json(listingsWithStats);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/brokers/my-listings", requireAuth, rateLimitMiddleware(20, 60000, "broker-listing"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const brokerListingSchema = z.object({
      title: z.string().min(1, "Title is required").max(500),
      description: z.string().optional(),
      price: z.union([z.string(), z.number()]).optional(),
      status: z.string().max(50).optional(),
      city: z.string().max(200).optional(),
      region: z.string().max(200).optional(),
      country: z.string().max(100).optional(),
    }).passthrough();
    const parsed = brokerListingSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });

    const listingData = {
      ...parsed.data,
      userId: currentUser.userId,
      status: parsed.data.status || "draft",
      listedAt: parsed.data.status === "active" ? new Date() : null,
    };

    const newListing = await storage.createListing(listingData);
    res.json(newListing);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/brokers/my-leads", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const brokerListings = await storage.getListingsByUserId(currentUser.userId);
    const listingIds = brokerListings.map(l => l.id);

    if (listingIds.length === 0) {
      return res.json([]);
    }

    const leads = await storage.getListingInquiriesByListingIds(listingIds);
    
    const leadsWithListing = leads.map(lead => {
      const listing = brokerListings.find(l => l.id === lead.listingId);
      return {
        ...lead,
        listingTitle: listing?.title || "Unknown Listing",
      };
    });

    res.json(leadsWithListing);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.patch("/brokers/my-leads/:id", requireAuth, rateLimitMiddleware(20, 60000, "broker-lead-edit"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    
    const lead = await storage.getListingInquiry(id);
    if (!lead) {
      return res.status(404).json({ error: "Lead not found" });
    }

    const brokerListings = await storage.getListingsByUserId(currentUser.userId);
    const listingIds = brokerListings.map(l => l.id);
    
    if (lead.listingId && !listingIds.includes(lead.listingId)) {
      return res.status(403).json({ error: "Not authorized to update this lead" });
    }

    const { status, response } = req.body;
    const updateData: any = {};
    if (status) updateData.status = status;
    if (response) {
      updateData.response = response;
      updateData.respondedAt = new Date();
    }

    const updatedLead = await storage.updateListingInquiry(id, updateData);
    res.json(updatedLead);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/broker/profile", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const brokerProfile = await storage.getBrokerProfileByUserId(currentUser.userId);
    if (!brokerProfile) {
      return res.status(404).json({ error: "Broker profile not found" });
    }

    res.json(brokerProfile);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/broker/listings", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const brokerListingsList = await storage.getListingsByUserId(currentUser.userId);
    
    const listingsWithStats = brokerListingsList.map(listing => {
      const daysListed = listing.listedAt 
        ? Math.floor((Date.now() - new Date(listing.listedAt).getTime()) / (1000 * 60 * 60 * 24))
        : undefined;
      
      return {
        ...listing,
        daysListed,
      };
    });

    res.json(listingsWithStats);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/broker-applications", rateLimitMiddleware(3, 60000, "broker-applications"), async (req, res) => {
  try {
    const brokerApplicationSchema = z.object({
      companyName: z.string().min(1).max(200),
      contactName: z.string().min(1).max(200),
      email: z.string().email().max(254),
      phone: z.string().min(1).max(30),
      licenseNumber: z.string().max(100).optional(),
      website: z.string().max(500).optional(),
      bio: z.string().min(1).max(5000),
      yearsExperience: z.number().or(z.string()),
      regions: z.array(z.string().max(100)).optional(),
      specializations: z.array(z.string().max(100)).optional(),
      totalTransactions: z.number().or(z.string()).optional(),
      agreeToTerms: z.literal(true, { errorMap: () => ({ message: "You must agree to the terms" }) }),
    });
    const brokerParsed = brokerApplicationSchema.safeParse(req.body);
    if (!brokerParsed.success) {
      return res.status(400).json({ error: brokerParsed.error.issues[0]?.message || "Missing required fields" });
    }
    const { companyName, contactName, email, phone, licenseNumber, website, bio, yearsExperience, regions, specializations, totalTransactions, agreeToTerms } = brokerParsed.data;

    const notifyOwner = async () => {
      try {
        const { sendEmail } = await import("../notifications");
        const emailBody = `
New Broker Application Submitted

Company: ${companyName}
Contact: ${contactName}
Email: ${email}
Phone: ${phone}
License: ${licenseNumber || 'Not provided'}
Website: ${website || 'Not provided'}
Experience: ${yearsExperience}
Transactions: ${totalTransactions || 'Not specified'}

Regions: ${regions?.join(', ') || 'None selected'}
Specializations: ${specializations?.join(', ') || 'None selected'}

Bio:
${bio}

---
Review and approve at: https://washbizhub.com/admin/brokers
        `.trim();

        await sendEmail({
          to: "nick@washbizhub.com",
          subject: `New Broker Application: ${companyName}`,
          text: emailBody,
          html: emailBody.replace(/\n/g, '<br>')
        });
      } catch (e) {
        console.error("Failed to send broker application notification:", e);
      }
    };

    notifyOwner();

    res.json({ 
      success: true, 
      message: "Application submitted successfully. We'll review it within 2 business days." 
    });
  } catch (error: unknown) {
    console.error("Broker application error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ==================== SUBSCRIPTION MANAGEMENT ====================

async function createOrGetCoupon(percentOff: number): Promise<string> {
  if (!stripe) {
    throw new Error("Stripe not configured");
  }
  
  const couponId = `promo-${percentOff}-percent`;
  
  try {
    const coupon = await stripe.coupons.retrieve(couponId);
    return coupon.id;
  } catch (error: unknown) {
    if (error.code === 'resource_missing') {
      const coupon = await stripe.coupons.create({
        id: couponId,
        percent_off: percentOff,
        duration: 'forever',
        name: `${percentOff}% Off Promo`,
      });
      return coupon.id;
    }
    throw error;
  }
}

router.post("/subscriptions/upgrade", requireAuth, rateLimitMiddleware(10, 60000, "sub-upgrade"), async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }
    
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { priceId, promoCode } = req.body;
    if (!priceId) {
      return res.status(400).json({ error: "Price ID required" });
    }

    const validPromoCode = process.env.SEO_SUITE_PROMO_CODE || "nickisthecoolest";
    const promoDiscount = parseFloat(process.env.SEO_SUITE_PROMO_DISCOUNT || "0.40");
    
    let discountPercentage = 0;
    if (promoCode && promoCode.toLowerCase() === validPromoCode.toLowerCase()) {
      discountPercentage = Math.floor(promoDiscount * 100);
    }

    let customerId = currentUser.user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: currentUser.user.email,
        metadata: {
          userId: currentUser.userId,
        },
      });
      customerId = customer.id;
      await storage.updateUser(currentUser.userId, { stripeCustomerId: customerId });
    }

    if (currentUser.user.stripeSubscriptionId) {
      const subscription = await stripe.subscriptions.retrieve(currentUser.user.stripeSubscriptionId);
      
      const updateConfig: any = {
        items: [{
          id: subscription.items.data[0].id,
          price: priceId,
        }],
        proration_behavior: 'create_prorations',
        metadata: {
          promoCode: promoCode || '',
        },
      };

      if (discountPercentage > 0) {
        updateConfig.coupon = await createOrGetCoupon(discountPercentage);
      }

      const updatedSubscription = await stripe.subscriptions.update(
        currentUser.user.stripeSubscriptionId,
        updateConfig
      );
      
      res.json({ subscription: updatedSubscription });
    } else {
      const sessionConfig: any = {
        customer: customerId,
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{
          price: priceId,
          quantity: 1,
        }],
        success_url: `${req.headers.origin}/settings?success=true`,
        cancel_url: `${req.headers.origin}/settings?canceled=true`,
        metadata: {
          promoCode: promoCode || '',
        },
      };

      if (discountPercentage > 0) {
        sessionConfig.discounts = [{
          coupon: await createOrGetCoupon(discountPercentage),
        }];
      }

      const session = await stripe.checkout.sessions.create(sessionConfig);

      res.json({ url: session.url });
    }
  } catch (error: unknown) {
    console.error("Upgrade error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/subscriptions/cancel", requireAuth, rateLimitMiddleware(10, 60000, "sub-cancel"), async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }
    
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!currentUser.user.stripeSubscriptionId) {
      return res.status(400).json({ error: "No active subscription" });
    }

    const { reason } = req.body;

    const subscription = await stripe.subscriptions.update(
      currentUser.user.stripeSubscriptionId,
      {
        cancel_at_period_end: true,
        metadata: {
          cancellation_reason: reason || "No reason provided",
        },
      }
    );

    await storage.updateUser(currentUser.userId, { 
      subscriptionTier: "free",
      isPro: false 
    });

    res.json({ 
      message: "Subscription will be cancelled at period end",
      subscription 
    });
  } catch (error: unknown) {
    console.error("Cancel error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/subscriptions/pause", requireAuth, rateLimitMiddleware(10, 60000, "sub-pause"), async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }
    
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!currentUser.user.stripeSubscriptionId) {
      return res.status(400).json({ error: "No active subscription" });
    }

    const subscription = await stripe.subscriptions.update(
      currentUser.user.stripeSubscriptionId,
      {
        pause_collection: {
          behavior: 'keep_as_draft',
        }
      }
    );

    res.json({ 
      success: true, 
      message: "Subscription paused. Resume anytime from settings.",
      status: subscription.status
    });
  } catch (error: unknown) {
    console.error("Pause subscription error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/subscriptions/resume", requireAuth, rateLimitMiddleware(10, 60000, "sub-resume"), async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }
    
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!currentUser.user.stripeSubscriptionId) {
      return res.status(400).json({ error: "No active subscription" });
    }

    const subscription = await stripe.subscriptions.update(
      currentUser.user.stripeSubscriptionId,
      {
        pause_collection: null
      }
    );

    res.json({ 
      success: true, 
      message: "Subscription resumed successfully!",
      status: subscription.status
    });
  } catch (error: unknown) {
    console.error("Resume subscription error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/users/check-username", async (req, res) => {
  try {
    const { username } = req.query;
    
    if (!username || typeof username !== 'string') {
      return res.status(400).json({ error: "Username required" });
    }

    if (username.length < 3) {
      return res.json({ available: false, reason: "Username must be at least 3 characters" });
    }

    if (username.length > 30) {
      return res.json({ available: false, reason: "Username must be 30 characters or less" });
    }

    if (!/^[a-z0-9_]+$/.test(username)) {
      return res.json({ available: false, reason: "Username can only contain lowercase letters, numbers, and underscores" });
    }

    const existingUser = await db.select().from(users).where(eq(users.username, username)).limit(1);
    
    res.json({ 
      available: existingUser.length === 0,
      reason: existingUser.length > 0 ? "Username is already taken" : null
    });
  } catch (error: unknown) {
    console.error("Check username error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.patch("/users/profile", requireAuth, rateLimitMiddleware(20, 60000, "user-profile"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { firstName, lastName, phone, tagline, bio, username } = req.body;

    const updatedUser = await storage.updateUser(currentUser.user.id, {
      firstName: firstName !== undefined ? firstName : currentUser.user.firstName,
      lastName: lastName !== undefined ? lastName : currentUser.user.lastName,
      phone: phone !== undefined ? phone : currentUser.user.phone,
      tagline: tagline !== undefined ? tagline : currentUser.user.tagline,
      bio: bio !== undefined ? bio : currentUser.user.bio,
      username: username !== undefined ? username : currentUser.user.username,
    });

    res.json(updatedUser);
  } catch (error: unknown) {
    console.error("Update profile error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/subscriptions/billing-portal", requireAuth, rateLimitMiddleware(10, 60000, "billing-portal"), async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }
    
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    let customerId = currentUser.user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: currentUser.user.email || undefined,
        metadata: {
          userId: currentUser.userId,
        },
      });
      customerId = customer.id;
      await storage.updateUser(currentUser.userId, { stripeCustomerId: customerId });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${req.headers.origin}/settings`,
    });

    res.json({ url: session.url });
  } catch (error: unknown) {
    console.error("Billing portal error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/subscriptions/invoices", requireAuth, async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }
    
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const customerId = currentUser.user.stripeCustomerId;
    if (!customerId) {
      return res.json({ invoices: [], hasStripeCustomer: false });
    }

    const stripeInvoices = await stripe.invoices.list({
      customer: customerId,
      limit: 20,
    });

    const invoices = stripeInvoices.data.map((inv) => ({
      id: inv.id,
      date: new Date(inv.created * 1000).toISOString(),
      amount: (inv.amount_paid || 0) / 100,
      status: inv.status === "paid" ? "paid" : inv.status === "open" ? "pending" : "failed",
      pdfUrl: inv.invoice_pdf || "#",
      description: inv.description || `Invoice ${inv.number || inv.id}`,
    }));

    res.json({ invoices, hasStripeCustomer: true });
  } catch (error: unknown) {
    console.error("Invoices fetch error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ==================== ONBOARDING ====================

router.get("/onboarding/state", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    res.json({
      completed: currentUser.user.onboardingCompleted || false,
      step: currentUser.user.onboardingStep || 0,
      checklist: currentUser.user.onboardingChecklist || {
        profileComplete: false,
        locationAdded: false,
        machinesAdded: false,
        firstSaleComplete: false,
        teamInvited: false
      }
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

const ALLOWED_CHECKLIST_KEYS = ["business_info", "add_machines", "invite_team", "connect_payments", "launch_website"] as const;

router.patch("/onboarding/progress", requireAuth, rateLimitMiddleware(30, 60000, "onboard-progress"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { step, checklistItem, completed } = req.body;

    const updates: any = {};
    
    if (step !== undefined) {
      updates.onboardingStep = step;
    }
    
    if (completed !== undefined) {
      updates.onboardingCompleted = completed;
    }

    if (checklistItem) {
      if (!ALLOWED_CHECKLIST_KEYS.includes(checklistItem)) {
        return res.status(400).json({ 
          error: "Invalid checklist item", 
          allowedKeys: ALLOWED_CHECKLIST_KEYS 
        });
      }
      
      const currentChecklist = currentUser.user.onboardingChecklist || {};
      updates.onboardingChecklist = {
        ...currentChecklist,
        [checklistItem]: true
      };
    }

    await storage.updateUser(currentUser.userId, updates);

    res.json({ success: true, ...updates });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/dashboard/summary", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = currentUser.user;

    let subscriptionEnd = null;
    let subscriptionStatus = "none";
    
    if (stripe && user.stripeSubscriptionId) {
      try {
        const subscription = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
        subscriptionStatus = subscription.status;
        subscriptionEnd = subscription.current_period_end ? new Date(subscription.current_period_end * 1000).toISOString() : null;
      } catch (e) {
      }
    }

    const recentActivity: any[] = [];

    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        companyName: user.companyName,
        role: user.role,
        numberOfLocations: user.numberOfLocations || 1
      },
      subscription: {
        tier: user.subscriptionTier || "free",
        status: subscriptionStatus,
        endsAt: subscriptionEnd,
        isPro: user.isPro,
        hasStripeCustomer: !!user.stripeCustomerId
      },
      onboarding: {
        completed: user.onboardingCompleted || false,
        step: user.onboardingStep || 0,
        checklist: user.onboardingChecklist || {}
      },
      recentActivity
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/dashboard/my-listings", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const userListings = await db
      .select()
      .from(listings)
      .where(eq(listings.userId, currentUser.userId))
      .orderBy(desc(listings.createdAt));

    const totalViews = userListings.reduce((sum, l) => sum + (l.viewCount || 0), 0);
    const totalInquiries = userListings.reduce((sum, l) => sum + (l.inquiryCount || 0), 0);
    const totalNdaRequests = userListings.reduce((sum, l) => sum + (l.ndaRequestCount || 0), 0);

    const tierOrder = ['free', 'basic', 'showcase', 'diamond'];
    let highestTier = 'free';
    for (const listing of userListings) {
      const currentTierIndex = tierOrder.indexOf(listing.subscriptionTier || 'free');
      const highestTierIndex = tierOrder.indexOf(highestTier);
      if (currentTierIndex > highestTierIndex) {
        highestTier = listing.subscriptionTier || 'free';
      }
    }

    const topPerforming = [...userListings]
      .sort((a, b) => {
        const aScore = (a.viewCount || 0) + (a.inquiryCount || 0) * 10;
        const bScore = (b.viewCount || 0) + (b.inquiryCount || 0) * 10;
        return bScore - aScore;
      })
      .slice(0, 5);

    res.json({
      listings: userListings,
      summary: {
        totalListings: userListings.length,
        activeListings: userListings.filter(l => l.status === 'active').length,
        draftListings: userListings.filter(l => l.status === 'draft').length,
        soldListings: userListings.filter(l => l.status === 'sold').length,
        totalViews,
        totalInquiries,
        totalNdaRequests,
        highestTier,
      },
      topPerforming,
      tierBenefits: LISTING_TIER_BENEFITS,
    });
  } catch (error: unknown) {
    console.error("Error fetching user listings:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ==================== EQUIPMENT LISTINGS ====================

router.get("/equipment-listings", async (req, res) => {
  try {
    const { category, condition, brand, status = "active" } = req.query;
    const result = await db.execute(sql`
      SELECT id, user_id as "userId", title, description, category, brand, model, 
             condition, year_manufactured as "yearManufactured", images, videos, 
             featured_image as "featuredImage", price, negotiable, city, state, 
             zip_code as "zipCode", contact_name as "contactName", 
             contact_email as "contactEmail", contact_phone as "contactPhone",
             preferred_contact as "preferredContact",
             vault_verified as "vaultVerified", vault_valuation as "vaultValuation",
             listing_tier as "listingTier", expires_at as "expiresAt",
             featured_at as "featuredAt", ai_description as "aiDescription",
             capacity, fuel_type as "fuelType", voltage, serial_number as "serialNumber",
             quantity, slug, status, views, inquiries, 
             created_at as "createdAt", updated_at as "updatedAt"
      FROM equipment_listings 
      WHERE status = ${status}
      ORDER BY featured_at DESC NULLS LAST, created_at DESC
    `);
    res.json(result.rows || []);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

function generateEquipmentSEO(data: any) {
  const title = data.title || "";
  const brand = data.brand || "";
  const condition = data.condition || "good";
  const city = data.city || "";
  const state = data.state || "";
  const price = data.price || "";
  const category = data.category || "equipment";
  
  const slug = `${title}-${city}-${state}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 100);
  
  const conditionLabels: Record<string, string> = {
    new: "Brand New",
    like_new: "Like New",
    good: "Good Condition",
    fair: "Fair Condition",
    parts: "For Parts/Repair"
  };
  const conditionLabel = conditionLabels[condition] || "Used";
  
  const seoTitle = `${title} | ${conditionLabel} | $${price} — WashBizHub`.substring(0, 60);
  
  const location = city && state ? `${city}, ${state}` : "";
  const seoDescription = `Buy ${conditionLabel.toLowerCase()} ${brand ? brand + " " : ""}${category} in ${location}. ${data.negotiable !== false ? "Price negotiable. " : ""}Professional seller on WashBizHub, the trusted laundromat equipment marketplace.`.substring(0, 155);
  
  const seoKeywords = [
    `buy ${category}`,
    `${brand} ${category}`.trim(),
    `used commercial ${category}`,
    `laundromat ${category} for sale`,
    `${city} laundry equipment`,
    `${condition} ${category}`
  ].filter(k => k.trim());
  
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": title,
    "description": data.description?.substring(0, 500) || "",
    "brand": brand ? { "@type": "Brand", "name": brand } : undefined,
    "model": data.model || undefined,
    "category": `Commercial Laundry Equipment > ${category}`,
    "itemCondition": condition === "new" ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
    "offers": {
      "@type": "Offer",
      "price": price,
      "priceCurrency": "USD",
      "availability": "https://schema.org/InStock",
      "seller": {
        "@type": "Organization",
        "name": "WashBizHub Marketplace"
      },
      "areaServed": {
        "@type": "Place",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": city,
          "addressRegion": state,
          "addressCountry": "US"
        }
      }
    },
    "image": data.images?.[0] || undefined,
    "aggregateRating": undefined
  };
  
  return { slug, seoTitle, seoDescription, seoKeywords, structuredData };
}

router.post("/equipment-listings", rateLimitMiddleware(10, 60000, "equip-list"), async (req, res) => {
  try {
    const equipSchema = z.object({
      title: z.string().min(1).max(500),
      description: z.string().max(5000).optional(),
      category: z.string().min(1).max(100),
      brand: z.string().max(200).optional(),
      model: z.string().max(200).optional(),
      condition: z.string().min(1).max(50),
      yearManufactured: z.number().optional(),
      price: z.any().optional(),
      priceNegotiable: z.boolean().optional(),
      city: z.string().min(1).max(200),
      state: z.string().min(1).max(100),
      zipCode: z.string().max(20).optional(),
      contactName: z.string().min(1).max(200),
      contactEmail: z.string().email().max(254),
      contactPhone: z.string().max(30).optional(),
      preferredContact: z.string().optional(),
      images: z.array(z.string()).optional(),
      videos: z.array(z.string()).optional(),
      vaultAppraisalId: z.number().optional(),
      vaultVerified: z.boolean().optional(),
      vaultValuation: z.any().optional(),
      aiDescription: z.string().max(5000).optional(),
      listingTier: z.enum(["free", "pro", "featured"]).optional(),
      capacity: z.string().optional(),
      fuelType: z.string().optional(),
      voltage: z.string().optional(),
      serialNumber: z.string().optional(),
      quantity: z.number().optional(),
    });
    const eqp = equipSchema.safeParse(req.body);
    if (!eqp.success) return res.status(400).json({ error: eqp.error.issues[0]?.message || "Invalid input" });
    const data = eqp.data;
    
    const tier = data.listingTier || "free";
    const maxImages = tier === "free" ? 3 : 5;
    const trimmedImages = (data.images || []).slice(0, maxImages);
    
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + (tier === "free" ? 30 : tier === "pro" ? 90 : 180));
    
    const seo = generateEquipmentSEO(data);
    
    const userId = (req as any).user?.id || null;
    // Anonymous submissions enter moderation queue (matches laundromat /api/listing-submissions pattern).
    // Authenticated users can publish directly.
    const initialStatus = userId ? "active" : "pending";
    
    const result = await db.insert(equipmentListings).values({
      userId,
      title: data.title,
      description: data.description || data.aiDescription,
      category: data.category,
      brand: data.brand || null,
      model: data.model || null,
      condition: data.condition,
      yearManufactured: data.yearManufactured || null,
      price: data.price?.toString() || "0",
      negotiable: data.priceNegotiable !== false,
      city: data.city,
      state: data.state,
      zipCode: data.zipCode || null,
      contactName: data.contactName,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone || null,
      preferredContact: data.preferredContact || "email",
      images: trimmedImages,
      videos: data.videos || [],
      vaultAppraisalId: data.vaultAppraisalId || null,
      vaultVerified: data.vaultVerified || false,
      vaultValuation: data.vaultValuation || null,
      aiDescription: data.aiDescription || null,
      listingTier: tier,
      expiresAt,
      capacity: data.capacity || null,
      fuelType: data.fuelType || null,
      voltage: data.voltage || null,
      serialNumber: data.serialNumber || null,
      quantity: data.quantity || 1,
      status: initialStatus,
      slug: seo.slug,
      seoTitle: seo.seoTitle,
      seoDescription: seo.seoDescription,
      seoKeywords: seo.seoKeywords,
      structuredData: seo.structuredData,
    }).returning();
    res.json(result[0]);
  } catch (error: unknown) {
    console.error("Equipment listing error:", error);
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.get("/equipment-listings/my", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "Not authenticated" });
    const result = await db.execute(sql`
      SELECT id, user_id as "userId", title, description, category, brand, model, 
             condition, year_manufactured as "yearManufactured", images, videos, 
             featured_image as "featuredImage", price, negotiable, city, state, 
             zip_code as "zipCode", contact_name as "contactName", 
             contact_email as "contactEmail", contact_phone as "contactPhone",
             preferred_contact as "preferredContact",
             vault_verified as "vaultVerified", vault_valuation as "vaultValuation",
             listing_tier as "listingTier", expires_at as "expiresAt",
             featured_at as "featuredAt", ai_description as "aiDescription",
             capacity, fuel_type as "fuelType", voltage, serial_number as "serialNumber",
             quantity, slug, status, views, inquiries, 
             created_at as "createdAt", updated_at as "updatedAt"
      FROM equipment_listings 
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
    `);
    res.json(result.rows || []);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/equipment-listings/:id", async (req, res) => {
  try {
    const idOrSlug = req.params.id;
    const result = await db.execute(sql`
      SELECT id, user_id as "userId", title, description, category, brand, model, 
             condition, year_manufactured as "yearManufactured", images, videos, 
             featured_image as "featuredImage", price, negotiable, city, state, 
             zip_code as "zipCode", contact_name as "contactName", 
             contact_email as "contactEmail", contact_phone as "contactPhone",
             preferred_contact as "preferredContact",
             vault_verified as "vaultVerified", vault_valuation as "vaultValuation",
             listing_tier as "listingTier", expires_at as "expiresAt",
             featured_at as "featuredAt", ai_description as "aiDescription",
             capacity, fuel_type as "fuelType", voltage, serial_number as "serialNumber",
             quantity, slug, status, views, inquiries, 
             created_at as "createdAt", updated_at as "updatedAt"
      FROM equipment_listings 
      WHERE id = ${idOrSlug} OR slug = ${idOrSlug}
    `);
    if (!result.rows || result.rows.length === 0) {
      return res.status(404).json({ error: "Listing not found" });
    }
    await db.execute(sql`
      UPDATE equipment_listings 
      SET views = views + 1 
      WHERE id = ${result.rows[0].id}
    `);
    res.json(result.rows[0]);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.put("/equipment-listings/:id", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    const listingId = req.params.id;
    const existing = await db.execute(sql`SELECT user_id FROM equipment_listings WHERE id = ${listingId}`);
    if (!existing.rows?.[0]) return res.status(404).json({ error: "Listing not found" });
    if (existing.rows[0].user_id !== userId) return res.status(403).json({ error: "Not authorized" });
    
    const updateSchema = z.object({
      title: z.string().min(1).max(500).optional(),
      description: z.string().max(5000).optional(),
      price: z.any().optional(),
      negotiable: z.boolean().optional(),
      condition: z.string().optional(),
      status: z.enum(["active", "sold", "expired", "draft"]).optional(),
      images: z.array(z.string()).optional(),
      contactPhone: z.string().optional(),
      contactEmail: z.string().email().optional(),
    });
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });
    
    const updates: any = { updatedAt: new Date() };
    if (parsed.data.title !== undefined) updates.title = parsed.data.title;
    if (parsed.data.description !== undefined) updates.description = parsed.data.description;
    if (parsed.data.price !== undefined) updates.price = parsed.data.price?.toString();
    if (parsed.data.negotiable !== undefined) updates.negotiable = parsed.data.negotiable;
    if (parsed.data.condition !== undefined) updates.condition = parsed.data.condition;
    if (parsed.data.status !== undefined) updates.status = parsed.data.status;
    if (parsed.data.images !== undefined) updates.images = parsed.data.images;
    if (parsed.data.contactPhone !== undefined) updates.contactPhone = parsed.data.contactPhone;
    if (parsed.data.contactEmail !== undefined) updates.contactEmail = parsed.data.contactEmail;
    
    const result = await db.update(equipmentListings)
      .set(updates)
      .where(eq(equipmentListings.id, listingId))
      .returning();
    res.json(result[0]);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.delete("/equipment-listings/:id", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    const listingId = req.params.id;
    const existing = await db.execute(sql`SELECT user_id FROM equipment_listings WHERE id = ${listingId}`);
    if (!existing.rows?.[0]) return res.status(404).json({ error: "Listing not found" });
    if (existing.rows[0].user_id !== userId) return res.status(403).json({ error: "Not authorized" });
    
    await db.update(equipmentListings)
      .set({ status: "expired", updatedAt: new Date() })
      .where(eq(equipmentListings.id, listingId));
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.patch("/equipment-listings/:id/status", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    const listingId = req.params.id;
    const { status } = req.body;
    if (!["active", "sold", "expired", "draft"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }
    const existing = await db.execute(sql`SELECT user_id FROM equipment_listings WHERE id = ${listingId}`);
    if (!existing.rows?.[0]) return res.status(404).json({ error: "Listing not found" });
    if (existing.rows[0].user_id !== userId) return res.status(403).json({ error: "Not authorized" });
    
    await db.update(equipmentListings)
      .set({ status, updatedAt: new Date() })
      .where(eq(equipmentListings.id, listingId));
    res.json({ success: true, status });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/equipment-listings/:id/inquire", rateLimitMiddleware(5, 60000, "equip-inquire"), async (req, res) => {
  try {
    const inquirySchema = z.object({
      name: z.string().min(1).max(200),
      email: z.string().email(),
      phone: z.string().optional(),
      message: z.string().min(1).max(2000),
      clientId: z.string().max(64).optional(),
    });
    const parsed = inquirySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });
    
    const listing = await db.execute(sql`
      SELECT id, title, contact_email, contact_name, user_id FROM equipment_listings WHERE id = ${req.params.id}
    `);
    if (!listing.rows?.[0]) return res.status(404).json({ error: "Listing not found" });
    
    await db.execute(sql`
      UPDATE equipment_listings SET inquiries = inquiries + 1 WHERE id = ${req.params.id}
    `);

    const sellerEmail = listing.rows[0].contact_email;
    if (sellerEmail) {
      try {
        const { sendEmail } = await import("../notifications");
        await sendEmail({
          to: sellerEmail,
          subject: `New inquiry on your listing: ${listing.rows[0].title}`,
          text: `You have a new inquiry on your equipment listing "${listing.rows[0].title}" on WashBizHub.\n\nFrom: ${parsed.data.name}\nEmail: ${parsed.data.email}\n${parsed.data.phone ? `Phone: ${parsed.data.phone}\n` : ""}Message: ${parsed.data.message}\n\nView your listing: https://washbizhub.com/equipment/${req.params.id}`,
          html: `<h2>New Equipment Inquiry</h2><p>You have a new inquiry on your listing <strong>${listing.rows[0].title}</strong>.</p><p><strong>From:</strong> ${parsed.data.name}<br/><strong>Email:</strong> ${parsed.data.email}<br/>${parsed.data.phone ? `<strong>Phone:</strong> ${parsed.data.phone}<br/>` : ""}<strong>Message:</strong> ${parsed.data.message}</p><p><a href="https://washbizhub.com/equipment/${req.params.id}">View Listing</a></p>`
        });
      } catch (emailErr: unknown) {
        console.error("[Equipment Inquiry] Email notification failed:", getErrorMessage(emailErr));
      }
    }
    
    res.json({ success: true, message: "Inquiry sent successfully" });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ==================== SELLER STOREFRONTS ====================

router.get("/seller-storefronts/:slug", async (req, res) => {
  try {
    const result = await db.execute(sql`
      SELECT s.*, u.first_name as "ownerFirstName", u.last_name as "ownerLastName",
             u.profile_image_url as "ownerAvatar"
      FROM seller_storefronts s
      LEFT JOIN users u ON s.user_id = u.id
      WHERE s.slug = ${req.params.slug}
    `);
    if (!result.rows?.[0]) return res.status(404).json({ error: "Seller not found" });
    
    const listings = await db.execute(sql`
      SELECT id, title, brand, model, condition, price, images, city, state, 
             vault_verified as "vaultVerified", listing_tier as "listingTier",
             views, created_at as "createdAt", slug, category
      FROM equipment_listings 
      WHERE user_id = ${result.rows[0].user_id} AND status = 'active'
      ORDER BY featured_at DESC NULLS LAST, created_at DESC
    `);
    
    res.json({ storefront: result.rows[0], listings: listings.rows || [] });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/seller-storefronts", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "Not authenticated" });
    
    const sfSchema = z.object({
      businessName: z.string().min(1).max(200),
      description: z.string().max(2000).optional(),
      website: z.string().max(500).optional(),
      phone: z.string().max(30).optional(),
      email: z.string().email().optional(),
      city: z.string().max(200).optional(),
      state: z.string().max(100).optional(),
      zipCode: z.string().max(20).optional(),
    });
    const parsed = sfSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });
    
    const slug = parsed.data.businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 80);
    
    const seoTitle = `${parsed.data.businessName} — Used Laundromat Equipment | WashBizHub`;
    const seoDescription = `Browse equipment from ${parsed.data.businessName}${parsed.data.city ? ` in ${parsed.data.city}, ${parsed.data.state}` : ""}. Verified seller on WashBizHub marketplace.`;
    
    const result = await db.insert(sellerStorefronts).values({
      userId,
      businessName: parsed.data.businessName,
      slug,
      description: parsed.data.description || null,
      website: parsed.data.website || null,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      city: parsed.data.city || null,
      state: parsed.data.state || null,
      zipCode: parsed.data.zipCode || null,
      seoTitle,
      seoDescription,
    }).returning();
    res.json(result[0]);
  } catch (error: unknown) {
    if (getErrorMessage(error)?.includes("duplicate")) {
      return res.status(409).json({ error: "Storefront already exists for this user" });
    }
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/upload/equipment-image", requireAuth, multerImageUpload.single('file'), rateLimitMiddleware(10, 60000, "equip-img-upload"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const file = req.file;
    const fileExt = file.originalname.split('.').pop() || 'jpg';
    const fileName = `equipment_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

    const objectStorageService = new ObjectStorageService();
    const privateDir = objectStorageService.getPrivateObjectDir();
    const fullPath = `${privateDir}/equipment/${fileName}`;
    const { bucketName, objectName } = parseObjectPath(fullPath);
    
    const bucket = objectStorageClient.bucket(bucketName);
    await bucket.file(objectName).save(file.buffer, {
      metadata: {
        contentType: file.mimetype,
      },
    });

    const normalizedUrl = `/objects/equipment/${fileName}`;
    
    await objectStorageService.trySetObjectEntityAclPolicy(normalizedUrl, {
      owner: 'system',
      visibility: 'public',
    });

    res.json({ 
      success: true, 
      url: normalizedUrl,
      filename: fileName
    });
  } catch (error: unknown) {
    console.error("[Equipment Image Upload] Error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Upload failed" });
  }
});

// ==================== SUPPLY LISTINGS ====================

router.get("/supply-listings", async (req, res) => {
  try {
    const { category, status = "active" } = req.query;
    const result = await db.select().from(supplyListings)
      .where(eq(supplyListings.status, status as string))
      .orderBy(desc(supplyListings.createdAt));
    res.json(result);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/supply-listings", rateLimitMiddleware(10, 60000, "supply-list"), async (req, res) => {
  try {
    const supplySchema = z.object({ title: z.string().min(1).max(500), description: z.string().max(5000).optional(), category: z.string().min(1).max(100), brand: z.string().max(200).optional(), sku: z.string().max(100).optional(), price: z.any().optional(), minimumOrder: z.number().optional(), city: z.string().min(1).max(200), state: z.string().min(1).max(100), zipCode: z.string().max(20).optional(), shipsNationwide: z.boolean().optional(), contactName: z.string().min(1).max(200), contactEmail: z.string().email().max(254), contactPhone: z.string().max(30).optional(), images: z.array(z.string()).optional(), videos: z.array(z.string()).optional() });
    const sup = supplySchema.safeParse(req.body);
    if (!sup.success) return res.status(400).json({ error: sup.error.issues[0]?.message || "Invalid input" });
    const data = sup.data;
    const result = await db.insert(supplyListings).values({
      title: data.title,
      description: data.description,
      category: data.category,
      brand: data.brand || null,
      sku: data.sku || null,
      price: data.price?.toString() || null,
      minimumOrder: data.minimumOrder || null,
      city: data.city,
      state: data.state,
      zipCode: data.zipCode || null,
      shipsNationwide: data.shipsNationwide !== false,
      contactName: data.contactName,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone || null,
      images: data.images || [],
      videos: data.videos || [],
      status: "active",
    }).returning();
    res.json(result[0]);
  } catch (error: unknown) {
    console.error("Supply listing error:", error);
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.get("/supply-listings/:id", async (req, res) => {
  try {
    const result = await db.select().from(supplyListings)
      .where(eq(supplyListings.id, req.params.id));
    if (!result[0]) {
      return res.status(404).json({ error: "Listing not found" });
    }
    await db.update(supplyListings)
      .set({ views: sql`${supplyListings.views} + 1` })
      .where(eq(supplyListings.id, req.params.id));
    res.json(result[0]);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ==================== PROFESSIONAL DIRECTORY ====================

router.get("/professional-directory", async (req, res) => {
  try {
    const { category, state, verified, status = "active" } = req.query;
    let query = db.select().from(professionalDirectory)
      .where(eq(professionalDirectory.status, status as string))
      .orderBy(desc(professionalDirectory.createdAt));
    
    const result = await query;
    let filtered = result;
    
    if (category && category !== "all") {
      filtered = filtered.filter(p => p.category === category);
    }
    if (state && state !== "all") {
      filtered = filtered.filter(p => p.primaryState === state);
    }
    if (verified === "true") {
      filtered = filtered.filter(p => p.verified);
    }
    
    res.json(filtered);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/professional-directory", rateLimitMiddleware(10, 60000, "prof-dir"), async (req, res) => {
  try {
    const profSchema = z.object({ name: z.string().min(1).max(200), companyName: z.string().max(200).optional(), title: z.string().max(200).optional(), category: z.string().min(1).max(100), specialties: z.array(z.string()).optional(), certifications: z.array(z.string()).optional(), yearsExperience: z.number().optional(), licensedStates: z.array(z.string()).optional(), primaryState: z.string().min(1).max(50), serviceStates: z.array(z.string()).optional(), city: z.string().max(200).optional(), zipCode: z.string().max(20).optional(), serviceRadius: z.number().optional(), email: z.string().email().max(254), phone: z.string().max(30).optional(), website: z.string().max(500).optional(), preferredContact: z.string().max(50).optional(), bio: z.string().max(5000).optional(), profileImage: z.string().max(1000).optional(), coverImage: z.string().max(1000).optional(), linkedIn: z.string().max(500).optional() });
    const prp = profSchema.safeParse(req.body);
    if (!prp.success) return res.status(400).json({ error: prp.error.issues[0]?.message || "Invalid input" });
    const data = prp.data;
    const userId = req.user ? (req.user as any).id : null;
    
    const result = await db.insert(professionalDirectory).values({
      userId,
      name: data.name,
      companyName: data.companyName || null,
      title: data.title || null,
      category: data.category,
      specialties: data.specialties || [],
      certifications: data.certifications || [],
      yearsExperience: data.yearsExperience || null,
      licensedStates: data.licensedStates || [],
      primaryState: data.primaryState,
      serviceStates: data.serviceStates || [],
      city: data.city || null,
      zipCode: data.zipCode || null,
      serviceRadius: data.serviceRadius || null,
      email: data.email,
      phone: data.phone || null,
      website: data.website || null,
      preferredContact: data.preferredContact || "email",
      bio: data.bio || null,
      profileImage: data.profileImage || null,
      coverImage: data.coverImage || null,
      linkedIn: data.linkedIn || null,
      status: "pending",
    }).returning();
    
    res.json(result[0]);
  } catch (error: unknown) {
    console.error("Professional directory error:", error);
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.get("/professional-directory/:id", async (req, res) => {
  try {
    const result = await db.select().from(professionalDirectory)
      .where(eq(professionalDirectory.id, req.params.id));
    if (!result[0]) {
      return res.status(404).json({ error: "Professional not found" });
    }
    await db.update(professionalDirectory)
      .set({ views: sql`${professionalDirectory.views} + 1` })
      .where(eq(professionalDirectory.id, req.params.id));
    res.json(result[0]);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.put("/professional-directory/:id", rateLimitMiddleware(10, 60000, "prof-dir-update"), async (req, res) => {
  try {
    const profUpdateSchema = z.object({ name: z.string().max(200).optional(), companyName: z.string().max(200).optional(), title: z.string().max(200).optional(), category: z.string().max(100).optional(), specialties: z.array(z.string()).optional(), certifications: z.array(z.string()).optional(), yearsExperience: z.number().optional(), licensedStates: z.array(z.string()).optional(), primaryState: z.string().max(50).optional(), serviceStates: z.array(z.string()).optional(), city: z.string().max(200).optional(), zipCode: z.string().max(20).optional(), serviceRadius: z.number().optional(), email: z.string().email().max(254).optional(), phone: z.string().max(30).optional(), website: z.string().max(500).optional(), preferredContact: z.string().max(50).optional(), bio: z.string().max(5000).optional(), profileImage: z.string().max(1000).optional(), coverImage: z.string().max(1000).optional(), linkedIn: z.string().max(500).optional() });
    const pup = profUpdateSchema.safeParse(req.body);
    if (!pup.success) return res.status(400).json({ error: pup.error.issues[0]?.message || "Invalid input" });
    const data = pup.data;
    const result = await db.update(professionalDirectory)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(professionalDirectory.id, req.params.id))
      .returning();
    
    if (!result[0]) {
      return res.status(404).json({ error: "Professional not found" });
    }
    res.json(result[0]);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ==================== SERVICE LISTINGS ====================

router.get("/service-listings", async (req, res) => {
  try {
    const { category, state, status = "active" } = req.query;
    let query = db.select().from(serviceListings)
      .where(eq(serviceListings.status, status as string))
      .orderBy(desc(serviceListings.createdAt));
    
    const result = await query;
    let filtered = result;
    
    if (category && category !== "all") {
      filtered = filtered.filter(s => s.category === category);
    }
    
    res.json(filtered);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/service-listings", rateLimitMiddleware(10, 60000, "svc-list"), async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const svcSchema = z.object({ professionalId: z.string().optional(), title: z.string().min(1).max(500), description: z.string().max(5000), category: z.string().min(1).max(100), priceType: z.string().max(50).optional(), priceFrom: z.any().optional(), priceTo: z.any().optional(), currency: z.string().max(10).optional(), serviceStates: z.array(z.string()).optional(), serviceRadius: z.number().optional(), remoteAvailable: z.boolean().optional(), images: z.array(z.string()).optional(), contactName: z.string().max(200).optional(), contactEmail: z.string().email().max(254).optional(), contactPhone: z.string().max(30).optional() });
    const svp = svcSchema.safeParse(req.body);
    if (!svp.success) return res.status(400).json({ error: svp.error.issues[0]?.message || "Invalid input" });
    const data = svp.data;
    const userId = (req.user as any).id;
    
    const result = await db.insert(serviceListings).values({
      userId,
      professionalId: data.professionalId || null,
      title: data.title,
      description: data.description,
      category: data.category,
      priceType: data.priceType || "hourly",
      priceFrom: data.priceFrom?.toString() || null,
      priceTo: data.priceTo?.toString() || null,
      currency: data.currency || "USD",
      serviceStates: data.serviceStates || [],
      serviceRadius: data.serviceRadius || null,
      remoteAvailable: data.remoteAvailable || false,
      images: data.images || [],
      contactName: data.contactName || null,
      contactEmail: data.contactEmail || null,
      contactPhone: data.contactPhone || null,
      status: "active",
    }).returning();
    
    res.json(result[0]);
  } catch (error: unknown) {
    console.error("Service listing error:", error);
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.get("/service-listings/:id", async (req, res) => {
  try {
    const result = await db.select().from(serviceListings)
      .where(eq(serviceListings.id, req.params.id));
    if (!result[0]) {
      return res.status(404).json({ error: "Service not found" });
    }
    await db.update(serviceListings)
      .set({ views: sql`${serviceListings.views} + 1` })
      .where(eq(serviceListings.id, req.params.id));
    res.json(result[0]);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/alerts", rateLimitMiddleware(10, 60000, "create-alert"), async (req, res) => {
  try {
    const schema = z.object({
      email: z.string().email().max(300),
      alertType: z.enum(["listing", "location"]),
      criteria: z.record(z.any()).optional(),
    });
    const data = schema.parse(req.body);

    let userId: string | null = null;
    const currentUser = await getCurrentUser(req);
    if (currentUser) {
      userId = currentUser.userId;
    }

    const [alert] = await db.insert(savedAlerts).values({
      userId,
      email: data.email,
      alertType: data.alertType,
      criteria: data.criteria || {},
      active: true,
    }).returning();

    res.json(alert);
  } catch (error: unknown) {
    console.error("Create alert error:", error);
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.get("/alerts", async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const alerts = await db.select().from(savedAlerts)
      .where(eq(savedAlerts.userId, currentUser.userId))
      .orderBy(desc(savedAlerts.createdAt));

    res.json(alerts);
  } catch (error: unknown) {
    console.error("Get alerts error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

export default router;
