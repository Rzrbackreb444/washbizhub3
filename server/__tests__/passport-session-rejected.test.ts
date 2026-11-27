/**
 * REGRESSION GUARD — Task #747: Remove dead Passport/OAuth auth paths
 *
 * After the Clerk migration, Passport is no longer mounted and no strategies
 * are registered. This test proves that:
 *
 *   1. unified-auth.ts does NOT fall back to req.user / isAuthenticated()
 *      (the Passport-session auth path). A request with only a Passport session
 *      identity must not be granted access.
 *
 *   2. server/index.ts does NOT import or initialise Passport.
 *
 *   3. server/lib/probe-middleware.ts does NOT accept Passport handlers.
 *
 * If any of these assertions fail it means a Passport-based auth bypass has
 * been reintroduced and must be removed immediately.
 *
 * Run: npx tsx --test server/__tests__/passport-session-rejected.test.ts
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = process.cwd();

const unifiedAuth  = readFileSync(resolve(ROOT, "server/services/unified-auth.ts"), "utf-8");
const indexTs      = readFileSync(resolve(ROOT, "server/index.ts"), "utf-8");
const probeMiddle  = readFileSync(resolve(ROOT, "server/lib/probe-middleware.ts"), "utf-8");
const tierGate     = readFileSync(resolve(ROOT, "server/middleware/tier-gate.ts"), "utf-8");
const authRoutes   = readFileSync(resolve(ROOT, "server/auth-routes.ts"), "utf-8");
const collaboration = readFileSync(resolve(ROOT, "server/collaboration.ts"), "utf-8");

// ─── 1. unified-auth.ts must NOT contain the Passport auth path ───────────────

test("unified-auth.ts has no tryPassportAuth method", () => {
  assert.ok(
    !unifiedAuth.includes("tryPassportAuth"),
    "unified-auth.ts still contains `tryPassportAuth`. " +
      "Remove this method — Passport is not mounted and no strategies are registered."
  );
});

test("unified-auth.ts does not reference passportUser (the Passport identity variable)", () => {
  // `passportUser` was the local variable that held `req.user` inside the now-deleted
  // `tryPassportAuth` method. Its presence would mean the Passport auth path is back.
  // Note: unified-auth.ts legitimately SETS req.user itself (in requireAuth /
  // optionalAuth) — we only ban reading it as the Passport identity.
  assert.ok(
    !unifiedAuth.includes("passportUser"),
    "unified-auth.ts still references `passportUser`. " +
      "Remove this variable — it was part of the deleted tryPassportAuth Passport auth path."
  );
});

test("unified-auth.ts does not call isAuthenticated() (Passport helper)", () => {
  const liveLines = unifiedAuth
    .split("\n")
    .filter(line => !/^\s*\/\//.test(line) && !/^\s*\*/.test(line));
  const hasIsAuth = liveLines.some(line => line.includes("isAuthenticated"));
  assert.ok(
    !hasIsAuth,
    "unified-auth.ts still calls isAuthenticated(). " +
      "This is the Passport session helper and must be removed."
  );
});

// ─── 2. server/index.ts must NOT import or mount Passport ─────────────────────

