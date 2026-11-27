---
name: Pricing literal sweep collisions
description: How to safely sweep hardcoded price literals across this codebase during a pricing pivot.
---

# Pricing literal sweeps (WashBizHub)

Pricing for membership/products lives in `shared/subscription-tiers.ts` (SoT), but
dozens of UI/email/SEO-meta surfaces still hardcode dollar literals. A pivot means
sweeping all of them. Two traps:

**1. Collision-prone tokens hide from an enumeration grep.**
The same dollar number means different products in different places. You CANNOT
blanket replace these — and if you build the file list by grepping the *old* number,
the collision spots get excluded and slip through:
- `$199` = new Pro/mo (sweep) BUT also Consultation old price (sweep→$399) AND
  CLEANBI-API credit pack / report credit pack (LEAVE). Bare `$199` Consultation
  CTAs (DealSnapshotPanel, CouncilCTABanner, platform-directory) were missed by the
  first pass for exactly this reason.
- `$49` = CLEANBI single report (sweep→$79) BUT also consultation add-on, listing
  Basic tier, API pack, Service-Guy Tech tier (LEAVE).
- `$149/mo` = old Pro (sweep→$199) BUT also advertising packages, SiteScore
  self-serve, Developer API "from", Service-Guy Fleet, equipment-repair Business
  tier (all LEAVE).
- `$299/mo` = old Broker (sweep→$399) BUT also marketplace Diamond listing tier,
  CLEANBI-API Pro (LEAVE).
- `$499` = old Academy (sweep→$999) BUT also OPL scoping, API Enterprise, Vendor
  Badge/mo, New-Build plan (LEAVE).

**How to apply:** after the bulk sweep, do a SECOND verification pass that greps each
collision token specifically and eyeballs every hit against product context. Don't
trust the file-enumeration grep to have caught Consultation `$199` / report `$49`.

**2. Server side has user-visible prices too.** Don't stop at `client/`. Stale prices
were also in `server/seo/meta-generator.ts` (search-result descriptions),
`server/routes/admin-blast.ts` (cohort email body, e.g. "$1,490 value"),
`server/routes/free-cleanbi-claim.ts` (paywall JSON messages). Always scan `server/`
for the membership/Academy/annual literals as part of the sweep.

**Verify by reading, not grep output** — the repo's security scanner garbles `$`
amounts in bash/rg stdout, so confirm exact values via the read/edit tools.
