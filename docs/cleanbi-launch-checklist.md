# CLEANBI Paid Launch Checklist

The paid gate (`CLEANBI_PAID_GATE_MODE`) intentionally defaults **off** in
production. Run through this checklist before setting it to `on`.

Automated checks live at **Admin → Conversion Funnel → CLEANBI Production
Launch Checklist** (`GET /api/admin/cleanbi-launch-checklist`). All items must
pass:

1. **CSP** — `script-src`/`frame-src` allow `js.stripe.com` (+ `hooks.stripe.com`),
   `connect-src` allows `api.stripe.com`. Source of truth:
   `buildContentSecurityPolicy()` in `server/security-middleware.ts`.
2. **Stripe metadata** — `STRIPE_SECRET_KEY` is an `sk_live` key in production
   and `STRIPE_WEBHOOK_SECRET` is set, so `buildStripeMetadata()` payloads
   (product, offerId, addressFingerprint, funnel) survive checkout → webhook.
3. **Refund alerts** — automatic refunds (`server/lib/cleanbi-refund.ts`)
   email the buyer via Resend and log `cleanbi_report_refund_issued`;
   ops alerts go to `ADMIN_ALERT_EMAIL` (default `info@washbizhub.com`).
4. **Offer pricing** — every active paid offer in `shared/cleanbi-offers.ts`
   has a positive `priceInCents` matching its `priceLabel`.

## Measurement before flipping the switch

- Funnel events (all offer-keyed, **no email/address** — SHA-256 address
  fingerprints only): `cleanbi_address_validated`, `cleanbi_paywall_viewed`,
  `cleanbi_report_checkout_started`, `cleanbi_report_unlocked`,
  `cleanbi_report_refund_issued`. Each carries `meta.gateMode`.
- Paid + refund counts on the dashboard are Stripe-authoritative
  (`report_purchases`), not event-derived.
- Run production in `shadow` mode first; the "Shadow vs paid — by gate mode"
  table on the funnel page compares shadow traffic with paid traffic once
  the gate is `on`.

## Launch steps

1. Verify the checklist above shows **All checks pass** in production.
2. Set `CLEANBI_PAID_GATE_MODE=shadow` in production; confirm
   `cleanbi_address_validated` events accrue with `gateMode: "shadow"`.
3. Set `CLEANBI_PAID_GATE_MODE=on`; watch Quick Look / Full Buyer Report
   purchases and the refund column for the first 48h.
4. Roll back by unsetting the variable (defaults to `off` in production).
