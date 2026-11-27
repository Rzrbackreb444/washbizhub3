# CLEANBI Journey Audit — Sign-in → Analysis

Scope: every step a user passes through from arriving signed-out to seeing a
scored address, plus the auth round trip in the middle. Each finding below was
verified against running code, not inferred.

Severity key: **S1** breaks the journey for real users · **S2** degrades or
misleads · **S3** inconsistency / cleanup.

---

## The journey, stage by stage

| # | Stage | Status |
|---|-------|--------|
| 1 | Land on `/cleanbi-explorer` | OK |
| 2 | Enter address (autocomplete, URL param, listing URL) | OK |
| 3 | `POST /api/cleanbi-explorer/analyze` | **was S1 — fixed** |
| 4 | Abuse guard → paid gate → monthly quota | **was S1 — fixed** |
| 5 | Loading sequence | S3 cosmetic |
| 6 | Result render + paywall | OK |
| 7 | Sign-in round trip and return | **was S1 — fixed** |
| 8 | Purchase and re-entry | S2 open |

---

## S1 — Logged-out funnel was fully closed *(fixed)*

**The single most serious finding.** `TIER_RATE_LIMITS.free` was
`{ perMinute: 0, perDay: 0 }`, with the comment "No free custom analysis — paid
gate only."

That intent was correct; the placement was not. Three gates run in order on the
analyze route:

1. `checkExplorerRateLimit()` — abuse guard
2. paid-gate branch — returns the $39 / $79 offers
3. monthly `usage_quotas` ceiling — 3 free score-letter previews/month

Gate 1 runs **first**, and `usedCount >= 0` is true on the very first request.
So every anonymous visitor was rejected before gates 2 and 3 could run. They saw
a dead-end toast and got **no score and no purchase offer**.

`getCleanbiPaidGateMode()` returns `"on"` in dev and `"off"` in production, so
this closed the funnel in *both* environments — and in production it also made
the advertised "3 free previews per month" unreachable dead code.

Fix: free is now `{ perMinute: 5, perDay: 20 }`, scoped to what it actually is —
an abuse guard. Monetization stays where it belongs, in gates 2 and 3.

Verified: an anonymous `POST /analyze` now returns `prePurchase: true` with both
offers, and the UI shows "Address verified — choose the buyer report."

> Caveat, per review: this is a per-IP guard with a non-atomic check-then-record.
> It deters casual scraping; it is not a hard boundary against a distributed
> scraper. Worth revisiting if bulk-cost abuse ever materializes.

## S1 — Address did not survive sign-in *(fixed)*

`savePendingCleanbiIntent` was imported by the explorer page and **never
called**. The restore half worked, so the mechanism looked wired but was dead on
the save side. A user who scored an address, hit the paywall, and signed in came
back to an empty page with their analysis gone.

Fix: the intent is now saved on every successful analysis, so the post-auth
resume effect has something to replay.

Deliberately **not** mirrored into the URL. That was the first fix attempted and
it was wrong: these addresses are often homes or private acquisition targets, and
the query string leaks into browser history, referrer headers, and analytics —
then gets embedded again inside Clerk's `redirect_url`. localStorage is
same-browser, which is exactly the scope of an auth round trip.

## S1 — Legacy auth links dropped their return destination *(fixed)*

`/login`, `/auth`, `/signin`, `/signup` 301'd to the canonical Clerk routes and
discarded the query string. Any `redirect_url` attached to a legacy path was
lost, so the user signed in and landed on the homepage.

This needed fixing in **two** places, and the second is the one that actually
mattered:

- `App.tsx` — router-level guard, covers in-app navigation.
- `server/seo-middleware.ts` — the canonical 301 fires **before the SPA boots**.
  A direct hit from a stale link, an old email, or a bookmark never reaches the
  router. Fixing only the client would have left the common case broken.

`/signup` also turned out to be missing from `CANONICAL_REDIRECTS` entirely, so
it was the one alias with no server-side handling at all. Added as
`/signup → /sign-up`.

The server now forwards a validated return path, accepting both `redirect_url`
and the legacy `redirect`. Two details worth keeping:

