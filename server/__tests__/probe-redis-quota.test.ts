/**
 * REGRESSION GUARD — Task #684: Confirm the deploy health probe still passes
 * when Redis is quota-exhausted at boot.
 *
 * Background
 * ----------
 * The 2026-05-22 promote failure: GET / returned 500 when Upstash Redis hit
 * its monthly cap and the session middleware hung before the request could
 * complete.  Two fixes landed in server/lib/probe-middleware.ts:
 *
 *   Layer 1 — probeShortCircuitHandler (mounted as `app.get('/')` BEFORE
 *   session middleware): returns 200 "ok" immediately for any request whose
 *   User-Agent matches a known probe pattern, or that lacks `text/html` in
 *   Accept.  Search/social crawlers are explicitly excluded so OG previews
 *   always receive real SSR HTML.
 *
 *   Layer 2 — makeSessionSkipMiddleware: wraps the real session+passport chain
 *   and skips it unconditionally for '/', '/healthz', '/__health'.  Even if
 *   Layer 1 were accidentally removed, a quota-exhausted Redis cannot 500 the
 *   root path.
 *
 * These tests import the ACTUAL production handlers from
 * server/lib/probe-middleware.ts.  A refactor that changes or removes those
 * handlers will cause these tests to fail — which is the whole point.
 *
 * Run:
 *   npx tsx --test server/__tests__/probe-redis-quota.test.ts
 */

import { describe, test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import express, { Request, Response, NextFunction, RequestHandler } from "express";
import http from "node:http";
import type { AddressInfo } from "node:net";

// ── Import the REAL production handlers ──────────────────────────────────────
// Any change to these exports in probe-middleware.ts will be caught here.
import {
  probeShortCircuitHandler,
  makeSessionSkipMiddleware,
  SESSION_SKIP_PATHS,
  PROBE_UA_RE,
  CONTENT_BOT_UA_RE,
} from "../lib/probe-middleware";

// ─── helpers ─────────────────────────────────────────────────────────────────

type HttpResult = { status: number; body: string };

function get(
  server: http.Server,
  path: string,
  opts: { accept?: string; userAgent?: string } = {}
): Promise<HttpResult> {
  return new Promise((resolve, reject) => {
    const { port } = server.address() as AddressInfo;
    const req = http.request(
      {
        host: "127.0.0.1",
        port,
        path,
        method: "GET",
        headers: {
          ...(opts.accept !== undefined ? { accept: opts.accept } : {}),
          ...(opts.userAgent ? { "user-agent": opts.userAgent } : {}),
        },
      },
      (res) => {
        let body = "";
        res.on("data", (c) => (body += c));
        res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
      }
    );
    req.on("error", reject);
    req.end();
  });
}

/**
 * Build a minimal Express app that wires the real production handlers from
 * probe-middleware.ts in the same order as server/index.ts, with the real
 * session middleware replaced by `sessionStub` so we can simulate Redis
 * quota exhaustion without needing a live Redis connection.
 *
 * Stack order mirrors server/index.ts exactly:
 *   1. GET /healthz, /__health  (bare health probes)
 *   2. GET /  probeShortCircuitHandler     ← Layer 1 (real production code)
 *   3. makeSessionSkipMiddleware(stub, …)  ← Layer 2 (real production code)
 *   4. downstream route handlers
 *   5. error handler
 */
function buildApp(sessionStub: RequestHandler): express.Application {
  const app = express();

  // Bare health endpoints (unchanged from server/index.ts)
  app.get("/healthz", (_req, res) => res.status(200).json({ status: "ok" }));
  app.get("/__health", (_req, res) => res.status(200).send("ok"));

  // Layer 1 — real production handler from probe-middleware.ts
  app.get("/", probeShortCircuitHandler);

  // Layer 2 — real production wrapper; session stub replaces getSession()
  // No-op passport stubs are sufficient; we're only testing the skip logic.
  const noopPassport: RequestHandler = (_req, _res, next) => next();
  app.use(makeSessionSkipMiddleware(sessionStub, noopPassport, noopPassport));

  // Downstream routes
  app.get("/", (_req: Request, res: Response) =>
    res.status(200).send("homepage")
  );
  app.get("/dashboard", (_req: Request, res: Response) =>
    res.status(200).send("dashboard")
  );

  // Error handler — converts thrown errors to 500 so tests can detect them
  app.use(
    (err: any, _req: Request, res: Response, _next: NextFunction) => {
      res.status(500).send(err?.message ?? "internal error");
    }
  );

  return app;
}

async function listen(app: express.Application): Promise<http.Server> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) =>
    server.listen(0, "127.0.0.1", resolve)
  );
  return server;
}

