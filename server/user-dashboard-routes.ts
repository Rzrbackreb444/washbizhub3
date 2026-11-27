/**
 * User Dashboard Routes
 * Connects saved searches, favorites, calculators, reports, and activity
 */

import { Router, Request, Response } from "express";
import { db } from "./db";
import { 
  savedSearches, favoriteListings, buyerListingHistory, activityEvents,
  listings, users, userConnections
} from "@shared/schema";
import { eq, desc, and, sql, count } from "drizzle-orm";
import { requireAuth as isAuthenticated } from "./services/unified-auth";

const router = Router();

// Get user dashboard overview with stats
router.get("/overview", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get counts for dashboard stats
    const [searchCount, favoriteCount, historyCount, connectionCount] = await Promise.all([
      db.select({ count: count() }).from(savedSearches).where(eq(savedSearches.userId, userId)),
      db.select({ count: count() }).from(favoriteListings).where(eq(favoriteListings.userId, userId)),
      db.select({ count: count() }).from(buyerListingHistory).where(eq(buyerListingHistory.userId, userId)),
      db.select({ count: count() }).from(userConnections).where(eq(userConnections.followerId, userId)),
    ]);

    // Get recent activity
    const recentActivity = await db
      .select()
      .from(activityEvents)
      .where(eq(activityEvents.userId, userId))
      .orderBy(desc(activityEvents.createdAt))
      .limit(10);

    // Get saved searches with match counts
    const userSavedSearches = await db
      .select()
      .from(savedSearches)
      .where(eq(savedSearches.userId, userId))
      .orderBy(desc(savedSearches.updatedAt))
      .limit(5);

    // Get favorite listings
    const userFavorites = await db
      .select({
        favorite: favoriteListings,
        listing: listings,
      })
      .from(favoriteListings)
      .leftJoin(listings, eq(favoriteListings.listingId, listings.id))
      .where(eq(favoriteListings.userId, userId))
      .orderBy(desc(favoriteListings.createdAt))
      .limit(5);

    // Get viewing history
    const viewingHistory = await db
      .select({
        history: buyerListingHistory,
        listing: listings,
      })
      .from(buyerListingHistory)
      .leftJoin(listings, eq(buyerListingHistory.listingId, listings.id))
      .where(eq(buyerListingHistory.userId, userId))
      .orderBy(desc(buyerListingHistory.lastViewedAt))
      .limit(5);

    res.json({
      stats: {
        savedSearches: searchCount[0]?.count || 0,
        favorites: favoriteCount[0]?.count || 0,
        listingsViewed: historyCount[0]?.count || 0,
        connections: connectionCount[0]?.count || 0,
      },
      recentActivity,
      savedSearches: userSavedSearches,
      favorites: userFavorites.map(f => ({
        ...f.favorite,
        listing: f.listing,
      })),
      viewingHistory: viewingHistory.map(h => ({
        ...h.history,
        listing: h.listing,
      })),
    });
  } catch (error: any) {
    console.error("Dashboard overview error:", error);
    res.status(500).json({ error: "Failed to fetch dashboard data" });
  }
});

