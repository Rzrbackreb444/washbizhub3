#!/usr/bin/env node
/**
 * write-release-sha.mjs — capture the current git SHA + package version
 * into a .release-sha file that survives the production bundle.
 *
 * Why: server/sentry.ts resolves its release identifier from .git/HEAD at
 * runtime. Replit's autoscale deploys ship dist/ without .git, so the
 * resolver falls back to a boot timestamp — every restart looks like a new
 * release in Sentry, which breaks regression detection and source-map
 * matching. Writing a static .release-sha file at build time gives Sentry
 * a stable, per-deploy identifier without requiring SENTRY_RELEASE to be
 * manually bumped in Secrets.
 *
 * Wiring (one-time, manual): chain this before `vite build` in your deploy
 * build command via the Replit UI ("Deployments → Build command"):
 *
 *     node scripts/write-release-sha.mjs && vite build && esbuild ...
 *
 * The resolver in server/sentry.ts will pick up the file automatically.
 * Safe to run repeatedly; idempotent.
 */

import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

function getVersion() {
  try {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    return String(pkg.version || "0.0.0");
  } catch {
    return "0.0.0";
  }
}

function getSha() {
  // 1. Prefer explicit env (CI / deployment platform supplied).
  const env = process.env.RELEASE_SHA || process.env.SENTRY_RELEASE_SHA || process.env.GIT_COMMIT;
  if (env && /^[0-9a-f]{7,40}$/i.test(env.trim())) return env.trim();

  // 2. Try git directly.
  try {
    const sha = execSync("git rev-parse HEAD", { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    if (/^[0-9a-f]{40}$/i.test(sha)) return sha;
  } catch {}

  // 3. Read .git/HEAD manually (works in some sandboxes where git binary is missing).
  try {
    const head = readFileSync(join(root, ".git", "HEAD"), "utf8").trim();
    if (head.startsWith("ref:")) {
      const refPath = head.slice(4).trim();
      try {
        return readFileSync(join(root, ".git", refPath), "utf8").trim();
      } catch {
        const packed = readFileSync(join(root, ".git", "packed-refs"), "utf8");
        for (const line of packed.split("\n")) {
          if (line.endsWith(" " + refPath)) {
            return line.split(" ")[0]?.trim() || "";
          }
        }
      }
    } else if (/^[0-9a-f]{40}$/i.test(head)) {
      return head;
    }
  } catch {}

  return "";
}

const version = getVersion();
const sha = getSha();
const release = sha ? `washbizhub@${version}+${sha.slice(0, 7)}` : `washbizhub@${version}`;
const builtAt = new Date().toISOString();

// Write to BOTH the workspace root and dist/ so the runtime resolver
// finds it regardless of where the deploy unpacks the bundle.
const payload = JSON.stringify({ release, sha, version, builtAt }, null, 2) + "\n";

const outputs = [join(root, ".release-sha")];
const distDir = join(root, "dist");
if (!existsSync(distDir)) {
  try { mkdirSync(distDir, { recursive: true }); } catch {}
}
outputs.push(join(distDir, ".release-sha"));

for (const out of outputs) {
  try {
    writeFileSync(out, payload);
    console.log(`[release-sha] wrote ${out} → ${release}`);
  } catch (e) {
    console.warn(`[release-sha] failed to write ${out}:`, e?.message || e);
  }
}

if (!sha) {
  console.warn("[release-sha] WARNING: no git SHA available — release tag will be version-only.");
  process.exit(0);
}
