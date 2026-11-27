# WashBizHub Disclosure & Brand-Separation Framework

**Why this exists:** WashBizHub publishes "objective" CLEANBI scores, writes Acquisition Memos, and recommends action — and (starting Q2) also sells equipment, parts, reconditioning, and originates financing. Sophisticated buyers and brokers will sniff for bias the moment those revenue lines go live. This framework gets ahead of that perception so it becomes a trust asset, not a liability.

**The Berkshire/Costco model:** Independent editorial layer + transparent commercial layer + obvious customer-first incentive structure = trust compounds instead of erodes.

---

## 1. Entity & Brand Architecture

| Layer | Brand | Legal entity (recommended) | Public positioning |
|---|---|---|---|
| Data + software | **WashBizHub** | WashBizHub LLC | "Independent intelligence for the laundromat industry" |
| Equipment sales | **WashBizHub Equipment** (or sub-brand TBD) | Separate LLC, common ownership | "Distributor & reconditioner — Blue Whale, used, retooling" |
| Service & install | **WashBizHub Service** | Same as Equipment LLC or separate | "Installation, preventive maintenance, repair" |
| Financing arm | **WashBizHub Capital** (or partner-branded) | Separate LLC or licensed partnership | "Acquisition financing referrals & origination" |
| Education | **Doctrine Academy** (sub-brand of WashBizHub) | WashBizHub LLC | Already live |
| Community | **78K FB Group** | n/a | Already live |

**Why separate entities matter:**
1. A reconditioning warranty dispute can't taint the data brand.
2. Lender partners require clear chain of compliance.
3. Future acquirer can buy parts of the stack separately at higher multiples.
4. Liability isolation between physical operations (shop) and digital products.

---

## 2. The Disclosure Statement (publish on every relevant page)

> **How WashBizHub makes money — and why your CLEANBI score is still independent.**
>
> WashBizHub operates four related businesses: (1) data & software (CLEANBI, Acquisition Memos, Pro dashboards), (2) WashBizHub Equipment (new equipment distribution and used machine sales), (3) WashBizHub Service (installation, reconditioning, maintenance), and (4) WashBizHub Capital (acquisition financing referrals).
>
> **The data layer is independent.** CLEANBI scores, Acquisition Memos, SBA Lender Packs, valuations, and Hood Reports are produced by the same 17-factor methodology regardless of whether you ever buy equipment, service, or financing from us. We will recommend competitor equipment when it is the right fit. We will tell you not to buy a location even when buying it would generate fees for us downstream.
>
> **When we earn from your purchase, we say so.** If a recommendation in your Memo or dashboard could result in revenue for one of our other entities, that line is clearly tagged as a "WashBizHub Equipment" or "WashBizHub Capital" recommendation. Independent third-party alternatives are listed alongside.
>
> **Your data stays yours.** Information you provide for a CLEANBI scan, Memo, or dashboard is never shared with our equipment, service, or capital arms unless you explicitly opt in (e.g., requesting an Equipment Audit).
>
> Questions about how this works? Email transparency@washbizhub.com.

**Where this disclosure must appear:**
- Footer of every page (compact link: "How we make money")
- Top of every Acquisition Memo PDF (1 paragraph)
- Acceptance screen during CLEANBI Pro onboarding (must acknowledge)
- /pricing page (full version)
- /about page (full version with founder note)

---

## 3. The Three Inviolable Rules

These cannot be broken even when revenue is at stake. Codify in employee + VA training.

### Rule 1: Editorial firewall
The CLEANBI scoring algorithm, Acquisition Memo generation logic, and underwriting templates are versioned in code. Any change to scoring weights, thresholds, or recommendation logic requires:
- Documented rationale in the commit message
- No reference to a specific commercial deal in the rationale
- Public changelog entry on `/methodology` page within 30 days

### Rule 2: "Steelman the alternative" requirement
Every Memo and every Equipment Audit recommendation must include a credible alternative path the buyer could take, even when that path means we earn nothing. Example:
> "We recommend the Blue Whale 60lb soft-mount package. Alternatives worth quoting: Continental Girbau M-Series, Dexter T-80. We can quote any of these — your choice."

### Rule 3: Walk-away recommendations are mandatory when warranted
If a CLEANBI score, Memo, or analysis indicates the buyer should walk away from a deal, the recommendation must say so in plain language on the first page, even though it kills downstream equipment/financing/service revenue from that customer. Track these as a quality metric.

---

## 4. Operational Separation

| Touchpoint | Rule |
|---|---|
| Customer database | Software CRM + Equipment CRM are separate systems OR clearly partitioned with consent gates between them |
| Marketing email lists | Software newsletter and Equipment offers are separate opt-ins; never co-mingled without explicit consent |
| Sales conversations | Equipment salesperson cannot view a customer's Memo data without customer-initiated consent |
| Pricing pages | Software pricing and equipment pricing on separate URL paths (no upsell hijacking the Memo checkout) |
| Bookkeeping | Each entity invoices the other at arms-length for shared services (e.g., software pays Equipment for shop tours used in marketing content) |

---

## 5. The Trust Flywheel

Done right, this becomes a competitive moat:

1. Buyer runs CLEANBI on a deal. Score is honest. They trust it.
2. Buyer reads Memo. Memo includes a "Don't buy this" recommendation. Buyer is shocked, walks away.
3. Buyer tells the FB group. Trust spreads.
4. Buyer comes back 6 months later for a different deal. CLEANBI says green. Memo says go. Buyer asks WashBizHub Equipment for a quote because by now they trust the brand.
5. Equipment quote is competitive but transparent. Buyer accepts.
6. Service contract follows. Recurring revenue.
7. Buyer becomes a Pro subscriber to manage the new store.

**Lifetime value of a trust-led customer:** $25K–$80K across software + equipment + service over 5 years.
**Lifetime value of a "won't take a hint" customer who got pushed equipment they didn't need:** -$5K (refund + reputation damage in FB group).

The math says: be brutally honest. It's also the more profitable strategy.

---

## 6. Conflict-of-Interest Audit Cadence

Every quarter, founder reviews:
- [ ] Did any CLEANBI score, Memo, or Pro dashboard recommendation get adjusted because of a commercial relationship? (Should always be no.)
- [ ] How many Memos this quarter recommended walking away? (Should be 5–15% of total — if 0%, the methodology is broken.)
- [ ] How many Equipment Audits recommended a competitor product? (Should be 10–20% — if 0%, sales is biasing recommendations.)
- [ ] Customer-reported bias complaints? (Track and respond publicly when warranted.)

---

## 7. What to do this quarter

1. Form the second LLC (WashBizHub Equipment) before first equipment sale.
2. Add the disclosure statement as drafted above to footer + about + pricing pages.
3. Publish a `/methodology` page (CLEANBI 17 factors, Memo structure, scoring weights summary).
4. Add the "How we make money" link to every Memo PDF cover page.
5. Train Larry + first VA on the Three Inviolable Rules. Document signed acknowledgement.
6. Set the Q2 quarterly audit on the calendar.
