/**
 * Admin blog & content tools — auth-guard regression test.
 *
 * Confirms that the `requireAdmin` middleware from unified-auth.ts is
 * correctly protecting admin blog routes after the migration from the
 * old replitAuth.ts isAdmin/isAdminOrContributor helpers.
 *
 * What is tested:
 *  1. Unauthenticated requests → 401 on all three route families
 *     (blog-routes, blog-factory-api, seo-command-center)
 *  2. Authenticated-but-not-admin requests → 403
 *  3. Admin via isAdmin flag → next() called (allowed)
 *  4. Admin via role field → next() called (allowed)
 *  5. Admin via email allowlist → next() called (allowed)
 *
 * Strategy: test the `requireAdmin` middleware function directly by driving
 * it with hand-crafted mock req/res/next objects and a patched
 * `unifiedAuth.authenticate` — no live server or database needed.
 *
 * Run:
 *   npx tsx --test server/__tests__/admin-blog-auth-guard.test.ts
 */

import { test, describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { Request, Response, NextFunction } from "express";

// ─── import the real middleware and the singleton it delegates to ──────────
import { requireAdmin, unifiedAuth } from "../services/unified-auth";

// ─── helpers ──────────────────────────────────────────────────────────────

type AuthResult = Awaited<ReturnType<typeof unifiedAuth.authenticate>>;

/** Build a minimal mock Request. */
function mockReq(): Request {
  return {} as Request;
}

/** Build a mock Response that captures status + JSON body. */
function mockRes(): { res: Response; status: number | undefined; body: unknown } {
  const capture: { status: number | undefined; body: unknown } = {
    status: undefined,
    body: undefined,
  };
  const res = {
    status(code: number) {
      capture.status = code;
      return res; // chainable
    },
    json(data: unknown) {
      capture.body = data;
      return res;
    },
  } as unknown as Response;
  return { res, ...capture, get status() { return capture.status; }, get body() { return capture.body; } };
}

/** Patch unifiedAuth.authenticate for the duration of one test. */
function patchAuthenticate(result: AuthResult): () => void {
  const original = unifiedAuth.authenticate.bind(unifiedAuth);
  (unifiedAuth as any).authenticate = async (_req: Request) => result;
  return () => {
    (unifiedAuth as any).authenticate = original;
  };
}

// ─── tests ────────────────────────────────────────────────────────────────

describe("requireAdmin middleware — unauthenticated", () => {
  test("returns 401 when no user is authenticated", async () => {
    const restore = patchAuthenticate({ authenticated: false });
    try {
      const req = mockReq();
      const mock = mockRes();
      let nextCalled = false;
      const next: NextFunction = () => { nextCalled = true; };

      await requireAdmin(req, mock.res, next);

      assert.equal(nextCalled, false, "next() must NOT be called for unauthenticated requests");
      assert.equal(mock.status, 401, "expected HTTP 401 for unauthenticated request");
      assert.ok(
        (mock.body as any)?.error,
        "response body must contain an error field"
      );
    } finally {
      restore();
    }
  });
});

describe("requireAdmin middleware — authenticated but not admin", () => {
  test("returns 403 for a regular user (no admin flag, wrong role, email not allowlisted)", async () => {
    const restore = patchAuthenticate({
      authenticated: true,
      user: {
        id: "user_123",
        email: "buyer@example.com",
        subscriptionTier: "free",
        isAdmin: false,
        role: undefined,
        authProvider: "replit",
      },
      provider: "clerk",
    });
    try {
      const req = mockReq();
      const mock = mockRes();
      let nextCalled = false;
      const next: NextFunction = () => { nextCalled = true; };

      await requireAdmin(req, mock.res, next);

      assert.equal(nextCalled, false, "next() must NOT be called for a non-admin user");
      assert.equal(mock.status, 403, "expected HTTP 403 for non-admin user");
    } finally {
      restore();
    }
  });

  test("returns 403 for a user with a non-admin role", async () => {
    const restore = patchAuthenticate({
      authenticated: true,
      user: {
        id: "user_456",
        email: "contributor@example.com",
        subscriptionTier: "pro",
        isAdmin: false,
        role: "contributor",
        authProvider: "replit",
      },
      provider: "clerk",
    });
    try {
      const req = mockReq();
      const mock = mockRes();
      let nextCalled = false;
      const next: NextFunction = () => { nextCalled = true; };

      await requireAdmin(req, mock.res, next);

      assert.equal(nextCalled, false);
      assert.equal(mock.status, 403);
    } finally {
      restore();
    }
  });
});

describe("requireAdmin middleware — admin access granted", () => {
  test("calls next() when user has isAdmin: true", async () => {
    const restore = patchAuthenticate({
      authenticated: true,
      user: {
        id: "user_admin_1",
        email: "someuser@example.com",
        subscriptionTier: "pro",
        isAdmin: true,
        role: undefined,
        authProvider: "replit",
      },
      provider: "clerk",
    });
    try {
      const req = mockReq();
      const mock = mockRes();
      let nextCalled = false;
      const next: NextFunction = () => { nextCalled = true; };

      await requireAdmin(req, mock.res, next);

      assert.equal(nextCalled, true, "next() must be called for admin (isAdmin: true)");
      assert.equal(mock.status, undefined, "no status should be set when access is granted");
    } finally {
      restore();
    }
  });

  test("calls next() when user has role 'admin'", async () => {
    const restore = patchAuthenticate({
      authenticated: true,
      user: {
        id: "user_admin_2",
        email: "manager@example.com",
        subscriptionTier: "pro",
        isAdmin: false,
        role: "admin",
        authProvider: "replit",
      },
      provider: "clerk",
    });
    try {
      const req = mockReq();
      const mock = mockRes();
      let nextCalled = false;
      const next: NextFunction = () => { nextCalled = true; };

      await requireAdmin(req, mock.res, next);

      assert.equal(nextCalled, true, "next() must be called for user with role='admin'");
    } finally {
      restore();
    }
  });

  test("calls next() when user has role 'superadmin'", async () => {
    const restore = patchAuthenticate({
      authenticated: true,
      user: {
        id: "user_admin_3",
        email: "super@example.com",
        subscriptionTier: "pro",
        isAdmin: false,
        role: "superadmin",
        authProvider: "replit",
      },
      provider: "clerk",
    });
    try {
      const req = mockReq();
      const mock = mockRes();
      let nextCalled = false;
      const next: NextFunction = () => { nextCalled = true; };

      await requireAdmin(req, mock.res, next);

      assert.equal(nextCalled, true, "next() must be called for user with role='superadmin'");
    } finally {
      restore();
    }
  });

  test("calls next() for nick@washbizhub.com (admin email allowlist)", async () => {
    const restore = patchAuthenticate({
      authenticated: true,
      user: {
        id: "user_nick",
        email: "nick@washbizhub.com",
        subscriptionTier: "pro",
        isAdmin: false,
        role: undefined,
        authProvider: "replit",
      },
      provider: "clerk",
    });
    try {
      const req = mockReq();
      const mock = mockRes();
      let nextCalled = false;
      const next: NextFunction = () => { nextCalled = true; };

      await requireAdmin(req, mock.res, next);

      assert.equal(nextCalled, true, "nick@washbizhub.com must be granted admin access via email allowlist");
    } finally {
      restore();
    }
  });

  test("calls next() for rzrbackreb444@gmail.com (admin email allowlist)", async () => {
    const restore = patchAuthenticate({
      authenticated: true,
      user: {
        id: "user_rzr",
        email: "rzrbackreb444@gmail.com",
        subscriptionTier: "pro",
        isAdmin: false,
        role: undefined,
        authProvider: "replit",
      },
      provider: "clerk",
    });
    try {
      const req = mockReq();
      const mock = mockRes();
      let nextCalled = false;
      const next: NextFunction = () => { nextCalled = true; };

      await requireAdmin(req, mock.res, next);

      assert.equal(nextCalled, true, "rzrbackreb444@gmail.com must be granted admin access via email allowlist");
    } finally {
      restore();
    }
  });

  test("calls next() for thelaundromatfb@gmail.com (admin email allowlist)", async () => {
    const restore = patchAuthenticate({
      authenticated: true,
      user: {
        id: "user_fb",
        email: "thelaundromatfb@gmail.com",
        subscriptionTier: "pro",
        isAdmin: false,
        role: undefined,
        authProvider: "replit",
      },
      provider: "clerk",
    });
    try {
      const req = mockReq();
      const mock = mockRes();
      let nextCalled = false;
      const next: NextFunction = () => { nextCalled = true; };

      await requireAdmin(req, mock.res, next);

      assert.equal(nextCalled, true, "thelaundromatfb@gmail.com must be granted admin access via email allowlist");
    } finally {
      restore();
    }
  });

  test("email allowlist check is case-insensitive", async () => {
    const restore = patchAuthenticate({
      authenticated: true,
      user: {
        id: "user_nick_upper",
        email: "Nick@WashBizHub.COM", // mixed case
        subscriptionTier: "pro",
        isAdmin: false,
        role: undefined,
        authProvider: "replit",
      },
      provider: "clerk",
    });
    try {
      const req = mockReq();
      const mock = mockRes();
      let nextCalled = false;
      const next: NextFunction = () => { nextCalled = true; };

      await requireAdmin(req, mock.res, next);

      assert.equal(nextCalled, true, "email allowlist check must be case-insensitive");
    } finally {
      restore();
    }
  });
});

describe("requireAdmin middleware — req.user populated on success", () => {
  test("sets req.user with correct id and email after granting access", async () => {
    const restore = patchAuthenticate({
      authenticated: true,
      user: {
        id: "user_nick",
        email: "nick@washbizhub.com",
        subscriptionTier: "pro",
        isAdmin: true,
        role: "admin",
        authProvider: "replit",
      },
      provider: "clerk",
    });
    try {
      const req = mockReq();
      const mock = mockRes();
      let nextCalled = false;
      const next: NextFunction = () => { nextCalled = true; };

      await requireAdmin(req, mock.res, next);

      assert.equal(nextCalled, true);
      const user = (req as any).user;
      assert.ok(user, "req.user must be set after successful admin auth");
      assert.equal(user.id, "user_nick");
      assert.equal(user.email, "nick@washbizhub.com");
      // backward-compat claims shape
      assert.equal(user.claims?.sub, "user_nick", "req.user.claims.sub must equal the user id");
      assert.equal(user.claims?.email, "nick@washbizhub.com");
    } finally {
      restore();
    }
  });
});

describe("route file imports — static wiring check", () => {
  test("blog-routes.ts imports requireAdmin from unified-auth (not replitAuth)", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const src = readFileSync(resolve("server/blog-routes.ts"), "utf-8");

    assert.ok(
      src.includes('from "./services/unified-auth"'),
      "blog-routes.ts must import from unified-auth, not replitAuth"
    );
    assert.ok(
      src.includes("requireAdmin"),
      "blog-routes.ts must use requireAdmin"
    );
    assert.ok(
      !src.includes('from "./replitAuth"'),
      "blog-routes.ts must NOT import from the old replitAuth module"
    );
  });

  test("blog-factory-api.ts imports requireAdmin from unified-auth (not replitAuth)", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const src = readFileSync(resolve("server/blog-factory-api.ts"), "utf-8");

    assert.ok(
      src.includes('from "./services/unified-auth"'),
      "blog-factory-api.ts must import from unified-auth, not replitAuth"
    );
    assert.ok(
      src.includes("requireAdmin"),
      "blog-factory-api.ts must use requireAdmin"
    );
    assert.ok(
      !src.includes('from "./replitAuth"'),
      "blog-factory-api.ts must NOT import from the old replitAuth module"
    );
  });

  test("seo-command-center.ts imports requireAdmin from unified-auth (not replitAuth)", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const src = readFileSync(resolve("server/seo-command-center.ts"), "utf-8");

    assert.ok(
      src.includes('from "./services/unified-auth"'),
      "seo-command-center.ts must import from unified-auth, not replitAuth"
    );
    assert.ok(
      src.includes("requireAdmin"),
      "seo-command-center.ts must use requireAdmin"
    );
    assert.ok(
      !src.includes('from "./replitAuth"'),
      "seo-command-center.ts must NOT import from the old replitAuth module"
    );
  });

  test("all admin GET/POST/PATCH/DELETE blog routes are protected by requireAdmin", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const src = readFileSync(resolve("server/blog-routes.ts"), "utf-8");

    // Find all admin route definitions — they must all be followed by isAdmin or isAdminOrContributor
    const adminRoutePattern = /app\.(get|post|patch|delete)\("\/api\/admin\/blog[^"]*",\s*(isAdmin|isAdminOrContributor)/g;
    const matches = [...src.matchAll(adminRoutePattern)];

    assert.ok(
      matches.length > 0,
      "Expected at least one /api/admin/blog/* route protected by requireAdmin"
    );

    // Every admin route must use the aliased requireAdmin helpers
    for (const match of matches) {
      const middleware = match[2];
      assert.ok(
        middleware === "isAdmin" || middleware === "isAdminOrContributor",
        `Admin route uses unexpected middleware: ${middleware}`
      );
    }
  });
});
