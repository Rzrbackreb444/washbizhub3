/**
 * SEO Command Center — router-level auth-guard regression test.
 *
 * Mounts the real seo-command-center router on a minimal Express app and
 * confirms that every protected endpoint returns 401 (no session) or 403
 * (authenticated but non-admin) before the handler body runs.
 *
 * Why router-level rather than middleware-level:
 *   The existing admin-blog-auth-guard.test.ts already exercises the
 *   requireAdmin middleware in isolation.  This test catches a different
 *   failure mode: the middleware being accidentally *removed* from a route
 *   definition, or the router being re-mounted without its guard.
 *
 * Run:
 *   npx tsx --test server/__tests__/seo-command-center-auth-guard.test.ts
 */

import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";

// ─── import the middleware singleton so we can patch authenticate ─────────────
import { unifiedAuth } from "../services/unified-auth";

// ─── import the REAL router under test ──────────────────────────────────────
import seoRouter from "../seo-command-center";

// ─── types ───────────────────────────────────────────────────────────────────

type AuthResult = Awaited<ReturnType<typeof unifiedAuth.authenticate>>;

// ─── patch helpers ────────────────────────────────────────────────────────────

/** Override unifiedAuth.authenticate for the duration of one request. */
function patchAuthenticate(result: AuthResult): () => void {
  const original = unifiedAuth.authenticate.bind(unifiedAuth);
  (unifiedAuth as any).authenticate = async () => result;
  return () => {
    (unifiedAuth as any).authenticate = original;
  };
}

// ─── HTTP helpers ─────────────────────────────────────────────────────────────

/**
 * Make a single HTTP request to the test server and resolve with { status }.
 * Body is intentionally ignored — we only care about the status code.
 */
function request(
  port: number,
  method: string,
  path: string,
  body?: Record<string, unknown>
): Promise<{ status: number }> {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : undefined;
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        method,
        path,
        headers: {
          "Content-Type": "application/json",
          ...(payload ? { "Content-Length": Buffer.byteLength(payload) } : {}),
        },
      },
      (res) => {
        // drain the response so the socket closes cleanly
        res.resume();
        res.on("end", () => resolve({ status: res.statusCode ?? 0 }));
      }
    );
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// ─── auth fixtures ────────────────────────────────────────────────────────────

const UNAUTHENTICATED: AuthResult = { authenticated: false };

const NON_ADMIN: AuthResult = {
  authenticated: true,
  provider: "clerk",
  user: {
    id: "user_buyer",
    email: "buyer@example.com",
    subscriptionTier: "free",
    isAdmin: false,
    role: undefined,
    authProvider: "clerk",
  },
};

// ─── protected endpoints ──────────────────────────────────────────────────────

/** The four endpoints called out in the task spec. */
const PROTECTED_ENDPOINTS = [
  { method: "GET",  path: "/dashboard" },
  { method: "POST", path: "/pagespeed",  body: { url: "/pricing" } },
  { method: "GET",  path: "/rankings" },
  { method: "GET",  path: "/checklist" },
] as const;

// ─── test suite ───────────────────────────────────────────────────────────────

describe("SEO Command Center router — auth guard", () => {
  let server: http.Server;
  let port: number;

  before(
    () =>
      new Promise<void>((resolve) => {
        const app = express();
        app.use(express.json());
        // Mount the real router at / — requests arrive at /dashboard, /pagespeed, etc.
        app.use("/", seoRouter);

        server = http.createServer(app);
        // Bind to a random free port
        server.listen(0, "127.0.0.1", () => {
          port = (server.address() as { port: number }).port;
          resolve();
        });
      })
  );

  after(
    () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      })
  );

  // ── 401 — unauthenticated ─────────────────────────────────────────────────

  describe("returns 401 for unauthenticated callers", () => {
    for (const ep of PROTECTED_ENDPOINTS) {
      test(`${ep.method} /${ep.path.replace(/^\//, "")} → 401`, async () => {
        const restore = patchAuthenticate(UNAUTHENTICATED);
        try {
          const { status } = await request(port, ep.method, ep.path, (ep as any).body);
          assert.equal(
            status,
            401,
            `${ep.method} ${ep.path} must return 401 for unauthenticated request (got ${status})`
          );
        } finally {
          restore();
        }
      });
    }
  });

  // ── 403 — authenticated but not admin ─────────────────────────────────────

  describe("returns 403 for authenticated non-admin callers", () => {
    for (const ep of PROTECTED_ENDPOINTS) {
      test(`${ep.method} /${ep.path.replace(/^\//, "")} → 403`, async () => {
        const restore = patchAuthenticate(NON_ADMIN);
        try {
          const { status } = await request(port, ep.method, ep.path, (ep as any).body);
          assert.equal(
            status,
            403,
            `${ep.method} ${ep.path} must return 403 for non-admin user (got ${status})`
          );
        } finally {
          restore();
        }
      });
    }
  });
});

// ─── static source check ──────────────────────────────────────────────────────

describe("seo-command-center.ts — static wiring check", () => {
  test("imports requireAdmin from unified-auth (not a legacy module)", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const src = readFileSync(resolve("server/seo-command-center.ts"), "utf-8");

    assert.ok(
      src.includes('from "./services/unified-auth"'),
      "seo-command-center.ts must import from unified-auth"
    );
    assert.ok(
      src.includes("requireAdmin") || src.includes("isAdmin"),
      "seo-command-center.ts must reference requireAdmin / isAdmin alias"
    );
    assert.ok(
      !src.includes('from "./replitAuth"'),
      "seo-command-center.ts must NOT import from the old replitAuth module"
    );
  });

  test("every key route definition passes isAdmin as middleware", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const src = readFileSync(resolve("server/seo-command-center.ts"), "utf-8");

    // Match patterns like: router.get("/dashboard", isAdmin, ...
    const routePattern =
      /router\.(get|post|patch|delete)\(\s*["']([^"']+)["']\s*,\s*(isAdmin|requireAdmin)/g;
    const matches = [...src.matchAll(routePattern)];

    assert.ok(
      matches.length >= 4,
      `Expected at least 4 protected route definitions, found ${matches.length}`
    );

    for (const m of matches) {
      const [, verb, path, mw] = m;
      assert.ok(
        mw === "isAdmin" || mw === "requireAdmin",
        `router.${verb}("${path}") uses unexpected guard middleware: ${mw}`
      );
    }
  });
});
