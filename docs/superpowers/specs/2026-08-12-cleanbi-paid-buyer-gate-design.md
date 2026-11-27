# CLEANBI Paid Buyer-Intelligence Gate

**Date:** 2026-08-12  
**Status:** Approved design, pending spec review  
**Primary audience:** Serious first-time laundromat acquisition buyers evaluating a specific listing or location

## Summary

CLEANBI will move from a free custom-score funnel to a paid buyer-intelligence funnel. The free experience will remain useful for SEO and Facebook-group trust building through a fixed sample report, methodology content, and buyer education. A visitor's custom address will be validated and prepared for analysis, but the custom score, verdict, evidence, competitor detail, projections, and downloadable report will require a paid offer.

The first release will preserve the existing CLEANBI calculation, Stripe, report-purchase, fulfillment, and SSR systems. It will consolidate the offer definitions and add the measurement needed to decide whether the product should be expanded, repositioned again, or retired.

## Goals

1. Make CLEANBI's primary job explicit: help a buyer decide whether to pursue, investigate, reprice, or walk away from a laundromat opportunity before signing an LOI.
2. Stop giving away a complete custom analysis before a purchase.
3. Present one clear next purchase at each stage instead of a catalog of overlapping add-ons.
4. Make displayed prices, checkout prices, email prices, and SEO prices resolve from one canonical offer definition.
5. Reconcile the funnel from anonymous visit through checkout, payment, fulfillment, report use, refund, and repeat purchase.
6. Preserve existing report fulfillment and avoid replacing the hardened SSR metadata architecture.
7. Make the new experience safe to roll out through a feature flag and an admin fallback.

## Non-goals

- Rebuilding the CLEANBI scoring engine or changing its factor weights.
- Replacing `server/ssr-meta.ts` with the older Git version.
- Removing the existing credit system, Pro subscription, acquisition memo, or buyer bundle in the first release.
- Building a new CRM or warehouse.
- Adding a second address-analysis engine.
- Making a permanent decision to retire CLEANBI before the paid-gate data is available.
- Making founder-reviewed consulting the default fulfillment path.

## Canonical offer ladder

The new shared offer module will define the IDs, names, prices, currencies, fulfillment type, and visible feature lists used by the client, server, emails, and SSR metadata.

| Offer ID | Initial price | Purpose | Delivery |
|---|---:|---|---|
| `cleanbi_sample` | Free | Fixed showcase report for trust and SEO | Existing sample/demo surface |
| `cleanbi_quick_look` | $39 | Paid shortlist screening for one custom address. **Should I keep this on my shortlist?** | Web result, no full PDF |
| `cleanbi_full_report` | $79 | Full custom 17-factor buyer report. **Should I pursue this deal?** | Web result plus PDF |
| `acquisition_memo` | $129 | Deal-level underwriting and negotiation layer | Existing memo flow |
| `buyer_bundle` | $249 | Acquisition Memo plus SBA Lender Pack | Existing bundle flow |
| `pro` | $149/month | Repeat-use access for active buyers/operators | Existing subscription flow |

The $39 and $79 prices are launch prices for the paid-gate experiment, not a claim that they are permanently optimal. Every surface must read them from the same source. The existing $49, $99, and $199 CLEANBI credit-pack presentation will not appear in the first custom-address CTA. The underlying credit routes remain available to other products until a separate migration decision is made.

`cleanbi_full_report` will map to the existing CLEANBI report fulfillment path using a canonical report type such as `cleanbi_location` plus an explicit `offerId` in purchase context and Stripe metadata. `cleanbi_quick_look` will use the same analysis pipeline with a reduced paid result and no PDF generation.

## Explorer user flow

### Entry

The Explorer remains indexable and accepts:

- A typed U.S. address.
- A supported listing URL where the existing listing analyzer can extract an address.

The page will use buyer language:

> Before you sign an LOI, see whether this location deserves a closer look.

The form will not promise a free custom score or a free custom report.

At the top of the buyer experience, show the 10-word outcome summary:

> **Know the truth about any laundromat location before you buy.**

