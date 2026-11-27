import * as Sentry from "@sentry/node";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function resolveRelease(): string {
  // Priority 1 — explicit env vars (CI / deploy platform supplied).
  const explicit = process.env.RELEASE_SHA || process.env.SENTRY_RELEASE;
  if (explicit && explicit.trim()) return explicit.trim();

  let pkgVersion = "0.0.0";
  try {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
    if (pkg?.version) pkgVersion = String(pkg.version);
  } catch {}

  // Priority 2 — .release-sha file written by scripts/write-release-sha.mjs
  // at build time. Survives autoscale deploys that strip .git. Try multiple
  // paths because the deploy bundle layout differs from the dev tree.
  const candidatePaths = [
    join(process.cwd(), ".release-sha"),
    join(process.cwd(), "dist", ".release-sha"),
    join(process.cwd(), "..", ".release-sha"),
  ];
  for (const p of candidatePaths) {
    try {
      const raw = readFileSync(p, "utf8").trim();
      // File format from the script is JSON, but accept a raw SHA too.
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.release && typeof parsed.release === "string") return parsed.release;
        if (parsed?.sha && /^[0-9a-f]{7,40}$/i.test(parsed.sha)) {
          return `washbizhub@${pkgVersion}+${String(parsed.sha).slice(0, 7)}`;
        }
      } catch {
        if (/^[0-9a-f]{7,40}$/i.test(raw)) {
          return `washbizhub@${pkgVersion}+${raw.slice(0, 7)}`;
        }
      }
    } catch {}
  }

  // Priority 3 — Replit-injected deployment identifiers. Stable per deploy,
  // regardless of whether .git is shipped.
  const replitDeployId =
    process.env.REPLIT_DEPLOYMENT_ID ||
    process.env.REPLIT_DEPLOYMENT ||
    process.env.REPL_DEPLOYMENT_ID;
  if (replitDeployId && replitDeployId.trim()) {
    return `washbizhub@${pkgVersion}+deploy.${replitDeployId.trim().slice(0, 12)}`;
  }

  // Priority 4 — read .git directly (works in dev where the repo is intact).
  try {
    const head = readFileSync(join(process.cwd(), ".git", "HEAD"), "utf8").trim();
    let sha: string | null = null;
    if (head.startsWith("ref:")) {
      const refPath = head.slice(4).trim();
      try {
        sha = readFileSync(join(process.cwd(), ".git", refPath), "utf8").trim();
      } catch {
        try {
          const packed = readFileSync(join(process.cwd(), ".git", "packed-refs"), "utf8");
          for (const line of packed.split("\n")) {
            if (line.endsWith(" " + refPath)) {
              sha = line.split(" ")[0]?.trim() || null;
              break;
            }
          }
        } catch {}
      }
    } else if (/^[0-9a-f]{40}$/i.test(head)) {
      sha = head;
    }
    if (sha && /^[0-9a-f]{7,40}$/i.test(sha)) {
      return `washbizhub@${pkgVersion}+${sha.slice(0, 7)}`;
    }
  } catch {}

  // Priority 5 — last-resort boot timestamp. Per-restart, not per-deploy.
  return `washbizhub@${pkgVersion}+boot.${Math.floor(Date.now() / 1000)}`;
}

const RESOLVED_RELEASE = resolveRelease();

const SENSITIVE_HEADERS = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "x-api-key",
  "x-stripe-signature",
  "stripe-signature",
  "x-csrf-token",
  "x-session-id",
  "x-replit-user-id",
  "x-replit-user-name",
  // IP-bearing headers — drop client IPs from telemetry
  "x-forwarded-for",
  "x-real-ip",
  "forwarded",
  "cf-connecting-ip",
  "true-client-ip",
  "x-client-ip",
]);

const SENSITIVE_BODY_KEYS = new Set([
  "prompt",
  "messages",
  "input",
  "system",
  "completion",
  "response",
  "password",
  "token",
  "secret",
  "apikey",
  "api_key",
  "ssn",
  "creditcard",
  "credit_card",
  "card",
  "cvc",
  "cvv",
  "email",
  "phone",
  "address",
  "session",
  "cookie",
  "authorization",
]);

const STRIPE_ID_RE =
  /\b(cus|sub|pi|cs|acct|evt|in|pm|src|seti|prod|price|tok|ch|re|txn|po|fps|tx|fr|whsec|sk_live|sk_test|pk_live|pk_test|rk_live|rk_test)_[A-Za-z0-9]{6,}/g;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const BEARER_RE = /\bBearer\s+[A-Za-z0-9._\-]+/gi;

function scrubString(s: string): string {
  return s
    .replace(BEARER_RE, "Bearer [scrubbed]")
    .replace(STRIPE_ID_RE, "[stripe_id]")
    .replace(EMAIL_RE, "[email]");
}

