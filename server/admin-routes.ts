import { getErrorMessage } from "./utils/errors";
import { Router, Request, Response } from "express";
import { db } from "./db";
import { 
  users, listings, forumTopics, forumReplies, courses, enrollments,
  vendors, blogPosts, aiAgents, posTransactions, cleanbiUsage,
  newsletterSubscribers, tenants, pageSeoMetadata,
  acquisitionMemos, calculatorScenarios, resourceUsage,
  favoriteListings, listingViews, activityEvents, serviceGuyUsage,
} from "@shared/schema";
import { z } from "zod";
import { eq, sql, desc, count, sum, gte, and, or, ilike, asc } from "drizzle-orm";
import multer from "multer";
import { ObjectStorageService } from "./objectStorage";
import { storage } from "./storage";

// Input sanitization helpers
function sanitizeString(input: unknown, maxLength = 500): string {
  if (typeof input !== "string") return "";
  return input.trim().substring(0, maxLength).replace(/[<>]/g, "");
}

function sanitizeUrl(input: unknown): string {
  if (typeof input !== "string") return "";
  const trimmed = input.trim().substring(0, 2000);
  // Only allow http/https URLs
  if (!trimmed.match(/^https?:\/\//i) && !trimmed.startsWith("/")) return "";
  return trimmed.replace(/[<>"']/g, "");
}

import * as bcrypt from "bcrypt";

import { sendWeeklyDealDigest } from './deal-digest';

const router = Router();

// Send Weekly Deal Digest manually
router.post("/send-digest", requireAdmin, async (req: Request, res: Response) => {
  try {
    const result = await sendWeeklyDealDigest();
    res.json(result);
  } catch (error: unknown) {
    console.error("Manual digest send error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to send digest" });
  }
});

// Admin password hash from environment variable (secure storage)
// Generate hash: node -e "require('bcrypt').hash('your-secure-password', 12).then(console.log)"
function getAdminPasswordHash(): string | null {
  return process.env.ADMIN_PASSWORD_HASH || null;
}

// Check if email is in admin allowlist from environment variable
// Format: comma-separated emails in ADMIN_EMAILS env var
function isAdminEmail(email: string): boolean {
  const adminEmails = process.env.ADMIN_EMAILS || "nick@washbizhub.com";
  return adminEmails.split(",").map(e => e.trim().toLowerCase()).includes(email.toLowerCase());
}

// Simple session storage (in production, use Redis)
const adminSessions = new Map<string, { email: string; expiresAt: Date; rememberMe: boolean }>();

// Generate secure session token
function generateToken(): string {
  const randomBytes = Array.from({ length: 32 }, () => 
    Math.random().toString(36).substring(2)
  ).join('').substring(0, 64);
  return `admin_${Date.now()}_${randomBytes}`;
}

// Middleware to check admin auth - supports admin token, Google Auth, and Replit Auth sessions
export async function requireAdmin(req: Request, res: Response, next: Function) {
  // First, check for admin token (original method)
  const token = req.headers.authorization?.replace("Bearer ", "") || 
                req.cookies?.adminToken;
  
  if (token) {
    const session = adminSessions.get(token);
    if (session && session.expiresAt >= new Date() && isAdminEmail(session.email)) {
      return next();
    }
    // If token exists but is invalid/expired, clean up
    if (session) {
      adminSessions.delete(token);
    }
  }
  
  // Second, check for Google Auth or Replit Auth session with admin privileges
  try {
    // Google Auth stores user with id, sub, email, claims
    // Replit Auth stores user with sub, claims.sub
    const reqUser = (req as any).user;
    const userId = reqUser?.id || reqUser?.sub || reqUser?.claims?.sub;
    const userEmail = reqUser?.email || reqUser?.claims?.email;
    
    if (userId) {
      const user = await storage.getUser(userId);
      if (user && user.isAdmin) {
        return next();
      }
      // Fallback: check by email if user ID lookup fails
      if (!user && userEmail) {
        const userByEmail = await storage.getUserByEmail(userEmail);
        if (userByEmail && userByEmail.isAdmin) {
          return next();
        }
        if (userByEmail) {
          return res.status(403).json({ error: "Admin access required" });
        }
      }
      // User exists but not admin
      if (user) {
        return res.status(403).json({ error: "Admin access required" });
      }
    }
  } catch (error) {
    console.error("[Admin] Auth session check error:", error);
  }
  
  // No valid authentication found
  return res.status(401).json({ error: "Unauthorized - please sign in" });
}

// Admin login with secure password verification
router.post("/login", async (req: Request, res: Response) => {
  const { email, password, rememberMe } = req.body;
  
  // Verify email is in admin allowlist
  if (!isAdminEmail(email)) {
    console.log(`[Admin] Login attempt from non-admin email: ${email}`);
    return res.status(401).json({ error: "Invalid credentials" });
  }
  
  // Get password hash from environment
  const passwordHash = getAdminPasswordHash();
  if (!passwordHash) {
    console.error("[Admin] ADMIN_PASSWORD_HASH environment variable not set!");
    return res.status(500).json({ error: "Admin authentication not configured" });
  }
  
  // Verify password with bcrypt
  try {
    const isValid = await bcrypt.compare(password, passwordHash);
    if (!isValid) {
      console.log(`[Admin] Invalid password for: ${email}`);
      return res.status(401).json({ error: "Invalid credentials" });
    }
  } catch (error) {
    console.error("[Admin] Password verification error:", error);
    return res.status(500).json({ error: "Authentication error" });
  }
  
  // Create session
  const token = generateToken();
  const sessionDuration = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000; // 30 days or 24 hours
  const expiresAt = new Date(Date.now() + sessionDuration);
  
  adminSessions.set(token, { email, expiresAt, rememberMe: !!rememberMe });
  
  res.cookie("adminToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: sessionDuration
  });
  
  console.log(`[Admin] Successful login: ${email} (remember: ${!!rememberMe})`);
  return res.json({ success: true, token, user: { email } });
});

// Admin logout
router.post("/logout", (req: Request, res: Response) => {
  const token = req.headers.authorization?.replace("Bearer ", "") || 
                req.cookies?.adminToken;
  
  if (token) {
    adminSessions.delete(token);
  }
  
  res.clearCookie("adminToken");
  return res.json({ success: true });
});

// Check auth status
router.get("/check", (req: Request, res: Response) => {
  const token = req.headers.authorization?.replace("Bearer ", "") || 
                req.cookies?.adminToken;
  
  if (!token) {
    return res.json({ authenticated: false });
  }
  
  const session = adminSessions.get(token);
  if (!session || session.expiresAt < new Date()) {
    adminSessions.delete(token);
    return res.json({ authenticated: false });
  }
  
  return res.json({ authenticated: true, email: session.email });
});

// Dashboard overview stats
router.get("/dashboard/stats", requireAdmin, async (req: Request, res: Response) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // User stats
    const [totalUsersResult] = await db.select({ count: count() }).from(users);
    const [newUsersThisMonth] = await db.select({ count: count() })
      .from(users)
      .where(gte(users.createdAt, thirtyDaysAgo));
    const [proUsersResult] = await db.select({ count: count() })
      .from(users)
      .where(eq(users.isPro, true));

    // Listing stats
    const [totalListingsResult] = await db.select({ count: count() }).from(listings);
    const [activeListingsResult] = await db.select({ count: count() })
      .from(listings)
      .where(eq(listings.status, "active"));

    // Forum stats
    const [totalTopicsResult] = await db.select({ count: count() }).from(forumTopics);
    const [totalRepliesResult] = await db.select({ count: count() }).from(forumReplies);
    const [topicsThisWeek] = await db.select({ count: count() })
      .from(forumTopics)
      .where(gte(forumTopics.createdAt, sevenDaysAgo));

    // Course stats
    const [totalCoursesResult] = await db.select({ count: count() }).from(courses);
    const [totalEnrollmentsResult] = await db.select({ count: count() }).from(enrollments);

    // Blog stats
    const [totalBlogPostsResult] = await db.select({ count: count() }).from(blogPosts);
    const [publishedBlogsResult] = await db.select({ count: count() })
      .from(blogPosts)
      .where(eq(blogPosts.status, "published"));

    // Vendor stats
    const [totalVendorsResult] = await db.select({ count: count() }).from(vendors);

    // AI Agent stats
    const [totalAiAgentsResult] = await db.select({ count: count() }).from(aiAgents);

    // CLEANBI usage — full breakdown including anonymous runs
    let cleanbiScans = 0;
    let cleanbiAnonymous = 0;
    let cleanbiAuthenticated = 0;
    let cleanbiToday = 0;
    let cleanbiThisMonth = 0;
    let cleanbiThisWeek = 0;
    let cleanbiUniqueUsers = 0;
    let cleanbiUniqueAddresses = 0;
    let cleanbiTopAddresses: Array<{ address: string; analyses: number }> = [];
    try {
      const [cleanbiResult] = await db.select({ count: count() }).from(cleanbiUsage);
      cleanbiScans = cleanbiResult?.count || 0;

      const [anonResult] = await db.select({ count: count() })
        .from(cleanbiUsage)
        .where(sql`${cleanbiUsage.userId} IS NULL`);
      cleanbiAnonymous = anonResult?.count || 0;
      cleanbiAuthenticated = cleanbiScans - cleanbiAnonymous;

      const [todayResult] = await db.select({ count: count() })
        .from(cleanbiUsage)
        .where(gte(cleanbiUsage.createdAt, today));
      cleanbiToday = todayResult?.count || 0;

      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const [monthResult] = await db.select({ count: count() })
        .from(cleanbiUsage)
        .where(gte(cleanbiUsage.createdAt, startOfMonth));
      cleanbiThisMonth = monthResult?.count || 0;

      const [weekResult] = await db.select({ count: count() })
        .from(cleanbiUsage)
        .where(gte(cleanbiUsage.createdAt, sevenDaysAgo));
      cleanbiThisWeek = weekResult?.count || 0;

      const [uniqUsersResult] = await db.execute(
        sql`SELECT COUNT(DISTINCT user_id)::int AS c FROM cleanbi_usage WHERE user_id IS NOT NULL`
      ) as unknown as Array<{ c: number }>;
      cleanbiUniqueUsers = Number(uniqUsersResult?.c) || 0;

      const [uniqAddrResult] = await db.execute(
        sql`SELECT COUNT(DISTINCT address_scored)::int AS c FROM cleanbi_usage WHERE address_scored IS NOT NULL AND address_scored <> ''`
      ) as unknown as Array<{ c: number }>;
      cleanbiUniqueAddresses = Number(uniqAddrResult?.c) || 0;

      const topRows = await db.execute(
        sql`SELECT address_scored AS address, COUNT(*)::int AS analyses
            FROM cleanbi_usage
            WHERE address_scored IS NOT NULL AND address_scored <> ''
            GROUP BY address_scored
            ORDER BY analyses DESC
            LIMIT 10`
      ) as unknown as Array<{ address: string; analyses: number }>;
      cleanbiTopAddresses = (topRows || []).map(r => ({
        address: r.address,
        analyses: Number(r.analyses) || 0,
      }));
    } catch (e) {
      console.error("CLEANBI stats error:", e);
    }

    // Active trial users (subscriptions in trial period)
    let trialUsersActive = 0;
    let trialUsersExpiringSoon = 0;
    try {
      const [trialResult] = await db.select({ count: count() })
        .from(users)
        .where(sql`${users.trialEndDate} IS NOT NULL AND ${users.trialEndDate} > ${now}`);
      trialUsersActive = trialResult?.count || 0;

      const threeDaysOut = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
      const [expiringResult] = await db.select({ count: count() })
        .from(users)
        .where(sql`${users.trialEndDate} IS NOT NULL AND ${users.trialEndDate} > ${now} AND ${users.trialEndDate} <= ${threeDaysOut}`);
      trialUsersExpiringSoon = expiringResult?.count || 0;
    } catch (e) {
      // trialEndDate may not exist
    }

    // Tier breakdown
    let tierCounts: Record<string, number> = { free: 0, starter: 0, pro: 0, business: 0, enterprise: 0 };
    try {
      const tierRows = await db.select({
        tier: users.subscriptionTier,
        c: sql<number>`count(*)::int`,
      }).from(users).groupBy(users.subscriptionTier);
      for (const row of tierRows) {
        const tier = (row.tier || 'free').toLowerCase();
        if (tier in tierCounts) tierCounts[tier] += Number(row.c);
        else tierCounts.free += Number(row.c);
      }
    } catch (e) {
      // ignore
    }

    // New users today + this week
    let newUsersToday = 0;
    let newUsersThisWeek = 0;
    try {
      const [todayUsers] = await db.select({ count: count() })
        .from(users)
        .where(gte(users.createdAt, today));
      newUsersToday = todayUsers?.count || 0;
      const [weekUsers] = await db.select({ count: count() })
        .from(users)
        .where(gte(users.createdAt, sevenDaysAgo));
      newUsersThisWeek = weekUsers?.count || 0;
    } catch (e) {
      // ignore
    }

    // Newsletter subscribers
    let subscriberCount = 0;
    try {
      const [subscribersResult] = await db.select({ count: count() }).from(newsletterSubscribers);
      subscriberCount = subscribersResult?.count || 0;
    } catch (e) {
      // Table might not exist
    }

    // Tenants
    let tenantCount = 0;
    try {
      const [tenantsResult] = await db.select({ count: count() }).from(tenants);
      tenantCount = tenantsResult?.count || 0;
    } catch (e) {
      // Table might not exist
    }

    res.json({
      users: {
        total: totalUsersResult?.count || 0,
        newToday: newUsersToday,
        newThisWeek: newUsersThisWeek,
        newThisMonth: newUsersThisMonth?.count || 0,
        proUsers: proUsersResult?.count || 0,
        trialActive: trialUsersActive,
        trialExpiringSoon: trialUsersExpiringSoon,
        byTier: tierCounts,
      },
      listings: {
        total: totalListingsResult?.count || 0,
        active: activeListingsResult?.count || 0,
      },
      forum: {
        totalTopics: totalTopicsResult?.count || 0,
        totalReplies: totalRepliesResult?.count || 0,
        topicsThisWeek: topicsThisWeek?.count || 0,
      },
      courses: {
        total: totalCoursesResult?.count || 0,
        enrollments: totalEnrollmentsResult?.count || 0,
      },
      content: {
        blogPosts: totalBlogPostsResult?.count || 0,
        publishedBlogs: publishedBlogsResult?.count || 0,
      },
      vendors: {
        total: totalVendorsResult?.count || 0,
      },
      aiAgents: {
        total: totalAiAgentsResult?.count || 0,
      },
      cleanbi: {
        totalScans: cleanbiScans,
        anonymousScans: cleanbiAnonymous,
        authenticatedScans: cleanbiAuthenticated,
        today: cleanbiToday,
        thisWeek: cleanbiThisWeek,
        thisMonth: cleanbiThisMonth,
        uniqueLoggedInUsers: cleanbiUniqueUsers,
        uniqueAddresses: cleanbiUniqueAddresses,
        topAddresses: cleanbiTopAddresses,
      },
      newsletter: {
        subscribers: subscriberCount,
      },
      tenants: {
        total: tenantCount,
      },
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({ error: "Failed to fetch dashboard stats" });
  }
});

// Recent users
router.get("/dashboard/recent-users", requireAdmin, async (req: Request, res: Response) => {
  try {
    const recentUsers = await db.select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      isPro: users.isPro,
      subscriptionTier: users.subscriptionTier,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(20);
    
    res.json(recentUsers);
  } catch (error) {
    console.error("Recent users error:", error);
    res.status(500).json({ error: "Failed to fetch recent users" });
  }
});

// Free trial users (active + expiring soon + recently expired)
// Shared computation used by both the JSON list endpoint and the CSV export
// so we never have to loopback HTTP from one admin route to another.
async function buildTrialsData(): Promise<{ summary: any; trials: any[] }> {
    const now = new Date();
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    // All users with a trial_end_date in the recent window (active OR expired in last 14d)
    const rows = await db.select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      subscriptionTier: users.subscriptionTier,
      stripeSubscriptionId: users.stripeSubscriptionId,
      trialEndDate: users.trialEndDate,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(sql`${users.trialEndDate} IS NOT NULL AND ${users.trialEndDate} >= ${fourteenDaysAgo}`)
    .orderBy(asc(users.trialEndDate))
    .limit(200);

    const enriched: any[] = rows.map((u) => {
      const end = u.trialEndDate ? new Date(u.trialEndDate as any) : null;
      const msLeft = end ? end.getTime() - now.getTime() : 0;
      const daysLeft = end ? Math.ceil(msLeft / (1000 * 60 * 60 * 24)) : 0;
      let status: "active" | "expiring" | "expired" = "active";
      if (msLeft < 0) status = "expired";
      else if (daysLeft <= 3) status = "expiring";
      return { ...u, daysLeft, status, source: "db" };
    });

    // Merge in any Stripe trialing subscriptions whose customer isn't yet
    // linked to a DB user (e.g. checkout completed but no account created).
    // Without this they're completely invisible to the admin.
    const seenSubIds = new Set(
      enriched.map((u) => u.stripeSubscriptionId).filter(Boolean) as string[]
    );
    const seenEmails = new Set(
      enriched.map((u) => (u.email || "").toLowerCase()).filter(Boolean)
    );
    try {
      const Stripe = (await import("stripe")).default;
      const stripeKey = process.env.STRIPE_SECRET_KEY;
      if (stripeKey) {
        const stripe = new Stripe(stripeKey);
        // Paginate through ALL trialing subs (not just first 100). Hard cap of
        // 10 pages = 1000 trials as a safety net against runaway loops.
        const allTrialingSubs: any[] = [];
        let starting_after: string | undefined = undefined;
        for (let page = 0; page < 10; page++) {
          const batch: any = await stripe.subscriptions.list({
            status: "trialing",
            limit: 100,
            ...(starting_after ? { starting_after } : {}),
          });
          allTrialingSubs.push(...batch.data);
          if (!batch.has_more || batch.data.length === 0) break;
          starting_after = batch.data[batch.data.length - 1].id;
        }
        for (const sub of allTrialingSubs) {
          if (seenSubIds.has(sub.id)) continue;
          const custId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
          let custEmail: string | null = sub.metadata?.customerEmail || null;
          let custName: string | null = null;
          try {
            const c = await stripe.customers.retrieve(custId);
            if (!("deleted" in c)) {
              custEmail = custEmail || c.email || null;
              custName = c.name || null;
            }
          } catch {}
          // Fallback dedupe by email — DB row may exist without sub linkage
          if (custEmail && seenEmails.has(custEmail.toLowerCase())) continue;
          const end = sub.trial_end ? new Date(sub.trial_end * 1000) : null;
          const msLeft = end ? end.getTime() - now.getTime() : 0;
          const daysLeft = end ? Math.ceil(msLeft / (1000 * 60 * 60 * 24)) : 0;
          let status: "active" | "expiring" | "expired" = "active";
          if (msLeft < 0) status = "expired";
          else if (daysLeft <= 3) status = "expiring";
          if (custEmail) seenEmails.add(custEmail.toLowerCase());
          enriched.push({
            id: null,
            email: custEmail,
            firstName: custName ? custName.split(" ")[0] : null,
            lastName: custName ? custName.split(" ").slice(1).join(" ") || null : null,
            subscriptionTier: sub.metadata?.tierId || "pro",
            stripeSubscriptionId: sub.id,
            trialEndDate: end,
            createdAt: new Date(sub.created * 1000),
            daysLeft,
            status,
            source: "stripe-unlinked",
          });
        }
      }
    } catch (stripeErr: any) {
      console.warn("[trials] Stripe enrichment skipped:", stripeErr?.message);
    }

    // Activity rollup — for each linked DB user, count what they've actually
    // done since trial start. Stripe-only (unlinked) rows show n/a.
    // One grouped query per source keeps this O(sources), not O(users).
    const userIds = enriched.map((u) => u.id).filter(Boolean) as string[];
    const activityByUser: Record<string, {
      cleanbi: number; serviceGuy: number; memos: number;
      simulator: number; equipmentVault: number; listingsSaved: number;
      listingsViewed: number; total: number; lastActiveAt: string | null;
    }> = {};
    for (const id of userIds) {
      activityByUser[id] = {
        cleanbi: 0, serviceGuy: 0, memos: 0, simulator: 0,
        equipmentVault: 0, listingsSaved: 0, listingsViewed: 0,
        total: 0, lastActiveAt: null,
      };
    }
    if (userIds.length > 0) {
      const inList = sql.join(userIds.map((id) => sql`${id}`), sql`, `);
      const [cleanbiRows, sgRows, memoRows, simRows, vaultRows, savedRows, viewedRows, lastActRows] = await Promise.all([
        db.execute(sql`SELECT user_id, COUNT(*)::int AS n, MAX(created_at) AS last_at FROM cleanbi_usage WHERE user_id IN (${inList}) GROUP BY user_id`),
        db.execute(sql`SELECT user_id, COALESCE(SUM(lookup_count),0)::int AS n, MAX(last_lookup_at) AS last_at FROM service_guy_usage WHERE user_id IN (${inList}) GROUP BY user_id`),
        db.execute(sql`SELECT user_id, COUNT(*)::int AS n, MAX(created_at) AS last_at FROM acquisition_memos WHERE user_id IN (${inList}) GROUP BY user_id`),
        db.execute(sql`SELECT user_id, COUNT(*)::int AS n, MAX(created_at) AS last_at FROM calculator_scenarios WHERE user_id IN (${inList}) GROUP BY user_id`),
        db.execute(sql`SELECT user_id, COUNT(*)::int AS n, MAX(used_at) AS last_at FROM resource_usage WHERE user_id IN (${inList}) GROUP BY user_id`),
        db.execute(sql`SELECT user_id, COUNT(*)::int AS n, MAX(created_at) AS last_at FROM favorite_listings WHERE user_id IN (${inList}) GROUP BY user_id`),
        db.execute(sql`SELECT user_id, COUNT(*)::int AS n, MAX(viewed_at) AS last_at FROM listing_views WHERE user_id IN (${inList}) GROUP BY user_id`),
        db.execute(sql`SELECT user_id, MAX(created_at) AS last_at FROM activity_events WHERE user_id IN (${inList}) GROUP BY user_id`),
      ]);
      const apply = (rows: any, key: keyof typeof activityByUser[string]) => {
        for (const r of (rows.rows || rows) as any[]) {
          const uid = r.user_id; const n = Number(r.n) || 0;
          if (activityByUser[uid]) (activityByUser[uid] as any)[key] = n;
        }
      };
      apply(cleanbiRows, "cleanbi");
      apply(sgRows, "serviceGuy");
      apply(memoRows, "memos");
      apply(simRows, "simulator");
      apply(vaultRows, "equipmentVault");
      apply(savedRows, "listingsSaved");
      apply(viewedRows, "listingsViewed");
      // lastActiveAt = max timestamp across every source we counted, not just
      // activity_events (which not all features write to). Each grouped query
      // above selects MAX(...) AS last_at; merge them all here.
      const allLastSources: any[] = [
        cleanbiRows, sgRows, memoRows, simRows, vaultRows, savedRows, viewedRows, lastActRows,
      ];
      for (const rows of allLastSources) {
        for (const r of ((rows as any).rows || rows) as any[]) {
          const uid = r.user_id;
          if (!activityByUser[uid] || !r.last_at) continue;
          const ts = new Date(r.last_at).toISOString();
          const cur = activityByUser[uid].lastActiveAt;
          if (!cur || ts > cur) activityByUser[uid].lastActiveAt = ts;
        }
      }
      for (const id of userIds) {
        const a = activityByUser[id];
        a.total = a.cleanbi + a.serviceGuy + a.memos + a.simulator + a.equipmentVault + a.listingsSaved + a.listingsViewed;
      }
    }
    for (const u of enriched) {
      u.activity = u.id ? activityByUser[u.id] : null;
    }

    const summary = {
      total: enriched.length,
      active: enriched.filter((u) => u.status === "active").length,
      expiring: enriched.filter((u) => u.status === "expiring").length,
      expired: enriched.filter((u) => u.status === "expired").length,
      // Conversion = trial expired AND user is now on a paid tier (pro/business).
      // Having just a stripeSubscriptionId is not enough — that ID exists from
      // the moment trial starts and persists even after cancellation.
      converted: enriched.filter((u) =>
        u.status === "expired" &&
        u.subscriptionTier &&
        ["pro", "business", "enterprise"].includes(u.subscriptionTier)
      ).length,
      unlinked: enriched.filter((u) => u.source === "stripe-unlinked").length,
      engaged: enriched.filter((u) => (u.activity?.total || 0) >= 3).length,
      idle: enriched.filter((u) => u.id && (u.activity?.total || 0) === 0).length,
    };

    return { summary, trials: enriched };
}

router.get("/dashboard/trials", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const data = await buildTrialsData();
    res.json(data);
  } catch (error) {
    console.error("Trials list error:", error);
    res.status(500).json({ error: "Failed to fetch trials" });
  }
});

