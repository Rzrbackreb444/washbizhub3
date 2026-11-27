# WashBizHub — CLEANBI Funnel UI/UX & Integrity Audit

**Date:** 13 August 2026
**Scope:** Landing → address entry → analysis → paywall → checkout → report unlock → post-purchase
**Environment audited:** development workspace (same codebase and gate configuration as production; database is separate)

---

## 1. How to read this audit

Every claim below is tagged with how it was established:

| Tag | Meaning |
|---|---|
| **[VERIFIED]** | Reproduced live against the running app (HTTP call, browser render, or SQL) |
| **[CODE]** | Read directly from source; logic traced but not executed end-to-end |
| **[NOT MEASURED]** | Could not be established in this environment — stated as such, never estimated |

I have deliberately **not** guessed at numbers. Where data does not exist, the audit says so and recommends the instrumentation that would produce it.

Two measurement caveats worth stating up front, because they invalidate the obvious shortcuts:

- **`curl` page timings are meaningless here.** `GET /` returns a 2-byte `ok` health-probe short-circuit, and SPA routes return `size=0` behind a Clerk dev-handshake redirect chain. Any "page load time" gathered that way measures the redirect, not the page. Real timings need a browser.
- **Stripe is in LIVE mode in this workspace.** All checkout testing stopped at the Stripe redirect boundary. No payment was ever entered.

---

## 2. Verdict

The two questions you most wanted answered:

> **Do Quick Look and Full Buyer Report behave as defined, with no free custom analysis and no entitlement leakage?**

**Mostly yes, with one real leak and one latent fail-open risk.**

- **No free custom analysis on the main path — confirmed.** [VERIFIED] An anonymous POST to `/api/cleanbi-explorer/analyze` with a custom address returns `200` in ~0.02–0.09s carrying *only* `paidGate`, `prePurchase`, `gateMode`, `normalizedAddress`, `analysisAvailable`, `dataAvailability`, `addressFingerprint`, and `offers`. There is no `analysis` key, no score, no competitors. This is **server-side stripping, not a UI blur** — the correct design. A user cannot open DevTools and read the answer.
- **Quick Look reduction is a strict server-side allowlist.** [CODE] The reducer emits only the 18 documented fields, strips competitor coordinates and unknown/future keys, is idempotent for cached re-serves, and refuses to mark a PDF available even if the input claims one. Entitlement resolution **fails closed** on missing/unknown purchases, and a Quick Look purchase can never resolve to `full_report`. This is covered by 15 dedicated unit tests in `cleanbi-quick-look-entitlement.test.ts`.
- **But there is a real leak** in `/api/cleanbi-explorer/intelligence` (§4.1), and the production paywall depends on a single environment variable that **defaults to OFF** (§4.2).

> **Are Stripe metadata, refund logic, and analytics events correct?**

**Stripe and refunds: yes. Analytics: correct but incomplete, and now proven to work end-to-end for the first time.**

---

## 3. What is working well

Worth stating plainly, because the paid-gate architecture is genuinely well built:

