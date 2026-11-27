---
name: Local crawl fetch quirks
description: Why bare fetch/curl against localhost:5000 pages fails (Clerk handshake loop + probe short-circuit) and how CI crawl scripts must fetch.
---

Scripts that crawl local pages (schema/JSON-LD, image hygiene, SSR checks) cannot use bare `fetch()` or plain `curl`:

1. **Probe short-circuit**: GET / returns a 2-byte "ok" to `Accept: */*` clients — always send `Accept: text/html`.
2. **Clerk dev handshake loop**: cookie-less clients get 307-redirected through `*.clerk.accounts.dev/v1/client/handshake` indefinitely. Node fetch fails with "redirect count exceeded"; plain curl gets an empty 307 body.

**How to apply:** use `scripts/lib/ci-fetch.mjs` (`fetchHtml`) in Node scripts — manual redirect following with a cookie jar — or `curl -fsSL -c jar -b jar -H "Accept: text/html"` in shell scripts. The shared self-boot server harness is `scripts/ci-server-harness.sh` (`ensure_server_ready`) with generic wrapper `scripts/ci-with-server.sh <cmd>`.

Also: `scripts/verify-ssr-blocks.sh` checks for SSR data blocks ("Live Market Snapshot", "Deal Velocity") that no longer exist anywhere in the restored source tree — a pre-existing content regression, so it can't be registered as a passing validation until the SSR block renderer is restored or the script retired.
