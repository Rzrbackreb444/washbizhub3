import type { Express } from "express";
import { db } from "../db";
import { cleanbiUsage } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

export function registerOutcomeFeedbackRoutes(app: Express) {
  app.get("/api/outcome-feedback", async (req, res) => {
    const { id, outcome, reason } = req.query as Record<string, string>;

    if (!id || !["pursuing", "passed"].includes(outcome)) {
      return res.status(400).json({ error: "Missing or invalid params" });
    }

    try {
      const [row] = await db
        .select({ id: cleanbiUsage.id, metadata: cleanbiUsage.metadata })
        .from(cleanbiUsage)
        .where(eq(cleanbiUsage.id, id))
        .limit(1);

      if (!row) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      const patch: Record<string, string> = {
        outcomeResponse: outcome,
        outcomeRespondedAt: new Date().toISOString(),
      };
      if (reason) patch.outcomeReason = reason;

      await db.update(cleanbiUsage)
        .set({
          metadata: sql`COALESCE(${cleanbiUsage.metadata}, '{}'::jsonb) || ${JSON.stringify(patch)}::jsonb`,
        })
        .where(eq(cleanbiUsage.id, id));

      return res.json({ success: true, outcome });
    } catch (err) {
      console.error("[outcome-feedback]", err);
      return res.status(500).json({ error: "Internal error" });
    }
  });

  app.post("/api/outcome-feedback/reason", async (req, res) => {
    const { id, reason } = req.body as { id: string; reason: string };
    if (!id || !reason) return res.status(400).json({ error: "Missing params" });

    try {
      await db.update(cleanbiUsage)
        .set({
          metadata: sql`COALESCE(${cleanbiUsage.metadata}, '{}'::jsonb) || jsonb_build_object('outcomeReason', ${reason}::text)`,
        })
        .where(eq(cleanbiUsage.id, id));

      return res.json({ success: true });
    } catch (err) {
      console.error("[outcome-feedback reason]", err);
      return res.status(500).json({ error: "Internal error" });
    }
  });
}