- **Price is server-authoritative.** [CODE] `POST /api/report-checkout` takes the amount from `product.priceInCents` in the shared catalog (`shared/cleanbi-offers.ts`), never from the client. A tampered request cannot buy a $79 report for $1.
- **Rich, complete Stripe metadata.** [CODE] `buildStripeMetadata` carries `product`, `type`, `reportType`, `offerId`, `purchaseReference`, `gateMode`, `clientId`, `clientSessionId`, `email`, `accessToken`, `address`, `addressFingerprint`, `lat`/`lng`/`radius`, plus funnel and UTM attribution. Refund and funnel attribution therefore never degrade to "unknown", including on the webhook's recovery path.
- **Checkout is idempotent.** [CODE] The idempotency key buckets by 5-minute window keyed on offer + user/email/IP + address, so a double-click cannot create two charges.
- **Refunds are sound.** [CODE] `server/lib/cleanbi-refund.ts` has a duplicate-refund guard, a compare-and-swap status flip to `refunding` before calling Stripe, a stable Stripe idempotency key (`cleanbi-refund-<id>`), and a final flip to `refunded`. Because entitlement requires a paid/completed row, refunding correctly revokes access.
- **Replay-resistant claim.** [CODE] The `claim_nonce` on the generic success path is single-use and bound to the Stripe session; replay fails. Both the native and generic success paths handle the webhook race (payment confirmed before the webhook lands).
- **Responsive layout is clean.** [VERIFIED] No horizontal overflow at 375px, 768px, or 1440px. `scrollWidth == clientWidth` at both narrow breakpoints. No clipping or overlap in the offer cards at any width.
- **Error copy is human.** [VERIFIED] A garbage address (`asdfasdf qwerty 99999`) produces "Could not find this address. Please check and try again." — no stack trace, no raw API error.

---

## 4. Findings

Ordered by severity.

### 4.1 — MEDIUM · Product overlap: six paid Quick Look fields are also served free by `/intelligence`

**[VERIFIED]** A fully anonymous `POST` to `/api/cleanbi-explorer/intelligence` with an arbitrary custom address returns `200` with real Walk Score data:

`walkScore`, `walkDescription`, `transitScore`, `transitDescription`, `bikeScore`, `bikeDescription`, plus a transit summary.

Those are **6 of the 18 fields listed in `QUICK_LOOK_ANALYSIS_FIELDS`** (`server/lib/cleanbi-gate.ts:113–132`) — a third of the field list that defines the $39 Quick Look.

**This is a monetization/catalog question, not an authorization bug — and the distinction matters.** [CODE] The route calls `getUserTier(userId)`, resolves a null user to the `free` tier, and returns the free-tier slice. That is the route behaving *as written*: walkability is deliberately offered as a free-tier feature. Nothing is bypassing a gate, and I did not demonstrate a bypass.

