import { getErrorMessage } from "../utils/errors";
import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, requireAdmin } from "../services/unified-auth";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { db } from "../db";
import { courses, lessons } from "@shared/schema";
import { eq, asc, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  insertCourseSchema,
  insertLessonSchema,
  insertBookChapterSchema,
} from "@shared/schema";
import Stripe from "stripe";

const router = Router();

let stripe: Stripe | null = null;

if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2024-06-20" as any,
  });
}

const sanitizeQuiz = (quizData: any) => {
  if (!quizData || !quizData.questions) return null;

  return {
    ...quizData,
    questions: quizData.questions.map((q: any) => ({
      id: q.id,
      question: q.question,
      options: q.options,
    }))
  };
};

const transformLesson = (
  lesson: any,
  includeAnswers: boolean = false,
  includeContent: boolean = true,
) => ({
  ...lesson,
  // strip the full lesson body when the caller hasn't paid for / enrolled in
  // this course — preview-only renders use includeContent=false so curriculum
  // titles/descriptions still surface as a marketing teaser.
  content: includeContent
    ? {
        text: lesson.content || '',
        quiz: includeAnswers ? lesson.quizData : sanitizeQuiz(lesson.quizData),
        video: lesson.videoUrl || null,
        resources: lesson.resources || []
      }
    : {
        text: '',
        locked: true,
        preview: (lesson.content || '').slice(0, 240),
        quiz: null,
        video: null,
        resources: [],
      },
});

// MONETIZATION GATE — Doctrine Academy is $499 (or 1 yr Pro grants access).
// Lesson bodies and book chapter bodies are the paid IP. Anonymous / non-
// enrolled callers must not be able to extract them by curling the API.
async function userHasAcademyAccess(req: any, courseId?: string): Promise<{ ok: boolean; userId: string | null; reason?: string }> {
  const userId =
    req.user?.id ||
    req.user?.claims?.sub ||
    req.session?.userId ||
    null;
  if (!userId) return { ok: false, userId: null, reason: "auth" };
  try {
    const u: any = await storage.getUser(userId);
    if (u?.isAdmin) return { ok: true, userId };
    // Pro/Business/Enterprise subscription grants academy access (Doctrine
    // bundle includes 1 yr Pro — same effective access bar).
    const tier = String(u?.subscriptionTier || "").toLowerCase();
    if (tier === "pro" || tier === "business" || tier === "enterprise") {
      return { ok: true, userId };
    }
    if (u?.isPro === true) return { ok: true, userId };
    if (courseId) {
      const enrollment = await storage.getEnrollment(userId, courseId);
      if (enrollment) return { ok: true, userId };
    }
  } catch {}
  return { ok: false, userId, reason: "no-access" };
}

async function userHasBookAccessGate(req: any): Promise<{ ok: boolean; userId: string | null }> {
  const userId =
    req.user?.id ||
    req.user?.claims?.sub ||
    req.session?.userId ||
    null;
  if (!userId) return { ok: false, userId: null };
  try {
    const u: any = await storage.getUser(userId);
    if (u?.isAdmin) return { ok: true, userId };
    const tier = String(u?.subscriptionTier || "").toLowerCase();
    if (tier === "pro" || tier === "business" || tier === "enterprise" || u?.isPro === true) {
      return { ok: true, userId };
    }
    const access = await storage.getUserBookAccess(userId);
    if (access) return { ok: true, userId };
  } catch {}
  return { ok: false, userId };
}

