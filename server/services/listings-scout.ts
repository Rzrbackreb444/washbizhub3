// Listings Scout — AI agent that finds external for-sale laundromat listings,
// pre-scores them with CLEANBI, and queues them for admin approval.
//
// Pattern (per docs/architecture-notes.md):
//   Scheduled trigger → Perplexity web search → parse → CLEANBI score
//                     → INSERT marketplace_listings (status='pending', source='scout')
//                     → admin reviews queue → 1-click approve/reject
//
// We deliberately use Perplexity Sonar (which has terms-compliant web access)
// rather than direct scraping of BizBuySell/LoopNet, which would violate ToS
// and break on rotation. Citations from Perplexity become the sourceUrl.

import OpenAI from "openai";
import { randomUUID } from "node:crypto";
import { db } from "../db";
import { sql } from "drizzle-orm";
import { marketplaceListings } from "@shared/schema";
import { calculateCLEANBIScore } from "../cleanbi-engine-wrapper";

const SCOUT_MODEL = "sonar"; // Perplexity online model with citations
const MAX_LISTINGS_PER_REGION = 6;
const SCOUT_USER_PLACEHOLDER = "Scouted Listing — verify broker contact";
const SCOUT_EMAIL_PLACEHOLDER = "scout@washbizhub.com";

// Rotated regions — six per scan, full US covered every 4 runs (24h).
const REGION_ROTATION: string[][] = [
  ["New York", "New Jersey", "Connecticut", "Massachusetts", "Pennsylvania", "Florida"],
  ["California", "Nevada", "Arizona", "Texas", "Oregon", "Washington"],
  ["Illinois", "Ohio", "Michigan", "Indiana", "Wisconsin", "Minnesota"],
  ["Georgia", "North Carolina", "South Carolina", "Tennessee", "Virginia", "Maryland"],
];

interface ScoutedListing {
  title: string;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  price: number | null;
  description: string;
  sourceUrl: string | null;
  brokerName: string | null;
}

interface ScoutRunResult {
  runId: string;
  regionsScanned: string[];
  listingsFound: number;
  listingsInserted: number;
  listingsSkippedDuplicate: number;
  errors: string[];
  durationMs: number;
}

let perplexity: OpenAI | null = null;
function getClient(): OpenAI {
  if (!perplexity) {
    if (!process.env.PERPLEXITY_API_KEY) {
      throw new Error("PERPLEXITY_API_KEY not configured — Listings Scout disabled");
    }
    perplexity = new OpenAI({
      apiKey: process.env.PERPLEXITY_API_KEY,
      baseURL: "https://api.perplexity.ai",
    });
  }
  return perplexity;
}

function pickRegions(): string[] {
  const now = new Date();
  const slot = Math.floor(now.getUTCHours() / 6) % REGION_ROTATION.length;
  return REGION_ROTATION[slot];
}

async function findListingsForRegion(region: string): Promise<{ items: ScoutedListing[]; raw: string }> {
  const client = getClient();
  const prompt = `Find up to ${MAX_LISTINGS_PER_REGION} laundromat businesses currently FOR SALE in ${region} from public listing sites (BizBuySell, LoopNet, BizQuest, broker websites). Listed within the last 60 days only.

Return a strict JSON array (no prose, no code fences). Each item:
{
  "title": "short descriptive title",
  "city": "city name or null",
  "state": "2-letter state code or null",
  "zipCode": "5-digit zip or null",
  "price": asking price as a number in USD (no commas, no $) or null,
  "description": "1-2 sentence summary including any income/SDE/cap rate mentioned",
  "sourceUrl": "direct URL to the listing or null",
  "brokerName": "broker or seller name or null"
}

If you cannot find ${MAX_LISTINGS_PER_REGION} legitimate listings, return fewer. NEVER fabricate. Return [] if nothing.`;

  const resp = await client.chat.completions.create({
    model: SCOUT_MODEL,
    messages: [
      { role: "system", content: "You are a real estate research assistant. Return only valid JSON arrays. Never include markdown, prose, or code fences." },
      { role: "user", content: prompt },
    ],
    temperature: 0.2,
  });

  const raw = resp.choices[0]?.message?.content?.trim() || "[]";
  // Strip code fences just in case.
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    // Try to extract first JSON array we see.
    const m = cleaned.match(/\[[\s\S]*\]/);
    if (!m) return { items: [], raw };
    try {
      parsed = JSON.parse(m[0]);
    } catch {
      return { items: [], raw };
    }
  }
  if (!Array.isArray(parsed)) return { items: [], raw };

  const items: ScoutedListing[] = parsed
    .filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
    .slice(0, MAX_LISTINGS_PER_REGION)
    .map(x => ({
      title: String(x.title ?? "").slice(0, 240),
      city: typeof x.city === "string" ? x.city : null,
      state: typeof x.state === "string" ? x.state.slice(0, 2).toUpperCase() : null,
      zipCode: typeof x.zipCode === "string" ? x.zipCode.slice(0, 5) : null,
      price: typeof x.price === "number" && Number.isFinite(x.price) && x.price > 0 ? x.price : null,
      description: String(x.description ?? "").slice(0, 2000),
      sourceUrl: typeof x.sourceUrl === "string" && /^https?:\/\//i.test(x.sourceUrl) ? x.sourceUrl : null,
      brokerName: typeof x.brokerName === "string" ? x.brokerName.slice(0, 160) : null,
    }))
    .filter(x => x.title.length > 5 && x.description.length > 10);

  return { items, raw };
}