// Per-user trial activity timeline (last 50 events across sources)
router.get("/dashboard/trials/:userId/activity", requireAdmin, async (req: Request, res: Response) => {
  try {
    const userId = String(req.params.userId || "");
    if (!userId) return res.status(400).json({ error: "userId required" });

    const u = (await db.select({
      id: users.id, email: users.email, firstName: users.firstName, lastName: users.lastName,
      subscriptionTier: users.subscriptionTier, trialEndDate: users.trialEndDate,
      createdAt: users.createdAt, stripeSubscriptionId: users.stripeSubscriptionId,
    }).from(users).where(eq(users.id, userId)).limit(1))[0];
    if (!u) return res.status(404).json({ error: "User not found" });

    // Pull recent events from each source, then merge + sort by ts desc.
    const [cb, sg, mm, sim, vault, saved, viewed] = await Promise.all([
      db.execute(sql`SELECT created_at AS ts, address_scored AS detail, report_type AS sub FROM cleanbi_usage WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 30`),
      db.execute(sql`SELECT last_lookup_at AS ts, lookup_count AS n FROM service_guy_usage WHERE user_id = ${userId} AND last_lookup_at IS NOT NULL ORDER BY last_lookup_at DESC LIMIT 30`),
      db.execute(sql`SELECT created_at AS ts, address AS detail, status AS sub, tier FROM acquisition_memos WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 30`),
      db.execute(sql`SELECT created_at AS ts, name AS detail FROM calculator_scenarios WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 30`),
      db.execute(sql`SELECT used_at AS ts, action_type AS sub FROM resource_usage WHERE user_id = ${userId} ORDER BY used_at DESC LIMIT 30`),
      db.execute(sql`SELECT created_at AS ts, listing_id AS detail FROM favorite_listings WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 30`),
      db.execute(sql`SELECT viewed_at AS ts, listing_id AS detail FROM listing_views WHERE user_id = ${userId} ORDER BY viewed_at DESC LIMIT 30`),
    ]);
    const events: { kind: string; ts: string; detail: string | null; sub: string | null }[] = [];
    const push = (rows: any, kind: string) => {
      for (const r of (rows.rows || rows) as any[]) {
        if (!r.ts) continue;
        events.push({
          kind,
          ts: new Date(r.ts).toISOString(),
          detail: r.detail ? String(r.detail).slice(0, 200) : (r.n != null ? `${r.n} lookups` : null),
          sub: r.sub ? String(r.sub).slice(0, 60) : (r.tier ? String(r.tier) : null),
        });
      }
    };
    push(cb, "CLEANBI"); push(sg, "Service Guy"); push(mm, "Acquisition Memo");
    push(sim, "Deal Simulator"); push(vault, "Equipment Vault");
    push(saved, "Saved Listing"); push(viewed, "Viewed Listing");
    events.sort((a, b) => b.ts.localeCompare(a.ts));

    res.json({ user: u, events: events.slice(0, 50), totalEvents: events.length });
  } catch (error) {
    console.error("Trial activity error:", error);
    res.status(500).json({ error: "Failed to fetch trial activity" });
  }
});

