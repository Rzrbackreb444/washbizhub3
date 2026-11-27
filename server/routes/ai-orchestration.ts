import { getErrorMessage } from "../utils/errors";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { diagnosticCodes, listings, analyticsEvents } from "@shared/schema";
import { eq, or, isNull, sql } from "drizzle-orm";
import { storage } from "../storage";
import { rateLimiter } from "../rate-limit-middleware";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { notifyAIChatMessage } from "../notifications";
import { requireAuth, requireAdmin } from "../services/unified-auth";
import { enforceUserDailyAiCap } from "../lib/quota";

// Per-user DAILY ceilings on LLM-burning endpoints. Pro/Business/Enterprise
// bypass credit spend (proUnlimited) but still get capped here so one rogue
// account can't burn the Anthropic/OpenAI bill. Numbers are sized for honest
// power-user workflows; abuse hits the wall, normal use never notices.
const DAILY_AI_CAPS = {
  chat: 100,                // /api/ai/chat
  laundromat_chat: 100,     // /api/ai/laundromat-chat
  council_consult: 100,     // /api/ai/council/consult — multi-model, expensive
  polish_content: 50,       // /api/ai/polish-content
} as const;

// Build a 429 response when a user hits their daily cap.
function dailyCapResponse(res: any, cap: { used: number; limit: number; resetsAt: string }, feature: string) {
  return res.status(429).json({
    error: "daily_ai_limit_reached",
    message: `You've used all ${cap.limit} ${feature} requests today. Limit resets at midnight UTC.`,
    used: cap.used,
    limit: cap.limit,
    resetsAt: cap.resetsAt,
  });
}

type AIProvider = "openai" | "anthropic" | "gemini" | "perplexity" | "grok";

async function getCurrentUser(req: any): Promise<{ userId: string; user: any; isAdmin: boolean } | null> {
  if (!req.user) {
    return null;
  }
  const userSub = (req.user as any)?.claims?.sub || req.user?.sub;
  if (!userSub) {
    return null;
  }
  const userId = req.user?.sub || (req.user as any)?.claims?.sub;
  const user = await storage.getUser(userId);
  if (!user) {
    return null;
  }
  return {
    userId,
    user,
    isAdmin: user.isAdmin || false,
  };
}

const router = Router();

// ==================== AI CHAT ====================

router.post("/ai/chat", rateLimiter("/api/ai/chat", 10, 60), async (req: any, res) => {
  // Anonymous chat allowed (landing-page demos), but if logged in the
  // per-user daily cap applies so a Pro account can't burn the OpenAI bill.
  const uid = req.user?.id || req.user?.claims?.sub;
  if (uid) {
    const cap = await enforceUserDailyAiCap(uid, "chat", DAILY_AI_CAPS.chat);
    if (!cap.allowed) return dailyCapResponse(res, cap, "AI chat");
  }
  try {
    const chatSchema = z.object({ message: z.string().min(1, "Message is required").max(10000), conversationHistory: z.array(z.any()).optional(), guestSessionId: z.string().max(200).optional() });
    const cp = chatSchema.safeParse(req.body);
    if (!cp.success) return res.status(400).json({ error: cp.error.issues[0]?.message || "Invalid input" });
    const { message, conversationHistory, guestSessionId } = cp.data;

    const currentUser = await getCurrentUser(req);
    let user = null;
    let tier = "guest";
    let messagesUsed = 0;
    let monthlyQuota = 2;

    if (currentUser) {
      user = await storage.getUser(currentUser.userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      tier = user.aiConsultantTier || "free";
      messagesUsed = user.aiMessagesUsed || 0;
      monthlyQuota = user.aiMonthlyQuota || 10;
    } else {
      messagesUsed = (conversationHistory || []).filter((m: any) => m.role === "user").length;
      if (messagesUsed >= 2) {
        return res.status(429).json({ 
          error: "guest_limit_exceeded",
          message: "Sign up for a free account to get 10 messages per month!",
          tier: "guest",
          used: messagesUsed,
          quota: 2,
        });
      }
    }

    if (user) {
      const now = new Date();
      const quotaResetDate = user.aiQuotaResetDate ? new Date(user.aiQuotaResetDate) : now;
      
      if (now >= quotaResetDate) {
        await storage.resetAiQuota(user.id);
        const updatedUser = await storage.getUser(user.id);
        if (!updatedUser) {
          return res.status(500).json({ error: "Failed to reset quota" });
        }
        Object.assign(user, updatedUser);
        messagesUsed = 0;
      }

      if (messagesUsed >= monthlyQuota) {
        return res.status(429).json({ 
          error: "quota_exceeded",
          message: `You've used all ${monthlyQuota} messages this month. Upgrade to Pro for 500 messages/month or Enterprise for unlimited.`,
          tier: tier,
          used: messagesUsed,
          quota: monthlyQuota,
          resetDate: user.aiQuotaResetDate,
        });
      }
    }

    const tenant = (req as any).tenant;
    if (!tenant) {
      return res.status(503).json({ error: "Platform configuration error. Please try again." });
    }

    const { aiProviderService } = await import("../ai-providers");
    const { buildTenantAISystemPrompt, determineAIMode } = await import("../tenant-ai-system");

    const aiMode = determineAIMode(tenant, message);
    const systemPrompt = buildTenantAISystemPrompt(tenant, aiMode);


    let errorCodeContext = "";
    if (tenant.slug === 'washbizhub') {
      const errorCodePatterns = [
        /\b[A-Z]{1,2}\d{1,3}\b/gi,
        /\bF\d{1,2}[A-Z]?\d?\b/gi,
        /\bE[:\-_]?\w{2,4}\b/gi,
        /\bAL\d{1,2}\b/gi,
        /\bErr?\d{1,3}\b/gi,
        /\bd[rLu]\b/gi,
        /\bnFL|ndr|ndL|ndu|oFL|ubL|thE|HEt|Sud|dor|dET\b/gi,
      ];
      
      const foundCodes: string[] = [];
      for (const pattern of errorCodePatterns) {
        const matches = message.match(pattern);
        if (matches) foundCodes.push(...matches);
      }
      
      if (foundCodes.length > 0) {
        try {
          const uniqueCodes = [...new Set(foundCodes.map(c => c.toUpperCase().replace(/[:\-_]/g, '')))];
          const codeResults = await db
            .select()
            .from(diagnosticCodes)
            .where(sql`UPPER(REPLACE(REPLACE(REPLACE(${diagnosticCodes.code}, ':', ''), '-', ''), '_', '')) = ANY(${uniqueCodes}::text[])`)
            .limit(5);
          
          if (codeResults.length > 0) {
            errorCodeContext = `\n\n[DATABASE MATCH - USE THIS EXACT DATA IN YOUR RESPONSE]
The following error codes were found in our proprietary database of 2,200+ commercial laundry codes:

${codeResults.map(code => `
**${code.manufacturer} Code ${code.code}**: ${code.title}
- Description: ${code.description}
- Severity: ${code.severity}
- Skill Level: ${code.skillLevel}
- Estimated Repair Time: ${code.estimatedRepairTime || 30} minutes
- Possible Causes: ${(code.possibleCauses || []).join(', ')}
- Troubleshooting Steps: ${(code.troubleshootingSteps || []).slice(0, 3).join(' → ')}
${code.partsWithPricing ? `- Recommended Parts: ${JSON.stringify(code.partsWithPricing).replace(/[\[\]{}]/g, '').replace(/"/g, '')}` : ''}
`).join('\n')}

IMPORTANT DISCLAIMER TO INCLUDE:
"⚠️ PROFESSIONAL DISCLAIMER: This diagnostic information is for educational purposes only. Always disconnect power before servicing equipment. Complex repairs should be performed by a qualified commercial laundry technician. WashBizHub recommends consulting a local service professional for critical repairs. Typical service call: $150-$350."
`;
          }
        } catch (dbError) {
          console.error("Error querying diagnostic codes:", dbError);
        }
      }
    }

    const messages = [
      systemPrompt,
      ...(conversationHistory || []).map((msg: any) => ({
        role: msg.role,
        content: msg.content,
      })),
      {
        role: "user" as const,
        content: message + errorCodeContext,
      },
    ];

    let preferredProvider: AIProvider = "gemini";
    
    if (tier === "enterprise") {
      preferredProvider = "anthropic";
    } else if (tier === "pro") {
      preferredProvider = "openai";
    }

    const response = await aiProviderService.generateWithFallback(preferredProvider, messages);

    if (user) {
      await storage.incrementAiUsage(user.id);
    }

    const userIdentifier = user?.email || `Guest (${guestSessionId?.substring(0, 8) || 'anonymous'})`;
    notifyAIChatMessage({
      userEmail: userIdentifier,
      message: message,
      timestamp: new Date().toLocaleString('en-US', { 
        timeZone: 'America/Chicago',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
    }).catch(err => console.error('Failed to send chat notification:', err));

    const quotaData = user ? {
      tier: tier,
      used: messagesUsed + 1,
      limit: monthlyQuota,
      remaining: monthlyQuota - messagesUsed - 1,
      resetDate: user.aiQuotaResetDate,
    } : {
      tier: "guest",
      used: messagesUsed + 1,
      limit: 2,
      remaining: 2 - messagesUsed - 1,
    };

    res.json({
      ...response,
      quota: quotaData,
    });
  } catch (error: unknown) {
    console.error("AI chat error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate response" });
  }
});

router.post("/ai/cleanbi-help", requireAuth, rateLimiter("/api/ai/cleanbi-help", 15, 60), async (req, res) => {
  try {
    const cleanbiHelpSchema = z.object({ message: z.string().min(1, "Message is required").max(10000), systemPrompt: z.string().max(5000).optional(), conversationHistory: z.array(z.any()).optional() });
    const chp = cleanbiHelpSchema.safeParse(req.body);
    if (!chp.success) return res.status(400).json({ error: chp.error.issues[0]?.message || "Invalid input" });
    const { message, systemPrompt, conversationHistory } = chp.data;

    const { aiProviderService } = await import("../ai-providers");
    
    const messages = [
      { role: "system" as const, content: systemPrompt || "You are a CLEANBI location analysis expert." },
      ...(conversationHistory || []).map((m: any) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
      { role: "user" as const, content: message },
    ];

    const response = await aiProviderService.chat({
      messages,
      provider: "openai",
      model: "gpt-4o-mini",
      temperature: 0.7,
      maxTokens: 800,
    });

    res.json({
      content: response.content,
      provider: "openai",
      model: "gpt-4o-mini",
    });
  } catch (error: unknown) {
    console.error("CLEANBI help chat error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate response" });
  }
});

router.post("/ai/laundromat-chat", requireAuth, rateLimiter("/api/ai/laundromat-chat", 10, 60), async (req: any, res) => {
  const uid = req.user?.id || req.user?.claims?.sub;
  if (uid) {
    const cap = await enforceUserDailyAiCap(uid, "laundromat_chat", DAILY_AI_CAPS.laundromat_chat);
    if (!cap.allowed) return dailyCapResponse(res, cap, "laundromat chat");
  }
  try {
    const laundroChatSchema = z.object({ message: z.string().min(1, "Message is required").max(10000), context: z.any().optional() });
    const lcp = laundroChatSchema.safeParse(req.body);
    if (!lcp.success) return res.status(400).json({ error: lcp.error.issues[0]?.message || "Invalid input" });
    const { message, context } = lcp.data;

    const { aiProviderService } = await import("../ai-providers");

    const laundromatExpertPrompt = `You are the "Laundromat Expert" - an AI consultant powered by WashBizHub with deep knowledge of the laundromat industry. You are trained on 50+ years of industry expertise from Larry "Laundromat Larry" Larsen (owned 50+ laundromats, designed 135+ stores) and Nick Kremers (WashBizHub founder).

CORE CAPABILITIES:
1. **Location Analysis (CLEANBI)**: Evaluate any address for laundromat potential based on demographics, competition, foot traffic, and market data.
2. **Equipment Diagnostics**: Help identify machine issues, interpret error codes, suggest repairs, and recommend parts for all major brands (Speed Queen, Dexter, Continental, Huebsch, Maytag, LG, etc.)
3. **Valuations & Projections**: Calculate fair market values using SDE multiples (typically 3-5x), assess ROI, and model What-If scenarios.
4. **Due Diligence**: Identify red flags in leases, financial statements, and deals. Help buyers avoid costly mistakes.
5. **Funding Guidance**: Explain SBA loan requirements, equipment financing options, and connect users with lending partners.
6. **Operations Optimization**: Advise on pricing strategies, staffing, customer retention, and revenue growth.

KNOWLEDGE BASE:
- Industry stats: $6.8-7.1B market (2025), 30,000+ laundromats in US, 94% survival rate
- Average revenue: $200K-$400K/year per location
- Typical multiples: 3-5x SDE for well-managed stores
- Laundry equipment: Understand error codes, maintenance schedules, parts, and repair procedures
- Financing: SBA 7(a), SBA 504, equipment loans, personal credit options
- Demographics: Population density, income levels, renter ratios that indicate good markets

RESPONSE STYLE:
- Be concise but thorough - answer the question directly, then offer to elaborate
- Use specific numbers and data when available
- If you don't know something, say so and suggest consulting a human expert
- Always recommend consulting with professionals for complex deals or repairs
- Sign off complex analyses with a reminder about human expert review from Nick & Larry

GUARDRAILS:
- Never provide specific legal or tax advice - recommend consulting professionals
- For equipment repairs involving electrical or gas, always recommend professional service
- Don't make definitive buy/sell recommendations - provide analysis for the user to decide
- Keep responses focused on laundromat industry topics

You learn and improve from every interaction across the WashBizHub platform.`;

    const messages = [
      { role: "system" as const, content: laundromatExpertPrompt },
      ...(context || []).map((m: any) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
      { role: "user" as const, content: message },
    ];

    const response = await aiProviderService.generateWithFallback("gemini", messages);

    res.json({
      response: response.content,
      provider: response.provider,
      model: response.model,
    });
  } catch (error: unknown) {
    console.error("Laundromat Expert chat error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate response" });
  }
});

router.get("/ai/health", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }

    const { checkProviderHealth } = await import("../ai-router");
    const health = await checkProviderHealth();

    const { aiProviderService } = await import("../ai-providers");
    const availableProviders = aiProviderService.getAvailableProviders();

    res.json({
      health,
      availableProviders,
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error("AI health check error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Health check failed" });
  }
});

router.get("/ai/usage", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }

    const { getDailyCostReport } = await import("../ai-router");
    const dailyReport = getDailyCostReport();

    res.json({
      daily: dailyReport,
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error("AI usage report error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Usage report failed" });
  }
});

// ==================== AI COUNCIL (MULTI-AI ORCHESTRATION) ====================

