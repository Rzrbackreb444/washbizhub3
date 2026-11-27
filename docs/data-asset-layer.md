# WashBizHub Data Asset Layer

**Status:** scoped 2026-05-22. Not yet implemented. Ship in phases per "Implementation phases" below.

## Why this exists

WashBizHub is the only platform on earth that holds, in one database:

1. **35K+ scored laundromat locations** (CLEANBI 17-factor)
2. **Every pro-forma a serious buyer runs** (Deal Simulator inputs + outputs)
3. **Every acquisition memo + SBA packet ordered** (proven-intent buyers, real addresses)
4. **Every machine error code logged** through Service Guy AI
5. **Every equipment age/condition record** uploaded to Equipment Vault
6. **Every funding-matcher request** (which lender, which deal size, which credit profile)
7. **Every search and navigation pattern** across all of the above

This combination is **structurally impossible** for BizBuySell, LoopNet, Coin Laundry Association, or any equipment OEM to replicate. They have one slice; we have all seven.

This document defines how we **capture, aggregate, anonymize, and package** that data as:

- (A) A **defensible product moat** — features competitors literally cannot build
- (B) A **standalone revenue stream** — a Market Intelligence API priced for enterprise

---

## The four customer archetypes who will pay

| Buyer | What they pay for | Annual willingness-to-pay |
|---|---|---|
| **SBA lenders** (Live Oak, Newtek, BMO, Byline) | "Median real DSCR vs. projected DSCR by metro" — underwriting calibration | $25K–$100K/yr per lender |
| **Equipment OEMs** (Speed Queen, Continental, Dexter, Huebsch) | "Failure rate index by machine model, replacement velocity by region, competitor share by ZIP" | $50K–$250K/yr per OEM |
| **Commercial brokers + real-estate funds** | "Hot buyer pool within 50mi of my listing" + "ZIP heat index" | $300–$2K/mo per seat |
| **Insurance carriers** (Travelers, Liberty Mutual, niche programs) | Laundromat risk score by address (fire, flood, theft, equipment age) | $50K–$200K/yr |

Bottom-up TAM (US only): **$2M–$8M ARR** by year 3 if we just sign 8–15 enterprise contracts. The data is the moat; the contract sizes are large because each customer is replacing a $250K consulting engagement.

---

## What to capture (the inputs)

Everything below should be captured **as an event-stream first** (append-only, immutable rows) so we never lose raw signal to aggregation. Aggregates rebuild nightly.

### Tier 1 — already partly captured, needs hardening
| Source | Existing surface | Gap |
|---|---|---|
| CLEANBI scores | `analyses` table | No `cleanbi_score_events` log — we overwrite on re-score, losing time-series |
| Memo orders | `acquisition_memo_purchases` | Address logged but not normalized to ZIP/state for aggregation |
| SBA Lender Pack | `sba_lender_pack_purchases` | Same — no rollup |
| Simulator runs | currently in-memory / not persisted | **NOT CAPTURED** — biggest miss |
| Funding-matcher requests | logged to email only | **NOT CAPTURED** as structured rows |

### Tier 2 — not captured at all today
| Source | Why it matters | Cost to add |
|---|---|---|
| **Search-intent events** (every CLEANBI map pan, every search query, every address-detail view) | Buyer-intent heatmap. Anonymous OK. | 1 day |
| **Equipment Vault appraisals** (machine model + year + condition) | Equipment-age density map per ZIP. OEMs pay for this. | 0.5 day (already in DB, just needs aggregation) |
| **Service Guy error codes** (E-codes per machine model) | The only public dataset of laundromat-machine reliability. OEMs **must** have this. | 0.5 day (already logged, needs rollup) |
| **Memo outcome feedback** ("did you close this deal?") | Lets us measure CLEANBI predictive accuracy. The kill-shot for "trust us" data sales. | 2 days (post-purchase email + tiny form) |
| **Lender match → close-loop** (did matched lender fund?) | Lender attribution → rev-share possible | 1 day |