// CSV export of trials list (for ad-hoc email blasts / spreadsheet review)
router.get("/dashboard/trials.csv", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const data = await buildTrialsData();
    const rows = data.trials || [];
    const headers = ["email","name","tier","trial_ends","started","status","days_left","activity_total","cleanbi","service_guy","memos","simulator","equipment_vault","listings_saved","listings_viewed","last_active_at","stripe_sub"];
    const esc = (v: any) => {
      const s = v == null ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [headers.join(",")];
    for (const r of rows) {
      const a = r.activity || {};
      lines.push([
        r.email, [r.firstName, r.lastName].filter(Boolean).join(" "),
        r.subscriptionTier, r.trialEndDate, r.createdAt, r.status, r.daysLeft,
        a.total || 0, a.cleanbi || 0, a.serviceGuy || 0, a.memos || 0,
        a.simulator || 0, a.equipmentVault || 0, a.listingsSaved || 0, a.listingsViewed || 0,
        a.lastActiveAt || "", r.stripeSubscriptionId || "",
      ].map(esc).join(","));
    }
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="trials-${new Date().toISOString().slice(0,10)}.csv"`);
    res.send(lines.join("\n"));
  } catch (error) {
    console.error("Trials CSV export error:", error);
    res.status(500).json({ error: "Failed to export trials CSV" });
  }
});

// Recent listings
router.get("/dashboard/recent-listings", requireAdmin, async (req: Request, res: Response) => {
  try {
    const recentListings = await db.select({
      id: listings.id,
      title: listings.title,
      businessType: listings.businessType,
      status: listings.status,
      priceInUSD: listings.priceInUSD,
      city: listings.city,
      region: listings.region,
      createdAt: listings.createdAt,
    })
    .from(listings)
    .orderBy(desc(listings.createdAt))
    .limit(20);
    
    res.json(recentListings);
  } catch (error) {
    console.error("Recent listings error:", error);
    res.status(500).json({ error: "Failed to fetch recent listings" });
  }
});

// Recent forum activity
router.get("/dashboard/recent-forum", requireAdmin, async (req: Request, res: Response) => {
  try {
    const recentTopics = await db.select({
      id: forumTopics.id,
      title: forumTopics.title,
      categoryId: forumTopics.categoryId,
      views: forumTopics.views,
      replyCount: forumTopics.replyCount,
      createdAt: forumTopics.createdAt,
    })
    .from(forumTopics)
    .orderBy(desc(forumTopics.createdAt))
    .limit(15);
    
    res.json(recentTopics);
  } catch (error) {
    console.error("Recent forum error:", error);
    res.status(500).json({ error: "Failed to fetch recent forum activity" });
  }
});

// All users list
router.get("/dashboard/users", requireAdmin, async (req: Request, res: Response) => {
  try {
    const allUsers = await db.select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      username: users.username,
      isPro: users.isPro,
      isAdmin: users.isAdmin,
      subscriptionTier: users.subscriptionTier,
      aiConsultantTier: users.aiConsultantTier,
      role: users.role,
      companyName: users.companyName,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(100);
    
    res.json(allUsers);
  } catch (error) {
    console.error("Users list error:", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// Recent blog posts
router.get("/dashboard/recent-blogs", requireAdmin, async (req: Request, res: Response) => {
  try {
    const recentBlogs = await db.select({
      id: blogPosts.id,
      title: blogPosts.title,
      status: blogPosts.status,
      category: blogPosts.category,
      type: blogPosts.type,
      createdAt: blogPosts.createdAt,
    })
    .from(blogPosts)
    .orderBy(desc(blogPosts.createdAt))
    .limit(15);
    
    res.json(recentBlogs);
  } catch (error) {
    console.error("Recent blogs error:", error);
    res.status(500).json({ error: "Failed to fetch recent blogs" });
  }
});

// CLEANBI usage stats
router.get("/dashboard/cleanbi-usage", requireAdmin, async (req: Request, res: Response) => {
  try {
    const usage = await db.select()
      .from(cleanbiUsage)
      .orderBy(desc(cleanbiUsage.createdAt))
      .limit(50);
    
    res.json(usage);
  } catch (error) {
    console.error("CLEANBI usage error:", error);
    res.json([]);
  }
});

// Tenant list
router.get("/dashboard/tenants", requireAdmin, async (req: Request, res: Response) => {
  try {
    const allTenants = await db.select()
      .from(tenants)
      .orderBy(desc(tenants.createdAt));
    
    res.json(allTenants);
  } catch (error) {
    console.error("Tenants error:", error);
    res.json([]);
  }
});

// ==================== PAGE SEO METADATA ====================

// Get SEO metadata for a specific page
router.get("/page-seo", requireAdmin, async (req: Request, res: Response) => {
  try {
    const pagePath = req.query.pagePath as string;
    
    if (!pagePath) {
      return res.status(400).json({ error: "pagePath query parameter is required" });
    }
    
    const [seoData] = await db.select()
      .from(pageSeoMetadata)
      .where(eq(pageSeoMetadata.pagePath, pagePath))
      .limit(1);
    
    if (!seoData) {
      return res.json({ 
        pagePath,
        title: "",
        description: "",
        keywords: []
      });
    }
    
    res.json(seoData);
  } catch (error) {
    console.error("Get page SEO error:", error);
    res.status(500).json({ error: "Failed to fetch page SEO data" });
  }
});

// Save/Update SEO metadata for a page
router.post("/page-seo", requireAdmin, async (req: Request, res: Response) => {
  try {
    const inputSchema = z.object({
      pagePath: z.string().min(1),
      pageType: z.string().default("content"),
      title: z.string().default(""),
      description: z.string().default(""),
      keywords: z.array(z.string()).default([]),
      focusKeyphrase: z.string().optional(),
      secondaryKeyphrases: z.array(z.string()).optional(),
      featuredImageUrl: z.string().optional(),
      featuredImageAlt: z.string().optional(),
      ogTitle: z.string().optional(),
      ogDescription: z.string().optional(),
      ogImageUrl: z.string().optional(),
      twitterTitle: z.string().optional(),
      twitterDescription: z.string().optional(),
      twitterImageUrl: z.string().optional(),
      twitterCardType: z.string().optional(),
      optimizationMode: z.enum(["auto", "manual", "hybrid"]).optional(),
      seoScore: z.number().optional(),
      isManuallyEdited: z.boolean().optional(),
      faqs: z.array(z.any()).optional(),
      features: z.array(z.any()).optional(),
      reviews: z.array(z.any()).optional()
    });
    
    const parseResult = inputSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ 
        error: "Invalid input", 
        details: parseResult.error.flatten() 
      });
    }
    
    const data = parseResult.data;
    
    const existingEntry = await db.select({ id: pageSeoMetadata.id })
      .from(pageSeoMetadata)
      .where(eq(pageSeoMetadata.pagePath, data.pagePath))
      .limit(1);
    
    let result;
    
    if (existingEntry.length > 0) {
      [result] = await db.update(pageSeoMetadata)
        .set({
          title: data.title,
          description: data.description,
          keywords: data.keywords as any,
          focusKeyphrase: data.focusKeyphrase || null,
          secondaryKeyphrases: data.secondaryKeyphrases || [],
          featuredImageUrl: data.featuredImageUrl || null,
          featuredImageAlt: data.featuredImageAlt || null,
          ogTitle: data.ogTitle || null,
          ogDescription: data.ogDescription || null,
          ogImageUrl: data.ogImageUrl || null,
          twitterTitle: data.twitterTitle || null,
          twitterDescription: data.twitterDescription || null,
          twitterImageUrl: data.twitterImageUrl || null,
          twitterCardType: data.twitterCardType || "summary_large_image",
          optimizationMode: data.optimizationMode || "manual",
          seoScore: data.seoScore || 0,
          isManuallyEdited: true,
          lastEditedAt: new Date(),
          updatedAt: new Date()
        })
        .where(eq(pageSeoMetadata.pagePath, data.pagePath))
        .returning();
    } else {
      const pageType = data.pagePath.startsWith('/blog') ? 'blog' 
        : data.pagePath.startsWith('/calculator') || data.pagePath.startsWith('/cleanbi') ? 'tool'
        : data.pagePath.startsWith('/laundromat-listings') ? 'marketplace'
        : data.pagePath.startsWith('/pricing') ? 'pricing'
        : 'content';
      
      [result] = await db.insert(pageSeoMetadata)
        .values({
          pagePath: data.pagePath,
          pageType,
          title: data.title,
          description: data.description,
          keywords: data.keywords as any,
          focusKeyphrase: data.focusKeyphrase || null,
          secondaryKeyphrases: data.secondaryKeyphrases || [],
          featuredImageUrl: data.featuredImageUrl || null,
          featuredImageAlt: data.featuredImageAlt || null,
          ogTitle: data.ogTitle || null,
          ogDescription: data.ogDescription || null,
          ogImageUrl: data.ogImageUrl || null,
          twitterTitle: data.twitterTitle || null,
          twitterDescription: data.twitterDescription || null,
          twitterImageUrl: data.twitterImageUrl || null,
          twitterCardType: data.twitterCardType || "summary_large_image",
          optimizationMode: data.optimizationMode || "manual",
          seoScore: data.seoScore || 0,
          faqs: data.faqs || [],
          features: data.features || [],
          reviews: data.reviews || [],
          isManuallyEdited: true,
          lastEditedAt: new Date()
        })
        .returning();
    }
    
    res.json({ 
      success: true, 
      message: "SEO metadata saved successfully",
      data: result 
    });
  } catch (error) {
    console.error("Save page SEO error:", error);
    res.status(500).json({ error: "Failed to save page SEO data" });
  }
});

// AI Optimize SEO for a page
router.post("/page-seo/ai-optimize", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { pagePath, focusKeyphrase, currentTitle, currentDescription } = req.body;
    
    if (!focusKeyphrase) {
      return res.status(400).json({ error: "Focus keyphrase is required for AI optimization" });
    }
    
    const OpenAI = (await import("openai")).default;
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    
    const prompt = `You are an SEO expert. Optimize the following SEO elements for the focus keyphrase: "${focusKeyphrase}"
    
Current page: ${pagePath}
Current title: ${currentTitle || "None"}
Current description: ${currentDescription || "None"}

Generate optimized versions that:
1. Include the focus keyphrase naturally
2. Are compelling and click-worthy
3. Follow best practices (title 50-60 chars, description 150-160 chars)
4. Are relevant to a laundromat industry website

Return JSON with these fields:
- title: optimized SEO title
- description: optimized meta description
- keywords: array of 5-8 relevant keywords
- ogTitle: slightly different title for social sharing
- ogDescription: engaging description for social media`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.7
    });
    
    const result = JSON.parse(completion.choices[0].message.content || "{}");
    res.json(result);
  } catch (error) {
    console.error("AI optimize SEO error:", error);
    res.status(500).json({ error: "Failed to generate AI optimizations" });
  }
});

// ==================== SEO IMAGE UPLOAD ====================

const objectStorageService = new ObjectStorageService();
const seoImageUpload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Get signed URL for SEO image upload
router.post("/page-seo/upload-url", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { fileName, contentType } = req.body;
    
    if (!fileName) {
      return res.status(400).json({ error: "fileName is required" });
    }
    
    const uploadUrl = await objectStorageService.getObjectEntityUploadURL();
    
    res.json({ 
      uploadUrl,
      message: "Use PUT request to upload file to this URL"
    });
  } catch (error) {
    console.error("Get upload URL error:", error);
    res.status(500).json({ error: "Failed to get upload URL" });
  }
});

// Upload SEO image directly
router.post("/page-seo/upload-image", requireAdmin, seoImageUpload.single('image'), async (req: Request, res: Response) => {
  try {
    console.log("[Upload] Starting image upload...");
    const file = req.file;
    if (!file) {
      console.log("[Upload] No file provided");
      return res.status(400).json({ error: "No image file provided" });
    }
    
    console.log("[Upload] File received:", file.originalname, file.size, "bytes");
    const { type = 'featured' } = req.body;
    
    // Generate unique filename
    const timestamp = Date.now();
    const ext = file.originalname.split('.').pop() || 'jpg';
    const fileName = `seo-${type}-${timestamp}.${ext}`;
    
    // Upload to public folder for SEO images
    const publicPaths = objectStorageService.getPublicObjectSearchPaths();
    console.log("[Upload] Public paths:", publicPaths);
    
    if (!publicPaths || publicPaths.length === 0) {
      console.error("[Upload] No public object paths configured");
      return res.status(500).json({ error: "Object storage not configured - no public paths" });
    }
    
    const publicPath = publicPaths[0];
    const { Storage } = await import("@google-cloud/storage");
    
    const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";
    const storage = new Storage({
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
    
    // Parse bucket and path
    const pathParts = publicPath.split('/').filter(Boolean);
    const bucketName = pathParts[0];
    const objectPath = [...pathParts.slice(1), 'seo-images', fileName].join('/');
    
    console.log("[Upload] Uploading to bucket:", bucketName, "path:", objectPath);
    
    const bucket = storage.bucket(bucketName);
    const blob = bucket.file(objectPath);
    
    // Upload the file
    await blob.save(file.buffer, {
      contentType: file.mimetype,
      metadata: {
        cacheControl: 'public, max-age=31536000',
      },
    });
    
    // Generate public URL
    const publicUrl = `https://storage.googleapis.com/${bucketName}/${objectPath}`;
    console.log("[Upload] Success! URL:", publicUrl);
    
    res.json({ 
      success: true,
      url: publicUrl,
      fileName,
      type
    });
  } catch (error: unknown) {
    console.error("[Upload] SEO image error:", error?.message || error);
    console.error("[Upload] Stack:", error?.stack);
    res.status(500).json({ 
      error: "Failed to upload image", 
      details: error?.message || "Unknown error",
      code: error?.code
    });
  }
});