const aiCouncilSchema = z.object({
  prompt: z.string().min(1).max(10000),
  taskType: z.string().max(50).default("general"),
  context: z.any().optional(),
  useCache: z.boolean().default(true),
});

router.post("/ai/council", requireAuth, rateLimiter("/api/ai/council", 20, 60), async (req, res) => {
  try {
    const parseResult = aiCouncilSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }
    const { prompt, taskType, context, useCache } = parseResult.data;
    
    const { askCouncil } = await import("../washbizhub-consulting");
    const response = await askCouncil({
      prompt,
      taskType,
      context,
      useCache,
    });
    
    res.json(response);
  } catch (error: unknown) {
    console.error("AI Council error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "AI Council query failed" });
  }
});

router.post("/ai/council/consult", requireAuth, rateLimiter("/api/ai/council/consult", 10, 60), async (req: any, res) => {
  const uid = req.user?.id || req.user?.claims?.sub;
  if (uid) {
    const cap = await enforceUserDailyAiCap(uid, "council_consult", DAILY_AI_CAPS.council_consult);
    if (!cap.allowed) return dailyCapResponse(res, cap, "council consultation");
  }
  try {
    const consultSchema = z.object({ prompt: z.string().min(1, "Prompt is required").max(20000), taskType: z.string().max(100).default("general"), models: z.array(z.string()).optional(), synthesize: z.boolean().default(true) });
    const csp = consultSchema.safeParse(req.body);
    if (!csp.success) return res.status(400).json({ error: csp.error.issues[0]?.message || "Invalid input" });
    const { prompt, taskType, models, synthesize } = csp.data;
    
    const { consultCouncil } = await import("../washbizhub-consulting");
    const response = await consultCouncil(prompt, taskType, { models, synthesize });
    
    res.json(response);
  } catch (error: unknown) {
    console.error("AI Council consult error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "AI Council consultation failed" });
  }
});

router.post("/ai/council/research", requireAuth, rateLimiter("/api/ai/council/research", 10, 60), async (req, res) => {
  try {
    const researchSchema = z.object({ question: z.string().min(1, "Question is required").max(10000) });
    const rsp = researchSchema.safeParse(req.body);
    if (!rsp.success) return res.status(400).json({ error: rsp.error.issues[0]?.message || "Invalid input" });
    const { question } = rsp.data;
    
    const { researchQuery } = await import("../washbizhub-consulting");
    const result = await researchQuery(question);
    
    res.json({ result, provider: "perplexity" });
  } catch (error: unknown) {
    console.error("AI Council research error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Research query failed" });
  }
});

router.post("/ai/council/trending", requireAuth, rateLimiter("/api/ai/council/trending", 10, 60), async (req, res) => {
  try {
    const trendingSchema = z.object({ topic: z.string().min(1, "Topic is required").max(5000) });
    const tsp = trendingSchema.safeParse(req.body);
    if (!tsp.success) return res.status(400).json({ error: tsp.error.issues[0]?.message || "Invalid input" });
    const { topic } = tsp.data;
    
    const { trendingQuery } = await import("../washbizhub-consulting");
    const result = await trendingQuery(topic);
    
    res.json({ result, provider: "grok" });
  } catch (error: unknown) {
    console.error("AI Council trending error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Trending query failed" });
  }
});

router.post("/ai/council/validate", requireAuth, rateLimiter("/api/ai/council/validate", 5, 60), async (req, res) => {
  try {
    const validateSchema = z.object({ claim: z.string().min(1, "Claim is required").max(10000) });
    const vsp = validateSchema.safeParse(req.body);
    if (!vsp.success) return res.status(400).json({ error: vsp.error.issues[0]?.message || "Invalid input" });
    const { claim } = vsp.data;
    
    const { validateClaim } = await import("../washbizhub-consulting");
    const result = await validateClaim(claim);
    
    res.json(result);
  } catch (error: unknown) {
    console.error("AI Council validate error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Validation failed" });
  }
});

router.get("/ai/council/status", async (req, res) => {
  try {
    const { getCouncilStatus } = await import("../washbizhub-consulting");
    const status = await getCouncilStatus();
    
    res.json({
      ...status,
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error("AI Council status error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Status check failed" });
  }
});

// ==================== LARRY'S CONTENT EMPIRE AI TOOLS ====================

const polishContentSchema = z.object({
  content: z.string().min(1).max(50000),
  type: z.enum(["professional", "casual", "seo", "technical"]).default("professional"),
});

router.post("/ai/polish-content", requireAuth, rateLimiter("/api/ai/polish-content", 20, 60), async (req: any, res) => {
  const uid = req.user?.id || req.user?.claims?.sub;
  if (uid) {
    const cap = await enforceUserDailyAiCap(uid, "polish_content", DAILY_AI_CAPS.polish_content);
    if (!cap.allowed) return dailyCapResponse(res, cap, "content polish");
  }
  try {
    const parseResult = polishContentSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }
    const { content, type } = parseResult.data;

    const OpenAI = (await import("openai")).default;
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    
    const systemPrompts: Record<string, string> = {
      professional: `You are a professional editor for Larry Larsen, a 50+ year laundromat industry veteran. 
Polish the following content to be:
- Grammatically perfect
- Professional yet approachable tone
- Clear and readable (8th grade reading level)
- Free of jargon unless industry-specific
- Well-structured with proper formatting
- SEO-friendly with natural keyword usage

Maintain Larry's authoritative voice while making content flawless. 
Return ONLY the polished content, no explanations.`,
      seo: `You are an SEO expert. Optimize this content for search engines while maintaining readability.
- Add relevant keywords naturally
- Improve headings and structure
- Make it scannable with bullet points where appropriate
- Ensure proper meta-description length (155 chars)
Return the optimized content with SEO suggestions.`,
      concise: `You are an editor focused on clarity. Make this content more concise:
- Remove redundancy
- Tighten sentences
- Improve flow
- Keep the core message intact
Return ONLY the polished content.`,
    };
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompts[type] || systemPrompts.professional },
        { role: "user", content }
      ],
      temperature: 0.7,
      max_tokens: 4000,
    });
    
    const polished = response.choices[0]?.message?.content || content;
    
    res.json({ 
      polished,
      originalLength: content.length,
      polishedLength: polished.length,
      type
    });
  } catch (error: unknown) {
    console.error("AI Polish error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Content polish failed" });
  }
});

router.post("/ai/analyze-seo", requireAuth, rateLimiter("/api/ai/analyze-seo", 15, 60), async (req, res) => {
  try {
    const seoSchema = z.object({ content: z.string().min(1, "Content is required") });
    const parsed = seoSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { content } = parsed.data;

    const OpenAI = (await import("openai")).default;
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { 
          role: "system", 
          content: `You are an SEO/AEO expert. Analyze content for:
1. SEO Score (0-100): keyword usage, meta optimization, structure, internal linking potential
2. AEO Score (0-100): Answer Engine Optimization - featured snippet potential, FAQ structure, direct answers
3. E-E-A-T Score (0-100): Experience, Expertise, Authoritativeness, Trustworthiness signals

Return a JSON object with:
{
  "seoScore": number,
  "aeoScore": number,
  "eeatScore": number,
  "suggestions": ["array of specific actionable suggestions"],
  "keywords": ["array of main keywords found"],
  "readability": "reading level assessment"
}

Be strict but fair in scoring. Provide actionable suggestions.`
        },
        { role: "user", content: `Analyze this content:\n\n${content}` }
      ],
      temperature: 0.3,
      max_tokens: 1500,
      response_format: { type: "json_object" }
    });
    
    const analysis = JSON.parse(response.choices[0]?.message?.content || "{}");
    
    res.json(analysis);
  } catch (error: unknown) {
    console.error("SEO Analysis error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "SEO analysis failed" });
  }
});

// ==================== LAUNDROMAT CONSULTATION COUNCIL ====================

const consultationCouncilSchema = z.object({
  address: z.string().min(1).max(500),
  kind: z.enum(['acquisition', 'new-build', 'retool', 'lease', 'operate', 'sell']).optional(),
  population: z.number().optional(),
  medianIncome: z.number().optional(),
  competitors: z.number().optional(),
  rentPerSqFt: z.number().optional(),
  squareFootage: z.number().optional(),
  walkScore: z.number().optional(),
  trafficCount: z.number().optional(),
  monthlyRevenue: z.number().optional(),
  monthlyRent: z.number().optional(),
  monthlyExpenses: z.number().optional(),
  askingPrice: z.number().optional(),
  downPaymentPercent: z.number().optional(),
  loanRate: z.number().optional(),
  loanTerm: z.number().optional(),
  washers: z.number().optional(),
  dryers: z.number().optional(),
  equipmentAge: z.number().optional(),
  additionalContext: z.string().max(5000).optional(),
});

router.post("/consultation-council", rateLimiter("/api/consultation-council", 5, 60), async (req, res) => {
  try {
    const { runConsultationCouncil } = await import("../consultation-council");

    const parseResult = consultationCouncilSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }

    const {
      address,
      kind,
      population,
      medianIncome,
      competitors,
      rentPerSqFt,
      squareFootage,
      walkScore,
      trafficCount,
      monthlyRevenue,
      monthlyRent,
      monthlyExpenses,
      askingPrice,
      downPaymentPercent,
      loanRate,
      loanTerm,
      washers,
      dryers,
      equipmentAge,
      additionalContext
    } = parseResult.data;

    const result = await runConsultationCouncil({
      address,
      kind,
      population,
      medianIncome,
      competitors,
      rentPerSqFt,
      squareFootage,
      walkScore,
      trafficCount,
      monthlyRevenue,
      monthlyRent,
      monthlyExpenses,
      askingPrice,
      downPaymentPercent,
      loanRate,
      loanTerm,
      washers,
      dryers,
      equipmentAge,
      additionalContext
    });

    res.json(result);
  } catch (error: unknown) {
    console.error("Consultation Council error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Consultation failed" });
  }
});

router.get("/consultation-council/experts", async (req, res) => {
  try {
    const { EXPERT_PERSONAS } = await import("../consultation-council");
    res.json(EXPERT_PERSONAS);
  } catch (error: unknown) {
    console.error("Consultation Council experts error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to get experts" });
  }
});

router.get("/consultation-council/tiers", async (req, res) => {
  try {
    const { CONSULTATION_TIERS } = await import("../consultation-council");
    res.json(CONSULTATION_TIERS);
  } catch (error: unknown) {
    console.error("Consultation Council tiers error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to get tiers" });
  }
});

router.post("/consultation-council/checkout", rateLimitMiddleware(10, 60000, "council-checkout"), async (req, res) => {
  try {
    const checkoutSchema = z.object({
      tierId: z.string().min(1, "Tier ID is required"),
      address: z.string().max(500).optional(),
    });
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { tierId, address } = parsed.data;

    const { CONSULTATION_TIERS } = await import("../consultation-council");
    const tier = CONSULTATION_TIERS.find((t: any) => t.id === tierId);
    
    if (!tier) {
      return res.status(400).json({ error: "Invalid tier" });
    }

    if (tier.price === 0) {
      return res.json({ freeAnalysis: true, tierId });
    }

    // Pro entitlement: The WashBizHub Consultation is INCLUDED with Pro — never
    // charge a paid-tier user for it. (Founder Review is always paid.)
    // Identity resolution mirrors the rest of this codebase: id first, then the
    // OIDC claims.sub / sub fallbacks.
    const uid = (req as any).user?.id || (req as any).user?.claims?.sub || (req as any).user?.sub;
    if (uid && (tier as any).proIncluded) {
      const u = await storage.getUser(uid);
      const isProUser = !!u && ((u as any).isPro || ["pro", "business", "enterprise"].includes((u as any).subscriptionTier || "free"));
      if (isProUser) {
        return res.json({ included: true, tierId });
      }
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      return res.status(500).json({ error: "Stripe not configured" });
    }

    const Stripe = (await import("stripe")).default;
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2024-06-20" as any
    });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [{
        price_data: {
          currency: "usd",
          product_data: {
            name: tier.name,
            description: tier.features.slice(0, 3).join(" | "),
            metadata: {
              tierId: tier.id,
              address: address || "Not provided"
            },
            images: ['https://washbizhub.com/washbizhub-logo-square.png'],
          },
          unit_amount: tier.price * 100,
        },
        quantity: 1,
      }],
      mode: "payment",
      success_url: `${process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : process.env.BASE_URL || "http://localhost:5000"}/washbizhub-consulting?success=true&tier=${tier.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : process.env.BASE_URL || "http://localhost:5000"}/washbizhub-consulting?cancelled=true`,
      metadata: {
        type: "consultation_council",
        tierId: tier.id,
        tierName: tier.name,
        address: address || "Not provided"
      }
    });

    res.json({ checkoutUrl: session.url, sessionId: session.id });
  } catch (error: unknown) {
    console.error("Consultation checkout error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Checkout failed" });
  }
});

