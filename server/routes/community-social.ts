import { getErrorMessage } from "../utils/errors";
import { Router } from "express";
import { db } from "../db";
import { z } from "zod";
import {
  notifications,
  notificationPreferences,
  conversations,
  conversationParticipants,
  directMessages,
  memberProfiles,
  userConnections,
  activityEvents,
  users,
  insertForumCategorySchema,
  insertForumTopicSchema,
  insertForumReplySchema,
  insertForumVoteSchema,
} from "@shared/schema";
import { eq, and, desc, sql, isNull, inArray, ilike, or } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../services/unified-auth";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { storage } from "../storage";
import { ObjectStorageService } from "../objectStorage";
import { registerPendingUpload, validateAndConsumePendingUpload } from "../uploadTokenStore";

const router = Router();

async function getCurrentUser(req: any): Promise<{ userId: string; user: any; isAdmin: boolean } | null> {
  if (!req.user) return null;
  const userSub = (req.user as any)?.claims?.sub || req.user?.sub;
  if (!userSub) return null;
  const userId = req.user?.sub || (req.user as any)?.claims?.sub;
  const user = await storage.getUser(userId);
  if (!user) return null;
  return { userId, user, isAdmin: user.isAdmin || false };
}

// ==================== NOTIFICATION SYSTEM ====================