Follow it with a short origin statement:

> **Most first-time laundromat buyers lose money because they misjudge the location.**

The section may include a text-only trust row:

> **Used by first-time buyers, brokers, and operators.**

The trust row must not imply a paid-customer count or use unverifiable logos.

### Pre-purchase state

After address validation, the visitor sees:

- The normalized address.
- Whether the location has enough data for analysis.
- What the selected buyer report will answer.
- A fixed sample-report link.
- One primary paid CTA and one secondary paid CTA.

The pre-purchase response must not expose the custom score, custom grade, named competitors, revenue projection, detailed demographics, or other report evidence. It may expose non-analytical validation failures such as an invalid address or unavailable data source.

### Paid offer state

The first offer card will be the recommended Full Buyer Report at $79. The Quick Look at $39 will be a secondary option for buyers screening several addresses.

The paywall visual hierarchy will follow this order:

1. Outcome summary.
2. Origin statement.
3. Text trust row.
4. Full Buyer Report card, visually primary.
5. Quick Look card, visually secondary.
6. Micro-FAQ.
7. Guarantee beside the primary CTA.

Use a restrained spacing rhythm of approximately 24px between major groups, 16px within a group, and 12px between labels and supporting details. The hierarchy must remain clear on mobile, with the Full Buyer Report CTA visible before the FAQ and the guarantee adjacent to it. Avoid large auto-opening overlays, equal-weight cards, or dense grids that make the offers feel like a catalog.

The paywall will show:

- A buyer-psychology headline: **“Avoid a bad deal before you sign an LOI.”**
- Supporting copy: **“See hidden risks that aren’t visible in the listing. Know whether this location is worth negotiating.”**
- A one-line distinction under each offer:
  - **Quick Look:** “Should I keep this on my shortlist?”
  - **Full Buyer Report:** “Should I pursue this deal?”
- A concise buyer outcome statement.
- The report sections and evidence types.
- Delivery timing and format.
- Refund policy link.
- A sample report link.
- One CTA per offer.

Include a compact FAQ below the offers:

- **How accurate is the report?** Explain that CLEANBI is directional decision support, identify the strongest data sources and confidence limitations, and recommend on-site and financial verification before an LOI.
- **What data sources do you use?** Name the relevant Census, BLS, competitor, traffic, walkability, and proprietary laundromat benchmark sources without overstating coverage.
- **What happens if the listing changes?** Explain that the purchased report reflects the address and data available at the time of analysis; a materially different address or deal requires a new analysis.

The guarantee must be visible beside the primary CTA:

> **If CLEANBI cannot analyze your address because the location is unsupported or the required data is unavailable, you’ll be refunded automatically.**

This is an analysis-availability guarantee, not a promise that every buyer will receive a favorable score. The checkout and fulfillment system must identify an unanalyzable address before marking the report delivered, and must issue or queue the refund without requiring the buyer to contact support.

The following will not appear in the first custom-address conversion moment:

- Automatic purchase modals.
- Four separate diligence add-ons.
- Multiple credit-pack cards.
- Pro as the dominant CTA.
- Unrelated calculators or cross-sells.

### Post-purchase state

The existing access-token and report fulfillment flow remains the source of truth. After payment:

- The buyer returns to the Explorer success state.
- The report access token is verified server-side.
- Quick Look renders the paid screening result.
- Full Buyer Report renders the full report and initiates existing PDF generation/polling.
- The buyer sees one next action: upgrade the same address to the Acquisition Memo or continue to a second address.
- Delivery failures show a recoverable status and support path; they must not silently consume the buyer's opportunity.

## Shared offer architecture

Create the shared module `shared/cleanbi-offers.ts`, containing:

- `CLEANBI_OFFERS`.
- Strongly typed offer IDs.
- Price in cents and display dollars.
- Report type and fulfillment mode.
- Feature lists and buyer-facing copy.
- Whether an offer is visible in the Explorer, pricing page, email, or SSR metadata.
- A helper that rejects unknown or inactive offer IDs.

