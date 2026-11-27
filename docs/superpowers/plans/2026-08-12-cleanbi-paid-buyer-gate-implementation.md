# CLEANBI Paid Buyer-Intelligence Gate — Implementation Plan

**Source specification:** `docs/superpowers/specs/2026-08-12-cleanbi-paid-buyer-gate-design.md`

**Status:** Approved for implementation

**Scope:** Replace the free custom-score funnel with a feature-flagged paid buyer gate while preserving the existing CLEANBI scoring engine, Stripe reconciliation, report access tokens, PDF fulfillment, and hardened SSR metadata architecture.

## Current implementation findings

The current implementation has four material conflicts with the approved design:

1. `server/cleanbi-explorer-routes.ts:858-1225` performs the full geocode/enrichment/score/competitor/heatmap flow and returns score data from `POST /api/cleanbi-explorer/analyze`. Anonymous users receive headline metrics and a grade, so a client-side blur cannot enforce a paid gate.
2. `client/src/components/AnalysisPaywall.tsx:44-80,205-437` is an overlay around already-rendered analysis data and still presents legacy `$49/$99/$199` credit packs, an Acquisition Memo-first hierarchy, Pro as a major CTA, and an unverifiable `35,000+` claim.
3. `client/src/components/CleanbiUpsellPanel.tsx:21-236` is a post-analysis catalog of four add-ons, rescue packs, bundles, and Pro. That catalog conflicts with the launch requirement for one next action.
4. Pricing is fragmented. `server/report-purchase-routes.ts:242-313` owns one report catalog, `shared/subscription-tiers.ts:275-294` contains a separate Quick Look price, and client components, emails, and SSR metadata contain stale promises and literals.

Additional safety findings:

- `server/report-purchase-routes.ts:479-610` trusts the client-supplied report type for checkout selection and writes raw email/address values into existing checkout analytics metadata.
- `server/lib/analytics-events.ts:62-118` accepts free-form events and includes raw email in `purchase_completed` metadata.
- `server/routes/funnel-stats.ts:57-101,123-212` mixes `paid` and `completed` report-purchase status conventions and currently does not provide the CLEANBI offer-level funnel required by the spec.
- `server/fulfillment/report-purchase.ts:33-119` is idempotent and must remain the shared healing path, but it currently assumes a single report shape and does not distinguish Quick Look from Full Buyer Report.
- `server/index.ts:1390-1416` dispatches report webhooks through metadata and currently logs raw address activity details; the missing `runStartupSEOAudit` export must be repaired without replacing `server/ssr-meta.ts`.
- There is no test runner script in `package.json`; existing verification is primarily through `tsx` scripts, `npm run check`, and `npm run build`.

## Design constraints to preserve

- Do not restore or replace the older SSR metadata generator.
- Do not change the CLEANBI calculation weights or scoring engine.
- Do not remove the legacy credit system, Pro subscription, Acquisition Memo, or Buyer Bundle in this release.
- Server code is the source of truth for offer identity, price, Stripe metadata, entitlement, and fulfillment.
- The `off` flag must preserve current production behavior while rollout is prepared.
- The `shadow` flag may calculate and log new decisions but must not change the user-facing response.
- The `on` flag must not return custom score, grade, competitors, projections, or evidence before payment.
- Analytics must never block checkout, fulfillment, or report access.
- Analytics metadata must not contain raw email addresses or full street addresses.
- Existing Stripe webhook, reconciliation, claim-nonce, and access-token safeguards must remain idempotent.

## Implementation sequence

### 1. Establish the canonical offer and entitlement contract

**Add:** `shared/cleanbi-offers.ts`

Define:

- Strongly typed IDs: `cleanbi_sample`, `cleanbi_quick_look`, `cleanbi_full_report`, `acquisition_memo`, `buyer_bundle`, and `pro`.
- Price in cents, display price, currency, product name, description, visible features, fulfillment mode, report type, and surface visibility.
- Quick Look copy: “Should I keep this on my shortlist?”
- Full Buyer Report copy: “Should I pursue this deal?”
- Helpers that return only active offers and reject unknown/inactive IDs.
- A server-safe helper that derives the Stripe amount and fulfillment mode from the offer ID.

