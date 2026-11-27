/**
 * Shared authentication middleware for the public /api/v1 surface.
 *
 * Extracted from cleanbi-public-api.ts so that sitescore-public-api.ts (and
 * any future public router) can reuse the SAME atomic quota enforcement,
 * usage logging, and rate-limit headers without duplicating the logic.
 *
 * IMPORTANT: this middleware uses an atomic conditional UPDATE
 * (rows-affected = 0 means we were over quota) to prevent two concurrent
 * requests from both passing a check-then-increment race.
 */

import type { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import { db } from "./db";
import {
  whiteLabelApiKeys,
  whiteLabelTenants,
  whiteLabelUsageLogs,
} from "@shared/schema";
import { and, eq, sql } from "drizzle-orm";

export interface AuthenticatedRequest extends Request {
  tenant?: typeof whiteLabelTenants.$inferSelect;
  apiKey?: typeof whiteLabelApiKeys.$inferSelect;
}

function nextMidnightUTC(): number {
  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  tomorrow.setUTCHours(0, 0, 0, 0);
  return Math.floor(tomorrow.getTime() / 1000);
}

export async function authenticateApiKey(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  const startTime = Date.now();
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "unauthorized",
      message: "Missing or invalid Authorization header. Use: Bearer <api_key>",
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: "unauthorized", message: "API key is required" });
  }

  const keyHash = crypto.createHash("sha256").update(token).digest("hex");

  try {
    const [keyResult] = await db
      .select({ key: whiteLabelApiKeys, tenant: whiteLabelTenants })
      .from(whiteLabelApiKeys)
      .innerJoin(whiteLabelTenants, eq(whiteLabelApiKeys.tenantId, whiteLabelTenants.id))
      .where(eq(whiteLabelApiKeys.keyHash, keyHash))
      .limit(1);

    if (!keyResult) {
      return res.status(401).json({ error: "unauthorized", message: "Invalid API key" });
    }

    const { key: apiKey, tenant } = keyResult;

    if (apiKey.status !== "active") {
      return res.status(403).json({ error: "forbidden", message: `API key is ${apiKey.status}` });
    }
    if (tenant.status !== "active") {
      return res.status(403).json({ error: "forbidden", message: "Tenant account is not active" });
    }
    if (apiKey.expiresAt && new Date(apiKey.expiresAt) < new Date()) {
      return res.status(403).json({ error: "forbidden", message: "API key has expired" });
    }

    const dailyLimit = apiKey.dailyLimit || 500;
    const monthlyLimit = apiKey.monthlyLimit || 5000;

    // Atomic check + increment — two concurrent requests cannot both pass a
    // read-then-update race that would let callers exceed paid plan limits.
    const updated = await db
      .update(whiteLabelApiKeys)
      .set({
        requestsToday: sql`COALESCE(${whiteLabelApiKeys.requestsToday}, 0) + 1`,
        requestsThisMonth: sql`COALESCE(${whiteLabelApiKeys.requestsThisMonth}, 0) + 1`,
        totalRequests: sql`COALESCE(${whiteLabelApiKeys.totalRequests}, 0) + 1`,
        lastRequestAt: new Date(),
      })
      .where(
        and(
          eq(whiteLabelApiKeys.id, apiKey.id),
          sql`COALESCE(${whiteLabelApiKeys.requestsToday}, 0) < ${dailyLimit}`,
          sql`COALESCE(${whiteLabelApiKeys.requestsThisMonth}, 0) < ${monthlyLimit}`,
        ),
      )
      .returning({
        requestsToday: whiteLabelApiKeys.requestsToday,
        requestsThisMonth: whiteLabelApiKeys.requestsThisMonth,
      });

    if (updated.length === 0) {
      const [current] = await db
        .select({
          requestsToday: whiteLabelApiKeys.requestsToday,
          requestsThisMonth: whiteLabelApiKeys.requestsThisMonth,
        })
        .from(whiteLabelApiKeys)
        .where(eq(whiteLabelApiKeys.id, apiKey.id))
        .limit(1);
      const today = current?.requestsToday || 0;
      const month = current?.requestsThisMonth || 0;
      if (month >= monthlyLimit) {
        return res.status(429).json({
          error: "rate_limit_exceeded",
          message: "Monthly request limit exceeded",
          limit: monthlyLimit,
          reset: "Resets at the start of next month",
        });
      }
      return res.status(429).json({
        error: "rate_limit_exceeded",
        message: "Daily request limit exceeded",
        limit: dailyLimit,
        used: today,
        reset: "Resets at midnight UTC",
      });
    }

    const newRequestsToday = updated[0].requestsToday || 0;
    req.tenant = tenant;
    req.apiKey = apiKey;

    // Fire-and-forget usage log
    res.on("finish", () => {
      const responseTime = Date.now() - startTime;
      db.insert(whiteLabelUsageLogs)
        .values({
          tenantId: tenant.id,
          apiKeyId: apiKey.id,
          endpoint: req.originalUrl,
          method: req.method,
          statusCode: res.statusCode,
          responseTimeMs: responseTime,
          creditsUsed: (req as any)._creditsUsed || 0,
          ipAddress: (req.ip || req.socket.remoteAddress || "unknown").slice(0, 45),
          userAgent: req.headers["user-agent"] || null,
        })
        .catch((err) => console.error("[api-auth] usage log failed:", err.message));
    });

    res.setHeader("X-RateLimit-Limit", dailyLimit.toString());
    res.setHeader("X-RateLimit-Remaining", Math.max(0, dailyLimit - newRequestsToday).toString());
    res.setHeader("X-RateLimit-Reset", nextMidnightUTC().toString());

    next();
  } catch (error: any) {
    console.error("[api-auth] authentication error:", error?.message || error);
    return res.status(500).json({
      error: "internal_error",
      message: "Authentication service unavailable",
    });
  }
}

export function checkPermission(
  apiKey: typeof whiteLabelApiKeys.$inferSelect,
  permission: string,
): boolean {
  const permissions = (apiKey.permissions as string[]) || [];
  return permissions.includes(permission) || permissions.includes("*");
}
