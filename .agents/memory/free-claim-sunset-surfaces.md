---
name: Free CLEANBI claim sunset — copy surfaces to keep in sync
description: The "marketing-vs-reality contract" after the free 17-factor PDF claim was sunset (May 2026).
---

# Free CLEANBI claim sunset contract

The free "claim your 1 lifetime CLEANBI 17-factor PDF (email required)" flow was sunset
May 2026 — `server/routes/free-cleanbi-claim.ts` now returns a 402 paywall, and its header
documents a marketing-vs-reality contract: every surface that advertises the free PDF must
stay in sync with what free users actually get now.

What free users actually get now: a **live CLEANBI demo on a showcase address** (full
17-factor PDF, no signup) + a few score-letter previews per month per device. They do NOT
get a free full report for their OWN address.

Surfaces that all repeat this promise and must move together (each one was missed at least
once across two passes):

- `shared/subscription-tiers.ts` — `free.highlights[0]`. Note `free.cleanbiReports` is still
  `1` as a quota field; leave the field (gating depends on it) but the DISPLAY must not say
  "1 lifetime."
- `client/src/pages/pricing.tsx` — both the `ALWAYS_FREE` highlight list AND the tier-card
  "CLEANBI Reports" metric (which derives `"1 lifetime"` from `cleanbiReports === 1`); the
  free tier is special-cased to show "Demo only" so the quota field can stay `1`.
- `server/subscription-emails.ts` — the downgrade/revert email and the free-welcome email
  (both HTML and plain-text bodies).
- `client/src/pages/cleanbi-explorer*` — the old free-claim bait button was removed.

**Dead, leave alone:** `server/welcome-drip.ts` is the POST-CLAIM drip; it only fires after
a claim, which can no longer happen, so its "your free 17-factor report / $49→$29 next one"
copy never reaches new users.

**Discoverability gotcha (same class as VALID_FIRST_SEGMENTS / PLATFORM_CATALOG):** new
products must be hand-added to `PLATFORM_CATALOG` in `client/src/components/GlobalSearch.tsx`
or they're unfindable in Cmd+K search — the WashBizHub Consultation ($399) page existed but
was absent from the catalog.
