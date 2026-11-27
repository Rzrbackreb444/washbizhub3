/**
 * Stripe vs DB drift detector — manual / one-shot CLI wrapper.
 *
 * The same logic runs automatically in-process every 6h via
 * server/lib/stripe-drift-cron.ts (registered in server/index.ts). This
 * script is for manual runs from a developer terminal or an external cron
 * if you ever want to invoke it outside the app process.
 *
 *   npx tsx scripts/stripe-drift-check.ts            # 24h default, no email
 *   npx tsx scripts/stripe-drift-check.ts --hours=72 --alert
 *
 * Exits 1 if any drift found.
 */
import "dotenv/config";
import { runStripeDriftScan } from "../server/lib/stripe-drift-cron";

const argHours = Number(
  process.argv.find((a) => a.startsWith("--hours="))?.split("=")[1] || 24,
);
const hours = Number.isFinite(argHours) && argHours > 0 ? argHours : 24;
const sendAlert = process.argv.includes("--alert");

(async () => {
  const summary = await runStripeDriftScan({ hours, sendAlert });
  console.log(`\nScanned ${summary.successfulCharges} charge(s) in last ${hours}h`);
  console.log(`  ✅ fulfilled: ${summary.fulfilled}`);
  console.log(`  ❌ drifted:   ${summary.drifted}`);
  if (summary.drift.length > 0) {
    console.log("\nDrifted charges:");
    for (const d of summary.drift) {
      console.log(`  ${d.chargeId}  $${(d.amountCents / 100).toFixed(2)}  ${d.email || "?"}  pi=${d.paymentIntentId}`);
    }
    process.exit(1);
  }
  process.exit(0);
})();