The real finding is that the **same six fields sit on both sides of the paywall**. Either that is intentional (walkability is a teaser and Quick Look's value is the other twelve fields), or the catalog definition and the free tier have drifted apart. Score, grade, competitors, and demographics remain correctly gated in every case, so a free user cannot reconstruct a Quick Look.

**Recommendation:** make this an explicit product decision rather than an emergent one. If walkability should be paid, gate `/intelligence` for custom addresses to match `/analyze`; if it should stay free, drop those six fields from the Quick Look's advertised definition so the tier's stated value matches what it uniquely delivers.

---

### 4.2 — MEDIUM · Operational fail-open risk in the paid-gate default

**[CODE]** `getCleanbiPaidGateMode()` in `server/lib/cleanbi-gate.ts` returns `"off"` when `NODE_ENV === "production"` and `"on"` otherwise.

**This default is intentional, not a bug.** The function's own comment states: *"Production remains on the existing free flow until the paid gate is deliberately enabled."* It is a staged-rollout switch, and the gate is currently enabled in production via `CLEANBI_PAID_GATE_MODE=on`.

The risk is what happens *after* rollout completes. Once the paywall is the normal state of the business, the default becomes a trapdoor: if that variable is ever dropped, renamed, or lost in an environment migration, the gate reverts to `off` and every custom analysis becomes free again. The failure mode is silent to end users — nobody reports a bug when something becomes free — so it would most likely surface as unexplained revenue decay.

To be fair to the current design: this is **not invisible to operators**. The authenticated admin funnel stats surface the resolved gate mode, so the state is observable if someone looks.

**Recommendation:** now that rollout is complete, invert the default so production fails **closed** (`on` unless explicitly set to `off`), and emit a loud boot-time warning whenever the gate resolves to anything other than `on` in production.

---

### 4.3 — HIGH · Live Stripe keys are active in the development workspace

**[VERIFIED]** During this audit, a routine QA click on "Get the Quick Look" produced a **live** Stripe Checkout session:

```
cs_live_b11w…[redacted]   $39.00
```

(The full identifier is deliberately not recorded here — see §4.4: the unauthenticated session routes accept exactly this value.)

The boot log confirms `✅ Stripe initialized (LIVE mode)`. Every Stripe client in the codebase reads `STRIPE_SECRET_KEY` unconditionally — there is no dev/test key switch, despite `STRIPE_SECRET_TEST_KEY` and `TESTING_STRIPE_SECRET_KEY` both existing in the environment.

**Consequences:** any developer, tester, or demo click can create a real live checkout session; if anyone completes one, it is a real charge requiring a real refund. It also contaminates live Stripe reporting and the funnel tables with test traffic.

**Recommendation:** select the test key when `NODE_ENV !== "production"`, and fail loudly if a `sk_live` key is detected outside production.

---

### 4.4 — MEDIUM · Unauthenticated access to report objects

**[VERIFIED]** in `server/cleanbi-reports-routes.ts`:

| Route | Behaviour |
|---|---|
| `GET /:id` | When `report.userId` is null, returns the **entire row** unauthenticated — including `stripeSessionId`, `paymentStatus`, and `price`, and would include `reportData`, `visionAnalysis`, `competitorData`, `demographicData` once populated |
| `GET /session/:sessionId` | No ownership check — returned address, score, status, and report id unauthenticated (including for a `cs_live_` session id) |
| `GET /fulfillment-status/:sessionId` | No ownership check |
| `GET /:id/pdf` | Ownership check only fires when `report.userId` is non-null |

**Actual exposure today is low**, and the audit should not overstate it: `cleanbi_reports` holds only **5 rows, all ownerless, none completed, none with a PDF**, and ids are UUIDv4 (not enumerable). `my-reports` correctly returns 401.

But the design is fail-open, and **100% of existing rows are ownerless** — the guard that protects them is the one that never fires. Note also that `GET /:id` leaks the `stripeSessionId`, which is precisely the key the two session routes accept, closing the loop between them.

**Recommendation:** require either an authenticated owner or a valid bearer `accessToken` on all four routes; treat ownerless rows as *token-only* access rather than public.

---

### 4.5 — MEDIUM · Invisible text: dropped Tailwind opacity steps — **fixed this session**

**[VERIFIED]** The `$79 CLEANBI Full Buyer Report` card's own description rendered as **`rgb(19, 38, 57)` — dark navy text on a dark navy card**, effectively invisible, while the $39 card's description beside it was crisp white.

**Root cause:** this project's Tailwind build generates colour-opacity utilities **only in multiples of 5**. I confirmed this by building the CSS and enumerating what exists:

```
text-white/{10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95}
```

Any other step — `/72`, `/38`, `/28`, `/22`, `/18`, `/12` — is silently dropped, and the element falls back to the dark inherited body colour. There is no build warning. On this dark UI the text simply disappears.

The flagship product's entire value proposition was unreadable at every viewport.

**Fixed** (verified live — the paragraph now computes to `rgba(255,255,255,0.8)`):

- `AnalysisPaywall.tsx` — `text-white/72` → `/80` (the $79 description)
- `forgot-password.tsx` — `/38`→`/40`, `/28`→`/30`, `/22`→`/20`, `/18`→`/20` (8 occurrences: subtitle, small print, footer, and three input placeholders — the password-reset page had invisible instructional copy)
- `SmartHelpWidget.tsx` — `text-white/12` → `/10`

**Left deliberately unfixed:** ~40 `bg-white/8`, `bg-white/3`, `border-white/8` and similar instances across `cleanbi-map`, `MegaMenu`, `pos-command-center`, and others. These drop a subtle background or border rather than hiding content, and rewriting them touches a dozen unrelated pages — a cosmetic sweep, not an audit fix. They are listed in §8 as follow-up work.

---

### 4.6 — MEDIUM · Mobile: the first purchase CTA is ~1.6 screens below the fold

**[VERIFIED]** At 375×812, the "Get the Full Buyer Report" button sits at **y ≈ 2139px** from the top of the page. The user must scroll roughly **1327px — about 1.6 full screens** — past the paywall preamble before any purchase CTA becomes visible.

This is the single largest conversion friction point found. The buyer has already committed (typed an address, waited for analysis) and then has to hunt for the way to pay.

**Recommendation:** a sticky bottom bar on mobile carrying the recommended offer and price once the paywall is in view, or hoist a compact price/CTA block directly under the "Location under review" confirmation.

---

### 4.7 — LOW/MEDIUM · Offer differentiation is not explicit

**[VERIFIED]** The two cards are visually distinct and legible (now that §4.5 is fixed), but the *difference* between them is conveyed only through prose in each card plus a FAQ further down. There is no side-by-side comparison.

The two "job to be done" lines — "Should I pursue this deal?" ($79) and "Should I keep this location on my shortlist?" ($39) — are genuinely good buyer-psychology framing and are the clearest differentiator on the page, but they are set in small, low-contrast text *below* each button, where they read as afterthoughts rather than as the decision aid.

**Recommendation:** promote those two questions to directly under each card's heading, and add a compact 4–5 row feature matrix (custom 17-factor scorecard / demographics + competition / risks + opportunities / PDF delivery / web report). The $39 tier's "no PDF" and "reduced result" limits should be stated *before* purchase, not discovered after.

---

## 5. Funnel metrics

You asked for funnel metrics. Here is the honest position: **the instrumentation is real and now proven to work, but there is not yet enough traffic to compute meaningful conversion rates.** I will not invent numbers.

### 5.1 What the telemetry actually recorded [VERIFIED]

All-time contents of `analytics_events`:

| Event | Count | Window |
|---|---|---|
| `checkout_session_created` | 10 | 17 May, + 1 today |
| `cleanbi_address_validated` | 9 | 12–13 Aug |
| `cleanbi_paywall_viewed` | 7 | 13 Aug |
| `cleanbi_report_checkout_started` | 1 | 13 Aug |
| `purchase_completed` | 0 | — |
| `cleanbi_report_unlocked` | 0 | — |
| `cleanbi_report_refund_issued` | 0 | — |
| *(non-funnel: listing/affiliate clicks)* | 11 | May–Jun |

### 5.2 A false alarm worth recording

The zeros below `paywall_viewed` initially looked like broken instrumentation — especially since `report_purchases` contains 3 completed CLEANBI purchases (2 × `cleanbi` totalling $98, 1 × `cleanbi_location` at $49). It would have been easy to report "the funnel dashboard is dead below the paywall."

**That would have been wrong.** The CLEANBI funnel events are *new* instrumentation; the completed purchases predate them. I confirmed the emitters work by observing a real checkout during this audit:

```
13:43:59  cleanbi_report_checkout_started
          offerId=cleanbi_quick_look  gateMode=on  reportType=cleanbi_quick_look
          stripeSessionId=cs_live_...  addressFingerprint=261a0628...
13:43:59  checkout_session_created   amountCents=3900
```

The chain **address_validated → paywall_viewed → report_checkout_started → checkout_session_created fires correctly and carries full attribution.** The metadata quality is good: offer-keyed, gate-mode stamped, address-fingerprinted, and PII-scrubbed (no raw email in the event).

`purchase_completed` and `report_unlocked` fire from the Stripe webhook and could not be exercised without completing a live payment. Their emitters exist in code (`server/index.ts`, `server/report-purchase-routes.ts`) but are **[NOT MEASURED]**.

### 5.3 What is missing

No client-side event exists for:

- raw address **submit** (only the server-side `cleanbi_address_validated` after geocoding succeeds — so you cannot see how many addresses *fail* validation, which is exactly where §4.6's friction would show)
- **score shown** / analysis rendered
- **report viewed** post-purchase
- client-side **paywall impression** (currently server-emitted only)

There is also a naming inconsistency: checkout start emits both `cleanbi_report_checkout_started` and the generic `checkout_session_created`, so any dashboard must dedupe.

**No analytics backend is wired client-side.** Neither Amplitude nor Clarity is initialised anywhere in the code — Clarity appears only in a CSP allowlist, and Amplitude exists as a configured MCP server with nothing emitting to it. All funnel data currently lives in your own Postgres table. I did not query Amplitude, because nothing in this application has ever written to it; any numbers there would describe a different product.

---

## 6. Device rendering

| Viewport | Result |
|---|---|
| **Desktop 1440×900** | Hero address input and "Score Location" CTA above the fold. Address submit navigates to `/cleanbi-explorer?address=…`, brief skeleton, then the paywall. Offer prices legible; layout stable. |
| **Tablet 768×1024** | Clean reflow, no horizontal overflow (`scrollWidth == clientWidth` at 753px), no clipping in the hero stack. |
| **Mobile 375×812** | No horizontal overflow (360px). Both CTAs legible and reachable — but only after the ~1327px scroll described in §4.6. |

**Anonymous paywall state, all viewports** [VERIFIED]: the user sees the confirmed address ("Location under review: Empire State Building, 350 5th Ave…"), a "What you get" list, a "Built for the decision" panel, an inline email field, a sign-in link, and the two offer cards. **No score or grade is shown** — correct.

**Page load timings: [NOT MEASURED].** See §1. API latencies were measured and are healthy: `/analyze` 0.02–0.09s, `/intelligence` 0.003–0.6s, quota check 0.004s.

---

## 7. Prioritised recommendations

**Do first — revenue and money safety**

1. **Invert the production gate default to fail closed** (§4.2). One line; protects all revenue.
2. **Use Stripe test keys outside production** (§4.3). Prevents accidental real charges from QA.
3. **Gate `/api/cleanbi-explorer/intelligence`** (§4.1). Stops a third of the $39 tier leaking.

**Do next — correctness**

4. **Require owner-or-token on the four report routes** (§4.4). Cheap now, while only 5 ownerless rows exist; expensive after real reports accumulate.
5. **Add a CI guard for dropped opacity utilities** — a grep for `-(white|black)/N` where `N % 5 != 0`, failing the build. §4.5 was invisible for an unknown length of time on the flagship offer card and on the password-reset page, with no build warning. This bug class will recur.

**Then — conversion**

6. **Sticky mobile purchase bar** (§4.6). Largest single friction point measured.
7. **Explicit offer comparison + promote the two "should I…" questions** (§4.7).
8. **Close the analytics gaps** (§5.3): address-submit, score-shown, report-viewed, and a client-side paywall impression — then conversion rates become computable.

---

## 8. Changes made during this audit

Deliberately minimal. This was an audit; I fixed only text that was **invisible to users**, and reported everything else rather than unilaterally changing entitlement or payment behaviour.

| File | Change |
|---|---|
| `client/src/components/AnalysisPaywall.tsx` | `text-white/72` → `/80` — restores the $79 product description |
| `client/src/pages/forgot-password.tsx` | 8 occurrences of `/38`,`/28`,`/22`,`/18` → nearest multiple of 5 |
| `client/src/components/SmartHelpWidget.tsx` | `text-white/12` → `/10` |

Total: 3 files, 10 lines. No server, entitlement, payment, or schema changes.

**Known remaining work not undertaken:** ~40 `bg-white/8` · `bg-white/3` · `border-white/8` instances across `cleanbi-map`, `MegaMenu`, `pos-command-center`, `laundromat-acquisition-system`, `home`, `superstore` and others are silently dropped by the same Tailwind scale limit. They lose a subtle background or border rather than hiding content, so they are cosmetic — but they should be swept alongside the CI guard in recommendation 5.