test("server/index.ts does not import passport", () => {
  const liveLines = indexTs
    .split("\n")
    .filter(line => !/^\s*\/\//.test(line));
  const hasImport = liveLines.some(
    line => /import\s+passport/.test(line) || /require\(["']passport["']\)/.test(line)
  );
  assert.ok(
    !hasImport,
    "server/index.ts still imports passport. " +
      "Remove the import — no Passport strategies are registered after the Clerk migration."
  );
});

test("server/index.ts does not call passport.initialize()", () => {
  const liveLines = indexTs
    .split("\n")
    .filter(line => !/^\s*\/\//.test(line));
  const hasInit = liveLines.some(line => line.includes("passport.initialize()"));
  assert.ok(
    !hasInit,
    "server/index.ts still mounts passport.initialize(). " +
      "Remove it — Passport is no longer used after the Clerk migration."
  );
});

test("server/index.ts does not call passport.session()", () => {
  const liveLines = indexTs
    .split("\n")
    .filter(line => !/^\s*\/\//.test(line));
  const hasSession = liveLines.some(line => line.includes("passport.session()"));
  assert.ok(
    !hasSession,
    "server/index.ts still mounts passport.session(). " +
      "Remove it — Passport is no longer used after the Clerk migration."
  );
});

test("server/index.ts does not call passport.serializeUser()", () => {
  const liveLines = indexTs
    .split("\n")
    .filter(line => !/^\s*\/\//.test(line));
  const hasSer = liveLines.some(line => line.includes("passport.serializeUser"));
  assert.ok(
    !hasSer,
    "server/index.ts still configures passport.serializeUser. " +
      "Remove it — Passport is no longer used after the Clerk migration."
  );
});

// ─── 3. probe-middleware.ts must NOT accept Passport handler args ─────────────

test("makeSessionSkipMiddleware no longer accepts passportInit / passportSession params", () => {
  // The refactored signature only takes sessionMiddleware.
  // Allow the strings to appear only inside comments / JSDoc — not in live TypeScript.
  const liveLines = probeMiddle
    .split("\n")
    .filter(line => !/^\s*\/\//.test(line) && !/^\s*\*/.test(line));
  const hasOldParams = liveLines.some(
    line => line.includes("passportInit") || line.includes("passportSession")
  );
  assert.ok(
    !hasOldParams,
    "probe-middleware.ts still uses passportInit/passportSession params in live code in " +
      "makeSessionSkipMiddleware. Remove them — Passport middleware is no longer mounted."
  );
});

// ─── 4. tier-gate.ts must NOT use Passport identity paths ────────────────────

test("tier-gate.ts does not call req.isAuthenticated() (Passport helper)", () => {
  const liveLines = tierGate
    .split("\n")
    .filter(line => !/^\s*\/\//.test(line) && !/^\s*\*/.test(line));
  const hasIsAuth = liveLines.some(line => line.includes("isAuthenticated()") &&
    !line.includes("const isAuthenticated") && !line.includes("if (!isAuthenticated)"));
  assert.ok(
    !hasIsAuth,
    "tier-gate.ts still calls isAuthenticated() (the Passport session helper). " +
      "Remove this check — Passport is not mounted after the Clerk migration."
  );
});

test("tier-gate.ts does not reference passportAuthenticated", () => {
  assert.ok(
    !tierGate.includes("passportAuthenticated"),
    "tier-gate.ts still references passportAuthenticated. " +
      "Remove this variable — it was the Passport isAuthenticated() check."
  );
});

// ─── 5. auth-routes.ts must NOT call req.login() (Passport session creator) ──

test("auth-routes.ts does not call req.login() (Passport session creator)", () => {
  const liveLines = authRoutes
    .split("\n")
    .filter(line => !/^\s*\/\//.test(line) && !/^\s*\*/.test(line));
  const hasReqLogin = liveLines.some(
    line => /\breq\.login\s*\(/.test(line) || /\(req as any\)\.login\s*\(/.test(line)
  );
  assert.ok(
    !hasReqLogin,
    "auth-routes.ts still calls req.login() (the Passport session method). " +
      "Replace with session.userId assignment — Passport is not mounted after the Clerk migration."
  );
});

test("auth-routes.ts does not reference passportUser variable", () => {
  assert.ok(
    !authRoutes.includes("passportUser"),
    "auth-routes.ts still references `passportUser`. " +
      "Remove this variable — it was the Passport identity fallback."
  );
});

// ─── 6. collaboration.ts must NOT read session.passport ───────────────────────

test("collaboration.ts does not read session.passport (raw Passport session data)", () => {
  const liveLines = collaboration
    .split("\n")
    .filter(line => !/^\s*\/\//.test(line) && !/^\s*\*/.test(line));
  const hasPassportSession = liveLines.some(
    line => line.includes("session.passport") || line.includes("sessionData.passport")
  );
  assert.ok(
    !hasPassportSession,
    "collaboration.ts still reads session.passport (raw Passport session data). " +
      "Remove this block — Passport is not mounted and the session key is never written."
  );
});
