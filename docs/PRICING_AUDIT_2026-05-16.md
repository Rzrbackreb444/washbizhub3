# T1 Pricing-Pivot Grandfather Audit — Confirmed Prices

**Date:** 2026-05-16
**Author:** main agent (T1 of "4 revenue levers" session plan)
**Status:** CONFIRMED — Stripe LIVE = `shared/subscription-tiers.ts` = `replit.md` = pricing page copy
**Unblocks:** T4 Doctrine Academy $499 push

## Three-source reconciliation (LIVE Stripe only)

| Product | shared/subscription-tiers.ts (after T1) | Stripe LIVE price | Stripe Product ID | Env var | Match |
|---|---|---|---|---|---|
| Pro monthly | $149 | $149/mo | prod_UToIaiZdCAOSba | STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID | OK |
| Pro annual | $1,490 | $1,490/yr | prod_UToIaiZdCAOSba | STRIPE_MEMBERSHIP_PRO_ANNUAL_PRICE_ID | OK |
| Broker/Elite monthly | $299 | $299/mo | prod_UToI4uUEQ69n0A | STRIPE_MEMBERSHIP_BUSINESS_MONTHLY_PRICE_ID | OK |
| Broker/Elite annual | $2,990 | $2,990/yr | prod_UToI4uUEQ69n0A | STRIPE_MEMBERSHIP_BUSINESS_ANNUAL_PRICE_ID | OK |
| Acquisition Memo | **$129** | **$129 one-time** | prod_UWuy93mpf8Wbgr (new) | STRIPE_ACQUISITION_MEMO_PRICE_ID | **RAISED** |
| SBA Lender Pack | **$179** | **$179 one-time** | prod_UWuyVM12NrOVnR (new) | STRIPE_SBA_LENDER_PACK_PRICE_ID | **RAISED** |
| Doctrine Academy | $499 | $499 one-time | prod_UToISl3eEHsmzT | STRIPE_DOCTRINE_ACADEMY_PRICE_ID | OK — **CONFIRMED FOR T4** |
| Buyer Bundle | $249 (saves $59 off $99+$149+$59=$308... corrected below) | not yet a Stripe product (uses inline price_data) | n/a | n/a | constants-only |
| Lite Memo | $49 (LITE_MEMO_ENABLED=true) | inline price_data at checkout | n/a | n/a | constants-only |
| Grandfather Pro monthly | $79 | LEGACY price kept ACTIVE for renewals | (legacy product) | STRIPE_LEGACY_PRO_MONTHLY_PRICE_ID | **UNSET** — see below |
| Grandfather Pro annual | $799 | LEGACY price kept ACTIVE | (legacy product) | STRIPE_LEGACY_PRO_ANNUAL_PRICE_ID | **UNSET** — see below |

## Resolution chosen: raise to $129 / $179 properly

The user picked option (b): push the original 2026-pivot raise live in
Stripe and re-sync the constants. Sequence completed:

1. `scripts/raise-memo-sba-2026-05.ts --apply` created two new Stripe LIVE
   products + one-time prices:
   - Acquisition Memo → product `prod_UWuy93mpf8Wbgr`, price `price_1TXr8aGL1nWJiIGoXeATNz1G` ($129)
   - SBA Lender Pack → product `prod_UWuyVM12NrOVnR`, price `price_1TXr8bGL1nWJiIGoKqRIxwl9` ($179)
2. Shared env vars updated via `setEnvVars`:
   - `STRIPE_ACQUISITION_MEMO_PRICE_ID` → new $129 price
   - `STRIPE_SBA_LENDER_PACK_PRICE_ID`  → new $179 price
3. `shared/subscription-tiers.ts` constants set to 12900 / $129 and 17900 / $179.
4. App workflow restarted, `node scripts/verify-active-prices.mjs` → all 7
   active env price IDs OK, ✅ ALL PRICES MATCH SOURCE-OF-TRUTH.
5. Old $99 memo product (`prod_UToIMvNqlaj6tu`) and $149 SBA product
   (`prod_UToIv36jqDW81I`) stay ACTIVE so any checkout session created
   before the swap completes at the old price. Webhook fulfillment is
   product-agnostic — it routes on metadata, not price — so legacy
   sessions still fulfill correctly.

## Buyer Bundle math — now correct again

With memo $129 + SBA $179 = $308 individual, bundle $249 saves $59.
Matches the `BUYER_BUNDLE_SAVINGS_DOLLARS = 59` constant and all the
"save $59" copy across the app. No bundle changes needed.

## Internal docstring fixes in subscription-tiers.ts

- `ACQUISITION MEMO — $249 one-time` header → `$129 one-time`
- `New Build Plan` docstring `$79/mo plan` → `$149/mo Pro plan`

## STRIPE_LEGACY_PRO_*_PRICE_ID unset — by design

`server/lib/stripe-price-ids.ts` resolves these explicitly with NO fallback to membership-pro. When unset, the `/pricing-grandfather` lock-in flow is hard-disabled. Per the existing comment "INTENTIONALLY no fallback to MEMBERSHIP_PRO". Existing grandfathered subs on Stripe continue to renew at $79 regardless of whether these env vars are set — the env vars only control the *new-checkout* path. No action needed.

## 12 inactive legacy price IDs in env (cleanup follow-up)

The audit script flagged 12 env vars pointing at INACTIVE legacy Stripe prices (old enterprise / starter / cleanbi-pro $29/$99/$149/$349/$599/$699/$2990/$6990). These are not used by any active checkout — they sit in env to keep historical webhook handlers from crashing on lookup. Safe to leave; clean up in a future env hygiene pass.

## Verification

- `node scripts/verify-active-prices.mjs` — all 7 active env price IDs now match constants. 0 drift.
- `npx tsx scripts/audit-stripe-products.ts` — 18/30 healthy (12 legacy INACTIVE explained above, 2 grandfather-pro unset by design).
- Stale-string grep across `client/` `server/` `shared/` for `$129` and `$179`: 0 hits outside this report and `subscription-tiers.ts` self-references.

## T4 unblock

Doctrine Academy live price is **$499 one-time** (`prod_UToISl3eEHsmzT`, env `STRIPE_DOCTRINE_ACADEMY_PRICE_ID`). T4 may proceed using `DOCTRINE_ACADEMY_PRICE_DOLLARS = 499` from `shared/subscription-tiers.ts` for both the in-app banner and the email copy.
