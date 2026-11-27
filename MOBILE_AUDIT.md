# Mobile Audit — WashBizHub at 400px

**Date:** May 4, 2026  
**Method:** Headless Chromium captures of 10 highest-traffic public pages at 400×720, supplemented by static class inspection.  
**Screenshots:** `screenshots/mobile/*.png`

---

## CRITICAL — fix before any mobile launch

### M-C1. Mobile users have no navigation menu on any page
Every screenshot shows only the WashBizHub logo in the header. The desktop nav (Buy/Funding/Own/Sell/Learn/Community/Pricing) is hidden below `md:` breakpoint, but **no hamburger replacement is visible** on any of the 10 pages tested.

- **Impact:** A first-time mobile visitor cannot reach Pricing, Sign In, Sitescore, Funding, anything. They must leave the site or guess URLs.
- **Files:** `client/src/components/Header.tsx` (or whichever the global header is)
- **Fix:** Render a `<Sheet>` (shadcn) hamburger trigger when `< md`. Mirror the existing desktop nav structure inside.

### M-C2. H1 hero text is being cut off right edge on 8 of 10 pages
Pages affected: `/`, `/sitescore`, `/pricing`, `/cleanbi-explorer`, `/customers`, `/free-grade-for-video`, `/service-guy`, `/machine-scanner`.

Examples (visible in screenshots):
- Home: "Score Any Location. **Before You** [cut]"
- SiteScore: "Grade Any Address... In **3** [cut] Seconds."
- Pricing: "One platform. Every **tool** [cut] need."
- CleanBI Explorer: "SCORE ANY ADDRESS IN 30 **SECON** [cut]"
- Customers: "People actually **usi** [cut] WashBizHub"
- Service Guy: "Diagnose your washer or dryer in **3** [cut] seconds"
- Free-grade: "Get a free **$99 CLEANE** [cut] report"
- Machine Scanner: "Scan. Appraise. Validate. **Negotiate** [cut]"

- **Root cause:** `text-6xl`/`text-7xl`/`text-8xl` applied without aggressive responsive step-down. (90 occurrences of `text-6xl`+ across `client/src/pages/`).
- **Fix pattern:** `text-3xl sm:text-5xl lg:text-7xl` with `break-words` on the H1 wrapper. Or wrap the gold accent words in `<span class="block">` so they wrap to a new line at narrow widths.

---

## HIGH — visibly broken UX on common interactions

### M-H1. Form inputs and CTAs overflow the viewport
- `/sitescore` — "Property Address" input extends past right edge
- `/jobs` — "All Types" filter dropdown is half off-screen, "Search jobs" input fits but filter row doesn't wrap
- `/service-guy` — tab strip ("Codes / AI / Repair / Equip…") overflows; "Equipment" cut off
- `/free-grade` — stats card "< 24 hrs" extends off right edge

- **Fix:** wrap filter rows in `flex-wrap gap-2`; make tab strips horizontal-scrollable (`overflow-x-auto`) or stack vertically on mobile.

### M-H2. Sticky "Score Location" / "Get Started" floating CTAs cover content
Visible on `/sitescore`, `/cleanbi-explorer`, `/service-guy`, `/my-laundromat`, `/machine-scanner`. The teal pill in the bottom-right covers part of the actual form below, especially when virtual keyboard opens.

- **Fix:** hide the floating CTA when an input on the page is focused, OR move it to the top-right corner on mobile only.

### M-H3. Hero stat row uses justify-between without flex-wrap
`/pricing` shows "RATED 4.9 / 5 from buyer" cut off — the 4-stat row (`THIS WEEK / RATED / GUARANTEE / TRUSTED BY`) has only 2 visible columns at 400px and the right column is sliced.

- **Fix:** add `flex-wrap` and `gap-y-3` to the parent. (Per universal design guidelines: "Horizontal flex rows that have justify-* should ALWAYS include flex-wrap.")

---

## MEDIUM — polish issues

### M-M1. Pricing comparison table uses intentional horizontal scroll
`pricing.tsx:1177` wraps a `min-w-[480px]` table inside `overflow-x-auto -mx-4`. This works but is non-obvious — users may not realize they can scroll. Consider adding a "← swipe to compare →" hint above.

### M-M2. Hero `<Card>` on `/` partially cut off below the fold
The "LIVE CLEANBI REPORT" card for "4521 W Irving Park Rd" stretches off the right edge of the screen at ~400px. The card itself is well-designed but the parent grid doesn't stack on mobile.

- **Fix:** check the hero grid in `client/src/pages/home.tsx` — should be `grid-cols-1 lg:grid-cols-2`.

### M-M3. 50 page files use `overflow-x-auto`/`overflow-x-scroll`
That's a lot of intentional horizontal scroll surfaces. Most are tables (legit). But several may be hiding layout debt — worth a sweep after the H1 + nav fixes.

### M-M4. 4 page files hide content below `md:` (`hidden md:block`)
- `size-guides-hub.tsx` (4 instances), `distributor-command-center.tsx` (3), `compare-listings.tsx` (3), `service-guy-ai.tsx` (2).
- Verify mobile users get equivalent functionality, not just a stripped page.

---

## What's actually working on mobile
- `/jobs` lays out cleanly above the fold (apart from filter overflow). Breadcrumbs, "FREE TO POST" badge, and "Post a Job" CTA all readable.
- `/my-laundromat` empty state ("Sign in to your dashboard" + "Try Demo Mode") is properly stacked and tap-friendly.
- `/customers` body copy and the trust strip ("Reviews displayed only after submitter approval • 0 video testimonials • 0 verified purchases") are perfectly sized.
- Logo, header background, and color contrast hold up everywhere.

---

## Recommended fix order

1. **M-C1** (nav) — 1 file change, unblocks everything else
2. **M-C2** (H1 sizing) — global pattern fix, hits 8 pages
3. **M-H1** (form/CTA overflow) — page-by-page touch-up, ~6 pages
4. **M-H2** (floating CTA on input focus) — single component
5. **M-H3** (flex-wrap on stat rows) — pricing.tsx + 2-3 others
6. Polish (M-M1 to M-M4) — non-blocking
