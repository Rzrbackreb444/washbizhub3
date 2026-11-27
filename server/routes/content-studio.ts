import { getErrorMessage } from "../utils/errors";
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../services/unified-auth";
import { requireTier } from "../middleware/tier-enforcement";
import { storage } from "../storage";
import { db } from "../db";
import {
  aiConversations,
  contentProjects,
  emailContacts,
  contentDocuments,
  contentStudioInvites,
  users,
  aiUsageTracking,
  insertAiConversationSchema,
  insertContentProjectSchema,
  insertEmailContactSchema,
} from "@shared/schema";
import { eq, or, sql, and } from "drizzle-orm";
import {
  generateChatResponse,
  generateBlogTopics,
  generateBlogPost,
  generateBookChapter,
  generateNewsletter,
  generateCode,
  getQuotaStatus,
  generateBookCover,
  generateBlogHeaderImage,
  generateNewsletterBanner,
  type ChatMessage,
  type CoverStyle,
} from "../services/gemini-content-studio";
import * as imageGenService from "../services/image-generation";
import {
  exportToPdf,
  exportToDocx,
  getExportMetadata,
} from "../services/kdp-export";
import { objectStorageClient } from "../objectStorage";
import { rateLimitMiddleware } from "../redis-rate-limiter";

const router = Router();

async function getCurrentUser(req: any): Promise<{ userId: string; user: any; isAdmin: boolean; id: string } | null> {
  if (!req.user) return null;
  const userSub = (req.user as any)?.claims?.sub || req.user?.sub;
  if (!userSub) return null;
  const userId = req.user?.sub || (req.user as any)?.claims?.sub;
  const user = await storage.getUser(userId);
  if (!user) return null;
  return { userId, user, isAdmin: user.isAdmin || false, id: userId };
}

router.post("/conversations", rateLimitMiddleware(10, 60000, "contentstudio-1"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const validated = insertAiConversationSchema.parse({
      ...req.body,
      userId: currentUser.userId,
    });

    const [conversation] = await db.insert(aiConversations).values(validated).returning();
    res.status(201).json(conversation);
  } catch (error: unknown) {
    console.error("Error creating conversation:", error);
    res.status(400).json({ error: getErrorMessage(error) || "Failed to create conversation" });
  }
});

router.get("/conversations", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const conversations = await db
      .select()
      .from(aiConversations)
      .where(eq(aiConversations.userId, currentUser.userId))
      .orderBy(sql`${aiConversations.updatedAt} DESC`);

    res.json(conversations);
  } catch (error: unknown) {
    console.error("Error fetching conversations:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch conversations" });
  }
});

router.get("/conversations/:id", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const [conversation] = await db
      .select()
      .from(aiConversations)
      .where(eq(aiConversations.id, req.params.id));

    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (conversation.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    res.json(conversation);
  } catch (error: unknown) {
    console.error("Error fetching conversation:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch conversation" });
  }
});

router.patch("/conversations/:id", rateLimitMiddleware(20, 60000, "contentstudio-2"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const [existing] = await db
      .select()
      .from(aiConversations)
      .where(eq(aiConversations.id, req.params.id));

    if (!existing) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (existing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const updateData: Record<string, any> = { updatedAt: new Date() };
    if (req.body.title !== undefined) updateData.title = req.body.title;
    if (req.body.isPinned !== undefined) updateData.isPinned = req.body.isPinned;
    if (req.body.isActive !== undefined) updateData.isActive = req.body.isActive;
    if (req.body.type !== undefined) updateData.type = req.body.type;
    if (req.body.systemPrompt !== undefined) updateData.systemPrompt = req.body.systemPrompt;
    if (req.body.messages !== undefined) updateData.messages = req.body.messages;
    if (req.body.memoryContext !== undefined) updateData.memoryContext = req.body.memoryContext;

    const [updated] = await db
      .update(aiConversations)
      .set(updateData)
      .where(eq(aiConversations.id, req.params.id))
      .returning();

    res.json(updated);
  } catch (error: unknown) {
    console.error("Error updating conversation:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to update conversation" });
  }
});

router.delete("/conversations/:id", rateLimitMiddleware(20, 60000, "contentstudio-3"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const [existing] = await db
      .select()
      .from(aiConversations)
      .where(eq(aiConversations.id, req.params.id));

    if (!existing) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (existing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await db.delete(aiConversations).where(eq(aiConversations.id, req.params.id));
    res.json({ success: true, message: "Conversation deleted" });
  } catch (error: unknown) {
    console.error("Error deleting conversation:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to delete conversation" });
  }
});

