// One-off seeder: generate the public TRUE demo memo at slug `demo`.
// Uses a real US laundromat address from the existing seeded listings.
// Run: tsx scripts/seed-acquisition-memo-demo.ts
import { db } from "../server/db";
import { acquisitionMemos } from "../shared/schema";
import { eq } from "drizzle-orm";
import { generateAcquisitionMemo } from "../server/acquisition-memo/generator";

const DEMO_SLUG = "demo";
const DEMO_ADDRESS = "740 Myrtle Ave, Brooklyn, NY 11205";

async function main() {
  console.log(`[seed-demo] Checking for existing demo memo at slug=${DEMO_SLUG}...`);
  const existing = await db
    .select()
    .from(acquisitionMemos)
    .where(eq(acquisitionMemos.slug, DEMO_SLUG))
    .limit(1);

  if (existing.length > 0) {
    if (existing[0].status === "ready") {
      console.log(`[seed-demo] Demo already exists and is ready. Re-generating to refresh content.`);
    } else {
      console.log(`[seed-demo] Stale demo row (status=${existing[0].status}) — deleting.`);
    }
    await db.delete(acquisitionMemos).where(eq(acquisitionMemos.slug, DEMO_SLUG));
  }

  console.log(`[seed-demo] Generating demo memo for ${DEMO_ADDRESS}...`);
  const result = await generateAcquisitionMemo({
    address: DEMO_ADDRESS,
    isShowcase: true,
    customSlug: DEMO_SLUG,
    purchaseSource: "showcase",
    preparedFor: "Sample Buyer (WashBizHub Demo)",
  });
  console.log(`[seed-demo] Kicked off:`, result);

  // Poll until ready
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    const [memo] = await db
      .select()
      .from(acquisitionMemos)
      .where(eq(acquisitionMemos.slug, DEMO_SLUG))
      .limit(1);
    if (!memo) {
      console.log(`[seed-demo] Memo row not found yet, waiting...`);
      continue;
    }
    console.log(`[seed-demo] Status: ${memo.status} (${i * 5}s elapsed)`);
    if (memo.status === "ready") {
      console.log(`[seed-demo] ✅ Demo memo ready! Score: ${memo.score}/${memo.grade}`);
      console.log(`[seed-demo] PDF URL: ${memo.pdfUrl}`);
      console.log(`[seed-demo] View at: /acquisition-memo-demo`);
      process.exit(0);
    }
    if (memo.status === "failed") {
      console.error(`[seed-demo] ❌ FAILED: ${memo.errorMessage}`);
      process.exit(1);
    }
  }
  console.error(`[seed-demo] Timed out waiting for memo to become ready.`);
  process.exit(1);
}

main().catch((err) => {
  console.error(`[seed-demo] Fatal error:`, err);
  process.exit(1);
});
