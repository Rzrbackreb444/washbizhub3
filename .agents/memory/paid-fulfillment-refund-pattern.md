---
name: Paid-fulfillment refund pattern
description: How credit-pool spends and Stripe one-time charges defend against "charged but no deliverable" leaks across the catalog.
---

## Rule
Every paid generation surface MUST either (a) increment usage POST-success, or (b) wrap the spend in `withCreditSpend()` / a manual `spendAtomic` + `refund()` pair, OR (c) for Stripe one-time charges, mark the row `status='failed'` with `errorMessage` AND email both buyer + admin so recovery is possible.

**Why:** A Stripe charge with no deliverable and no failure marker is the worst failure mode — invisible to ops, invisible to the customer until they complain. Every paid path in the catalog has been audited against this rule and currently passes.

## How to apply
- **New credit-spend caller:** prefer `withCreditSpend()` wrapper from `server/lib/credits.ts`. If you must call `spendAtomic` directly, wrap the entire post-spend work in try/catch and call `refund()` (idempotent via partial unique index) on any throw.
- **New post-success quota increment** (like ai chat `incrementAiUsage`): place the increment AFTER the AI/external call resolves. Never increment before the work.
- **New Stripe one-time SKU with async generation:** clone the `server/acquisition-memo/generator.ts` failure block (lines ~945-1000) — set `status='failed'` + `errorMessage`, send buyer recovery email + admin alert. The Stripe session ID must be persisted on the row so manual re-fulfillment / refund can find it.
- **New Stripe one-time SKU with on-demand generation** (SBA Pack pattern): fulfillment helper just records the row; PDF builds at download time, so a generation error surfaces as a retryable user-facing 500, not a silent loss.
- **Hand-touched SKUs** (Landlord Prospectus / Project Binder pattern): no auto-generation, no leak surface. Status machine is `pending → paid → in_review → ready → delivered`.

## Audit checklist (run when adding any paid feature)
1. Grep for `spendAtomic` outside `server/lib/credits.ts` — every hit must have a corresponding `refund` in the catch path.
2. Grep for `incrementAiUsage` / `enforceFreeQuota` increments — confirm they fire after the work, not before.
3. For any new Stripe webhook handler that triggers async generation: confirm the generator's catch path writes `status='failed'` + sends recovery emails.