router.post("/chat", rateLimitMiddleware(10, 60000, "contentstudio-4"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ conversationId: z.string().optional(), message: z.string().min(1, "Message is required"), type: z.string().default("general"), customSystemPrompt: z.string().optional(), attachments: z.array(z.any()).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { conversationId, message, type, customSystemPrompt, attachments } = parsed.data;

    let messages: ChatMessage[] = [];
    let conversation: any = null;

    if (conversationId) {
      const [existing] = await db
        .select()
        .from(aiConversations)
        .where(eq(aiConversations.id, conversationId));

      if (!existing) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      if (existing.userId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden" });
      }

      conversation = existing;
      messages = (existing.messages as ChatMessage[]) || [];
    }

    let messageContent = message;
    const attachmentNames = attachments?.map((a: any) => a.name).join(', ');
    if (attachments && attachments.length > 0) {
      messageContent = `${message}\n\n[Attached files: ${attachmentNames}]`;
    }

    const userMessage: ChatMessage = {
      role: "user",
      content: messageContent,
      timestamp: new Date().toISOString(),
    };
    messages.push(userMessage);

    let result: any;
    
    if (attachments && attachments.length > 0 && process.env.GEMINI_API_KEY) {
      try {
        const { GoogleGenerativeAI } = await import("@google/generative-ai");
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        
        const parts: any[] = [{ text: message }];
        
        for (const attachment of attachments) {
          if (attachment.content && attachment.type) {
            parts.push({
              inlineData: {
                mimeType: attachment.type,
                data: attachment.content,
              },
            });
          }
        }
        
        const historyContext = messages.slice(-6, -1).map(m => 
          `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`
        ).join('\n\n');
        
        const systemPrompt = `You are a helpful AI assistant for WashBizHub, a laundromat business platform.
Analyze the attached file(s) carefully and provide detailed insights.
If the file is a document, summarize key points and offer actionable recommendations.
If the file is an image, describe what you see and relate it to laundromat business context if applicable.
Be thorough but concise in your analysis.

${historyContext ? `Previous conversation:\n${historyContext}\n\n` : ''}`;
        
        parts.unshift({ text: systemPrompt });
        
        const geminiResult = await model.generateContent(parts);
        const response = geminiResult.response;
        
        result = {
          content: response.text(),
          tokensUsed: response.usageMetadata?.totalTokenCount || 0,
          model: "gemini-2.5-flash",
          processingTimeMs: 0,
        };
      } catch (geminiError: unknown) {
        console.error("Gemini file analysis error:", geminiError);
        result = await generateChatResponse(messages, type as any, customSystemPrompt);
      }
    } else {
      result = await generateChatResponse(messages, type as any, customSystemPrompt);
    }

    const assistantMessage: ChatMessage = {
      role: "assistant",
      content: result.content,
      timestamp: new Date().toISOString(),
    };
    messages.push(assistantMessage);

    if (conversation) {
      await db
        .update(aiConversations)
        .set({
          messages,
          totalTokensUsed: (conversation.totalTokensUsed || 0) + (result.tokensUsed || 0),
          updatedAt: new Date(),
        })
        .where(eq(aiConversations.id, conversationId));
    }

    res.json({
      response: result.content,
      tokensUsed: result.tokensUsed,
      model: result.model,
      processingTimeMs: result.processingTimeMs,
      conversationId: conversation?.id,
    });
  } catch (error: unknown) {
    console.error("Error in chat:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate response" });
  }
});

router.post("/chat/stream", rateLimitMiddleware(10, 60000, "contentstudio-5"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ conversationId: z.string().optional(), message: z.string().min(1, "Message is required"), type: z.string().default("general"), customSystemPrompt: z.string().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { conversationId, message, type, customSystemPrompt } = parsed.data;

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    let messages: ChatMessage[] = [];
    let conversation: any = null;

    if (conversationId) {
      const [existing] = await db
        .select()
        .from(aiConversations)
        .where(eq(aiConversations.id, conversationId));

      if (existing && existing.userId === currentUser.userId) {
        conversation = existing;
        messages = (existing.messages as ChatMessage[]) || [];
      }
    }

    const userMessage: ChatMessage = {
      role: "user",
      content: message,
      timestamp: new Date().toISOString(),
    };
    messages.push(userMessage);

    const result = await generateChatResponse(messages, type as any, customSystemPrompt);

    const chunks = result.content.split(/(?<=[.!?])\s+/);
    let fullContent = "";

    for (const chunk of chunks) {
      fullContent += chunk + " ";
      res.write(`data: ${JSON.stringify({ chunk, fullContent: fullContent.trim() })}\n\n`);
      await new Promise(resolve => setTimeout(resolve, 50));
    }

    const assistantMessage: ChatMessage = {
      role: "assistant",
      content: result.content,
      timestamp: new Date().toISOString(),
    };
    messages.push(assistantMessage);

    if (conversation) {
      await db
        .update(aiConversations)
        .set({
          messages,
          totalTokensUsed: (conversation.totalTokensUsed || 0) + (result.tokensUsed || 0),
          updatedAt: new Date(),
        })
        .where(eq(aiConversations.id, conversationId));
    }

    res.write(`data: ${JSON.stringify({ done: true, tokensUsed: result.tokensUsed, model: result.model })}\n\n`);
    res.end();
  } catch (error: unknown) {
    console.error("Error in stream chat:", error);
    res.write(`data: ${JSON.stringify({ error: getErrorMessage(error) })}\n\n`);
    res.end();
  }
});

router.post("/blog-topics", rateLimitMiddleware(10, 60000, "contentstudio-6"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ niche: z.string().default("laundromat"), count: z.number().default(5) });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { niche, count } = parsed.data;
    const topics = await generateBlogTopics(niche, count);
    res.json({ topics });
  } catch (error: unknown) {
    console.error("Error generating blog topics:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate blog topics" });
  }
});

