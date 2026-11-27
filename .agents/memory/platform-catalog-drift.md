---
name: PLATFORM_CATALOG search drift
description: Why global search silently misses new product pages, and the rule to keep it in sync.
---

# PLATFORM_CATALOG drifts like VALID_FIRST_SEGMENTS

Global instant-search (the ⌘K / mobile search dialog, mounted sitewide in the header)
ranks results client-side off a hand-maintained array `PLATFORM_CATALOG` in
`client/src/components/GlobalSearch.tsx`. There is **no guardrail** tying it to the
real route table, so when a new product/page ships and nobody appends an entry, that
page becomes **unfindable in search on both mobile and desktop** — even though the
page itself works. Symptom seen in the wild: searching "blue whale" returned nothing.

**Why:** the catalog is the source of instant matches; the server full-text index
(`server/search-service.ts`) covers dynamic content (blogs/listings) but is not a
reliable backstop for static product pages.

**How to apply:** treat `PLATFORM_CATALOG` exactly like `VALID_FIRST_SEGMENTS` in
`server/vite-wrapper.ts` — every time you add a new SSR/product page, add a catalog
entry too (title, href verified against `client/src/App.tsx`, good keyword list, rank).
Scoring rewards exact-keyword and title-prefix matches, so include the user's natural
search phrase as a keyword. A route-vs-catalog sync test/script would prevent future
drift (not yet built as of 2026-06).
