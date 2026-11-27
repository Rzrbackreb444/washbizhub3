---
name: Global API error toasts
description: Two rules for client/src/lib/queryClient.ts so server error responses never bleed machine-readable codes onto user-facing pages as destructive toasts.
---

# Global API error toasts (queryClient.ts)

Two rules. Both have already cost us a public incident where the raw code `email_gate_required` rendered as a red "Request failed" banner on top of the home-page hero.

## Rule 1 — Toast description must come from `data.message`, not `data.error`

Backend error responses use the shape:

```json
{ "error": "email_gate_required", "message": "You've used your 2 free preview runs..." }
```

`error` is a machine-readable code for client branching. `message` is the human-readable string for display. The global toast must prefer `message`, fall back to `error`, fall back to raw text. Reversing this order leaks internal codes to users and looks like a crash.

**Why:** The first version preferred `data.error` because it's shorter. Shipped. Two months later a passive on-mount fetch on the home page hit a 402 and the hero shipped with a `email_gate_required` banner on production mobile. Fix is one line in `throwIfResNotOk`, but the principle has to stay enforced — every new server endpoint will return the same shape.

**How to apply:** When reviewing `throwIfResNotOk` in `client/src/lib/queryClient.ts`, the `new ApiError(...)` call MUST pass `data?.message || data?.error || text`. Reject any PR that flips the order.

## Rule 2 — 401/402/403/429 are component-owned, never globally toasted

The `handleGlobalQueryError` suppress list must include all four:

- **401** → component redirects to login
- **402** → component shows paywall or email-capture modal
- **403** → component shows upgrade prompt
- **429** → component shows inline rate-limit chip

If a component fires one of these and does nothing, the right answer is to add the component-level UI, NOT to remove the suppression. A destructive toast saying "Request failed" on top of a hero or a checkout flow is worse than no feedback at all — users read it as "this site is broken."

**Why:** 402 was missing from the suppress list, which is what let the home-page SimulatorDemo bleed. Same family as 401/403/429 — all "the user needs to do something specific," not "we crashed."

**How to apply:** When adding a new gate-style HTTP status (e.g., 451 if we ever ship one), add it to the suppress list at the same time you add the server-side response. The list lives in `handleGlobalQueryError` in `client/src/lib/queryClient.ts`. Per-component `meta: { suppressError: true }` is a fine defense-in-depth for passive on-mount widgets but is NOT a substitute for the global list — fix it centrally.

## Don't conflate with React error boundaries

`ErrorBoundary` + `RouteErrorBoundary` cover runtime React crashes (render throws, hook errors). Those are separate from this — the API → toast path has its own bleed surface and needs its own discipline. Reviewing one is not reviewing the other.
