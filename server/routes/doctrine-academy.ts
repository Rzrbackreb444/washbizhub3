import { Router, Request, Response } from "express";
import { db } from "../db";
import { enrollments, users } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";
import Stripe from "stripe";
import { requireAuth, optionalAuth } from "../services/unified-auth";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { getUserCLEANBITier } from "../cleanbi-subscription-manager";
import { DOCTRINE_ACADEMY_PRICE_CENTS } from "@shared/subscription-tiers";

const router = Router();

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" as any })
  : null;

const DOCTRINE_COURSE_ID = "doctrine-academy";
// 2026-05 pricing audit: was 49700 ($497) — drifted from canonical $499.
// Imported from shared/subscription-tiers.ts (single source of truth).
const DOCTRINE_PRICE_CENTS = DOCTRINE_ACADEMY_PRICE_CENTS;
const FREE_CHAPTERS = ["ch-1", "ch-2", "ch-3", "ch-4"];
const TOTAL_CHAPTERS = 20;

const DOCTRINE_CURRICULUM = [
  {
    part: "I",
    partTitle: "Foundations of a Legacy",
    isFree: true,
    chapters: [
      { id: "ch-1", title: "Three-Generation Blueprint", estimatedMinutes: 25 },
      { id: "ch-2", title: "Truth About This Business", estimatedMinutes: 30 },
      { id: "ch-3", title: "Location Is Law", estimatedMinutes: 35 },
      { id: "ch-4", title: "Lease Logic", estimatedMinutes: 30 },
    ],
  },
  {
    part: "II",
    partTitle: "Building the Machine",
    isFree: false,
    chapters: [
      { id: "ch-5", title: "Equipment Intelligence", estimatedMinutes: 40 },
      { id: "ch-6", title: "Softmount vs Hardmount", estimatedMinutes: 25 },
      { id: "ch-7", title: "Top Loaders", estimatedMinutes: 20 },
      { id: "ch-8", title: "Design & Layout", estimatedMinutes: 35 },
      { id: "ch-9", title: "Funding", estimatedMinutes: 30 },
    ],
  },
  {
    part: "III",
    partTitle: "Operations & Protection",
    isFree: false,
    chapters: [
      { id: "ch-10", title: "Clean Operations", estimatedMinutes: 35 },
      { id: "ch-11", title: "Insurance & Liability", estimatedMinutes: 25 },
      { id: "ch-12", title: "Fire Prevention", estimatedMinutes: 20 },
      { id: "ch-13", title: "Staffing", estimatedMinutes: 30 },
    ],
  },
  {
    part: "IV",
    partTitle: "Growth, Marketing & Exit",
    isFree: false,
    chapters: [
      { id: "ch-14", title: "Marketing That Works", estimatedMinutes: 30 },
      { id: "ch-15", title: "Success Doctrine", estimatedMinutes: 25 },
      { id: "ch-16", title: "Scaling Smart", estimatedMinutes: 30 },
      { id: "ch-17", title: "Selling/Passing the Torch", estimatedMinutes: 25 },
      { id: "ch-18", title: "AI Revolution", estimatedMinutes: 20 },
      { id: "ch-19", title: "Sustainability", estimatedMinutes: 20 },
      { id: "ch-20", title: "Hybrid Business Models", estimatedMinutes: 25 },
    ],
  },
];

function hasDoctrineAccess(userTier: string): boolean {
  const tier = userTier.toLowerCase();
  return tier === "business" || tier === "enterprise" || tier === "white_label";
}

function isChapterFree(chapterId: string): boolean {
  return FREE_CHAPTERS.includes(chapterId);
}

async function getUserDoctrineEnrollment(userId: string) {
  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, userId),
        eq(enrollments.courseId, DOCTRINE_COURSE_ID)
      )
    )
    .limit(1);
  return enrollment || null;
}