function scrubObject(obj: any, depth = 0): any {
  if (depth > 6 || obj == null) return obj;
  if (typeof obj === "string") return scrubString(obj);
  if (Array.isArray(obj)) return obj.map((v) => scrubObject(v, depth + 1));
  if (typeof obj === "object") {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (SENSITIVE_BODY_KEYS.has(k.toLowerCase())) {
        out[k] = "[scrubbed]";
      } else {
        out[k] = scrubObject(v, depth + 1);
      }
    }
    return out;
  }
  return obj;
}

let initialized = false;

export function initSentry(): boolean {
  if (initialized) return true;

  const dsn = process.env.SENTRY_DSN;
  if (!dsn) {
    console.log("[Sentry] SENTRY_DSN not set — error monitoring disabled (no-op)");
    return false;
  }

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV || "development",
    release: RESOLVED_RELEASE,
    tracesSampleRate: 0.05,
    sendDefaultPii: false,
    maxBreadcrumbs: 30,
    // NOTE on the "[Sentry] express is not instrumented" warning at boot:
    // Full auto-instrumentation requires launching node with
    // `--import ./instrument.mjs` per Sentry's ESM docs, which would require
    // editing the `dev` / `start` scripts in package.json (forbidden by
    // template policy). Error capture still works via the explicit
    // setupExpressErrorHandler call in server/index.ts — only auto-traced
    // performance spans are lost. The warning is informational; leaving it.
    integrations: [
      // CRITICAL: do NOT exit the process on uncaughtException —
      // server/index.ts has a tolerant handler that swallows ECONNRESETs
      // from Neon WebSocket / object storage. Sentry's default would
      // exit even when those handlers want to keep the server alive.
      Sentry.onUncaughtExceptionIntegration({
        exitEvenIfOtherHandlersAreRegistered: false,
      }),
    ],
    beforeSend(event) {
      try {
        if (event.request) {
          if (event.request.headers) {
            const cleaned: Record<string, string> = {};
            for (const [k, v] of Object.entries(event.request.headers)) {
              cleaned[k] = SENSITIVE_HEADERS.has(k.toLowerCase())
                ? "[scrubbed]"
                : scrubString(String(v));
            }
            event.request.headers = cleaned;
          }
          if (event.request.cookies) {
            event.request.cookies = "[scrubbed]" as any;
          }
          if (event.request.data !== undefined) {
            event.request.data = scrubObject(event.request.data);
          }
          if (event.request.query_string) {
            event.request.query_string = scrubString(String(event.request.query_string));
          }
        }
        if (event.user) {
          delete event.user.email;
          delete event.user.ip_address;
          delete (event.user as any).username;
        }
        if (event.exception?.values) {
          for (const v of event.exception.values) {
            if (v.value) v.value = scrubString(v.value);
          }
        }
        if (event.breadcrumbs) {
          for (const b of event.breadcrumbs) {
            if (b.message) b.message = scrubString(b.message);
            if (b.data) b.data = scrubObject(b.data);
          }
        }
        if (event.message) {
          event.message = scrubString(event.message);
        }
        // The /api/client-errors handler attaches stack/url/componentStack via `extra` —
        // those bypass the request-data scrubber above, so scrub here too.
        if (event.extra) event.extra = scrubObject(event.extra);
        if (event.contexts) event.contexts = scrubObject(event.contexts);
        if (event.tags) event.tags = scrubObject(event.tags);
      } catch (e) {
        console.error("[Sentry] beforeSend scrub error:", e);
      }
      return event;
    },
  });

  initialized = true;
  console.log(
    "[Sentry] initialized — env:",
    process.env.NODE_ENV,
    "release:",
    RESOLVED_RELEASE
  );

  // If the resolver fell back to the boot-timestamp form, every other source
  // (env vars, .release-sha file, Replit deploy ID, .git) was unavailable.
  // That weakens release semantics: each restart becomes a "new release"
  // instead of a stable per-deploy identifier. Surface this so the deploy
  // pipeline can be taught to either (a) chain `node scripts/write-release-sha.mjs`
  // before the build, or (b) set SENTRY_RELEASE / RELEASE_SHA in Secrets.
  if (process.env.NODE_ENV === "production" && /\+boot\.\d+$/.test(RESOLVED_RELEASE)) {
    console.warn(
      "[Sentry] release fallback in use — no SENTRY_RELEASE env var, no .release-sha " +
      "file, no REPLIT_DEPLOYMENT_ID, and no .git/HEAD found. Release identifier will " +
      "change on every restart. Run `node scripts/write-release-sha.mjs` as part of the " +
      "deploy build, or set SENTRY_RELEASE in Secrets, to enable stable release tracking."
    );
  }
  return true;
}

export function isSentryActive(): boolean {
  return initialized;
}

// CRITICAL: call init at module-load so it runs DURING import resolution.
// In ESM, all imports of a module are evaluated before any importer's runtime
// statements execute. By performing init here (not via an exported function),
// we guarantee Sentry is live before any other module in server/index.ts's
// import graph finishes evaluating — provided this module is the first import.
initSentry();

export { Sentry };
