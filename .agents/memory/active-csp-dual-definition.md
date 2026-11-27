---
name: Active CSP is security-middleware.ts, not helmet
description: Which CSP header actually wins when both helmet and a custom header-setter run, and what Clarity needs.
---

The app sets Content-Security-Policy in TWO places:
- `server/index.ts` via `helmet({ contentSecurityPolicy })`
- `server/security-middleware.ts` via `res.setHeader('Content-Security-Policy', ...)`

**`security-middleware.ts` is the EFFECTIVE CSP** because it runs AFTER helmet and overwrites the header. When a resource is CSP-blocked in the browser, edit the allowlist in `security-middleware.ts` first (helmet is mostly redundant/weaker). Keep both in sync to avoid drift if middleware order ever changes.

**Why:** Microsoft Clarity was blocked even after adding it to helmet's scriptSrc — the security-middleware header was overwriting helmet's.

**How to apply:** Microsoft Clarity needs BOTH `https://www.clarity.ms` (loader) AND `https://scripts.clarity.ms` (main script, e.g. `/0.8.64/clarity.js`) in `script-src`, plus `https://*.clarity.ms` and `https://c.bing.com` in `connect-src`. Adding only the loader domain passes the first request but the main script still 403s on CSP.

Note: verifying CSP via `curl http://localhost:5000/` does NOT work — `GET /` short-circuits to a 2-byte "ok" probe response for non-real-browser clients, bypassing the HTML/CSP path. Use a browser screenshot and read the console CSP violation, not curl headers.