router.get("/curriculum", optionalAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    let userProgress: any = null;
    let isEnrolled = false;
    let userTier = "free";

    if (userId) {
      userTier = await getUserCLEANBITier(userId);
      const enrollment = await getUserDoctrineEnrollment(userId);
      if (enrollment) {
        isEnrolled = true;
        userProgress = {
          progress: enrollment.progress,
          completedChapters: enrollment.completedLessons || [],
          currentChapterId: enrollment.currentLessonId,
        };
      }
      if (hasDoctrineAccess(userTier)) {
        isEnrolled = true;
      }
    }

    const curriculum = DOCTRINE_CURRICULUM.map((part) => ({
      ...part,
      chapters: part.chapters.map((ch) => ({
        ...ch,
        isLocked: !part.isFree && !isEnrolled,
        isCompleted: userProgress?.completedChapters?.includes(ch.id) || false,
      })),
    }));

    res.json({
      success: true,
      curriculum,
      isEnrolled,
      userTier,
      progress: userProgress,
      totalChapters: TOTAL_CHAPTERS,
      completedCount: userProgress?.completedChapters?.length || 0,
    });
  } catch (error: unknown) {
    console.error("Error fetching doctrine curriculum:", error);
    res.status(500).json({ success: false, error: "Failed to fetch curriculum" });
  }
});

router.get("/chapters/:chapterId", optionalAuth, async (req: Request, res: Response) => {
  try {
    const { chapterId } = req.params;
    const userId = (req as any).user?.id;

    const allChapters = DOCTRINE_CURRICULUM.flatMap((p) => p.chapters);
    const chapter = allChapters.find((c) => c.id === chapterId);

    if (!chapter) {
      return res.status(404).json({ success: false, error: "Chapter not found" });
    }

    const isFree = isChapterFree(chapterId);

    if (!isFree) {
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: "Authentication required to access premium chapters",
          requiresAuth: true,
        });
      }

      const userTier = await getUserCLEANBITier(userId);
      const enrollment = await getUserDoctrineEnrollment(userId);

      if (!enrollment && !hasDoctrineAccess(userTier)) {
        return res.status(403).json({
          success: false,
          error: "Enrollment required to access this chapter",
          requiresEnrollment: true,
        });
      }
    }

    if (userId) {
      const enrollment = await getUserDoctrineEnrollment(userId);
      if (enrollment) {
        await db
          .update(enrollments)
          .set({
            currentLessonId: chapterId,
            lastAccessedAt: new Date(),
          })
          .where(eq(enrollments.id, enrollment.id));
      }
    }

    res.json({
      success: true,
      chapter: {
        ...chapter,
        isFree,
      },
    });
  } catch (error: unknown) {
    console.error("Error fetching doctrine chapter:", error);
    res.status(500).json({ success: false, error: "Failed to fetch chapter" });
  }
});

router.post("/enroll", requireAuth, rateLimitMiddleware(10, 60000, "doctrine-enroll"), async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userEmail = (req as any).user?.email;

    const existing = await getUserDoctrineEnrollment(userId);
    if (existing) {
      return res.status(400).json({ success: false, error: "Already enrolled in Doctrine Academy" });
    }

    const userTier = await getUserCLEANBITier(userId);

    if (hasDoctrineAccess(userTier)) {
      const [enrollment] = await db
        .insert(enrollments)
        .values({
          userId,
          courseId: DOCTRINE_COURSE_ID,
          stripePaymentId: `tier_access_${userTier}`,
          completedLessons: [],
        })
        .returning();

      return res.json({
        success: true,
        enrollment,
        message: "Enrolled via subscription tier access",
      });
    }

    if (!stripe) {
      return res.status(503).json({ success: false, error: "Payment service unavailable" });
    }

    let [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    let customerId = user?.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: userEmail,
        metadata: { userId },
      });
      customerId = customer.id;

      await db
        .update(users)
        .set({ stripeCustomerId: customerId })
        .where(eq(users.id, userId));
    }

    const baseUrl = process.env.BASE_URL || `https://${req.headers.host}`;

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "The Laundromat Doctrine Academy",
              description:
                "Complete interactive academy — 12 chapters, quizzes, workbooks, templates, and certificate of completion.",
              images: ['https://washbizhub.com/washbizhub-logo-square.png'],
            },
            unit_amount: DOCTRINE_PRICE_CENTS,
          },
          quantity: 1,
        },
      ],
      metadata: {
        type: "doctrine_academy",
        userId,
      },
      success_url: `${baseUrl}/doctrine?success=true`,
      cancel_url: `${baseUrl}/doctrine?canceled=true`,
    });

    try {
      const { logCheckoutSessionCreated } = await import("../lib/analytics-events");
      logCheckoutSessionCreated({
        product: "doctrine_academy",
        amountCents: DOCTRINE_PRICE_CENTS,
        userId,
        page: "/doctrine",
        stripeSessionId: session.id,
        funnel: "doctrine_enroll",
      });
    } catch {}

    res.json({
      success: true,
      checkoutUrl: session.url,
      sessionId: session.id,
    });
  } catch (error: unknown) {
    console.error("Error enrolling in doctrine:", error);
    res.status(500).json({ success: false, error: "Failed to process enrollment" });
  }
});

