import type { Express, Request, Response } from "express";
import crypto from "crypto";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "../db";
import { askWashbizhubQuestions } from "@shared/schema";
import { executeAIRequest } from "../ai-router";
import { optionalAuth } from "../services/unified-auth";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { storage } from "../storage";

const QUOTA = {
  anon: 1,
  free: 3,
  pro: -1,
  enterprise: -1,
};

const MAX_QUESTION_LEN = 1000;
const MAX_ANSWER_TOKENS = 700;

function hashIp(req: Request): string {
  const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim()
    || req.socket.remoteAddress
    || "unknown";
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

function tierKey(tier: string | null | undefined): keyof typeof QUOTA {
  if (!tier || tier === "free" || tier === "freemium") return "free";
  if (tier === "pro" || tier === "starter") return "pro";
  if (tier === "business" || tier === "enterprise") return "enterprise";
  return "free";
}

async function monthlyUsage(opts: { userId?: string | null; ipHash: string }): Promise<number> {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const where = opts.userId
    ? and(eq(askWashbizhubQuestions.userId, opts.userId), gte(askWashbizhubQuestions.createdAt, monthStart))
    : and(eq(askWashbizhubQuestions.ipHash, opts.ipHash), gte(askWashbizhubQuestions.createdAt, monthStart), sql`${askWashbizhubQuestions.userId} IS NULL`);

  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(askWashbizhubQuestions)
    .where(where);
  return row?.count ?? 0;
}

function buildSystemPrompt(reportContext: any, reportAddress?: string): string {
  const base = `You are WashBizHub's resident AI laundromat advisor. You speak plainly and directly — no fluff, no marketing language. You give specific, actionable answers grounded in real laundromat industry knowledge: acquisition, valuation, equipment, operations, financing (SBA), staffing, and ROI.

Rules:
- Answer in 4-8 sentences unless the question genuinely needs more.
- If the question is outside the laundromat industry, briefly redirect.
- If you don't know, say so and suggest where to look (a CLEANBI report, a Hood Report, a consultant).
- Never invent numbers. If you give a range, say it's an industry rule of thumb.
- End with one concrete next step the user can take today.`;

  if (!reportContext) return base;

  // Distill the report into a compact context block so the model focuses on the user's actual scores.
  const compact: any = {};
  try {
    compact.address = reportAddress || reportContext.address;
    compact.overallScore = reportContext.overallScore ?? reportContext.score;
    compact.grade = reportContext.grade;
    compact.scores = reportContext.scores || reportContext.factorScores;
    compact.strengths = (reportContext.strategicInsights?.insights || [])
      .filter((i: any) => i?.type === "strength").slice(0, 3).map((i: any) => i.title || i.headline);
    compact.cautions = (reportContext.strategicInsights?.insights || [])
      .filter((i: any) => i?.type === "caution" || i?.type === "warning").slice(0, 3).map((i: any) => i.title || i.headline);
    compact.demographics = reportContext.demographics;
    compact.competition = reportContext.competition;
  } catch { /* fall through to base */ }

  return `${base}

The user is asking about THEIR specific CLEANBI report. Ground every answer in the data below. Quote their actual scores when relevant.

REPORT CONTEXT:
${JSON.stringify(compact, null, 2)}`;
}

export function registerAskWashbizhubRoutes(app: Express) {
  // GET /api/ask-washbizhub/quota — current user's remaining questions this month
  app.get("/api/ask-washbizhub/quota", optionalAuth, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const userId = user?.claims?.sub || user?.id || null;
      const ipHash = hashIp(req);

      let dbUser: any = null;
      if (userId) {
        try { dbUser = await storage.getUser(userId); } catch { /* ignore */ }
      }

      const tier = tierKey(dbUser?.subscriptionTier);
      const limit = userId ? QUOTA[tier] : QUOTA.anon;
      const used = await monthlyUsage({ userId, ipHash });
      const remaining = limit === -1 ? -1 : Math.max(0, limit - used);

      res.json({
        limit,
        used,
        remaining,
        unlimited: limit === -1,
        tier: userId ? (dbUser?.subscriptionTier || "free") : "anonymous",
      });
    } catch (err: any) {
      console.error("[ask-washbizhub/quota]", err);
      res.status(500).json({ message: "Quota check failed" });
    }
  });

  // GET /api/ask-washbizhub/recent — public Q&A library (last 20)
  app.get("/api/ask-washbizhub/recent", async (_req: Request, res: Response) => {
    try {
      const rows = await db
        .select({
          id: askWashbizhubQuestions.id,
          question: askWashbizhubQuestions.question,
          answer: askWashbizhubQuestions.answer,
          category: askWashbizhubQuestions.category,
          upvotes: askWashbizhubQuestions.upvotes,
          createdAt: askWashbizhubQuestions.createdAt,
        })
        .from(askWashbizhubQuestions)
        .where(and(eq(askWashbizhubQuestions.isPublic, true), eq(askWashbizhubQuestions.status, "answered")))
        .orderBy(desc(askWashbizhubQuestions.createdAt))
        .limit(20);
      res.json({ questions: rows });
    } catch (err: any) {
      console.error("[ask-washbizhub/recent]", err);
      res.status(500).json({ message: "Failed to load recent answers" });
    }
  });

  // POST /api/ask-washbizhub/ask — main Q&A endpoint
  // 5 requests / 5 min per IP guards against burst abuse before the monthly quota check
  app.post(
    "/api/ask-washbizhub/ask",
    rateLimitMiddleware(5, 5 * 60 * 1000, "ask-washbizhub"),
    optionalAuth,
    async (req: Request, res: Response) => {
    try {
      const { question, category, reportContext, reportAddress, makePublic } = req.body || {};

      if (typeof question !== "string" || !question.trim()) {
        return res.status(400).json({ message: "Question is required" });
      }
      if (question.length > MAX_QUESTION_LEN) {
        return res.status(400).json({ message: `Question too long (max ${MAX_QUESTION_LEN} chars)` });
      }

      const user = (req as any).user;
      const userId = user?.claims?.sub || user?.id || null;
      const ipHash = hashIp(req);

      let dbUser: any = null;
      if (userId) {
        try { dbUser = await storage.getUser(userId); } catch { /* ignore */ }
      }

      const tier = tierKey(dbUser?.subscriptionTier);
      const limit = userId ? QUOTA[tier] : QUOTA.anon;
      const used = await monthlyUsage({ userId, ipHash });

      if (limit !== -1 && used >= limit) {
        return res.status(429).json({
          message: userId
            ? "You've used your free questions this month. Upgrade to Pro for unlimited Ask WashBizHub."
            : "You've used your free question. Sign in for 3 questions/month, or upgrade to Pro for unlimited.",
          limit,
          used,
          upgradeUrl: "/pricing?utm_source=ask_washbizhub&utm_medium=quota_block",
        });
      }

      // Build prompt + call AI
      const systemPrompt = buildSystemPrompt(reportContext, reportAddress);
      const fullPrompt = `${systemPrompt}\n\nUSER QUESTION:\n${question.trim()}`;

      let answer = "";
      let provider = "unknown";
      try {
        answer = await executeAIRequest("chat_response", fullPrompt, { maxTokens: MAX_ANSWER_TOKENS, temperature: 0.4 });
        provider = "ai_router";
      } catch (aiErr: any) {
        console.error("[ask-washbizhub/ask] AI failed:", aiErr?.message);
        return res.status(503).json({ message: "AI is temporarily unavailable. Please try again in a moment." });
      }

      // Persist
      const isPublic = !!makePublic && !reportContext; // never publish report-grounded answers (PII)
      const [saved] = await db.insert(askWashbizhubQuestions).values({
        userId: userId || null,
        ipHash,
        question: question.trim(),
        answer,
        reportContext: reportContext || null,
        reportAddress: reportAddress || null,
        category: category || null,
        provider,
        isPublic,
        status: "answered",
      }).returning({ id: askWashbizhubQuestions.id });

      const newUsed = used + 1;
      const remaining = limit === -1 ? -1 : Math.max(0, limit - newUsed);

      res.json({
        id: saved?.id,
        answer,
        remaining,
        unlimited: limit === -1,
        provider,
      });
    } catch (err: any) {
      console.error("[ask-washbizhub/ask]", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  });
}