The server must derive Stripe `unit_amount`, product name, metadata, and fulfillment behavior from this module. The client may render the same definition but may not be trusted for price or fulfillment.

The legacy credit-pack UI constants in `AnalysisPaywall.tsx` must not remain a second source of truth for the primary CLEANBI offer. If the credit system continues to surface its packs elsewhere, those packs must be labeled as credits and must not be described as the same product as the Full Buyer Report.

## Purchase and fulfillment data flow

1. Explorer creates a browser session ID and preserves the existing client ID and UTM attribution.
2. Explorer sends the selected `offerId`, normalized address, client ID, session ID, UTM data, referrer, and optional authenticated user ID to the server.
3. The server validates the offer ID against `CLEANBI_OFFERS`.
4. The server creates a Stripe Checkout Session with server-derived amount and product information.
5. Stripe metadata includes:
   - `product`
   - `offerId`
   - `reportType`
   - `funnel`
   - `userId` when authenticated
   - `clientId`
   - `sessionId`
   - UTM fields
   - A bounded address fingerprint or purchase-row reference, never a raw address in analytics metadata
6. The server inserts or updates the existing `report_purchases` row using the current idempotent session key.
7. Stripe webhook and the existing reconciliation/healing path mark the purchase complete.
8. The current fulfillment helper creates or updates access and triggers the existing report delivery pipeline.
9. Analytics records the checkout and payment lifecycle, but Stripe-authoritative tables remain the revenue count source.

No raw email address or full street address may be written to `analytics_events.meta`. Existing purchase/report tables remain allowed to store the data needed for fulfillment.

## Analytics contract

Add a small typed event catalog and use it from the Explorer, paywall, checkout routes, webhook, and report-success state.

Required events:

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

Each event may include:

- `offerId`
- `funnel`
- `source`
- `medium`
- `campaign`
- `page`
- `sessionId`
- `clientId`
- `userId` when available
- `stripeSessionId` for server-side revenue events
- `reportPurchaseId` when available
- `errorCode` for failures

Client tracking remains fire-and-forget so analytics cannot break a purchase, but failures must be visible through structured server logs. Server checkout and webhook events must use the existing `logCheckoutSessionCreated` and `logPurchaseCompleted` helpers or a typed extension of them.

The admin funnel endpoint will add CLEANBI-specific output for 7, 30, and 90-day windows:

- Unique analysis sessions.
- Paywall impressions.
- Offer selections by offer ID.
- Checkout sessions by offer ID.
- Completed paid purchases from `report_purchases`.
- Checkout-to-paid rate.
- Report delivery rate.
- Refund rate.
- Repeat-purchase rate.
- Revenue by offer.

Counts must not use `purchase_completed` analytics events as the authoritative paid count.

## SEO and metadata

Update the CLEANBI Explorer metadata in both the client SEO component and `server/ssr-meta.ts` to match the paid-buyer positioning:

- Title focused on laundromat location analysis before buying.
- Description focused on evidence, risk, and buyer decisions.
- Explicit keyword targets: **“laundromat location analysis,” “laundromat due diligence,” and “before you buy a laundromat.”**
- Offer schema for the paid Full Buyer Report and Quick Look.
- FAQ answers that distinguish the free fixed sample from paid custom analysis.
- No claims that any custom U.S. address receives a free full score.

Keep the following indexable:

- Explorer landing page.
- Methodology page.
- Fixed sample report.
- Buyer due-diligence content.
- Acquisition/location-analysis guides.

Fix the startup import contract by restoring or relocating `runStartupSEOAudit` so `server/index.ts` no longer logs a runtime TypeError. The public app must continue to use the existing hardened SSR metadata generator.

Verify the CSP allows production analytics collection, including the endpoint actually used by the installed Google Analytics script, without weakening unrelated security directives.

## Rollout

Add a server-resolved feature flag with these states:

- `off`: current behavior.
- `shadow`: new offer/analytics decisions are calculated and logged, but the current UI remains.
- `on`: paid buyer-gate UI and paid custom-address behavior are active.