// Get user dashboard metrics for charts
router.get("/metrics", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Generate monthly activity data based on actual events
    const now = new Date();
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    // Get activity counts by month for the last 6 months
    const activityByMonth = await db
      .select({
        month: sql<number>`EXTRACT(MONTH FROM ${activityEvents.createdAt})`,
        count: count(),
      })
      .from(activityEvents)
      .where(
        and(
          eq(activityEvents.userId, userId),
          sql`${activityEvents.createdAt} > NOW() - INTERVAL '6 months'`
        )
      )
      .groupBy(sql`EXTRACT(MONTH FROM ${activityEvents.createdAt})`);

    // Get listing views by month
    const viewsByMonth = await db
      .select({
        month: sql<number>`EXTRACT(MONTH FROM ${buyerListingHistory.lastViewedAt})`,
        count: count(),
      })
      .from(buyerListingHistory)
      .where(
        and(
          eq(buyerListingHistory.userId, userId),
          sql`${buyerListingHistory.lastViewedAt} > NOW() - INTERVAL '6 months'`
        )
      )
      .groupBy(sql`EXTRACT(MONTH FROM ${buyerListingHistory.lastViewedAt})`);

    // Build monthly data for the last 6 months
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthNum = date.getMonth() + 1;
      const activityCount = activityByMonth.find(a => Number(a.month) === monthNum)?.count || 0;
      const viewCount = viewsByMonth.find(v => Number(v.month) === monthNum)?.count || 0;
      
      monthlyData.push({
        name: months[date.getMonth()],
        activity: Number(activityCount),
        views: Number(viewCount),
      });
    }

    // Get engagement breakdown by event type
    const engagementByType = await db
      .select({
        eventType: activityEvents.eventType,
        count: count(),
      })
      .from(activityEvents)
      .where(eq(activityEvents.userId, userId))
      .groupBy(activityEvents.eventType);

    const engagementColors: Record<string, string> = {
      saved_search: "#3B82F6",
      favorite_listing: "#F43F5E",
      follow: "#22C55E",
      listing_view: "#8B5CF6",
      cleanbi_analysis: "#06B6D4",
      calculator_used: "#F59E0B",
    };

    const engagementData = engagementByType.map(e => ({
      name: formatEventTypeLabel(e.eventType || "other"),
      value: Number(e.count),
      fill: engagementColors[e.eventType || "other"] || "#94A3B8",
    }));

    // If no engagement data, provide defaults
    if (engagementData.length === 0) {
      engagementData.push(
        { name: "Listings Viewed", value: 0, fill: "#3B82F6" },
        { name: "Favorites", value: 0, fill: "#F43F5E" },
        { name: "Searches", value: 0, fill: "#8B5CF6" }
      );
    }

    res.json({
      monthlyData,
      engagementData,
    });
  } catch (error: any) {
    console.error("Dashboard metrics error:", error);
    res.status(500).json({ error: "Failed to fetch metrics" });
  }
});

function formatEventTypeLabel(eventType: string): string {
  const labels: Record<string, string> = {
    saved_search: "Searches Saved",
    favorite_listing: "Favorites",
    follow: "Connections",
    listing_view: "Listings Viewed",
    cleanbi_analysis: "CLEANBI Analyses",
    calculator_used: "Calculators Used",
  };
  return labels[eventType] || eventType.replace(/_/g, " ");
}

// Get user's saved searches
router.get("/saved-searches", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const searches = await db
      .select()
      .from(savedSearches)
      .where(eq(savedSearches.userId, userId))
      .orderBy(desc(savedSearches.updatedAt));

    res.json(searches);
  } catch (error: any) {
    console.error("Saved searches error:", error);
    res.status(500).json({ error: "Failed to fetch saved searches" });
  }
});

// Save a new search
router.post("/saved-searches", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { name, filters, alertFrequency = "daily" } = req.body;

    const [search] = await db
      .insert(savedSearches)
      .values({
        userId,
        name,
        filters,
        alertFrequency,
      })
      .returning();

    // Log activity
    await db.insert(activityEvents).values({
      userId,
      eventType: "saved_search",
      entityType: "search",
      entityId: search.id,
      metadata: { name },
    });

    res.json(search);
  } catch (error: any) {
    console.error("Save search error:", error);
    res.status(500).json({ error: "Failed to save search" });
  }
});

// Delete a saved search
router.delete("/saved-searches/:id", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;

    await db
      .delete(savedSearches)
      .where(and(eq(savedSearches.id, id), eq(savedSearches.userId, userId)));

    res.json({ success: true });
  } catch (error: any) {
    console.error("Delete search error:", error);
    res.status(500).json({ error: "Failed to delete search" });
  }
});