async function isDuplicate(item: ScoutedListing): Promise<boolean> {
  // Two heuristics: exact sourceUrl match, OR same title+city+state.
  if (item.sourceUrl) {
    const r: any = await db.execute(sql`
      SELECT 1 FROM marketplace_listings WHERE source_url = ${item.sourceUrl} LIMIT 1
    `);
    if ((r?.rows ?? r ?? []).length > 0) return true;
  }
  const r: any = await db.execute(sql`
    SELECT 1 FROM marketplace_listings
    WHERE LOWER(title) = LOWER(${item.title})
      AND COALESCE(LOWER(city), '') = COALESCE(LOWER(${item.city}), '')
      AND COALESCE(state, '') = COALESCE(${item.state}, '')
    LIMIT 1
  `);
  return (r?.rows ?? r ?? []).length > 0;
}

// Scraped listings sometimes carry placeholder junk ("null", "undefined", "N/A")
// as a literal string in city/state — which is truthy and slips past a plain
// `!item.city` check, producing addresses like "null, MD" that waste a geocode
// call and log a noisy failure. Treat those (and whitespace-only) as missing.
function isPlaceholder(v: string | null | undefined): boolean {
  if (!v) return true;
  const t = v.trim().toLowerCase();
  if (t === "") return true;
  return ["null", "undefined", "n/a", "n\\a", "na", "none", "unknown", "-", "tbd"].includes(t);
}

// Valid US state/territory 2-letter codes. State is normalized to 2 chars
// upstream (slice(0,2).toUpperCase()), so junk like "null"→"NU" or "n/a"→"N/"
// won't be caught by isPlaceholder — validate against the real code set instead.
const US_STATE_CODES = new Set([
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA",
  "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT",
  "VA","WA","WV","WI","WY","DC","PR","VI","GU","AS","MP",
]);

async function scoreWithCleanbi(item: ScoutedListing): Promise<{ score: number | null; grade: string | null }> {
  if (isPlaceholder(item.city)) return { score: null, grade: null };
  if (isPlaceholder(item.state) || !US_STATE_CODES.has((item.state || "").trim().toUpperCase())) {
    return { score: null, grade: null };
  }
  // Build a best-effort address. CLEANBI accepts just city/state/zip.
  const address = item.zipCode
    ? `${item.city}, ${item.state} ${item.zipCode}`
    : `${item.city}, ${item.state}`;
  try {
    const result = await calculateCLEANBIScore({ address });
    return { score: result.score ?? null, grade: result.grade ?? null };
  } catch (err: any) {
    console.warn(`[Listings Scout] CLEANBI score failed for "${address}":`, err?.message);
    return { score: null, grade: null };
  }
}

let scoutRunInProgress = false;

export async function runListingsScoutScan(opts?: { regions?: string[] }): Promise<ScoutRunResult> {
  if (scoutRunInProgress) {
    console.warn("[Listings Scout] scan already in progress — skipping duplicate trigger");
    return {
      runId: "skipped-locked",
      regionsScanned: [],
      listingsFound: 0,
      listingsInserted: 0,
      listingsSkippedDuplicate: 0,
      errors: ["Another scan is already running"],
      durationMs: 0,
    };
  }
  scoutRunInProgress = true;
  const startedAt = Date.now();
  const runId = randomUUID();
  const regions = opts?.regions ?? pickRegions();
  const errors: string[] = [];
  let found = 0;
  let inserted = 0;
  let skipped = 0;

  console.log(`[Listings Scout] run ${runId} — regions: ${regions.join(", ")}`);

  try {
  for (const region of regions) {
    let items: ScoutedListing[] = [];
    let raw = "";
    try {
      ({ items, raw } = await findListingsForRegion(region));
    } catch (err: any) {
      const msg = `region ${region}: ${err?.message || err}`;
      console.error(`[Listings Scout] ${msg}`);
      errors.push(msg);
      continue;
    }
    found += items.length;

    for (const item of items) {
      try {
        if (await isDuplicate(item)) {
          skipped++;
          continue;
        }
        const { score, grade } = await scoreWithCleanbi(item);
        await db.insert(marketplaceListings).values({
          sellerName: item.brokerName ?? SCOUT_USER_PLACEHOLDER,
          sellerEmail: SCOUT_EMAIL_PLACEHOLDER,
          title: item.title,
          description: item.description,
          category: "laundromats",
          subcategory: "for_sale",
          price: item.price ? String(item.price) : null,
          city: item.city,
          state: item.state,
          zipCode: item.zipCode,
          status: "pending",
          source: "scout",
          sourceUrl: item.sourceUrl,
          cleanbiScore: score,
          cleanbiGrade: grade,
          scoutMetadata: { region, runId, raw: raw.slice(0, 4000) },
          scoutRunId: runId,
        });
        inserted++;
      } catch (err: any) {
        const msg = `insert "${item.title}": ${err?.message || err}`;
        console.error(`[Listings Scout] ${msg}`);
        errors.push(msg);
      }
    }
  }

  const result: ScoutRunResult = {
    runId,
    regionsScanned: regions,
    listingsFound: found,
    listingsInserted: inserted,
    listingsSkippedDuplicate: skipped,
    errors,
    durationMs: Date.now() - startedAt,
  };
  console.log(`[Listings Scout] run ${runId} complete:`, {
    found,
    inserted,
    skipped,
    errors: errors.length,
    ms: result.durationMs,
  });
  return result;
  } finally {
    scoutRunInProgress = false;
  }
}
