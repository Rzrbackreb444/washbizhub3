/**
 * Seed the public end-to-end showcase deal: 740 Myrtle Ave, Brooklyn.
 *
 * Creates one fully-threaded deal (scored → simulated → memo) flagged
 * isShowcase=true so GET /api/deals/demo and /deals/demo render a real,
 * complete journey for cold visitors. Idempotent: re-running updates the
 * same row (keyed on the showcase flag + address).
 *
 * Run: npx tsx scripts/seed-demo-deal.ts
 */
import { db } from "../server/db";
import { deals, users } from "@shared/schema";
import { and, eq, desc } from "drizzle-orm";
import { normalizeAddressKey } from "../server/deals/deal-store";

const ADDRESS = "740 Myrtle Ave, Brooklyn, NY 11205";
const SHARE_TOKEN = "demo-740-myrtle-brooklyn";

const CLEANBI_DATA = {
  address: ADDRESS,
  score: 87,
  grade: "A-",
  summary:
    "Dense Bed-Stuy/Clinton Hill edge with 78% renter-occupied households, low in-unit laundry penetration, and only two aging competitors within a 0.5-mile radius. Strong daytime + evening foot traffic from Myrtle Ave retail corridor.",
  factors: [
    { name: "Renter density", score: 94 },
    { name: "Competition gap", score: 88 },
    { name: "Median income fit", score: 79 },
    { name: "Foot traffic", score: 85 },
    { name: "In-unit laundry scarcity", score: 91 },
  ],
};

const SIMULATOR_DATA = {
  askingPrice: 850000,
  annualRevenue: 520000,
  monthlyRent: 9500,
  noiYear1: 184000,
  sde: 212000,
  dscr: 1.62,
  cashOnCash: 0.27,
  downPayment: 170000,
  sbaLoan: 680000,
  verdict: "Buy — clears 1.25x DSCR with room; cash-on-cash above 25% after debt service.",
};

async function main() {
  // Showcase deals need an owner row for FK integrity. Prefer an admin.
  const [admin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.isAdmin, true))
    .limit(1);
  const [anyUser] = admin ? [admin] : await db.select({ id: users.id }).from(users).limit(1);
  if (!anyUser) {
    console.error("No users in DB — cannot seed showcase deal (needs an owner for FK).");
    process.exit(1);
  }
  const ownerId = anyUser.id;
  const addressKey = normalizeAddressKey(ADDRESS);
  const now = new Date();

  const existing = await db
    .select()
    .from(deals)
    .where(and(eq(deals.userId, ownerId), eq(deals.addressKey, addressKey)))
    .limit(1);

  const values = {
    userId: ownerId,
    address: ADDRESS,
    addressKey,
    name: "740 Myrtle Ave — Clinton Hill",
    lat: 40.6948,
    lng: -73.9609,
    stage: "memo" as const,
    status: "active" as const,
    cleanbiScore: 87,
    cleanbiGrade: "A-",
    cleanbiData: CLEANBI_DATA,
    scoredAt: now,
    askingPrice: 850000,
    monthlyRent: 9500,
    annualRevenue: 520000,
    simulatorData: SIMULATOR_DATA,
    simulatedAt: now,
    memoSlug: "demo-740-myrtle",
    memoStatus: "ready",
    isShowcase: true,
    shareToken: SHARE_TOKEN,
    updatedAt: now,
  };

  if (existing[0]) {
    const [updated] = await db
      .update(deals)
      .set(values)
      .where(eq(deals.id, existing[0].id))
      .returning();
    console.log(`Updated showcase deal #${updated.id} (${ADDRESS})`);
  } else {
    const [created] = await db.insert(deals).values(values).returning();
    console.log(`Created showcase deal #${created.id} (${ADDRESS})`);
  }

  // Sanity: confirm the demo resolver will find exactly one showcase.
  const showcases = await db
    .select({ id: deals.id })
    .from(deals)
    .where(eq(deals.isShowcase, true))
    .orderBy(desc(deals.updatedAt));
  console.log(`Showcase deals now: ${showcases.length}. Share token: ${SHARE_TOKEN}`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
