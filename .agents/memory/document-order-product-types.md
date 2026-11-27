---
name: document-order product types
description: Adding a new document_orders product type requires touching several scattered single-type checks, not just the CONFIGS table.
---

Document-order products (Landlord Prospectus, its Founder-Reviewed sibling, Project Binder) all share one `CONFIGS` table in `server/fulfillment/document-orders.ts` and one checkout/verify/webhook path. Adding a new productType (or a sibling tier of an existing one) means the central config is NOT enough — several places hardcode a single `productType === 'x'` / `product_type = 'x'` check that silently misclassifies the new type:

- `server/routes/account-reports.ts` — `isLandlord` branch decides the `/my-reports` label + kind; an unhandled type falls through to "Project Binder".
- `server/routes/me-next-cta.ts` — the `has_landlord_prospectus` EXISTS subquery; a sibling type won't count as owned, so the buyer gets re-pitched.
- `server/index.ts` webhook + `server/routes/admin-document-orders.ts` regenerate dispatch — must include the new type (these use `||` chains).

**Why:** when the instant Landlord Prospectus gained a `landlord_prospectus_founder` sibling, the founder purchases showed up as "Project Binder" in My Reports and weren't counted in the funnel CTA because these checks were missed.

**How to apply:** when adding/forking a document-order product type, grep for the existing type string across `server/` and update every single-type comparison to include the new one — don't trust that the shared CONFIGS covers it.

Also: `server/fulfillment/document-orders.ts` does a paid-state CAS update using `and(...)` and `sql\`...\``; keep those in the `drizzle-orm` import (the file historically imported only `eq`, and tsx boots fine without them since fulfillment isn't exercised at startup — the ReferenceError only fires at purchase time).