router.get("/courses", async (req, res) => {
  try {
    const category = req.query.category as string | undefined;
    const published = req.query.published === "true" ? true : undefined;
    const courses = await storage.getCourses({ category, published });
    res.json(courses);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/courses/:id", async (req, res) => {
  try {
    const course = await storage.getCourse(req.params.id);
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }
    res.json(course);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/courses", requireAdmin, rateLimitMiddleware(20, 60000, "acad-course-create"), async (req, res) => {
  try {
    const validated = insertCourseSchema.parse(req.body);
    const course = await storage.createCourse(validated);
    res.json(course);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.post("/courses/:id/checkout", rateLimitMiddleware(10, 60000, "course-checkout"), async (req, res) => {
  try {
    const course = await storage.getCourse(req.params.id);
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }

    const checkoutSchema = z.object({ userId: z.string().min(1, "User ID required").max(200) });
    const cop = checkoutSchema.safeParse(req.body);
    if (!cop.success) return res.status(400).json({ error: cop.error.issues[0]?.message || "User ID required" });
    const { userId } = cop.data;

    const existing = await storage.getEnrollment(userId, course.id);
    if (existing) {
      return res.status(400).json({ error: "Already enrolled in this course" });
    }

    if (!stripe) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: course.title,
              description: course.description,
            images: ['https://washbizhub.com/washbizhub-logo-square.png'],
            },
            unit_amount: Math.round(parseFloat(course.price) * 100),
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${req.headers.origin}/courses/${course.id}?success=true`,
      cancel_url: `${req.headers.origin}/courses/${course.id}?canceled=true`,
      metadata: {
        userId,
        courseId: course.id,
        type: "course_purchase",
      },
    });

    res.json({ checkoutUrl: session.url });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/academy", async (req, res) => {
  try {
    const academyCourses = await db.query.courses.findMany({
      where: eq(courses.bundleGroupId, 'laundry-tech-academy'),
      orderBy: [asc(courses.tierLevel)],
    });
    res.json(academyCourses);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// Laundry Tech Academy bundle ($499 — 4 certification levels). Separate
// product from Doctrine Academy ($499). 2026-05 pricing audit removed the
// `STRIPE_PRICE_ACADEMY_BUNDLE` env-var lookup (the price it pointed at is
// INACTIVE in Stripe); checkout now uses the inline `price_data` path
// unconditionally, which is the canonical $499 cents amount.
router.post("/academy/bundle/checkout", rateLimitMiddleware(10, 60000, "academy-checkout"), async (req, res) => {
  try {
    const bundleSchema = z.object({ userId: z.string().min(1, "User ID required").max(200) });
    const bp = bundleSchema.safeParse(req.body);
    if (!bp.success) return res.status(400).json({ error: bp.error.issues[0]?.message || "User ID required" });
    const { userId } = bp.data;

    if (!stripe) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Laundry Tech Academy - Complete Bundle",
              description: "All 4 certification levels: Attendant Essentials, Certified Tech, Advanced Tech, and Master Tech. Save $598!",
              images: ['https://washbizhub.com/washbizhub-logo-square.png'],
            },
            unit_amount: 49900,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${req.headers.origin}/academy?success=true`,
      cancel_url: `${req.headers.origin}/academy?canceled=true`,
      metadata: {
        userId,
        type: "academy_bundle",
        courseIds: "academy-level-1,academy-level-2,academy-level-3,academy-level-4",
      },
    });

    res.json({ checkoutUrl: session.url });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/academy/populate-lessons", requireAdmin, rateLimitMiddleware(5, 60000, "acad-populate"), async (req, res) => {
  try {
    const { tierLevel } = req.body;

    const tierSkillMap: { [key: number]: string[] } = {
      1: ['basic'],
      2: ['intermediate'],
      3: ['advanced', 'professional'],
      4: ['basic', 'intermediate', 'advanced', 'professional'],
    };

    const courseIds: { [key: number]: string } = {
      1: 'academy-level-1',
      2: 'academy-level-2',
      3: 'academy-level-3',
      4: 'academy-level-4',
    };

    const tiersToProcess = tierLevel ? [tierLevel] : [1, 2, 3, 4];
    const results: any[] = [];

    for (const tier of tiersToProcess) {
      const courseId = courseIds[tier];
      const skillLevels = tierSkillMap[tier];

      const existingLessons = await db.query.lessons.findMany({
        where: eq(lessons.courseId, courseId),
      });

      if (existingLessons.length > 0) {
        results.push({
          tier,
          courseId,
          status: 'skipped',
          message: `Already has ${existingLessons.length} lessons`,
          existingCount: existingLessons.length
        });
        continue;
      }

      const diagnosticCodes = await db.query.diagnosticCodes.findMany({
        where: inArray(diagnosticCodes.skillLevel, skillLevels),
        orderBy: [asc(diagnosticCodes.manufacturer), asc(diagnosticCodes.code)],
      });

      const byManufacturer: { [key: string]: typeof diagnosticCodes } = {};
      for (const code of diagnosticCodes) {
        const mfr = code.manufacturer || 'General';
        if (!byManufacturer[mfr]) byManufacturer[mfr] = [];
        byManufacturer[mfr].push(code);
      }

      let lessonOrder = 1;
      let createdCount = 0;

      for (const [manufacturer, codes] of Object.entries(byManufacturer)) {
        const moduleTitle = `${manufacturer} Error Codes`;

        const lessonContent = codes.slice(0, 20).map((code: any) => {
          const parts = code.partsWithPricing ?
            (code.partsWithPricing as any[]).map((p: any) => `${p.name}: $${p.price}`).join(', ') :
            'No parts data';

          return `
## ${code.code}: ${code.title}

**Severity:** ${code.severity || 'Medium'}
**Machine Type:** ${code.machineType || 'Unknown'}
**Estimated Repair Time:** ${code.estimatedRepairTime || 30} minutes

### Description
${code.description || 'No description available'}

### Possible Causes
${(code.possibleCauses as string[] || []).map((c: string) => `- ${c}`).join('\n')}

### Troubleshooting Steps
${(code.troubleshootingSteps as string[] || []).map((s: string, i: number) => `${i + 1}. ${s}`).join('\n')}

### Parts & Pricing
${parts}

${code.quickFix ? `### Quick Fix\n${code.quickFix}` : ''}
`;
        }).join('\n---\n');

        const quizQuestions = codes.slice(0, 5).map((code: any, idx: number) => ({
          id: `q${idx + 1}`,
          question: `What is the primary cause of error code ${code.code} on ${manufacturer} equipment?`,
          options: [
            (code.possibleCauses as string[])?.[0] || 'Component failure',
            'Power supply issue',
            'User error',
            'Software glitch',
          ],
          correctAnswer: 0,
          explanation: code.quickFix || `The primary fix for ${code.code} involves addressing ${(code.possibleCauses as string[])?.[0] || 'the component failure'}.`
        }));

        await storage.createLesson({
          courseId,
          title: moduleTitle,
          description: `Learn to diagnose and repair ${codes.length} ${manufacturer} error codes`,
          order: lessonOrder++,
          duration: Math.min(codes.length * 3, 45),
          content: lessonContent,
          quizData: {
            questions: quizQuestions,
            passingScore: 70,
          },
          isFree: tier === 1,
        });
        createdCount++;
      }

      results.push({
        tier,
        courseId,
        status: 'created',
        lessonsCreated: createdCount,
        totalCodes: diagnosticCodes.length,
        manufacturers: Object.keys(byManufacturer).length,
      });
    }

    res.json({
      success: true,
      message: 'Academy lessons populated from diagnostic codes',
      results
    });
  } catch (error: unknown) {
    console.error('Academy populate error:', error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/courses/:courseId/lessons", async (req, res) => {
  try {
    const lessons = await storage.getLessons(req.params.courseId);
    const access = await userHasAcademyAccess(req, req.params.courseId);
    const transformed = lessons.map(lesson => transformLesson(lesson, false, access.ok));
    res.json(transformed);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/lessons", async (req, res) => {
  try {
    const { courseId } = req.query;
    if (!courseId || typeof courseId !== 'string') {
      return res.status(400).json({ error: "courseId query parameter is required" });
    }
    const lessons = await storage.getLessons(courseId);
    const access = await userHasAcademyAccess(req, courseId);
    const transformed = lessons.map(lesson => transformLesson(lesson, false, access.ok));
    res.json(transformed);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/lessons/:lessonId", async (req, res) => {
  try {
    const lesson = await storage.getLesson(req.params.lessonId);
    if (!lesson) {
      return res.status(404).json({ error: "Lesson not found" });
    }
    const access = await userHasAcademyAccess(req, (lesson as any).courseId);
    if (!access.ok) {
      return res.status(402).json({
        error: "Enrollment required",
        message: "Doctrine Academy lessons are paid content. Purchase the bundle ($499 — includes 1 year of Pro) or unlock with a Pro subscription.",
        paywall: true,
        checkoutUrl: `/academy?intent=lesson&courseId=${(lesson as any).courseId || ''}`,
        // expose only metadata as a teaser — title, order, duration — but
        // strip the actual lesson body so curl/scrape can't extract paid IP.
        preview: {
          id: (lesson as any).id,
          title: (lesson as any).title,
          description: (lesson as any).description,
          orderIndex: (lesson as any).orderIndex,
          durationMinutes: (lesson as any).durationMinutes,
        },
      });
    }
    res.json(transformLesson(lesson, false, true));
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/lessons", requireAdmin, rateLimitMiddleware(20, 60000, "acad-lesson-create"), async (req, res) => {
  try {
    const validated = insertLessonSchema.parse(req.body);
    const lesson = await storage.createLesson(validated);
    res.json(lesson);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.post("/lessons/:lessonId/grade/question", rateLimitMiddleware(20, 60000, "lesson-grade"), async (req, res) => {
  try {
    const { lessonId } = req.params;
    const gradeSchema = z.object({ questionId: z.string().or(z.number()), answer: z.string().or(z.number()) });
    const gp = gradeSchema.safeParse(req.body);
    if (!gp.success) return res.status(400).json({ error: "questionId and answer are required" });
    const { questionId, answer } = gp.data;
    const lesson = await storage.getLesson(lessonId);
    if (!lesson || !lesson.quizData) return res.status(404).json({ error: "Not found" });
    const quizData = lesson.quizData as any;
    const question = quizData.questions?.find((q: any) => String(q.id) === String(questionId));
    if (!question) return res.status(404).json({ error: "Question not found" });
    const isCorrect = Number(answer) === Number(question.correctAnswer);
    res.json({
      correct: isCorrect,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation || null,
      hint: question.hint || null,
      points: question.points || 10,
      category: question.category || null,
    });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/lessons/:lessonId/grade", requireAuth, rateLimitMiddleware(20, 60000, "acad-grade"), async (req, res) => {
  try {
    const { lessonId } = req.params;
    const gradeFullSchema = z.object({ answers: z.record(z.any()) });
    const gfp = gradeFullSchema.safeParse(req.body);
    if (!gfp.success) return res.status(400).json({ error: gfp.error.issues[0]?.message || "answers object is required" });
    const { answers } = gfp.data;


    const lesson = await storage.getLesson(lessonId);
    if (!lesson || !lesson.quizData) {
      console.error("[GRADE] Lesson or quiz not found");
      return res.status(404).json({ error: "Lesson or quiz not found" });
    }

    const quizData = lesson.quizData as any;

    if (!quizData.questions) {
      console.error("[GRADE] No questions in quiz data");
      return res.status(400).json({ error: "Invalid quiz data" });
    }

    let correct = 0;
    const total = quizData.questions.length;
    const results = quizData.questions.map((q: any) => {
      const userAnswer = answers[q.id];
      const isCorrect = userAnswer === q.correctAnswer;
      if (isCorrect) correct++;


      return {
        questionId: q.id,
        correct: isCorrect,
        explanation: q.explanation || null
      };
    });

    const score = correct;
    const passed = (score / total) >= (quizData.passingScore || 70) / 100;


    res.json({
      score,
      total,
      passed,
      results
    });
  } catch (error: unknown) {
    console.error("[GRADE] Error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/enrollments", async (req, res) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) {
      return res.status(400).json({ error: "User ID required" });
    }
    const enrollments = await storage.getEnrollments(userId);
    res.json(enrollments);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.put("/enrollments/:id/progress", requireAuth, rateLimitMiddleware(30, 60000, "acad-progress"), async (req, res) => {
  try {
    const progressSchema = z.object({ progress: z.number().min(0).max(100), currentLessonId: z.string().max(200).optional(), completedLessons: z.array(z.string()).optional() });
    const prp = progressSchema.safeParse(req.body);
    if (!prp.success) return res.status(400).json({ error: prp.error.issues[0]?.message || "Invalid progress data" });
    const { progress, currentLessonId, completedLessons } = prp.data;
    const updated = await storage.updateEnrollmentProgress(
      req.params.id,
      progress,
      currentLessonId,
      completedLessons
    );
    res.json(updated);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/book/chapters", async (req, res) => {
  try {
    const chapters = await storage.getBookChapters();
    const access = await userHasBookAccessGate(req);
    // Always return chapter list metadata (titles + summaries are marketing).
    // Strip body content for non-purchasers so the book can't be scraped.
    const safe = chapters.map((c: any) => ({
      ...c,
      content: access.ok ? c.content : '',
      locked: !access.ok,
      preview: access.ok ? undefined : (typeof c.content === 'string' ? c.content.slice(0, 280) : ''),
    }));
    res.json(safe);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/book/chapters/:id", async (req, res) => {
  try {
    const chapter: any = await storage.getBookChapter(req.params.id);
    if (!chapter) {
      return res.status(404).json({ error: "Chapter not found" });
    }
    const access = await userHasBookAccessGate(req);
    if (!access.ok) {
      return res.status(402).json({
        error: "Book access required",
        message: "Full chapter content is paid. Purchase the book or unlock with Pro.",
        paywall: true,
        checkoutUrl: `/academy?intent=book&chapter=${chapter.id}`,
        preview: {
          id: chapter.id,
          title: chapter.title,
          summary: chapter.summary || null,
          orderIndex: chapter.orderIndex,
          excerpt: typeof chapter.content === 'string' ? chapter.content.slice(0, 280) : '',
        },
      });
    }
    res.json(chapter);
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/book/chapters", requireAdmin, rateLimitMiddleware(20, 60000, "acad-chapter-create"), async (req, res) => {
  try {
    const validated = insertBookChapterSchema.parse(req.body);
    const chapter = await storage.createBookChapter(validated);
    res.json(chapter);
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) });
  }
});

router.get("/book/access", async (req, res) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) {
      return res.status(400).json({ error: "User ID required" });
    }
    const access = await storage.getUserBookAccess(userId);
    res.json({ hasAccess: !!access });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/book/purchase", rateLimitMiddleware(10, 60000, "book-purchase"), async (req, res) => {
  try {
    const purchaseSchema = z.object({ userId: z.string().min(1, "User ID required").max(200) });
    const psp = purchaseSchema.safeParse(req.body);
    if (!psp.success) return res.status(400).json({ error: psp.error.issues[0]?.message || "User ID required" });
    const { userId } = psp.data;

    const existing = await storage.getUserBookAccess(userId);
    if (existing) {
      return res.status(400).json({ error: "Already has book access" });
    }

    if (!stripe) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "The Complete Laundromat Playbook",
              description: "Interactive digital book with embedded calculators and tools",
            images: ['https://washbizhub.com/washbizhub-logo-square.png'],
            },
            unit_amount: 4700,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${req.headers.origin}/book?success=true`,
      cancel_url: `${req.headers.origin}/book?canceled=true`,
      metadata: {
        userId,
        type: "book_purchase",
      },
    });

    res.json({ checkoutUrl: session.url });
  } catch (error: unknown) {
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

export default router;