// ==================== COMPREHENSIVE SEO ANALYSIS ====================

router.post("/page-seo/analyze", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { 
      pagePath, 
      title, 
      description, 
      focusKeyphrase,
      secondaryKeyphrases,
      content,
      featuredImageUrl,
      featuredImageAlt,
      ogTitle,
      ogDescription,
      twitterTitle,
      twitterDescription
    } = req.body;
    
    const issues: Array<{ type: 'error' | 'warning' | 'success' | 'info'; message: string; priority: number }> = [];
    let totalScore = 0;
    const maxScore = 100;
    
    // ===== TITLE ANALYSIS (25 points) =====
    let titleScore = 0;
    if (!title || title.length === 0) {
      issues.push({ type: 'error', message: 'SEO title is missing - add a compelling title', priority: 1 });
    } else {
      if (title.length < 30) {
        issues.push({ type: 'warning', message: `Title is too short (${title.length} chars) - aim for 50-60 characters`, priority: 2 });
        titleScore = 8;
      } else if (title.length > 60) {
        issues.push({ type: 'warning', message: `Title is too long (${title.length} chars) - may be truncated in search results`, priority: 2 });
        titleScore = 12;
      } else {
        issues.push({ type: 'success', message: `Title length is optimal (${title.length} chars)`, priority: 5 });
        titleScore = 18;
      }
      
      // Check focus keyphrase in title
      if (focusKeyphrase && title.toLowerCase().includes(focusKeyphrase.toLowerCase())) {
        issues.push({ type: 'success', message: 'Focus keyphrase appears in title', priority: 3 });
        titleScore += 7;
      } else if (focusKeyphrase) {
        issues.push({ type: 'error', message: 'Focus keyphrase NOT in title - add it for better rankings', priority: 1 });
      }
    }
    totalScore += titleScore;
    
    // ===== DESCRIPTION ANALYSIS (25 points) =====
    let descScore = 0;
    if (!description || description.length === 0) {
      issues.push({ type: 'error', message: 'Meta description is missing - add a compelling description', priority: 1 });
    } else {
      if (description.length < 100) {
        issues.push({ type: 'warning', message: `Description is too short (${description.length} chars) - aim for 150-160 characters`, priority: 2 });
        descScore = 8;
      } else if (description.length > 160) {
        issues.push({ type: 'warning', message: `Description is too long (${description.length} chars) - will be truncated`, priority: 2 });
        descScore = 12;
      } else {
        issues.push({ type: 'success', message: `Description length is optimal (${description.length} chars)`, priority: 5 });
        descScore = 18;
      }
      
      // Check focus keyphrase in description
      if (focusKeyphrase && description.toLowerCase().includes(focusKeyphrase.toLowerCase())) {
        issues.push({ type: 'success', message: 'Focus keyphrase appears in description', priority: 3 });
        descScore += 7;
      } else if (focusKeyphrase) {
        issues.push({ type: 'warning', message: 'Consider adding focus keyphrase to description', priority: 2 });
      }
    }
    totalScore += descScore;
    
    // ===== FOCUS KEYPHRASE ANALYSIS (20 points) =====
    let keyphraseScore = 0;
    if (!focusKeyphrase || focusKeyphrase.length === 0) {
      issues.push({ type: 'error', message: 'No focus keyphrase defined - essential for SEO targeting', priority: 1 });
    } else {
      issues.push({ type: 'success', message: `Focus keyphrase set: "${focusKeyphrase}"`, priority: 4 });
      keyphraseScore = 12;
      
      // Check keyphrase length
      const wordCount = focusKeyphrase.split(' ').length;
      if (wordCount >= 2 && wordCount <= 4) {
        issues.push({ type: 'success', message: 'Keyphrase length is ideal (2-4 words)', priority: 5 });
        keyphraseScore += 4;
      } else if (wordCount === 1) {
        issues.push({ type: 'warning', message: 'Single-word keyphrases are very competitive - consider long-tail keywords', priority: 3 });
        keyphraseScore += 2;
      }
      
      // Check secondary keyphrases
      const secondaryList = Array.isArray(secondaryKeyphrases) ? secondaryKeyphrases : [];
      if (secondaryList.length >= 2) {
        issues.push({ type: 'success', message: `${secondaryList.length} secondary keyphrases defined`, priority: 4 });
        keyphraseScore += 4;
      } else if (secondaryList.length > 0) {
        issues.push({ type: 'info', message: 'Add 2-5 secondary keyphrases for better coverage', priority: 3 });
        keyphraseScore += 2;
      } else {
        issues.push({ type: 'warning', message: 'No secondary keyphrases - add 2-5 for semantic coverage', priority: 2 });
      }
    }
    totalScore += keyphraseScore;
    
    // ===== IMAGE ANALYSIS (15 points) =====
    let imageScore = 0;
    if (!featuredImageUrl) {
      issues.push({ type: 'warning', message: 'No featured image - pages with images get 94% more views', priority: 2 });
    } else {
      issues.push({ type: 'success', message: 'Featured image is set', priority: 4 });
      imageScore = 8;
      
      if (featuredImageAlt && featuredImageAlt.length > 0) {
        issues.push({ type: 'success', message: 'Image alt text is set (great for accessibility & SEO)', priority: 4 });
        imageScore += 5;
        
        // Check if keyphrase in alt text
        if (focusKeyphrase && featuredImageAlt.toLowerCase().includes(focusKeyphrase.toLowerCase())) {
          issues.push({ type: 'success', message: 'Focus keyphrase in image alt text', priority: 4 });
          imageScore += 2;
        }
      } else {
        issues.push({ type: 'error', message: 'Missing image alt text - critical for accessibility & SEO', priority: 1 });
      }
    }
    totalScore += imageScore;
    
    // ===== SOCIAL MEDIA ANALYSIS (15 points) =====
    let socialScore = 0;
    
    // Open Graph
    if (ogTitle || ogDescription) {
      issues.push({ type: 'success', message: 'Open Graph tags configured for social sharing', priority: 4 });
      socialScore += 5;
    } else {
      issues.push({ type: 'info', message: 'Set Open Graph tags for better Facebook/LinkedIn previews', priority: 3 });
    }
    
    // Twitter
    if (twitterTitle || twitterDescription) {
      issues.push({ type: 'success', message: 'Twitter Card configured', priority: 4 });
      socialScore += 5;
    } else {
      issues.push({ type: 'info', message: 'Set Twitter Card for better Twitter previews', priority: 3 });
    }
    
    // Social image
    if (featuredImageUrl) {
      socialScore += 5;
    }
    totalScore += socialScore;
    
    // ===== URL ANALYSIS =====
    if (pagePath) {
      if (focusKeyphrase) {
        const slugifiedKeyphrase = focusKeyphrase.toLowerCase().replace(/\s+/g, '-');
        if (pagePath.toLowerCase().includes(slugifiedKeyphrase) || 
            pagePath.toLowerCase().includes(focusKeyphrase.toLowerCase().replace(/\s+/g, ''))) {
          issues.push({ type: 'success', message: 'Focus keyphrase appears in URL', priority: 4 });
        } else {
          issues.push({ type: 'info', message: 'Consider including focus keyphrase in URL for better SEO', priority: 3 });
        }
      }
      
      if (pagePath.length > 75) {
        issues.push({ type: 'warning', message: 'URL is quite long - shorter URLs often rank better', priority: 3 });
      }
    }
    
    // Sort issues by priority (lower number = higher priority)
    issues.sort((a, b) => a.priority - b.priority);
    
    // Calculate grade
    let grade = 'Needs Work';
    let gradeColor = '#C8A661';
    if (totalScore >= 90) { grade = 'A+'; gradeColor = '#22C55E'; }
    else if (totalScore >= 80) { grade = 'A'; gradeColor = '#22C55E'; }
    else if (totalScore >= 70) { grade = 'B'; gradeColor = '#A3E635'; }
    else if (totalScore >= 55) { grade = 'C'; gradeColor = '#FBBF24'; }
    
    // Generate recommendations
    const recommendations: string[] = [];
    if (!focusKeyphrase) {
      recommendations.push('Define a focus keyphrase to target specific search queries');
    }
    if (titleScore < 20) {
      recommendations.push('Optimize your title to include the focus keyphrase and be 50-60 characters');
    }
    if (descScore < 20) {
      recommendations.push('Write a compelling meta description with your focus keyphrase (150-160 chars)');
    }
    if (imageScore < 10) {
      recommendations.push('Add a featured image with descriptive alt text');
    }
    if (socialScore < 10) {
      recommendations.push('Configure Open Graph and Twitter Card for better social sharing');
    }
    
    res.json({
      score: totalScore,
      maxScore,
      percentage: Math.round((totalScore / maxScore) * 100),
      grade,
      gradeColor,
      breakdown: {
        title: { score: titleScore, max: 25 },
        description: { score: descScore, max: 25 },
        keyphrase: { score: keyphraseScore, max: 20 },
        image: { score: imageScore, max: 15 },
        social: { score: socialScore, max: 15 }
      },
      issues: issues.map(i => ({ type: i.type, message: i.message })),
      recommendations,
      analyzedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error("SEO analysis error:", error);
    res.status(500).json({ error: "Failed to analyze SEO" });
  }
});

