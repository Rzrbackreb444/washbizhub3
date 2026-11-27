---
name: Legacy path redirects drop redirect_url before the SPA can help
description: The server's canonical 301 runs before React boots, so fixing a redirect-param bug only in the router leaves the common case broken.
---

# Server canonical redirects run before the SPA

Legacy auth aliases (`/login`, `/auth`, `/signin`, `/signup`) are redirected to
the canonical Clerk routes in **two** places: `canonicalRedirectMiddleware` in
`server/seo-middleware.ts`, and a router-level guard in `App.tsx`.

The server 301 fires **before the SPA boots**. A direct hit — stale link, old
email, bookmark, external backlink — never reaches the router. So a
query-preservation fix applied only on the client silently misses the majority
case.

**Why:** these redirects discarded the query string, so any `redirect_url`
attached to a legacy path was lost and the user signed in only to land on the
homepage instead of the tool they came from.

**How to apply:** when fixing anything about redirect behavior for a path that
exists in both layers, fix both, and test the server layer by driving the
middleware with a mock req/res — source-text assertions cannot see this bug.

Two non-obvious requirements when forwarding a return destination:

- **Validate it as an internal path.** Reflecting `redirect_url` unchecked turns
  a trusted canonical redirect into an **open redirect** — a phishing bounce off
  your own domain. Reject absolute URLs, any scheme, protocol-relative `//host`,
  backslash variants browsers normalize to `//`, and control characters.
- **Use 302, not 301, when the destination carries a parameter.** A permanent
  redirect lets a browser or CDN cache one visitor's `redirect_url` and replay it
  for everyone hitting that legacy path. Keep the 301 for the bare path so SEO
  consolidation still works.

**Put the validator in `shared/`, not in the middleware.** Because the same
request can be served by either layer, a validator that lives only on the server
is bypassed whenever the SPA handles the route. A client helper that copies
`window.location.search` verbatim re-opens the hole the server just closed. One
shared implementation, both consumers.

**Strip sensitive query params before they reach the identity provider.** A
return path is often built from `pathname + search`, which quietly forwards
whatever is in the URL (here: a user's home/target address) into the auth
journey, browser history, and referrer headers. Keep an explicit deny-list and
restore that state from localStorage instead.

**Do not "fix" Clerk's redirect handling itself.** Clerk reads `redirect_url`
from the query natively; adding `forceRedirectUrl` *overrides* it and breaks the
canonical journey. There is a test suite pinning this.
