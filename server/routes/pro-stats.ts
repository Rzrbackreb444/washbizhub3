// Public pro-stats endpoint — feeds the Pro card on /pricing with an
// honest retention metric ("Pro members run an avg X analyses/month").
//
// Stays anonymous & aggregate. Only surfaces the avg if we have ≥10 active
// Pro accounts, so we don't leak per-user activity in the early-revenue
// stage AND don't display embarrassing low numbers (same honesty principle
// as the public memo counter).

import type { Express, Request, Response } from "express";
import { getProStats } from "../lib/pro-stats";

export function registerProStatsRoute(app: Express) {
  app.get("/api/_public/pro-stats", async (_req: Request, res: Response) => {
    try {
      const stats = await getProStats();
      const showAvg = stats.activeProCount >= 10;
      res.set("Cache-Control", "public, max-age=300"); // 5 min CDN cache
      res.json({
        activeProCount: stats.activeProCount,
        avgAnalysesPerProPerMonth: showAvg ? stats.avgAnalysesPerProPerMonth : null,
        totalMemosGenerated: stats.totalMemosGenerated,
        showAvg,
      });
    } catch (err: any) {
      res.status(503).json({ error: "Stats unavailable" });
    }
  });
}