// GET /api/notifications - Get user's notifications
router.get("/notifications", async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const { limit = "20", offset = "0", unreadOnly = "false" } = req.query;
    const userId = (req.user as any).id;
    
    let query = db.select().from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(parseInt(limit as string))
      .offset(parseInt(offset as string));

    if (unreadOnly === "true") {
      query = db.select().from(notifications)
        .where(and(eq(notifications.userId, userId), eq(notifications.read, false)))
        .orderBy(desc(notifications.createdAt))
        .limit(parseInt(limit as string))
        .offset(parseInt(offset as string));
    }

    const result = await query;
    
    const unreadCount = await db.select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.read, false)));

    res.json({
      notifications: result,
      unreadCount: Number(unreadCount[0]?.count || 0)
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// PUT /api/notifications/:id/read - Mark notification as read
router.put("/notifications/:id/read", rateLimitMiddleware(30, 60000, "notif-read"), async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const result = await db.update(notifications)
      .set({ read: true, readAt: new Date() })
      .where(and(eq(notifications.id, req.params.id), eq(notifications.userId, userId)))
      .returning();
    
    if (!result[0]) {
      return res.status(404).json({ error: "Notification not found" });
    }
    res.json(result[0]);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// PUT /api/notifications/mark-all-read - Mark all notifications as read
router.put("/notifications/mark-all-read", rateLimitMiddleware(10, 60000, "notif-all-read"), async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    await db.update(notifications)
      .set({ read: true, readAt: new Date() })
      .where(and(eq(notifications.userId, userId), eq(notifications.read, false)));
    
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// DELETE /api/notifications/:id - Delete notification
router.delete("/notifications/:id", rateLimitMiddleware(30, 60000, "notif-del"), async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const result = await db.delete(notifications)
      .where(and(eq(notifications.id, req.params.id), eq(notifications.userId, userId)))
      .returning();
    
    if (!result[0]) {
      return res.status(404).json({ error: "Notification not found" });
    }
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// GET /api/notification-preferences - Get user's notification preferences
router.get("/notification-preferences", async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const result = await db.select().from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId));
    
    if (!result[0]) {
      return res.json({
        emailEnabled: true,
        smsEnabled: false,
        pushEnabled: true,
        phoneNumber: null,
        phoneVerified: false,
        equipmentAlerts: true,
        dealAlerts: true,
        marketUpdates: true,
        reportDelivery: true
      });
    }
    res.json(result[0]);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// PUT /api/notification-preferences - Update notification preferences
router.put("/notification-preferences", rateLimitMiddleware(20, 60000, "notif-prefs"), async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const data = req.body;
    
    const existing = await db.select().from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId));
    
    if (existing[0]) {
      const result = await db.update(notificationPreferences)
        .set({
          emailEnabled: data.emailEnabled,
          smsEnabled: data.smsEnabled,
          pushEnabled: data.pushEnabled,
          phoneNumber: data.phoneNumber,
          equipmentAlerts: data.equipmentAlerts,
          dealAlerts: data.dealAlerts,
          marketUpdates: data.marketUpdates,
          reportDelivery: data.reportDelivery,
          updatedAt: new Date()
        })
        .where(eq(notificationPreferences.userId, userId))
        .returning();
      res.json(result[0]);
    } else {
      const result = await db.insert(notificationPreferences).values({
        userId,
        emailEnabled: data.emailEnabled ?? true,
        smsEnabled: data.smsEnabled ?? false,
        pushEnabled: data.pushEnabled ?? true,
        phoneNumber: data.phoneNumber ?? null,
        equipmentAlerts: data.equipmentAlerts ?? true,
        dealAlerts: data.dealAlerts ?? true,
        marketUpdates: data.marketUpdates ?? true,
        reportDelivery: data.reportDelivery ?? true
      }).returning();
      res.json(result[0]);
    }
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ==================== DIRECT MESSAGING SYSTEM ====================

// GET /api/conversations - Get user's conversations with last message preview
router.get("/conversations", async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    const userConversations = await db
      .select({
        conversationId: conversationParticipants.conversationId,
        lastReadAt: conversationParticipants.lastReadAt,
      })
      .from(conversationParticipants)
      .where(eq(conversationParticipants.userId, userId));

    if (userConversations.length === 0) {
      return res.json({ conversations: [], total: 0 });
    }

    const conversationIds = userConversations.map(c => c.conversationId);

    const conversationsData = await db
      .select()
      .from(conversations)
      .where(inArray(conversations.id, conversationIds))
      .orderBy(desc(conversations.lastMessageAt))
      .limit(limit)
      .offset(offset);

    const convIds = conversationsData.map(c => c.id);

    const lastMessagesRaw = convIds.length > 0
      ? await db.execute(sql`
          SELECT DISTINCT ON (dm."conversation_id")
            dm."id", dm."conversation_id", dm."content", dm."sender_id",
            dm."created_at", dm."message_type",
            u."id" AS "sender_user_id", u."first_name" AS "sender_first_name",
            u."last_name" AS "sender_last_name", u."profile_image_url" AS "sender_profile_image_url"
          FROM ${directMessages} dm
          INNER JOIN ${users} u ON u."id" = dm."sender_id"
          WHERE dm."conversation_id" IN ${sql`(${sql.join(convIds.map(id => sql`${id}`), sql`, `)})`}
            AND dm."deleted_at" IS NULL
          ORDER BY dm."conversation_id", dm."created_at" DESC
        `)
      : { rows: [] };

    const lastMessagesByConv = new Map<string, any>();
    for (const row of (lastMessagesRaw as any).rows || []) {
      lastMessagesByConv.set(row.conversation_id, {
        id: row.id,
        content: row.content,
        senderId: row.sender_id,
        createdAt: row.created_at,
        messageType: row.message_type,
        sender: {
          id: row.sender_user_id,
          firstName: row.sender_first_name,
          lastName: row.sender_last_name,
          profileImageUrl: row.sender_profile_image_url,
        },
      });
    }

    const lastReadByConv = new Map<string, Date | null>();
    for (const uc of userConversations) {
      lastReadByConv.set(uc.conversationId, uc.lastReadAt);
    }

    const unreadCountsRaw = convIds.length > 0
      ? await db
          .select({
            conversationId: directMessages.conversationId,
            count: sql<number>`count(*)::int`,
          })
          .from(directMessages)
          .where(and(
            inArray(directMessages.conversationId, convIds),
            sql`${directMessages.senderId} != ${userId}`,
            isNull(directMessages.deletedAt)
          ))
          .groupBy(directMessages.conversationId)
      : [];

    const totalUnreadByConv = new Map<string, number>();
    for (const row of unreadCountsRaw) {
      totalUnreadByConv.set(row.conversationId, row.count);
    }

    const unreadSinceReadRaw = convIds.length > 0
      ? await db.execute(sql`
          SELECT dm."conversation_id", count(*)::int AS "count"
          FROM ${directMessages} dm
          INNER JOIN ${conversationParticipants} cp
            ON cp."conversation_id" = dm."conversation_id"
            AND cp."user_id" = ${userId}
            AND cp."last_read_at" IS NOT NULL
          WHERE dm."conversation_id" IN ${sql`(${sql.join(convIds.map(id => sql`${id}`), sql`, `)})`}
            AND dm."deleted_at" IS NULL
            AND dm."sender_id" != ${userId}
            AND dm."created_at" > cp."last_read_at"
          GROUP BY dm."conversation_id"
        `)
      : { rows: [] };

    const unreadSinceByConv = new Map<string, number>();
    for (const row of (unreadSinceReadRaw as any).rows || []) {
      unreadSinceByConv.set(row.conversation_id, row.count);
    }

    const allParticipants = convIds.length > 0
      ? await db
          .select({
            conversationId: conversationParticipants.conversationId,
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            profileImageUrl: users.profileImageUrl,
          })
          .from(conversationParticipants)
          .innerJoin(users, eq(users.id, conversationParticipants.userId))
          .where(and(
            inArray(conversationParticipants.conversationId, convIds),
            sql`${conversationParticipants.userId} != ${userId}`
          ))
      : [];

    const participantsByConv = new Map<string, any[]>();
    for (const p of allParticipants) {
      const list = participantsByConv.get(p.conversationId) || [];
      list.push({ id: p.id, firstName: p.firstName, lastName: p.lastName, profileImageUrl: p.profileImageUrl });
      participantsByConv.set(p.conversationId, list);
    }

    const conversationsWithDetails = conversationsData.map((conv) => {
      const lastReadAt = lastReadByConv.get(conv.id);
      let unreadCount: number;
      if (lastReadAt) {
        unreadCount = unreadSinceByConv.get(conv.id) || 0;
      } else {
        unreadCount = totalUnreadByConv.get(conv.id) || 0;
      }

      return {
        ...conv,
        lastMessage: lastMessagesByConv.get(conv.id) || null,
        unreadCount,
        participants: participantsByConv.get(conv.id) || [],
      };
    });

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(conversationParticipants)
      .where(eq(conversationParticipants.userId, userId));

    res.json({ conversations: conversationsWithDetails, total });
  } catch (error: unknown) {
    console.error("Error fetching conversations:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// POST /api/conversations - Start new conversation (find or create)
router.post("/conversations", rateLimitMiddleware(20, 60000, "conv-create"), async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const convSchema = z.object({ participantIds: z.array(z.string()).min(1, "participantIds is required"), title: z.string().max(500).optional(), type: z.string().max(50).default("direct") });
    const cvp = convSchema.safeParse(req.body);
    if (!cvp.success) return res.status(400).json({ error: cvp.error.issues[0]?.message || "Invalid input" });
    const { participantIds, title, type } = cvp.data;

    if (type === "direct" && participantIds.length === 1) {
      const targetUserId = participantIds[0];
      
      const existingConversations = await db
        .select({ conversationId: conversationParticipants.conversationId })
        .from(conversationParticipants)
        .where(eq(conversationParticipants.userId, userId));

      for (const ec of existingConversations) {
        const [conv] = await db
          .select()
          .from(conversations)
          .where(and(
            eq(conversations.id, ec.conversationId),
            eq(conversations.type, "direct")
          ))
          .limit(1);

        if (conv) {
          const participants = await db
            .select({ userId: conversationParticipants.userId })
            .from(conversationParticipants)
            .where(eq(conversationParticipants.conversationId, conv.id));

          const participantUserIds = participants.map(p => p.userId);
          if (participantUserIds.includes(targetUserId) && participantUserIds.length === 2) {
            return res.json(conv);
          }
        }
      }
    }

    const [newConversation] = await db
      .insert(conversations)
      .values({
        type,
        title,
        createdBy: userId,
      })
      .returning();

    const allParticipantIds = [...new Set([userId, ...participantIds])];
    
    for (const participantId of allParticipantIds) {
      await db.insert(conversationParticipants).values({
        conversationId: newConversation.id,
        userId: participantId,
        role: participantId === userId ? "admin" : "member",
      });
    }

    res.json(newConversation);
  } catch (error: unknown) {
    console.error("Error creating conversation:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// GET /api/conversations/:id/messages - Get messages in a conversation with pagination
router.get("/conversations/:id/messages", async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const conversationId = req.params.id;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    const [participant] = await db
      .select()
      .from(conversationParticipants)
      .where(and(
        eq(conversationParticipants.conversationId, conversationId),
        eq(conversationParticipants.userId, userId)
      ))
      .limit(1);

    if (!participant) {
      return res.status(403).json({ error: "Not a participant of this conversation" });
    }

    const messages = await db
      .select({
        id: directMessages.id,
        conversationId: directMessages.conversationId,
        senderId: directMessages.senderId,
        content: directMessages.content,
        messageType: directMessages.messageType,
        attachments: directMessages.attachments,
        replyToId: directMessages.replyToId,
        isEdited: directMessages.isEdited,
        createdAt: directMessages.createdAt,
        senderFirstName: users.firstName,
        senderLastName: users.lastName,
        senderProfileImageUrl: users.profileImageUrl,
      })
      .from(directMessages)
      .innerJoin(users, eq(users.id, directMessages.senderId))
      .where(and(
        eq(directMessages.conversationId, conversationId),
        isNull(directMessages.deletedAt)
      ))
      .orderBy(desc(directMessages.createdAt))
      .limit(limit)
      .offset(offset);

    const formattedMessages = messages.map(m => ({
      id: m.id,
      conversationId: m.conversationId,
      senderId: m.senderId,
      content: m.content,
      messageType: m.messageType,
      attachments: m.attachments,
      replyToId: m.replyToId,
      isEdited: m.isEdited,
      createdAt: m.createdAt,
      sender: {
        id: m.senderId,
        firstName: m.senderFirstName,
        lastName: m.senderLastName,
        profileImageUrl: m.senderProfileImageUrl,
      },
    }));

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(directMessages)
      .where(and(
        eq(directMessages.conversationId, conversationId),
        isNull(directMessages.deletedAt)
      ));

    res.json({ messages: formattedMessages.reverse(), total });
  } catch (error: unknown) {
    console.error("Error fetching messages:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// POST /api/conversations/:id/messages - Send a message
router.post("/conversations/:id/messages", rateLimitMiddleware(30, 60000, "conv-msg"), async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const conversationId = req.params.id;
    const msgSchema = z.object({ content: z.string().min(1).max(10000), messageType: z.string().max(50).optional().default("text"), attachments: z.any().optional(), replyToId: z.string().optional() });
    const mp = msgSchema.safeParse(req.body);
    if (!mp.success) return res.status(400).json({ error: "Message content is required" });
    const { content, messageType, attachments, replyToId } = mp.data;

    const [participant] = await db
      .select()
      .from(conversationParticipants)
      .where(and(
        eq(conversationParticipants.conversationId, conversationId),
        eq(conversationParticipants.userId, userId)
      ))
      .limit(1);

    if (!participant) {
      return res.status(403).json({ error: "Not a participant of this conversation" });
    }

    const [message] = await db
      .insert(directMessages)
      .values({
        conversationId,
        senderId: userId,
        content: content.trim(),
        messageType,
        attachments,
        replyToId,
      })
      .returning();

    await db
      .update(conversations)
      .set({ lastMessageAt: new Date(), updatedAt: new Date() })
      .where(eq(conversations.id, conversationId));

    await db
      .update(conversationParticipants)
      .set({ lastReadAt: new Date() })
      .where(and(
        eq(conversationParticipants.conversationId, conversationId),
        eq(conversationParticipants.userId, userId)
      ));

    const [sender] = await db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    res.json({
      ...message,
      sender,
    });
  } catch (error: unknown) {
    console.error("Error sending message:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// PUT /api/conversations/:id/read - Mark conversation as read
router.put("/conversations/:id/read", rateLimitMiddleware(30, 60000, "conv-read"), async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const conversationId = req.params.id;

    const result = await db
      .update(conversationParticipants)
      .set({ lastReadAt: new Date() })
      .where(and(
        eq(conversationParticipants.conversationId, conversationId),
        eq(conversationParticipants.userId, userId)
      ))
      .returning();

    if (result.length === 0) {
      return res.status(404).json({ error: "Conversation not found or not a participant" });
    }

    res.json({ success: true, lastReadAt: result[0].lastReadAt });
  } catch (error: unknown) {
    console.error("Error marking conversation as read:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// GET /api/members - Search members for messaging (name, role, location)
router.get("/members", async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const search = (req.query.search as string) || "";
    const role = req.query.role as string;
    const location = req.query.location as string;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    const offset = parseInt(req.query.offset as string) || 0;

    const conditions: any[] = [sql`${users.id} != ${userId}`];
    
    if (search) {
      conditions.push(or(
        ilike(users.firstName, `%${search}%`),
        ilike(users.lastName, `%${search}%`),
        ilike(users.companyName, `%${search}%`),
        sql`${users.firstName} || ' ' || ${users.lastName} ILIKE ${`%${search}%`}`
      ));
    }

    if (role) {
      conditions.push(eq(users.role, role));
    }

    if (location) {
      conditions.push(ilike(memberProfiles.location, `%${location}%`));
    }

    const members = await db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        role: users.role,
        companyName: users.companyName,
        headline: memberProfiles.headline,
        location: memberProfiles.location,
        specialties: memberProfiles.specialties,
        services: memberProfiles.services,
        yearsInIndustry: memberProfiles.yearsInIndustry,
        badges: memberProfiles.badges,
        isOpenToNetwork: memberProfiles.isOpenToNetwork,
      })
      .from(users)
      .leftJoin(memberProfiles, eq(memberProfiles.userId, users.id))
      .where(and(...conditions))
      .limit(limit)
      .offset(offset);

    const countQuery = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .leftJoin(memberProfiles, eq(memberProfiles.userId, users.id))
      .where(and(...conditions));

    const total = countQuery[0]?.count || 0;

    res.json({ members, total });
  } catch (error: unknown) {
    console.error("Error searching members:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// POST /api/members/:userId/message - Start/get conversation with a user
router.post("/members/:userId/message", rateLimitMiddleware(20, 60000, "member-msg"), async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const currentUserId = (req.user as any).id;
    const targetUserId = req.params.userId;

    if (currentUserId === targetUserId) {
      return res.status(400).json({ error: "Cannot start conversation with yourself" });
    }

    const [targetUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1);

    if (!targetUser) {
      return res.status(404).json({ error: "User not found" });
    }

    const currentUserConversations = await db
      .select({ conversationId: conversationParticipants.conversationId })
      .from(conversationParticipants)
      .where(eq(conversationParticipants.userId, currentUserId));

    for (const ec of currentUserConversations) {
      const [conv] = await db
        .select()
        .from(conversations)
        .where(and(
          eq(conversations.id, ec.conversationId),
          eq(conversations.type, "direct")
        ))
        .limit(1);

      if (conv) {
        const participants = await db
          .select({ userId: conversationParticipants.userId })
          .from(conversationParticipants)
          .where(eq(conversationParticipants.conversationId, conv.id));

        const participantUserIds = participants.map(p => p.userId);
        if (participantUserIds.includes(targetUserId) && participantUserIds.length === 2) {
          const [otherUser] = await db
            .select({
              id: users.id,
              firstName: users.firstName,
              lastName: users.lastName,
              profileImageUrl: users.profileImageUrl,
            })
            .from(users)
            .where(eq(users.id, targetUserId))
            .limit(1);

          return res.json({
            ...conv,
            participants: [otherUser],
            isNew: false,
          });
        }
      }
    }

    const [newConversation] = await db
      .insert(conversations)
      .values({
        type: "direct",
        createdBy: currentUserId,
      })
      .returning();

    await db.insert(conversationParticipants).values([
      {
        conversationId: newConversation.id,
        userId: currentUserId,
        role: "member",
      },
      {
        conversationId: newConversation.id,
        userId: targetUserId,
        role: "member",
      },
    ]);

    const [otherUser] = await db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
      })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1);

    res.json({
      ...newConversation,
      participants: [otherUser],
      isNew: true,
    });
  } catch (error: unknown) {
    console.error("Error starting conversation with user:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// GET /api/members/:userId - Get member profile
router.get("/members/:userId", async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const targetUserId = req.params.userId;
    const currentUserId = (req.user as any).id;

    const [user] = await db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        profileImageUrl: users.profileImageUrl,
        role: users.role,
        companyName: users.companyName,
        phone: users.phone,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const [profile] = await db
      .select()
      .from(memberProfiles)
      .where(eq(memberProfiles.userId, targetUserId))
      .limit(1);

    const [{ followerCount }] = await db
      .select({ followerCount: sql<number>`count(*)::int` })
      .from(userConnections)
      .where(and(
        eq(userConnections.followingId, targetUserId),
        eq(userConnections.status, "active")
      ));

    const [{ followingCount }] = await db
      .select({ followingCount: sql<number>`count(*)::int` })
      .from(userConnections)
      .where(and(
        eq(userConnections.followerId, targetUserId),
        eq(userConnections.status, "active")
      ));

    const [isFollowing] = await db
      .select({ id: userConnections.id })
      .from(userConnections)
      .where(and(
        eq(userConnections.followerId, currentUserId),
        eq(userConnections.followingId, targetUserId),
        eq(userConnections.status, "active")
      ))
      .limit(1);

    const response: any = {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      profileImageUrl: user.profileImageUrl,
      role: user.role,
      companyName: user.companyName,
      memberSince: user.createdAt,
      followerCount,
      followingCount,
      isFollowing: !!isFollowing,
      isOwnProfile: currentUserId === targetUserId,
    };

    if (profile) {
      response.headline = profile.headline;
      response.specialties = profile.specialties;
      response.services = profile.services;
      response.yearsInIndustry = profile.yearsInIndustry;
      response.certifications = profile.certifications;
      response.location = profile.location;
      response.isOpenToNetwork = profile.isOpenToNetwork;
      response.isAvailableForConsulting = profile.isAvailableForConsulting;
      response.badges = profile.badges;
      response.endorsements = profile.endorsements;
      
      if (profile.showEmail || currentUserId === targetUserId) {
        response.email = user.email;
      }
      if (profile.showPhone || currentUserId === targetUserId) {
        response.phone = user.phone;
      }
      if (profile.websiteUrl) {
        response.websiteUrl = profile.websiteUrl;
      }
      if (profile.linkedinUrl) {
        response.linkedinUrl = profile.linkedinUrl;
      }
      if (profile.facebookUrl) {
        response.facebookUrl = profile.facebookUrl;
      }
    }

    res.json(response);
  } catch (error: unknown) {
    console.error("Error fetching member profile:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// PUT /api/members/profile - Update own member profile
router.put("/members/profile", rateLimitMiddleware(20, 60000, "member-profile"), async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const profileSchema = z.object({ headline: z.string().max(500).optional(), specialties: z.array(z.string()).optional(), services: z.array(z.string()).optional(), yearsInIndustry: z.number().optional(), certifications: z.array(z.string()).optional(), websiteUrl: z.string().max(1000).optional(), linkedinUrl: z.string().max(1000).optional(), facebookUrl: z.string().max(1000).optional(), location: z.string().max(500).optional(), isOpenToNetwork: z.boolean().optional(), isAvailableForConsulting: z.boolean().optional(), showEmail: z.boolean().optional(), showPhone: z.boolean().optional(), bio: z.string().max(5000).optional() });
    const pp = profileSchema.safeParse(req.body);
    if (!pp.success) return res.status(400).json({ error: pp.error.issues[0]?.message || "Invalid input" });
    const data = pp.data;

    const [existingProfile] = await db
      .select()
      .from(memberProfiles)
      .where(eq(memberProfiles.userId, userId))
      .limit(1);

    if (existingProfile) {
      const [updated] = await db
        .update(memberProfiles)
        .set({
          headline: data.headline,
          specialties: data.specialties,
          services: data.services,
          yearsInIndustry: data.yearsInIndustry,
          certifications: data.certifications,
          websiteUrl: data.websiteUrl,
          linkedinUrl: data.linkedinUrl,
          facebookUrl: data.facebookUrl,
          location: data.location,
          isOpenToNetwork: data.isOpenToNetwork,
          isAvailableForConsulting: data.isAvailableForConsulting,
          showEmail: data.showEmail,
          showPhone: data.showPhone,
          updatedAt: new Date(),
        })
        .where(eq(memberProfiles.userId, userId))
        .returning();
      
      res.json(updated);
    } else {
      const [created] = await db
        .insert(memberProfiles)
        .values({
          userId,
          headline: data.headline,
          specialties: data.specialties,
          services: data.services,
          yearsInIndustry: data.yearsInIndustry,
          certifications: data.certifications,
          websiteUrl: data.websiteUrl,
          linkedinUrl: data.linkedinUrl,
          facebookUrl: data.facebookUrl,
          location: data.location,
          isOpenToNetwork: data.isOpenToNetwork ?? true,
          isAvailableForConsulting: data.isAvailableForConsulting ?? false,
          showEmail: data.showEmail ?? false,
          showPhone: data.showPhone ?? false,
        })
        .returning();
      
      res.json(created);
    }
  } catch (error: unknown) {
    console.error("Error updating member profile:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// POST /api/members/:userId/follow - Follow a user
router.post("/members/:userId/follow", rateLimitMiddleware(20, 60000, "member-follow"), async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const currentUserId = (req.user as any).id;
    const targetUserId = req.params.userId;

    if (currentUserId === targetUserId) {
      return res.status(400).json({ error: "Cannot follow yourself" });
    }

    const [targetUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1);

    if (!targetUser) {
      return res.status(404).json({ error: "User not found" });
    }

    const [existingConnection] = await db
      .select()
      .from(userConnections)
      .where(and(
        eq(userConnections.followerId, currentUserId),
        eq(userConnections.followingId, targetUserId)
      ))
      .limit(1);

    if (existingConnection) {
      if (existingConnection.status === "active") {
        return res.status(400).json({ error: "Already following this user" });
      }
      const [updated] = await db
        .update(userConnections)
        .set({ status: "active", createdAt: new Date() })
        .where(eq(userConnections.id, existingConnection.id))
        .returning();
      
      return res.json({ success: true, connection: updated });
    }

    const [connection] = await db
      .insert(userConnections)
      .values({
        followerId: currentUserId,
        followingId: targetUserId,
        status: "active",
      })
      .returning();

    await db.insert(activityEvents).values({
      userId: currentUserId,
      eventType: "follow",
      entityType: "user",
      entityId: targetUserId,
      isPublic: true,
    });

    res.json({ success: true, connection });
  } catch (error: unknown) {
    console.error("Error following user:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// DELETE /api/members/:userId/follow - Unfollow a user
router.delete("/members/:userId/follow", rateLimitMiddleware(20, 60000, "member-unfollow"), async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const currentUserId = (req.user as any).id;
    const targetUserId = req.params.userId;

    if (currentUserId === targetUserId) {
      return res.status(400).json({ error: "Cannot unfollow yourself" });
    }

    const result = await db
      .delete(userConnections)
      .where(and(
        eq(userConnections.followerId, currentUserId),
        eq(userConnections.followingId, targetUserId)
      ))
      .returning();

    if (result.length === 0) {
      return res.status(404).json({ error: "Not following this user" });
    }

    res.json({ success: true });
  } catch (error: unknown) {
    console.error("Error unfollowing user:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// GET /api/members/following - Get users the current user is following
router.get("/members/following", async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    const following = await db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        role: users.role,
        companyName: users.companyName,
        headline: memberProfiles.headline,
        location: memberProfiles.location,
        specialties: memberProfiles.specialties,
        services: memberProfiles.services,
        yearsInIndustry: memberProfiles.yearsInIndustry,
        badges: memberProfiles.badges,
        isOpenToNetwork: memberProfiles.isOpenToNetwork,
      })
      .from(userConnections)
      .innerJoin(users, eq(users.id, userConnections.followingId))
      .leftJoin(memberProfiles, eq(memberProfiles.userId, users.id))
      .where(and(
        eq(userConnections.followerId, userId),
        eq(userConnections.status, "active")
      ))
      .limit(limit)
      .offset(offset);

    const countQuery = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(userConnections)
      .where(and(
        eq(userConnections.followerId, userId),
        eq(userConnections.status, "active")
      ));

    const total = countQuery[0]?.count || 0;

    res.json({ members: following, total });
  } catch (error: unknown) {
    console.error("Error getting following:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// GET /api/members/followers - Get users following the current user
router.get("/members/followers", async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    const followers = await db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        role: users.role,
        companyName: users.companyName,
        headline: memberProfiles.headline,
        location: memberProfiles.location,
        specialties: memberProfiles.specialties,
        services: memberProfiles.services,
        yearsInIndustry: memberProfiles.yearsInIndustry,
        badges: memberProfiles.badges,
        isOpenToNetwork: memberProfiles.isOpenToNetwork,
      })
      .from(userConnections)
      .innerJoin(users, eq(users.id, userConnections.followerId))
      .leftJoin(memberProfiles, eq(memberProfiles.userId, users.id))
      .where(and(
        eq(userConnections.followingId, userId),
        eq(userConnections.status, "active")
      ))
      .limit(limit)
      .offset(offset);

    const countQuery = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(userConnections)
      .where(and(
        eq(userConnections.followingId, userId),
        eq(userConnections.status, "active")
      ));

    const total = countQuery[0]?.count || 0;

    res.json({ members: followers, total });
  } catch (error: unknown) {
    console.error("Error getting followers:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// GET /api/members/profile/me - Get current user's member profile
router.get("/members/profile/me", async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;

    const [profile] = await db
      .select()
      .from(memberProfiles)
      .where(eq(memberProfiles.userId, userId))
      .limit(1);

    if (!profile) {
      return res.json({
        id: null,
        userId: userId,
        headline: null,
        specialties: null,
        services: null,
        yearsInIndustry: null,
        websiteUrl: null,
        linkedinUrl: null,
        facebookUrl: null,
        location: null,
        isOpenToNetwork: true,
        isAvailableForConsulting: false,
        showEmail: false,
        showPhone: false,
      });
    }

    res.json(profile);
  } catch (error: unknown) {
    console.error("Error getting own profile:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// GET /api/activity-feed - Get activity feed from followed users
router.get("/activity-feed", async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const userId = (req.user as any).id;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;
    const includeOwn = req.query.includeOwn === "true";

    const following = await db
      .select({ followingId: userConnections.followingId })
      .from(userConnections)
      .where(and(
        eq(userConnections.followerId, userId),
        eq(userConnections.status, "active")
      ));

    const followingIds = following.map(f => f.followingId);

    if (includeOwn) {
      followingIds.push(userId);
    }

    if (followingIds.length === 0) {
      return res.json({ activities: [], total: 0 });
    }

    const activities = await db
      .select({
        id: activityEvents.id,
        userId: activityEvents.userId,
        eventType: activityEvents.eventType,
        entityType: activityEvents.entityType,
        entityId: activityEvents.entityId,
        metadata: activityEvents.metadata,
        createdAt: activityEvents.createdAt,
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userProfileImageUrl: users.profileImageUrl,
      })
      .from(activityEvents)
      .innerJoin(users, eq(users.id, activityEvents.userId))
      .where(and(
        inArray(activityEvents.userId, followingIds),
        eq(activityEvents.isPublic, true)
      ))
      .orderBy(desc(activityEvents.createdAt))
      .limit(limit)
      .offset(offset);

    const formattedActivities = activities.map(a => ({
      id: a.id,
      eventType: a.eventType,
      entityType: a.entityType,
      entityId: a.entityId,
      metadata: a.metadata,
      createdAt: a.createdAt,
      user: {
        id: a.userId,
        firstName: a.userFirstName,
        lastName: a.userLastName,
        profileImageUrl: a.userProfileImageUrl,
      },
    }));

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(activityEvents)
      .where(and(
        inArray(activityEvents.userId, followingIds),
        eq(activityEvents.isPublic, true)
      ));

    res.json({ activities: formattedActivities, total });
  } catch (error: unknown) {
    console.error("Error fetching activity feed:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ==================== FORUM SYSTEM ====================

// GET /api/forum/categories - List all forum categories
router.get("/forum/categories", async (req, res) => {
  try {
    const categories = await storage.getForumCategories();
    res.json(categories);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// POST /api/forum/categories - Create category (admin only)
router.post("/forum/categories", rateLimitMiddleware(20, 60000, "forum-cat"), requireAdmin, async (req, res) => {
  try {
    const validated = insertForumCategorySchema.parse(req.body);
    const category = await storage.createForumCategory(validated);
    res.json(category);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

// GET /api/forum/topics - List topics (with filters)
router.get("/forum/topics", async (req, res) => {
  try {
    const { categoryId, userId } = req.query;
    const topics = await storage.getForumTopics({
      categoryId: categoryId as string,
      userId: userId as string,
    });
    res.json(topics);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// GET /api/forum/topics/:id - Get single topic
router.get("/forum/topics/:id", async (req, res) => {
  try {
    const topic = await storage.getForumTopic(req.params.id);
    if (!topic) {
      return res.status(404).json({ error: "Topic not found" });
    }
    
    await storage.incrementTopicViews(req.params.id);
    
    res.json(topic);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// POST /api/forum/topics - Create new topic (authenticated)
router.post("/forum/topics", requireAuth, rateLimitMiddleware(20, 60000, "forum-topic"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const validated = insertForumTopicSchema.parse({
      ...req.body,
      userId: currentUser.userId,
    });
    
    const topic = await storage.createForumTopic(validated);
    res.json(topic);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

// PATCH /api/forum/topics/:id - Update topic
router.patch("/forum/topics/:id", requireAuth, rateLimitMiddleware(20, 60000, "forum-topic-edit"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const topic = await storage.getForumTopic(req.params.id);
    if (!topic) {
      return res.status(404).json({ error: "Topic not found" });
    }

    if (topic.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const allowedFields = {
      title: req.body.title,
      content: req.body.content,
      tags: req.body.tags,
    };

    const updateData = Object.fromEntries(
      Object.entries(allowedFields).filter(([_, v]) => v !== undefined)
    );

    const updated = await storage.updateForumTopic(req.params.id, updateData);
    res.json(updated);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

// DELETE /api/forum/topics/:id - Delete topic
router.delete("/forum/topics/:id", requireAuth, rateLimitMiddleware(20, 60000, "forum-topic-del"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const topic = await storage.getForumTopic(req.params.id);
    if (!topic) {
      return res.status(404).json({ error: "Topic not found" });
    }

    if (topic.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await storage.deleteForumTopic(req.params.id);
    res.json({ message: "Topic deleted successfully" });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// GET /api/forum/topics/:topicId/replies - Get replies for topic
router.get("/forum/topics/:topicId/replies", async (req, res) => {
  try {
    const replies = await storage.getForumReplies(req.params.topicId);
    res.json(replies);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// POST /api/forum/replies - Create reply (authenticated)
router.post("/forum/replies", requireAuth, rateLimitMiddleware(20, 60000, "forum-reply"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const validated = insertForumReplySchema.parse({
      ...req.body,
      userId: currentUser.userId,
    });
    
    const reply = await storage.createForumReply(validated);
    res.json(reply);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

// PATCH /api/forum/replies/:id - Update reply
router.patch("/forum/replies/:id", requireAuth, rateLimitMiddleware(20, 60000, "forum-reply-edit"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const reply = await storage.getForumReply(req.params.id);
    if (!reply) {
      return res.status(404).json({ error: "Reply not found" });
    }

    if (reply.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const updated = await storage.updateForumReply(req.params.id, {
      content: req.body.content,
    });
    res.json(updated);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

// DELETE /api/forum/replies/:id - Delete reply
router.delete("/forum/replies/:id", requireAuth, rateLimitMiddleware(20, 60000, "forum-reply-del"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const reply = await storage.getForumReply(req.params.id);
    if (!reply) {
      return res.status(404).json({ error: "Reply not found" });
    }

    if (reply.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await storage.deleteForumReply(req.params.id);
    res.json({ message: "Reply deleted successfully" });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// POST /api/forum/votes - Vote on topic/reply (authenticated)
router.post("/forum/votes", requireAuth, rateLimitMiddleware(20, 60000, "forum-vote"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const validated = insertForumVoteSchema.parse({
      ...req.body,
      userId: currentUser.userId,
    });
    
    const vote = await storage.createForumVote(validated);
    res.json(vote);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

// DELETE /api/forum/votes - Remove vote (authenticated)
router.delete("/forum/votes", requireAuth, rateLimitMiddleware(20, 60000, "forum-vote-del"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { entityType, entityId } = req.body;
    
    await storage.deleteForumVote(currentUser.userId, entityType, entityId);
    res.json({ message: "Vote removed successfully" });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// ==================== FORUM FILE UPLOADS ====================

// POST /api/forum/upload-url - Get signed URL for file upload (authenticated)
router.post("/forum/upload-url", requireAuth, rateLimitMiddleware(10, 60000, "forum-upload"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const uploadUrlSchema = z.object({ filename: z.string().min(1, "filename required").max(500), contentType: z.string().min(1, "contentType required").max(200) });
    const up = uploadUrlSchema.safeParse(req.body);
    if (!up.success) return res.status(400).json({ error: up.error.issues[0]?.message || "filename and contentType required" });
    const { filename, contentType } = up.data;

    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'video/mp4', 'video/webm', 'video/quicktime',
      'application/pdf',
      'application/msword', 
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (!allowedTypes.includes(contentType)) {
      return res.status(400).json({ error: "File type not allowed" });
    }

    const objectStorageService = new ObjectStorageService();
    const { uploadURL, objectPath } = await objectStorageService.getObjectEntityUploadInfo();

    registerPendingUpload(objectPath, currentUser.userId, contentType);
    
    res.json({ 
      uploadURL,
      message: "Use PUT request to upload file to this URL"
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// POST /api/forum/upload-complete - Register uploaded file (authenticated)
router.post("/forum/upload-complete", requireAuth, rateLimitMiddleware(10, 60000, "forum-upload-done"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const completeSchema = z.object({ rawUrl: z.string().min(1, "rawUrl required").max(2000), filename: z.string().min(1, "filename required").max(500), contentType: z.string().max(200).optional(), size: z.number().optional() });
    const ucp = completeSchema.safeParse(req.body);
    if (!ucp.success) return res.status(400).json({ error: ucp.error.issues[0]?.message || "rawUrl and filename required" });
    const { rawUrl, filename, contentType, size } = ucp.data;

    const objectStorageService = new ObjectStorageService();
    
    const normalizedPath = objectStorageService.normalizeObjectEntityPath(rawUrl);

    const tokenResult = validateAndConsumePendingUpload(normalizedPath, currentUser.userId);
    if (!tokenResult.approved) {
      return res.status(403).json({ error: "Upload session not found or expired. Please request a new upload URL." });
    }

    // Verify the actual stored object's content type against an allowlist of safe, passive types.
    // This prevents bypassing the declared type check by uploading HTML/SVG with a spoofed Content-Type.
    const SAFE_PUBLIC_TYPES = new Set([
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'video/mp4', 'video/webm', 'video/quicktime',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]);

    try {
      const objectFile = await objectStorageService.getObjectEntityFile(normalizedPath);
      const [metadata] = await objectFile.getMetadata();
      const realContentType: string = (metadata.contentType || '').toLowerCase().split(';')[0].trim();
      const approvedNormalized = tokenResult.approvedContentType.toLowerCase().split(';')[0].trim();

      // Reject if the stored object's actual MIME type is not on the safe allowlist.
      if (!SAFE_PUBLIC_TYPES.has(realContentType)) {
        return res.status(400).json({ error: "Uploaded file type is not permitted for publication." });
      }

      // Reject if the stored object's actual MIME type differs from what was declared
      // and approved at upload-url time. This prevents a declared-type bypass where
      // the client claims one type to get a signed URL but uploads a different type.
      if (realContentType !== approvedNormalized) {
        return res.status(400).json({ error: "Uploaded file type does not match the approved type." });
      }
    } catch {
      return res.status(400).json({ error: "Could not verify uploaded file. Please try again." });
    }

    await objectStorageService.trySetObjectEntityAclPolicy(rawUrl, {
      owner: currentUser.userId,
      visibility: "public",
    });

    res.json({ 
      url: normalizedPath,
      filename,
      contentType: tokenResult.approvedContentType,
      size,
      message: "File registered successfully"
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

export default router;