### Tier 3 — derived / computed
- **Predicted-vs-actual NOI variance** by ZIP (sim inputs vs eventual memo orders)
- **Buyer journey funnels** (CLEANBI → Sim → Memo → SBA close rate by source)
- **Equipment replacement leading indicator** (Service Guy E-code spikes → 90 days later Equipment Vault upgrade events)

---

## Schema additions (`shared/schema.ts`)

```ts
// 1. Event sink — every CLEANBI score, immutable
export const cleanbi_score_events = pgTable("cleanbi_score_events", {
  id: serial("id").primaryKey(),
  occurredAt: timestamp("occurred_at").notNull().defaultNow(),
  // PII isolation — userId nullable, address never stored, hash for dedupe
  userIdHash: varchar("user_id_hash", { length: 64 }),  // sha256(userId || salt) or null
  addressHash: varchar("address_hash", { length: 64 }).notNull(),  // sha256(normalized address)
  zip: varchar("zip", { length: 10 }).notNull().index(),
  state: varchar("state", { length: 2 }).notNull().index(),
  metro: varchar("metro", { length: 80 }).index(),
  scoreLetter: varchar("score_letter", { length: 2 }).notNull(),  // A+, A, B, ...
  scoreNumeric: integer("score_numeric").notNull(),  // 0-100
  factorBreakdown: jsonb("factor_breakdown"),  // the 17 sub-scores
  source: varchar("source", { length: 32 }).notNull(),  // "free", "pro", "api", "embed"
});

// 2. Simulator run event sink — every pro-forma run
export const simulator_run_events = pgTable("simulator_run_events", {
  id: serial("id").primaryKey(),
  occurredAt: timestamp("occurred_at").notNull().defaultNow(),
  userIdHash: varchar("user_id_hash", { length: 64 }),
  addressHash: varchar("address_hash", { length: 64 }),  // optional
  zip: varchar("zip", { length: 10 }).index(),
  state: varchar("state", { length: 2 }).index(),
  // Inputs (what the buyer thinks the deal looks like)
  askingPriceCents: bigint("asking_price_cents", { mode: "number" }),
  monthlyRevenueCents: bigint("monthly_revenue_cents", { mode: "number" }),
  monthlyExpenseCents: bigint("monthly_expense_cents", { mode: "number" }),
  rentCents: bigint("rent_cents", { mode: "number" }),
  sqft: integer("sqft"),
  ownerOperator: boolean("owner_operator"),
  // Outputs
  computedNoiCents: bigint("computed_noi_cents", { mode: "number" }),
  computedDscr: doublePrecision("computed_dscr"),
  computedIrr: doublePrecision("computed_irr"),
  sbaEligible: boolean("sba_eligible"),
});

// 3. Buyer-intent event log (search queries, map pans, listing views — anonymous OK)
export const buyer_intent_events = pgTable("buyer_intent_events", {
  id: serial("id").primaryKey(),
  occurredAt: timestamp("occurred_at").notNull().defaultNow(),
  sessionIdHash: varchar("session_id_hash", { length: 64 }),  // hashed session cookie
  eventType: varchar("event_type", { length: 32 }).notNull(),  // "search", "map_pan", "listing_view", "address_lookup"
  zip: varchar("zip", { length: 10 }).index(),
  metro: varchar("metro", { length: 80 }).index(),
  searchQuery: text("search_query"),  // raw text, no PII expected
});

// 4. Equipment health log (E-codes from Service Guy)
export const equipment_health_events = pgTable("equipment_health_events", {
  id: serial("id").primaryKey(),
  occurredAt: timestamp("occurred_at").notNull().defaultNow(),
  machineModel: varchar("machine_model", { length: 80 }).notNull().index(),
  manufacturer: varchar("manufacturer", { length: 40 }).notNull().index(),
  errorCode: varchar("error_code", { length: 16 }).notNull().index(),
  machineAgeYears: integer("machine_age_years"),
  zip: varchar("zip", { length: 10 }).index(),
  resolution: varchar("resolution", { length: 32 }),  // "self_repair", "tech_call", "replacement"
});

// 5. Daily aggregates (the salable product)
// Rebuilt nightly from event tables. k-anonymity floor: never emit a row where n < 10.
export const market_benchmarks_daily = pgTable("market_benchmarks_daily", {
  id: serial("id").primaryKey(),
  asOfDate: date("as_of_date").notNull().index(),
  geoLevel: varchar("geo_level", { length: 16 }).notNull(),  // "zip", "metro", "state", "national"
  geoKey: varchar("geo_key", { length: 80 }).notNull().index(),
  // CLEANBI rollup
  cleanbi_n: integer("cleanbi_n").notNull(),
  cleanbi_median_score: doublePrecision("cleanbi_median_score"),
  cleanbi_pct_a_grade: doublePrecision("cleanbi_pct_a_grade"),
  // Simulator rollup (what buyers think)
  sim_n: integer("sim_n").notNull(),
  sim_median_dscr: doublePrecision("sim_median_dscr"),
  sim_median_asking_per_sqft: doublePrecision("sim_median_asking_per_sqft"),
  // Buyer-intent rollup
  intent_n_unique_sessions: integer("intent_n_unique_sessions"),
  intent_heat_index: doublePrecision("intent_heat_index"),  // 0-100, vs national median
  // Equipment rollup
  equip_top_failure_code: varchar("equip_top_failure_code", { length: 16 }),
  equip_replacement_velocity: doublePrecision("equip_replacement_velocity"),  // events/1000 households/yr
});
```

