import type { Express, Request, Response } from "express";
import { Sentry, isSentryActive } from "../sentry";
import { requireAdmin } from "../services/unified-auth";

const MAX_PAYLOAD_BYTES = 16_384;
const VALID_KINDS = new Set([
  "react-boundary",
  "route-boundary",
  "window-onerror",
  "unhandledrejection",
  "client-error",
]);

function clamp(s: unknown, max: number): string | undefined {
  if (typeof s !== "string") return undefined;
  return s.length > max ? s.slice(0, max) : s;
}

export function registerClientErrorsRoute(app: Express): void {
  app.post("/api/client-errors", (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;

      const kindRaw = typeof body.kind === "string" ? body.kind : "client-error";
      const kind = VALID_KINDS.has(kindRaw) ? kindRaw : "client-error";

      const payload = {
        kind,
        message: clamp(body.message, 2000) ?? "[no message]",
        stack: clamp(body.stack, 6000),
        url: clamp(body.url, 500),
        componentStack: clamp(body.componentStack, 4000),
        userAgent: clamp(body.userAgent, 300),
      };

      const serialized = JSON.stringify(payload);
      if (serialized.length > MAX_PAYLOAD_BYTES) {
        return res.status(413).json({ ok: false, error: "payload too large" });
      }

      console.error("[ClientError]", serialized);

      if (isSentryActive()) {
        Sentry.captureMessage(`[client/${payload.kind}] ${payload.message}`, {
          level: "error",
          tags: { source: "client", kind: payload.kind },
          extra: {
            stack: payload.stack,
            url: payload.url,
            componentStack: payload.componentStack,
            userAgent: payload.userAgent,
          },
        });
      }

      res.status(204).end();
    } catch (e: any) {
      console.error("[ClientError] handler failed:", e?.message || e);
      res.status(500).json({ ok: false });
    }
  });

  // Admin-gated Sentry verification endpoint.
  // GET  /api/__sentry-test          → captureMessage (safe, no error thrown)
  // GET  /api/__sentry-test?throw=1  → throws to verify Express error capture path
  app.get("/api/__sentry-test", requireAdmin, (req: Request, res: Response) => {
    if (!isSentryActive()) {
      return res.status(503).json({ ok: false, sentry: "inactive", hint: "SENTRY_DSN not set" });
    }
    const eventId = Sentry.captureMessage("WashBizHub Sentry verification ping", {
      level: "info",
      tags: { source: "verify-endpoint" },
    });
    if (req.query.throw === "1") {
      throw new Error("WashBizHub Sentry verification — intentional throw");
    }
    res.json({ ok: true, sentry: "active", eventId, hint: "Check your Sentry Issues tab within ~30s" });
  });
}
