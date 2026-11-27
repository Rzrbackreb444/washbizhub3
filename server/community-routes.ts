import type { Express, Request, Response } from "express";
import { db } from "./db";
import { communityJobs, storeShowcases, blogPosts, insertCommunityJobSchema, insertStoreShowcaseSchema } from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";
import { z } from "zod";
import multer from "multer";
import { ObjectStorageService, objectStorageClient, parseObjectPath } from "./objectStorage";
import { triggerCustomIndexing } from "./content-indexing-hooks";
import { getAllIndexableStaticRoutes } from "./seo/route-registry";

const uploadRateMap = new Map<string, { count: number; resetAt: number }>();
const UPLOAD_RATE_LIMIT = 10;
const UPLOAD_RATE_WINDOW = 60 * 60 * 1000;

function checkUploadRate(ip: string): boolean {
  const now = Date.now();
  const entry = uploadRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    uploadRateMap.set(ip, { count: 1, resetAt: now + UPLOAD_RATE_WINDOW });
    return true;
  }
  if (entry.count >= UPLOAD_RATE_LIMIT) return false;
  entry.count++;
  return true;
}

const INDEXNOW_KEY = "washbizhub2024indexnow";
const INDEXNOW_ENDPOINTS = [
  "https://api.indexnow.org/indexnow",
  "https://www.bing.com/indexnow",
  "https://searchadvisor.naver.com/indexnow",
];

async function batchIndexNow(urls: string[]): Promise<void> {
  const payload = { host: "washbizhub.com", key: INDEXNOW_KEY, urlList: urls.slice(0, 10000) };
  for (const endpoint of INDEXNOW_ENDPOINTS) {
    try {
      await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      console.log(`✅ IndexNow submitted to ${endpoint}: ${urls.length} URLs`);
    } catch (err) {
      console.error(`❌ IndexNow failed for ${endpoint}:`, err);
    }
  }
}

const mediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp",
    ];
    cb(null, allowed.includes(file.mimetype));
  },
});

const BASE_URL = "https://washbizhub.com";

// Source of truth for indexable URLs: SEO route registry (290+ paths).
function getRegistryStaticUrls(): string[] {
  return getAllIndexableStaticRoutes().map(({ path }) => `${BASE_URL}${path}`);
}

