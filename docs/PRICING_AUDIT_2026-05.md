# Pricing Audit — 2026-05 (Lever T1)

Single source of truth: **`shared/subscription-tiers.ts`**.
Live data: Stripe LIVE mode via `npx tsx scripts/audit-stripe-products.ts`.
Narrative: `replit.md` (current 2026 pivot section).

This file is the canonical reconciliation between those three. Update it
whenever a Stripe price is repointed, retired, or added.

## Confirmed source of truth

| Product            | Constant                                   | $   | Stripe env var                                  | Status |
|--------------------|--------------------------------------------|-----|-------------------------------------------------|--------|
| Pro monthly        | (subscriptionTiers `'pro'` 14900 cents)    | 149 | `STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID`        | active |
| Pro annual         | (subscriptionTiers `'pro'` 149000 cents)   | 1490| `STRIPE_MEMBERSHIP_PRO_ANNUAL_PRICE_ID`         | active |
| Broker/Elite mo    | (subscriptionTiers `'broker'` 29900 cents) | 299 | `STRIPE_MEMBERSHIP_BUSINESS_MONTHLY_PRICE_ID`   | active |
| Broker/Elite yr    | (subscriptionTiers `'broker'` 299000 cents)| 2990| `STRIPE_MEMBERSHIP_BUSINESS_ANNUAL_PRICE_ID`    | active |
| Acquisition Memo   | `ACQUISITION_MEMO_PRICE_DOLLARS`           | 129 | `STRIPE_ACQUISITION_MEMO_PRICE_ID`              | active |
| Lite Memo          | `LITE_MEMO_PRICE_DOLLARS`                  | 49  | `STRIPE_PRICE_LITE_MEMO`                        | active |
| SBA Lender Pack    | `SBA_LENDER_PACK_PRICE_DOLLARS`            | 179 | `STRIPE_SBA_LENDER_PACK_PRICE_ID`               | active |
| Buyer Bundle       | `BUYER_BUNDLE_PRICE_DOLLARS`               | 249 | (inline `price_data` in `routes/buyer-bundle`)  | active |
| Doctrine Academy   | `DOCTRINE_ACADEMY_PRICE_DOLLARS`           | 499 | `STRIPE_DOCTRINE_ACADEMY_PRICE_ID`              | active |
| Forensic Academy   | (hard-coded `FORENSIC_ACADEMY_PRICE`)      | 997 | (inline `price_data` in `routes/forensic-academy`) | separate product, not stale |

`replit.md` history note: Memo went **$249 → $99 → $129**. Current = **$129**.
The lone "$99" copy in `cross-sell-memo-after-sba.ts` was stale, fixed in the
prior session.

## Inactive Stripe IDs still referenced in code

`scripts/audit-stripe-products.ts` flags 13 INACTIVE prices and 3 INACTIVE
products. Triage:

### A. SHIPPED (this session)

1. **`STRIPE_PRICE_ACADEMY_BUNDLE`** ($997 inactive)
   - Read by `POST /api/academy/bundle/checkout` in
     `server/routes/academy.ts`. This endpoint IS live — called from
     `client/src/pages/academy.tsx` (Laundry Tech Academy bundle page,
     separate product from Doctrine Academy).
   - Fix: removed the env-var lookup entirely. Checkout now always uses
     the inline `price_data` path at the canonical $999 amount, so the
     bundle CTA continues to work without depending on a dead Stripe price.

2. **`STRIPE_LEGACY_PRO_MONTHLY_PRICE_ID` / `..._ANNUAL_PRICE_ID`** (unset)
   - Used by the `pro-legacy` tier in the membership checkout switch
     (`server/routes.ts` ~line 5677). Per `replit.md`, the legacy $79
     monthly / $799 annual Stripe prices stay ACTIVE for the
     `/pricing-grandfather` lock-in flow.
   - **Old behavior:** fell back to `STRIPE_MEMBERSHIP_PRO_*_PRICE_ID`,
     silently billing the new $149 — which defeats the grandfather promise.
   - Fix: removed the silent fallback. Checkout now returns **503** with
     `code: "LEGACY_PRICE_UNCONFIGURED"` and a support contact when the
     legacy env vars are missing.
   - **Action required (Replit Secrets):** set
     `STRIPE_LEGACY_PRO_MONTHLY_PRICE_ID` + `STRIPE_LEGACY_PRO_ANNUAL_PRICE_ID`
     to the active legacy price IDs (the $79/$799 prices kept alive in
     Stripe). Until then `/pricing-grandfather` checkout will 503 — which
     is the correct, loud failure mode.