router.post("/blog", rateLimitMiddleware(10, 60000, "contentstudio-7"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ title: z.string().min(1, "Title is required"), keyword: z.string().min(1, "Keyword is required"), outline: z.string().min(1, "Outline is required"), targetWordCount: z.number().default(2000) });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { title, keyword, outline, targetWordCount } = parsed.data;

    const result = await generateBlogPost(title, keyword, outline, targetWordCount);
    res.json({
      content: result.content,
      tokensUsed: result.tokensUsed,
      model: result.model,
      processingTimeMs: result.processingTimeMs,
    });
  } catch (error: unknown) {
    console.error("Error generating blog post:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate blog post" });
  }
});

router.post("/book-chapter", rateLimitMiddleware(10, 60000, "contentstudio-8"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ bookTitle: z.string().min(1, "Book title is required"), chapterTitle: z.string().min(1, "Chapter title is required"), chapterNumber: z.union([z.number(), z.string()]).refine(val => val != null, "Chapter number is required"), outline: z.string().min(1, "Outline is required"), targetWordCount: z.number().default(4000), previousChapterSummary: z.string().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { bookTitle, chapterTitle, chapterNumber, outline, targetWordCount, previousChapterSummary } = parsed.data;

    const result = await generateBookChapter(
      bookTitle,
      chapterTitle,
      chapterNumber,
      outline,
      targetWordCount,
      previousChapterSummary
    );

    res.json({
      content: result.content,
      tokensUsed: result.tokensUsed,
      model: result.model,
      processingTimeMs: result.processingTimeMs,
    });
  } catch (error: unknown) {
    console.error("Error generating book chapter:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate book chapter" });
  }
});

router.post("/newsletter", rateLimitMiddleware(10, 60000, "contentstudio-9"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ topic: z.string().min(1, "Topic is required"), style: z.string().default("educational"), previousNewsletters: z.any().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { topic, style, previousNewsletters } = parsed.data;

    const result = await generateNewsletter(topic, style, previousNewsletters);
    res.json(result);
  } catch (error: unknown) {
    console.error("Error generating newsletter:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate newsletter" });
  }
});

router.post("/workspace/generate", rateLimitMiddleware(10, 60000, "contentstudio-10"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ prompt: z.string().optional(), action: z.string().default("generate"), model: z.string().default("openai"), selectedText: z.string().optional(), context: z.any().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { prompt, action, model, selectedText, context } = parsed.data;

    if (!prompt && action === "generate") {
      return res.status(400).json({ error: "Prompt is required for generation" });
    }

    if (!selectedText && ["polish", "expand", "summarize"].includes(action)) {
      return res.status(400).json({ error: "Selected text is required for this action" });
    }

    const validModels = ["openai", "anthropic", "gemini"];
    if (!validModels.includes(model)) {
      return res.status(400).json({ error: "Invalid model. Must be one of: openai, anthropic, gemini" });
    }

    const validActions = ["generate", "polish", "expand", "summarize", "image-prompt"];
    if (!validActions.includes(action)) {
      return res.status(400).json({ error: "Invalid action" });
    }

    let systemPrompt = "";
    let userPrompt = "";

    switch (action) {
      case "generate":
        systemPrompt = `You are a professional content writer. Generate high-quality content based on the user's request. 
            Output format: Return well-structured text with proper paragraphs. Use markdown formatting (headings, lists, emphasis) sparingly and appropriately.
            Do NOT return raw HTML. Focus on clear, engaging writing.`;
        userPrompt = prompt;
        if (context) {
          userPrompt = `Context from existing document:\n${context}\n\nRequest: ${prompt}`;
        }
        break;
      case "polish":
        systemPrompt = `You are a professional editor. Polish and improve the given text while preserving its meaning and intent.
            Focus on: clarity, flow, grammar, conciseness, and engagement.
            Return the improved text only, no explanations.`;
        userPrompt = `Please polish and improve this text:\n\n${selectedText}`;
        break;
      case "expand":
        systemPrompt = `You are a professional content writer. Expand on the given text with more detail, examples, and depth.
            Keep the same tone and style. Add valuable content that enhances the original.
            Return the expanded text only.`;
        userPrompt = `Please expand on this text with more detail:\n\n${selectedText}`;
        break;
      case "summarize":
        systemPrompt = `You are a professional summarizer. Create a concise summary of the given text.
            Capture the key points and main ideas. Keep it brief but comprehensive.
            Return the summary only.`;
        userPrompt = `Please summarize this text:\n\n${selectedText}`;
        break;
      case "image-prompt":
        systemPrompt = `You are an expert at creating detailed image generation prompts. Based on the content provided, 
            create a detailed, descriptive prompt that would generate a relevant, professional image.
            Return ONLY the image prompt, nothing else. Make it specific and visual.`;
        userPrompt = `Based on this content, create an image generation prompt:\n\n${selectedText || context || prompt}`;
        break;
    }

    let generatedContent = "";

    if (model === "openai" && process.env.OPENAI_API_KEY) {
      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        max_tokens: 4000,
        temperature: 0.7,
      });
      generatedContent = response.choices[0]?.message?.content || "";
    } else if (model === "anthropic" && process.env.ANTHROPIC_API_KEY) {
      const Anthropic = (await import("@anthropic-ai/sdk")).default;
      const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
      const response = await anthropic.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 4000,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      });
      generatedContent = response.content[0]?.type === "text" ? response.content[0].text : "";
    } else if (model === "gemini" && process.env.GEMINI_API_KEY) {
      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const geminiModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      const response = await geminiModel.generateContent(`${systemPrompt}\n\n${userPrompt}`);
      generatedContent = response.response.text();
    } else {
      return res.status(400).json({ error: `${model} API key not configured` });
    }

    res.json({
      content: generatedContent.trim(),
      model,
      action,
    });
  } catch (error: unknown) {
    console.error("Error generating workspace content:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate content" });
  }
});

