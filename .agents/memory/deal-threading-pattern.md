---
name: Deal threading pattern (tools → deals row)
description: How free/standalone tools write their results back onto a deal in the Deal Workup; why client-side ?dealId= not server auto-upsert.
---

# Wiring a tool's result onto a deal

When bridging a standalone tool (Valuation Calculator, Equipment Appraiser, etc.)
into the unified `deals` row so the Deal Room shows it, thread via a **client-side
`?dealId=` PATCH**, NOT a server-side address-based auto-upsert.

The tool reads `?dealId=` (and optionally `?address=`) from the URL, runs as
normal, and on a successful result fires `apiRequest("PATCH", /api/deals/:id, …)`.
The Deal Room CTAs link out with `?dealId=${deal.id}&address=…`.

**Why:** the free tool endpoints (valuation-public, machine-scanner) are anon +
demo gated. A server-side "any authed run with an address → upsertDealByAddress"
would create junk deal rows for every demo/anon valuation. Client-side `?dealId=`
makes attribution explicit (only writes when the user actually arrived from a
deal) and keeps anon usage untouched. Matches the prefs: explicit (never fuzzy)
attribution + anon must keep working.

**How to apply (gates that bit during review):**
- Gate the write on BOTH `dealId` AND authed (`isLoggedIn` / `user`) — never
  attempt a PATCH for anon, even with a crafted `?dealId=`. Also gate the
  attach-button visibility on `dealId && user`.
- Once-guard must be keyed by a result fingerprint and set ONLY on PATCH success,
  with an in-flight lock + failure toast — so transient failures retry and a fresh
  recalculation re-syncs. Setting the guard before success (or swallowing the
  error) leaves the Deal Room permanently stale for the session.
- Server `PATCH /api/deals/:id` is `requireAuth` and owner-scoped (id + userId in
  the store query) — the client gate is UX, the server scope is the real guard.
- Valuation + Equipment are SUPPLEMENTAL data cards in the Deal Room, NOT new
  gauntlet stages (stages stay forward-only: scored→simulated→memo→sba→close→owned).
