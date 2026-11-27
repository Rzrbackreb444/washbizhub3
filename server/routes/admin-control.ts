import { getErrorMessage } from "../utils/errors";
import { Router } from 'express';
import { db } from '../db';
import { 
  users, emailSubscribers, promoCodes, cleanbiUsage, adminActivityLog, 
  blogPosts, equipmentListings, communityJobs, analyticsEvents, 
  newsletterSubscribers, laundromats, listings, diagnosticCodes,
  tenants, insertAdvertisementSchema,
} from '@shared/schema';
import { eq, desc, sql, and, gte } from 'drizzle-orm';
import { requireAuth, optionalAuth } from '../services/unified-auth';
import { requireAdmin } from '../services/unified-auth';
import { rateLimitMiddleware } from '../redis-rate-limiter';
import { storage } from '../storage';
import { z } from 'zod';
import { readFileSync } from 'fs';
import { join } from 'path';
import Stripe from 'stripe';
import {
  submitAllToGoogle,
  submitAllViaIndexNow,
  submitToIndexNow,
  submitToGoogle,
  submitContentToIndexNow,
  INDEXNOW_KEY,
} from '../auto-indexing';
import {
  getIndexingLog,
} from '../content-indexing-hooks';
import {
  getIndexingHealth,
  triggerImmediateBackfill,
} from '../indexing-scheduler';

const isProduction = process.env.NODE_ENV === 'production' || process.env.REPLIT_DEPLOYMENT === '1';
let stripe: Stripe | null = null;

if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2024-06-20" as any,
  });
}

async function getCurrentUser(req: Request): Promise<{ userId: string; user: any; isAdmin: boolean } | null> {
  if (!req.user) return null;
  const userSub = (req.user as any)?.claims?.sub || req.user?.sub;
  if (!userSub) return null;
  const userId = req.user?.sub || (req.user as any)?.claims?.sub;
  const user = await storage.getUser(userId);
  if (!user) return null;
  return { userId, user, isAdmin: user.isAdmin || false };
}

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(clientIp: string): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(clientIp);
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(clientIp, { count: 1, resetAt: now + 60000 });
    return true;
  }
  if (entry.count >= 10) return false;
  entry.count++;
  return true;
}

interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

function createErrorResponse(code: string, message: string, details?: unknown): ApiErrorResponse {
  return {
    success: false,
    error: { code, message, details }
  };
}

const vaultTemplates = [
  { id: "business-plan", name: "Full Business Plan (30+ Pages)", price: 197 },
  { id: "financial-proforma", name: "5-Year Financial Pro Forma", price: 147 },
  { id: "employee-handbook", name: "Employee Handbook (40+ Pages)", price: 97 },
  { id: "grand-opening", name: "Grand Opening Marketing Kit", price: 197 },
  { id: "due-diligence", name: "Due Diligence Master Packet", price: 197 },
  { id: "wdf-manual", name: "WDF Operations Manual", price: 127 },
  { id: "lease-script", name: "Lease Negotiation Script", price: 97 },
  { id: "cleanbi-template", name: "CLEANBI Report Template", price: 97 },
  { id: "pricing-calendar", name: "Dynamic Pricing Calendar", price: 77 },
  { id: "roi-calculator", name: "Equipment ROI Calculator", price: 97 },
  { id: "nda-template", name: "NDA Template", price: 47 },
  { id: "loi-template", name: "Letter of Intent (LOI)", price: 67 },
  { id: "purchase-agreement", name: "Purchase Agreement Outline", price: 127 },
  { id: "maintenance-schedule", name: "Preventative Maintenance Schedule", price: 77 },
  { id: "customer-survey", name: "Customer Survey System", price: 47 },
  { id: "emergency-plan", name: "Emergency Response Plan", price: 47 },
  { id: "insurance-checklist", name: "Insurance Checklist", price: 47 },
  { id: "exit-workbook", name: "Exit Strategy Workbook", price: 97 },
  { id: "broker-disclosure", name: "Broker Disclosure Form", price: 47 },
  { id: "ops-checklist", name: "Operations Checklist (D/W/M)", price: 97 },
] as const;

const validTemplateIds = vaultTemplates.map(t => t.id) as [string, ...string[]];

const vaultCheckoutSchema = z.object({
  type: z.enum(['bundle', 'template'], {
    errorMap: () => ({ message: "Type must be 'bundle' or 'template'" })
  }),
  templateId: z.enum(validTemplateIds, {
    errorMap: () => ({ message: `Invalid template ID. Valid options: ${validTemplateIds.join(', ')}` })
  }).optional(),
}).refine(
  (data) => {
    if (data.type === 'template' && !data.templateId) {
      return false;
    }
    return true;
  },
  { message: "Template ID is required for individual template purchases" }
);

const cleanbiCheckoutSchema = z.object({
  address: z.string()
    .min(5, "Address must be at least 5 characters")
    .max(500, "Address must be less than 500 characters")
    .trim(),
  tier: z.enum(['quick', 'standard', 'pro', 'enterprise']).optional().default('quick'),
});

const REPORT_TIER_PRICING: Record<string, { price: number; name: string; description: string }> = {
  quick: { price: 4900, name: 'Full CLEANBI Report', description: 'Complete 17-factor analysis with AI recommendations and PDF export' },
  standard: { price: 4900, name: 'Full CLEANBI Report', description: 'Complete 17-factor analysis with AI recommendations and PDF export' },
  pro: { price: 4900, name: 'Full CLEANBI Report', description: 'Complete 17-factor analysis with AI recommendations and PDF export' },
  enterprise: { price: 4900, name: 'Full CLEANBI Report', description: 'Complete 17-factor analysis with AI recommendations and PDF export' },
};

const router = Router();