router.post("/workspace/analyze-image", rateLimitMiddleware(10, 60000, "contentstudio-11"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ imageBase64: z.string().min(1, "Image is required"), documentContent: z.string().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { imageBase64, documentContent } = parsed.data;

    const base64Match = imageBase64.match(/^data:image\/(jpeg|jpg|png|gif|webp);base64,(.+)$/i);
    if (!base64Match) {
      return res.status(400).json({ error: "Invalid image format. Supported: JPEG, PNG, GIF, WebP" });
    }

    const imageType = base64Match[1].toLowerCase();
    const pureBase64 = base64Match[2];
    
    const estimatedSize = (pureBase64.length * 3) / 4;
    const maxSize = 10 * 1024 * 1024;
    if (estimatedSize > maxSize) {
      return res.status(400).json({ error: "Image too large. Maximum size is 10MB" });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(400).json({ error: "Gemini API key not configured for image analysis" });
    }

    if (!objectStorageClient || !process.env.PUBLIC_OBJECT_SEARCH_PATHS) {
      return res.status(500).json({ error: "Image storage not configured. Please contact support." });
    }
    
    const imageBuffer = Buffer.from(pureBase64, "base64");
    const timestamp = Date.now();
    const filename = `workspace_${currentUser.id}_${timestamp}.${imageType === 'jpg' ? 'jpeg' : imageType}`;
    const paths = process.env.PUBLIC_OBJECT_SEARCH_PATHS.split(";").filter((p: string) => p.length > 0);
    
    if (paths.length === 0) {
      return res.status(500).json({ error: "Image storage paths not configured" });
    }
    
    const basePath = paths[0];
    const pathParts = basePath.split("/").filter((p: string) => p.length > 0);
    const bucketName = pathParts[0];
    const objectDir = pathParts.slice(1).join("/");
    const objectName = objectDir ? `${objectDir}/workspace-images/${filename}` : `workspace-images/${filename}`;
    
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);
    await file.save(imageBuffer, {
      contentType: `image/${imageType === 'jpg' ? 'jpeg' : imageType}`,
      metadata: { cacheControl: "public, max-age=31536000" },
    });
    
    const permanentUrl = `https://storage.googleapis.com/${bucketName}/${objectName}`;

    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const imagePart = {
      inlineData: {
        data: pureBase64,
        mimeType: `image/${imageType}`,
      },
    };

    const prompt = `Analyze this image and the document content below. Provide:
1. A brief description of the image
2. Suggested caption for the image
3. Recommended placement in the document (e.g., "after the introduction", "as a header image", "to illustrate point X")
4. Any relevant alt text for accessibility

Document content:
${documentContent || "No document content provided"}

Format your response as JSON: { "description": "...", "caption": "...", "placement": "...", "altText": "..." }`;

    const response = await model.generateContent([prompt, imagePart]);
    const text = response.response.text();
    
    let analysis;
    try {
      analysis = JSON.parse(text.replace(/```json\n?|\n?```/g, ""));
    } catch {
      analysis = { description: text, caption: "", placement: "manual placement recommended", altText: "" };
    }

    res.json({ ...analysis, imageUrl: permanentUrl });
  } catch (error: unknown) {
    console.error("Error analyzing image:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to analyze image" });
  }
});

router.post("/workspace/save", rateLimitMiddleware(10, 60000, "contentstudio-12"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ title: z.string().min(1, "Title is required"), content: z.string().min(1, "Content is required"), format: z.string().optional(), fontFamily: z.string().optional(), fontSize: z.any().optional(), lineHeight: z.any().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { title, content, format, fontFamily, fontSize, lineHeight } = parsed.data;

    const DOMPurify = require('isomorphic-dompurify');
    const sanitizedContent = DOMPurify.sanitize(content, {
      ALLOWED_TAGS: ['p', 'br', 'b', 'i', 'u', 'strong', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 
                     'ul', 'ol', 'li', 'a', 'img', 'span', 'div', 'blockquote', 'pre', 'code',
                     'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'sub', 'sup'],
      ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class', 'style', 'id', 'target', 'rel',
                     'width', 'height', 'colspan', 'rowspan'],
      ALLOW_DATA_ATTR: false,
      FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
    });

    const project = await storage.createContentProject({
      userId: currentUser.id,
      title,
      description: `Workspace document (${format || "standard"})`,
      type: "book",
      content: {
        html: sanitizedContent,
        format,
        fontFamily,
        fontSize,
        lineHeight,
      },
    });

    res.json({
      id: project.id,
      documentId: project.id,
      title: project.title,
      savedAt: new Date(),
      message: "Document saved successfully",
    });
  } catch (error: unknown) {
    console.error("Error saving workspace document:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to save document" });
  }
});