export function registerCommunityRoutes(app: Express) {

  // ── JOBS BOARD ──────────────────────────────────────────────────────────────

  app.get("/api/community/jobs", async (req: Request, res: Response) => {
    try {
      const { type, state, city, direction, search, page: pageParam, limit: limitParam } = req.query as Record<string, string>;
      const limit = Math.min(parseInt(limitParam || "12", 10), 50);
      const page = Math.max(1, parseInt(pageParam || "1", 10));

      const jobs = await db.select().from(communityJobs)
        .where(eq(communityJobs.status, "active"))
        .orderBy(desc(communityJobs.featured), desc(communityJobs.postedAt));

      let filtered = jobs;
      if (type && type !== "all") filtered = filtered.filter(j => j.jobType === type);
      if (state && state !== "all") filtered = filtered.filter(j => j.state === state);
      if (city && city !== "all") filtered = filtered.filter(j => j.city.toLowerCase() === city.toLowerCase());
      if (direction && direction !== "all") filtered = filtered.filter(j => j.direction === direction);
      if (search) {
        const q = search.toLowerCase();
        filtered = filtered.filter(j =>
          j.title.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q) ||
          (j.storeName ?? "").toLowerCase().includes(q) ||
          j.city.toLowerCase().includes(q)
        );
      }

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const currentPage = Math.min(page, totalPages);
      const paginatedJobs = filtered.slice((currentPage - 1) * limit, currentPage * limit);

      res.json({ jobs: paginatedJobs, total, page: currentPage, totalPages });
    } catch (err) {
      console.error("[community-routes] GET /api/community/jobs error:", err);
      res.status(500).json({ error: "Failed to fetch jobs" });
    }
  });

  app.post("/api/community/jobs", async (req: Request, res: Response) => {
    try {
      const data = insertCommunityJobSchema.parse(req.body);
      const [job] = await db.insert(communityJobs).values(data).returning();
      // Auto-index: refresh list pages AND the new per-job detail URL so the
      // SSR JobPosting JSON-LD page gets crawled directly (Google Jobs surface).
      triggerCustomIndexing("/jobs", { immediate: true });
      triggerCustomIndexing("/community/jobs", { immediate: true });
      triggerCustomIndexing(`/community/jobs/${job.id}`, { immediate: true });
      res.status(201).json(job);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
      console.error("[community-routes] POST /api/community/jobs error:", err);
      res.status(500).json({ error: "Failed to create job posting" });
    }
  });

  app.get("/api/community/jobs/:id", async (req: Request, res: Response) => {
    try {
      const [job] = await db.select().from(communityJobs).where(eq(communityJobs.id, req.params.id));
      if (!job) return res.status(404).json({ error: "Job not found" });
      res.json(job);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch job" });
    }
  });

  // ── MEDIA UPLOAD (photos/videos for showcase submissions) ──────────────────

  app.post("/api/community/upload", mediaUpload.single("file"), async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || req.socket.remoteAddress || "unknown";
      if (!checkUploadRate(clientIp)) {
        return res.status(429).json({ error: "Upload limit reached. Try again later." });
      }
      if (!req.file) return res.status(400).json({ error: "No file provided" });
      if (!req.file.mimetype.startsWith("image/")) {
        return res.status(400).json({ error: "Only image files are allowed" });
      }

      const objectStorage = new ObjectStorageService();
      const safeName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
      const fileName = `community/${Date.now()}-${safeName}`;
      const publicDir = objectStorage.getPublicObjectSearchPaths()[0];
      const fullPath = `${publicDir}/${fileName}`;

      const { bucketName, objectName } = parseObjectPath(fullPath);
      const bucket = objectStorageClient.bucket(bucketName);
      const fileRef = bucket.file(objectName);

      await fileRef.save(req.file.buffer, {
        contentType: req.file.mimetype,
        metadata: { cacheControl: "public, max-age=31536000" },
      });

      const publicUrl = `/api/public-objects/${fileName}`;
      const isVideo = req.file.mimetype.startsWith("video/");

      res.json({ url: publicUrl, type: isVideo ? "video" : "image", name: req.file.originalname, size: req.file.size });
    } catch (err: unknown) {
      console.error("[community-routes] Upload error:", err);
      res.status(500).json({ error: err.message || "Upload failed" });
    }
  });

  // ── STORE SHOWCASE ───────────────────────────────────────────────────────────

  app.get("/api/community/showcases", async (req: Request, res: Response) => {
    try {
      const { state, search } = req.query as Record<string, string>;

      const showcases = await db.select().from(storeShowcases)
        .where(eq(storeShowcases.status, "approved"))
        .orderBy(desc(storeShowcases.featured), desc(storeShowcases.approvedAt));

      let filtered = showcases;
      if (state && state !== "all") filtered = filtered.filter(s => s.state === state);
      if (search) {
        const q = search.toLowerCase();
        filtered = filtered.filter(s =>
          s.storeName.toLowerCase().includes(q) ||
          s.ownerName.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          (s.description ?? "").toLowerCase().includes(q)
        );
      }
      res.json(filtered);
    } catch (err) {
      console.error("[community-routes] GET /api/community/showcases error:", err);
      res.status(500).json({ error: "Failed to fetch showcases" });
    }
  });

  app.post("/api/community/showcases", async (req: Request, res: Response) => {
    try {
      const data = insertStoreShowcaseSchema.parse(req.body);
      const [showcase] = await db.insert(storeShowcases).values(data).returning();
      // Auto-index: refresh community + showcases pages so search engines pick up the new submission
      triggerCustomIndexing("/community", { immediate: true });
      triggerCustomIndexing("/community/showcases", { immediate: true });
      // The detail page only becomes publicly indexable once an admin
      // approves the submission, so we don't ping the /showcase/:id URL
      // here — that happens in the approval handler.
      try {
        const { pingNewContent } = await import("./lib/gsc-service-account");
        pingNewContent("/showcase");
      } catch {}
      res.status(201).json(showcase);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
      console.error("[community-routes] POST /api/community/showcases error:", err);
      res.status(500).json({ error: "Failed to submit showcase" });
    }
  });

  app.get("/api/community/showcases/:id", async (req: Request, res: Response) => {
    try {
      const [showcase] = await db.select().from(storeShowcases).where(eq(storeShowcases.id, req.params.id));
      if (!showcase) return res.status(404).json({ error: "Showcase not found" });
      res.json(showcase);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch showcase" });
    }
  });

  app.post("/api/community/showcases/:id/view", async (req: Request, res: Response) => {
    try {
      await db.update(storeShowcases)
        .set({ viewCount: sql`COALESCE(view_count, 0) + 1` })
        .where(eq(storeShowcases.id, req.params.id));
      res.json({ ok: true });
    } catch {
      res.json({ ok: false });
    }
  });

  // ── STATS ───────────────────────────────────────────────────────────────────

  app.get("/api/community/stats", async (req: Request, res: Response) => {
    try {
      const [jobCount] = await db.select({ count: sql<number>`count(*)::int` }).from(communityJobs).where(eq(communityJobs.status, "active"));
      const [showcaseCount] = await db.select({ count: sql<number>`count(*)::int` }).from(storeShowcases).where(eq(storeShowcases.status, "approved"));
      res.json({
        activeJobs: Number(jobCount?.count ?? 0),
        storeShowcases: Number(showcaseCount?.count ?? 0),
        members: 35779,
        states: 50,
      });
    } catch {
      res.json({ activeJobs: 0, storeShowcases: 0, members: 35779, states: 50 });
    }
  });

  // ── INDEXNOW: BATCH INDEX ALL CONTENT ───────────────────────────────────────

  app.post("/api/community/index-all", async (req: Request, res: Response) => {
    try {
      const posts = await db.select({ slug: blogPosts.slug })
        .from(blogPosts)
        .where(eq(blogPosts.status, "published"));

      const blogUrls = posts.map(p => `${BASE_URL}/blog/${p.slug}`);
      const registryUrls = getRegistryStaticUrls();
      // De-dupe in case a registry route overlaps with a blog url
      const allUrls = Array.from(new Set([...registryUrls, ...blogUrls]));

      console.log(`🔍 IndexNow batch: Submitting ${allUrls.length} URLs...`);
      await batchIndexNow(allUrls);
      console.log(`✅ IndexNow batch complete: ${allUrls.length} URLs submitted`);

      res.json({
        success: true,
        submitted: allUrls.length,
        breakdown: {
          registryStaticPages: registryUrls.length,
          blogPosts: blogUrls.length,
        },
        urls: allUrls,
      });
    } catch (err: unknown) {
      console.error("[community-routes] index-all error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // ── SEED SAMPLE JOB LISTINGS ────────────────────────────────────────────────
  // Seeder disabled — jobs board is user-generated content only
  (async () => {
    try {
      return; // Disabled: no seeded job listings

      const sampleJobs = [
        {
          title: "Service Technician — Commercial Laundry Equipment",
          jobType: "technician",
          description: "Kremers Laundry Equipment is hiring a full-time service technician in the Dallas-Fort Worth metro area. You'll diagnose, repair, and maintain commercial washers and dryers (Dexter, Speed Queen, Continental Girbau) across multiple laundromat locations. Must have strong mechanical aptitude, reliable transportation, and the ability to work independently. We offer competitive pay, benefits, a company vehicle, and ongoing factory training. Join a team that's been serving the laundromat industry for decades.",
          storeName: "Kremers Laundry Equipment",
          city: "Dallas",
          state: "TX",
          compensation: "$28-38/hr + benefits",
          compensationType: "hourly",
          contactName: "Nick Kremers",
          contactEmail: "nick@washbizhub.com",
          contactPhone: "(214) 555-0100",
          requirements: "3+ years commercial laundry equipment experience. Must know Dexter and Speed Queen platforms. EPA 608 certification preferred. Valid TX driver's license. Able to lift 75 lbs. Own basic hand tools.",
          images: [
            "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=800&q=80",
          ],
          featured: true,
          status: "active",
        },
        {
          title: "Content Writer — Laundromat Industry",
          jobType: "other",
          description: "WashBizHub is looking for a talented content writer to join our growing team. This is a fully remote position. You will create blog articles, guides, social media content, and marketing copy focused on the laundromat and commercial laundry industry. Topics include business operations, equipment reviews, investment analysis, startup guides, and industry trends. Ideal for writers with business or trade industry writing experience who can produce well-researched, SEO-optimized content consistently.",
          storeName: "WashBizHub Community",
          city: "Remote",
          state: "TX",
          compensation: "$50K-65K/yr",
          compensationType: "salary",
          contactName: "WashBizHub HR",
          contactEmail: "jobs@washbizhub.com",
          contactPhone: "",
          requirements: "2+ years content writing or journalism experience. Strong research skills. SEO knowledge preferred. Familiarity with the laundromat or small business industry is a plus. Must be able to produce 3-5 articles per week. Portfolio or writing samples required.",
          images: [
            "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=800&q=80",
          ],
          featured: false,
          status: "active",
        },
      ];

      for (const job of sampleJobs) {
        await db.insert(communityJobs).values(job);
      }
      console.log("✅ Seeded 2 sample community job listings");
    } catch (err) {
      console.error("[community-routes] Job seeding error:", err);
    }
  })();

  console.log("✅ Community routes registered (Jobs Board + Store Showcase + Media Upload)");
}
