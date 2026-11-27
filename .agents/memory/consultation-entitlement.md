---
name: Consultation /tiered entitlement & one-time redemption
description: How the paid WashBizHub Consultation endpoint is gated against paywall bypass and session replay
---

# Consultation `/api/consultation-council/tiered` entitlement

The consultation tiers are all PAID now (consultation $199 proIncluded, founder $999) — there is no free tier. The `/tiered` endpoint generates the paid verdict and is NOT behind `requireAuth`, so it must self-gate.

**Entitlement rule (server-side, in the route):** allow generation only when one of:
- tier `price === 0` (none today, kept for safety), OR
- tier `proIncluded` AND the session user (`req.user.id || claims.sub || sub`) resolves to an `isPro`/`['pro','business','enterprise']` user, OR
- a Stripe `sessionId` is supplied that retrieves to `payment_status==='paid'` AND `metadata.type==='consultation_council'` AND `metadata.tierId===tier`.
Otherwise → `402`.

**One-time redemption:** a verified paid session is claimed by inserting a `report_purchases` row (`reportType:'consultation'`) with `.onConflictDoNothing({target: reportPurchases.stripeSessionId})` — `stripeSessionId` is UNIQUE. First claim returns a row (entitled); a replay conflicts → no row → `409`. Generation is wrapped in try/catch; on failure the just-claimed row is deleted by id so a paying customer can retry.

**Why:** without this, anyone could POST `/tiered` and get the $199/$999 verdict free (the client only set `paymentVerified` from URL params), and a paid session id could be reused/shared indefinitely. Architect flagged both as severe.

**How to apply:** the consultation webhook in `server/index.ts` (`metadata.type==='consultation_council'`) only logs/notifies — it does NOT insert into `report_purchases`, so the redemption claim never collides with fulfillment. Pro users are intentionally unlimited (included). Founder has no `proIncluded`, so only a paid matching session entitles it.

**Trap:** `runTieredConsultation(input, tierId)` looks `tierId` up in `CONSULTATION_TIERS` and throws on miss. The route's `tier` default was `"professional"` (a now-removed tier) — collapsing `CONSULTATION_TIERS` to `consultation`/`founder` silently breaks any caller relying on that default. Default is now `"consultation"`.