router.post("/generate-image", rateLimitMiddleware(10, 60000, "contentstudio-13"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ prompt: z.string().min(1, "Prompt is required"), type: z.enum(["cover", "header", "banner", "custom"]).default("custom"), dimensions: z.object({ width: z.any(), height: z.any() }).optional(), provider: z.enum(["dalle", "vertex", "gemini"]).default("gemini"), style: z.string().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { prompt, type, dimensions, provider, style } = parsed.data;

    const customDimensions = dimensions ? {
      width: parseInt(dimensions.width) || 1024,
      height: parseInt(dimensions.height) || 1024,
    } : undefined;

    const result = await imageGenService.generateImage({
      prompt,
      provider: provider as imageGenService.ImageProvider,
      type: type as imageGenService.ImageType,
      style,
      dimensions: customDimensions,
    });
    
    res.json({
      url: result.url,
      base64: result.base64,
      filename: result.filename,
      contentType: result.contentType,
      processingTimeMs: result.processingTimeMs,
      model: result.model,
      provider: result.provider,
    });
  } catch (error: unknown) {
    console.error("Error generating image:", error);
    if (getErrorMessage(error)?.includes("Rate limit") || getErrorMessage(error)?.includes("429")) {
      return res.status(429).json({ message: "Rate limit exceeded. Please wait a moment and try again." });
    }
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate image" });
  }
});

router.get("/image-providers", requireAuth, async (req, res) => {
  try {
    const providers = imageGenService.getAvailableProviders();
    res.json({ providers });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/generate-cover", rateLimitMiddleware(10, 60000, "contentstudio-14"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ bookTitle: z.string().min(1, "Book title is required"), subtitle: z.string().default(""), author: z.string().default(""), style: z.enum(["professional", "creative", "minimalist"]).default("professional") });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { bookTitle, subtitle, author, style } = parsed.data;

    const result = await generateBookCover(bookTitle, subtitle, author, style as CoverStyle);
    
    res.json({
      url: result.url,
      base64: result.base64,
      filename: result.filename,
      contentType: result.contentType,
      processingTimeMs: result.processingTimeMs,
      model: result.model,
    });
  } catch (error: unknown) {
    console.error("Error generating book cover:", error);
    if (getErrorMessage(error)?.includes("Rate limit")) {
      return res.status(429).json({ message: getErrorMessage(error) });
    }
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate book cover" });
  }
});

router.post("/generate-blog-header", rateLimitMiddleware(10, 60000, "contentstudio-15"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ blogTitle: z.string().min(1, "Blog title is required"), keywords: z.array(z.string()).default([]), industry: z.string().default("laundromat business") });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { blogTitle, keywords, industry } = parsed.data;

    const result = await generateBlogHeaderImage(blogTitle, keywords, industry);
    
    res.json({
      url: result.url,
      base64: result.base64,
      filename: result.filename,
      contentType: result.contentType,
      processingTimeMs: result.processingTimeMs,
      model: result.model,
    });
  } catch (error: unknown) {
    console.error("Error generating blog header image:", error);
    if (getErrorMessage(error)?.includes("Rate limit")) {
      return res.status(429).json({ message: getErrorMessage(error) });
    }
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate blog header image" });
  }
});

router.post("/generate-newsletter-banner", rateLimitMiddleware(10, 60000, "contentstudio-16"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ topic: z.string().min(1, "Topic is required"), brandName: z.string().default("WashBizHub"), style: z.enum(["promotional", "informational", "announcement"]).default("informational") });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { topic, brandName, style } = parsed.data;

    const result = await generateNewsletterBanner(topic, brandName, style as "promotional" | "informational" | "announcement");
    
    res.json({
      url: result.url,
      base64: result.base64,
      filename: result.filename,
      contentType: result.contentType,
      processingTimeMs: result.processingTimeMs,
      model: result.model,
    });
  } catch (error: unknown) {
    console.error("Error generating newsletter banner:", error);
    if (getErrorMessage(error)?.includes("Rate limit")) {
      return res.status(429).json({ message: getErrorMessage(error) });
    }
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate newsletter banner" });
  }
});

router.post("/code", rateLimitMiddleware(10, 60000, "contentstudio-17"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ request: z.string().min(1, "Request is required"), existingCode: z.string().optional(), language: z.string().default("typescript") });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { request, existingCode, language } = parsed.data;

    const result = await generateCode(request, existingCode, language);
    res.json({
      content: result.content,
      tokensUsed: result.tokensUsed,
      model: result.model,
      processingTimeMs: result.processingTimeMs,
    });
  } catch (error: unknown) {
    console.error("Error generating code:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate code" });
  }
});