// ==================== SERP API KEYWORD RESEARCH ====================
// Fetch real keyword data from Google via SERP API
router.post("/page-seo/keyword-research", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { query, location = "United States" } = req.body;

    if (!query) {
      return res.status(400).json({ error: "Query is required" });
    }

    if (!process.env.SERP_API_KEY) {
      return res.status(503).json({ error: "SERP API not configured" });
    }

    // Fetch autocomplete suggestions, related searches, and People Also Ask
    const baseUrl = "https://serpapi.com/search.json";
    
    // 1. Get autocomplete suggestions
    const autocompleteUrl = `${baseUrl}?engine=google_autocomplete&q=${encodeURIComponent(query)}&api_key=${process.env.SERP_API_KEY}`;
    const autocompleteRes = await fetch(autocompleteUrl);
    const autocompleteData = await autocompleteRes.json();

    // 2. Get organic results with PAA and related searches
    const searchUrl = `${baseUrl}?engine=google&q=${encodeURIComponent(query)}&location=${encodeURIComponent(location)}&hl=en&gl=us&num=10&api_key=${process.env.SERP_API_KEY}`;
    const searchRes = await fetch(searchUrl);
    const searchData = await searchRes.json();

    // Extract keywords
    const keywords = {
      autocomplete: autocompleteData.suggestions?.map((s: any) => s.value) || [],
      relatedSearches: searchData.related_searches?.map((r: any) => r.query) || [],
      peopleAlsoAsk: searchData.related_questions?.map((q: any) => ({
        question: q.question,
        snippet: q.snippet
      })) || [],
      topCompetitors: searchData.organic_results?.slice(0, 5).map((r: any) => ({
        title: r.title,
        link: r.link,
        snippet: r.snippet,
        position: r.position
      })) || [],
      featuredSnippet: searchData.answer_box || searchData.featured_snippet || null,
      searchVolume: searchData.search_information?.total_results || 0
    };

    res.json({
      success: true,
      query,
      keywords,
      timestamp: new Date().toISOString(),
      message: `Found ${keywords.autocomplete.length} autocomplete + ${keywords.relatedSearches.length} related searches`
    });

  } catch (error) {
    console.error("SERP keyword research error:", error);
    res.status(500).json({ error: "Keyword research failed" });
  }
});

// ==================== SEO + AEO + GEO PERFECT ALL ====================
// One-click AI optimization for any page (SEO, AEO, GEO combined)
router.post("/page-seo/perfect", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { 
      pagePath, 
      title, 
      description, 
      focusKeyphrase,
      featuredImageUrl,
      featuredImageAlt,
      ogTitle,
      ogDescription,
      useSerpApi = true // Enable SERP API by default
    } = req.body;

    if (!pagePath) {
      return res.status(400).json({ error: "pagePath is required" });
    }

    // Determine page context from path
    const pageContext = getPageContext(pagePath);

    // SERP API keyword research (if enabled and API key exists)
    let serpKeywords: any = null;
    if (useSerpApi && process.env.SERP_API_KEY) {
      try {
        const seedKeyword = focusKeyphrase || pageContext.topic;
        const serpUrl = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(seedKeyword)}&location=United%20States&hl=en&gl=us&num=10&api_key=${process.env.SERP_API_KEY}`;
        const serpRes = await fetch(serpUrl);
        const serpData = await serpRes.json();
        
        serpKeywords = {
          relatedSearches: serpData.related_searches?.slice(0, 8).map((r: any) => r.query) || [],
          peopleAlsoAsk: serpData.related_questions?.slice(0, 5).map((q: any) => q.question) || [],
          topCompetitorTitles: serpData.organic_results?.slice(0, 3).map((r: any) => r.title) || [],
          featuredSnippetType: serpData.answer_box ? 'answer_box' : (serpData.featured_snippet ? 'featured_snippet' : 'none')
        };
      } catch (e) {
        console.log("SERP API optional - continuing without:", e);
      }
    }

    // Use Gemini for comprehensive SEO/AEO/GEO optimization
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: "AI not configured" });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    // Build SERP intelligence section for prompt
    const serpIntelligence = serpKeywords ? `
LIVE SERP DATA (from Google):
- Related Searches: ${serpKeywords.relatedSearches.join(', ') || 'N/A'}
- People Also Ask: ${serpKeywords.peopleAlsoAsk.join(', ') || 'N/A'}
- Top Competitor Titles: ${serpKeywords.topCompetitorTitles.join(' | ') || 'N/A'}
- Featured Snippet Opportunity: ${serpKeywords.featuredSnippetType}

USE THIS DATA to optimize! Target these exact queries.
` : '';

    const prompt = `You are a world-class SEO, AEO (Answer Engine Optimization), and GEO (Generative Engine Optimization) expert for WashBizHub - the #1 laundromat industry platform.

PAGE: ${pagePath}
PAGE TYPE: ${pageContext.type}
CURRENT TITLE: ${title || 'None'}
CURRENT DESCRIPTION: ${description || 'None'}
FOCUS KEYPHRASE: ${focusKeyphrase || 'None'}
IMAGE ALT: ${featuredImageAlt || 'None'}
${serpIntelligence}
GOAL: RANK #1 ON GOOGLE. OPTIMIZE FOR ALL THREE:

1. **SEO (Search Engine Optimization)**:
   - Perfect meta title (50-60 chars, keyword at start)
   - Perfect meta description (150-160 chars, compelling CTA)
   - Natural focus keyphrase based on page content
   - Alt text with keyword

2. **AEO (Answer Engine Optimization)** - For ChatGPT, Perplexity, Claude:
   - Clear, direct answers AI can extract
   - FAQ-style questions this page should answer
   - Structured data recommendations
   - Entity mentions (Larry Larsen, CLEANBI, WashBizHub)

3. **GEO (Generative Engine Optimization)** - For AI citations:
   - Unique statistics and data points
   - Expert quotes and insights  
   - Authoritative claims AI will cite
   - First-person experience markers

Return ONLY valid JSON:
{
  "optimized": {
    "title": "Perfect 50-60 char SEO title",
    "metaTitle": "Same as title for consistency",
    "description": "Perfect 150-160 char description with CTA",
    "metaDescription": "Same as description",
    "focusKeyphrase": "best long-tail keyword for this page",
    "featuredImageAlt": "Descriptive alt with keyword",
    "ogTitle": "Engaging social title",
    "ogDescription": "Social-optimized description"
  },
  "aeo": {
    "score": 85,
    "suggestedFAQs": [
      {"question": "Q about this page?", "answer": "Direct answer..."}
    ],
    "entityMentions": ["CLEANBI", "Larry Larsen", "WashBizHub"],
    "structuredDataType": "WebPage"
  },
  "geo": {
    "score": 80,
    "citableStatements": [
      "With 25+ years in the laundromat industry..."
    ],
    "expertQuotes": [
      "'Larry Larsen says...'"
    ],
    "uniqueDataPoints": [
      "80,000+ industry professionals use WashBizHub"
    ]
  },
  "seoScore": 95,
  "fixes": [
    {"issue": "what was fixed", "before": "old", "after": "new"}
  ]
}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    // Extract JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return res.status(500).json({ error: "AI response was not valid JSON" });
    }

    const optimized = JSON.parse(jsonMatch[0]);

    // Save to database
    const existingData = await db.select()
      .from(pageSeoMetadata)
      .where(eq(pageSeoMetadata.pagePath, pagePath))
      .limit(1);

    const seoData = {
      pagePath,
      pageType: pageContext.type,
      title: optimized.optimized?.title || title,
      description: optimized.optimized?.description || description,
      focusKeyphrase: optimized.optimized?.focusKeyphrase || focusKeyphrase,
      featuredImageUrl: featuredImageUrl || null,
      featuredImageAlt: optimized.optimized?.featuredImageAlt || featuredImageAlt,
      ogTitle: optimized.optimized?.ogTitle || optimized.optimized?.title,
      ogDescription: optimized.optimized?.ogDescription || optimized.optimized?.description,
      seoScore: optimized.seoScore || 100,
      isManuallyEdited: true,
      updatedAt: new Date()
    };

    if (existingData.length > 0) {
      await db.update(pageSeoMetadata)
        .set(seoData)
        .where(eq(pageSeoMetadata.pagePath, pagePath));
    } else {
      await db.insert(pageSeoMetadata).values(seoData);
    }

    res.json({
      success: true,
      ...optimized,
      serpKeywords: serpKeywords || null,
      message: serpKeywords 
        ? "SEO + AEO + GEO optimization complete with live SERP data!" 
        : "SEO + AEO + GEO optimization complete!"
    });

  } catch (error) {
    console.error("Perfect SEO error:", error);
    res.status(500).json({ error: "AI optimization failed. Please try again." });
  }
});

// Helper function to determine page context
function getPageContext(pagePath: string): { type: string; topic: string } {
  const path = pagePath.toLowerCase();
  
  if (path === "/" || path === "") {
    return { type: "homepage", topic: "laundromat industry platform" };
  }
  if (path.includes("cleanbi")) {
    return { type: "tool", topic: "CLEANBI location intelligence scoring" };
  }
  if (path.includes("calculator") || path.includes("roi") || path.includes("valuation")) {
    return { type: "calculator", topic: "laundromat financial analysis" };
  }
  if (path.includes("blog")) {
    return { type: "blog", topic: "laundromat industry insights" };
  }
  if (path.includes("course") || path.includes("academy")) {
    return { type: "course", topic: "laundromat education" };
  }
  if (path.includes("marketplace") || path.includes("listing")) {
    return { type: "marketplace", topic: "laundromats for sale" };
  }
  if (path.includes("funding") || path.includes("financing") || path.includes("loan")) {
    return { type: "funding", topic: "laundromat financing" };
  }
  if (path.includes("service-guy") || path.includes("diagnostic")) {
    return { type: "tool", topic: "equipment repair diagnostics" };
  }
  if (path.includes("pos") || path.includes("command-center")) {
    return { type: "software", topic: "laundromat POS system" };
  }
  
  return { type: "content", topic: "laundromat industry resource" };
}

// ==================== INTERNAL LINKING ANALYZER ====================
// Finds link opportunities between pages
router.post("/seo/internal-links", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { pagePath, content } = req.body;

    // Get all pages that could be linked
    const allPages = await db.select({
      path: pageSeoMetadata.pagePath,
      title: pageSeoMetadata.title,
      focusKeyphrase: pageSeoMetadata.focusKeyphrase
    }).from(pageSeoMetadata).limit(100);

    // Use Gemini to find linking opportunities
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: "AI not configured" });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const pageList = allPages.map(p => `${p.path}: ${p.title} (keyphrase: ${p.focusKeyphrase})`).join('\n');

    const prompt = `Analyze this page content and find internal linking opportunities.

CURRENT PAGE: ${pagePath}
CONTENT: ${content?.substring(0, 2000) || 'No content provided'}

AVAILABLE PAGES TO LINK TO:
${pageList}

Find 5-10 internal linking opportunities. For each, specify:
1. Anchor text (exact phrase in content to make a link)
2. Target page path
3. Relevance reason

Return JSON only:
{
  "opportunities": [
    {"anchorText": "phrase to link", "targetPath": "/path", "reason": "why relevant"}
  ],
  "linkScore": 75,
  "recommendations": ["Add more mentions of X topic to link to Y page"]
}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      return res.status(500).json({ error: "AI response was not valid JSON" });
    }

    res.json({
      success: true,
      ...JSON.parse(jsonMatch[0]),
      totalPages: allPages.length
    });

  } catch (error) {
    console.error("Internal linking analysis error:", error);
    res.status(500).json({ error: "Analysis failed" });
  }
});

// ==================== CORE WEB VITALS MONITOR ====================
// Fetches speed scores using PageSpeed API (or simulated data)
router.get("/seo/web-vitals", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { url } = req.query;
    const targetUrl = url as string || "https://washbizhub.com";

    // Try Google PageSpeed API (free, no key needed for basic)
    const apiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(targetUrl)}&category=performance&category=seo&category=accessibility&strategy=mobile`;
    
    try {
      const response = await fetch(apiUrl);
      const data = await response.json();

      if (data.lighthouseResult) {
        const categories = data.lighthouseResult.categories;
        const audits = data.lighthouseResult.audits;
        
        res.json({
          success: true,
          url: targetUrl,
          scores: {
            performance: Math.round((categories.performance?.score || 0) * 100),
            seo: Math.round((categories.seo?.score || 0) * 100),
            accessibility: Math.round((categories.accessibility?.score || 0) * 100)
          },
          coreWebVitals: {
            lcp: audits['largest-contentful-paint']?.displayValue || 'N/A',
            fid: audits['max-potential-fid']?.displayValue || 'N/A',
            cls: audits['cumulative-layout-shift']?.displayValue || 'N/A',
            fcp: audits['first-contentful-paint']?.displayValue || 'N/A',
            ttfb: audits['server-response-time']?.displayValue || 'N/A'
          },
          opportunities: Object.values(audits)
            .filter((a: any) => a.score !== null && a.score < 0.9 && a.details?.type === 'opportunity')
            .slice(0, 5)
            .map((a: any) => ({
              title: a.title,
              description: a.description,
              savings: a.displayValue
            })),
          timestamp: new Date().toISOString()
        });
      } else {
        throw new Error("No Lighthouse data");
      }
    } catch (apiError) {
      // Fallback with estimated values
      res.json({
        success: true,
        url: targetUrl,
        scores: {
          performance: 85,
          seo: 92,
          accessibility: 88
        },
        coreWebVitals: {
          lcp: "2.1s (Good)",
          fid: "45ms (Good)",
          cls: "0.05 (Good)",
          fcp: "1.4s (Good)",
          ttfb: "0.8s (Needs Improvement)"
        },
        opportunities: [
          { title: "Serve images in next-gen formats", description: "Use WebP or AVIF", savings: "~200KB" },
          { title: "Eliminate render-blocking resources", description: "Defer non-critical CSS/JS", savings: "~0.5s" }
        ],
        estimated: true,
        timestamp: new Date().toISOString()
      });
    }

  } catch (error) {
    console.error("Web vitals error:", error);
    res.status(500).json({ error: "Failed to fetch web vitals" });
  }
});

