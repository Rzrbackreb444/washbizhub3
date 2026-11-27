/**
 * Daily Google Search Console sitemap submission cron (T4 SEO push).
 *
 * Re-submits every high-value sitemap to GSC every 24h. Idempotent —
 * Google treats repeat submissions as recrawl hints, not duplicates.
 *
 * Keeps an in-memory rolling log of the last 50 submissions so the
 * /admin/seo dashboard can show "last run" status without polling GSC
 * (which has its own quota).
 */

import { submitSitemapToGsc } from "./gsc-service-account";
import { submitToIndexNow } from "../auto-indexing";

// Key static pages to ping Bing/Yandex via IndexNow on boot and daily.
// GSC handles Google; IndexNow covers Bing + Yandex + every engine using the protocol.
const INDEXNOW_STATIC_URLS = [
  "https://washbizhub.com/",
  "https://washbizhub.com/bluewhaleusa",
  "https://washbizhub.com/aadvantage-equipment",
  "https://washbizhub.com/cleanbi-explorer",
  "https://washbizhub.com/service-guy-ai",
  "https://washbizhub.com/for-buyers",
  "https://washbizhub.com/for-sellers",
  "https://washbizhub.com/for-owners",
  "https://washbizhub.com/pricing",
  "https://washbizhub.com/calculators",
  "https://washbizhub.com/valuation-calculator",
  "https://washbizhub.com/roi-calculator",
  "https://washbizhub.com/break-even-calculator",
  "https://washbizhub.com/sba-loans",
  "https://washbizhub.com/acquisition-memo",
  "https://washbizhub.com/equipment-financing",
  "https://washbizhub.com/machine-scanner",
  "https://washbizhub.com/deal-simulator",
  "https://washbizhub.com/marketplace",
  "https://washbizhub.com/blog",
];

type Entry = {
  sitemap: string;
  ok: boolean;
  at: number;
  error?: string;
};

const history: Entry[] = [];
const MAX_HISTORY = 50;
let lastRunAt: number | null = null;
let lastRunDurationMs: number | null = null;

const SITEMAPS = [
  "/sitemap_index.xml",
  "/sitemap.xml",
  "/sitemap-blog.xml",
  "/sitemap-listings.xml",
  "/sitemap-error-codes.xml",
  "/sitemap-resources.xml",
  "/sitemap-laundromat-zips.xml",
  "/sitemap-laundromat-cities.xml",
];

export async function runDailyGscSubmission(): Promise<void> {
  const start = Date.now();
  lastRunAt = start;
  for (const sm of SITEMAPS) {
    try {
      const ok = await submitSitemapToGsc(sm);
      history.unshift({ sitemap: sm, ok, at: Date.now() });
    } catch (err: any) {
      history.unshift({
        sitemap: sm,
        ok: false,
        at: Date.now(),
        error: err?.message || String(err),
      });
    }
  }
  while (history.length > MAX_HISTORY) history.pop();
  lastRunDurationMs = Date.now() - start;
  const okCount = history.slice(0, SITEMAPS.length).filter(e => e.ok).length;
  console.log(`[gsc-cron] daily sitemap submission complete: ${okCount}/${SITEMAPS.length} ok (${lastRunDurationMs}ms)`);

  // Ping Bing + Yandex + IndexNow network for the same key pages
  // (GSC covers Google; IndexNow covers everything else — free, instant)
  submitToIndexNow(INDEXNOW_STATIC_URLS).catch(e =>
    console.error("[gsc-cron] IndexNow static ping failed:", e?.message),
  );
}

export function getGscSubmissionHistory(): {
  lastRunAt: number | null;
  lastRunDurationMs: number | null;
  entries: Entry[];
} {
  return {
    lastRunAt,
    lastRunDurationMs,
    entries: history.slice(0, 20),
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const FIRST_RUN_DELAY_MS = 5 * 60 * 1000; // +5min after boot, so we don't stomp the boot-time submit

let started = false;

export function startGscDailyCron(): void {
  if (started) return;
  started = true;
  setTimeout(() => {
    runDailyGscSubmission().catch(e =>
      console.error("[gsc-cron] error:", e?.message),
    );
    setInterval(() => {
      runDailyGscSubmission().catch(e =>
        console.error("[gsc-cron] error:", e?.message),
      );
    }, DAY_MS);
  }, FIRST_RUN_DELAY_MS);
  console.log("[gsc-cron] daily sitemap submission scheduled (first run +5min)");
}
