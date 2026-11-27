---
name: Abuse guards must not pre-empt monetization gates
description: A rate limiter set to 0 for the free tier silently closed the entire logged-out CLEANBI funnel because it ran before the paid gate and the free-quota gate.
---

# Abuse guards must not encode monetization policy

On a route with layered gates, the **order** determines which one the user
actually experiences. If an abuse guard runs first and is tuned to zero, every
downstream gate — including the one that sells — becomes unreachable dead code.

The CLEANBI analyze route runs, in order:

1. per-IP/user rate limit (abuse guard)
2. paid-gate branch that returns the purchase offers
3. monthly free-preview quota

Setting the free tier's rate limit to `0/day` to express "no free analysis, paid
gate only" rejected every anonymous visitor on request #1. They got a dead-end
"limit reached" toast — **no score and no offer**. The paid gate never ran.

**Why:** the intent ("free users shouldn't get a free analysis") was right, but
it was expressed in the wrong layer. Gates 2 and 3 already enforced it correctly
and gracefully. The rate limiter's only job is stopping abuse.

**How to apply:**
- Keep abuse guards permissive enough that a first-time visitor always reaches
  the gate that is supposed to serve them.
- Express monetization in the monetization gate, never in a rate limit.
- When a limit is deliberately 0, ask what the user *sees* — a dead end, or an
  offer?
- Watch for a mode flag that differs between dev and prod (here the paid gate
  defaulted `on` in dev, `off` in prod). A first-gate block hides the difference
  and breaks both environments identically, which makes it easy to miss.

**Related trap:** `limits?.perDay || 5` renders `5` when the configured limit is
`0`, because `0` is falsy — the error message then quotes a number unrelated to
the limit the user hit. Use `??` for any numeric config that can legitimately
be zero.