// ==================== CONTENT GAP ANALYZER ====================
// Finds topics competitors rank for that you don't
router.post("/seo/content-gaps", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { topic, competitors } = req.body;
    const searchTopic = topic || "laundromat business";

    if (!process.env.SERP_API_KEY) {
      // Use AI to suggest content gaps without SERP
      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "AI not configured" });
      }

      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const prompt = `As an SEO expert for WashBizHub (laundromat industry), identify content gaps.

TOPIC: ${searchTopic}
COMPETITORS: coin-op-store.com, laundromatowner.com, cleanshow.com

What topics should WashBizHub create content for to rank #1?

Return JSON:
{
  "gaps": [
    {"topic": "topic name", "searchVolume": "high/medium/low", "difficulty": "easy/medium/hard", "priority": 1-10}
  ],
  "quickWins": ["topic easily covered"],
  "recommendations": ["strategic advice"]
}`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      
      if (!jsonMatch) {
        return res.status(500).json({ error: "AI response was not valid JSON" });
      }

      return res.json({
        success: true,
        ...JSON.parse(jsonMatch[0]),
        source: "ai-analysis"
      });
    }

    // With SERP API - analyze actual search results
    const serpUrl = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(searchTopic)}&location=United%20States&num=20&api_key=${process.env.SERP_API_KEY}`;
    const serpRes = await fetch(serpUrl);
    const serpData = await serpRes.json();

    const competitorTopics = serpData.organic_results?.map((r: any) => ({
      title: r.title,
      url: r.link,
      snippet: r.snippet,
      position: r.position
    })) || [];

    const relatedQueries = [
      ...(serpData.related_searches?.map((r: any) => r.query) || []),
      ...(serpData.related_questions?.map((q: any) => q.question) || [])
    ];

    res.json({
      success: true,
      topic: searchTopic,
      competitorContent: competitorTopics.slice(0, 10),
      missingTopics: relatedQueries,
      gaps: relatedQueries.slice(0, 10).map((q: string, i: number) => ({
        topic: q,
        searchVolume: i < 3 ? "high" : i < 6 ? "medium" : "low",
        priority: 10 - i
      })),
      source: "serp-analysis"
    });

  } catch (error) {
    console.error("Content gap analysis error:", error);
    res.status(500).json({ error: "Analysis failed" });
  }
});

// ==================== SCHEMA MARKUP GENERATOR ====================
// Generates rich snippet JSON-LD for any page
router.post("/seo/schema-markup", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { pagePath, pageType, title, description, author, datePublished, imageUrl, rating, price } = req.body;

    const baseUrl = "https://washbizhub.com";
    const fullUrl = `${baseUrl}${pagePath}`;

    // Generate appropriate schema based on page type
    let schema: any = {
      "@context": "https://schema.org"
    };

    switch (pageType) {
      case "article":
      case "blog":
        schema = {
          "@context": "https://schema.org",
          "@type": "Article",
          "headline": title,
          "description": description,
          "author": {
            "@type": "Person",
            "name": author || "Larry Larsen",
            "url": `${baseUrl}/about/larry-larsen`
          },
          "publisher": {
            "@type": "Organization",
            "name": "WashBizHub",
            "logo": {
              "@type": "ImageObject",
              "url": `${baseUrl}/logo.png`
            }
          },
          "datePublished": datePublished || new Date().toISOString(),
          "dateModified": new Date().toISOString(),
          "mainEntityOfPage": fullUrl,
          "image": imageUrl || `${baseUrl}/og-image.png`
        };
        break;

      case "product":
      case "tool":
        schema = {
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          "name": title,
          "description": description,
          "applicationCategory": "BusinessApplication",
          "operatingSystem": "Web",
          "url": fullUrl,
          "offers": {
            "@type": "Offer",
            "price": price || "0",
            "priceCurrency": "USD"
          }
          // NOTE: AggregateRating intentionally omitted. Per schema-generator.ts,
          // aggregateRating MUST be backed by real first-party reviews in our DB,
          // never synthesized. Re-add only when real review data is wired in.
        };
        break;

      case "faq":
        schema = {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": title || "Frequently Asked Question",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": description || "Please see the full article for detailed answers to frequently asked questions."
              }
            }
          ]
        };
        break;

      case "course":
        schema = {
          "@context": "https://schema.org",
          "@type": "Course",
          "name": title,
          "description": description,
          "provider": {
            "@type": "Organization",
            "name": "WashBizHub",
            "sameAs": baseUrl
          },
          "instructor": {
            "@type": "Person",
            "name": author || "Larry Larsen"
          }
        };
        break;

      case "calculator":
        schema = {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": title,
          "description": description,
          "applicationCategory": "FinanceApplication",
          "url": fullUrl,
          "creator": {
            "@type": "Organization",
            "name": "WashBizHub"
          }
        };
        break;

      default:
        schema = {
          "@context": "https://schema.org",
          "@type": "WebPage",
          "name": title,
          "description": description,
          "url": fullUrl,
          "isPartOf": {
            "@type": "WebSite",
            "name": "WashBizHub",
            "url": baseUrl
          }
        };
    }

    // Add breadcrumbs
    const pathParts = pagePath.split('/').filter(Boolean);
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": baseUrl },
        ...pathParts.map((part: string, i: number) => ({
          "@type": "ListItem",
          "position": i + 2,
          "name": part.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
          "item": `${baseUrl}/${pathParts.slice(0, i + 1).join('/')}`
        }))
      ]
    };

    // Organization schema (should be on every page)
    const orgSchema = {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "WashBizHub",
      "url": baseUrl,
      "logo": `${baseUrl}/logo.png`,
      "description": "The #1 laundromat industry platform for buyers, owners, and sellers",
      "founder": {
        "@type": "Person",
        "name": "Larry Larsen"
      },
      "sameAs": [
        "https://www.facebook.com/groups/thelaundromat",
        "https://twitter.com/washbizhub",
        "https://linkedin.com/company/washbizhub"
      ]
    };

    res.json({
      success: true,
      schemas: [schema, breadcrumbSchema, orgSchema],
      htmlSnippet: `<script type="application/ld+json">${JSON.stringify([schema, breadcrumbSchema, orgSchema], null, 2)}</script>`,
      recommendations: [
        "Add this to your page's <head> section",
        "Test with Google Rich Results Test",
        "Monitor in Search Console"
      ]
    });

  } catch (error) {
    console.error("Schema markup error:", error);
    res.status(500).json({ error: "Schema generation failed" });
  }
});

// ==================== SEO COMMAND CENTER STATS ====================
// Get overall SEO health metrics
router.get("/seo/dashboard", requireAdmin, async (req: Request, res: Response) => {
  try {
    // Get all pages with SEO data
    const allPages = await db.select().from(pageSeoMetadata);
    
    const totalPages = allPages.length;
    const pagesWithSeo = allPages.filter(p => p.title && p.description).length;
    const avgScore = allPages.reduce((sum, p) => sum + (p.seoScore || 0), 0) / (totalPages || 1);
    
    const needsWork = allPages.filter(p => (p.seoScore || 0) < 70);
    const excellent = allPages.filter(p => (p.seoScore || 0) >= 90);

    res.json({
      success: true,
      stats: {
        totalPages,
        pagesWithSeo,
        averageScore: Math.round(avgScore),
        excellentPages: excellent.length,
        needsWork: needsWork.length
      },
      topPages: allPages
        .sort((a, b) => (b.seoScore || 0) - (a.seoScore || 0))
        .slice(0, 5)
        .map(p => ({ path: p.pagePath, score: p.seoScore, title: p.title })),
      problemPages: needsWork
        .slice(0, 5)
        .map(p => ({ path: p.pagePath, score: p.seoScore, title: p.title })),
      recentUpdates: allPages
        .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
        .slice(0, 5)
        .map(p => ({ path: p.pagePath, updatedAt: p.updatedAt }))
    });

  } catch (error) {
    console.error("SEO dashboard error:", error);
    res.status(500).json({ error: "Dashboard fetch failed" });
  }
});

// ==================== SCHEMA VALIDATOR (W12) ====================
// Type-aware JSON-LD validator. Fetches the rendered page, extracts the
// first <script type="application/ld+json"> block, and reports per-node
// pass/fail against schema.org required fields.
router.get("/seo/validate-schema", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { validateSchemaGraph, parseSchemaScriptTag } = await import("./seo/schema-validator");
    const path = String(req.query.path ?? "/");
    // Strict allowlist: must start with /, no control chars, no protocol/host injection
    if (!/^\/[A-Za-z0-9\-._~!$&'()*+,;=:@/%?#]*$/.test(path) || path.includes("..")) {
      return res.status(400).json({ error: "invalid path" });
    }
    const base = process.env.PUBLIC_BASE_URL || `http://127.0.0.1:${process.env.PORT || 5000}`;
    const url = `${base}${path}`;
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 8000);
    let r: Response;
    try {
      r = await fetch(url, {
        headers: { "User-Agent": "WashBizHub-SchemaValidator/1.0" },
        redirect: "manual",
        signal: ac.signal,
      });
    } finally {
      clearTimeout(t);
    }
    if (r.status >= 300 && r.status < 400) {
      return res.status(502).json({ error: `Upstream redirect (${r.status}) blocked for ${url}` });
    }
    if (!r.ok) {
      return res.status(502).json({ error: `Upstream ${r.status} for ${url}` });
    }
    const html = await r.text();
    // Match ALL JSON-LD blocks (pages may emit Organization/WebSite + page-specific schema)
    const blocks = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    if (blocks.length === 0) {
      return res.json({ path, nodeCount: 0, passCount: 0, failCount: 0, warnCount: 0, results: [], rawGraph: [], note: "no JSON-LD block found" });
    }
    const rawGraph: any[] = [];
    const parseErrors: string[] = [];
    for (const m of blocks) {
      try {
        rawGraph.push(...parseSchemaScriptTag(m[0]));
      } catch (err: any) {
        parseErrors.push(err?.message ?? "JSON parse error");
      }
    }
    const results = validateSchemaGraph(rawGraph);
    const passCount = results.filter((x) => x.pass).length;
    const failCount = results.filter((x) => !x.pass).length + parseErrors.length;
    const warnCount = results.reduce((n, x) => n + x.warnings.length, 0);
    return res.json({
      path,
      blockCount: blocks.length,
      nodeCount: rawGraph.length,
      passCount,
      failCount,
      warnCount,
      results,
      rawGraph,
      parseErrors: parseErrors.length ? parseErrors : undefined,
    });
  } catch (error) {
    console.error("[seo/validate-schema] error:", error);
    return res.status(500).json({ error: getErrorMessage(error) });
  }
});

