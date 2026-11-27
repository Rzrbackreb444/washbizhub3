import { Express } from "express";
import { db } from "./db";
import { communityHighlightPosts, insertCommunityHighlightPostSchema } from "@shared/schema";
import { eq, asc } from "drizzle-orm";
import { requireAdmin } from "./services/unified-auth";

const SEED_POSTS = [
  {
    postUrl: "https://www.facebook.com/groups/laundromats/",
    caption: "Join laundromat owners, operators, and technicians in the largest laundromat community on the internet.",
    sortOrder: 0,
    active: true,
  },
];

export function registerCommunityHighlightsRoutes(app: Express) {
  app.get("/api/community/highlights", async (_req, res) => {
    try {
      const posts = await db
        .select()
        .from(communityHighlightPosts)
        .where(eq(communityHighlightPosts.active, true))
        .orderBy(asc(communityHighlightPosts.sortOrder));

      if (posts.length === 0) {
        const seeded = await db.insert(communityHighlightPosts).values(SEED_POSTS).returning();
        return res.json(seeded);
      }

      res.json(posts);
    } catch (error: any) {
      console.error("[API Error]", error.message); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/community/highlights", requireAdmin, async (req, res) => {
    try {
      const parsed = insertCommunityHighlightPostSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues });
      }
      const [post] = await db.insert(communityHighlightPosts).values(parsed.data).returning();
      res.json(post);
    } catch (error: any) {
      console.error("[API Error]", error.message); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.delete("/api/community/highlights/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(communityHighlightPosts).where(eq(communityHighlightPosts.id, id));
      res.json({ success: true });
    } catch (error: any) {
      console.error("[API Error]", error.message); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.patch("/api/community/highlights/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const [updated] = await db
        .update(communityHighlightPosts)
        .set(req.body)
        .where(eq(communityHighlightPosts.id, id))
        .returning();
      res.json(updated);
    } catch (error: any) {
      console.error("[API Error]", error.message); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  console.log("✅ Community Highlights routes registered");
}
