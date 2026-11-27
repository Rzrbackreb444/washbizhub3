---
name: Founder name is Nick
description: The founder of WashBizHub is Nick, NOT "Matthew Smith". Any "Matthew Smith" reference in customer-facing copy is a stale placeholder.
---

## Rule
The founder / signer of hand-touched deliverables (Landlord Prospectus, Project Binder, founder cover letters, intake/revision calls) is **Nick**. NOT "Matthew Smith".

**Why:** The codebase was seeded with "Matthew Smith" as a placeholder founder name across product pages, PDFs, emails, and Stripe product descriptions. Corrected 2026-05-28 per the founder. Do not reintroduce "Matthew Smith" in any customer-facing copy.

## How to apply
- New copy referencing the founder: use **Nick** (surname can be added on explicit request — not currently set).
- "3rd-generation laundromat owner" framing is correct and stays. Just swap the name.
- Exceptions (do NOT touch): `server/seed-real-listings.ts` contains "Matthew S. Gutta, Esq." — a real third-party broker, not the founder. Leave it. `attached_assets/content-*.md` also contain unrelated "Matthew" references.