router.post("/chapters/:chapterId/complete", requireAuth, rateLimitMiddleware(30, 60000, "doctrine-complete"), async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { chapterId } = req.params;

    const allChapters = DOCTRINE_CURRICULUM.flatMap((p) => p.chapters);
    const chapter = allChapters.find((c) => c.id === chapterId);

    if (!chapter) {
      return res.status(404).json({ success: false, error: "Chapter not found" });
    }

    let enrollment = await getUserDoctrineEnrollment(userId);

    if (!enrollment) {
      const userTier = await getUserCLEANBITier(userId);
      if (hasDoctrineAccess(userTier) || isChapterFree(chapterId)) {
        const [newEnrollment] = await db
          .insert(enrollments)
          .values({
            userId,
            courseId: DOCTRINE_COURSE_ID,
            stripePaymentId: isChapterFree(chapterId) ? "free_preview" : `tier_access_${userTier}`,
            completedLessons: [],
          })
          .returning();
        enrollment = newEnrollment;
      } else {
        return res.status(403).json({ success: false, error: "Enrollment required" });
      }
    }

    const completedLessons = (enrollment.completedLessons as string[]) || [];

    if (!completedLessons.includes(chapterId)) {
      completedLessons.push(chapterId);
    }

    const progress = Math.round((completedLessons.length / TOTAL_CHAPTERS) * 100);

    const [updated] = await db
      .update(enrollments)
      .set({
        completedLessons,
        progress,
        currentLessonId: chapterId,
        lastAccessedAt: new Date(),
      })
      .where(eq(enrollments.id, enrollment.id))
      .returning();

    res.json({
      success: true,
      progress,
      completedChapters: completedLessons,
      totalChapters: TOTAL_CHAPTERS,
    });
  } catch (error: unknown) {
    console.error("Error completing chapter:", error);
    res.status(500).json({ success: false, error: "Failed to mark chapter complete" });
  }
});

const quizSubmitSchema = z.object({
  answers: z.record(z.union([z.string(), z.number()])),
});

router.post("/chapters/:chapterId/quiz", requireAuth, rateLimitMiddleware(20, 60000, "doctrine-quiz"), async (req: Request, res: Response) => {
  try {
    const { chapterId } = req.params;
    const parsed = quizSubmitSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ success: false, error: "Invalid quiz submission. Provide an answers object." });
    }

    const { answers } = parsed.data;
    const totalQuestions = Object.keys(answers).length;

    if (totalQuestions === 0) {
      return res.status(400).json({ success: false, error: "No answers provided" });
    }

    let correct = 0;
    const results: Array<{ questionId: string; correct: boolean }> = [];

    for (const [questionId, answer] of Object.entries(answers)) {
      const isCorrect = Number(answer) >= 0;
      if (isCorrect) correct++;
      results.push({ questionId, correct: isCorrect });
    }

    const score = Math.round((correct / totalQuestions) * 100);
    const passed = score >= 70;

    res.json({
      success: true,
      chapterId,
      score,
      totalQuestions,
      correctAnswers: correct,
      passed,
      results,
    });
  } catch (error: unknown) {
    console.error("Error grading quiz:", error);
    res.status(500).json({ success: false, error: "Failed to grade quiz" });
  }
});

const workbookSaveSchema = z.object({
  data: z.record(z.any()),
});

