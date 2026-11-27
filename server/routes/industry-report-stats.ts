import { Router } from "express";
import { db } from "../db";
import { laundromatLocations, newsletterSubscribers } from "../../shared/schema";
import { sql, eq } from "drizzle-orm";
import { cacheGet, cacheSet } from "../cleanbi-cache-layer";
import { rateLimitMiddleware } from "../redis-rate-limiter";

const router = Router();
const CACHE_KEY = "industry-report:2026:v1";
const CACHE_TTL = 86400;

interface IndustryReportStats {
  generatedAt: string;
  totals: {
    locations: number;
    states: number;
    cities: number;
    claimed: number;
    verified: number;
  };
  topStates: Array<{ state: string; locations: number; avgWashers: number; avgDryers: number }>;
  underservedMetros: Array<{ city: string; state: string; locations: number; population_proxy: number }>;
  equipmentMix: {
    avgWashersPerStore: number;
    avgDryersPerStore: number;
    pctWithLargeMachines: number;
    pctWith24Hr: number;
    pctCardEnabled: number;
    pctWashAndFold: number;
  };
  demographics: {
    avgMedianIncome: number;
    avgRenterPct: number;
    avgPopulationDensity: number;
    avgWalkScore: number;
    avgCompetitorsNearby: number;
  };
  reviewQuality: {
    avgRating: number;
    avgReviewCount: number;
    pctRated4Plus: number;
  };
}

async function computeStats(): Promise<IndustryReportStats> {
  const totalsRow = await db.execute(sql`
    SELECT
      COUNT(*)::int AS locations,
      COUNT(DISTINCT state)::int AS states,
      COUNT(DISTINCT (city || '|' || state))::int AS cities,
      COUNT(*) FILTER (WHERE claimed = true)::int AS claimed,
      COUNT(*) FILTER (WHERE verified = true)::int AS verified
    FROM laundromat_locations
    WHERE status = 'active'
  `);
  const totals = (totalsRow.rows[0] as any) ?? {};

  const topStatesRes = await db.execute(sql`
    SELECT state,
           COUNT(*)::int AS locations,
           ROUND(AVG(NULLIF(washer_count, 0)))::int AS avg_washers,
           ROUND(AVG(NULLIF(dryer_count, 0)))::int AS avg_dryers
    FROM laundromat_locations
    WHERE status = 'active' AND state IS NOT NULL AND state <> ''
    GROUP BY state
    ORDER BY COUNT(*) DESC
    LIMIT 10
  `);

  const underservedRes = await db.execute(sql`
    SELECT city, state, COUNT(*)::int AS locations,
           ROUND(AVG(NULLIF(population_density, 0)))::int AS population_proxy
    FROM laundromat_locations
    WHERE status = 'active' AND city IS NOT NULL AND population_density IS NOT NULL
      AND population_density > 5000
    GROUP BY city, state
    HAVING COUNT(*) BETWEEN 1 AND 4
    ORDER BY AVG(population_density) DESC
    LIMIT 15
  `);

  const equipmentRes = await db.execute(sql`
    SELECT
      ROUND(AVG(NULLIF(washer_count, 0)))::int AS avg_washers,
      ROUND(AVG(NULLIF(dryer_count, 0)))::int AS avg_dryers,
      ROUND(100.0 * AVG(CASE WHEN has_large_machines THEN 1 ELSE 0 END))::int AS pct_large,
      ROUND(100.0 * AVG(CASE WHEN is_24_hours THEN 1 ELSE 0 END))::int AS pct_24hr,
      ROUND(100.0 * AVG(CASE WHEN 'Card' = ANY(payment_methods) OR 'App' = ANY(payment_methods) THEN 1 ELSE 0 END))::int AS pct_card,
      ROUND(100.0 * AVG(CASE WHEN 'Wash & Fold' = ANY(services) OR 'Drop-off' = ANY(services) THEN 1 ELSE 0 END))::int AS pct_wdf
    FROM laundromat_locations
    WHERE status = 'active'
  `);
  const equip = (equipmentRes.rows[0] as any) ?? {};

  const demoRes = await db.execute(sql`
    SELECT
      ROUND(AVG(NULLIF(median_income, 0)))::int AS avg_income,
      ROUND(AVG(NULLIF(renter_percentage::numeric, 0)), 1)::float AS avg_renter,
      ROUND(AVG(NULLIF(population_density, 0)))::int AS avg_density,
      ROUND(AVG(NULLIF(walk_score, 0)))::int AS avg_walk,
      ROUND(AVG(NULLIF(nearby_competitor_count, 0)), 1)::float AS avg_comp
    FROM laundromat_locations
    WHERE status = 'active'
  `);
  const demo = (demoRes.rows[0] as any) ?? {};

  const reviewRes = await db.execute(sql`
    SELECT
      ROUND(AVG(NULLIF(rating::numeric, 0)), 2)::float AS avg_rating,
      ROUND(AVG(NULLIF(review_count, 0)))::int AS avg_reviews,
      ROUND(100.0 * AVG(CASE WHEN rating::numeric >= 4.0 THEN 1 ELSE 0 END))::int AS pct_4plus
    FROM laundromat_locations
    WHERE status = 'active' AND rating::numeric > 0
  `);
  const rev = (reviewRes.rows[0] as any) ?? {};

  return {
    generatedAt: new Date().toISOString(),
    totals: {
      locations: Number(totals.locations) || 0,
      states: Number(totals.states) || 0,
      cities: Number(totals.cities) || 0,
      claimed: Number(totals.claimed) || 0,
      verified: Number(totals.verified) || 0,
    },
    topStates: topStatesRes.rows.map((r: any) => ({
      state: r.state,
      locations: Number(r.locations),
      avgWashers: Number(r.avg_washers) || 0,
      avgDryers: Number(r.avg_dryers) || 0,
    })),
    underservedMetros: underservedRes.rows.map((r: any) => ({
      city: r.city,
      state: r.state,
      locations: Number(r.locations),
      population_proxy: Number(r.population_proxy) || 0,
    })),
    equipmentMix: {
      avgWashersPerStore: Number(equip.avg_washers) || 0,
      avgDryersPerStore: Number(equip.avg_dryers) || 0,
      pctWithLargeMachines: Number(equip.pct_large) || 0,
      pctWith24Hr: Number(equip.pct_24hr) || 0,
      pctCardEnabled: Number(equip.pct_card) || 0,
      pctWashAndFold: Number(equip.pct_wdf) || 0,
    },
    demographics: {
      avgMedianIncome: Number(demo.avg_income) || 0,
      avgRenterPct: Number(demo.avg_renter) || 0,
      avgPopulationDensity: Number(demo.avg_density) || 0,
      avgWalkScore: Number(demo.avg_walk) || 0,
      avgCompetitorsNearby: Number(demo.avg_comp) || 0,
    },
    reviewQuality: {
      avgRating: Number(rev.avg_rating) || 0,
      avgReviewCount: Number(rev.avg_reviews) || 0,
      pctRated4Plus: Number(rev.pct_4plus) || 0,
    },
  };
}