// Get user's favorites
router.get("/favorites", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const favorites = await db
      .select({
        favorite: favoriteListings,
        listing: listings,
      })
      .from(favoriteListings)
      .leftJoin(listings, eq(favoriteListings.listingId, listings.id))
      .where(eq(favoriteListings.userId, userId))
      .orderBy(desc(favoriteListings.createdAt));

    res.json(favorites.map(f => ({
      ...f.favorite,
      listing: f.listing,
    })));
  } catch (error: any) {
    console.error("Favorites error:", error);
    res.status(500).json({ error: "Failed to fetch favorites" });
  }
});

// Add to favorites
router.post("/favorites", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { listingId, notes } = req.body;

    const [favorite] = await db
      .insert(favoriteListings)
      .values({
        userId,
        listingId,
        notes,
      })
      .onConflictDoNothing()
      .returning();

    // Log activity
    await db.insert(activityEvents).values({
      userId,
      eventType: "favorite_listing",
      entityType: "listing",
      entityId: listingId,
    });

    res.json(favorite);
  } catch (error: any) {
    console.error("Add favorite error:", error);
    res.status(500).json({ error: "Failed to add favorite" });
  }
});

// Remove from favorites
router.delete("/favorites/:listingId", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { listingId } = req.params;

    await db
      .delete(favoriteListings)
      .where(and(eq(favoriteListings.listingId, listingId), eq(favoriteListings.userId, userId)));

    res.json({ success: true });
  } catch (error: any) {
    console.error("Remove favorite error:", error);
    res.status(500).json({ error: "Failed to remove favorite" });
  }
});

// Track listing view
router.post("/history", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { listingId } = req.body;

    // Upsert view history
    await db
      .insert(buyerListingHistory)
      .values({
        userId,
        listingId,
      })
      .onConflictDoUpdate({
        target: [buyerListingHistory.userId, buyerListingHistory.listingId],
        set: {
          viewCount: sql`${buyerListingHistory.viewCount} + 1`,
          lastViewedAt: new Date(),
        },
      });

    res.json({ success: true });
  } catch (error: any) {
    console.error("Track view error:", error);
    res.status(500).json({ error: "Failed to track view" });
  }
});

// Get viewing history
router.get("/history", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const history = await db
      .select({
        history: buyerListingHistory,
        listing: listings,
      })
      .from(buyerListingHistory)
      .leftJoin(listings, eq(buyerListingHistory.listingId, listings.id))
      .where(eq(buyerListingHistory.userId, userId))
      .orderBy(desc(buyerListingHistory.lastViewedAt))
      .limit(20);

    res.json(history.map(h => ({
      ...h.history,
      listing: h.listing,
    })));
  } catch (error: any) {
    console.error("History error:", error);
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

// Get activity feed
router.get("/activity", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const activity = await db
      .select()
      .from(activityEvents)
      .where(eq(activityEvents.userId, userId))
      .orderBy(desc(activityEvents.createdAt))
      .limit(50);

    res.json(activity);
  } catch (error: any) {
    console.error("Activity error:", error);
    res.status(500).json({ error: "Failed to fetch activity" });
  }
});

// Get user connections (following)
router.get("/connections", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const connections = await db
      .select({
        connection: userConnections,
        user: users,
      })
      .from(userConnections)
      .leftJoin(users, eq(userConnections.followingId, users.id))
      .where(eq(userConnections.followerId, userId))
      .orderBy(desc(userConnections.createdAt));

    res.json(connections.map(c => ({
      ...c.connection,
      user: c.user,
    })));
  } catch (error: any) {
    console.error("Connections error:", error);
    res.status(500).json({ error: "Failed to fetch connections" });
  }
});

// Follow a user
router.post("/connections/follow", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { targetUserId } = req.body;

    if (userId === targetUserId) {
      return res.status(400).json({ error: "Cannot follow yourself" });
    }

    const [connection] = await db
      .insert(userConnections)
      .values({
        followerId: userId,
        followingId: targetUserId,
      })
      .onConflictDoNothing()
      .returning();

    // Log activity
    await db.insert(activityEvents).values({
      userId,
      eventType: "follow",
      entityType: "user",
      entityId: targetUserId,
    });

    res.json(connection);
  } catch (error: any) {
    console.error("Follow error:", error);
    res.status(500).json({ error: "Failed to follow user" });
  }
});