The default in development may be `on` for testing. Production must default to `off` until validation passes, then be enabled deliberately through the existing environment configuration path.

The existing admin diagnostics surface must expose the active mode, and the documented environment configuration path must be the only production switch. A support/admin fallback must be able to verify a purchase or grant report access without bypassing Stripe records.

## Error handling

- Invalid address: show a specific correction message and do not create a checkout.
- Unsupported listing URL: retain the existing listing-analyzer error and offer manual address entry.
- Payment service unavailable: show a retryable message; do not record a successful checkout.
- Address cannot be analyzed after payment: preserve the purchase record, mark the analysis unavailable, automatically refund the charge, and show the buyer the refund status.
- Duplicate CTA click: client guard plus Stripe idempotency key.
- Checkout created but webhook delayed: success page polls existing verification/reconciliation path.
- Payment succeeds but report generation fails: preserve purchase/access, show processing or retry status, and send an operational alert.
- Refund: revoke or expire the paid access according to the existing one-time-purchase policy and record the refund event.
- Analytics failure: log the failure without changing the user-facing purchase result.
- Unknown offer ID: return a safe 400 and never trust client-supplied price.

## Testing and acceptance criteria

### Unit and static checks

- Shared offer IDs have one price per environment.
- All checkout routes reject unknown/inactive offer IDs.
- No primary CLEANBI CTA contains a hardcoded price outside the shared offer module.
- SSR, email, pricing, and Explorer copy reference the canonical offer definitions.
- Analytics event payloads reject raw email and raw street address fields.

### API/integration checks

- Address validation does not return custom score data before payment.
- Quick Look checkout uses the Quick Look price and metadata.
- Full Buyer Report checkout uses the Full Report price and metadata.
- Stripe session metadata contains attribution identifiers.
- Webhook completion creates exactly one purchase/access record under retries.
- Delayed webhook recovery still unlocks the report.
- Report generation failure does not erase access or mark the purchase unpaid.
- Refund handling records the event and applies existing access-revocation behavior.
- An unsupported or data-unavailable paid address automatically creates a refund and records the guarantee outcome.

### Browser checks

- Homepage, Explorer, Pricing, fixed sample, and acquisition memo demo show consistent positioning.
- Explorer has one dominant CTA in each state.
- No automatic checkout modal opens on initial analysis.
- Mobile layout has no horizontal overflow and keeps the primary CTA reachable.
- Authenticated users with an existing entitlement can access the report without a second charge.

### Production-like validation

- `npm run build` passes.
- Start application workflow boots without `runStartupSEOAudit` errors.
- Core routes return correct HTML, canonical, robots, and JSON-LD responses.
- Admin funnel stats return CLEANBI offer rows without exposing PII.
- A Stripe test-mode checkout round trip is verified if test credentials/configuration are available.

## Success criteria for the first decision

The first release is successful when:

1. A Facebook-group visitor can understand the buyer outcome in under one screen.
2. A custom address no longer receives the complete analysis for free.
3. The visitor can buy one clearly explained report without comparing a product catalog.
4. A successful purchase is joined to its source/session and report delivery.
5. The team can see where visitors stop in the funnel.
6. All public prices and promises match the charged amount.
7. The app and SEO startup checks are clean.
8. An address that cannot be analyzed never becomes a paid, undelivered report.

The data from this release—not assumptions about free versus paid users—will determine the next pricing and product decision.

## Deliberately deferred follow-on products

These ideas are valid but are not part of the paid-gate launch:

- **30-second explainer video:** Add after the first funnel data identifies the biggest trust or comprehension drop-off. The video should explain the buyer decision, not merely demonstrate the interface.
- **Portfolio Mode:** A future Pro evolution for repeat buyers that adds multi-address comparison, deal tracking, and portfolio scoring. It should be designed after repeat-purchase behavior proves that buyers are managing several opportunities.
- **Address History:** A future repeat-purchase surface showing prior analyses, score changes, data-refresh dates, and saved reports for an address. It should be designed only after buyers demonstrate a need to revisit locations over time and the data-refresh policy is defined.