Refactor:

- `server/report-purchase-routes.ts:242-313` so the CLEANBI primary offers are derived from the shared module.
- `client/src/components/AnalysisPaywall.tsx` so primary offer labels and prices are rendered from the shared module rather than `CREDIT_PACKS`.
- `client/src/pages/pricing.tsx`, `client/src/pages/home.tsx`, and `shared/subscription-tiers.ts` so public CLEANBI prices and promises resolve from the same source.
- `server/email/cleanbi-score-copy.ts` and the relevant `server/welcome-drip.ts` messages so stale `$49` free-score language is removed from the new buyer-gate journey.

Keep legacy credit packs available only where they are still required by other products. Label them as credits, not as the Full Buyer Report.

### 2. Audit purchase status and persistence before changing fulfillment

**Inspect and update only as required:**

- `shared/schema.ts` report-purchase and analytics-event definitions.
- Existing migrations and indexes for `report_purchases`.
- `server/report-purchase-routes.ts` pending/completed access paths.
- `server/fulfillment/report-purchase.ts`.
- `server/index.ts` webhook dispatch.

Use the existing `reportContext` JSONB when it can safely carry `offerId`, fulfillment mode, address fingerprint, and attribution. Add a migration only if an indexed or durable field is required and the JSON context is insufficient.

Define one internal status interpretation for reporting:

- `pending`: Checkout created but payment is not confirmed.
- `completed`/legacy `paid`: Stripe payment confirmed and entitlement exists.
- `refunded` or the existing refund state: payment reversed and one-time access policy applied.

Do not rewrite historical rows solely to normalize naming. Make authoritative funnel queries handle existing `paid` and `completed` values consistently, excluding refunded rows.

Define entitlement semantics before UI work:

- `cleanbi_quick_look` unlocks the reduced web screening result only.
- `cleanbi_full_report` unlocks the full web report and existing PDF path.
- Acquisition Memo and Buyer Bundle continue to use their existing fulfillment paths.
- Pro/admin entitlements continue to avoid a second charge.
- Quick Look must not satisfy a Full Buyer Report access check.

### 3. Add the server-resolved paid-gate feature flag

**Add:** a small server-owned CLEANBI gate config/helper, preferably under `server/lib/cleanbi-gate.ts` or the existing feature/config module after locating the project convention.

Support:

- `off`: current behavior and current response shape.
- `shadow`: compute validation/gate decisions and typed analytics, but return the current behavior to the client.
- `on`: return validation-only data before payment and paid result data only after an entitlement check.

Rules:

- Production defaults to `off`.
- Development may default to `on` for testing.
- Unknown values fail closed to `off`.
- Expose the active mode through the existing admin diagnostics surface.
- Production changes use the existing environment configuration path.

Add a support/admin fallback that verifies a purchase or grants report access through the existing purchase/access records without inventing a successful Stripe payment.

### 4. Separate validation from analysis generation on the Explorer API

**Primary server file:** `server/cleanbi-explorer-routes.ts:858-1225`

Preserve the existing full calculation as the paid analysis path, but introduce a validation-only branch for the `on` mode:

1. Validate the address and listing-derived address.
2. Normalize the address and compute a bounded address fingerprint.
3. Confirm whether required data sources are available.
4. Return only normalized address, availability, non-analytical errors, a purchase/reference identifier, and the available offer definitions.
5. Do not return score, grade, competitors, projections, demographics, deep intelligence, property data, heatmaps, or detailed evidence.

Do not burn the existing free `score_letter` quota for validation-only requests. Preserve current quota and response behavior under `off`. Under `shadow`, calculate the new validation decision and log it while keeping the old response.

For a paid entitlement, route the request through the existing full analysis calculation and return the correct result shape for the offer:

- Quick Look: reduced paid screening result, no PDF generation.
- Full Buyer Report: full analysis and existing PDF generation/polling.

The server must derive entitlement from a verified access token, authenticated subscription/admin state, or the existing purchase record—not from a client boolean.

### 5. Rebuild the Explorer paywall around the approved buyer hierarchy

**Primary client files:**