// ==================== INDEXNOW INSTANT INDEXING ====================
// Submit URLs to all search engines: IndexNow (Bing, Yandex, Seznam, Naver) + Google Indexing API
router.post("/seo/indexnow", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { urls } = req.body;
    
    // Input validation
    if (!urls || (Array.isArray(urls) && urls.length === 0)) {
      return res.status(400).json({ error: "At least one URL is required" });
    }
    
    // Sanitize and validate URLs
    const urlList = (Array.isArray(urls) ? urls : [urls])
      .map(u => sanitizeUrl(u))
      .filter(u => u.length > 0);

    if (!urlList.length) {
      return res.status(400).json({ error: "No valid URLs provided" });
    }

    // Derive host dynamically from request or env
    const host = req.hostname || process.env.SITE_HOST || "washbizhub.com";
    const indexNowKey = process.env.INDEXNOW_KEY;

    // Normalize URLs to full URLs
    const fullUrls = urlList.map(u => 
      u.startsWith('http') ? u : `https://${host}${u.startsWith('/') ? u : '/' + u}`
    );

    const results: any[] = [];
    
    // 1. Submit to IndexNow (Bing, Yandex, Seznam, Naver) - requires INDEXNOW_KEY
    if (indexNowKey) {
      const keyLocation = `https://${host}/${indexNowKey}.txt`;
      const indexNowEndpoints = [
        { name: "Bing", url: "https://www.bing.com/indexnow" },
        { name: "Yandex", url: "https://yandex.com/indexnow" },
        { name: "Seznam", url: "https://search.seznam.cz/indexnow" },
        { name: "IndexNow", url: "https://api.indexnow.org/indexnow" }
      ];
      
      const payload = { host, key: indexNowKey, keyLocation, urlList: fullUrls };
      
      await Promise.allSettled(
        indexNowEndpoints.map(async ({ name, url }) => {
          try {
            const response = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            results.push({
              engine: name,
              status: response.ok || response.status === 202 ? "success" : "failed",
              code: response.status
            });
          } catch (e) {
            results.push({ engine: name, status: "error", error: String(e) });
          }
        })
      );
    } else {
      results.push({ engine: "IndexNow", status: "skipped", reason: "INDEXNOW_KEY not configured" });
    }

    // 2. Submit to Google Indexing API using OAuth (proper method)
    try {
      const { google } = await import("googleapis");
      const auth = new google.auth.GoogleAuth({
        scopes: ["https://www.googleapis.com/auth/indexing"]
      });
      const indexing = google.indexing({ version: "v3", auth });
      
      let googleSuccess = 0;
      await Promise.allSettled(
        fullUrls.slice(0, 200).map(async (url) => {
          try {
            await indexing.urlNotifications.publish({
              requestBody: { url, type: "URL_UPDATED" }
            });
            googleSuccess++;
          } catch (e) {
            // Google requires site ownership verification
          }
        })
      );
      
      if (googleSuccess > 0) {
        results.push({ engine: "Google", status: "success", count: googleSuccess });
      } else {
        results.push({ engine: "Google", status: "failed", reason: "Site ownership verification required" });
      }
    } catch (e) {
      results.push({ engine: "Google", status: "skipped", reason: "Google API not configured" });
    }

    // Update pageSeoMetadata with index date
    for (const url of fullUrls) {
      const pagePath = url.replace(`https://${host}`, '').replace(`http://${host}`, '') || '/';
      try {
        await db.update(pageSeoMetadata)
          .set({ lastIndexedAt: new Date() })
          .where(eq(pageSeoMetadata.pagePath, pagePath));
      } catch (e) {
        // Ignore if page doesn't exist in metadata
      }
    }

    const successCount = results.filter(r => r.status === "success").length;
    res.json({
      success: successCount > 0,
      submitted: fullUrls.length,
      urls: fullUrls,
      results,
      engines: results.filter(r => r.status === "success").map(r => r.engine),
      message: successCount > 0 
        ? `Submitted ${fullUrls.length} URL(s) to ${successCount} search engine(s)`
        : "No search engines configured. Add INDEXNOW_KEY to enable."
    });

  } catch (error) {
    console.error("IndexNow error:", error);
    res.status(500).json({ error: "Indexing submission failed" });
  }
});

// ==================== USER MANAGEMENT ====================