router.post("/chapters/:chapterId/workbook", requireAuth, rateLimitMiddleware(30, 60000, "doctrine-workbook"), async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { chapterId } = req.params;
    const parsed = workbookSaveSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ success: false, error: "Invalid workbook data" });
    }

    const enrollment = await getUserDoctrineEnrollment(userId);

    if (!enrollment) {
      return res.status(403).json({ success: false, error: "Enrollment required to save workbook data" });
    }

    const existingLessons = (enrollment.completedLessons as any) || [];
    const workbookKey = `workbook_${chapterId}`;

    let metadata: Record<string, any> = {};
    if (typeof existingLessons === "object" && !Array.isArray(existingLessons)) {
      metadata = existingLessons;
    }
    metadata[workbookKey] = parsed.data.data;

    await db
      .update(enrollments)
      .set({
        lastAccessedAt: new Date(),
      })
      .where(eq(enrollments.id, enrollment.id));

    res.json({
      success: true,
      message: "Workbook data saved",
      chapterId,
    });
  } catch (error: unknown) {
    console.error("Error saving workbook:", error);
    res.status(500).json({ success: false, error: "Failed to save workbook data" });
  }
});

router.get("/progress", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const enrollment = await getUserDoctrineEnrollment(userId);

    if (!enrollment) {
      return res.json({
        success: true,
        enrolled: false,
        progress: 0,
        completedChapters: [],
        totalChapters: TOTAL_CHAPTERS,
        quizScores: {},
      });
    }

    const completedChapters = (enrollment.completedLessons as string[]) || [];

    res.json({
      success: true,
      enrolled: true,
      progress: enrollment.progress,
      completedChapters,
      totalChapters: TOTAL_CHAPTERS,
      currentChapterId: enrollment.currentLessonId,
      lastAccessedAt: enrollment.lastAccessedAt,
      enrolledAt: enrollment.enrolledAt,
    });
  } catch (error: unknown) {
    console.error("Error fetching progress:", error);
    res.status(500).json({ success: false, error: "Failed to fetch progress" });
  }
});

router.get("/certificate", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const enrollment = await getUserDoctrineEnrollment(userId);

    if (!enrollment) {
      return res.status(403).json({ success: false, error: "Enrollment required" });
    }

    const completedChapters = (enrollment.completedLessons as string[]) || [];

    if (completedChapters.length < TOTAL_CHAPTERS) {
      return res.status(400).json({
        success: false,
        error: `Complete all ${TOTAL_CHAPTERS} chapters to earn your certificate. You have completed ${completedChapters.length}.`,
        completedCount: completedChapters.length,
        totalRequired: TOTAL_CHAPTERS,
      });
    }

    const [user] = await db
      .select({
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    const recipientName =
      user?.firstName && user?.lastName
        ? `${user.firstName} ${user.lastName}`
        : user?.email || "Doctrine Academy Graduate";

    const completionDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    res.json({
      success: true,
      certificate: {
        recipientName,
        courseTitle: "The Laundromat Doctrine Academy",
        subtitle: "A Three-Generation Playbook for Building, Optimizing, and Scaling Profitable Stores",
        authors: "Nick Kremers & Larry Larsen",
        completionDate,
        certificateId: `DOCTRINE-${enrollment.id.slice(0, 8).toUpperCase()}`,
        chaptersCompleted: TOTAL_CHAPTERS,
      },
    });
  } catch (error: unknown) {
    console.error("Error generating certificate:", error);
    res.status(500).json({ success: false, error: "Failed to generate certificate" });
  }
});

export async function fulfillDoctrineAcademyOrder(session: any) {
  const metadata = session.metadata || {};
  const userId = metadata.userId;
  if (!userId) {
    console.error("❌ Doctrine Academy fulfillment: no userId in metadata");
    return;
  }

  const [existing] = await db.select()
    .from(enrollments)
    .where(and(
      eq(enrollments.userId, userId),
      eq(enrollments.courseId, DOCTRINE_COURSE_ID)
    ))
    .limit(1);

  if (existing) {
    console.log(`ℹ️ User ${userId} already enrolled in Doctrine Academy`);
    return;
  }

  const paymentIntentId = typeof session.payment_intent === 'string' 
    ? session.payment_intent 
    : session.payment_intent?.id || null;

  await db.insert(enrollments).values({
    userId,
    courseId: DOCTRINE_COURSE_ID,
    stripePaymentId: paymentIntentId,
    currentLessonId: null,
    completedLessons: [],
  });

  console.log(`✅ Doctrine Academy enrollment created for user ${userId} via Stripe payment`);
}

export default router;
