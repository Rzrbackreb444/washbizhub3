---
name: VALID_FIRST_SEGMENTS audit
description: How to detect and fix first-segment drift between App.tsx routes and the server-side SSR allowlist.
---

`server/vite-wrapper.ts` keeps a hand-maintained `VALID_FIRST_SEGMENTS` Set. Any URL whose first path segment is not in this Set returns 404 from SSR — even if a React `<Route>` exists for it. Drift accumulates whenever new pages land in `client/src/App.tsx` without a parallel edit here.

**Why:** SSR rejects unknown segments before client routing can match. A real React page returns a hard 404 to crawlers (and to GSC) until the segment is added.

**How to apply:** when GSC reports unexplained 404s, or when adding any new top-level page, diff the actual app routes against the Set:

```sh
rg -oP 'path="/\K[^"/:]+' client/src/App.tsx | tr '[:upper:]' '[:lower:]' | sort -u > /tmp/real.txt
sed -n '/VALID_FIRST_SEGMENTS = new Set/,/^]);/p' server/vite-wrapper.ts \
  | rg -oP '"[^"]+"' | tr -d '"' | tr '[:upper:]' '[:lower:]' | sort -u > /tmp/valid.txt
comm -23 /tmp/real.txt /tmp/valid.txt
```

Then add any segment that has a real Route in App.tsx. Nested paths (e.g. `/admin/document-orders`) are covered by their top-level segment (`admin`); only the first segment matters.