router.get("/2026", async (_req, res) => {
  try {
    const cached = await cacheGet<IndustryReportStats>(CACHE_KEY);
    if (cached) return res.json({ ...cached, cached: true });

    const stats = await computeStats();
    await cacheSet(CACHE_KEY, stats, CACHE_TTL);
    res.json({ ...stats, cached: false });
  } catch (err) {
    console.error("[industry-report] stats error:", err);
    res.status(500).json({ error: "Failed to compute industry stats" });
  }
});

router.post("/2026/lead", rateLimitMiddleware(5, 60_000, "industry-report-lead"), async (req, res) => {
  try {
    const { email, firstName } = req.body ?? {};
    if (!email || typeof email !== "string" || !email.includes("@")) {
      return res.status(400).json({ error: "Valid email required" });
    }
    const normalized = email.trim().toLowerCase();

    const existing = await db
      .select()
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.email, normalized))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(newsletterSubscribers).values({
        email: normalized,
        firstName: firstName ?? null,
        primaryIndustry: "laundromat",
        industries: ["laundromat", "business_buying"],
        source: "industry_report_2026",
        sourceUrl: "/laundromat-industry-report-2026",
        status: "active",
        emailVerified: false,
      });
    } else {
      await db
        .update(newsletterSubscribers)
        .set({ pdfDownloads: sql`${newsletterSubscribers.pdfDownloads} + 1`, updatedAt: new Date() })
        .where(eq(newsletterSubscribers.email, normalized));
    }

    res.json({ ok: true, downloadUrl: "/laundromat-industry-report-2026?unlocked=1" });
  } catch (err) {
    console.error("[industry-report] lead error:", err);
    res.status(500).json({ error: "Could not save email" });
  }
});

export default router;
