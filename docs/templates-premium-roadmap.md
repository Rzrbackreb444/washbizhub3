# Templates → Premium Tools Roadmap

**Status:** Plan only. Not yet implemented. Created Nov 2026.
**Owner decision needed before building:** which template to convert first (recommendation: Lease Red Flag Analyzer).

---

## The honest diagnosis

Today the Template Vault has 14 SKUs priced $19–$199, mostly static PDFs and Excel files. That puts them in Etsy/Gumroad territory ($7–29 for "laundromat business plan template"), so the format caps the price regardless of how good the content is.

Meanwhile WashBizHub sits on data nobody else has: CLEANBI scores, the equipment vault, real EBITDA comps, utility-bill intelligence, market data. **The templates use none of it.** That's why they feel like the cheap stepchild of the $99 Acquisition Memo and $499 Doctrine Academy instead of a ladder up to them.

Two-line summary:
1. Static files are a commodity. Tools that produce custom files are not.
2. The catalog has too many cheap SKUs and no premium tier.

---

## The 5-move plan

### Move 1 — Convert static templates into interactive tools

The pattern: input → custom output. Same content, 2–3× the price.

| Today (static) | Premium version | Today $ | New $ |
|---|---|---|---|
| Lease Red Flag Checklist PDF | Paste lease text → AI flags 50 traps with severity + negotiation script for *your* lease | $49 | $99 |
| 5-Year Investment Pro Forma (Excel) | Enter address → auto-builds proforma from CLEANBI utility intel + local labor/water rates | $79 | $149 |
| Utility Bill Forensics (Excel) | Upload 12mo of seller's bills → auto-flags revenue claims that don't match water/gas | $49 | $129 |
| Letter of Intent Template | Address + offer terms → custom LOI with the contingencies that match the red flags found | $29 | $79 |
| Employee Handbook Template | Pick state + store size → generates compliant handbook with state-specific labor rules | $49 | $99 |
| AI Business Plan Generator | Already AI — keep, bundle into Buyer Pack | $99 | $99 |
| WDF Pricing & Revenue Optimizer | Address → real local pricing benchmarks + route-volume model | $39 | $89 |
| Equipment Age & CapEx Planner | Pull from Equipment Vault → 5-yr replacement schedule for *this* store | $39 | $99 |

### Move 2 — Restructure 14 SKUs into 3 bundles + 1 all-access

A buyer staring at 14 prices decides nothing. Collapse to:

- **Buyer's Toolkit — $249** — LOI tool + Lease Analyzer + Utility Forensics + Pro Forma builder
- **Operator's Toolkit — $199** — WDF Optimizer + Maintenance Log + Employee Handbook generator + Marketing Kit
- **Seller's Toolkit — $149** — Listing Package + Broker Agreement + Exit Valuation
- **Complete Vault — $499** — everything, plus 1 year of Pro

The $499 Complete Vault matches the Doctrine Academy price point, which makes the Academy itself look like a steal (templates + 12 chapters + workshop + 1yr Pro for the same money).

### Move 3 — Add the missing top tier: Done-For-You

Same templates, but a human (or AI + reviewer) fills it in for one specific deal.

- **Lease Audit — $299** — send your draft lease, get back marked-up red flags + negotiation memo
- **Custom Acquisition Workbook — $499** — full LOI + proforma + due-diligence checklist for one address
- **Buyer's Concierge Pack — $799** — everything above + 30min consult

Multi-AI orchestration is already built (it powers the Acquisition Memo). This is repackaging it, not building new pipelines.

### Move 4 — Earn the price with proof

Every premium template page needs:
- A **real watermarked sample output** on a real address (740 Myrtle Brooklyn) — not a feature list, the actual deliverable
- "Used in $X of closed deals" stat pulled from purchase data when available
- A side-by-side: "What you get for $7 on Etsy" vs "What you get here"

### Move 5 — Cross-sell at peak intent

These are 30–60% conversion moments because the buyer is already in deal mode:

- After Acquisition Memo purchase → "Add Lease Analyzer for $79" (was $99)
- After SBA Pack purchase → "Add Pro Forma builder for $99"
- Inside any CLEANBI report → "Turn this score into a Business Plan for $79"

---

## What to skip

- **Don't add more templates.** Cut to 8–10 great ones; kill the rest or roll into bundles only.
- **Don't price below $49.** Sub-$49 makes the whole catalog feel cheap. The $19 Broker Disclosure should be a free lead magnet, not a paid SKU.
- **Don't convert all 14 at once.** Pick the 2 highest-leverage ones, prove the format, then convert the rest.

---

## Recommended sequencing

**Phase 1 — Validate the model (1–2 weeks)**
1. Convert **Lease Red Flag Checklist** → interactive Lease Analyzer at $99
   - Paste-text-in / get-custom-PDF-out flow
   - AI scoring against the existing 50-trap framework
   - Stripe checkout (uses existing report-purchase plumbing)
   - Most pieces exist: PDF gen, Stripe, paywall, AI orchestration
2. Run for 2 weeks. Compare conversion + revenue vs. the old $49 PDF.

**Phase 2 — Roll out the rest (if Phase 1 wins)**
3. Convert Pro Forma Builder ($149) — pulls from CLEANBI for the address
4. Convert Utility Forensics ($129) — file upload + analysis pipeline
5. Convert Business Plan Generator (already AI, just reprice + bundle)
6. Restructure SKU page into the 3 bundles + 1 all-access
7. Wire cross-sells from Memo / SBA Pack / CLEANBI report receipts

**Phase 3 — Top tier (after Phase 2 ships)**
8. Stand up Done-For-You Lease Audit at $299 (manual queue first, automate after)
9. Add Custom Acquisition Workbook at $499
10. Bundle in 30min consult slot for $799 Concierge Pack

---

## Files this will touch when we build

- `client/src/pages/template-vault.tsx` — restructure into bundles + new pricing
- `client/src/pages/templates.tsx` — same
- New: `client/src/pages/tools/lease-analyzer.tsx` (Phase 1 proof of concept)
- New: `server/routes/lease-analyzer.ts` — AI scoring endpoint
- `server/report-purchase-routes.ts` — extend to handle tool-output deliverables
- `shared/subscription-tiers.ts` — add new tool prices to single source of truth
- Stripe — create new products for Lease Analyzer ($99), bundles ($249/$199/$149/$499), Done-For-You tier ($299/$499/$799)

---

## Decisions still open

- Which template gets converted first? (Recommendation: Lease Analyzer — clearest input/output, existing 50-trap framework, lowest build risk.)
- Should the old $49 PDFs stay sold alongside the new $99 tool versions, or be retired?
- Done-For-You tier: pure-AI, AI + human review, or human-only? Affects margin and turnaround time.
