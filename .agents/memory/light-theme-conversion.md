---
name: Light theme conversion — homepage + nav
description: Aug 2026 rebrand from dark navy to light (white/navy/teal). What was changed, what remains, and the asset alias gotcha.
---

# Light Theme Conversion

## What was done (Aug 2026)
- `navy` constant in home.tsx updated from `#09152B` → `#1D3461` (brand navy from logo)
- `navy` constant in HeroCleanbiPhone.tsx updated same way
- All dark section backgrounds in home.tsx flipped to white / #F1F5F9
- MegaMenu.tsx nav flipped to white bg with navy text and teal accents
- New colored logo: `attached_assets/wbh-logo-light.png` (copied from uploaded brand asset)
- New favicon: `client/public/favicon.png` (washer icon with teal pin)

## Color palette for light theme
- Background sections: `white` or `#F1F5F9` (alternating)
- Primary text: `#1D3461` (brand navy)
- Accent 1: `#2BB5B2` (teal — CTAs, kickers, underlines)
- Accent 2: `#C8A661` (gold — kept as secondary accent)
- Borders: `#E2E8F0`

## Critical asset alias gotcha
`@assets` in Vite resolves to `attached_assets/` (NOT `client/src/assets/`).
Any image imported as `@assets/foo.png` must live in `attached_assets/foo.png`.

## What still needs the light treatment
415 files (265 pages + 150 components) still have hardcoded dark colors (`#09152B`, `#0A1628`, `#071020`, `#0B1A33`). The homepage and nav are done. Interior pages need page-by-page conversion.

**Why:** The inline `style={{ background: "#09152B" }}` pattern is not affected by CSS variables or Tailwind dark mode class — must be edited per-file.