router.get("/admin/stats", requireAdmin, async (req, res) => {
  try {
    const [userCount] = await db.select({ count: sql<number>`count(*)` }).from(users);
    const [subscriberCount] = await db.select({ count: sql<number>`count(*)` }).from(emailSubscribers);
    const [promoCodeCount] = await db.select({ count: sql<number>`count(*)` }).from(promoCodes);
    
    let revenue = 0;
    if (stripe) {
      try {
        const charges = await stripe.charges.list({ limit: 100 });
        revenue = charges.data
          .filter(c => c.status === 'succeeded')
          .reduce((sum, c) => sum + (c.amount / 100), 0);
      } catch (e) {
      }
    }
    
    const stats = {
      users: Number(userCount?.count) || 0,
      activeUsers: Number(userCount?.count) || 0,
      subscribers: Number(subscriberCount?.count) || 0,
      promoCodes: Number(promoCodeCount?.count) || 0,
      courses: 0,
      resources: 0,
      vendors: 0,
      topics: 0,
      ads: 0,
      posts: 0,
      revenue: Math.round(revenue),
      totalContent: 0,
    };

    res.json(stats);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/admin/dashboard/stats", requireAdmin, async (req, res) => {
  try {
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const allUsers = await db.select({ id: users.id, tier: users.subscriptionTier, createdAt: users.createdAt }).from(users);
    const totalUsers = allUsers.length;
    const newThisMonth = allUsers.filter(u => u.createdAt && new Date(u.createdAt) >= thisMonthStart).length;
    const proUsers = allUsers.filter(u => u.tier === 'pro' || u.tier === 'business' || u.tier === 'enterprise').length;
    
    const allBlogs = await db.select({ id: blogPosts.id, published: blogPosts.published }).from(blogPosts);
    const totalBlogs = allBlogs.length;
    const publishedBlogs = allBlogs.filter(b => b.published).length;
    
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    let totalScans = 0;
    let cleanbiToday = 0;
    let cleanbiThisWeek = 0;
    let cleanbiThisMonthCount = 0;
    let cleanbiAnonymous = 0;
    let cleanbiAuthenticated = 0;
    let cleanbiUniqueAddresses = 0;
    let cleanbiTopAddresses: Array<{ address: string; analyses: number }> = [];
    try {
      const [totalRow] = await db.select({ count: sql<number>`count(*)::int` }).from(cleanbiUsage);
      totalScans = Number(totalRow?.count) || 0;

      const [todayRow] = await db.select({ count: sql<number>`count(*)::int` })
        .from(cleanbiUsage)
        .where(sql`${cleanbiUsage.createdAt} >= ${today}`);
      cleanbiToday = Number(todayRow?.count) || 0;

      const [weekRow] = await db.select({ count: sql<number>`count(*)::int` })
        .from(cleanbiUsage)
        .where(sql`${cleanbiUsage.createdAt} >= ${sevenDaysAgo}`);
      cleanbiThisWeek = Number(weekRow?.count) || 0;

      const [monthRow] = await db.select({ count: sql<number>`count(*)::int` })
        .from(cleanbiUsage)
        .where(sql`${cleanbiUsage.createdAt} >= ${thisMonthStart}`);
      cleanbiThisMonthCount = Number(monthRow?.count) || 0;

      const [anonRow] = await db.select({ count: sql<number>`count(*)::int` })
        .from(cleanbiUsage)
        .where(sql`${cleanbiUsage.userId} IS NULL`);
      cleanbiAnonymous = Number(anonRow?.count) || 0;
      cleanbiAuthenticated = totalScans - cleanbiAnonymous;

      const [uniqAddrRow] = await db.execute(
        sql`SELECT COUNT(DISTINCT address_scored)::int AS c FROM cleanbi_usage WHERE address_scored IS NOT NULL AND address_scored <> ''`
      ) as unknown as Array<{ c: number }>;
      cleanbiUniqueAddresses = Number(uniqAddrRow?.c) || 0;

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
      console.error("CLEANBI dashboard stats error:", e);
    }

    const subscribers = await db.select({ id: newsletterSubscribers.id }).from(newsletterSubscribers);
    const subscriberCount = subscribers.length;
    
    const allTenants = await db.select({ id: tenants.id }).from(tenants);
    const tenantCount = allTenants.length;

    res.json({
      users: { total: totalUsers, newThisMonth, proUsers },
      listings: { total: 0, active: 0 },
      content: { blogPosts: totalBlogs, publishedBlogs },
      cleanbi: {
        totalScans,
        today: cleanbiToday,
        thisWeek: cleanbiThisWeek,
        thisMonth: cleanbiThisMonthCount,
        anonymousScans: cleanbiAnonymous,
        authenticatedScans: cleanbiAuthenticated,
        uniqueAddresses: cleanbiUniqueAddresses,
        topAddresses: cleanbiTopAddresses,
      },
      newsletter: { subscribers: subscriberCount },
      tenants: { total: tenantCount },
      forum: { totalTopics: 0, totalReplies: 0, topicsThisWeek: 0 },
      courses: { total: 0, enrollments: 0 },
      vendors: { total: 0 },
      aiAgents: { total: 5 }
    });
  } catch (error: unknown) {
    console.error("Dashboard stats error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ----------------------------------------------------------------
// Redis / Upstash quota status
// ----------------------------------------------------------------
router.get("/admin/redis-quota", requireAdmin, async (req, res) => {
  try {
    const { checkUpstashQuota } = await import('../lib/upstash-quota-check');
    const info = await checkUpstashQuota();
    res.json(info);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to check Redis quota' });
  }
});

router.get("/admin/dashboard/users", requireAdmin, async (req, res) => {
  try {
    const recentUsers = await db.select({
      id: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      tier: users.subscriptionTier,
      createdAt: users.createdAt
    })
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(20);
    
    res.json(recentUsers);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/admin/dashboard/recent-listings", requireAdmin, async (req, res) => {
  try {
    res.json([]);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/admin/dashboard/recent-blogs", requireAdmin, async (req, res) => {
  try {
    const recentBlogs = await db.select({
      id: blogPosts.id,
      title: blogPosts.title,
      published: blogPosts.published,
      views: blogPosts.views,
      createdAt: blogPosts.createdAt
    })
    .from(blogPosts)
    .orderBy(desc(blogPosts.createdAt))
    .limit(10);
    
    res.json(recentBlogs);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/admin/dashboard/recent-forum", requireAdmin, async (req, res) => {
  res.json([]);
});

router.get("/admin/dashboard/tenants", requireAdmin, async (req, res) => {
  try {
    const allTenants = await db.select().from(tenants);
    res.json(allTenants);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/admin/analytics", requireAdmin, async (req, res) => {
  try {
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    let totalRevenue = 0;
    let thisMonthRevenue = 0;
    let lastMonthRevenue = 0;
    let mrr = 0;
    const productRevenue: Record<string, { amount: number; count: number }> = {};
    const monthlyTrend: { month: string; amount: number }[] = [];
    const transactions: any[] = [];

    if (stripe) {
      try {
        let hasMore = true;
        let startingAfter: string | undefined;
        const sixMonthsAgo = Math.floor(new Date(now.getFullYear(), now.getMonth() - 6, 1).getTime() / 1000);
        while (hasMore) {
          const params: any = { limit: 100, created: { gte: sixMonthsAgo } };
          if (startingAfter) params.starting_after = startingAfter;
          const charges = await stripe.charges.list(params);

          for (const charge of charges.data) {
            if (charge.status !== 'succeeded') continue;
            
            const amountDollars = charge.amount / 100;
            const chargeDate = new Date(charge.created * 1000);
            
            totalRevenue += amountDollars;
            
            if (chargeDate >= thisMonthStart) {
              thisMonthRevenue += amountDollars;
            }
            
            if (chargeDate >= lastMonthStart && chargeDate <= lastMonthEnd) {
              lastMonthRevenue += amountDollars;
            }
            
            const productName = charge.description || (charge.metadata as any)?.productName || 'Other';
            if (!productRevenue[productName]) {
              productRevenue[productName] = { amount: 0, count: 0 };
            }
            productRevenue[productName].amount += amountDollars;
            productRevenue[productName].count += 1;
            
            if (transactions.length < 10) {
              transactions.push({
                id: charge.id,
                type: charge.description || 'Payment',
                amount: charge.amount,
                email: charge.billing_details?.email || charge.receipt_email || 'Unknown',
                status: charge.status,
                createdAt: chargeDate.toISOString(),
              });
            }
          }
          hasMore = charges.has_more;
          if (hasMore && charges.data.length > 0) {
            startingAfter = charges.data[charges.data.length - 1].id;
          }
        }

        let subHasMore = true;
        let subStartingAfter: string | undefined;
        while (subHasMore) {
          const subParams: any = { status: 'active', limit: 100 };
          if (subStartingAfter) subParams.starting_after = subStartingAfter;
          const subscriptions = await stripe.subscriptions.list(subParams);
        
          for (const sub of subscriptions.data) {
            const monthlyAmount = sub.items.data.reduce((sum, item) => {
              const price = item.price;
              if (price.recurring?.interval === 'month') {
                return sum + (price.unit_amount || 0) / 100;
              } else if (price.recurring?.interval === 'year') {
                return sum + ((price.unit_amount || 0) / 100) / 12;
              }
              return sum;
            }, 0);
            mrr += monthlyAmount;
          }
          subHasMore = subscriptions.has_more;
          if (subHasMore && subscriptions.data.length > 0) {
            subStartingAfter = subscriptions.data[subscriptions.data.length - 1].id;
          }
        }

        const monthlyData: Record<string, number> = {};
        {
          let mHasMore = true;
          let mStartingAfter: string | undefined;
          while (mHasMore) {
            const mParams: any = { limit: 100, created: { gte: sixMonthsAgo } };
            if (mStartingAfter) mParams.starting_after = mStartingAfter;
            const mCharges = await stripe.charges.list(mParams);
            for (const charge of mCharges.data) {
              if (charge.status !== 'succeeded') continue;
              const d = new Date(charge.created * 1000);
              const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
              monthlyData[key] = (monthlyData[key] || 0) + charge.amount / 100;
            }
            mHasMore = mCharges.has_more;
            if (mHasMore && mCharges.data.length > 0) {
              mStartingAfter = mCharges.data[mCharges.data.length - 1].id;
            }
          }
        }

        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          const monthName = d.toLocaleDateString('en-US', { month: 'short' });
          monthlyTrend.push({
            month: monthName,
            amount: Math.round(monthlyData[key] || 0),
          });
        }

      } catch (stripeError: unknown) {
        console.error('Stripe analytics error:', stripeError.message);
      }
    }

    const [totalUsers] = await db.select({ count: sql<number>`count(*)` }).from(users);
    
    const [newUsersThisWeek] = await db.select({ count: sql<number>`count(*)` })
      .from(users)
      .where(sql`${users.createdAt} >= ${oneWeekAgo}`);
    
    const [newUsersThisMonth] = await db.select({ count: sql<number>`count(*)` })
      .from(users)
      .where(sql`${users.createdAt} >= ${thisMonthStart}`);
    
    const [newUsersLastMonth] = await db.select({ count: sql<number>`count(*)` })
      .from(users)
      .where(sql`${users.createdAt} >= ${lastMonthStart} AND ${users.createdAt} < ${thisMonthStart}`);

    const tierResults = await db.select({
      tier: users.subscriptionTier,
      count: sql<number>`count(*)`
    }).from(users).groupBy(users.subscriptionTier);

    const tierCounts = {
      free: 0,
      starter: 0,
      pro: 0,
      business: 0,
      enterprise: 0,
    };

    for (const row of tierResults) {
      const tier = (row.tier || 'free').toLowerCase();
      if (tier === 'free' || tier === null) tierCounts.free += Number(row.count);
      else if (tier === 'starter') tierCounts.starter += Number(row.count);
      else if (tier === 'pro') tierCounts.pro += Number(row.count);
      else if (tier === 'business') tierCounts.business += Number(row.count);
      else if (tier === 'enterprise') tierCounts.enterprise += Number(row.count);
      else if (tier === 'owner') tierCounts.pro += Number(row.count);
    }

    let cleanbiTotalAnalyses = 0;
    let cleanbiThisMonth = 0;
    let cleanbiUniqueUsers = 0;

    try {
      const [totalAnalyses] = await db.select({ count: sql<number>`count(*)` })
        .from(cleanbiUsage);
      cleanbiTotalAnalyses = Number(totalAnalyses?.count) || 0;

      const [thisMonthAnalyses] = await db.select({ count: sql<number>`count(*)` })
        .from(cleanbiUsage)
        .where(sql`${cleanbiUsage.timestamp} >= ${thisMonthStart}`);
      cleanbiThisMonth = Number(thisMonthAnalyses?.count) || 0;

      const [uniqueUsersResult] = await db.select({ count: sql<number>`count(distinct ${cleanbiUsage.userId})` })
        .from(cleanbiUsage);
      cleanbiUniqueUsers = Number(uniqueUsersResult?.count) || 0;
    } catch (e) {
    }

    let totalLeads = 0;
    let dripActive = 0;
    let dripCompleted = 0;
    let totalSubscribers = 0;
    try {
      const [leadsResult] = await db.select({ count: sql<number>`count(*)` })
        .from(newsletterSubscribers)
        .where(sql`source = 'cleanbi_lead_gate'`);
      totalLeads = Number(leadsResult?.count) || 0;

      const [dripActiveResult] = await db.select({ count: sql<number>`count(*)` })
        .from(newsletterSubscribers)
        .where(sql`drip_step IS NOT NULL AND drip_completed_at IS NULL`);
      dripActive = Number(dripActiveResult?.count) || 0;

      const [dripCompletedResult] = await db.select({ count: sql<number>`count(*)` })
        .from(newsletterSubscribers)
        .where(sql`drip_completed_at IS NOT NULL`);
      dripCompleted = Number(dripCompletedResult?.count) || 0;

      const [subsResult] = await db.select({ count: sql<number>`count(*)` })
        .from(newsletterSubscribers);
      totalSubscribers = Number(subsResult?.count) || 0;
    } catch (e) {
    }

    let consultTotal = 0;
    let consultPending = 0;
    let consultRevenue = 0;
    try {
      const consultResults = await db.execute(sql`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status IN ('pending', 'scheduled') THEN 1 ELSE 0 END) as pending,
          SUM(COALESCE(amount, 0)) as revenue
        FROM larry_consultations
      `);
      const row = (consultResults as any[])[0];
      if (row) {
        consultTotal = Number(row.total) || 0;
        consultPending = Number(row.pending) || 0;
        consultRevenue = Number(row.revenue) || 0;
      }
    } catch (e) {
    }

    const activityFeed = await db.select()
      .from(adminActivityLog)
      .orderBy(desc(adminActivityLog.createdAt))
      .limit(25);

    const lastMonthUsers = Number(newUsersLastMonth?.count) || 1;
    const thisMonthUsers = Number(newUsersThisMonth?.count) || 0;
    const userGrowth = lastMonthUsers > 0 
      ? Math.round(((thisMonthUsers - lastMonthUsers) / lastMonthUsers) * 100) 
      : 0;

    const revenueChange = lastMonthRevenue > 0 
      ? Math.round(((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 * 10) / 10
      : 0;

    res.json({
      revenue: {
        total: Math.round(totalRevenue),
        mrr: Math.round(mrr),
        thisMonth: Math.round(thisMonthRevenue),
        lastMonth: Math.round(lastMonthRevenue),
        changePercent: revenueChange,
        byProduct: Object.entries(productRevenue).map(([name, data]) => ({
          name,
          amount: Math.round(data.amount),
          count: data.count,
        })).sort((a, b) => b.amount - a.amount).slice(0, 5),
        monthlyTrend,
      },
      users: {
        total: Number(totalUsers?.count) || 0,
        newThisWeek: Number(newUsersThisWeek?.count) || 0,
        newThisMonth: thisMonthUsers,
        activeThisMonth: Number(totalUsers?.count) || 0,
        growthPercent: userGrowth,
      },
      subscriptions: {
        free: tierCounts.free,
        starter: tierCounts.starter,
        pro: tierCounts.pro,
        business: tierCounts.business,
        enterprise: tierCounts.enterprise,
        churnRate: 0,
      },
      cleanbi: {
        totalAnalyses: cleanbiTotalAnalyses,
        thisMonth: cleanbiThisMonth,
        uniqueUsers: cleanbiUniqueUsers,
      },
      leads: {
        total: totalLeads,
        subscribers: totalSubscribers,
        dripActive,
        dripCompleted,
      },
      consultations: {
        total: consultTotal,
        pending: consultPending,
        revenue: consultRevenue,
      },
      activity: activityFeed.map(a => ({
        id: a.id,
        type: a.type,
        description: a.description,
        email: a.email,
        metadata: a.metadata,
        createdAt: a.createdAt?.toISOString() || new Date().toISOString(),
      })),
      transactions,
    });
  } catch (error: unknown) {
    console.error('Analytics error:', error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/analytics/track", rateLimitMiddleware(60, 60000, "analytics"), async (req, res) => {
  try {
    const bodySchema = z.object({ event: z.string().min(1).max(100), category: z.string().max(50).optional(), userId: z.string().max(100).optional(), sessionId: z.string().max(100).optional(), page: z.string().max(200).optional(), meta: z.any().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.json({ ok: false });
    const data = parsed.data;
    // Route through the centralised guarded writer (logEvent) which applies
    // valueContainsPii to every field and scrubAnalyticsMeta to meta before
    // the DB insert — identical protection as /api/analytics/track in routes.ts.
    const { logEvent: _logAdminEvent, scrubCleanbiStr: _scrub } = await import("../lib/analytics-events");
    // Reject if the event name itself looks like PII — logEvent would drop it
    // silently, but we want to return { ok: false } to the caller here.
    const { valueContainsPii } = await import("../lib/scrub-analytics-meta");
    if (valueContainsPii(data.event)) return res.json({ ok: false });
    _logAdminEvent({
      event: data.event,
      category: data.category || null,
      userId: data.userId || null,
      sessionId: data.sessionId || null,
      page: data.page || null,
      meta: data.meta || null,
    });
    res.json({ ok: true });
  } catch (err) {
    res.json({ ok: false });
  }
});

router.get("/admin/analytics/extended", requireAdmin, async (req, res) => {
  try {
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [totalSubs] = await db.select({ count: sql<number>`count(*)` }).from(emailSubscribers);
    const subsByMonth = await db.execute(sql`
      SELECT TO_CHAR(subscribed_at, 'YYYY-MM') AS month, COUNT(*) AS count
      FROM email_subscribers
      WHERE subscribed_at >= ${sixMonthsAgo}
      GROUP BY month ORDER BY month ASC
    `);
    const [unsubCount] = await db.select({ count: sql<number>`count(*)` })
      .from(emailSubscribers).where(sql`unsubscribed_at IS NOT NULL`);

    const [totalPosts] = await db.select({ count: sql<number>`count(*)` })
      .from(blogPosts).where(eq(blogPosts.status, 'published'));
    const [postsThisMonth] = await db.select({ count: sql<number>`count(*)` })
      .from(blogPosts).where(sql`status = 'published' AND date_published >= ${thisMonthStart}`);
    const topPosts = await db.select({
      title: blogPosts.title,
      slug: blogPosts.slug,
      seoScore: blogPosts.seoScore,
      datePublished: blogPosts.datePublished,
      category: blogPosts.category,
    }).from(blogPosts).where(eq(blogPosts.status, 'published'))
      .orderBy(desc(blogPosts.seoScore)).limit(8);

    const [totalJobs] = await db.select({ count: sql<number>`count(*)` }).from(communityJobs);
    const [jobsActive] = await db.select({ count: sql<number>`count(*)` })
      .from(communityJobs).where(eq(communityJobs.status, 'active'));

    const usersByMonth = await db.execute(sql`
      SELECT TO_CHAR(created_at, 'YYYY-MM') AS month, COUNT(*) AS count
      FROM users
      WHERE created_at >= ${sixMonthsAgo}
      GROUP BY month ORDER BY month ASC
    `);

    const eventCounts = await db.execute(sql`
      SELECT event, COUNT(*) AS count
      FROM analytics_events
      WHERE created_at >= ${lastMonthStart}
      GROUP BY event ORDER BY count DESC LIMIT 20
    `);
    const eventsByDay = await db.execute(sql`
      SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS day, event, COUNT(*) AS count
      FROM analytics_events
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY day, event ORDER BY day ASC
    `);
    const calculatorBreakdown = await db.execute(sql`
      SELECT meta->>'calculator' AS calculator, COUNT(*) AS count
      FROM analytics_events
      WHERE event = 'calculator_use' AND meta->>'calculator' IS NOT NULL
      GROUP BY calculator ORDER BY count DESC LIMIT 12
    `);
    const aadvantageClicksResult = await db.execute(sql`
      SELECT COUNT(*) AS count FROM analytics_events WHERE event = 'aadvantage_click'
    `);
    const aadvantageClicks = (aadvantageClicksResult as any[])[0];
    const exitIntentShownResult = await db.execute(sql`
      SELECT COUNT(*) AS count FROM analytics_events WHERE event = 'exit_intent_shown'
    `);
    const exitIntentShown = (exitIntentShownResult as any[])[0];
    const exitIntentConvertedResult = await db.execute(sql`
      SELECT COUNT(*) AS count FROM analytics_events WHERE event = 'exit_intent_convert'
    `);
    const exitIntentConverted = (exitIntentConvertedResult as any[])[0];
    const serviceGuyQueriesResult = await db.execute(sql`
      SELECT COUNT(*) AS count FROM analytics_events WHERE event = 'service_guy_query'
    `);
    const serviceGuyQueries = (serviceGuyQueriesResult as any[])[0];
    const digestSendsResult = await db.execute(sql`
      SELECT COUNT(*) AS count FROM analytics_events WHERE event = 'deal_digest_send'
    `);
    const digestSends = (digestSendsResult as any[])[0];

    const amazonClicksResult = await db.execute(sql`
      SELECT COUNT(*) AS count FROM analytics_events WHERE event = 'amazon_click'
    `);
    const amazonClicks = (amazonClicksResult as any[])[0];
    const atmDepotClicksResult = await db.execute(sql`
      SELECT COUNT(*) AS count FROM analytics_events WHERE event = 'atm_depot_click'
    `);
    const atmDepotClicks = (atmDepotClicksResult as any[])[0];
    const fundingClicksResult = await db.execute(sql`
      SELECT COUNT(*) AS count FROM analytics_events WHERE event IN ('funding_click', 'funding_partner_click', 'funding_wizard_click')
    `);
    const fundingClicks = (fundingClicksResult as any[])[0];
    const blogConversionsResult = await db.execute(sql`
      SELECT COUNT(*) AS count FROM analytics_events WHERE event IN ('blog_conversion', 'blog_cta_click')
    `);
    const blogConversions = (blogConversionsResult as any[])[0];
    const marketplaceViewsResult = await db.execute(sql`
      SELECT COUNT(*) AS count FROM analytics_events WHERE event IN ('listing_view', 'marketplace_view')
    `);
    const marketplaceViews = (marketplaceViewsResult as any[])[0];
    const acquisitionClicksResult = await db.execute(sql`
      SELECT COUNT(*) AS count FROM analytics_events WHERE event IN ('acquisition_system_click', 'bundle_checkout')
    `);
    const acquisitionClicks = (acquisitionClicksResult as any[])[0];
    const councilClicksResult = await db.execute(sql`
      SELECT COUNT(*) AS count FROM analytics_events WHERE event IN ('council_cta_click', 'council_session_start')
    `);
    const councilClicks = (councilClicksResult as any[])[0];
    const affiliateClicksByTag = await db.execute(sql.raw(`
      SELECT affiliate_tag, COUNT(*) as click_count,
             SUM(CASE WHEN converted_to_sale = true THEN 1 ELSE 0 END) as conversions
      FROM affiliate_clicks
      GROUP BY affiliate_tag ORDER BY click_count DESC LIMIT 10
    `));
    const aadvantageByDay = await db.execute(sql`
      SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS day, COUNT(*) AS count
      FROM analytics_events
      WHERE event = 'aadvantage_click' AND created_at >= NOW() - INTERVAL '30 days'
      GROUP BY day ORDER BY day ASC
    `);
    const topEventsByDay = await db.execute(sql`
      SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS day, COUNT(*) AS count
      FROM analytics_events
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY day ORDER BY day ASC
    `);

    const [totalListings] = await db.select({ count: sql<number>`count(*)` }).from(laundromats);
    const [activeListings] = await db.select({ count: sql<number>`count(*)` })
      .from(laundromats).where(eq(laundromats.verified, true));

    const monthLabels: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      monthLabels.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }

    const toMonthMap = (rows: any[]) => {
      const map: Record<string, number> = {};
      for (const r of rows) map[r.month] = Number(r.count);
      return monthLabels.map(m => ({
        month: new Date(m + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        value: map[m] || 0,
      }));
    };

    const exitShown = Number(exitIntentShown?.count || 0);
    const exitConverted = Number(exitIntentConverted?.count || 0);
    const exitConvRate = exitShown > 0 ? Math.round((exitConverted / exitShown) * 100) : 0;

    res.json({
      email: {
        total: Number(totalSubs?.count) || 0,
        unsubscribed: Number(unsubCount?.count) || 0,
        activeRate: totalSubs?.count ? Math.round(((Number(totalSubs.count) - Number(unsubCount?.count)) / Number(totalSubs.count)) * 100) : 0,
        growthByMonth: toMonthMap(Array.isArray(subsByMonth) ? (subsByMonth as any[]).map(r => ({ month: r.month, count: r.count })) : []),
      },
      content: {
        totalPublished: Number(totalPosts?.count) || 0,
        publishedThisMonth: Number(postsThisMonth?.count) || 0,
        topPosts: topPosts.map(p => ({
          title: p.title,
          slug: p.slug,
          seoScore: p.seoScore || 0,
          category: p.category || 'Blog',
          datePublished: p.datePublished?.toISOString() || '',
        })),
      },
      jobs: {
        total: Number(totalJobs?.count) || 0,
        active: Number(jobsActive?.count) || 0,
      },
      userGrowth: toMonthMap(Array.isArray(usersByMonth) ? (usersByMonth as any[]).map(r => ({ month: r.month, count: r.count })) : []),
      events: {
        topEvents: Array.isArray(eventCounts) ? (eventCounts as any[]).map(r => ({ event: r.event, count: Number(r.count) })) : [],
        eventsByDay: Array.isArray(topEventsByDay) ? (topEventsByDay as any[]).map(r => ({ day: r.day, count: Number(r.count) })) : [],
        calculatorBreakdown: Array.isArray(calculatorBreakdown) ? (calculatorBreakdown as any[]).map(r => ({ name: r.calculator || 'unknown', count: Number(r.count) })) : [],
        aadvantageClicks: Number(aadvantageClicks?.count || 0),
        serviceGuyQueries: Number(serviceGuyQueries?.count || 0),
        digestSendCount: Number(digestSends?.count || 0),
        exitIntent: {
          shown: exitShown,
          converted: exitConverted,
          conversionRate: exitConvRate,
        },
      },
      affiliate: {
        aadvantageClicks: Number(aadvantageClicks?.count || 0),
        amazonClicks: Number(amazonClicks?.count || 0),
        atmDepotClicks: Number(atmDepotClicks?.count || 0),
        fundingClicks: Number(fundingClicks?.count || 0),
        blogConversions: Number(blogConversions?.count || 0),
        marketplaceViews: Number(marketplaceViews?.count || 0),
        acquisitionClicks: Number(acquisitionClicks?.count || 0),
        councilClicks: Number(councilClicks?.count || 0),
        byPartner: Array.isArray(affiliateClicksByTag) ? (affiliateClicksByTag as any[]).map(r => ({
          tag: r.affiliate_tag,
          clicks: Number(r.click_count),
          conversions: Number(r.conversions),
        })) : [],
        aadvantageByDay: Array.isArray(aadvantageByDay) ? (aadvantageByDay as any[]).map(r => ({ day: r.day, count: Number(r.count) })) : [],
      },
      marketplace: {
        total: Number(totalListings?.count) || 0,
        active: Number(activeListings?.count) || 0,
      },
    });
  } catch (error: unknown) {
    console.error('Extended analytics error:', error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/admin/search", requireAdmin, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || typeof q !== 'string' || q.length < 2) {
      return res.json([]);
    }
    
    const searchQuery = `%${q.toLowerCase()}%`;
    const results: any[] = [];

    const userResults = await db.select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      tier: users.subscriptionTier,
    })
    .from(users)
    .where(sql`LOWER(${users.email}) LIKE ${searchQuery} OR LOWER(${users.firstName}) LIKE ${searchQuery} OR LOWER(${users.lastName}) LIKE ${searchQuery}`)
    .limit(5);

    for (const user of userResults) {
      results.push({
        id: user.id,
        type: 'user',
        title: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
        subtitle: user.email,
        href: `/admin/users?search=${encodeURIComponent(user.email || '')}`,
        status: (user as any).subscriptionTier || (user as any).tier || 'free',
      });
    }

    const blogResults = await db.select({
      id: blogPosts.id,
      title: blogPosts.title,
      slug: blogPosts.slug,
      status: blogPosts.status,
    })
    .from(blogPosts)
    .where(sql`LOWER(${blogPosts.title}) LIKE ${searchQuery} OR LOWER(${blogPosts.slug}) LIKE ${searchQuery}`)
    .limit(5);

    for (const post of blogResults) {
      results.push({
        id: post.id,
        type: 'blog_post',
        title: post.title,
        subtitle: `/blog/${post.slug}`,
        href: `/admin/blog?edit=${post.id}`,
        status: post.status || 'draft',
      });
    }

    const equipmentResults = await db.select({
      id: equipmentListings.id,
      title: equipmentListings.title,
      status: equipmentListings.status,
      price: equipmentListings.price,
    })
    .from(equipmentListings)
    .where(sql`LOWER(${equipmentListings.title}) LIKE ${searchQuery}`)
    .limit(5);

    for (const equip of equipmentResults) {
      results.push({
        id: equip.id,
        type: 'equipment',
        title: equip.title,
        subtitle: equip.price ? `$${equip.price}` : 'No price',
        href: `/marketplace/equipment/${equip.id}`,
        status: equip.status || 'active',
      });
    }

    const subscriberResults = await db.select({
      id: emailSubscribers.id,
      email: emailSubscribers.email,
      firstName: emailSubscribers.firstName,
      source: emailSubscribers.source,
    })
    .from(emailSubscribers)
    .where(sql`LOWER(${emailSubscribers.email}) LIKE ${searchQuery}`)
    .limit(5);

    for (const sub of subscriberResults) {
      results.push({
        id: sub.id,
        type: 'subscriber',
        title: sub.email,
        subtitle: sub.source || 'Direct',
        href: `/admin/newsletter?search=${encodeURIComponent(sub.email)}`,
        status: 'subscribed',
      });
    }

    res.json(results.slice(0, 20));
  } catch (error: unknown) {
    console.error('Admin search error:', error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/admin/activity-log", requireAdmin, async (req, res) => {
  try {
    const { type, limit: limitParam } = req.query;
    const limitNum = Math.min(parseInt(limitParam as string) || 50, 200);
    
    let query = db.select()
      .from(adminActivityLog)
      .orderBy(desc(adminActivityLog.createdAt))
      .limit(limitNum);

    if (type && type !== 'all') {
      query = db.select()
        .from(adminActivityLog)
        .where(sql`${adminActivityLog.type} LIKE ${'%' + type + '%'}`)
        .orderBy(desc(adminActivityLog.createdAt))
        .limit(limitNum);
    }

    const activities = await query;
    res.json(activities.map(a => ({
      ...a,
      createdAt: a.createdAt?.toISOString() || new Date().toISOString(),
    })));
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/admin/export", rateLimitMiddleware(10, 60000, "admin-export"), requireAdmin, async (req, res) => {
  try {
    const bodySchema = z.object({ entityType: z.string().min(1).max(100), fields: z.array(z.string()).min(1), format: z.enum(["json", "csv"]).optional(), dateRange: z.enum(["7d", "30d", "90d", "1y"]).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid export configuration" });
    const { entityType, fields, format, dateRange } = parsed.data;

    let data: any[] = [];
    let dateFilter: Date | null = null;

    if (dateRange) {
      const now = new Date();
      if (dateRange === '7d') dateFilter = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      else if (dateRange === '30d') dateFilter = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      else if (dateRange === '90d') dateFilter = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      else if (dateRange === '1y') dateFilter = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    }

    if (entityType === 'users') {
      data = await db.select().from(users)
        .where(dateFilter ? sql`${users.createdAt} >= ${dateFilter}` : sql`1=1`)
        .limit(10000);
    } else if (entityType === 'blog_posts') {
      data = await db.select().from(blogPosts)
        .where(dateFilter ? sql`${blogPosts.createdAt} >= ${dateFilter}` : sql`1=1`)
        .limit(10000);
    } else if (entityType === 'equipment_listings') {
      data = await db.select().from(equipmentListings)
        .where(dateFilter ? sql`${equipmentListings.createdAt} >= ${dateFilter}` : sql`1=1`)
        .limit(10000);
    } else if (entityType === 'subscribers') {
      data = await db.select().from(emailSubscribers)
        .where(dateFilter ? sql`${emailSubscribers.createdAt} >= ${dateFilter}` : sql`1=1`)
        .limit(10000);
    } else if (entityType === 'marketplace_listings') {
      data = await db.select().from(equipmentListings)
        .where(dateFilter ? sql`${equipmentListings.createdAt} >= ${dateFilter}` : sql`1=1`)
        .limit(10000);
    }

    const filteredData = data.map(row => {
      const filtered: any = {};
      for (const field of fields) {
        if (row[field] !== undefined) {
          let val = row[field];
          if (val instanceof Date) val = val.toISOString();
          filtered[field] = val;
        }
      }
      return filtered;
    });

    await db.insert(adminActivityLog).values({
      type: 'export',
      description: `Exported ${filteredData.length} ${entityType} records to ${format}`,
      metadata: { entityType, fieldCount: fields.length, recordCount: filteredData.length },
    });

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${entityType}_export.json"`);
      return res.send(JSON.stringify(filteredData, null, 2));
    } else {
      if (filteredData.length === 0) {
        return res.status(400).json({ error: "No data to export" });
      }

      const headers = fields.join(',');
      const rows = filteredData.map(row => 
        fields.map(field => {
          const val = row[field];
          if (val === null || val === undefined) return '';
          if (typeof val === 'string' && (val.includes(',') || val.includes('"') || val.includes('\n'))) {
            return `"${val.replace(/"/g, '""')}"`;
          }
          return String(val);
        }).join(',')
      );

      const csv = [headers, ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${entityType}_export.csv"`);
      return res.send(csv);
    }
  } catch (error: unknown) {
    console.error('Export error:', error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/advertisements", async (req, res) => {
  try {
    const { placement, type } = req.query;
    const ads = await storage.getAdvertisements({
      status: 'active',
      placement: placement as string,
      type: type as string,
    });
    res.json(ads);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/advertisements/:id/impression", rateLimitMiddleware(60, 60000, "ad-impression"), async (req, res) => {
  try {
    await storage.trackAdImpression(req.params.id);
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/advertisements/:id/click", rateLimitMiddleware(60, 60000, "ad-click"), async (req, res) => {
  try {
    await storage.trackAdClick(req.params.id);
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/vendor/ads", requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const ads = await storage.getAdvertisements({ userId });
    res.json(ads);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/vendor/ads", requireAuth, rateLimitMiddleware(20, 60000, "vendor-ads"), async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const adData = insertAdvertisementSchema.parse({
      ...req.body,
      userId,
      status: 'pending',
    });

    const ad = await storage.createAdvertisement(adData);

    res.status(201).json(ad);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.patch("/vendor/ads/:id", requireAuth, rateLimitMiddleware(20, 60000, "vendor-ads-edit"), async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const existing = await storage.getAdvertisement(req.params.id);
    if (!existing) return res.status(404).json({ error: "Advertisement not found" });
    if (existing.userId !== userId) return res.status(403).json({ error: "Forbidden" });

    const allowedFields = ['title', 'companyName', 'companyWebsite', 'contactEmail', 'logoUrl', 'imageUrl', 'linkUrl', 'altText', 'templateData', 'htmlContent'];
    const updateData: any = {};
    
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    const ad = await storage.updateAdvertisement(req.params.id, updateData);
    res.json(ad);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/admin/ads", requireAdmin, async (req, res) => {
  try {
    const { status, placement, type } = req.query;
    const ads = await storage.getAdvertisements({
      status: status as string,
      placement: placement as string,
      type: type as string,
    });
    res.json(ads);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/admin/ads", requireAdmin, rateLimitMiddleware(20, 60000, "admin-ads"), async (req, res) => {
  try {
    const adData = insertAdvertisementSchema.parse(req.body);
    const ad = await storage.createAdvertisement(adData);
    res.status(201).json(ad);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.patch("/admin/ads/:id", requireAdmin, rateLimitMiddleware(20, 60000, "admin-ads-edit"), async (req, res) => {
  try {
    const ad = await storage.updateAdvertisement(req.params.id, req.body);
    res.json(ad);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.patch("/admin/ads/:id/status", requireAdmin, rateLimitMiddleware(20, 60000, "admin-ads-status"), async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    const reviewerId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;

    const ad = await storage.updateAdStatus(req.params.id, status, reviewerId, rejectionReason);

    res.json(ad);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.delete("/admin/ads/:id", requireAdmin, rateLimitMiddleware(20, 60000, "admin-ads-del"), async (req, res) => {
  try {
    await storage.deleteAdvertisement(req.params.id);
    res.json({ message: "Advertisement deleted" });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/courses", async (req, res) => {
  try {
    const courses = await storage.getCourses({ published: true });
    res.json(courses);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/courses/:courseId", async (req, res) => {
  try {
    const course = await storage.getCourse(req.params.courseId);
    if (!course) return res.status(404).json({ error: "Course not found" });
    res.json(course);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/courses/:courseId/lessons", async (req, res) => {
  try {
    const lessons = await storage.getLessons(req.params.courseId);
    res.json(lessons);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/courses/:courseId/enroll", requireAuth, rateLimitMiddleware(20, 60000, "course-enroll"), async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const existing = await storage.getEnrollment(userId, req.params.courseId);
    if (existing) return res.json(existing);

    const enrollment = await storage.createEnrollment({
      userId,
      courseId: req.params.courseId,
      completedLessons: [],
    });
    res.status(201).json(enrollment);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/enrollments", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.claims?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const enrollments = await storage.getEnrollments(userId);
    res.json(enrollments);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.put("/enrollments/:enrollmentId/progress", requireAuth, rateLimitMiddleware(30, 60000, "enroll-progress"), async (req, res) => {
  try {
    const enrollment = await storage.updateEnrollmentProgress(
      req.params.enrollmentId,
      req.body.progress,
      req.body.currentLessonId,
      req.body.completedLessons
    );
    res.json(enrollment);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/service-tech/courses", async (req, res) => {
  try {
    const allCourses = await storage.getCourses({ published: true });
    
    const serviceTechCourses = allCourses.map(course => ({
      id: course.id,
      slug: course.id,
      title: course.title,
      description: course.description,
      thumbnailUrl: course.thumbnailUrl,
      level: course.level,
      track: course.category === 'Operations' ? 'core-tech' 
           : course.category === 'Marketing' ? 'brand-specialist'
           : course.category === 'Finance' ? 'payment-systems'
           : 'business-skills',
      tier: course.isFree ? 'FREE' as const 
          : (course.tierLevel || 1) <= 2 ? 'STARTER' as const 
          : 'PRO' as const,
      duration: course.duration,
      enrollmentCount: course.totalEnrollments || 0,
      certificateEnabled: course.certificateEnabled || false,
      instructorName: course.instructorName,
    }));
    
    res.json(serviceTechCourses);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/service-tech/courses/:slug", async (req, res) => {
  try {
    const course = await storage.getCourse(req.params.slug);
    if (!course) return res.status(404).json({ error: "Course not found" });
    
    const serviceTechCourse = {
      id: course.id,
      slug: course.id,
      title: course.title,
      description: course.description,
      thumbnailUrl: course.thumbnailUrl,
      level: course.level,
      track: course.category === 'Operations' ? 'core-tech' 
           : course.category === 'Marketing' ? 'brand-specialist'
           : course.category === 'Finance' ? 'payment-systems'
           : 'business-skills',
      tier: course.isFree ? 'FREE' as const 
          : (course.tierLevel || 1) <= 2 ? 'STARTER' as const 
          : 'PRO' as const,
      duration: course.duration,
      enrollmentCount: course.totalEnrollments || 0,
      certificateEnabled: course.certificateEnabled || false,
      instructorName: course.instructorName,
      price: course.price,
      stripePriceId: course.stripePriceId,
    };
    
    res.json(serviceTechCourse);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/book/chapters", async (req, res) => {
  try {
    const chapters = await storage.getBookChapters();
    res.json(chapters);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/book/chapters/:chapterId", async (req, res) => {
  try {
    const chapter = await storage.getBookChapter(req.params.chapterId);
    if (!chapter) return res.status(404).json({ error: "Chapter not found" });
    res.json(chapter);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/book/access", requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const access = await storage.getUserBookAccess(userId);
    res.json(access || null);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/book/purchase", requireAuth, rateLimitMiddleware(10, 60000, "book-purchase-ctrl"), async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }
    
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    const userEmail = (req.user as any)?.claims?.email;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "The Laundromat Bible",
              description: "Complete guide to building & scaling laundromat businesses",
            images: ['https://washbizhub.com/washbizhub-logo-square.png'],
            },
            unit_amount: 9700,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${req.protocol}://${req.hostname}/book?success=true`,
      cancel_url: `${req.protocol}://${req.hostname}/book`,
      customer_email: userEmail,
      metadata: { userId },
    });

    res.json({ sessionId: session.id });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/quizzes/:lessonId/attempt", requireAuth, rateLimitMiddleware(20, 60000, "quiz-attempt"), async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const bodySchema = z.object({ answers: z.any(), score: z.number(), totalQuestions: z.number().int().min(1), correctAnswers: z.number().int().min(0), timeSpent: z.number().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { answers, score, totalQuestions, correctAnswers, timeSpent } = parsed.data;
    const passed = (correctAnswers / totalQuestions) >= 0.7;

    res.status(201).json({
      userId,
      lessonId: req.params.lessonId,
      score,
      totalQuestions,
      correctAnswers,
      answers,
      passed,
      timeSpent,
      completedAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/certificates", requireAuth, rateLimitMiddleware(10, 60000, "cert-create"), async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    const firstName = (req.user as any)?.claims?.first_name || "Student";
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const bodySchema = z.object({ courseId: z.string().min(1).max(200), courseName: z.string().min(1).max(500) });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { courseId, courseName } = parsed.data;
    const certificateNumber = `WBH-${new Date().getFullYear()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const verificationUrl = `${req.protocol}://${req.hostname}/verify/${certificateNumber}`;

    res.status(201).json({
      id: `cert-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      courseId,
      certificateNumber,
      studentName: firstName,
      courseTitle: courseName,
      completionDate: new Date().toISOString(),
      verificationUrl,
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/annotations/:chapterId", requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    res.json([]);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/annotations", requireAuth, rateLimitMiddleware(20, 60000, "annotation-create"), async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const bodySchema = z.object({ chapterId: z.string().min(1).max(200), type: z.string().min(1).max(50), position: z.any().optional(), selectedText: z.string().max(5000).optional(), noteContent: z.string().max(5000).optional(), color: z.string().max(50).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { chapterId, type, position, selectedText, noteContent, color } = parsed.data;

    const annotation = {
      id: `ann-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      chapterId,
      type,
      position,
      selectedText,
      noteContent,
      color,
      createdAt: new Date().toISOString(),
    };

    res.status(201).json(annotation);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.delete("/annotations/:annotationId", requireAuth, rateLimitMiddleware(20, 60000, "annotation-del"), async (req, res) => {
  try {
    res.json({ message: "Annotation deleted" });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/premium-combo/checkout", requireAuth, rateLimitMiddleware(10, 60000, "combo-checkout"), async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }
    
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    const userEmail = (req.user as any)?.claims?.email;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Premium Learning Combo",
              description: "The Laundromat Bible + All Premium Courses + Lifetime Access",
            images: ['https://washbizhub.com/washbizhub-logo-square.png'],
            },
            unit_amount: 29700,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${req.protocol}://${req.hostname}/dashboard?combo=success`,
      cancel_url: `${req.protocol}://${req.hostname}/pricing`,
      customer_email: userEmail,
      metadata: { userId, comboType: "all-access" },
    });

    res.json({ sessionId: session.id });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/premium-combo/status", requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    res.json({
      hasCombo: false,
      comboExpires: null,
      allCoursesUnlocked: false,
      bookAccess: false,
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/vault/checkout", rateLimitMiddleware(10, 60000, "vault-checkout"), async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json(
        createErrorResponse('PAYMENT_UNAVAILABLE', 'Payment processing is currently unavailable. Please try again later.')
      );
    }
    
    const validationResult = vaultCheckoutSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = validationResult.error.errors.map(e => e.message).join('; ');
      return res.status(400).json(
        createErrorResponse('VALIDATION_ERROR', errorMessage, validationResult.error.flatten())
      );
    }
    
    const { type, templateId } = validationResult.data;
    
    const userEmail = req.user?.claims?.email || req.user?.email || undefined;
    const userId = req.user?.claims?.sub || req.user?.sub || 'guest';
    const isGuest = userId === 'guest';
    
    let lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
    let productName = "";
    let productDescription = "";
    let successPath = "/vault?success=true";
    
    const templatePriceIds: Record<string, string | undefined> = {
      'due-diligence': process.env.STRIPE_PRICE_TEMPLATE_DUE_DILIGENCE,
      'grand-opening': process.env.STRIPE_PRICE_TEMPLATE_GRAND_OPENING,
      'employee-handbook': process.env.STRIPE_PRICE_TEMPLATE_EMPLOYEE_HANDBOOK,
      'wdf-manual': process.env.STRIPE_PRICE_TEMPLATE_WDF_MANUAL,
    };
    
    if (type === "bundle") {
      productName = "The Operator's Vault - Complete Bundle";
      productDescription = "All 20 premium laundromat templates ($5,917 value)";
      const bundlePriceId = process.env.STRIPE_PRICE_VAULT_BUNDLE;
      lineItems = bundlePriceId ? [
        { price: bundlePriceId, quantity: 1 }
      ] : [{
        price_data: {
          currency: "usd",
          product_data: { name: productName, description: productDescription },
          unit_amount: 99700,
        images: ['https://washbizhub.com/washbizhub-logo-square.png'],
        },
        quantity: 1,
      }];
      successPath = "/vault?success=bundle";
    } else {
      const template = vaultTemplates.find(t => t.id === templateId);
      if (!template) {
        return res.status(400).json(
          createErrorResponse('TEMPLATE_NOT_FOUND', 'Template not found')
        );
      }
      
      productName = template.name;
      productDescription = `Premium laundromat template from The Operator's Vault`;
      const templatePriceId = templatePriceIds[templateId!];
      lineItems = templatePriceId ? [
        { price: templatePriceId, quantity: 1 }
      ] : [{
        price_data: {
          currency: "usd",
          product_data: { name: productName, description: productDescription },
          unit_amount: template.price * 100,
        images: ['https://washbizhub.com/washbizhub-logo-square.png'],
        },
        quantity: 1,
      }];
      successPath = `/vault?success=${templateId}`;
    }
    
    const baseUrl = process.env.REPLIT_DEV_DOMAIN 
      ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
      : `${req.protocol}://${req.hostname}`;
    
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${baseUrl}${successPath}`,
      cancel_url: `${baseUrl}/vault`,
      customer_email: userEmail,
      metadata: { 
        userId, 
        isGuest: isGuest ? 'true' : 'false',
        type, 
        templateId: templateId || 'bundle',
        product: productName 
      },
    });

    res.json({ success: true, checkoutUrl: session.url });
  } catch (error: unknown) {
    console.error("Vault checkout error:", error);
    res.status(500).json(
      createErrorResponse('CHECKOUT_ERROR', 'An error occurred during checkout. Please try again.')
    );
  }
});

router.post("/cleanbi/checkout", rateLimitMiddleware(10, 60000, "cleanbi-checkout"), async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json(
        createErrorResponse('PAYMENT_UNAVAILABLE', 'Payment processing is currently unavailable. Please try again later.')
      );
    }
    
    const validationResult = cleanbiCheckoutSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = validationResult.error.errors.map(e => e.message).join('; ');
      return res.status(400).json(
        createErrorResponse('VALIDATION_ERROR', errorMessage, validationResult.error.flatten())
      );
    }
    
    const { address, tier } = validationResult.data;
    
    const tierConfig = REPORT_TIER_PRICING[tier];
    if (!tierConfig) {
      return res.status(400).json(
        createErrorResponse('INVALID_TIER', 'Invalid report tier selected.')
      );
    }
    
    // 2026-05 audit: STRIPE_PRICE_CLEANBI_{QUICK,STANDARD,PRO,ENTERPRISE}
    // env vars all point at INACTIVE Stripe prices (the old $29/$149/$349/
    // $599 tier ladder). The current product model is a single $49 "Full
    // CLEANBI Report" (see REPORT_TIER_PRICING above — all 4 tiers $4900).
    // Using inline price_data is correct here: prices match the in-code
    // truth, no env rotation required, and Stripe doesn't reject INACTIVE
    // price_ids. Leaving env names referenced via audit-stripe-products.ts
    // so the catalog audit keeps flagging them until they're formally
    // retired in Stripe.
    const userEmail = req.user?.claims?.email || req.user?.email || undefined;
    const userId = req.user?.claims?.sub || req.user?.sub || 'guest';
    const isGuest = userId === 'guest';

    const baseUrl = process.env.REPLIT_DEV_DOMAIN
      ? `https://${process.env.REPLIT_DEV_DOMAIN}`
      : `${req.protocol}://${req.hostname}`;

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [{
      price_data: {
        currency: "usd",
        product_data: {
          name: `CLEANBI ${tierConfig.name}`,
          description: `${tierConfig.description} for: ${address}`,
          images: ['https://washbizhub.com/washbizhub-logo-square.png'],
        },
        unit_amount: tierConfig.price,
      },
      quantity: 1,
    }];
    
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${baseUrl}/cleanbi-reports?success=true&tier=${tier}&address=${encodeURIComponent(address)}`,
      cancel_url: `${baseUrl}/cleanbi-reports`,
      customer_email: userEmail,
      metadata: { 
        userId,
        isGuest: isGuest ? 'true' : 'false',
        type: 'cleanbi-report',
        tier,
        address
      },
    });

    res.json({ success: true, checkoutUrl: session.url });
  } catch (error: unknown) {
    console.error("CLEANBI checkout error:", error);
    res.status(500).json(
      createErrorResponse('CHECKOUT_ERROR', 'An error occurred during checkout. Please try again.')
    );
  }
});

// 2026-05 CONSOLIDATION: standalone CLEANBI subscription checkout removed.
// Buyers now upgrade through the main Pro/Broker/Elite subscription, which
// automatically grants CLEANBI entitlement via getUserCLEANBITier(). The
// $49 one-time CLEANBI report path remains at POST /cleanbi/checkout above.
router.post("/cleanbi/subscribe", requireAuth, async (req, res) => {
  return res.status(410).json(
    createErrorResponse(
      'ENDPOINT_RETIRED',
      'Standalone CLEANBI subscriptions are no longer sold. Subscribe to Pro at /pricing for unlimited CLEANBI access plus the full owner toolkit.'
    )
  );
});

router.get("/cleanbi/quota", async (req, res) => {
  try {
    const { 
      getUserCLEANBITier, 
      checkCLEANBIQuota, 
      CLEANBI_PRICING_TIERS
    } = await import('../cleanbi-subscription-manager');
    
    let currentUser = await getCurrentUser(req).catch(() => null);
    
    if (!currentUser) {
      const sessionUserId = req.session?.userId;
      if (sessionUserId) {
        const user = await storage.getUser(sessionUserId);
        if (user) {
          currentUser = { userId: sessionUserId, user, isAdmin: user.isAdmin || false };
        }
      }
    }
    
    if (!currentUser) {
      // Policy: no free custom analysis — anonymous users must sign in and purchase.
      return res.json({
        tier: 'ANONYMOUS',
        tierName: 'Anonymous',
        isAuthenticated: false,
        requireAuth: true,
        quota: {
          allowed: false,
          remainingToday: 0,
          remainingMonth: 0,
          dailyLimit: 0,
          monthlyLimit: 0
        },
        features: {
          detailedBreakdown: false,
          competitorAnalysis: false,
          demographicData: false,
          pdfExport: false,
          savedReports: false,
          emailAlerts: false
        },
        upgradeUrl: '/cleanbi-explorer#paywall'
      });
    }
    
    const userTier = await getUserCLEANBITier(currentUser.userId);
    const quota = await checkCLEANBIQuota(currentUser.userId, userTier);
    const tierConfig = CLEANBI_PRICING_TIERS[userTier];
    const features = tierConfig.features as any;
    
    res.json({
      tier: userTier,
      tierName: tierConfig.name,
      requireAuth: true,
      quota: {
        allowed: quota.allowed,
        remainingToday: quota.remainingToday,
        remainingMonth: quota.remainingMonth,
        dailyLimit: quota.dailyLimit,
        monthlyLimit: quota.monthlyLimit
      },
      features: {
        detailedBreakdown: features.detailedBreakdown ?? false,
        competitorAnalysis: features.competitorAnalysis ?? false,
        demographicData: features.demographicData ?? false,
        pdfExport: features.pdfExport ?? false,
        savedReports: features.savedReports ?? false,
        emailAlerts: features.emailAlerts ?? false
      },
      upgradeUrl: userTier === 'FREE' ? '/pricing?upgrade=cleanbi-pro' : null
    });
  } catch (error: unknown) {
    console.error("CLEANBI quota check error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/user/usage", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const thisMonth = new Date();
    const firstDayOfMonth = new Date(thisMonth.getFullYear(), thisMonth.getMonth(), 1);
    
    const [monthlyCleanbi] = await db.select({ count: sql<number>`count(*)::int` })
      .from(cleanbiUsage)
      .where(and(
        eq(cleanbiUsage.userId, currentUser.userId),
        sql`${cleanbiUsage.createdAt} >= ${firstDayOfMonth.toISOString()}`
      ));

    res.json({
      cleanbiAnalyses: monthlyCleanbi?.count || 0,
      apiCalls: 0,
      savedReports: 0,
      period: "monthly",
      resetDate: new Date(thisMonth.getFullYear(), thisMonth.getMonth() + 1, 1).toISOString(),
    });
  } catch (error: unknown) {
    console.error("User usage error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/user/activity", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const recentAnalyses = await db.select({
      id: cleanbiUsage.id,
      address: cleanbiUsage.addressScored,
      reportType: cleanbiUsage.reportType,
      timestamp: cleanbiUsage.timestamp,
      createdAt: cleanbiUsage.createdAt,
    })
      .from(cleanbiUsage)
      .where(eq(cleanbiUsage.userId, currentUser.userId))
      .orderBy(desc(cleanbiUsage.createdAt))
      .limit(10);

    const thisMonth = new Date();
    const firstDayOfMonth = new Date(thisMonth.getFullYear(), thisMonth.getMonth(), 1);
    
    const [monthlyCount] = await db.select({ count: sql<number>`count(*)::int` })
      .from(cleanbiUsage)
      .where(and(
        eq(cleanbiUsage.userId, currentUser.userId),
        sql`${cleanbiUsage.createdAt} >= ${firstDayOfMonth.toISOString()}`
      ));

    const quotaResetDate = currentUser.user.cleanbiQuotaResetDate 
      ? new Date(currentUser.user.cleanbiQuotaResetDate)
      : new Date(thisMonth.getFullYear(), thisMonth.getMonth() + 1, 1);

    res.json({
      recentAnalyses: recentAnalyses.map(a => ({
        id: a.id,
        address: a.address || 'Unknown Address',
        reportType: a.reportType || 'basic',
        date: a.createdAt || a.timestamp,
      })),
      thisMonthCount: monthlyCount?.count || 0,
      quotaResetDate: quotaResetDate.toISOString(),
    });
  } catch (error: unknown) {
    console.error("User activity error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/cleanbi/enriched", requireAuth, rateLimitMiddleware(10, 60000, "cleanbi-enriched"), async (req, res) => {
  try {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      return res.status(429).json({ 
        error: "Rate limit exceeded. Try again in a minute.",
        code: 'RATE_LIMIT_EXCEEDED'
      });
    }

    // currentUser is available because requireAuth middleware already verified auth.
    const currentUser = await getCurrentUser(req).catch(() => null);

    const bodySchema = z.object({ address: z.string().min(1).max(500), financialInputs: z.any().optional(), leaseInputs: z.any().optional(), equipmentInputs: z.any().optional(), utilitiesInputs: z.any().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { address, financialInputs, leaseInputs, equipmentInputs, utilitiesInputs } = parsed.data;

    const { enrichCLEANBIData, getEnrichmentTierFromUser } = await import('../cleanbi-data-enrichment');
    const { calculateCLEANBIMasterScore, calculateQuickCLEANBIScore } = await import('../cleanbi-master-formulas');
    
    const tier = getEnrichmentTierFromUser(currentUser);
    
    
    const enrichedData = await enrichCLEANBIData(address, { tier });
    
    let scoreResult;
    if (financialInputs || leaseInputs || equipmentInputs || utilitiesInputs) {
      scoreResult = calculateCLEANBIMasterScore(
        enrichedData,
        financialInputs || {},
        leaseInputs || {},
        equipmentInputs || {},
        utilitiesInputs || {}
      );
    } else {
      const quickScore = calculateQuickCLEANBIScore(enrichedData);
      // Trust fix: in the location-only quick-score branch, financial/lease/equipment/utilities
      // are NOT measured — return null (not fake 0) so the admin UI cannot display
      // misleading "you scored 0" pills for factors that were never evaluated.
      scoreResult = {
        cleanbiScore: quickScore.score,
        grade: quickScore.grade,
        confidence: quickScore.confidence,
        subscores: {
          marketScore: enrichedData.marketScores.demographicPowerScore,
          financialScore: null,
          leaseScore: null,
          equipmentScore: null,
          utilitiesScore: null,
          growthScore: enrichedData.growthSignals?.growthScore ?? null
        },
        breakdown: {
          renterScore: enrichedData.marketScores.renterScore,
          incomeScore: enrichedData.marketScores.incomeScore,
          densityScore: enrichedData.marketScores.densityScore,
          competitionScore: enrichedData.marketScores.competitionScore
        },
        recommendations: [],
        calculators: {
          demographicPowerScore: enrichedData.marketScores.demographicPowerScore,
          laundryDemandIndex: enrichedData.demographics.laundryDemandIndex
        }
      };
    }

    // Trust signal: surface input completeness so consumers can show
    // "verified" vs "estimated" badges. Quick-score branch synthesizes a
    // completeness object indicating only market/demographic data is real.
    const inputCompleteness = (scoreResult as any).inputCompleteness || {
      financial: false,
      lease: false,
      equipment: false,
      utilities: false,
      operational: false,
      anyProvided: false,
      verifiedWeight: 0.25, // demographics + competition only (location-only quick score)
    };

    res.json({
      success: true,
      address: enrichedData.formattedAddress,
      coordinates: enrichedData.coordinates,
      addressType: enrichedData.addressType,
      
      score: scoreResult.cleanbiScore,
      grade: scoreResult.grade,
      confidence: scoreResult.confidence,
      inputCompleteness,
      scoreType: (scoreResult as any).inputCompleteness ? "full_17_factor" : "location_only",

      subscores: scoreResult.subscores,
      breakdown: scoreResult.breakdown,
      recommendations: scoreResult.recommendations || [],
      calculators: scoreResult.calculators,
      
      demographics: enrichedData.demographics,
      competition: enrichedData.competition,
      placeDetails: enrichedData.placeDetails,
      property: tier !== 'free' ? enrichedData.property : null,
      growthSignals: tier === 'pro' || tier === 'enterprise' ? enrichedData.growthSignals : null,
      insights: enrichedData.insights,
      
      dataQuality: enrichedData.dataQuality,
      tier
    });
  } catch (error: any) {
    console.error('Enriched CLEANBI error:', error);
    if (error?.code === 'GEOCODE_FAILED' || error?.name === 'GeocodeFailedError') {
      return res.status(422).json({
        error: "We couldn't locate that address. Please double-check the street, city, and state.",
        code: 'GEOCODE_FAILED',
      });
    }
    res.status(500).json({
      error: getErrorMessage(error) || "Failed to calculate enriched score",
      hint: "Verify the address is correct"
    });
  }
});

router.post("/badges", requireAuth, rateLimitMiddleware(20, 60000, "badge-create"), async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const bodySchema = z.object({ type: z.string().min(1).max(100), reason: z.string().max(500).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { type, reason } = parsed.data;

    const badge = {
      id: `badge-${Date.now()}`,
      userId,
      type,
      reason,
      awardedAt: new Date().toISOString(),
    };

    res.status(201).json(badge);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/badges", requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    res.json([]);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/learning-stats", requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any)?.claims?.sub || (req.user as any)?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    res.json({
      totalLessonsCompleted: 0,
      totalTimeSpent: 0,
      averageScore: 0,
      coursesEnrolled: 0,
      certificatesEarned: 0,
      currentStreak: 0,
      badges: [],
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/admin/index-all", requireAdmin, rateLimitMiddleware(5, 60000, "admin-index-all"), async (req, res) => {
  try {
    const sitemapPath = join(process.cwd(), "public", "sitemap.xml");
    const sitemapXml = readFileSync(sitemapPath, "utf-8");
    
    const result = await submitAllToGoogle(sitemapXml);
    
    res.json({
      success: true,
      engine: "Google",
      ...result,
    });
  } catch (error: unknown) {
    console.error("Google bulk indexing failed:", error);
    res.status(500).json({ 
      success: false,
      error: getErrorMessage(error) 
    });
  }
});

router.post("/admin/indexnow-all", requireAdmin, rateLimitMiddleware(5, 60000, "admin-indexnow"), async (req, res) => {
  try {
    const sitemapPath = join(process.cwd(), "public", "sitemap.xml");
    const sitemapXml = readFileSync(sitemapPath, "utf-8");
    
    const result = await submitAllViaIndexNow(sitemapXml);
    
    res.json({
      success: true,
      engines: ["Bing", "Yahoo", "Yandex", "DuckDuckGo"],
      ...result,
    });
  } catch (error: unknown) {
    console.error("IndexNow bulk submission failed:", error);
    res.status(500).json({ 
      success: false,
      error: getErrorMessage(error) 
    });
  }
});

router.get("/admin/indexing-log", requireAdmin, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 100;
    const log = getIndexingLog(limit);
    
    res.json({
      success: true,
      count: log.length,
      entries: log,
    });
  } catch (error: unknown) {
    console.error("Failed to get indexing log:", error);
    res.status(500).json({ 
      success: false,
      error: getErrorMessage(error) 
    });
  }
});

router.get("/admin/link-health", requireAdmin, async (req, res) => {
  try {
    const { getLinkHealthReport, runLinkGuardian } = await import('../link-guardian');
    const report = await getLinkHealthReport();
    res.json({ success: true, report, timestamp: new Date().toISOString() });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ success: false, error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/admin/link-fix", requireAdmin, rateLimitMiddleware(5, 60000, "admin-link-fix"), async (req, res) => {
  try {
    const { runLinkGuardian, getLinkHealthReport } = await import('../link-guardian');
    const result = await runLinkGuardian();
    const report = await getLinkHealthReport();
    res.json({ success: true, result, report, timestamp: new Date().toISOString() });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ success: false, error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/admin/indexing-health", requireAdmin, async (req, res) => {
  try {
    const health = getIndexingHealth();
    
    res.json({
      success: true,
      health: {
        ...health,
        lastBackfillTime: health.lastBackfillTime?.toISOString() || null,
        lastQueueProcessTime: health.lastQueueProcessTime?.toISOString() || null,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error("Failed to get indexing health:", error);
    res.status(500).json({ 
      success: false,
      error: getErrorMessage(error) 
    });
  }
});

router.post("/admin/indexing-backfill", requireAdmin, rateLimitMiddleware(5, 60000, "admin-backfill"), async (req, res) => {
  try {
    const result = await triggerImmediateBackfill();
    
    res.json(result);
  } catch (error: unknown) {
    console.error("Failed to trigger backfill:", error);
    res.status(500).json({ 
      success: false,
      error: getErrorMessage(error) 
    });
  }
});

router.post("/admin/index-state-articles", requireAdmin, rateLimitMiddleware(5, 60000, "admin-state-idx"), async (req, res) => {
  try {
    const { indexAllStateArticles } = await import('../auto-index-trigger');
    const result = await indexAllStateArticles();
    
    res.json({
      success: true,
      message: `Indexed ${result.total} state articles`,
      ...result,
    });
  } catch (error: unknown) {
    console.error("Failed to index state articles:", error);
    res.status(500).json({ 
      success: false,
      error: getErrorMessage(error) 
    });
  }
});

router.post("/admin/index-all-engines", requireAdmin, rateLimitMiddleware(5, 60000, "admin-idx-engines"), async (req, res) => {
  try {
    
    const baseUrl = "https://washbizhub.com";
    
    const staticPages = [
      "/", "/pricing", "/about", "/contact", "/consultation",
      "/cleanbi-explorer", "/service-guy-ai",
      "/buy-laundromat", "/list-your-laundromat", "/brokers",
      "/calculator", "/roi-calculator", "/valuation-calculator",
      "/sba-readiness", "/business-plan-generator", "/equipment-matcher",
      "/startup-funding", "/acquisitions-funding", "/real-estate-financing",
      "/equipment-financing", "/funding-matcher", "/gokapital",
      "/parts", "/repair-guide", "/error-codes",
      "/locator", "/directory-listing", "/vendors",
      "/blog", "/learning", "/courses", "/products",
      "/website-templates", "/facebook-group", "/atm-services"
    ];
    
    const errorCodes = await db.select({ slug: diagnosticCodes.slug })
      .from(diagnosticCodes)
      .limit(2500);
    
    const blogs = await db.select({ slug: blogPosts.slug })
      .from(blogPosts)
      .limit(500);
    
    const listingsData = await db.select({ id: listings.id })
      .from(listings)
      .limit(500);
    
    const allUrls: string[] = [];
    
    staticPages.forEach(page => allUrls.push(`${baseUrl}${page}`));
    
    errorCodes.forEach(code => {
      if (code.slug) allUrls.push(`${baseUrl}/error-codes/${code.slug}`);
    });
    
    blogs.forEach(post => {
      if (post.slug) allUrls.push(`${baseUrl}/blog/${post.slug}`);
    });
    
    listingsData.forEach(listing => {
      if (listing.id) allUrls.push(`${baseUrl}/buy-laundromat/${listing.id}`);
    });
    
    
    await submitToIndexNow(allUrls.slice(0, 10000));
    
    const googleResults = { success: 0, failed: 0, skipped: 0, errors: [] as string[] };
    
    const priorityUrls = allUrls.slice(0, 200);
    
    for (let i = 0; i < priorityUrls.length; i++) {
      try {
        const result = await submitToGoogle(priorityUrls[i]);
        if (result.success) {
          googleResults.success++;
        } else {
          googleResults.failed++;
          if (googleResults.errors.length < 10) {
            googleResults.errors.push(`${priorityUrls[i]}: ${result.message}`);
          }
        }
        if (i < priorityUrls.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      } catch (err: unknown) {
        googleResults.failed++;
      }
    }
    
    
    res.json({
      success: true,
      message: `Submitted ${allUrls.length} URLs to all search engines`,
      totalUrls: allUrls.length,
      breakdown: {
        staticPages: staticPages.length,
        errorCodes: errorCodes.length,
        blogPosts: blogs.length,
        listings: listingsData.length,
      },
      google: {
        submitted: priorityUrls.length,
        success: googleResults.success,
        failed: googleResults.failed,
        note: "Google API has daily rate limits (~200/day)",
        errors: googleResults.errors,
      },
      indexNow: {
        submitted: allUrls.length,
        engines: ["Bing", "Yandex", "DuckDuckGo", "IndexNow API"],
      },
    });
  } catch (error: unknown) {
    console.error("Mass indexing failed:", error);
    res.status(500).json({ 
      success: false,
      error: getErrorMessage(error) 
    });
  }
});

router.post("/admin/manual-index-priority", requireAdmin, rateLimitMiddleware(5, 60000, "admin-idx-priority"), async (req, res) => {
  try {
    const baseUrl = 'https://washbizhub.com';
    
    const priorityPages = [
      `${baseUrl}/`,
      `${baseUrl}/marketplace`,
      `${baseUrl}/calculators`,
      `${baseUrl}/industry-benchmarks`,
      `${baseUrl}/cleanbi-explorer`,
      `${baseUrl}/funding`,
      `${baseUrl}/pricing`,
    ];
    
    
    await submitToIndexNow(priorityPages);
    
    res.json({
      success: true,
      mode: 'manual',
      message: `Submitted ${priorityPages.length} high-value pages to IndexNow`,
      pages: priorityPages.map(url => url.replace(baseUrl, '')),
      engines: ['Bing', 'Yandex', 'DuckDuckGo', 'IndexNow API'],
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error("Manual priority indexing failed:", error);
    res.status(500).json({ 
      success: false,
      error: getErrorMessage(error) 
    });
  }
});

router.post("/admin/trigger-indexnow", requireAdmin, rateLimitMiddleware(5, 60000, "admin-trigger-idx"), async (req, res) => {
  try {
    const bodySchema = z.object({ errorCodes: z.array(z.string()).optional(), blogSlugs: z.array(z.string()).optional(), listingIds: z.array(z.string()).optional(), customUrls: z.array(z.string()).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, error: parsed.error.issues[0]?.message || "Invalid request" });
    const { errorCodes: errorCodeSlugs, blogSlugs, listingIds, customUrls } = parsed.data;
    
    const hasContent = 
      (errorCodeSlugs?.length) || 
      (blogSlugs?.length) || 
      (listingIds?.length) || 
      (customUrls?.length);
    
    if (!hasContent) {
      return res.status(400).json({
        success: false,
        error: "At least one content type is required: errorCodes, blogSlugs, listingIds, or customUrls"
      });
    }
    
    
    const result = await submitContentToIndexNow({
      errorCodes: errorCodeSlugs || [],
      blogSlugs: blogSlugs || [],
      listingIds: listingIds || [],
      customUrls: customUrls || [],
    });
    
    res.json({
      success: true,
      message: `Submitted ${result.totalSubmitted} URLs to IndexNow`,
      key: INDEXNOW_KEY,
      endpoints: ['api.indexnow.org', 'www.bing.com', 'yandex.com'],
      ...result,
    });
  } catch (error: unknown) {
    console.error("IndexNow trigger failed:", error);
    res.status(500).json({ 
      success: false,
      error: getErrorMessage(error) 
    });
  }
});

export default router;
