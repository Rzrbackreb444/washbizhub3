/**
 * GOOGLE INDEXING — DAILY 200/DAY CATALOG BACKFILL (stateful)
 *
 * Submits the NEXT batch of un-submitted URLs to the Google Indexing API,
 * tracking progress in the `google_index_submissions` table so each run picks
 * up where the last left off. Respects the free-tier 200/day quota:
 *   - submits at most GOOGLE_DAILY_BATCH URLs (default 200)
 *   - marks a URL as submitted ONLY on success (a 429/quota failure simply
 *     leaves it for tomorrow — self-correcting, no progress lost)
 *   - stops early the moment Google reports the daily quota is exhausted
 * Once the whole catalog is caught up, it recycles the OLDEST submissions
 * (older than RECYCLE_DAYS) to keep the index fresh.
 *
 * Also re-pings the same batch through IndexNow (free, no quota) to reinforce
 * Bing / Yandex / DuckDuckGo.
 *
 * Designed to be run once per day by a Replit Scheduled Deployment:
 *   npx tsx scripts/index-next-batch.ts
 */
import { sql, lt, asc } from "drizzle-orm";
import { db } from "../server/db";
import { googleIndexSubmissions } from "../shared/schema";
import { submitToGoogle, submitToIndexNow } from "../server/auto-indexing";

const ORIGIN = "https://washbizhub.com";
const BATCH = Number(process.env.GOOGLE_DAILY_BATCH || 200);
const RECYCLE_DAYS = Number(process.env.GOOGLE_RECYCLE_DAYS || 30);
const RATE_LIMIT_MS = 350; // ~200 req/min — well under Google's per-minute cap

const CHILD_SITEMAPS = [
  "sitemap.xml",
  "sitemap-blog.xml",
  "sitemap-listings.xml",
  "sitemap-error-codes.xml",
  "sitemap-resources.xml",
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function isQuotaError(msg: string): boolean {
  return /429|quota|RESOURCE_EXHAUSTED|RATE_LIMIT_EXCEEDED|rateLimitExceeded/i.test(msg);
}

async function gatherUniverse(): Promise<{ urls: string[]; failures: number }> {
  const seen = new Set<string>();
  const ordered: string[] = [];
  let failures = 0;
  for (const sm of CHILD_SITEMAPS) {
    try {
      const res = await fetch(`${ORIGIN}/${sm}`);
      if (!res.ok) {
        failures++;
        console.log(`  ! ${sm}: HTTP ${res.status}`);
        continue;
      }
      const xml = await res.text();
      const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1]);
      if (locs.length === 0) {
        failures++;
        console.log(`  ! ${sm}: 0 urls parsed (unexpected)`);
        continue;
      }
      for (const u of locs) {
        if (!seen.has(u)) {
          seen.add(u);
          ordered.push(u);
        }
      }
      console.log(`  ${sm}: ${locs.length} urls`);
    } catch (e: any) {
      failures++;
      console.log(`  ! failed to fetch ${sm}: ${e?.message}`);
    }
  }
  return { urls: ordered, failures };
}

async function markSubmitted(url: string): Promise<void> {
  await db
    .insert(googleIndexSubmissions)
    .values({ url })
    .onConflictDoUpdate({
      target: googleIndexSubmissions.url,
      set: {
        lastSubmittedAt: new Date(),
        submitCount: sql`${googleIndexSubmissions.submitCount} + 1`,
      },
    });
}

