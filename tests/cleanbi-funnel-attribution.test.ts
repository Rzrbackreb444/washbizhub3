/**
 * Regression tests for CLEANBI funnel attribution.
 * Run: npx tsx tests/cleanbi-funnel-attribution.test.ts
 *
 * Covers the reviewer-flagged risks:
 * 1. Webhook insert-on-missing-pending-row recovery must preserve
 *    offerId / gateMode / addressFingerprint from Stripe metadata.
 * 2. Refund gate-mode attribution must use the checkout-time mode, not the
 *    environment at refund time (i.e., unaffected by an env-mode flip).
 * 3. Non-CLEANBI report types must not qualify for CLEANBI funnel events.
 */
import assert from "node:assert/strict";
import {
  buildRecoveryReportContext,
  refundGateMode,
  isCleanbiReportType,
} from "../server/lib/cleanbi-funnel-attribution";

// 1. Recovery path preserves checkout metadata
const ctx = buildRecoveryReportContext(
  {
    offerId: "cleanbi_quick_look",
    gateMode: "shadow",
    addressFingerprint: "abc123",
    funnel: "cleanbi_paid_gate",
    purchaseReference: "ref1",
    email: "buyer@example.com", // must NOT be copied
    address: "123 Main St",     // raw address handled separately
  },
  "123 Main St",
);
assert.equal(ctx.offerId, "cleanbi_quick_look");
assert.equal(ctx.gateMode, "shadow");
assert.equal(ctx.addressFingerprint, "abc123");
assert.equal(ctx.funnel, "cleanbi_paid_gate");
assert.equal(ctx.purchaseReference, "ref1");
assert.ok(!("email" in ctx), "recovery context must not copy email from metadata");

// Missing metadata degrades gracefully (no undefined keys)
const bare = buildRecoveryReportContext({}, "x");
assert.deepEqual(Object.keys(bare), ["address"]);

// 2. Refund attribution survives an env-mode flip
process.env.CLEANBI_PAID_GATE_MODE = "on"; // simulate flipped env at refund time
assert.equal(refundGateMode({ gateMode: "shadow" }), "shadow");
assert.equal(refundGateMode({}), "unknown");
assert.equal(refundGateMode(null), "unknown");

// 3. CLEANBI-only guard
assert.ok(isCleanbiReportType("cleanbi"));
assert.ok(isCleanbiReportType("cleanbi_location"));
assert.ok(isCleanbiReportType("cleanbi_quick_look"));
assert.ok(!isCleanbiReportType("acquisition_memo"));
assert.ok(!isCleanbiReportType("sba_lender_pack"));
assert.ok(!isCleanbiReportType(undefined));

// 4. Paywall telemetry offer resolution — only canonical catalog ids are
// ever recorded/reflected; arbitrary client strings resolve to null.
import { getCleanbiOffer } from "../shared/cleanbi-offers";
assert.equal(getCleanbiOffer("cleanbi_quick_look")?.id, "cleanbi_quick_look");
assert.equal(getCleanbiOffer("cleanbi_full_report")?.id, "cleanbi_full_report");
assert.equal(getCleanbiOffer("123 Main St, Springfield"), null);
assert.equal(getCleanbiOffer("<script>"), null);
assert.equal(getCleanbiOffer(null), null);

console.log("✅ cleanbi-funnel-attribution: all assertions passed");