- `client/src/pages/cleanbi-explorer.tsx:826-1115` and its analysis/result render sections.
- `client/src/components/AnalysisPaywall.tsx`.
- `client/src/components/CleanbiUpsellPanel.tsx`.

Change the Explorer state model so a pre-purchase visitor has a validation result but no hidden full analysis object to blur. Preserve address, listing URL, normalized address, availability, session ID, UTM attribution, and post-purchase access-token state.

Implement the visual order from the spec:

1. “Know the truth about any laundromat location before you buy.”
2. “Most first-time laundromat buyers lose money because they misjudge the location.”
3. “Used by first-time buyers, brokers, and operators.”
4. Full Buyer Report card as the visually primary offer.
5. Quick Look card as the visually secondary offer.
6. Three-question micro-FAQ.
7. Automatic analysis-availability guarantee beside the primary CTA.

Use the 24px / 16px / 12px rhythm and keep the primary CTA visible before the FAQ on mobile. Keep the fixed sample report link available.

Offer card behavior:

- Full Buyer Report: `$79`, “Should I pursue this deal?”, web result plus PDF.
- Quick Look: `$39`, “Should I keep this on my shortlist?”, reduced web result without PDF.
- One CTA per offer.
- No automatic purchase modal.
- No credit-pack grid at the first custom-address conversion moment.
- No Pro-dominant CTA.
- No unrelated calculators or cross-sells.

Replace the current blur-only access model. If a compatibility layer remains for other tools using `AnalysisPaywall`, make the CLEANBI gate path explicit and do not regress those other tools.

Repurpose or suppress `CleanbiUpsellPanel` in the first release. After purchase, show only one next action at a time: upgrade the same address to Acquisition Memo or continue to a second address. Do not display the four-add-on catalog in the initial custom-address journey.

Remove the current automatic post-purchase 3-pack enrollment/toast from the primary path unless it is replaced by an explicit, secondary offer state after the report is delivered.

### 6. Make checkout server-authoritative and attribution-safe

**Primary server files:**

- `server/report-purchase-routes.ts:479-610,654-735`.
- `server/lib/stripe-metadata.ts`.
- `server/cleanbi-explorer-routes.ts` if a dedicated validation/reference endpoint is needed.

Accept a canonical `offerId` from the client, then:

1. Validate it against the shared offer module.
2. Reject unknown/inactive IDs with a safe 400.
3. Resolve the Stripe price, product name, description, report type, and fulfillment mode server-side.
4. Preserve the existing claim nonce, same-browser session binding, Stripe customer reuse, and idempotency behavior.
5. Include Stripe metadata for `product`, `offerId`, `reportType`, `funnel`, `userId` when available, `clientId`, `sessionId`, UTM fields, and a bounded address fingerprint or purchase-row reference.
6. Keep raw address/email only in the existing fulfillment-necessary purchase/report records, never in `analytics_events.meta`.
7. Store offer context in the pending `report_purchases` record so webhook/reconciliation can recover without trusting a client price.

Update checkout telemetry to include offer ID, amount, funnel, session, and report-purchase reference without raw PII. Add checkout failure and expiry handling while keeping payment failures retryable and non-successful.

Ensure an existing Pro/admin entitlement returns an explicit no-second-charge response rather than silently creating a checkout.

### 7. Preserve and extend fulfillment, access, and refund safety

**Primary server files:**

- `server/fulfillment/report-purchase.ts:33-119`.
- `server/report-purchase-routes.ts` webhook/verify/access routes.
- `server/index.ts:1390-1416`.
- Existing CLEANBI PDF generation/status route and report-success flow.

Extend the shared fulfillment helper with offer-aware context while preserving its `ON CONFLICT DO NOTHING` and conditional status update behavior.

Full Buyer Report:

- Continue creating/updating one authoritative purchase/access record.
- Continue using the existing report access token.
- Continue triggering existing PDF generation/polling.
- Preserve access if PDF generation fails; show processing/retry state and emit an operational alert.

Quick Look:

- Unlock a reduced report result once payment is verified.
- Do not enqueue PDF generation.
- Do not grant Full Buyer Report entitlement.
- Return a clear next action to upgrade the same address or analyze another address.

Unanalyzable address guarantee:

