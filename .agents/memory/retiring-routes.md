---
name: Retiring a route cleanly
description: How to retire/redirect an old SPA path without serving a 404 to direct hits and crawlers.
---

# Retiring a route cleanly

When you kill an old page (e.g. `/vendor-spotlight` → `/vendors`), do NOT rely on
an SPA `<Redirect>` in App.tsx alone.

**Why:** `getHttpStatus()` (server/vite-wrapper.ts) returns HTTP 404 for any first
segment not in `VALID_FIRST_SEGMENTS`. If you remove the segment from that
allowlist, a direct hit / crawler fetch gets a real 404 *before* the SPA ever
loads to run the client-side `<Redirect>`. Result: broken retirement, GSC 404s.

**How to apply:** Retire the path with a server-side 301 in
`server/seo-middleware.ts` → `CANONICAL_REDIRECTS` (`"/old": "/new"`), then you can
safely drop the segment from `VALID_FIRST_SEGMENTS` and delete the page + lazy
import. The redirect middleware runs before SPA serving, so it 301s cleanly.

**Trap:** CANONICAL_REDIRECTS is a 301 trap — only add a path here once NOTHING
else owns it (no active React `<Route>`, no POST form). Verify the page and its
`<Route>`/lazy import are gone first. Also sweep `server/ssr-meta.ts`,
`server/sitemap.ts`, `server/seo/route-registry.ts`, and any bulk-index script for
stale references to the retired path.