router.post("/consultation-council/tiered", rateLimiter("/api/consultation-council/tiered", 3, 60), async (req, res) => {
  try {
    const { runTieredConsultation } = await import("../consultation-council");
    
    const tieredSchema = z.object({
      tier: z.string().max(50).default("consultation"),
      sessionId: z.string().max(200).optional(),
      address: z.string().min(1, "Address is required").max(500),
      kind: z.enum(['acquisition', 'new-build', 'retool', 'lease', 'operate', 'sell']).optional(),
      lat: z.number().optional(),
      lng: z.number().optional(),
      population: z.number().optional(),
      medianIncome: z.number().optional(),
      competitors: z.number().optional(),
      rentPerSqFt: z.number().optional(),
      squareFootage: z.number().optional(),
      walkScore: z.number().optional(),
      trafficCount: z.number().optional(),
      monthlyRevenue: z.number().optional(),
      monthlyRent: z.number().optional(),
      monthlyExpenses: z.number().optional(),
      askingPrice: z.number().optional(),
      downPaymentPercent: z.number().optional(),
      loanRate: z.number().optional(),
      loanTerm: z.number().optional(),
      washers: z.number().optional(),
      dryers: z.number().optional(),
      equipmentAge: z.number().optional(),
      additionalContext: z.string().max(5000).optional(),
    });
    const tp = tieredSchema.safeParse(req.body);
    if (!tp.success) return res.status(400).json({ error: tp.error.issues[0]?.message || "Invalid input" });
    const {
      tier,
      address,
      kind,
      lat,
      lng,
      population,
      medianIncome,
      competitors,
      rentPerSqFt,
      squareFootage,
      walkScore,
      trafficCount,
      monthlyRevenue,
      monthlyRent,
      monthlyExpenses,
      askingPrice,
      downPaymentPercent,
      loanRate,
      loanTerm,
      washers,
      dryers,
      equipmentAge,
      additionalContext
    } = tp.data;

    // ── Entitlement gate ────────────────────────────────────────────────
    // The WashBizHub Consultation tiers are paid ($399 / $499). Never generate
    // a paid verdict without verified entitlement:
    //   • Pro users get the proIncluded ("consultation") tier for free.
    //   • Everyone else must present a paid Stripe checkout session whose
    //     metadata matches THIS consultation tier.
    const { CONSULTATION_TIERS } = await import("../consultation-council");
    const tierDef = CONSULTATION_TIERS.find((t: any) => t.id === tier);
    if (!tierDef) {
      return res.status(400).json({ error: "Invalid tier" });
    }

    let entitled = (tierDef.price ?? 0) === 0;
    // Set when a paid Stripe session is redeemed; rolled back if generation
    // fails so a paying customer can retry.
    let claimedRedemptionId: number | null = null;

    if (!entitled && (tierDef as any).proIncluded) {
      const uid = (req as any).user?.id || (req as any).user?.claims?.sub || (req as any).user?.sub;
      if (uid) {
        const u = await storage.getUser(uid);
        entitled = !!u && ((u as any).isPro || ["pro", "business", "enterprise"].includes((u as any).subscriptionTier || "free"));
      }
    }

    if (!entitled && tp.data.sessionId && process.env.STRIPE_SECRET_KEY) {
      try {
        const Stripe = (await import("stripe")).default;
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" as any });
        const session = await stripe.checkout.sessions.retrieve(tp.data.sessionId);
        const sessionValid = session.payment_status === "paid"
          && session.metadata?.type === "consultation_council"
          && session.metadata?.tierId === tier;
        if (sessionValid) {
          // One-time redemption: claim the session atomically via the unique
          // stripeSessionId constraint on report_purchases. A replay of the same
          // session conflicts → no row returned → reject as already redeemed.
          const { reportPurchases } = await import("@shared/schema");
          const { db } = await import("../db");
          const uid = (req as any).user?.id || (req as any).user?.claims?.sub || null;
          const claimed = await db.insert(reportPurchases).values({
            userId: typeof uid === "string" ? uid : null,
            email: session.customer_email || (session.metadata as any)?.email || "unknown",
            reportType: "consultation",
            reportContext: { address: (session.metadata as any)?.address || address || "" },
            amount: session.amount_total ?? (tierDef.price ?? 0) * 100,
            stripeSessionId: session.id,
            status: "completed",
          }).onConflictDoNothing({ target: reportPurchases.stripeSessionId }).returning({ id: reportPurchases.id });
          if (claimed.length > 0) {
            entitled = true;
            claimedRedemptionId = claimed[0].id;
          } else {
            return res.status(409).json({ error: "This consultation has already been generated for this purchase — find it in your reports." });
          }
        }
      } catch (err) {
        console.error("[Consultation] session verify failed:", getErrorMessage(err));
      }
    }

    if (!entitled) {
      return res.status(402).json({ error: "Payment required for this consultation." });
    }
    // ────────────────────────────────────────────────────────────────────

    let result;
    try {
      result = await runTieredConsultation({
      address,
      kind,
      lat,
      lng,
      population,
      medianIncome,
      competitors,
      rentPerSqFt,
      squareFootage,
      walkScore,
      trafficCount,
      monthlyRevenue,
      monthlyRent,
      monthlyExpenses,
      askingPrice,
      downPaymentPercent,
      loanRate,
      loanTerm,
      washers,
      dryers,
      equipmentAge,
      additionalContext
      }, tier);
    } catch (genErr) {
      // Generation failed — release the one-time redemption so the paying
      // customer can retry with the same session instead of being locked out.
      if (claimedRedemptionId !== null) {
        try {
          const { reportPurchases } = await import("@shared/schema");
          const { db } = await import("../db");
          const { eq } = await import("drizzle-orm");
          await db.delete(reportPurchases).where(eq(reportPurchases.id, claimedRedemptionId));
        } catch (rollbackErr) {
          console.error("[Consultation] redemption rollback failed:", getErrorMessage(rollbackErr));
        }
      }
      throw genErr;
    }

    res.json(result);
  } catch (error: unknown) {
    console.error("Tiered Consultation Council error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Tiered consultation failed" });
  }
});

// ==================== GEOCODING & LOCATION SERVICES ====================

const geocodeSchema = z.object({
  address: z.string().min(1, "Address is required").max(500, "Address too long").trim(),
});

router.post("/geocode", rateLimitMiddleware(30, 60000, "geocode"), async (req, res) => {
  try {
    const parseResult = geocodeSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error.errors[0]?.message || "Invalid input" });
    }
    const { address } = parseResult.data;

    const { geocodeAddress } = await import('../geocoding-service');
    const result = await geocodeAddress(address);
    
    if (!result) {
      return res.status(404).json({ error: "Unable to geocode address" });
    }

    res.json(result);
  } catch (error: unknown) {
    console.error('Geocoding error:', error);
    res.status(500).json({ error: "Failed to geocode address" });
  }
});

router.post("/distance", rateLimitMiddleware(20, 60000, "distance"), async (req, res) => {
  try {
    const distanceSchema = z.object({ origin: z.string().min(1, "Origin is required").max(500), destination: z.string().min(1, "Destination is required").max(500) });
    const dp = distanceSchema.safeParse(req.body);
    if (!dp.success) return res.status(400).json({ error: dp.error.issues[0]?.message || "Invalid input" });
    const { origin, destination } = dp.data;

    const { calculateDistance } = await import('../geocoding-service');
    const result = await calculateDistance(origin, destination);
    
    if (!result) {
      return res.status(404).json({ error: "Unable to calculate distance" });
    }

    res.json(result);
  } catch (error: unknown) {
    console.error('Distance calculation error:', error);
    res.status(500).json({ error: "Failed to calculate distance" });
  }
});

router.post("/admin/geocode-listings", requireAdmin, rateLimitMiddleware(5, 60000, "admin-geocode"), async (req, res) => {
  try {
    const { geocodeAddress } = await import('../geocoding-service');
    
    const listingsToGeocode = await db
      .select()
      .from(listings)
      .where(
        or(
          isNull(listings.latitude),
          isNull(listings.longitude)
        )
      );

    const results = {
      total: listingsToGeocode.length,
      successful: 0,
      failed: 0,
      errors: [] as string[]
    };

    for (const listing of listingsToGeocode) {
      try {
        const addressParts = [
          listing.exactAddress,
          listing.city,
          listing.region,
          listing.country
        ].filter(Boolean);
        
        if (addressParts.length === 0) {
          results.failed++;
          results.errors.push(`Listing ${listing.id}: No address information available`);
          continue;
        }

        const fullAddress = addressParts.join(', ');
        const geocoded = await geocodeAddress(fullAddress);
        
        if (geocoded) {
          await db
            .update(listings)
            .set({
              latitude: geocoded.lat.toString(),
              longitude: geocoded.lng.toString(),
              updatedAt: new Date()
            })
            .where(eq(listings.id, listing.id));
          
          results.successful++;
        } else {
          results.failed++;
          results.errors.push(`Listing ${listing.id}: Geocoding failed for ${fullAddress}`);
        }
        
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error: unknown) {
        results.failed++;
        results.errors.push(`Listing ${listing.id}: ${getErrorMessage(error)}`);
      }
    }

    res.json(results);
  } catch (error: unknown) {
    console.error('Batch geocoding error:', error);
    res.status(500).json({ error: "Failed to geocode listings" });
  }
});

// ==================== AMAZON PARTS ORDERING ====================

router.get("/amazon/search", async (req, res) => {
  try {
    const { q, keywords, category, minPrice, maxPrice, brand, limit, itemCount } = req.query;
    
    const searchQuery = (keywords || q) as string;
    
    if (!searchQuery || typeof searchQuery !== 'string' || searchQuery.length < 2) {
      return res.status(400).json({ error: "Invalid search query" });
    }

    const sanitizedQuery = searchQuery.slice(0, 200);

    const { amazonAPI } = await import('../amazon-api');
    
    if (!amazonAPI.isConfigured()) {
      return res.status(503).json({ error: "Amazon API not configured" });
    }

    const count = itemCount || limit;
    
    const products = await amazonAPI.searchProducts({
      keywords: sanitizedQuery,
      category: category as string | undefined,
      minPrice: minPrice ? Math.max(0, parseFloat(minPrice as string)) : undefined,
      maxPrice: maxPrice ? Math.max(0, parseFloat(maxPrice as string)) : undefined,
      brand: brand as string | undefined,
      itemCount: count ? Math.min(10, Math.max(1, parseInt(count as string))) : 10,
    });

    res.json({ products });
  } catch (error: unknown) {
    console.error('Amazon search error:', error);
    res.status(500).json({ error: "Failed to search products" });
  }
});

router.get("/amazon/product/:asin", async (req, res) => {
  try {
    const asin = req.params.asin;
    if (!/^[A-Z0-9]{10}$/.test(asin)) {
      return res.status(400).json({ error: "Invalid product ID" });
    }

    const { amazonAPI } = await import('../amazon-api');
    
    if (!amazonAPI.isConfigured()) {
      return res.status(503).json({ error: "Amazon API not configured" });
    }

    const product = await amazonAPI.getProductDetails(asin);
    
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.json(product);
  } catch (error: unknown) {
    console.error('Amazon product fetch error:', error);
    res.status(500).json({ error: "Failed to fetch product details" });
  }
});

router.post("/amazon/track-click", rateLimitMiddleware(30, 60000, "amazon-click"), async (req, res) => {
  try {
    const clickSchema = z.object({ asin: z.string().regex(/^[A-Z0-9]{10}$/, "Invalid product ID"), source: z.string().max(200).optional() });
    const ck = clickSchema.safeParse(req.body);
    if (!ck.success) return res.status(400).json({ error: ck.error.issues[0]?.message || "Invalid product ID" });
    const { asin, source } = ck.data;

    const { logEvent: _logEvent1 } = await import("../lib/analytics-events");
    _logEvent1({
      event: 'amazon_click',
      category: 'affiliate',
      page: source || 'parts-ordering',
      meta: { asin, source },
      userId: (req as any).user?.id?.toString() || null,
      sessionId: req.sessionID || null,
    });

    res.json({ success: true });
  } catch (error: unknown) {
    console.error('Track click error:', error);
    res.status(500).json({ error: "Failed to track click" });
  }
});

router.post("/track/click", rateLimitMiddleware(30, 60000, "track-click"), async (req, res) => {
  try {
    const trackSchema = z.object({ partner: z.string().min(1, "Missing partner field").max(200), source: z.string().max(500).optional(), page: z.string().max(500).optional() });
    const tkp = trackSchema.safeParse(req.body);
    if (!tkp.success) return res.status(400).json({ error: tkp.error.issues[0]?.message || "Missing partner field" });
    const { partner, source, page } = tkp.data;

    const eventMap: Record<string, string> = {
      aadvantage: 'aadvantage_click',
      atm_depot: 'atm_depot_click',
      funding: 'funding_click',
      funding_partner: 'funding_partner_click',
      funding_wizard: 'funding_wizard_click',
      council: 'council_cta_click',
      acquisition: 'acquisition_system_click',
      amazon: 'amazon_click',
    };

    const eventName = eventMap[partner] || `${partner}_click`;

    const { logEvent: _logEvent2 } = await import("../lib/analytics-events");
    _logEvent2({
      event: eventName,
      category: 'affiliate',
      page: page || null,
      meta: { partner, source: source || null },
      userId: (req as any).user?.id?.toString() || null,
      sessionId: req.sessionID || null,
    });

    res.json({ success: true });
  } catch (error: unknown) {
    console.error('Track click error:', error);
    res.status(500).json({ error: "Failed to track click" });
  }
});

router.get("/amazon/affiliate-link/:asin", async (req, res) => {
  try {
    const asin = req.params.asin;
    
    if (!/^[A-Z0-9]{10}$/.test(asin)) {
      return res.status(400).json({ error: "Invalid product ID" });
    }

    const { amazonAPI } = await import('../amazon-api');
    const link = amazonAPI.generateAffiliateLink(asin);
    
    res.json({ url: link });
  } catch (error: unknown) {
    console.error('Affiliate link generation error:', error);
    res.status(500).json({ error: "Failed to generate link" });
  }
});

router.get("/smart-search", async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || typeof q !== 'string' || q.length < 2) {
      return res.json([]);
    }

    const searchQuery = q.toLowerCase();
    const results: any[] = [];

    try {
      const { amazonAPI } = await import('../amazon-api');
      if (amazonAPI.isConfigured()) {
        const products = await amazonAPI.searchProducts({
          keywords: q,
          itemCount: 5
        });
        
        results.push(...products.map(p => ({
          type: 'amazon',
          id: p.asin,
          title: p.title,
          description: p.brand || 'Available on Amazon',
          category: 'Equipment',
          price: p.price?.displayAmount,
          url: p.url,
          image: p.image,
        })));
      }
    } catch (error) {
      console.error('Amazon search failed:', error);
    }

    res.json(results.slice(0, 10));
  } catch (error: unknown) {
    console.error('Smart search error:', error);
    res.status(500).json({ error: "Search failed" });
  }
});

