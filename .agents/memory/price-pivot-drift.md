---
name: Price-pivot drift (hardcoded prices outside the SoT)
description: Where stale prices hide when a tier price changes, and why you can't trust a blanket $-literal sweep.
---

# Price-pivot drift

`shared/subscription-tiers.ts` is the documented single source of truth for prices,
but a LOT of customer-facing copy hardcodes the dollar figure independently and does
NOT import the constant. When a tier price changes (e.g. Pro $149→$199, SBA $149→$179),
the SoT constant gets updated but these surfaces silently keep the old number:

- `server/ssr-meta.ts` — biggest offender: dozens of prices baked into JSON-LD schema,
  FAQ answers, OG titles/descriptions. These feed Google / social / AI answer engines,
  so a buyer sees the old price in search then hits the new price at checkout.
- Email templates — `server/subscription-emails.ts`, `server/cleanbi-reengagement.ts`,
  `server/deal-digest.ts`, and other drip/blast senders embed the price in HTML + plain-text.
- Landing/UI price cards — e.g. `acquisition-memo-landing.tsx`, `cleanbi-map.tsx` Pro upsell.

**Why:** the SSR-meta + email layer was written with literal strings, never wired to
the pricing SoT. A pricing pivot that only edits `subscription-tiers.ts` is half-done.

**How to apply:** after any tier price change, sweep `server/ssr-meta.ts`, all email
senders, and landing-page price cards for the OLD literal — not just the SoT file.
In `ssr-meta.ts` the patterns are `$NNN/mo`, `$NNN/month`, `$NNN one-time`; a single
`$149/mo→$199/mo` sed also fixes `$149/month` (prefix match). Guard against `$1,490`/
`$1490` collisions by always anchoring on the `/mo` (or `one-time`) suffix.

## You CANNOT blanket-replace a price literal

A bare `$149` grep returns 130+ hits across ~40 files, but most are NOT the stale Pro
price. Separate products legitimately use the same number and an explorer/LLM will
over-classify them as "stale Pro." Verify product context per occurrence:

- **SiteScore** (`sitescore.tsx`) has its OWN tier ladder — $149 Starter sits next to its
  own $249 Pro. Leave it.
- **Service Guy** (`service-guy-*.tsx`, `seo/laundromat-equipment-repair.tsx`) is a
  separate repair-diagnostics product with its own Free/$29/$149 tiers.
- **Developer / CLEANBI API** (`SmartHelpWidget.tsx`, `/developers`) has its own ladder.
- **"Financial Model Pro"** in `PremiumHomeSections.tsx` is an Excel TEMPLATE priced $149 —
  the word "Pro" is in the product name, not the subscription.
- **POS Command Center** plan modal (`pos-command-center.tsx`) USED to show fabricated
  mock tiers ($49 Pro / $149 Business / $299 Enterprise, unwired buttons) — this was NOT a
  deliberate product decision, it was stale mock data. It has been aligned to the real
  4-tier SoT (Free / Pro $199 / Broker-Elite $399 / Enterprise contact-sales). The plan
  cards + comparison table are display-only (buttons unwired), so they're a copy surface,
  not a checkout path.
- Stripe-product-creation amounts (`stripe-catalog-sync.ts`, `amount: 14900`) and internal
  tier config (`cleanbi-subscription-manager.ts price: 149`, `anti-scraping.ts` rate tiers)
  are LOGIC, not display — never sed these; they can mis-price LIVE Stripe products.
- `server/welcome-drip.ts` (post-claim drip) and grandfather/retired-tier code are dead
  paths — stale numbers there don't reach new users.

**Rule:** only auto-fix occurrences whose surrounding copy explicitly says "WashBizHub
Pro" / "Pro Plan" / "Pro subscription" at the stale figure. Everything else: read and
confirm the product first.

## Annual-derived figures drift SEPARATELY from the monthly price

A `$NNN/mo` sweep does NOT fix the annual copy. When a monthly price changes, four
derived numbers also go stale and each needs its own pass:
- yearly total (`yearlyPrice` in SoT), e.g. Pro $1,490/yr → $1,990/yr
- monthly-equivalent of annual (`yearlyPrice/12`), e.g. "$124/mo annual" → "$166/mo"
- annual savings (`monthly*12 - yearlyPrice`), e.g. "save $298/yr" → "$398/yr"
- any "X value" claim that equals a year of the tier (e.g. Academy "1 year of Pro
  ($1,490 value)" → "$1,990 value")

**Why:** these were hand-computed off the OLD monthly price and hardcoded next to the
(now-updated) monthly figure, so they silently contradict the SoT.
**How to apply:** after a monthly-price change, grep the OLD yearly total, OLD
monthly-equiv, and OLD savings tokens (not just `$NNN/mo`). Biggest nest is
`server/ssr-meta.ts` FAQ answers. Anchor seds on context words (`/mo annual`,
`saves`, `/yr`, `value`) — a bare number like `$298` also matches unrelated copy
("$298,000 revenue", bundle "save $298 vs buying individually") and Elite's correct
$598. Recompute, don't pattern-swap blindly.

## replit.md pricing section lags the code SoT — trust the code

`replit.md`'s "2026 pricing pivot (current)" line is itself stale: it lists Pro
$149/mo and Broker/Elite $299/mo, but the code SoT (`shared/subscription-tiers.ts`)
says Pro $199/$1,990 and Broker/Elite (id `business`, name "Broker / Elite")
$399/$3,990 with internally-consistent "save $398/yr" / "save $798/yr" comments.

**Why:** the README pricing prose was written at an earlier pivot and never re-synced
when the monthly numbers moved again.
**How to apply:** when auditing prices, the authoritative number is whatever
`shared/subscription-tiers.ts` `TIERS` defines — NOT replit.md, NOT a task-summary
recollection. If they disagree on a LIVE-Stripe price, surface the conflict to the
user rather than silently picking one; the Stripe products are real money.

## Always-rendered fallback prices hide stale numbers

`monetization/UpgradeModal.tsx` resolves its tier via `PLATFORM_TIERS[tierKey] ||
PLATFORM_TIERS.all_access`, but `all_access` is NOT a valid `PlatformTier` key
(`free|pro|business|enterprise`), so BOTH lookups are undefined and it ALWAYS falls
through to a hardcoded `DEFAULT_TIER_CONFIG` (+ `?? 79 / ?? 708` fallbacks). The
displayed price is therefore the stale literal, never the SoT.

**Why:** a fallback that can't be reached "in theory" was actually the only branch
that ran, so the SoT was never consulted.
**How to apply:** when a price surface imports the SoT but still shows a wrong number,
check whether its key lookup silently misses and drops to a literal default. Fix the
literal to match the SoT (done: 79/708→199/1990); the real fix is normalizing the key
to a canonical tier. The sibling `client/src/components/UpgradeModal.tsx` reads price
straight from `PLATFORM_TIERS` and is correct — these two UpgradeModals are duplicates.

## Explore/LLM subagent hallucinates price-audit line numbers — verify every hit

A price-audit explore pass confidently reported stale `$79/mo Pro` strings in
`advertise.tsx` and `aeo-schemas.ts`, and cited a line number larger than the file's
length in a seed file. None existed (aeo-schemas FAQ already used $199/$399; advertise
had no subscription price at all). The security scanner ALSO garbles digits in
bash/grep OUTPUT (shows `l`/`n`) inconsistently — but filename-only `rg -l` and the
`read` tool show real numbers.
**How to apply:** trust `rg -l <literal>` for the file SET, then open each file with
`read` to confirm the number before editing. Never edit off an explore subagent's
line number or "stale" judgment alone.