---

## API surfaces (the product)

### A) Internal use (free, powers our own product moat)

- `GET /api/intelligence/zip/:zip` — "what does this market look like?" Shown on every CLEANBI result, every listing page, every memo. **Free, drives engagement.**
- `GET /api/intelligence/equipment-health/:manufacturer/:model` — shown in Service Guy + Equipment Vault. **Free, drives stickiness.**
- `GET /api/intelligence/buyer-pool?zipRadius=...&minCleanbi=B` — shown to verified brokers, paywalled at $299/mo Broker tier. **Existing tier; adds value.**

### B) External use (paid, sold as enterprise)

Bundle these under `/api/v1/intelligence/*` behind an API-key middleware:

| Endpoint | Pricing | Buyer |
|---|---|---|
| `GET /api/v1/intelligence/markets/:geoLevel/:geoKey` | $499/mo per workspace | Real-estate funds, brokers |
| `GET /api/v1/intelligence/lender-calibration?zip=...` (median real DSCR vs sim DSCR) | $25K–$100K/yr enterprise contract | SBA lenders |
| `GET /api/v1/intelligence/equipment-reliability?manufacturer=...&model=...` | $50K–$250K/yr enterprise contract | OEMs |
| `GET /api/v1/intelligence/risk-score?address=...` | $0.10 per call OR enterprise tier | Insurance carriers |

All external endpoints: **k-anonymity floor = 10**. Never return a benchmark computed from fewer than 10 distinct events.

---

## Privacy & legal guarantees (non-negotiable)

1. **No PII ever leaves an aggregate.** Address strings are SHA-256 hashed at write time; ZIP/metro/state are the only geographic precision that can leave the system.
2. **User IDs are hashed with a per-environment salt.** Even an internal data leak can't deanonymize.
3. **k-anonymity floor = 10.** Aggregator rejects any rollup row backed by <10 events. (Equipment-reliability needs higher: k=20.)
4. **Opt-out path:** every paid user can request data deletion via `/account/data-deletion` — purges all event rows tied to their `userIdHash`.
5. **Terms of Service update:** new clause "Aggregated, de-identified usage may be analyzed and licensed to third parties; no individual data is ever sold or shared." Get a privacy lawyer to confirm before any external sale.
6. **GDPR / CCPA:** since we hash on ingest and never store raw PII in event tables, both regimes are satisfied. Aggregate data is not personal data.
7. **Independent audit.** Before first enterprise contract, get a one-page SOC-2-lite letter from an auditor confirming the k-anonymity floor and hash flow.