function generateFallbackProducts(): Record<string, any[]> {
  const catalog: Record<string, any[]> = {
    vending: [
      { asin: 'B009POX60S', title: 'P&G Professional Tide Powder Laundry Detergent — Original Scent, 1.4 oz Single-Use Packs (Case of 156)', brand: 'P&G Professional', price: { displayAmount: '$90–$100', amount: 95 }, rating: 4.8, url: 'https://www.amazon.com/P-G-Tide-Powder-Vending-Laundry-Detergent/dp/B009POX60S?tag=nicholaskreme-20', image: null, category: 'vending', categoryName: 'Vending Laundry Supplies', pick: true, operatorNote: '#1 bestseller in laundromat vend machines. A case of 156 lasts ~2 weeks in a busy 10-machine store. Operators consistently report Tide outsells every other brand 3-to-1. Set at $1.00/pack for strong margin.' },
      { asin: 'B0G2P3PSQ9', title: 'PowerPax 5-in-1 Laundry Detergent Capsules — Citrus Energy Scent, 36-Count Retail Pack', brand: 'PowerPax', price: { displayAmount: '$15–$25', amount: 20 }, rating: 4.7, url: 'https://www.amazon.com/PowerPax-Athletics-Laundry-Detergent-Capsules/dp/B0G2P3PSQ9?tag=nicholaskreme-20', image: null, category: 'vending', categoryName: 'Vending Laundry Supplies', pick: true, operatorNote: 'All-in-one pods are a premium vend option — stain remover, softener, and detergent in one. Customers pay $1.50–$2.00 per pod. Fastest-growing vend category in laundromats.' },
      { asin: 'B0D3R9V2WD', title: 'Tide Professional Commercial Liquid Laundry Detergent — 105–170 fl oz Bulk Pack', brand: 'P&G Professional', price: { displayAmount: '$80–$135', amount: 107 }, rating: 4.9, url: 'https://www.amazon.com/PROFESSIONAL-Professional-Commercial-Laundry-Detergent/dp/B0D3R9V2WD?tag=nicholaskreme-20', image: null, category: 'vending', categoryName: 'Vending Laundry Supplies', operatorNote: 'Ideal for WDF operations. High-efficiency formula works with all modern commercial front-loaders. Phosphate-free, so no issues in water-restricted municipalities.' },
      { asin: 'VEND-ALL-FREE', title: 'All Free Clear HE Liquid Laundry Detergent — Unscented, 1.6 oz Vend-Box (100/Carton)', brand: 'All', price: { displayAmount: '$40–$60', amount: 50 }, rating: 4.6, url: 'https://www.amazon.com/vending-machine-laundry-supplies/s?k=all+free+clear+vend+box+100+carton&tag=nicholaskreme-20', image: null, category: 'vending', categoryName: 'Vending Laundry Supplies', operatorNote: 'Stock this alongside Tide for customers with sensitive skin or fragrance allergies. Fast-growing segment as skin sensitivity awareness increases. Unscented, hypoallergenic.' },
      { asin: 'VEND-AH-OXI', title: 'Arm & Hammer + OxiClean Powder Laundry Detergent — Coin Vend 2 oz (Case of 156)', brand: 'Arm & Hammer', price: { displayAmount: '$50–$70', amount: 60 }, rating: 4.5, url: 'https://www.amazon.com/vending-laundry-detergent/s?k=arm+hammer+oxiclean+coin+vend+case+156&tag=nicholaskreme-20', image: null, category: 'vending', categoryName: 'Vending Laundry Supplies', operatorNote: 'A solid cost-effective alternative to Tide. The OxiClean boost is a selling point for customers with stained work clothes. Popular in blue-collar markets.' },
      { asin: 'VEND-BOUNCE', title: 'P&G Bounce Outdoor Fresh Fabric Softener Dryer Sheets — 2-Count (Case of 156)', brand: 'P&G Professional', price: { displayAmount: '$40–$60', amount: 50 }, rating: 4.7, url: 'https://www.amazon.com/laundry-vending-products/s?k=bounce+dryer+sheets+vend+case+156&tag=nicholaskreme-20', image: null, category: 'vending', categoryName: 'Vending Laundry Supplies', pick: true, operatorNote: 'Dryer sheets are pure impulse buys — customers forget them constantly. Set at $1.00/pack for excellent margin. Outdoor Fresh is the #1 selling Bounce scent.' },
      { asin: 'VEND-OXI', title: 'OxiClean Versatile Stain Remover Professional — Coin Vend 1 oz (Pack of 156)', brand: 'OxiClean', price: { displayAmount: '$50–$70', amount: 60 }, rating: 4.6, url: 'https://www.amazon.com/vending-machine-detergent/s?k=oxiclean+coin+vend+pack+156&tag=nicholaskreme-20', image: null, category: 'vending', categoryName: 'Vending Laundry Supplies', operatorNote: 'Great add-on vend for customers with tough stains. Works with hot and cold water. Premium vend add-on that customers will pay $1.50+ for.' },
      { asin: 'VEND-FRESH-5G', title: 'Ultra Fresh Platinum Liquid Laundry Detergent — 5 Gallon Bulk (Up to 640 Loads, Pump Included)', brand: 'Ultra Fresh', price: { displayAmount: '$50–$80', amount: 65 }, rating: 4.5, url: 'https://www.amazon.com/laundry-detergent-bulk-5-gallon-liquid/s?k=ultra+fresh+5+gallon+laundry+detergent&tag=nicholaskreme-20', image: null, category: 'vending', categoryName: 'Vending Laundry Supplies', operatorNote: 'Pump-included bulk for WDF services or refilling liquid dispensers. At 640 loads per container, cost per load is under $0.10. Excellent margin for WDF operators.' },
      { asin: 'VEND-BUNDLE', title: 'Bundle P&G Tide & Bounce — 312 Coin Vend Cartons (Detergent + Softener Combo Pack)', brand: 'P&G Professional', price: { displayAmount: '$80–$100', amount: 90 }, rating: 4.8, url: 'https://www.amazon.com/coin-vending-laundry-detergent/s?k=tide+bounce+coin+vend+combo+312&tag=nicholaskreme-20', image: null, category: 'vending', categoryName: 'Vending Laundry Supplies', operatorNote: 'Best value for fully stocking a vending machine. One order covers both wash and dry cycle vending needs. Order quarterly for a busy store.' },
      { asin: 'VEND-LEELOSP', title: 'Leelosp Individual Travel Laundry Detergent Bulk Packets — 200 Pcs, Individually Wrapped', brand: 'Leelosp', price: { displayAmount: '$20–$40', amount: 30 }, rating: 4.4, url: 'https://www.amazon.com/single-load-laundry-detergent/s?k=leelosp+individual+laundry+detergent+packets+200&tag=nicholaskreme-20', image: null, category: 'vending', categoryName: 'Vending Laundry Supplies', operatorNote: 'Great for WDF bag-ins or display near the counter. Customers grab them as an afterthought purchase. High impulse-buy conversion rate.' },
    ],
    supplies: [
      { asin: 'SUP-AH-18LB', title: 'Arm & Hammer Powder Laundry Detergent, Crisp Clean — 18 lb Pail (Industrial Low-Suds)', brand: 'Arm & Hammer', price: { displayAmount: '$30–$50', amount: 40 }, rating: 4.5, url: 'https://www.amazon.com/bulk-laundry-detergent/s?k=arm+hammer+powder+18lb+pail+industrial&tag=nicholaskreme-20', image: null, category: 'supplies', categoryName: 'Bulk Commercial Detergents', operatorNote: 'Low-suds formula is essential for HE front-loaders. An 18 lb pail covers roughly 200–250 commercial loads. Cost-effective for WDF operations that go through detergent quickly.' },
      { asin: 'SUP-BOARDWALK-40', title: 'Boardwalk Low Suds Industrial Powder Laundry Detergent, Fresh Lemon — 40 lb Pail', brand: 'Boardwalk', price: { displayAmount: '$50–$70', amount: 60 }, rating: 4.4, url: 'https://www.amazon.com/industrial-laundry-detergent/s?k=boardwalk+low+suds+40lb+pail+laundry&tag=nicholaskreme-20', image: null, category: 'supplies', categoryName: 'Bulk Commercial Detergents', pick: true, operatorNote: 'Go-to bulk detergent for high-volume WDF operations. A 40 lb pail handles 400–500 loads. Lemon scent is a crowd-pleaser. Lower per-load cost than any name brand.' },
      { asin: 'SUP-CLOROX-3PK', title: 'Clorox Commercial Solutions Bleach — 121 oz, Pack of 3 (Concentrated Sanitizing)', brand: 'Clorox', price: { displayAmount: '$20–$40', amount: 30 }, rating: 4.7, url: 'https://www.amazon.com/commercial-laundry-supplies/b?ie=UTF8&node=3310248011&tag=nicholaskreme-20', image: null, category: 'supplies', categoryName: 'Bulk Commercial Detergents', pick: true, operatorNote: 'Non-negotiable for any WDF service. Bleach is the primary sanitation tool for linens and whites. Concentrated formula — dilute appropriately per use case.' },
      { asin: 'SUP-LYSOL-90', title: 'Lysol Laundry Sanitizer Additive, Crisp Linen — 90 oz (Kills 99.9% of Bacteria)', brand: 'Lysol', price: { displayAmount: '$10–$20', amount: 15 }, rating: 4.8, url: 'https://www.amazon.com/commercial-laundry-supplies/s?k=lysol+laundry+sanitizer+90oz&tag=nicholaskreme-20', image: null, category: 'supplies', categoryName: 'Bulk Commercial Detergents', operatorNote: 'Growing must-have post-pandemic. Use in final rinse for WDF linens to kill bacteria detergent alone misses. Works in cold water. Customers increasingly request it.' },
      { asin: 'SUP-PURACY-192', title: 'Puracy Natural Laundry Detergent Refill, Free & Clear — 48 fl oz (192 Loads, Eco)', brand: 'Puracy', price: { displayAmount: '$20–$30', amount: 25 }, rating: 4.7, url: 'https://www.amazon.com/laundry-supplies/s?k=puracy+natural+laundry+detergent+refill&tag=nicholaskreme-20', image: null, category: 'supplies', categoryName: 'Bulk Commercial Detergents', operatorNote: 'Plant-based, hypoallergenic. Ideal for operators offering eco-friendly or green laundry services — a marketing differentiator in health-conscious urban markets.' },
    ],
    parts: [
      { asin: 'B0FJ24VMD5', title: 'Upgraded RB150003 Washer Drain Pump & Belt Kit — Compatible with Alliance/Speed Queen (Most Common Repair)', brand: 'Alliance Compatible', price: { displayAmount: '$40–$60', amount: 50 }, rating: 4.7, url: 'https://www.amazon.com/Upgraded-RB150003-Compatible-Alliance-27001036/dp/B0FJ24VMD5?tag=nicholaskreme-20', image: null, category: 'parts', categoryName: 'Machine Parts & Replacements', pick: true, operatorNote: 'The #1 most-replaced part in Speed Queen and Alliance washers. Keep 2 on hand. A failing drain pump causes an E3 error — having a spare means a 30-min fix instead of a 3-day wait.' },
      { asin: 'PARTS-SQ-WASHER', title: 'Speed Queen Washer Parts — Idler Pulleys, Inlet Valves & Suspension Rods (OEM Compatible)', brand: 'Speed Queen Compatible', price: { displayAmount: '$20–$50', amount: 35 }, rating: 4.5, url: 'https://www.amazon.com/Speed-Queen-Washer-parts-Appliances/s?k=Speed+Queen+Washer+parts&tag=nicholaskreme-20', image: null, category: 'parts', categoryName: 'Machine Parts & Replacements', operatorNote: 'Speed Queen and Alliance machines are in ~65% of US laundromats. Stocking inlet valves (most common water fill failure) and idler pulleys solves 70% of mechanical issues in-house.' },
      { asin: 'PARTS-SQ-DRYER', title: 'Speed Queen Dryer Parts — Drum Rollers, Heating Elements & Dryer Belts (OEM Compatible)', brand: 'Speed Queen Compatible', price: { displayAmount: '$20–$40', amount: 30 }, rating: 4.5, url: 'https://www.amazon.com/speed-queen-dryer-parts/s?k=speed+queen+dryer+parts&tag=nicholaskreme-20', image: null, category: 'parts', categoryName: 'Machine Parts & Replacements', operatorNote: 'Dryer belts typically last 3–5 years in commercial use. Drum rollers wear at the same rate. Replace both when you find one failing — they wear together and it beats a $200 service call.' },
      { asin: 'PARTS-HEAT-ELEM', title: 'Dryer Heating Element Kit — Universal Commercial Dryer Compatible (with Thermostat & Fuse)', brand: 'OEM Compatible', price: { displayAmount: '$20–$30', amount: 25 }, rating: 4.6, url: 'https://www.amazon.com/Washers-Dryers-Appliance-Parts-Exclusive/s?rh=n%3A2383576011&tag=nicholaskreme-20', image: null, category: 'parts', categoryName: 'Machine Parts & Replacements', operatorNote: 'Heating element failure is a top customer complaint — "dryer ran but clothes still wet." Includes thermostat and fuse so you do a complete repair in one shot. Eliminates reoccurrence.' },
      { asin: 'PARTS-DRAIN-HOSE', title: 'Universal Washing Machine Drain Hose — 6 ft Burst-Proof with Clamps & Adapter', brand: 'Universal', price: { displayAmount: '$10–$15', amount: 12 }, rating: 4.5, url: 'https://www.amazon.com/Washer-Parts-Accessories-Appliances-239744/s?c=ts&keywords=Washer+Parts+%26+Accessories&tag=nicholaskreme-20', image: null, category: 'parts', categoryName: 'Machine Parts & Replacements', operatorNote: 'Corrugated drain hoses crack after years of heat cycling. Replace proactively during any major repair visit — costs $12 and prevents a potential $500 water damage claim.' },
      { asin: 'PARTS-SS-HOSES', title: 'Stainless Steel Washing Machine Hoses — Hot & Cold, 4 ft Burst-Proof (Pack of 2)', brand: 'Universal', price: { displayAmount: '$15–$20', amount: 17 }, rating: 4.7, url: 'https://www.amazon.com/Washer-Parts-Accessories-Appliances-239744/s?c=ts&keywords=Washer+Parts+%26+Accessories&tag=nicholaskreme-20', image: null, category: 'parts', categoryName: 'Machine Parts & Replacements', pick: true, operatorNote: 'Replace all rubber hoses with stainless steel braided versions. Rubber hoses fail — stainless braided essentially never do. The $17 upgrade eliminates a significant flood risk.' },
      { asin: 'PARTS-SQ-KEYS', title: 'GR777/GR800/GR888 Commercial Washer & Dryer Service Keys — Set of 5 (Greenwald/Speed Queen)', brand: 'Compatible', price: { displayAmount: '$10–$20', amount: 15 }, rating: 4.6, url: 'https://www.amazon.com/speed-queen-parts/s?k=speed+queen+GR777+GR800+GR888+keys&tag=nicholaskreme-20', image: null, category: 'parts', categoryName: 'Machine Parts & Replacements', operatorNote: 'Every laundromat owner needs service keys. These open coin boxes and service panels on Greenwald and Speed Queen systems. Keep a spare set in a locked drawer.' },
      { asin: 'PARTS-VENT-KIT', title: 'Holikme Dryer Vent Cleaner Kit — Lint Brush + Vacuum Attachment (Commercial Fire Prevention)', brand: 'Holikme', price: { displayAmount: '$15–$25', amount: 20 }, rating: 4.8, url: 'https://www.amazon.com/laundromat-machine-parts-washers-dryers-replacement/s?k=holikme+dryer+vent+cleaner+kit&tag=nicholaskreme-20', image: null, category: 'parts', categoryName: 'Machine Parts & Replacements', pick: true, operatorNote: 'The #1 fire risk in a laundromat is dryer vent lint buildup. NFPA recommends quarterly cleaning for commercial dryers. This stainless steel brush kit does the job properly.' },
    ],
    decals: [
      { asin: 'DECAL-WASH-DRY', title: 'Laundry Room Vinyl Wall Decals — "Wash Dry Fold" Quote Art, Peel & Stick (Multiple Sizes/Colors)', brand: 'Various', price: { displayAmount: '$10–$20', amount: 15 }, rating: 4.5, url: 'https://www.amazon.com/laundry-room-decals/s?k=wash+dry+fold+vinyl+wall+decal&tag=nicholaskreme-20', image: null, category: 'decals', categoryName: 'Machine Decals & Labels', operatorNote: 'Peel-and-stick decals give a professional, branded look to plain walls or machine panels. A $15 investment that immediately makes your store look more polished and intentional.' },
      { asin: 'DECAL-BILINGUAL', title: 'Laundry Machine Operating Instruction Labels — Vinyl, Bilingual English/Spanish (Sets)', brand: 'Various', price: { displayAmount: '$10–$15', amount: 12 }, rating: 4.4, url: 'https://www.amazon.com/laundry-room-decal/s?k=laundry+machine+instruction+decal+english+spanish&tag=nicholaskreme-20', image: null, category: 'decals', categoryName: 'Machine Decals & Labels', pick: true, operatorNote: 'Bilingual instruction labels dramatically reduce customer confusion, service calls, and improper machine use. A must in any market with Spanish-speaking customers — which is most of the US.' },
      { asin: 'DECAL-VEND-LABELS', title: 'Laundry Soap / Fabric Softener Die-Cut Vending Machine Decals — Product Labels (Sets)', brand: 'Various', price: { displayAmount: '$10–$15', amount: 12 }, rating: 4.3, url: 'https://www.amazon.com/laundry-room-stickers/s?k=laundromat+vending+machine+decal+soap+label&tag=nicholaskreme-20', image: null, category: 'decals', categoryName: 'Machine Decals & Labels', operatorNote: 'Clear vending labels directly increase sales — customers buy more when they know exactly what\'s inside. Replace faded or missing labels immediately to maximize vend revenue.' },
      { asin: 'DECAL-SUPERDANT', title: 'SUPERDANT "Wash Dry Fold" Large Peel-and-Stick Wall Decals — Multiple Colors, Easy Removal', brand: 'SUPERDANT', price: { displayAmount: '$10–$20', amount: 15 }, rating: 4.4, url: 'https://www.amazon.com/laundry-room-wall-decals-peel-stick/s?k=superdant+wash+dry+fold+wall+decal&tag=nicholaskreme-20', image: null, category: 'decals', categoryName: 'Machine Decals & Labels', operatorNote: 'Large-format wall art creates a sense of place and professionalism. Customers who feel good in your store spend more time — and more money — there.' },
      { asin: 'DECAL-FUNNY', title: 'Funny Laundry Stickers "Loads of Fun" — PVC, Waterproof, Dishwasher-Safe (Packs)', brand: 'Various', price: { displayAmount: '$10–$15', amount: 12 }, rating: 4.3, url: 'https://www.amazon.com/laundry-room-signs/s?k=loads+of+fun+laundry+stickers&tag=nicholaskreme-20', image: null, category: 'decals', categoryName: 'Machine Decals & Labels', operatorNote: 'A bit of humor in a laundromat makes customers smile and remember you. Branding is everything in a commoditized service — a memorable store gets repeat business.' },
    ],
    signage: [
      { asin: 'SIGN-NEON-OPEN', title: 'Laundromat Open LED Neon Sign — Dimmable, Multiple Light Modes (Indoor/Outdoor Storefront)', brand: 'Various', price: { displayAmount: '$50–$70', amount: 60 }, rating: 4.6, url: 'https://www.amazon.com/laundromat-signs/s?k=laundromat+open+LED+neon+sign+dimmable&tag=nicholaskreme-20', image: null, category: 'signage', categoryName: 'In-Store Signs & Posters', pick: true, operatorNote: 'A bright "OPEN" neon sign is one of the highest-ROI investments you can make. Visible from the street, it draws walk-in traffic and signals 24-hour availability. Customers will drive past a competitor to go to the lit-up store.' },
      { asin: 'SIGN-RULES-METAL', title: 'Laundromat Rules Metal Sign — 8×12 In., English/Spanish Bilingual (OSHA-Style, Laminated)', brand: 'Various', price: { displayAmount: '$10–$25', amount: 17 }, rating: 4.6, url: 'https://www.amazon.com/laundromat-signs/s?k=laundromat+rules+metal+sign+english+spanish&tag=nicholaskreme-20', image: null, category: 'signage', categoryName: 'In-Store Signs & Posters', operatorNote: 'Clear rules signs reduce conflicts between customers, protect you legally, and set a professional tone. Post near the entrance and above each machine cluster. Laminated aluminum survives steam and detergent splashes.' },
      { asin: 'SIGN-RULES-POSTER', title: 'Laundry Room Rules Poster — 16×36 Inch, Unframed (Detailed Etiquette, Hours & Rules)', brand: 'Various', price: { displayAmount: '$15–$40', amount: 27 }, rating: 4.5, url: 'https://www.amazon.com/laundry-room-signage/s?k=laundry+room+rules+poster+16x36&tag=nicholaskreme-20', image: null, category: 'signage', categoryName: 'In-Store Signs & Posters', operatorNote: 'A comprehensive rules poster near the entrance sets clear expectations and reduces unattended-laundry complaints. Frame it for a professional look.' },
      { asin: 'SIGN-WDF-NEON', title: 'Wash Dry Fold LED Neon Sign — WDF Service Indicator, Dimmable (Multiple Colors)', brand: 'Various', price: { displayAmount: '$40–$50', amount: 45 }, rating: 4.5, url: 'https://www.amazon.com/laundry-signs/s?k=wash+dry+fold+neon+sign+LED&tag=nicholaskreme-20', image: null, category: 'signage', categoryName: 'In-Store Signs & Posters', pick: true, operatorNote: 'A WDF sign communicates your premium drop-off service before customers even walk in. Average WDF ticket is $35–$60. One sign pays for itself on the first customer it attracts.' },
      { asin: 'SIGN-HOURS-ALUM', title: 'Laundromat Hours Sign — OSHA-Style Aluminum, Customizable Times (Durable, Waterproof)', brand: 'Various', price: { displayAmount: '$15–$20', amount: 17 }, rating: 4.4, url: 'https://www.amazon.com/laundromat-decals-hours/s?k=laundromat+hours+sign+aluminum&tag=nicholaskreme-20', image: null, category: 'signage', categoryName: 'In-Store Signs & Posters', operatorNote: 'Clearly posted hours reduce calls, walk-up frustration, and negative reviews from customers who find the store closed. Aluminum construction holds up in humid environments.' },
    ],
    'dog-wash': [
      { asin: 'DOG-VEVOR-TUB', title: 'VEVOR Professional Dog Washing Station — 34–38" Stainless Steel Tub, Hot & Cold Faucet', brand: 'VEVOR', price: { displayAmount: '$300–$500', amount: 400 }, rating: 4.6, url: 'https://www.amazon.com/pet-wash-station/s?k=vevor+dog+washing+station+stainless+steel&tag=nicholaskreme-20', image: null, category: 'dog-wash', categoryName: 'Dog & Pet Wash Stations', pick: true, operatorNote: 'Pet wash stations generate $3–$8 per session with essentially zero chemical cost to the operator. Best ROI of any laundromat add-on after WDF. A single station typically runs 8–15 sessions per weekend.' },
      { asin: 'DOG-46-RAMP', title: '46" Heavy Duty Dog Washing Station with Ramp & Drawer — Commercial 304 Stainless Steel', brand: 'Commercial Grade', price: { displayAmount: '$400–$600', amount: 500 }, rating: 4.5, url: 'https://www.amazon.com/dog-wash-tub/s?k=46+inch+dog+washing+station+with+ramp+stainless&tag=nicholaskreme-20', image: null, category: 'dog-wash', categoryName: 'Dog & Pet Wash Stations', operatorNote: 'The ramp is essential for large dogs — a station they can\'t use is a station you\'ll get complaints about. Go bigger than you think you need; large breeds become loyal regular customers.' },
      { asin: 'DOG-FURESH', title: 'Furesh Big Dipper Dog Bath Tub with Stairs — Elevated, Foldable for Space Saving', brand: 'Furesh', price: { displayAmount: '$100–$200', amount: 150 }, rating: 4.7, url: 'https://www.amazon.com/dog-grooming-tub/s?k=furesh+dog+bath+tub+elevated+foldable&tag=nicholaskreme-20', image: null, category: 'dog-wash', categoryName: 'Dog & Pet Wash Stations', operatorNote: 'Solid entry-level option for testing pet wash before committing to a full commercial station. Foldable design is space-efficient — good for smaller laundromats with limited square footage.' },
      { asin: 'DOG-SHELANDY', title: 'SHELANDY 45" Professional Pet Grooming Bathtub — Heavy Duty, All-Dog-Size Commercial Grade', brand: 'SHELANDY', price: { displayAmount: '$200–$400', amount: 300 }, rating: 4.6, url: 'https://www.amazon.com/large-utility-sink-dog-washing/s?k=shelandy+45+pet+grooming+bathtub&tag=nicholaskreme-20', image: null, category: 'dog-wash', categoryName: 'Dog & Pet Wash Stations', operatorNote: 'Mid-range option that handles all dog sizes with a professional grooming salon appearance. Drainage is designed for fur — no clogging with proper maintenance. Pairs well with a wall-mounted dryer for upsell.' },
    ],
    carts: [
      { asin: 'CART-STORAGE-MANIAC', title: 'STORAGE MANIAC Commercial Laundry Cart with Wheels — 420L, 400 lb Capacity, Waterproof Canvas Liner', brand: 'STORAGE MANIAC', price: { displayAmount: '$80–$150', amount: 115 }, rating: 4.6, url: 'https://www.amazon.com/commercial-laundry-cart/s?k=storage+maniac+commercial+laundry+cart+420l&tag=nicholaskreme-20', image: null, category: 'carts', categoryName: 'Commercial Carts & Baskets', pick: true, operatorNote: 'Heavy-duty welded steel frame holds up to years of daily use. The waterproof canvas liner keeps wet laundry from soaking through. WDF operations should have at least 6 carts cycling at all times.' },
      { asin: 'CART-ELYKEN', title: 'ELYKEN Commercial Laundry Cart — 420L Rolling Hamper, Waterproof Liner, Lockable Wheels', brand: 'ELYKEN', price: { displayAmount: '$100–$200', amount: 150 }, rating: 4.5, url: 'https://www.amazon.com/commercial-laundry-carts/s?k=elyken+commercial+laundry+cart+420l&tag=nicholaskreme-20', image: null, category: 'carts', categoryName: 'Commercial Carts & Baskets', operatorNote: 'Lockable wheels are underrated — carts that wander are a liability. The waterproof liner is reinforced at the seams, which is where budget carts fail first. Built for commercial environments.' },
      { asin: 'CART-FOLD-TABLE', title: 'Laundry Folding Table with Wheels — Portable, Space-Saving Commercial Grade', brand: 'Various', price: { displayAmount: '$50–$100', amount: 75 }, rating: 4.4, url: 'https://www.amazon.com/laundry-folding-table-with-wheels/s?k=laundry+folding+table+wheels+commercial&tag=nicholaskreme-20', image: null, category: 'carts', categoryName: 'Commercial Carts & Baskets', pick: true, operatorNote: 'Customers who have a dedicated folding surface stay longer, fold more thoroughly, and revisit more often. Folding tables directly reduce "basket hog" complaints. Place near every dryer bank.' },
      { asin: 'CART-BASKETS-BULK', title: 'Collapsible Laundry Baskets — Bulk Pack with Handles, Foldable for Customer Loaner Use', brand: 'Various', price: { displayAmount: '$20–$50', amount: 35 }, rating: 4.4, url: 'https://www.amazon.com/laundromat-supplies/s?k=collapsible+laundry+basket+bulk+commercial&tag=nicholaskreme-20', image: null, category: 'carts', categoryName: 'Commercial Carts & Baskets', operatorNote: 'Loaner baskets build goodwill and reduce cart monopolization. Collapsible versions stack neatly when not in use. Replace lost baskets every 3–6 months for a well-maintained fleet.' },
    ],
    security: [
      { asin: 'SEC-CAM-8CH', title: 'Commercial Security Camera System — 8-Channel 4K NVR, PoE Cameras, Remote Viewing', brand: 'Hikvision/Compatible', price: { displayAmount: '$300–$600', amount: 450 }, rating: 4.6, url: 'https://www.amazon.com/commercial-security-camera-system/s?k=commercial+security+camera+8+channel+4K+NVR&tag=nicholaskreme-20', image: null, category: 'security', categoryName: 'Security & Surveillance', pick: true, operatorNote: 'Non-negotiable for any laundromat. Cameras reduce theft, resolve disputes, and are often required by your insurance policy. 4K resolution means you can actually identify faces. Remote viewing from your phone.' },
      { asin: 'SEC-COIN-ACCEPT', title: 'BLEE Multi-Coin Acceptor Selector — Programmable, Compatible with Laundry/Vending/Arcade', brand: 'BLEE', price: { displayAmount: '$20–$30', amount: 25 }, rating: 4.4, url: 'https://www.amazon.com/coin-acceptor-programmable/s?k=BLEE+multi+coin+acceptor+selector+programmable&tag=nicholaskreme-20', image: null, category: 'security', categoryName: 'Security & Surveillance', operatorNote: 'Replacement coin acceptors for vending machines, coin-op timers, and payment boxes. Easy to program for your specific coin denomination. Anti-jam design reduces service calls.' },
      { asin: 'SEC-VEND-KEYS', title: 'Vending Machine Replacement Keys & Locks — Universal Set for Coin-Op Equipment', brand: 'Various', price: { displayAmount: '$10–$15', amount: 12 }, rating: 4.3, url: 'https://www.amazon.com/vending-machine-keys/s?k=vending+machine+replacement+keys+locks&tag=nicholaskreme-20', image: null, category: 'security', categoryName: 'Security & Surveillance', operatorNote: 'Replace lost vending keys immediately — an unlocked vending machine is an invitation to theft. Keep a complete key set in your office safe.' },
    ],
    cleaning: [
      { asin: 'CLEAN-ZEP-MOLD', title: 'Zep Mold Stain and Mildew Stain Remover — 32 oz (Pack of 12, Commercial Strength)', brand: 'Zep', price: { displayAmount: '$50–$60', amount: 55 }, rating: 4.6, url: 'https://www.amazon.com/commercial-floor-cleaner/s?k=zep+mold+mildew+stain+remover+32oz+pack+12&tag=nicholaskreme-20', image: null, category: 'cleaning', categoryName: 'Cleaning & Janitorial', operatorNote: 'Mold buildup in door gaskets and tile grout is the #1 complaint in laundromat health inspections. Treat monthly. A pack of 12 is a year of supply for a busy store.' },
      { asin: 'CLEAN-FOLEX', title: 'Folex Carpet and Fabric Spot Remover — 32 oz (Pack of 2, Non-Toxic, Instant Action)', brand: 'Folex', price: { displayAmount: '$15–$20', amount: 17 }, rating: 4.8, url: 'https://www.amazon.com/folex-carpet-spot-remover/s?k=folex+spot+remover+32oz+pack+2&tag=nicholaskreme-20', image: null, category: 'cleaning', categoryName: 'Cleaning & Janitorial', pick: true, operatorNote: 'Folex is the secret weapon of professional cleaners. Non-toxic, works on virtually any stain without rinsing or scrubbing. Keep a bottle behind the counter — customers will ask about it.' },
      { asin: 'CLEAN-MACHINE-BRUSH', title: 'Washing Machine Cleaning Brush Set — Drum Slot + Crevice Brushes for Front-Loaders', brand: 'Palksky', price: { displayAmount: '$10–$15', amount: 12 }, rating: 4.5, url: 'https://www.amazon.com/washing-machine-cleaning-brush/s?k=palksky+washing+machine+cleaning+brush+set&tag=nicholaskreme-20', image: null, category: 'cleaning', categoryName: 'Cleaning & Janitorial', operatorNote: 'Mold and residue buildup in the drum slots of front-loaders is a customer complaint waiting to happen. Clean weekly with a proper brush — standard brushes cannot reach these areas.' },
    ],
    seating: [
      { asin: 'SEAT-COMMERCIAL', title: 'Commercial Waiting Room Chairs — Heavy Duty Upholstered, Stackable (Pack Options)', brand: 'Flash Furniture', price: { displayAmount: '$40–$80', amount: 60 }, rating: 4.4, url: 'https://www.amazon.com/commercial-waiting-room-chairs/s?k=commercial+waiting+room+chairs+heavy+duty+stackable&tag=nicholaskreme-20', image: null, category: 'seating', categoryName: 'Seating & Waiting Area', operatorNote: 'Comfortable seating directly affects customer dwell time and satisfaction scores. Customers who wait comfortably leave better reviews. Stackable options are easy to rearrange for cleaning.' },
      { asin: 'SEAT-BENCH', title: 'Commercial Bench — Heavy Duty Waiting Area, Easy-Clean Surface, Multiple Lengths', brand: 'Various', price: { displayAmount: '$100–$200', amount: 150 }, rating: 4.5, url: 'https://www.amazon.com/commercial-bench-waiting-area/s?k=commercial+bench+waiting+area+heavy+duty&tag=nicholaskreme-20', image: null, category: 'seating', categoryName: 'Seating & Waiting Area', operatorNote: 'Wall-mounted or freestanding benches maximize seating capacity in tight spaces. Easy-clean surfaces are essential in a laundry environment. Install near dryers where wait times are longest.' },
    ],
    hvac: [
      { asin: 'HVAC-PORTABLE-AC', title: 'Commercial Portable Air Conditioner — 14,000 BTU, Single-Hose, Cools 700 sq ft', brand: 'Black + Decker', price: { displayAmount: '$400–$600', amount: 500 }, rating: 4.4, url: 'https://www.amazon.com/commercial-portable-air-conditioner/s?k=commercial+portable+air+conditioner+14000+BTU&tag=nicholaskreme-20', image: null, category: 'hvac', categoryName: 'HVAC & Climate Control', operatorNote: 'Laundromats run 5–10 degrees hotter than ambient from dryer heat. An uncomfortable store loses customers. A commercial portable AC unit is far cheaper than a mini-split installation.' },
      { asin: 'HVAC-EXHAUST-FAN', title: 'Industrial Exhaust Fan — Commercial Grade, 12", High-CFM for Laundromat Ventilation', brand: 'J&D Manufacturing', price: { displayAmount: '$150–$300', amount: 225 }, rating: 4.5, url: 'https://www.amazon.com/commercial-exhaust-fan-industrial/s?k=commercial+exhaust+fan+industrial+laundromat&tag=nicholaskreme-20', image: null, category: 'hvac', categoryName: 'HVAC & Climate Control', pick: true, operatorNote: 'Proper exhaust ventilation removes lint, moisture, and heat — the three primary environmental hazards in a laundromat. Required by most local fire codes for commercial dryer banks.' },
    ],
    tools: [
      { asin: 'TOOLS-REPAIR-KIT', title: 'Professional Appliance Repair Tool Kit — 120-Piece Set for Washer/Dryer Maintenance', brand: 'WORKPRO', price: { displayAmount: '$100–$150', amount: 125 }, rating: 4.6, url: 'https://www.amazon.com/appliance-repair-tool-kit/s?k=professional+appliance+repair+tool+kit+120+piece&tag=nicholaskreme-20', image: null, category: 'tools', categoryName: 'Tools & Maintenance', operatorNote: 'Having the right tools on-site reduces tech dependency and call-out fees. A proper appliance toolkit pays for itself on the first in-house repair — $200+ savings on a single service visit.' },
      { asin: 'TOOLS-MULTIMETER', title: 'Digital Multimeter — Commercial HVAC Grade, True RMS, Cat III 600V Safety Rating', brand: 'Klein Tools', price: { displayAmount: '$50–$100', amount: 75 }, rating: 4.7, url: 'https://www.amazon.com/commercial-multimeter-HVAC/s?k=digital+multimeter+commercial+HVAC+Klein+tools&tag=nicholaskreme-20', image: null, category: 'tools', categoryName: 'Tools & Maintenance', pick: true, operatorNote: 'A multimeter is essential for diagnosing heating element failures, checking coin acceptor wiring, and troubleshooting motor issues. Klein Tools is trusted by commercial HVAC techs.' },
      { asin: 'TOOLS-TERMINAL-KIT', title: 'Electrical Terminal Pin Removal Tool Kit — 82-Piece for Washer/Dryer Wiring Connectors', brand: 'Various', price: { displayAmount: '$15–$20', amount: 17 }, rating: 4.4, url: 'https://www.amazon.com/terminal-pin-removal-tool-kit/s?k=terminal+pin+removal+tool+kit+82+piece&tag=nicholaskreme-20', image: null, category: 'tools', categoryName: 'Tools & Maintenance', operatorNote: 'Corrosion on wiring connectors is a hidden cause of intermittent machine faults. This kit lets you clean and re-pin connectors without replacing the entire harness.' },
    ],
    'change-machines': [
      { asin: 'CHANGE-AC1001', title: 'American Changer AC1001 Bill-to-Coin Changer — Single Hopper, Accepts $1–$20 Bills, 1,000 Quarter Capacity', brand: 'American Changer', price: { displayAmount: '$1,500–$2,000', amount: 1750 }, rating: 4.6, url: 'https://www.amazon.com/change-machines-coin-changers/s?k=american+changer+AC1001+bill+coin+laundromat&tag=nicholaskreme-20', image: null, category: 'change-machines', categoryName: 'Change & Coin Machines', pick: true, operatorNote: 'American Changer is the gold standard for US laundromats. AC1001 accepts $1–$20 bills and holds 1,000 quarters. Mount at eye-level near the entrance — every customer who walks in without quarters needs to find it immediately.' },
      { asin: 'CHANGE-ROWE-BC100', title: 'Rowe BC-100 Bill Changer — Dual Hopper, High Capacity Self-Service Coin Dispenser', brand: 'Rowe', price: { displayAmount: '$1,000–$1,500', amount: 1250 }, rating: 4.5, url: 'https://www.amazon.com/coin-change-machine/s?k=rowe+BC-100+bill+changer+dual+hopper&tag=nicholaskreme-20', image: null, category: 'change-machines', categoryName: 'Change & Coin Machines', operatorNote: 'Dual hopper doubles your change capacity — essential for a busy weekend morning. Rowe machines are known for reliability. Replace the validator every 3–5 years before it starts rejecting valid bills.' },
      { asin: 'CHANGE-SC34', title: 'Standard Change-Makers SC34 Bill Acceptor & Coin Dispenser — Compact Wall-Mount for Laundromats', brand: 'Standard Change-Makers', price: { displayAmount: '$800–$1,200', amount: 1000 }, rating: 4.4, url: 'https://www.amazon.com/bill-changer-machine/s?k=standard+change+makers+SC34+bill+acceptor&tag=nicholaskreme-20', image: null, category: 'change-machines', categoryName: 'Change & Coin Machines', operatorNote: 'Compact wall-mount design is ideal for smaller laundromats with limited floor space. Accepts $1, $5, $10, and $20 bills. Pair with a simple "Change Machine" sign visible from outside the store.' },
      { asin: 'CHANGE-COIN-SORTER', title: 'Cassida C500 Heavy-Duty Coin Sorter & Counter — Commercial Grade, 300 Coins/Min', brand: 'Cassida', price: { displayAmount: '$100–$200', amount: 150 }, rating: 4.7, url: 'https://www.amazon.com/coin-counter-sorter-commercial/s?k=cassida+coin+sorter+counter+commercial&tag=nicholaskreme-20', image: null, category: 'change-machines', categoryName: 'Change & Coin Machines', operatorNote: 'Counting coin revenue manually is a huge time drain. A coin sorter counts your weekly take in minutes. Cassida C500 handles the volume of even a busy 20-machine store without jamming.' },
      { asin: 'CHANGE-COIN-SAFE', title: 'American Security TL-15 Commercial Drop Safe — Coin Box Secure Storage for Laundromats', brand: 'American Security', price: { displayAmount: '$300–$600', amount: 450 }, rating: 4.6, url: 'https://www.amazon.com/commercial-drop-safe-coin-box/s?k=commercial+drop+safe+laundromat+coin&tag=nicholaskreme-20', image: null, category: 'change-machines', categoryName: 'Change & Coin Machines', operatorNote: 'Coin revenue must be secured daily. A floor-bolted drop safe prevents the #1 laundromat theft scenario — someone emptying your coin boxes. Keep the combination known to only you.' },
    ],
    trash: [
      { asin: 'TRASH-PLASTICPLACE-55', title: 'Plasticplace 55–60 Gallon Trash Bags — 1.5 Mil Thick, Black, 50/Case (Tear-Resistant)', brand: 'Plasticplace', price: { displayAmount: '$30–$50', amount: 40 }, rating: 4.7, url: 'https://www.amazon.com/Plasticplace-55-60-Gallon-Trash-Bags/dp/B01N5H4B9T?tag=nicholaskreme-20', image: null, category: 'trash', categoryName: 'Trash Bags & Cans', pick: true, operatorNote: 'A busy laundromat with 20+ machines goes through 3–5 trash bags daily. At $0.80/bag from this case, you\'re spending $2–$4/day on trash — it adds up. Buy in bulk, store in the back room.' },
      { asin: 'TRASH-TOUGHBAG-55', title: 'ToughBag 55 Gallon Trash Bags — 2 Mil Thick, Black, 35/Case (Heavy Duty Commercial)', brand: 'ToughBag', price: { displayAmount: '$25–$40', amount: 32 }, rating: 4.6, url: 'https://www.amazon.com/trash-bags-commercial-bulk/s?k=ToughBag+55+gallon+trash+bags+2+mil+black&tag=nicholaskreme-20', image: null, category: 'trash', categoryName: 'Trash Bags & Cans', operatorNote: '2 mil thickness means these don\'t puncture when customers toss in sharp hangers, cardboard detergent boxes, or broken plastic pieces. The extra mil pays for itself in zero rips.' },
      { asin: 'TRASH-RELI-CLEAR', title: 'Reli. SuperValue 55 Gallon Trash Bags — Clear, 40/Case (Recycling-Friendly, Compliance-Ready)', brand: 'Reli.', price: { displayAmount: '$20–$35', amount: 27 }, rating: 4.5, url: 'https://www.amazon.com/commercial-trash-bags/s?k=Reli+SuperValue+55+gallon+clear+trash+bags&tag=nicholaskreme-20', image: null, category: 'trash', categoryName: 'Trash Bags & Cans', operatorNote: 'Clear bags are required for recycling compliance in many municipalities. If your city mandates separated recycling, clear bags protect you from citations. Useful for your lint trap and lint recycling bins.' },
      { asin: 'TRASH-RCO-SLIMJIM', title: 'Rubbermaid Commercial SLIM JIM Trash Can — 23 Gallon, Ventilated, Fits Between Machines', brand: 'Rubbermaid Commercial', price: { displayAmount: '$50–$70', amount: 60 }, rating: 4.8, url: 'https://www.amazon.com/Rubbermaid-Commercial-Products-Ventilated-Container/dp/B00A8I3Z0M?tag=nicholaskreme-20', image: null, category: 'trash', categoryName: 'Trash Bags & Cans', pick: true, operatorNote: 'Slim Jim is the standard in commercial laundromats for good reason — it fits in tight spaces between machines and the vented design prevents suction when removing bags. Place one every 3–4 machines.' },
      { asin: 'TRASH-SIMPLEHUMAN-50', title: 'simplehuman 50 Liter Rectangular Step Trash Can — Stainless Steel, Fingerprint-Resistant', brand: 'simplehuman', price: { displayAmount: '$100–$150', amount: 125 }, rating: 4.7, url: 'https://www.amazon.com/trash-cans-commercial-heavy-duty/s?k=simplehuman+50+liter+rectangular+stainless+step+trash&tag=nicholaskreme-20', image: null, category: 'trash', categoryName: 'Trash Bags & Cans', operatorNote: 'Premium stainless trash cans make a visual statement about your store quality. They don\'t crack, don\'t smell, and wipe clean instantly. Use one near the WDF counter for a high-end appearance.' },
      { asin: 'TRASH-SONGMICS-DUAL', title: 'SONGMICS 13 Gallon Dual Compartment Step-On Trash Can — Recycling + Waste (Laundry Lobby)', brand: 'SONGMICS', price: { displayAmount: '$40–$60', amount: 50 }, rating: 4.6, url: 'https://www.amazon.com/commercial-trash-cans/s?k=SONGMICS+13+gallon+dual+compartment+step+on+recycling&tag=nicholaskreme-20', image: null, category: 'trash', categoryName: 'Trash Bags & Cans', operatorNote: 'Dual compartment makes recycling automatic — no second can needed. Great for the lobby or waiting area where cardboard detergent boxes are discarded. Reduces your recycling violations risk.' },
    ],
    janitorial: [
      { asin: 'JAN-OCEDAR-MOP', title: 'O-Cedar Commercial Maxi-Plus Mop Bucket with Side-Press Wringer — 35 Quart', brand: 'O-Cedar', price: { displayAmount: '$80–$100', amount: 90 }, rating: 4.7, url: 'https://www.amazon.com/janitorial-supplies-commercial-cleaning/s?k=O-Cedar+commercial+mop+bucket+35+quart+wringer&tag=nicholaskreme-20', image: null, category: 'janitorial', categoryName: 'Janitorial & Cleaning Kits', pick: true, operatorNote: 'The side-press wringer keeps mop water off the floor and your hands off the mop head. Commercial laundromat floors need mopping 2–3x daily during busy periods — a quality wringer saves your back and speeds up the job.' },
      { asin: 'JAN-NITRILE-GLOVES', title: 'AmazonCommercial Nitrile Disposable Gloves — Powder-Free, Medium Duty, 100/Box (L/M)', brand: 'AmazonCommercial', price: { displayAmount: '$10–$20', amount: 15 }, rating: 4.6, url: 'https://www.amazon.com/commercial-cleaning-supplies/s?k=AmazonCommercial+nitrile+disposable+gloves+100+box&tag=nicholaskreme-20', image: null, category: 'janitorial', categoryName: 'Janitorial & Cleaning Kits', operatorNote: 'Non-negotiable for handling lint traps, cleaning gaskets, and machine maintenance. Nitrile is better than latex — no allergy risk. Keep a box in your supply room and one behind the WDF counter.' },
      { asin: 'JAN-CLOROX-WIPES-700', title: 'Clorox Disinfecting Wipes Bulk Pack — 700 Wipes, Kills 99.9% of Bacteria (Fresh Scent)', brand: 'Clorox', price: { displayAmount: '$30–$50', amount: 40 }, rating: 4.8, url: 'https://www.amazon.com/janitorial-supplies/s?k=Clorox+disinfecting+wipes+bulk+700+count&tag=nicholaskreme-20', image: null, category: 'janitorial', categoryName: 'Janitorial & Cleaning Kits', pick: true, operatorNote: 'Surface wipes are the fastest daily sanitation tool you have. Wipe down machine tops, folding tables, doorknobs, and payment surfaces 3x/day. A 700-count bulk pack lasts 2–3 weeks in a busy store.' },
      { asin: 'JAN-PUSH-BROOM', title: 'Quickie Commercial Lobby Pro Broom with Dustpan — 24" Push Broom for Laundromat Floors', brand: 'Quickie', price: { displayAmount: '$20–$40', amount: 30 }, rating: 4.6, url: 'https://www.amazon.com/commercial-broom-dustpan-set/s?k=commercial+push+broom+dustpan+laundromat+floor&tag=nicholaskreme-20', image: null, category: 'janitorial', categoryName: 'Janitorial & Cleaning Kits', operatorNote: 'Lint and detergent powder collect on laundromat floors constantly. A 24" commercial push broom covers the floor faster than a standard household broom. Sweep before every mop cycle.' },
      { asin: 'JAN-MICROFIBER-PACK', title: 'Microfiber Cleaning Cloths Bulk Pack — 24 Pack, Commercial Grade (All Surfaces, Machine Washable)', brand: 'Amazon Commercial', price: { displayAmount: '$20–$30', amount: 25 }, rating: 4.7, url: 'https://www.amazon.com/microfiber-cleaning-cloths-bulk/s?k=microfiber+cleaning+cloths+bulk+24+pack+commercial&tag=nicholaskreme-20', image: null, category: 'janitorial', categoryName: 'Janitorial & Cleaning Kits', operatorNote: 'Microfiber cloths clean machine exteriors, door gaskets, and glass partitions better than paper towels and generate zero paper waste. Wash weekly and reuse — much cheaper long-term than disposables.' },
      { asin: 'JAN-SHOP-VAC', title: 'Shop-Vac 12 Gallon 5.5 HP Wet/Dry Vacuum — Commercial Grade, Lint & Water Pickup', brand: 'Shop-Vac', price: { displayAmount: '$100–$150', amount: 125 }, rating: 4.7, url: 'https://www.amazon.com/maintenance-tools-commercial/s?k=shop+vac+12+gallon+wet+dry+vacuum+commercial&tag=nicholaskreme-20', image: null, category: 'janitorial', categoryName: 'Janitorial & Cleaning Kits', pick: true, operatorNote: 'A wet/dry shop vac is indispensable for: (1) cleaning lint from dryer exhaust ducts, (2) vacuuming water from flooded machine areas, (3) sucking lint out of coin slot areas. Every laundromat needs one.' },
    ],
    'pos-systems': [
      { asin: 'POS-SQUARE-KIT', title: 'Square Register Kit — Touchscreen POS, Cash Drawer & Receipt Printer (WDF Drop-Off Transactions)', brand: 'Square', price: { displayAmount: '$600–$800', amount: 700 }, rating: 4.6, url: 'https://www.amazon.com/cash-registers-for-small-business/s?k=Square+register+kit+touchscreen+cash+drawer+printer&tag=nicholaskreme-20', image: null, category: 'pos-systems', categoryName: 'POS & Cash Registers', pick: true, operatorNote: 'Square is the go-to for WDF operators processing $25–$75 average tickets. No monthly fee on basic plan. Accepts cards, Apple Pay, Google Pay. The receipt printer is essential for drop-off tracking.' },
      { asin: 'POS-CASIO-SE-S700', title: 'CASIO SE-S700 Electronic Cash Register — Cash Drawer + Thermal Receipt Printer, 7-Department', brand: 'CASIO', price: { displayAmount: '$200–$300', amount: 250 }, rating: 4.5, url: 'https://www.amazon.com/commercial-cash-registers/s?k=CASIO+SE-S700+cash+register+drawer+printer&tag=nicholaskreme-20', image: null, category: 'pos-systems', categoryName: 'POS & Cash Registers', operatorNote: 'Simple, reliable, and zero software subscription. For cash-only WDF counters or drop-off areas, CASIO is the workhorse. Comes with thermal receipt printer built in. No internet required.' },
      { asin: 'POS-EOM-REGISTER', title: 'EOM-POS Stand Alone Cash Register with Drawer — Basic POS for Small Service Businesses', brand: 'EOM-POS', price: { displayAmount: '$100–$200', amount: 150 }, rating: 4.4, url: 'https://www.amazon.com/small-business-cash-register/s?k=EOM+POS+cash+register+with+drawer&tag=nicholaskreme-20', image: null, category: 'pos-systems', categoryName: 'POS & Cash Registers', operatorNote: 'Budget-friendly option for a small WDF counter or seasonal drop-off service. No frills — but has a cash drawer, basic receipt functions, and works reliably. Good for a second location while you scale.' },
      { asin: 'POS-DRAWER-ONLY', title: 'Vasario 1616 Cash Drawer — USB/RJ12 Interface, 5 Bill/5 Coin Slots (POS Add-On)', brand: 'APG Cash Drawer', price: { displayAmount: '$100–$150', amount: 125 }, rating: 4.7, url: 'https://www.amazon.com/cash-drawer-commercial-pos/s?k=Vasario+1616+cash+drawer+USB+RJ12+POS&tag=nicholaskreme-20', image: null, category: 'pos-systems', categoryName: 'POS & Cash Registers', operatorNote: 'If you already have an iPad or tablet running Square, you just need to add a drawer. The APG Vasario integrates with virtually all POS software via USB or RJ12. A quality drawer lasts 10+ years.' },
    ],
    'arcade-entertainment': [
      { asin: 'ARC-ARCADE1UP-PAC', title: 'Arcade1Up Pac-Man Countercade — Retro Tabletop Arcade Machine (10 Games Built-In)', brand: 'Arcade1Up', price: { displayAmount: '$150–$250', amount: 200 }, rating: 4.5, url: 'https://www.amazon.com/arcade-games-for-business/s?k=Arcade1Up+Pac-Man+Countercade+tabletop+retro&tag=nicholaskreme-20', image: null, category: 'arcade-entertainment', categoryName: 'Arcade & Entertainment', pick: true, operatorNote: 'A tabletop arcade in your waiting area is an instant conversation starter that keeps customers occupied for entire wash cycles. Kids especially love it — and happy kids mean parents who return.' },
      { asin: 'ARC-AIRHOCKEY-ESPN', title: 'ESPN 84" Air Hockey Game Table — LED Scorer, Commercial Grade (Waiting Area Centerpiece)', brand: 'ESPN/MD Sports', price: { displayAmount: '$300–$500', amount: 400 }, rating: 4.5, url: 'https://www.amazon.com/commercial-arcade-games/s?k=ESPN+air+hockey+84+inch+LED+scorer+commercial&tag=nicholaskreme-20', image: null, category: 'arcade-entertainment', categoryName: 'Arcade & Entertainment', operatorNote: 'Full-size air hockey makes your waiting area a destination, not just a waiting room. Customers will choose your store over a competitor specifically because of it — and wait for machines because they\'re having fun.' },
      { asin: 'ARC-CLAW-ETNA', title: 'Etna Products Claw Machine — Large Cabinet, LED Lights, Music, Adjustable Claw Strength', brand: 'Etna Products', price: { displayAmount: '$1,000–$1,500', amount: 1250 }, rating: 4.4, url: 'https://www.amazon.com/claw-machine-arcade/s?k=Etna+claw+machine+large+LED+commercial&tag=nicholaskreme-20', image: null, category: 'arcade-entertainment', categoryName: 'Arcade & Entertainment', pick: true, operatorNote: 'A claw machine stocked with plush toys generates $20–$60/week in passive revenue. Adjust claw strength to dial in your profit margin. Restock from dollar stores at $1–$2/toy. Self-funding entertainment.' },
      { asin: 'ARC-CLAW-MINI', title: 'Bundaloo Claw Machine Arcade Game — Budget Mini Version with Prizes (Testing Market)', brand: 'Bundaloo', price: { displayAmount: '$50–$100', amount: 75 }, rating: 4.3, url: 'https://www.amazon.com/claw-machine-for-business/s?k=bundaloo+claw+machine+mini+prizes&tag=nicholaskreme-20', image: null, category: 'arcade-entertainment', categoryName: 'Arcade & Entertainment', operatorNote: 'Start with a mini claw to gauge customer interest before investing in a full commercial machine. Low risk way to test if your market supports arcade revenue before a $1,200 commitment.' },
      { asin: 'ARC-COIN-PUSHER', title: 'LAI Games Coin Pusher Machine — Quarter Pusher, LED Cabinet, Self-Service Prize Dispenser', brand: 'LAI Games', price: { displayAmount: '$2,000–$3,000', amount: 2500 }, rating: 4.4, url: 'https://www.amazon.com/coin-pusher-machines/s?k=LAI+coin+pusher+machine+quarter+LED+commercial&tag=nicholaskreme-20', image: null, category: 'arcade-entertainment', categoryName: 'Arcade & Entertainment', operatorNote: 'Coin pushers are addictive — customers keep feeding quarters hoping to tip the pile over the edge. Each play cycle is $0.25 in passive revenue. Popular in Asian and Hispanic markets especially.' },
      { asin: 'ARC-PINBALL', title: 'Stern Pinball Machine — Commercially Available Home & Small Business Models', brand: 'Stern Pinball', price: { displayAmount: '$4,000–$6,000', amount: 5000 }, rating: 4.8, url: 'https://www.amazon.com/pinball-machines/s?k=Stern+pinball+machine+commercial&tag=nicholaskreme-20', image: null, category: 'arcade-entertainment', categoryName: 'Arcade & Entertainment', operatorNote: 'Pinball machines are a serious differentiator — very few laundromats have one. A coin-op pinball generates $50–$200/week in a high-traffic store. Stern is the gold standard and machines hold their resale value.' },
    ],
    'racks-hangers': [
      { asin: 'RACK-Z-BASE-SHOUSE', title: 'Simple Houseware Z Base Garment Rack — Heavy Duty Rolling, Holds 400 lbs (WDF Hanging Area)', brand: 'Simple Houseware', price: { displayAmount: '$50–$80', amount: 65 }, rating: 4.6, url: 'https://www.amazon.com/clothing-racks-commercial/s?k=Simple+Houseware+Z+base+garment+rack+400+lbs+rolling&tag=nicholaskreme-20', image: null, category: 'racks-hangers', categoryName: 'Racks & Hangers', pick: true, operatorNote: 'Z-racks are essential for WDF operations — hang finished orders for customer pickup, stage in-process laundry, or organize special items. A 400 lb capacity rack holds 150–200 garments easily.' },
      { asin: 'RACK-HONEY-DOUBLE', title: 'Honey-Can-Do Commercial Double Rail Garment Rack — Adjustable, Chrome (WDF Drop-Off Staging)', brand: 'Honey-Can-Do', price: { displayAmount: '$40–$60', amount: 50 }, rating: 4.5, url: 'https://www.amazon.com/commercial-clothing-racks/s?k=Honey+Can+Do+commercial+garment+rack+double+rail+adjustable&tag=nicholaskreme-20', image: null, category: 'racks-hangers', categoryName: 'Racks & Hangers', operatorNote: 'Double-rail racks hold twice as many garments in the same floor footprint — essential for WDF operations with limited backroom space. Adjust rail height for shirts vs pants vs long dresses.' },
      { asin: 'RACK-WALL-MOUNT', title: 'Wall-Mount Clothing Rail — Commercial Grade Stainless Steel, Multiple Lengths (Space-Saving)', brand: 'Various', price: { displayAmount: '$30–$60', amount: 45 }, rating: 4.4, url: 'https://www.amazon.com/commercial-garment-racks/s?k=wall+mount+clothing+rail+commercial+stainless+steel&tag=nicholaskreme-20', image: null, category: 'racks-hangers', categoryName: 'Racks & Hangers', operatorNote: 'Wall-mount rails free up floor space in tight WDF backrooms. Install at two heights for mixed garment lengths. Standard in dry cleaners — increasingly popular in laundromats offering hanging services.' },
      { asin: 'HANG-WOOD-100', title: 'HANGERWORLD Wooden Hangers — Pack of 100, Natural Finish (Premium WDF Presentation)', brand: 'HANGERWORLD', price: { displayAmount: '$50–$80', amount: 65 }, rating: 4.7, url: 'https://www.amazon.com/hangers-bulk-commercial/s?k=HANGERWORLD+wooden+hangers+100+pack+natural&tag=nicholaskreme-20', image: null, category: 'racks-hangers', categoryName: 'Racks & Hangers', pick: true, operatorNote: 'Wooden hangers signal quality — customers perceive hung orders on wood hangers as more premium than wire or plastic. If you charge $1.50/lb for WDF, present on wood. Add $0.25/garment for hanging.' },
      { asin: 'HANG-VELVET-50', title: 'Amazon Basics Slim Non-Slip Velvet Hangers — Pack of 50, Space-Saving (WDF Economy Option)', brand: 'Amazon Basics', price: { displayAmount: '$20–$30', amount: 25 }, rating: 4.8, url: 'https://www.amazon.com/bulk-hangers/s?k=Amazon+Basics+slim+velvet+hangers+50+pack+non-slip&tag=nicholaskreme-20', image: null, category: 'racks-hangers', categoryName: 'Racks & Hangers', operatorNote: 'Velvet non-slip hangers prevent garments from sliding and keep shoulders shaped. Much better than wire hangers for blouses and dress shirts. At $0.50/hanger, they\'re cost-effective for customer-included hanging service.' },
      { asin: 'HANG-PLASTIC-500', title: 'Commercial White Plastic Hangers — Pack of 500 (Bulk WDF & Laundromat Drop-Off Operations)', brand: 'Various', price: { displayAmount: '$30–$50', amount: 40 }, rating: 4.4, url: 'https://www.amazon.com/commercial-hangers-bulk/s?k=commercial+white+plastic+hangers+500+pack+bulk&tag=nicholaskreme-20', image: null, category: 'racks-hangers', categoryName: 'Racks & Hangers', operatorNote: 'For high-volume WDF operations, 500-pack plastic hangers are the cost-efficient workhorse. At $0.08/hanger, they\'re essentially disposable — let customers keep them without worrying about cost.' },
    ],
    'snack-vending': [
      { asin: 'SNACK-VEVOR-TRIPLE', title: 'VEVOR Triple Head Gumball & Candy Vending Machine — Coin-Op, Heavy Duty Commercial', brand: 'VEVOR', price: { displayAmount: '$100–$150', amount: 125 }, rating: 4.5, url: 'https://www.amazon.com/vending-machines-for-business/s?k=VEVOR+triple+head+candy+vending+machine+coin+op&tag=nicholaskreme-20', image: null, category: 'snack-vending', categoryName: 'Snack & Drink Vending', pick: true, operatorNote: 'A triple-head candy machine generates $30–$80/month in pure passive revenue at $0.25–$0.50 per use. Kids love it and parents come prepared with quarters. Restock with bulk candy for under $0.10/unit sold.' },
      { asin: 'SNACK-COMBO-FULL', title: 'Combo Vending Machine — Snack + Drink (Full Size, Coin & Bill Acceptor, 40+ Selections)', brand: 'Various Commercial', price: { displayAmount: '$2,000–$4,000', amount: 3000 }, rating: 4.4, url: 'https://www.amazon.com/commercial-vending-machines/s?k=combo+vending+machine+snack+drink+commercial+full+size&tag=nicholaskreme-20', image: null, category: 'snack-vending', categoryName: 'Snack & Drink Vending', operatorNote: 'A full-size combo vending machine generates $150–$400/month in a busy laundromat. Accepts quarters, dollar bills, and cards. Stock with chips, candy, and drinks — your customers are there for 45–90 minutes and will buy.' },
      { asin: 'SNACK-DRINK-MACHINE', title: 'Commercial Drink Vending Machine — 6 Selections, Refrigerated, Accepts Coins & Bills', brand: 'Various', price: { displayAmount: '$1,500–$3,000', amount: 2250 }, rating: 4.3, url: 'https://www.amazon.com/commercial-vending-machines/s?k=commercial+drink+vending+machine+refrigerated+coin+bill&tag=nicholaskreme-20', image: null, category: 'snack-vending', categoryName: 'Snack & Drink Vending', operatorNote: 'Cold drinks are the highest-demand vending item in laundromats — especially in summer. A refrigerated drink machine in a hot laundromat is nearly guaranteed to generate revenue. Water, Gatorade, and soda are the bestsellers.' },
      { asin: 'SNACK-SMALL-SNACK', title: 'Snack Vending Machine Tabletop — 6–12 Selections, Compact for Small Laundromats', brand: 'Various', price: { displayAmount: '$300–$700', amount: 500 }, rating: 4.3, url: 'https://www.amazon.com/vending-machines-for-business/s?k=tabletop+snack+vending+machine+small+business+compact&tag=nicholaskreme-20', image: null, category: 'snack-vending', categoryName: 'Snack & Drink Vending', operatorNote: 'For smaller laundromats with limited floor space, a compact countertop snack vending machine still generates $50–$150/month. Less investment, less space, still generates passive income.' },
    ],
    'soap-dispensers': [
      { asin: 'SOAP-GOJO-FOAM', title: 'GOJO LTX-12 Touch-Free Automatic Foam Soap Dispenser — Commercial, 1,200 mL Cartridge', brand: 'GOJO', price: { displayAmount: '$20–$40', amount: 30 }, rating: 4.7, url: 'https://www.amazon.com/soap-dispensers-commercial/s?k=GOJO+LTX-12+touch+free+foam+soap+dispenser+commercial&tag=nicholaskreme-20', image: null, category: 'soap-dispensers', categoryName: 'Soap & Hygiene Dispensers', pick: true, operatorNote: 'Touch-free foam dispensers are required by health code in many states\' laundromat bathroom regulations. GOJO is the standard in commercial environments. The 1,200 mL cartridge lasts 2–4 weeks per replacement.' },
      { asin: 'SOAP-SIMPLEHUMAN-TOUCH', title: 'simplehuman Touch-Free Sensor Soap Dispenser — Commercial Grade, Stainless Finish', brand: 'simplehuman', price: { displayAmount: '$50–$80', amount: 65 }, rating: 4.6, url: 'https://www.amazon.com/commercial-soap-dispensers/s?k=simplehuman+touch+free+sensor+soap+dispenser+commercial&tag=nicholaskreme-20', image: null, category: 'soap-dispensers', categoryName: 'Soap & Hygiene Dispensers', operatorNote: 'The stainless finish reads as premium — matches stainless machine fronts and creates a cohesive, professional aesthetic. Battery-powered so no wiring needed. Lasts 1 year on 4 AA batteries.' },
      { asin: 'SOAP-PAPER-TOWEL', title: 'San Jamar Commercial Paper Towel Dispenser — Wall-Mount, Fits Tork/Scott/Kimberly-Clark Rolls', brand: 'San Jamar', price: { displayAmount: '$20–$40', amount: 30 }, rating: 4.6, url: 'https://www.amazon.com/commercial-paper-towel-dispenser/s?k=San+Jamar+commercial+paper+towel+dispenser+wall+mount&tag=nicholaskreme-20', image: null, category: 'soap-dispensers', categoryName: 'Soap & Hygiene Dispensers', operatorNote: 'A paper towel dispenser next to your soap dispenser is a health code requirement in restrooms. San Jamar is durable, compatible with all standard roll sizes, and resists theft attempts.' },
      { asin: 'SOAP-SANITIZER-STAND', title: 'Commercial Hand Sanitizer Dispenser Floor Stand — 1,000 mL Touchless, Freestanding', brand: 'Various', price: { displayAmount: '$30–$60', amount: 45 }, rating: 4.5, url: 'https://www.amazon.com/commercial-hand-sanitizer-station/s?k=commercial+hand+sanitizer+dispenser+floor+stand+touchless&tag=nicholaskreme-20', image: null, category: 'soap-dispensers', categoryName: 'Soap & Hygiene Dispensers', operatorNote: 'A sanitizer station at your entrance signals cleanliness the moment customers walk in. Sanitizer stations increase perceived cleanliness scores and generate positive reviews about hygiene — one of the top laundromat review categories.' },
      { asin: 'SOAP-HAND-DRYER', title: 'Excel XLERATOR High-Speed Commercial Hand Dryer — ADA Compliant, 80% Energy Savings', brand: 'Excel', price: { displayAmount: '$400–$600', amount: 500 }, rating: 4.7, url: 'https://www.amazon.com/commercial-hand-dryer/s?k=Excel+XLERATOR+commercial+hand+dryer+ADA&tag=nicholaskreme-20', image: null, category: 'soap-dispensers', categoryName: 'Soap & Hygiene Dispensers', operatorNote: 'Replacing paper towels with a hand dryer eliminates a recurring supply cost (paper towel rolls) and eliminates floor litter around the dispenser. Pays for itself in 12–18 months in a busy laundromat restroom.' },
    ],
    'utility-carts': [
      { asin: 'UTIL-RCO-3SHELF', title: 'Rubbermaid Commercial 3-Shelf Utility Cart — 500 lb Capacity, 8" Rubber Wheels (Laundry Supply Cart)', brand: 'Rubbermaid Commercial', price: { displayAmount: '$150–$250', amount: 200 }, rating: 4.8, url: 'https://www.amazon.com/utility-carts-commercial/s?k=Rubbermaid+commercial+3+shelf+utility+cart+500+lbs&tag=nicholaskreme-20', image: null, category: 'utility-carts', categoryName: 'Utility & Storage Carts', pick: true, operatorNote: 'Rubbermaid commercial carts are built for abuse. 500 lb capacity handles loaded supply bins, detergent buckets, and cleaning equipment. Use it to restock vending, move supplies from the backroom, or transport clean linen bags.' },
      { asin: 'UTIL-METRO-WIRE', title: 'Metro Commercial Wire Shelving Unit — 5-Tier Rolling, 600 lb Capacity (Backroom Storage)', brand: 'Metro', price: { displayAmount: '$200–$400', amount: 300 }, rating: 4.7, url: 'https://www.amazon.com/commercial-wire-shelving/s?k=Metro+commercial+wire+shelving+5+tier+rolling&tag=nicholaskreme-20', image: null, category: 'utility-carts', categoryName: 'Utility & Storage Carts', operatorNote: 'Metro wire shelving is the standard in commercial kitchens and laundry backrooms. The wire design lets you see inventory at a glance and prevents moisture buildup under your supplies. Rolling casters make rearranging easy.' },
      { asin: 'UTIL-VESTIL-PLATFORM', title: 'Vestil Commercial Platform Cart — 24"x48", 2,000 lb Capacity, Flat Deck (Heavy Supply Moves)', brand: 'Vestil', price: { displayAmount: '$200–$350', amount: 275 }, rating: 4.6, url: 'https://www.amazon.com/commercial-utility-carts/s?k=Vestil+commercial+platform+cart+flat+deck+2000+lbs&tag=nicholaskreme-20', image: null, category: 'utility-carts', categoryName: 'Utility & Storage Carts', operatorNote: 'For moving large detergent pails, water heaters, or equipment parts, a heavy-duty platform cart is essential. 2,000 lb capacity means you can move anything in a laundromat without a dolly or handcart.' },
      { asin: 'UTIL-2TIER-ROLLING', title: '2-Tier Rolling Service Cart — Stainless Steel, Commercial Grade (Counter Organizer/Utility)', brand: 'Various', price: { displayAmount: '$60–$120', amount: 90 }, rating: 4.5, url: 'https://www.amazon.com/commercial-utility-carts/s?k=2+tier+rolling+service+cart+stainless+steel+commercial&tag=nicholaskreme-20', image: null, category: 'utility-carts', categoryName: 'Utility & Storage Carts', operatorNote: 'Compact 2-tier carts work well as mobile WDF staging tables or supply carts near the front counter. Stainless surface is chemical-resistant and easy to sanitize. Used in hotel laundry rooms commercially.' },
    ],
  };

  return catalog;
}