// Unfollow a user
router.delete("/connections/unfollow/:targetUserId", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { targetUserId } = req.params;

    await db
      .delete(userConnections)
      .where(and(
        eq(userConnections.followerId, userId),
        eq(userConnections.followingId, targetUserId)
      ));

    res.json({ success: true });
  } catch (error: any) {
    console.error("Unfollow error:", error);
    res.status(500).json({ error: "Failed to unfollow user" });
  }
});

// Get engagement metrics for charts
router.get("/metrics", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get activity by day for the last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const dailyActivity = await db
      .select({
        date: sql<string>`DATE(${activityEvents.createdAt})`,
        count: count(),
      })
      .from(activityEvents)
      .where(and(
        eq(activityEvents.userId, userId),
        sql`${activityEvents.createdAt} >= ${sevenDaysAgo}`
      ))
      .groupBy(sql`DATE(${activityEvents.createdAt})`)
      .orderBy(sql`DATE(${activityEvents.createdAt})`);

    // Get activity by type
    const activityByType = await db
      .select({
        type: activityEvents.eventType,
        count: count(),
      })
      .from(activityEvents)
      .where(eq(activityEvents.userId, userId))
      .groupBy(activityEvents.eventType);

    res.json({
      dailyActivity,
      activityByType,
    });
  } catch (error: any) {
    console.error("Metrics error:", error);
    res.status(500).json({ error: "Failed to fetch metrics" });
  }
});

// Get notifications for header bell
router.get("/notifications", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get recent activity as notifications
    const recentActivity = await db
      .select()
      .from(activityEvents)
      .where(eq(activityEvents.userId, userId))
      .orderBy(desc(activityEvents.createdAt))
      .limit(10);

    // Format as notifications
    const items = recentActivity.map(activity => ({
      id: activity.id,
      type: activity.eventType || 'activity',
      title: formatEventTitle(activity.eventType),
      message: activity.entityType ? `Activity on ${activity.entityType}` : 'Platform activity',
      createdAt: activity.createdAt,
      read: true, // Mark all as read for now - can track with separate table later
    }));

    // Count unread (for now, show 0 - can implement read tracking later)
    const unreadCount = 0;

    res.json({
      unreadCount,
      items,
    });
  } catch (error: any) {
    console.error("Notifications error:", error);
    res.status(500).json({ error: "Failed to fetch notifications" });
  }
});

// Get saved counts for header quick access
router.get("/saved-counts", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get counts for all saved item types
    const [searchCount, favoriteCount] = await Promise.all([
      db.select({ count: count() }).from(savedSearches).where(eq(savedSearches.userId, userId)),
      db.select({ count: count() }).from(favoriteListings).where(eq(favoriteListings.userId, userId)),
    ]);

    res.json({
      savedSearches: searchCount[0]?.count || 0,
      savedCalculators: 0, // Will connect when calculator saving is implemented
      favoriteListings: favoriteCount[0]?.count || 0,
      savedTemplates: 0, // Will connect when template saving is implemented
    });
  } catch (error: any) {
    console.error("Saved counts error:", error);
    res.status(500).json({ error: "Failed to fetch saved counts" });
  }
});

// Helper function to format event titles
function formatEventTitle(eventType: string | null): string {
  if (!eventType) return 'Activity';
  const titles: Record<string, string> = {
    saved_search: 'Search Saved',
    favorite_listing: 'Listing Favorited',
    follow: 'New Follow',
    listing_created: 'Listing Created',
    cleanbi_analysis: 'CLEANBI Analysis',
    profile_view: 'Profile Viewed',
    message_sent: 'Message Sent',
    report_generated: 'Report Generated',
  };
  return titles[eventType] || eventType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

export default router;
