---
name: Headless DOM verification
description: How to do below-the-fold browser verification when browser-use CLI is unavailable, plus CLEANBI rate-limit gotchas in dev.
---

**Rule:** The `browser-use` CLI is not installed and the npx build fails with `ERR_DLOPEN_FAILED`. For SPA verification beyond the top viewport, use the nix chromium binary directly:

```
CHROME=$(ls -d /nix/store/*chromium-1*/bin/chromium | head -1)
$CHROME --headless=new --no-sandbox --disable-gpu --virtual-time-budget=25000 --dump-dom "$URL" > /tmp/dom.html
# or --window-size=1280,3000 --screenshot=/path.png for a tall visual
```

Then grep `data-testid` attributes to assert which UI states rendered.

**Why:** The Screenshot tool only captures the top viewport; paywall/overlay bugs live below the fold.

**How to apply:**
- Anonymous/free CLEANBI explorer calls burn the 3/day per-IP allowance; `DELETE FROM rate_limit_log WHERE endpoint LIKE 'cleanbi-explorer%'` between runs or the page shows "Daily Limit Reached" and the test is invalid.
- Seed test purchases in `report_purchases` with `status='completed'` (not `'paid'`) — `/api/report-access` only accepts `completed`, while `/analyze` accepts both.