async function close(server: http.Server): Promise<void> {
  await new Promise<void>((resolve, reject) =>
    server.close((e) => (e ? reject(e) : resolve()))
  );
}

// Session stub that simulates Upstash Redis quota exhaustion
const QUOTA_ERROR_STUB: RequestHandler = (_req, _res, _next) => {
  throw new Error("max requests limit exceeded");
};

// ─── unit checks on the exported classifiers ─────────────────────────────────

describe("probe-middleware exported classifiers", () => {
  test("PROBE_UA_RE matches known probe UAs", () => {
    const probeUAs = [
      "Replit-Healthcheck/1.0",
      "kube-probe/1.28",
      "Go-http-client/2.0",
      "GoogleHC/1.0",
      "Cloud-Run-Healthcheck/0.1",
      "curl/8.1.2",
    ];
    for (const ua of probeUAs) {
      assert.ok(PROBE_UA_RE.test(ua), `PROBE_UA_RE should match: ${ua}`);
    }
  });

  test("PROBE_UA_RE does not match real browser UAs", () => {
    const browserUAs = [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/126.0",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148",
    ];
    for (const ua of browserUAs) {
      assert.ok(!PROBE_UA_RE.test(ua), `PROBE_UA_RE should NOT match: ${ua}`);
    }
  });

  test("CONTENT_BOT_UA_RE matches all major search/social crawlers", () => {
    const botUAs = [
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "facebookexternalhit/1.1",
      "Twitterbot/1.0",
      "LinkedInBot/1.0",
      "Slackbot-LinkExpanding 1.0",
      "Discordbot/2.0",
      "WhatsApp/2.0",
      "Pinterestbot/1.0",
      "Bingbot/2.0",
    ];
    for (const ua of botUAs) {
      assert.ok(CONTENT_BOT_UA_RE.test(ua), `CONTENT_BOT_UA_RE should match: ${ua}`);
    }
  });

  test("SESSION_SKIP_PATHS includes '/', '/healthz', '/__health'", () => {
    assert.ok(SESSION_SKIP_PATHS.has("/"), "SESSION_SKIP_PATHS must include '/'");
    assert.ok(SESSION_SKIP_PATHS.has("/healthz"), "SESSION_SKIP_PATHS must include '/healthz'");
    assert.ok(SESSION_SKIP_PATHS.has("/__health"), "SESSION_SKIP_PATHS must include '/__health'");
  });

  test("SESSION_SKIP_PATHS does not include non-probe paths like /dashboard", () => {
    assert.ok(!SESSION_SKIP_PATHS.has("/dashboard"));
    assert.ok(!SESSION_SKIP_PATHS.has("/api/user"));
  });
});

// ─── integration: Redis quota-exhausted at boot ───────────────────────────────