- If required data is unavailable or the location is unsupported after payment, preserve the purchase audit row, mark the analysis unavailable, and issue a Stripe refund exactly once.
- Make the refund operation idempotent using the Stripe payment/session identifier and an existing or new refund marker.
- Record the guarantee outcome and show refund status to the buyer without requiring support contact.
- Do not mark the report delivered or leave a paid, undelivered entitlement.

Delayed webhook and success-page verification must continue to use the existing reconciliation/healing path. Replayed webhook events must not duplicate access, email, PDF jobs, or refunds.

### 8. Add typed CLEANBI analytics and repair funnel reporting

**Add or extend:** a shared typed CLEANBI event catalog, likely `shared/cleanbi-analytics.ts`, plus `server/lib/analytics-events.ts`.

Implement the spec events:

- `cleanbi_analysis_started`
- `cleanbi_address_validated`
- `cleanbi_paywall_viewed`
- `cleanbi_offer_viewed`
- `cleanbi_offer_selected`
- `cleanbi_checkout_created`
- `cleanbi_checkout_failed`
- `cleanbi_checkout_expired`
- `cleanbi_purchase_completed`
- `cleanbi_report_delivered`
- `cleanbi_report_opened`
- `cleanbi_report_downloaded`
- `cleanbi_refunded`
- `cleanbi_repeat_purchase`
- `cleanbi_subscription_started`
- `cleanbi_subscription_renewed`
- `cleanbi_subscription_canceled`

Use a typed payload with allowlisted keys:

- `offerId`, funnel/source/medium/campaign, page, session ID, client ID, authenticated user ID, Stripe session ID, report-purchase ID, and error code.

Reject or scrub raw email, full street address, and other PII before insertion. Keep fire-and-forget behavior, but log structured server-side failures so silent analytics loss is visible.

Instrument:

- Explorer entry, validation, offer view, CTA selection, access/result view, opening, and download.
- Checkout creation/failure/expiry.
- Webhook completion, delivery, refund, repeat purchase, and subscription lifecycle.
- `client/src/hooks/useTrackEvent.ts` so forwarding failures are observable rather than silently discarded.

Extend `server/routes/funnel-stats.ts:123-236` and the admin funnel page to return CLEANBI-specific 7/30/90-day sections:

- Unique analysis sessions.
- Paywall impressions.
- Offer views/selections.
- Checkout sessions by offer.
- Completed paid purchases from `report_purchases`.
- Checkout-to-paid, delivery, refund, repeat-purchase, and revenue rates by offer.

Use Stripe-authoritative `report_purchases` rows for paid counts, handling both existing `paid` and `completed` statuses and excluding refunded records. Never use `purchase_completed` analytics rows as the paid-count source.

### 9. Reconcile public copy, pricing, SSR, and startup health

Update:

- `client/src/pages/home.tsx`.
- `client/src/pages/pricing.tsx`.
- `shared/subscription-tiers.ts`.
- CLEANBI email templates, including stale free-score and `$49` promises in `server/welcome-drip.ts`.
- The CLEANBI client SEO component.
- `server/ssr-meta.ts` CLEANBI route metadata and structured data.

The public positioning must include:

- “laundromat location analysis”
- “laundromat due diligence”
- “before you buy a laundromat”
- Paid custom analysis versus the free fixed sample.

Remove false promises that any custom U.S. address receives a free full score. Keep methodology, fixed sample, buyer education, and acquisition/location-analysis pages indexable.

Repair `runStartupSEOAudit` by restoring or relocating the function/export to its actual owner and updating `server/index.ts` without replacing the hardened SSR metadata architecture. Verify the application starts cleanly, not just that TypeScript can resolve the import.

Audit the active CSP writer(s) and the installed Google Analytics script’s actual collection endpoint. Add only the required production analytics origin to `connect-src`; do not weaken unrelated directives. Confirm which middleware definition wins at runtime.

### 10. Add focused automated checks and execute acceptance validation

Because `package.json` currently exposes `dev`, `build`, `start`, `check`, and `db:push` but no test runner, use the project’s existing `tsx` script convention for deterministic checks. Add a focused CLEANBI verification script only if it can exercise pure offer/metadata/status functions without requiring production secrets. Do not add a broad test framework solely for this feature.