router.get("/usage", requireAuth, requireTier("pro"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await storage.getUser(currentUser.userId);
    const tier = user?.subscriptionTier || "free";
    const isPro = tier !== "free";

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const usageData = await db.select()
      .from(aiUsageTracking)
      .where(
        and(
          eq(aiUsageTracking.userId, currentUser.userId),
          sql`${aiUsageTracking.createdAt} >= ${startOfMonth}`
        )
      );

    const totalCost = usageData.reduce((sum, u) => sum + (u.estimatedCost || 0), 0);
    const usageByFeature = usageData.reduce((acc, u) => {
      acc[u.feature] = (acc[u.feature] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    res.json({
      tier,
      isPro,
      hasAccess: isPro,
      monthlyUsage: {
        totalRequests: usageData.length,
        estimatedCostCents: Math.round(totalCost),
        byFeature: usageByFeature,
      },
      limits: {
        contentGeneration: isPro ? 'unlimited' : 5,
        imageGeneration: isPro ? 100 : 0,
        collaboration: isPro,
      },
    });
  } catch (error: unknown) {
    console.error("Error fetching usage:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/documents", requireAuth, requireTier("pro"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const documents = await db.select()
      .from(contentDocuments)
      .where(
        or(
          eq(contentDocuments.authorId, currentUser.userId),
          eq(contentDocuments.authorEmail, currentUser.user?.email || ''),
          sql`${currentUser.userId} = ANY(${contentDocuments.collaboratorIds})`,
          sql`${currentUser.user?.email || ''} = ANY(${contentDocuments.collaboratorIds})`
        )
      )
      .orderBy(sql`${contentDocuments.updatedAt} DESC`);

    res.json(documents);
  } catch (error: unknown) {
    console.error("Error fetching documents:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/documents/:id", requireAuth, requireTier("pro"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const [doc] = await db.select()
      .from(contentDocuments)
      .where(eq(contentDocuments.id, id))
      .limit(1);

    if (!doc) {
      return res.status(404).json({ error: "Document not found" });
    }

    const isAuthor = doc.authorId === currentUser.userId || doc.authorEmail === currentUser.user?.email;
    const isCollaborator = doc.collaboratorIds?.includes(currentUser.userId) || 
                           doc.collaboratorIds?.includes(currentUser.user?.email || '');

    if (!isAuthor && !isCollaborator) {
      return res.status(403).json({ error: "Access denied" });
    }

    res.json(doc);
  } catch (error: unknown) {
    console.error("Error fetching document:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/documents", rateLimitMiddleware(10, 60000, "contentstudio-18"), requireAuth, requireTier("pro"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ title: z.string().min(1, "Title is required"), blocks: z.array(z.any()).default([]) });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { title, blocks } = parsed.data;

    const baseSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const slug = `${baseSlug}-${Date.now()}`;

    const [doc] = await db.insert(contentDocuments).values({
      authorId: currentUser.userId,
      authorEmail: currentUser.user?.email || '',
      title,
      slug,
      blocks,
      status: 'draft',
      collaboratorIds: [],
    }).returning();

    res.status(201).json(doc);
  } catch (error: unknown) {
    console.error("Error creating document:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.patch("/documents/:id", rateLimitMiddleware(20, 60000, "contentstudio-19"), requireAuth, requireTier("pro"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const { title, blocks, status } = req.body;

    const [doc] = await db.select()
      .from(contentDocuments)
      .where(eq(contentDocuments.id, id))
      .limit(1);

    if (!doc) {
      return res.status(404).json({ error: "Document not found" });
    }

    const isAuthor = doc.authorId === currentUser.userId || doc.authorEmail === currentUser.user?.email;
    const isCollaborator = doc.collaboratorIds?.includes(currentUser.userId) || 
                           doc.collaboratorIds?.includes(currentUser.user?.email || '');

    if (!isAuthor && !isCollaborator) {
      return res.status(403).json({ error: "Access denied" });
    }

    const updateData: any = { updatedAt: new Date() };
    if (title) updateData.title = title;
    if (blocks) updateData.blocks = blocks;
    if (status) updateData.status = status;

    const [updated] = await db.update(contentDocuments)
      .set(updateData)
      .where(eq(contentDocuments.id, id))
      .returning();

    res.json(updated);
  } catch (error: unknown) {
    console.error("Error updating document:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/documents/:id/invite", rateLimitMiddleware(10, 60000, "contentstudio-20"), requireAuth, requireTier("pro"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const bodySchema = z.object({ email: z.string().min(1, "Email is required"), role: z.string().default("editor") });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { email, role } = parsed.data;

    const [doc] = await db.select()
      .from(contentDocuments)
      .where(eq(contentDocuments.id, id))
      .limit(1);

    if (!doc) {
      return res.status(404).json({ error: "Document not found" });
    }

    if (doc.authorId !== currentUser.userId && doc.authorEmail !== currentUser.user?.email) {
      return res.status(403).json({ error: "Only the document owner can invite collaborators" });
    }

    const existingInvite = await db.select()
      .from(contentStudioInvites)
      .where(
        and(
          eq(contentStudioInvites.documentId, id),
          eq(contentStudioInvites.inviteeEmail, email),
          eq(contentStudioInvites.status, 'pending')
        )
      )
      .limit(1);

    if (existingInvite.length > 0) {
      return res.status(400).json({ error: "Invitation already pending for this email" });
    }

    const crypto = await import('crypto');
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const [invite] = await db.insert(contentStudioInvites).values({
      documentId: id,
      inviterId: currentUser.userId,
      inviterEmail: currentUser.user?.email || '',
      inviteeEmail: email,
      role,
      token,
      expiresAt,
    }).returning();

    res.status(201).json({
      id: invite.id,
      inviteeEmail: invite.inviteeEmail,
      role: invite.role,
      status: invite.status,
      expiresAt: invite.expiresAt,
      inviteUrl: `/content-studio/invite/${token}`,
    });
  } catch (error: unknown) {
    console.error("Error creating invite:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/invites/:token/accept", rateLimitMiddleware(10, 60000, "contentstudio-21"), requireAuth, requireTier("pro"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { token } = req.params;

    const [invite] = await db.select()
      .from(contentStudioInvites)
      .where(eq(contentStudioInvites.token, token))
      .limit(1);

    if (!invite) {
      return res.status(404).json({ error: "Invite not found" });
    }

    if (invite.status !== 'pending') {
      return res.status(400).json({ error: `Invite already ${invite.status}` });
    }

    if (new Date() > invite.expiresAt) {
      await db.update(contentStudioInvites)
        .set({ status: 'expired' })
        .where(eq(contentStudioInvites.id, invite.id));
      return res.status(400).json({ error: "Invite has expired" });
    }

    await db.update(contentStudioInvites)
      .set({ status: 'accepted', respondedAt: new Date() })
      .where(eq(contentStudioInvites.id, invite.id));

    const [doc] = await db.select()
      .from(contentDocuments)
      .where(eq(contentDocuments.id, invite.documentId))
      .limit(1);

    if (doc) {
      const collaborators = doc.collaboratorIds || [];
      if (!collaborators.includes(currentUser.userId)) {
        await db.update(contentDocuments)
          .set({ 
            collaboratorIds: [...collaborators, currentUser.userId],
            updatedAt: new Date(),
          })
          .where(eq(contentDocuments.id, invite.documentId));
      }
    }

    res.json({ 
      message: "Invite accepted",
      documentId: invite.documentId,
    });
  } catch (error: unknown) {
    console.error("Error accepting invite:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/documents/:id/collaborators", requireAuth, requireTier("pro"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;

    const [doc] = await db.select()
      .from(contentDocuments)
      .where(eq(contentDocuments.id, id))
      .limit(1);

    if (!doc) {
      return res.status(404).json({ error: "Document not found" });
    }

    const pendingInvites = await db.select()
      .from(contentStudioInvites)
      .where(
        and(
          eq(contentStudioInvites.documentId, id),
          eq(contentStudioInvites.status, 'pending')
        )
      );

    const collaboratorIds = doc.collaboratorIds || [];
    const collaborators = collaboratorIds.length > 0 
      ? await db.select()
          .from(users)
          .where(
            or(
              ...collaboratorIds.map(cid => eq(users.id, cid)),
              ...collaboratorIds.map(cid => eq(users.email, cid))
            )
          )
      : [];

    res.json({
      owner: {
        id: doc.authorId,
        email: doc.authorEmail,
      },
      collaborators: collaborators.map(c => ({
        id: c.id,
        email: c.email,
        name: [c.firstName, c.lastName].filter(Boolean).join(' ') || c.email,
        role: 'editor',
      })),
      pendingInvites: pendingInvites.map(i => ({
        id: i.id,
        email: i.inviteeEmail,
        role: i.role,
        expiresAt: i.expiresAt,
      })),
    });
  } catch (error: unknown) {
    console.error("Error fetching collaborators:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/projects", rateLimitMiddleware(10, 60000, "contentstudio-22"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const validated = insertContentProjectSchema.parse({
      ...req.body,
      userId: currentUser.userId,
    });

    const [project] = await db.insert(contentProjects).values(validated).returning();
    res.status(201).json(project);
  } catch (error: unknown) {
    console.error("Error creating project:", error);
    res.status(400).json({ error: getErrorMessage(error) || "Failed to create project" });
  }
});

router.get("/projects", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const projects = await db
      .select()
      .from(contentProjects)
      .where(eq(contentProjects.userId, currentUser.userId))
      .orderBy(sql`${contentProjects.updatedAt} DESC`);

    res.json(projects);
  } catch (error: unknown) {
    console.error("Error fetching projects:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch projects" });
  }
});

router.get("/projects/:id", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const [project] = await db
      .select()
      .from(contentProjects)
      .where(eq(contentProjects.id, req.params.id));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    if (project.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    res.json(project);
  } catch (error: unknown) {
    console.error("Error fetching project:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch project" });
  }
});

router.patch("/projects/:id", rateLimitMiddleware(20, 60000, "contentstudio-23"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const [existing] = await db
      .select()
      .from(contentProjects)
      .where(eq(contentProjects.id, req.params.id));

    if (!existing) {
      return res.status(404).json({ error: "Project not found" });
    }

    if (existing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const updateData: Record<string, any> = { updatedAt: new Date() };
    if (req.body.title !== undefined) updateData.title = req.body.title;
    if (req.body.description !== undefined) updateData.description = req.body.description;
    if (req.body.type !== undefined) updateData.type = req.body.type;
    if (req.body.status !== undefined) updateData.status = req.body.status;
    if (req.body.content !== undefined) updateData.content = req.body.content;
    if (req.body.kdpSettings !== undefined) updateData.kdpSettings = req.body.kdpSettings;
    if (req.body.coverImageUrl !== undefined) updateData.coverImageUrl = req.body.coverImageUrl;
    if (req.body.wordCount !== undefined) updateData.wordCount = req.body.wordCount;
    if (req.body.chapterCount !== undefined) updateData.chapterCount = req.body.chapterCount;
    if (req.body.lastEditedAt !== undefined) updateData.lastEditedAt = req.body.lastEditedAt;

    const [updated] = await db
      .update(contentProjects)
      .set(updateData)
      .where(eq(contentProjects.id, req.params.id))
      .returning();

    res.json(updated);
  } catch (error: unknown) {
    console.error("Error updating project:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to update project" });
  }
});

router.delete("/projects/:id", rateLimitMiddleware(20, 60000, "contentstudio-24"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const [existing] = await db
      .select()
      .from(contentProjects)
      .where(eq(contentProjects.id, req.params.id));

    if (!existing) {
      return res.status(404).json({ error: "Project not found" });
    }

    if (existing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await db.delete(contentProjects).where(eq(contentProjects.id, req.params.id));
    res.json({ success: true, message: "Project deleted" });
  } catch (error: unknown) {
    console.error("Error deleting project:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to delete project" });
  }
});

router.post("/email-contacts", rateLimitMiddleware(10, 60000, "contentstudio-25"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const validated = insertEmailContactSchema.parse({
      ...req.body,
      userId: currentUser.userId,
    });

    const [contact] = await db.insert(emailContacts).values(validated).returning();
    res.status(201).json(contact);
  } catch (error: unknown) {
    console.error("Error creating email contact:", error);
    if (getErrorMessage(error)?.includes("unique constraint") || error.code === "23505") {
      return res.status(409).json({ error: "Email contact already exists" });
    }
    res.status(400).json({ error: getErrorMessage(error) || "Failed to create email contact" });
  }
});

router.get("/email-contacts", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { status, segment } = req.query;
    let query = db
      .select()
      .from(emailContacts)
      .where(eq(emailContacts.userId, currentUser.userId));

    const contacts = await query.orderBy(sql`${emailContacts.createdAt} DESC`);

    let filteredContacts = contacts;
    if (status) {
      filteredContacts = filteredContacts.filter((c: any) => c.status === status);
    }
    if (segment) {
      filteredContacts = filteredContacts.filter((c: any) => c.segment === segment);
    }

    res.json(filteredContacts);
  } catch (error: unknown) {
    console.error("Error fetching email contacts:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch email contacts" });
  }
});

router.delete("/email-contacts/:id", rateLimitMiddleware(20, 60000, "contentstudio-26"), requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const [existing] = await db
      .select()
      .from(emailContacts)
      .where(eq(emailContacts.id, req.params.id));

    if (!existing) {
      return res.status(404).json({ error: "Email contact not found" });
    }

    if (existing.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await db.delete(emailContacts).where(eq(emailContacts.id, req.params.id));
    res.json({ success: true, message: "Email contact deleted" });
  } catch (error: unknown) {
    console.error("Error deleting email contact:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to delete email contact" });
  }
});

router.get("/quota", requireAuth, async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const quotaStatus = getQuotaStatus();
    
    const conversationCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(aiConversations)
      .where(eq(aiConversations.userId, currentUser.userId));

    const projectCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(contentProjects)
      .where(eq(contentProjects.userId, currentUser.userId));

    res.json({
      ...quotaStatus,
      usage: {
        conversations: Number(conversationCount[0]?.count || 0),
        projects: Number(projectCount[0]?.count || 0),
      },
    });
  } catch (error: unknown) {
    console.error("Error fetching quota:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch quota status" });
  }
});