async function main() {
  console.log("\n=== Google Indexing — daily catalog backfill ===\n");
  console.log(`Batch size: ${BATCH} | Recycle window: ${RECYCLE_DAYS}d\n`);

  // 1. Full live URL universe (in sitemap order)
  const { urls: universe, failures } = await gatherUniverse();
  if (failures > 0) {
    console.log(
      `\n⛔ ${failures} sitemap(s) failed to load — aborting to avoid acting on a partial universe (false progress / wrong recycle). Will retry next run.\n`,
    );
    process.exit(1);
  }
  console.log(`\n  Universe: ${universe.length} unique URLs`);

  // 2. What we've already submitted
  const existing = await db
    .select({
      url: googleIndexSubmissions.url,
      lastSubmittedAt: googleIndexSubmissions.lastSubmittedAt,
    })
    .from(googleIndexSubmissions);
  const submittedAt = new Map(existing.map((r) => [r.url, r.lastSubmittedAt]));

  // 3. Never-submitted first (priority), in sitemap order
  const neverSubmitted = universe.filter((u) => !submittedAt.has(u));

  // 4. Then recycle the oldest submissions still present in the sitemap
  const cutoff = new Date(Date.now() - RECYCLE_DAYS * 24 * 60 * 60 * 1000);
  const universeSet = new Set(universe);
  const dueRefresh = (
    await db
      .select({ url: googleIndexSubmissions.url })
      .from(googleIndexSubmissions)
      .where(lt(googleIndexSubmissions.lastSubmittedAt, cutoff))
      .orderBy(asc(googleIndexSubmissions.lastSubmittedAt))
  )
    .map((r) => r.url)
    .filter((u) => universeSet.has(u));

  const batch = [...neverSubmitted, ...dueRefresh].slice(0, BATCH);

  console.log(`  Already submitted (ever): ${submittedAt.size}`);
  console.log(`  Never submitted: ${neverSubmitted.length}`);
  console.log(`  Due for refresh (>${RECYCLE_DAYS}d): ${dueRefresh.length}`);
  console.log(`  This run will attempt: ${batch.length}\n`);

  if (batch.length === 0) {
    console.log("✨ Whole catalog is indexed and fresh — nothing due today.\n");
    process.exit(0);
  }

  // 5. Submit to Google (quota-aware)
  let ok = 0;
  let fail = 0;
  let neverSuccess = 0; // successes that were never-submitted before (for accurate progress)
  let quotaHit = false;
  for (let i = 0; i < batch.length; i++) {
    const url = batch[i];
    const result = await submitToGoogle(url);
    if (result.success) {
      ok++;
      if (i < neverSubmitted.length) neverSuccess++;
      await markSubmitted(url);
      if (i % 25 === 0) console.log(`  [${i + 1}/${batch.length}] ✓ ${url}`);
    } else {
      fail++;
      if (isQuotaError(result.message)) {
        quotaHit = true;
        console.log(`  ⛔ Google daily quota reached at ${ok} submitted — stopping (rest retried tomorrow).`);
        break;
      }
      console.log(`  [${i + 1}/${batch.length}] ✗ ${url} — ${result.message.slice(0, 90)}`);
    }
    await sleep(RATE_LIMIT_MS);
  }

  // 6. Reinforce via IndexNow (free, no quota) — only the URLs we actually tried
  const tried = batch.slice(0, ok + fail);
  if (tried.length) {
    await submitToIndexNow(tried);
  }

  // 7. Summary + remaining progress
  const remainingNever = Math.max(0, neverSubmitted.length - neverSuccess);
  console.log("\n" + "=".repeat(60));
  console.log(`Google: ${ok} submitted, ${fail} failed${quotaHit ? " (quota reached)" : ""}`);
  console.log(`IndexNow reinforced: ${tried.length}`);
  console.log(`Catalog progress: ${universe.length - remainingNever}/${universe.length} URLs submitted at least once`);
  if (remainingNever > 0) {
    console.log(`Remaining never-submitted: ${remainingNever} (~${Math.ceil(remainingNever / BATCH)} more daily run(s))`);
  } else {
    console.log(`All URLs submitted at least once. Now maintaining freshness (recycle >${RECYCLE_DAYS}d).`);
  }
  console.log("=".repeat(60) + "\n");

  process.exit(0);
}

main().catch((e) => {
  console.error("Fatal:", e?.message || e);
  process.exit(1);
});