- The forwarded value is validated as an internal path. Reflecting it unchecked
  would have made this an **open redirect** — a phishing bounce off a trusted
  domain. Absolute URLs, schemes, `//host`, and backslash variants are rejected.

  Validation runs against the **fully decoded** value, not just the raw string.
  `/%2fevil.example` and `/%252fevil.example` read as rooted internal paths to a
  naive validator but decode into a protocol-relative `//host`. The check
  iteratively decodes with a bounded loop, rejects a value still mutating after
  five passes, and screens both the raw and decoded forms.
- The parameterized redirect is **302, not 301**. A permanent redirect would let
  a browser or CDN cache one visitor's `redirect_url` and replay it for the next.
  A bare legacy path still 301s, preserving SEO consolidation.

The validator lives in `shared/safe-return-path.ts`, not in the middleware.
The same request can be served by the server redirect **or** by the SPA router
depending on how the shell is delivered, so validating in only one of them
leaves the other as the bypass — a client-side `withSearch()` that copied the
query verbatim would have re-opened the exact hole the server just closed. One
definition, both consumers, no drift.

The address is also stripped from `redirect_url` at every sign-in entry point
(`SENSITIVE_RETURN_PARAMS`). The pending intent restores the analysis, so a
private address never reaches the identity provider even when the URL happens to
carry one — which the pre-existing purchase-return flow still does.

## S2 — Rate-limit message told users the wrong number *(fixed)*

The client hardcoded "Daily Limit Reached … daily scoring limit" and discarded
the server's message — so a user capped for the *month* was told to come back
tomorrow, a promise the product cannot keep.

Underneath, the server message was wrong too:
`TIER_RATE_LIMITS[tier]?.perDay || 5` renders `5` when the real limit is `0`,
because `0` is falsy. Users were told "5 total for free tier" for a limit that
was actually zero.

Fixed both: `??` instead of `||`, and the client now surfaces the server's text
with a title chosen from `limitType` (monthly / daily / minute).

## S2 — Anonymous lock overlay lost the user's place *(fixed)*

Its sign-in link was a bare `/sign-in` with no `redirect_url`, unlike the 23
other call sites app-wide. Now carries the current path.

## S2 — Paid buyer can lose access on return *(open)*

If both the browser session and the claim nonce are lost, a paying customer has
no path back to their report from the explorer — they have to know to go find
"My Reports." Worth an email-based recovery link.

## S3 — "17-factor" claim vs. what ships *(open, needs a product decision)*

Hero copy, the loading sequence, and the paywall feature list all promise a
"17-factor location scorecard." The analyze route returns
`scoreType: "location_only"`. There are ~185 occurrences of the claim across the
client.

Not changed unilaterally — whether the fix is the copy or the scoring depth is a
business call, and rewriting 185 marketing strings is not something to do on
inference.

## S3 — Loading sequence is cosmetic-only

`AnalysisLoadingSequence` runs fixed ~5.2s timers, but it is rendered under
`{isAnalyzing && …}`, so it unmounts when the real request resolves. Steps can
visibly jump on a fast response. Not a correctness bug.

## S3 — Two divergent checkout implementations

`AnalysisPaywall` sends attribution and session fields; the legacy hook path
omits them. Telemetry is inconsistent between the two, though both complete a
purchase.

---

## A note on method

An exploration pass initially reported that the app-wide `/sign-in?redirect_url=`
mechanism was broken and that 23 call sites were dead. That was **wrong** —
`server/__tests__/paywall-signin-redirect.test.ts` documents that Clerk reads
`redirect_url` natively and that adding `forceRedirectUrl` would *override* it.
Acting on that report would have broken four passing tests and the working
canonical path, while leaving the real defects untouched.

The real defects were adjacent but different: the address was never persisted to
return *to*, and the legacy aliases dropped the parameter at the server layer.

Both the client and server fixes are covered by tests, including hostile-input
cases for the open-redirect surface.

**Test suite: 360 passing, 0 failing** (up from 322 — 38 added here), including
hostile-input coverage for the redirect surface: encoded and double-encoded
slashes, backslash variants, CRLF and NUL, decode bombs, duplicated params, and
absolute/scheme URLs.