router.get("/export/:projectId/metadata", requireAuth, requireTier("pro"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const [project] = await db
      .select()
      .from(contentProjects)
      .where(eq(contentProjects.id, req.params.projectId));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    if (project.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only export your own projects" });
    }

    const metadata = getExportMetadata(project);
    res.json(metadata);
  } catch (error: unknown) {
    console.error("Error getting export metadata:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to get export metadata" });
  }
});

router.post("/export/pdf", rateLimitMiddleware(10, 60000, "contentstudio-27"), requireAuth, requireTier("pro"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ projectId: z.string().min(1, "Project ID is required"), options: z.any().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { projectId, options } = parsed.data;

    const [project] = await db
      .select()
      .from(contentProjects)
      .where(eq(contentProjects.id, projectId));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    if (project.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only export your own projects" });
    }

    const result = await exportToPdf(project, options || {});

    res.setHeader("Content-Type", result.mimeType);
    res.setHeader("Content-Disposition", `attachment; filename="${result.filename}"`);
    res.setHeader("X-Word-Count", result.wordCount.toString());
    res.setHeader("X-Page-Count", result.pageCount.toString());
    res.send(result.buffer);
  } catch (error: unknown) {
    console.error("Error exporting to PDF:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to export PDF" });
  }
});

router.post("/export/docx", rateLimitMiddleware(10, 60000, "contentstudio-28"), requireAuth, requireTier("pro"), async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bodySchema = z.object({ projectId: z.string().min(1, "Project ID is required"), options: z.any().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { projectId, options } = parsed.data;

    const [project] = await db
      .select()
      .from(contentProjects)
      .where(eq(contentProjects.id, projectId));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    if (project.userId !== currentUser.userId && !currentUser.isAdmin) {
      return res.status(403).json({ error: "Forbidden - you can only export your own projects" });
    }

    const result = await exportToDocx(project, options || {});

    res.setHeader("Content-Type", result.mimeType);
    res.setHeader("Content-Disposition", `attachment; filename="${result.filename}"`);
    res.setHeader("X-Word-Count", result.wordCount.toString());
    res.setHeader("X-Page-Count", result.pageCount.toString());
    res.send(result.buffer);
  } catch (error: unknown) {
    console.error("Error exporting to DOCX:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to export DOCX" });
  }
});

export default router;
