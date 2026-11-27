import type { Express, Request, Response } from "express";
import { applyPatch } from "./lib/bridge";

export function registerSquatchyRoutes(app: Express) {
  app.post("/api/squatchy/apply", async (req: Request, res: Response) => {
    const { secret, filePath, content } = req.body;

    if (secret !== process.env.FACTORY_SECRET) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!filePath || typeof filePath !== "string") {
      return res.status(400).json({ error: "Missing filePath" });
    }
    if (content === undefined || typeof content !== "string") {
      return res.status(400).json({ error: "Missing content" });
    }

    try {
      const result = await applyPatch(filePath, content);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Health check
  app.get("/api/squatchy/status", async (_req: Request, res: Response) => {
    res.json({
      ready: !!process.env.FACTORY_SECRET,
      timestamp: Date.now(),
    });
  });
}