---

## Implementation phases

### Phase 1 — Capture (1 week)
Goal: stop losing raw signal. Every analysis, simulator run, search, error code now writes an event row.

- [ ] Add 4 event tables to `shared/schema.ts` (`cleanbi_score_events`, `simulator_run_events`, `buyer_intent_events`, `equipment_health_events`)
- [ ] `npm run db:push`
- [ ] Add capture writes at 4 sites:
  - `server/services/cleanbi-score-service.ts` — after every score
  - `server/simulator/engine.ts` — after every run
  - `server/routes/cleanbi-explorer-routes.ts` — on map pans + searches
  - `server/routes/service-guy.ts` — on every error-code lookup
- [ ] Verify: query each table after a manual test of each flow

### Phase 2 — Aggregate (1 week)
Goal: nightly job rebuilds `market_benchmarks_daily` from event tables with k-anonymity.

- [ ] Add `market_benchmarks_daily` table
- [ ] Add `server/jobs/rebuild-benchmarks.ts` (BullMQ, runs 3am UTC daily)
- [ ] k-anonymity floor enforced at aggregate-query time
- [ ] Backfill from any existing historical data (analyses, purchases) where possible

### Phase 3 — Internal use (1 week)
Goal: the moat features competitors can't copy.

- [ ] `GET /api/intelligence/zip/:zip` — wire into CLEANBI result page sidebar ("Your ZIP vs. peers")
- [ ] `GET /api/intelligence/equipment-health/:manufacturer/:model` — wire into Service Guy result + Equipment Vault page
- [ ] Simulator gets a "Your DSCR vs. what real buyers project in your ZIP" comparison

### Phase 4 — External product (2 weeks)
Goal: a single enterprise contract that pays for everything.

- [ ] API-key middleware + plan-based rate limiting
- [ ] `GET /api/v1/intelligence/*` family
- [ ] Pricing page (logged-out-only) at `/intelligence-api` with three plans + "Contact sales" CTA
- [ ] Sales kit: 1-page market-sizing PDF, sample CSV deliverable, SOC-2-lite letter, ToS amendment
- [ ] First-customer target list: Live Oak SBA, Speed Queen, Continental Girbau, Coin Laundry Association

### Phase 5 — Close-the-loop signal (ongoing)
Goal: prove our data predicts reality, so contracts renew at higher prices.

- [ ] 90-day post-memo email: "did you close on this deal? what's your actual revenue?"
- [ ] 1-year post-CLEANBI email: "what's the actual NOI of the location you scored?"
- [ ] Tie funder responses back to predicted-vs-actual delta in aggregates

---

## Existing assets to reuse, not rebuild

- `server/lib/analytics-events.ts` already has `logEvent()` — extend it, don't replace
- `server/services/cleanbi-score-service.ts` is the central scoring entry — best ingest point for `cleanbi_score_events`
- `acquisition_memo_purchases` already carries address — use for sim-vs-memo close-loop signal
- BullMQ is already in the stack — use for the nightly aggregator job

---

## What this becomes if we ship it

- **Year 1:** $500K–$1.5M ARR from 4–6 enterprise contracts. SBA lenders first (most acute pain).
- **Year 2:** $2M–$5M ARR with OEMs + insurance added. Real defensible moat.
- **Year 3:** acquisition target for industry data co's (Statista, ATTOM, CoStar). 8–12× ARR multiple.

The dataset is the company. Every CLEANBI score, every simulator run, every error code logged today compounds the moat. The platform features ($149/mo Pro, $129 Memos) become the user-acquisition funnel that feeds the dataset. The dataset becomes the durable revenue.