Cover:

#### Offer and server-authority checks

- Every active primary offer has exactly one price.
- Unknown/inactive offer IDs are rejected.
- Client primary CTA copy does not contain a second hardcoded price source.
- Stripe unit amount and metadata derive from the server offer definition.
- Analytics payloads reject raw email and raw street address.

#### Gate and API checks

- Validation-only responses contain no score, grade, competitors, projections, demographics, or detailed evidence.
- `off` preserves current behavior.
- `shadow` logs the new decision but preserves the current response.
- `on` blocks custom analysis until entitlement is verified.
- Quick Look and Full Buyer Report have distinct entitlement and fulfillment modes.
- Pro/admin entitlements avoid a second charge.

#### Fulfillment and refund checks

- Webhook and verify retries produce exactly one purchase/access record.
- Delayed webhook recovery unlocks the report.
- Full-report PDF failures preserve paid access and surface retry/support state.
- Quick Look never starts PDF generation.
- Unanalyzable paid addresses refund exactly once and are not marked delivered.
- Refund/replay paths do not duplicate email, access, PDF jobs, or analytics.

#### Browser and production-like checks

- Homepage, Explorer, Pricing, fixed sample, and Acquisition Memo demo use consistent paid-buyer positioning.
- Explorer has one dominant CTA per state and no initial auto-opening checkout modal.
- Mobile paywall preserves the 24/16/12 hierarchy without horizontal overflow.
- Authenticated users with an entitlement access the correct result without a second charge.
- `npm run check` passes.
- `npm run build` passes.
- The Start application workflow boots without the `runStartupSEOAudit` runtime error.
- Core SEO routes return correct HTML, canonical, robots, and JSON-LD.
- Admin funnel output has offer-level CLEANBI rows and no PII.
- Stripe test-mode checkout round trip is verified when test configuration is available.

## Safe delivery checkpoints

1. Canonical offers, status/entitlement contract, and feature-flag helper compile without changing production behavior.
2. Validation-only API and Explorer UI work in development with the flag on and remain unchanged with the flag off.
3. Checkout, webhook, reconciliation, access-token, Quick Look, Full Report, and refund paths pass idempotency checks.
4. Analytics and admin reporting reconcile against Stripe-authoritative purchase rows.
5. Public copy/SEO/CSP/startup fixes pass build and workflow boot checks.
6. Capture a final app preview of the Explorer paywall and mobile layout before presenting the completed feature.

## Files expected to change

### New

- `shared/cleanbi-offers.ts`
- Typed gate/analytics helper files only where existing conventions do not provide an appropriate home.
- A focused CLEANBI verification script only if the repository’s existing script pattern can support it.

### Existing

- `server/cleanbi-explorer-routes.ts`
- `server/report-purchase-routes.ts`
- `server/fulfillment/report-purchase.ts`
- `server/index.ts`
- `server/lib/analytics-events.ts`
- `server/routes/funnel-stats.ts`
- Active CSP middleware file(s)
- `server/ssr-meta.ts`
- `client/src/pages/cleanbi-explorer.tsx`
- `client/src/components/AnalysisPaywall.tsx`
- `client/src/components/CleanbiUpsellPanel.tsx`
- `client/src/hooks/useTrackEvent.ts`
- `client/src/pages/home.tsx`
- `client/src/pages/pricing.tsx`
- `shared/subscription-tiers.ts`
- Relevant CLEANBI email templates
- Admin funnel UI and schema/migrations only if the status/context audit proves they are necessary

## Implementation risks to revisit during coding

- The current endpoint does expensive analysis before the paywall. Avoid duplicating that work in validation-only mode.
- Existing access checks use normalized addresses and report types. Do not let a Quick Look purchase accidentally unlock the Full Buyer Report.
- Existing Stripe metadata is used by webhook fulfillment. Change metadata shape compatibly or update every consumer together.
- Existing analytics helpers are intentionally non-blocking. Preserve that behavior while making failures visible.
- Do not blanket-replace numeric price literals: different WashBizHub products reuse the same dollar amounts.
- Do not fix the startup import by restoring the older SSR implementation.
- The failed application workflow must be restarted after code changes and diagnosed from workflow/browser logs before final validation.