3. **`STRIPE_ENTERPRISE_MONTHLY_PRICE_ID` / `..._ANNUAL_PRICE_ID`** ($49/$468 per-seat, INACTIVE)
   - Used by the `enterprise` tier (per-seat). The per-seat product was
     superseded by Broker/Elite at $299/mo flat.
   - The pricing page no longer has a self-serve enterprise CTA, but
     legacy/admin UIs can still construct a `tier=enterprise` checkout
     request. Without a guard those would hit a dead Stripe price.
   - Fix: checkout returns **409** with `code: "ENTERPRISE_CONTACT_SALES"`
     directing to `enterprise@washbizhub.com` or Broker/Elite self-serve.

4. **Doctrine Academy price drift** ($497 vs $499)
   - `server/routes/doctrine-academy.ts` hard-coded
     `DOCTRINE_PRICE_CENTS = 49700` ($497) while
     `shared/subscription-tiers.ts` declares
     `DOCTRINE_ACADEMY_PRICE_CENTS = 49900` ($499).
   - Fix: route now imports the constant from
     `@shared/subscription-tiers` so it can never drift again.

### B. KNOWN-DEAD, low blast radius (queue separately)

5. **`STRIPE_PRICE_PRO_MONTHLY/ANNUAL`, `STRIPE_PRICE_STARTER_*`,
   `STRIPE_PRICE_ENTERPRISE_*` + `STRIPE_PRODUCT_PRO/STARTER/ENTERPRISE`**
   - Read by `server/cleanbi-subscription-manager.ts`
     (`CLEANBI_PRICING_TIERS`). The constants there feed tier
     lookup/quota/display, not the main membership checkout.
   - Live consumers of `.stripePriceId`: `server/white-label-api.ts`,
     `server/lib/pricing-experiments.ts`, `server/index.ts:346` (a
     comparison only). The first two are white-label / experiment paths
     that pass a price ID through to Stripe — if they ever see one of
     these inactive IDs as the active tier, checkout fails.
   - Recommendation: a follow-up task should either (a) repoint these env
     vars at the new membership prices for white-label parity or
     (b) sunset the CLEANBI-specific tier system entirely if the unified
     `subscriptionTiers` map is now canonical.

6. **`STRIPE_PRICE_CLEANBI_QUICK/STANDARD/PRO/ENTERPRISE`** (inactive)
   - Only read in `server/routes/admin-control.ts` for an admin status
     panel display. No checkout impact. Cosmetic — the admin panel will
     show "INACTIVE" badges. Safe to leave for now.

### C. Hard-coded prices in copy — verified intentional

- `client/src/pages/forensic-academy.tsx` + `server/routes/forensic-academy.ts`
  → `ACADEMY_PRICE = 997`. **Forensic Investor Academy** is a separate,
  legitimate $997 product (distinct from Doctrine Academy at $499). Not
  stale.

## Operational checklist

- [x] Run `npx tsx scripts/audit-stripe-products.ts` — captured baseline.
- [x] Remove dead `STRIPE_PRICE_ACADEMY_BUNDLE` env-var lookup; Laundry
      Tech Academy bundle now uses inline $999 `price_data` and keeps
      working without the dead Stripe ID.
- [x] Hard-fail `pro-legacy` checkout when legacy env vars unset (no silent
      $149 charge).
- [x] Hard-fail `enterprise` self-serve checkout (409 contact-sales).
- [x] Fix Doctrine Academy $497 → $499 drift; import from
      `@shared/subscription-tiers`.
- [x] Document the active source-of-truth env-var map (this file).
- [ ] **Replit Secrets:** set `STRIPE_LEGACY_PRO_MONTHLY_PRICE_ID` +
      `STRIPE_LEGACY_PRO_ANNUAL_PRICE_ID` to the live legacy price IDs.
- [ ] Follow-up task: reconcile `cleanbi-subscription-manager.ts` tiers
      (repoint or sunset) so `white-label-api` + `pricing-experiments`
      can't hand a dead Stripe ID to checkout.
- [ ] Follow-up task: remove or repoint the 4 admin-display-only
      `STRIPE_PRICE_CLEANBI_*` env vars to clean the audit output.

## How to verify after a pricing change

1. Update the constant in `shared/subscription-tiers.ts`.
2. Update `replit.md` "2026 pricing pivot" line if the public number moves.
3. If a new Stripe price is created, add the env var + entry to the table
   above.
4. Run `npx tsx scripts/audit-stripe-products.ts` — should show 0 new
   issues besides the queued-but-unfixed items in section B.
5. Grep user-facing code for the **old** number to catch hard-coded copy:
   `rg -n '\$<old_price>\b' client/src server/email`.