describe("deploy probe with Redis quota-exhausted at boot", () => {
  let server: http.Server;

  beforeEach(async () => {
    server = await listen(buildApp(QUOTA_ERROR_STUB));
  });

  afterEach(async () => {
    await close(server);
  });

  // Layer 1: probe short-circuit (probeShortCircuitHandler)

  test("GET / with Replit probe UA returns 200 (layer 1 short-circuit fires)", async () => {
    const res = await get(server, "/", {
      userAgent: "Replit-Healthcheck/1.0",
      accept: "*/*",
    });
    assert.equal(res.status, 200, `expected 200 but got ${res.status}: ${res.body}`);
  });

  test("GET / with kube-probe UA returns 200 (k8s / Cloud Run probe)", async () => {
    const res = await get(server, "/", {
      userAgent: "kube-probe/1.28",
      accept: "*/*",
    });
    assert.equal(res.status, 200);
  });

  test("GET / with Go-http-client UA returns 200 (Autoscale internal probe)", async () => {
    const res = await get(server, "/", {
      userAgent: "Go-http-client/2.0",
      accept: "*/*",
    });
    assert.equal(res.status, 200);
  });

  test("GET / with curl UA returns 200", async () => {
    const res = await get(server, "/", {
      userAgent: "curl/8.1.2",
      accept: "*/*",
    });
    assert.equal(res.status, 200);
  });

  test("GET / with no Accept header returns 200 (bare probe — omits text/html)", async () => {
    const res = await get(server, "/", { accept: "" });
    assert.equal(res.status, 200);
  });

  test("GET / with Accept: */* returns 200 (wildcard — no text/html)", async () => {
    const res = await get(server, "/", { accept: "*/*" });
    assert.equal(res.status, 200);
  });

  test("probe response body is exactly 'ok'", async () => {
    const res = await get(server, "/", {
      userAgent: "Go-http-client/2.0",
      accept: "*/*",
    });
    assert.equal(res.body, "ok");
  });

  // Search / social bots must NOT be short-circuited

  test("Googlebot bypasses the probe short-circuit and reaches the real homepage", async () => {
    const res = await get(server, "/", {
      userAgent: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      accept: "*/*",
    });
    assert.equal(res.status, 200);
    assert.equal(
      res.body,
      "homepage",
      "Googlebot should reach the real homepage route, not return the probe stub 'ok'"
    );
  });

  test("facebookexternalhit bypasses the probe short-circuit", async () => {
    const res = await get(server, "/", {
      userAgent: "facebookexternalhit/1.1",
      accept: "*/*",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body, "homepage");
  });

  test("Twitterbot bypasses the probe short-circuit", async () => {
    const res = await get(server, "/", {
      userAgent: "Twitterbot/1.0",
      accept: "*/*",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body, "homepage");
  });

  // Real browser must pass through to the homepage

  test("GET / with Accept: text/html reaches the real homepage (not the probe stub)", async () => {
    const res = await get(server, "/", {
      userAgent: "Mozilla/5.0 (Macintosh) Chrome/126.0",
      accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
    });
    assert.equal(res.status, 200);
    assert.equal(
      res.body,
      "homepage",
      "real browser should reach the homepage route, not return the probe stub 'ok'"
    );
  });

  // Layer 2: session skip on '/' (makeSessionSkipMiddleware)

  test("GET / does NOT invoke broken session middleware even for browser Accept (layer 2 skip)", async () => {
    // Even a browser request (which clears layer 1) is protected by layer 2's
    // unconditional skip on '/'.  If the session stub ran, it would throw and
    // the error handler would return 500.
    const res = await get(server, "/", {
      userAgent: "Mozilla/5.0",
      accept: "text/html",
    });
    assert.equal(
      res.status,
      200,
      `session middleware must not block / even for browser UAs (layer 2 must skip it)`
    );
  });

  // Other probe-safe paths

  test("GET /healthz returns 200 regardless of Redis state", async () => {
    const res = await get(server, "/healthz");
    assert.equal(res.status, 200);
  });

  test("GET /__health returns 200 regardless of Redis state", async () => {
    const res = await get(server, "/__health");
    assert.equal(res.status, 200);
  });

  // Non-root paths ARE blocked — proves the skip is path-scoped

  test("GET /dashboard returns 500 when Redis is broken (skip is path-scoped, not global)", async () => {
    const res = await get(server, "/dashboard", {
      userAgent: "Mozilla/5.0",
      accept: "text/html",
    });
    assert.equal(
      res.status,
      500,
      "non-root paths must propagate the Redis error — the session skip must not be global"
    );
  });

  // Ordering invariant: short-circuit fires BEFORE session middleware

  test("ordering: probe short-circuit fires before session middleware", async () => {
    // The probe stub throws synchronously.  If the session stub ran first,
    // the error handler would set status 500.  A 200 "ok" response proves
    // that probeShortCircuitHandler responded before makeSessionSkipMiddleware
    // was ever called for the probe case.
    const res = await get(server, "/", {
      userAgent: "Go-http-client/2.0",
      accept: "*/*",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body, "ok", "probe short-circuit must win before session is invoked");
  });
});

// ─── control group: healthy Redis ────────────────────────────────────────────

describe("deploy probe with healthy Redis (control group)", () => {
  let server: http.Server;

  const healthySession: RequestHandler = (_req, _res, next) => next();

  beforeEach(async () => {
    server = await listen(buildApp(healthySession));
  });

  afterEach(async () => {
    await close(server);
  });

  test("GET / probe still returns 200 when Redis is healthy", async () => {
    const res = await get(server, "/", { accept: "*/*" });
    assert.equal(res.status, 200);
  });

  test("GET /dashboard is reachable when Redis is healthy", async () => {
    const res = await get(server, "/dashboard", {
      userAgent: "Mozilla/5.0",
      accept: "text/html",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body, "dashboard");
  });
});