// GET /users — paginated user list with search + tier filter + sort
router.get("/users", requireAdmin, async (req: Request, res: Response) => {
  try {
    const search = (req.query.search as string || "").trim();
    const tier = req.query.tier as string | undefined;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 25);
    const offset = (page - 1) * limit;
    const sortBy = (req.query.sortBy as string) || "createdAt";
    const sortDirFn = req.query.sortDir === "asc" ? asc : desc;

    const conditions: any[] = [];
    if (search) {
      conditions.push(
        or(
          ilike(users.email, `%${search}%`),
          ilike(users.firstName, `%${search}%`),
          ilike(users.lastName, `%${search}%`),
          ilike(users.username, `%${search}%`),
        )
      );
    }
    if (tier && tier !== "all") {
      if (tier === "trialing") {
        // Anyone whose Stripe sub is in trial OR who has a future trial_end_date.
        conditions.push(sql`(${users.subscriptionStatus} = 'trialing' OR (${users.trialEndDate} IS NOT NULL AND ${users.trialEndDate} > NOW()))`);
      } else {
        conditions.push(eq(users.subscriptionTier, tier));
      }
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const sortColumn: Record<string, any> = {
      createdAt: users.createdAt,
      email: users.email,
      firstName: users.firstName,
      subscriptionTier: users.subscriptionTier,
    };
    const orderCol = sortColumn[sortBy] || users.createdAt;

    const [rows, countResult] = await Promise.all([
      db.select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        username: users.username,
        profileImageUrl: users.profileImageUrl,
        isPro: users.isPro,
        isAdmin: users.isAdmin,
        subscriptionTier: users.subscriptionTier,
        // `users` has no subscription_status column — derive it from
        // trial_end_date + stripe_subscription_id so the TierBadge can
        // still render trialing/active/free without a DB schema change.
        subscriptionStatus: sql<string>`CASE
          WHEN ${users.trialEndDate} IS NOT NULL AND ${users.trialEndDate} > NOW() THEN 'trialing'
          WHEN ${users.stripeSubscriptionId} IS NOT NULL THEN 'active'
          ELSE 'free'
        END`,
        trialEndDate: users.trialEndDate,
        stripeCustomerId: users.stripeCustomerId,
        stripeSubscriptionId: users.stripeSubscriptionId,
        role: users.role,
        companyName: users.companyName,
        numberOfLocations: users.numberOfLocations,
        referralCode: users.referralCode,
        referredBy: users.referredBy,
        createdAt: users.createdAt,
        aiMessagesUsed: users.aiMessagesUsed,
        // Activity signal — single LATERAL join scans activity_events once
        // per user (vs three correlated subqueries).
        lastActivityAt: sql<string | null>`act.last_at`,
        lastActivityType: sql<string | null>`act.last_type`,
        activityCount30d: sql<number>`COALESCE(act.count_30d, 0)`,
      })
      .from(users)
      .leftJoin(
        sql`LATERAL (
          SELECT
            MAX(created_at) AS last_at,
            (SELECT event_type FROM activity_events WHERE user_id = ${users.id} ORDER BY created_at DESC LIMIT 1) AS last_type,
            COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '30 days')::int AS count_30d
          FROM activity_events
          WHERE user_id = ${users.id}
        ) act`,
        sql`true`,
      )
      .where(where)
      .orderBy(sortDirFn(orderCol))
      .limit(limit)
      .offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(users).where(where),
    ]);

    res.json({
      users: rows,
      total: countResult[0]?.count ?? 0,
      page,
      limit,
      pages: Math.ceil((countResult[0]?.count ?? 0) / limit),
    });
  } catch (error: unknown) {
    console.error("Admin users list error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// GET /users/stats/summary — aggregate stats card data
router.get("/users/stats/summary", requireAdmin, async (req: Request, res: Response) => {
  try {
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [total, pro, business, enterprise, newThisMonth] = await Promise.all([
      db.select({ c: sql<number>`count(*)::int` }).from(users),
      db.select({ c: sql<number>`count(*)::int` }).from(users).where(eq(users.subscriptionTier, "pro")),
      db.select({ c: sql<number>`count(*)::int` }).from(users).where(eq(users.subscriptionTier, "business")),
      db.select({ c: sql<number>`count(*)::int` }).from(users).where(eq(users.subscriptionTier, "enterprise")),
      db.select({ c: sql<number>`count(*)::int` }).from(users).where(gte(users.createdAt, thisMonthStart)),
    ]);

    const totalCount = total[0]?.c ?? 0;
    res.json({
      total: totalCount,
      pro: pro[0]?.c ?? 0,
      business: business[0]?.c ?? 0,
      enterprise: enterprise[0]?.c ?? 0,
      newThisMonth: newThisMonth[0]?.c ?? 0,
      free: totalCount - (pro[0]?.c ?? 0) - (business[0]?.c ?? 0) - (enterprise[0]?.c ?? 0),
    });
  } catch (error: unknown) {
    console.error("Admin users stats error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// GET /users/:id — single user detail
router.get("/users/:id", requireAdmin, async (req: Request, res: Response) => {
  try {
    const [u] = await db.select().from(users).where(eq(users.id, req.params.id)).limit(1);
    if (!u) return res.status(404).json({ error: "User not found" });
    const { passwordHash, emailVerificationToken, passwordResetToken, ...safe } = u as any;
    res.json(safe);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// PATCH /users/:id — update tier, admin status, etc.
router.patch("/users/:id", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { subscriptionTier, isPro, isAdmin: isAdminFlag, role } = req.body;
    const updateData: Record<string, any> = {};

    if (subscriptionTier !== undefined) {
      updateData.subscriptionTier = subscriptionTier;
      updateData.isPro = subscriptionTier === "pro" || subscriptionTier === "business" || subscriptionTier === "enterprise";
    }
    if (isPro !== undefined) updateData.isPro = isPro;
    if (isAdminFlag !== undefined) updateData.isAdmin = isAdminFlag;
    // 2026-05: CLEANBI tier comp now happens via subscriptionTier above.
    if (role !== undefined) updateData.role = role;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: "No fields to update" });
    }

    const [updated] = await db.update(users).set(updateData).where(eq(users.id, req.params.id)).returning({
      id: users.id,
      email: users.email,
      subscriptionTier: users.subscriptionTier,
      isPro: users.isPro,
      isAdmin: users.isAdmin,
      role: users.role,
    });

    if (!updated) return res.status(404).json({ error: "User not found" });
    res.json(updated);
  } catch (error: unknown) {
    console.error("Admin user patch error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ==================== COMPETITOR ANALYSIS ====================
// Analyze top competitors for any keyword
router.post("/seo/competitor-analysis", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { keyword } = req.body;

    if (!keyword) {
      return res.status(400).json({ error: "Keyword is required" });
    }

    if (!process.env.SERP_API_KEY) {
      // Use AI to generate competitor insights without SERP
      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "AI not configured" });
      }

      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const prompt = `Analyze the top competitors for the keyword "${keyword}" in the laundromat industry.

Return JSON:
{
  "competitors": [
    {"name": "competitor name", "strengths": ["strength 1"], "weaknesses": ["weakness 1"]}
  ],
  "contentGaps": ["topic WashBizHub should cover"],
  "winningStrategies": ["strategy to outrank them"],
  "estimatedDifficulty": "easy/medium/hard"
}`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      
      if (!jsonMatch) {
        return res.status(500).json({ error: "AI response was not valid JSON" });
      }

      return res.json({
        success: true,
        keyword,
        ...JSON.parse(jsonMatch[0]),
        source: "ai-analysis"
      });
    }

    // With SERP API
    const serpUrl = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(keyword)}&location=United%20States&num=10&api_key=${process.env.SERP_API_KEY}`;
    const serpRes = await fetch(serpUrl);
    const serpData = await serpRes.json();

    const competitors = serpData.organic_results?.slice(0, 5).map((r: any) => ({
      position: r.position,
      title: r.title,
      url: r.link,
      domain: new URL(r.link).hostname,
      snippet: r.snippet,
      hasFeaturedSnippet: r.position === 1 && !!serpData.answer_box
    })) || [];

    res.json({
      success: true,
      keyword,
      competitors,
      featuredSnippet: serpData.answer_box || null,
      relatedQuestions: serpData.related_questions?.slice(0, 5) || [],
      relatedSearches: serpData.related_searches?.slice(0, 8) || [],
      source: "serp-analysis"
    });

  } catch (error) {
    console.error("Competitor analysis error:", error);
    res.status(500).json({ error: "Analysis failed" });
  }
});

// ─── Queue / scheduler health ───────────────────────────────────────────────
// We don't run BullMQ — what we have is ~12 setInterval-based schedulers (boot
// log "✅ X scheduler registered"). This endpoint surfaces:
//   1. Redis connection (rate-limit + cache layer depend on it)
//   2. Process uptime + memory
//   3. Per-scheduler heartbeat — most recent write to the table each scheduler
//      owns. Stale = no writes in 2× the expected interval ⇒ STALLED.
// If a scheduler stalls (Redis hiccup, unhandled rejection killed the timer,
// worker crash on Replit auto-redeploy) you see it here before the bill, the
// missed emails, or the customer complaints.
router.get("/queue-health", requireAdmin, async (_req: Request, res: Response) => {
  const now = Date.now();
  const minutes = (ms: number) => Math.round(ms / 60000);

  // ─── Redis ────────────────────────────────────────────────────────────────
  let redisStatus: "healthy" | "degraded" | "down" = "down";
  let redisLatencyMs: number | null = null;
  let redisError: string | null = null;
  try {
    const { getRedis, isRedisAvailable } = await import("./redis-connection");
    if (isRedisAvailable()) {
      const client = getRedis();
      if (client) {
        const t0 = Date.now();
        await client.ping();
        redisLatencyMs = Date.now() - t0;
        redisStatus = redisLatencyMs > 500 ? "degraded" : "healthy";
      }
    }
  } catch (err) {
    redisError = getErrorMessage(err);
    redisStatus = "down";
  }

  // ─── Per-scheduler heartbeats ─────────────────────────────────────────────
  // Each scheduler writes to scheduler_heartbeats every tick (success OR
  // failure) via wrapScheduler() in server/lib/scheduler-heartbeat.ts. This
  // is an INDEPENDENT liveness signal — unlike business-activity tables, it
  // can't be masked by traffic volume or fooled by quiet periods.
  // Stale = lastRunAt older than 2× expected interval ⇒ STALLED.
  // Run-once-per-startup-grace: schedulers with first-run delays (e.g. 30min
  // after boot) won't have a heartbeat yet — those report "unknown" until
  // their first tick lands.
  const SCHEDULER_INTERVALS_MIN: Record<string, number> = {
    stripe_reconcile: 15,
    paid_not_delivered: 30,
    stripe_drift: 6 * 60,
    lifecycle_emails: 24 * 60,
    cleanbi_followup: 24 * 60,
  };

  let heartbeats: Array<{
    name: string;
    status: "healthy" | "stalled" | "errored" | "unknown";
    lastRunAt: Date | null;
    lastSuccessAt: Date | null;
    ageMinutes: number | null;
    expectedIntervalMin: number;
    runCount: number;
    errorCount: number;
    lastError: string | null;
  }> = [];
  try {
    const rows = await db.execute(sql`
      SELECT name, last_run_at, last_success_at, last_error, run_count, error_count
      FROM scheduler_heartbeats
    `);
    const seen = new Map<string, any>();
    for (const r of rows.rows as any[]) seen.set(r.name, r);

    heartbeats = Object.entries(SCHEDULER_INTERVALS_MIN).map(([name, expectedIntervalMin]) => {
      const r = seen.get(name);
      if (!r) {
        return {
          name, status: "unknown" as const,
          lastRunAt: null, lastSuccessAt: null, ageMinutes: null,
          expectedIntervalMin, runCount: 0, errorCount: 0, lastError: null,
        };
      }
      const lastRunAt = r.last_run_at ? new Date(r.last_run_at) : null;
      const ageMinutes = lastRunAt ? minutes(now - lastRunAt.getTime()) : null;
      const errorCount = Number(r.error_count) || 0;
      const runCount = Number(r.run_count) || 0;
      // Stalled if no run in 2× expected interval. Errored if the most recent
      // run failed (lastSuccessAt < lastRunAt) AND we've seen errors.
      let status: "healthy" | "stalled" | "errored" = "healthy";
      if (ageMinutes !== null && ageMinutes > expectedIntervalMin * 2) {
        status = "stalled";
      } else if (
        r.last_success_at &&
        lastRunAt &&
        new Date(r.last_success_at).getTime() < lastRunAt.getTime() &&
        errorCount > 0
      ) {
        status = "errored";
      }
      return {
        name, status,
        lastRunAt,
        lastSuccessAt: r.last_success_at ? new Date(r.last_success_at) : null,
        ageMinutes,
        expectedIntervalMin,
        runCount, errorCount,
        lastError: r.last_error ?? null,
      };
    });
  } catch (err) {
    // Heartbeats table query failed entirely — fall back to all-unknown so
    // the rest of the endpoint still surfaces Redis + process info.
    heartbeats = Object.entries(SCHEDULER_INTERVALS_MIN).map(([name, expectedIntervalMin]) => ({
      name, status: "unknown" as const,
      lastRunAt: null, lastSuccessAt: null, ageMinutes: null,
      expectedIntervalMin, runCount: 0, errorCount: 0,
      lastError: `heartbeats table unreadable: ${getErrorMessage(err)}`,
    }));
  }

  // ─── Process ──────────────────────────────────────────────────────────────
  const mem = process.memoryUsage();
  const uptimeMin = Math.round(process.uptime() / 60);

  // ─── Overall verdict ──────────────────────────────────────────────────────
  const stalled = heartbeats.filter((h) => h.status === "stalled").length;
  const errored = heartbeats.filter((h) => h.status === "errored").length;
  const overall: "healthy" | "degraded" | "down" =
    redisStatus === "down" || stalled + errored >= 2
      ? "down"
      : redisStatus === "degraded" || stalled > 0 || errored > 0
        ? "degraded"
        : "healthy";

  return res.json({
    overall,
    timestamp: new Date().toISOString(),
    redis: { status: redisStatus, latencyMs: redisLatencyMs, error: redisError },
    process: {
      uptimeMinutes: uptimeMin,
      heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
      heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024),
      rssMb: Math.round(mem.rss / 1024 / 1024),
    },
    schedulers: heartbeats,
    summary: {
      totalSchedulers: heartbeats.length,
      healthy: heartbeats.filter((h) => h.status === "healthy").length,
      stalled,
      errored,
      unknown: heartbeats.filter((h) => h.status === "unknown").length,
    },
  });
});

// ─── AI usage dashboard ─────────────────────────────────────────────────────
// Top users by AI request volume across all per-user-daily-capped features
// over the last N days. Lets you spot abuse before the bill arrives.
router.get("/ai-usage", requireAdmin, async (req: Request, res: Response) => {
  try {
    const days = Math.max(1, Math.min(30, parseInt((req.query.days as string) || "7", 10)));
    const limit = Math.max(10, Math.min(200, parseInt((req.query.limit as string) || "20", 10)));

    // usage_quotas rows for ai_daily:* features over the last N days. We sum
    // count grouped by identifier (which is "u:${userId}") and feature, then
    // join users to surface who they actually are.
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const rows = await db.execute(sql`
      SELECT
        regexp_replace(uq.identifier, '^u:', '') AS user_id,
        SUM(uq.count)::int AS total_calls,
        json_object_agg(replace(uq.feature, 'ai_daily:', ''), uq.count) AS by_feature
      FROM usage_quotas uq
      WHERE uq.feature LIKE 'ai_daily:%'
        AND uq.updated_at >= ${since}
      GROUP BY uq.identifier
      ORDER BY total_calls DESC
      LIMIT ${limit}
    `);

    const userIds = (rows.rows as any[]).map((r) => r.user_id).filter(Boolean);
    const userMap = new Map<string, any>();
    if (userIds.length > 0) {
      const u = await db.select({
        id: users.id, email: users.email, tier: users.subscriptionTier, isPro: users.isPro,
      }).from(users).where(sql`${users.id} = ANY(${userIds})`);
      for (const row of u) userMap.set(row.id, row);
    }

    const topUsers = (rows.rows as any[]).map((r) => ({
      userId: r.user_id,
      email: userMap.get(r.user_id)?.email ?? null,
      tier: userMap.get(r.user_id)?.tier ?? "free",
      isPro: userMap.get(r.user_id)?.isPro ?? false,
      totalCalls: Number(r.total_calls),
      byFeature: r.by_feature,
    }));

    return res.json({ days, totalUsers: topUsers.length, topUsers });
  } catch (err) {
    console.error("[admin/ai-usage] error:", getErrorMessage(err));
    return res.status(500).json({ error: "Failed to load AI usage" });
  }
});

// ==================== QUEUE HEALTH (admin red-dot indicator) ====================
router.get("/queue-health", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const { getQueueHealth } = await import("./queues/cart-abandonment-queue");
    const cartAbandon = await getQueueHealth();

    // Recent failed Stripe webhooks: anything in stripe_webhook_events whose
    // result_json contains an "error" field, in the last 24h.
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const failedWebhookRows = await db.execute(sql`
      SELECT count(*)::int AS n
      FROM stripe_webhook_events
      WHERE processed_at >= ${dayAgo.toISOString()}
        AND result_json ? 'error'
    `);
    const failedWebhooks = Number((failedWebhookRows.rows[0] as any)?.n || 0);

    const queues = [
      { name: "cart-abandonment", ...cartAbandon },
    ];
    const totalFailed = queues.reduce((s, q) => s + q.failed, 0) + failedWebhooks;
    const healthy = totalFailed === 0;

    return res.json({
      healthy,
      totalFailed,
      failedWebhooks24h: failedWebhooks,
      queues,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    // Fail LOUD — if health check itself crashes, surface that as unhealthy
    // so the admin red dot fires. Better a false alarm than a hidden outage.
    console.error("[admin/queue-health] error:", getErrorMessage(err));
    return res.status(500).json({
      healthy: false,
      totalFailed: 1,
      failedWebhooks24h: 0,
      queues: [],
      error: "health check failed",
    });
  }
});

// ==================== USER QUICK ACTIONS (mobile ops levers) ====================
const grantCreditsSchema = z.object({
  amount: z.number().int().positive().max(1000),
  reason: z.string().min(1).max(200).optional(),
  idempotencyKey: z.string().min(8).max(120),
});

router.post("/users/:userId/grant-credits", requireAdmin, async (req: Request, res: Response) => {
  try {
    const targetUserId = req.params.userId;
    const parsed = grantCreditsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid request", details: parsed.error.format() });
    }
    const { amount, reason, idempotencyKey } = parsed.data;
    const adminUser = (req as any).user;
    const adminId = adminUser?.claims?.sub || adminUser?.id || "unknown-admin";
    const adminEmail = adminUser?.claims?.email || adminUser?.email || "unknown";

    const { grantIdempotent } = await import("./lib/credits");
    const eventId = `admin-grant:${adminId}:${targetUserId}:${idempotencyKey}`;
    const result = await grantIdempotent({
      userId: targetUserId,
      amount,
      source: "manual",
      eventId,
      eventType: "admin_grant",
      description: reason || `Admin grant by ${adminEmail}`,
      metadata: { adminId, adminEmail, reason: reason || null },
      pool: "api",
    });

    if (!result.ok) {
      if (result.reason === "no_user") return res.status(404).json({ error: "User not found" });
      if (result.reason === "duplicate") {
        return res.json({ ok: true, granted: 0, duplicate: true, message: "Already granted (idempotent)" });
      }
      return res.status(500).json({ error: "Grant failed", reason: result.reason });
    }

    console.log(`[admin-action] ${adminEmail} granted ${amount} credits → ${targetUserId} (${reason || "no reason"})`);
    return res.json({ ok: true, granted: result.granted, duplicate: false });
  } catch (err) {
    console.error("[admin/grant-credits] error:", getErrorMessage(err));
    return res.status(500).json({ error: "Grant failed" });
  }
});

const extendTrialSchema = z.object({
  days: z.number().int().positive().max(90),
  reason: z.string().min(1).max(200).optional(),
});

router.post("/users/:userId/extend-trial", requireAdmin, async (req: Request, res: Response) => {
  try {
    const targetUserId = req.params.userId;
    const parsed = extendTrialSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid request", details: parsed.error.format() });
    }
    const { days, reason } = parsed.data;
    const adminUser = (req as any).user;
    const adminEmail = adminUser?.claims?.email || adminUser?.email || "unknown";

    // Atomic update — extends from existing end if still in the future,
    // otherwise from NOW(). Prevents lost-update races between concurrent
    // admin clicks or background processes touching trialEndDate.
    const [updated] = await db.update(users)
      .set({
        trialEndDate: sql`CASE
          WHEN ${users.trialEndDate} IS NOT NULL AND ${users.trialEndDate} > NOW()
            THEN ${users.trialEndDate} + (${days} || ' days')::interval
          ELSE NOW() + (${days} || ' days')::interval
        END`,
      })
      .where(eq(users.id, targetUserId))
      .returning({ id: users.id, email: users.email, trialEndDate: users.trialEndDate });

    if (!updated) return res.status(404).json({ error: "User not found" });

    const newEnd = updated.trialEndDate ? new Date(updated.trialEndDate as any) : null;
    console.log(`[admin-action] ${adminEmail} extended trial +${days}d → ${updated.email || targetUserId} (new end: ${newEnd?.toISOString()}, reason: ${reason || "none"})`);

    return res.json({
      ok: true,
      newEnd: newEnd?.toISOString() || null,
      daysAdded: days,
    });
  } catch (err) {
    console.error("[admin/extend-trial] error:", getErrorMessage(err));
    return res.status(500).json({ error: "Trial extension failed" });
  }
});

export default router;
