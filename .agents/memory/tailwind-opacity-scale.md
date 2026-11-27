---
name: Tailwind opacity steps must be multiples of 5
description: Colour-opacity utilities like text-white/72 are silently dropped in this project, making text invisible on the dark UI — how to spot and avoid it.
---

# Colour-opacity utilities only generate in multiples of 5

This project's Tailwind build (v3.4.x) emits colour-opacity utilities **only for
multiples of 5**. Verified by building the CSS and enumerating what exists:

```
text-white/{10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95}
```

Any other step — `/72`, `/38`, `/28`, `/22`, `/18`, `/12`, `/8`, `/3` — produces
**no CSS rule at all**. The class silently does nothing.

**Why this is dangerous here:** most of this app's surfaces are dark navy. When a
`text-white/NN` class is dropped, the element falls back to the *inherited body
colour* — `rgb(19, 38, 57)`, a dark navy — so the text becomes effectively
invisible against its own background. There is no build warning, no console
error, and no lint failure. It looks fine in code review and disappears on screen.

This has already shipped twice unnoticed: the flagship $79 offer description on
the CLEANBI paywall, and most of the instructional copy on the password-reset
page (subtitle, small print, footer, and three input placeholders).

**How to apply:**
- Only ever use multiples of 5 in `text-*/NN`, `bg-*/NN`, `border-*/NN`, `placeholder:text-*/NN`.
- If you genuinely need an off-scale value, use bracket notation — `text-white/[0.72]`
  or `bg-white/[0.035]` — which always generates correctly. The codebase already
  uses `bg-white/[0.05]` and `border-white/[0.07]` successfully.
- To audit: `rg -no "[a-z-]*(white|black)/[0-9]+" client/src --no-heading | awk -F'/' '{if ($NF % 5 != 0) print}'`
- `bg-*` and `border-*` failures are cosmetic (a missing tint or hairline). `text-*`
  failures hide content outright — always fix those first.

**Verification trick:** don't trust the screenshot alone; a dropped class looks
like a blur/ghosting artifact. Read the *computed* colour. `rgb(19, 38, 57)` on a
dark card means the class was dropped, not that the opacity is low.