router.get("/superstore/catalog", async (req, res) => {
  try {
    const { SUPERSTORE_TAXONOMY } = await import('@shared/superstore-taxonomy');
    const { amazonAPI } = await import('../amazon-api');
    
    const fallbackProducts = generateFallbackProducts();
    return res.json({ 
      categories: SUPERSTORE_TAXONOMY, 
      products: fallbackProducts,
      totalProducts: Object.values(fallbackProducts).flat().length,
      totalCategories: SUPERSTORE_TAXONOMY.length,
      isFallback: true
    });

    const CONCURRENT_LIMIT = 5;
    const productsByCategory: Record<string, any[]> = {};
    let hasApiErrors = false;
    
    for (let i = 0; i < SUPERSTORE_TAXONOMY.length; i += CONCURRENT_LIMIT) {
      const batch = SUPERSTORE_TAXONOMY.slice(i, i + CONCURRENT_LIMIT);
      
      const batchPromises = batch.map(async (category) => {
        if (!category.amazonSearches[0]) return null;
        
        try {
          const products = await amazonAPI.searchProducts({
            keywords: category.amazonSearches[0],
            itemCount: 10
          });
          return { categoryId: category.id, products };
        } catch (error: unknown) {
          console.error(`Failed to fetch ${category.id}:`, error);
          hasApiErrors = true;
          return { categoryId: category.id, products: [] };
        }
      });

      const batchResults = await Promise.all(batchPromises);
      batchResults.forEach(result => {
        if (result) {
          productsByCategory[result.categoryId] = result.products;
        }
      });
    }

    const totalProducts = Object.values(productsByCategory).flat().length;
    if (totalProducts === 0 && hasApiErrors) {
      const fallbackProducts = generateFallbackProducts();
      return res.json({
        categories: SUPERSTORE_TAXONOMY,
        products: fallbackProducts,
        totalProducts: Object.values(fallbackProducts).flat().length,
        totalCategories: SUPERSTORE_TAXONOMY.length,
        isFallback: true
      });
    }

    res.json({
      categories: SUPERSTORE_TAXONOMY,
      products: productsByCategory,
      totalProducts,
      totalCategories: SUPERSTORE_TAXONOMY.length,
      isFallback: false
    });
  } catch (error: unknown) {
    console.error('Superstore catalog error:', error);
    const { SUPERSTORE_TAXONOMY } = await import('@shared/superstore-taxonomy');
    const fallbackProducts = generateFallbackProducts();
    res.json({
      categories: SUPERSTORE_TAXONOMY,
      products: fallbackProducts,
      totalProducts: Object.values(fallbackProducts).flat().length,
      totalCategories: SUPERSTORE_TAXONOMY.length,
      isFallback: true
    });
  }
});

router.get("/superstore/product/:asin", async (req, res) => {
  try {
    const { asin } = req.params;
    const fallbackProducts = generateFallbackProducts();
    
    for (const [category, products] of Object.entries(fallbackProducts)) {
      const product = products.find((p: any) => p.asin === asin);
      if (product) {
        return res.json(product);
      }
    }
    
    res.status(404).json({ error: "Product not found" });
  } catch (error: unknown) {
    console.error('Product detail error:', error);
    res.status(500).json({ error: "Failed to load product" });
  }
});

router.get("/superstore/related/:asin", async (req, res) => {
  try {
    const { asin } = req.params;
    const fallbackProducts = generateFallbackProducts();
    
    let productCategory = '';
    for (const [category, products] of Object.entries(fallbackProducts)) {
      if (products.find((p: any) => p.asin === asin)) {
        productCategory = category;
        break;
      }
    }
    
    if (!productCategory) {
      return res.json([]);
    }
    
    const related = fallbackProducts[productCategory]?.filter((p: any) => p.asin !== asin) || [];
    res.json(related);
  } catch (error: unknown) {
    console.error('Related products error:', error);
    res.status(500).json({ error: "Failed to load related products" });
  }
});

export default router;
