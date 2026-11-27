# WashBizHub Conversion Audit — The 2-Hour Walk-Through

**Why:** 80% of revenue lift in the next 12 months will come from removing friction in flows you've already built — not from building new things. This is the single highest-ROI exercise on the strategic roadmap.

**How to run it:** Block 2 uninterrupted hours. Use a real credit card you'll refund yourself later. Use incognito. Test on mobile (iPhone Safari) for the first pass, desktop Chrome for the second. Record your screen if you can — patterns jump out on rewatch.

**For each flow:** time it, count the clicks, screenshot every friction point, write down every moment of confusion or hesitation. Do not "fix as you go." Capture everything, prioritize after.

---

## Flow 1: Cold visitor → Acquisition Memo purchase ($99)

Entry: Google "buying a laundromat in [city]" → land on a programmatic SEO page.

- [ ] Did the SEO landing page load in <2 seconds on mobile?
- [ ] Is the value prop clear above the fold without scrolling?
- [ ] Is the CTA to Memo (or CLEANBI) visible without scrolling on mobile?
- [ ] Click CTA. Where did it land? Is the Memo offer immediately obvious?
- [ ] Are trust signals present (testimonial, sample memo preview, money-back guarantee)?
- [ ] Click "Buy Memo." How many fields before checkout? Any required field that's not strictly necessary?
- [ ] Stripe checkout: is the price clear? Are upsells (SBA Pack, Bundle) shown clearly without being pushy?
- [ ] Pay. Did you receive: (a) confirmation page, (b) confirmation email within 60s, (c) memo deliverable email within 5 min?
- [ ] Open the memo PDF on mobile. Is it readable? Branded? Does it include the disclosure?
- [ ] Is there a clear next-action CTA in the memo (Pro upgrade, SBA Pack cross-sell)?

**Score this flow 1–10. Anything <8 is a revenue leak.**

---

## Flow 2: Memo buyer → Pro subscription upgrade ($149/mo)

Entry: Just bought a Memo. Receipt email landed.

- [ ] Receipt email contains a Pro upgrade CTA with clear value framing?
- [ ] Click upgrade. Do you stay logged in or have to re-authenticate?
- [ ] Pro pricing page: is the annual ($1,490 = save 17%) prominently shown?
- [ ] Free trial offered? How many days? Does it require a card?
- [ ] If trial requires card, is the cancel-anytime guarantee visible?
- [ ] Start trial. Do you immediately see Pro-tier value (My Laundromat dashboard, Deal Alerts, etc.)?
- [ ] Onboarding email sequence: is there one, or is it crickets?
- [ ] Day 3, 7, 14: do trial nudge emails arrive? Are they helpful or pestering?

**Score this flow 1–10.**

---

## Flow 3: CLEANBI free scan → paid CLEANBI Pro

Entry: Anonymous user runs a free CLEANBI scan.

- [ ] Free scan returns useful-but-incomplete data (clear value gap to Pro)?
- [ ] Pro upgrade CTA appears on results page with specific incremental value (not generic "go pro")?
- [ ] Email capture happens before scan results? (It should — for retargeting.)
- [ ] Followup email sequence triggers if user didn't upgrade in 24h / 72h / 7d?
- [ ] Anonymous-claim flow: if user upgrades later, does their original scan get attached to the new account?

**Score this flow 1–10.**

---

## Flow 4: SBA Lender Pack purchase ($179)

- [ ] SBA Pack page communicates specific banker-readiness value (not vague "comprehensive packet")?
- [ ] Sample/preview available?
- [ ] Bundle discount ($249 saves $59) clearly offered as an upsell from Memo or SBA standalone?
- [ ] Post-purchase: PDF lands fast? Cover memo + 5-yr proforma + DSCR + eligibility all present?
- [ ] Cross-sell to Buyer Bundle works for buyers who only bought one half?

**Score this flow 1–10.**

---

## Flow 5: Doctrine Academy purchase ($499)

- [ ] Academy page communicates the included Pro year ($1,490 value) prominently?
- [ ] Curriculum / chapter list visible before purchase?
- [ ] Founder credibility / proof of doctrine effectiveness shown?
- [ ] Payment plan offered or full pay only?
- [ ] Post-purchase: course access immediate? Pro year automatically activated?
- [ ] Drip schedule for chapters (or full access)?

**Score this flow 1–10.**

---

## Flow 6: Hood Report (free) → paid product cross-sell

- [ ] Hood Report signup is friction-free?
- [ ] First email arrives quickly with real data?
- [ ] Weekly digest cadence sticks?
- [ ] Each digest contains 1 specific paid-product CTA contextual to the data?
- [ ] Unsubscribe is easy (compliance + trust)?

**Score this flow 1–10.**

---

## Flow 7: Pro dashboard → renewal/retention

- [ ] First-week dashboard usage triggers a "show what's possible" tour or email?
- [ ] Day 30 check-in email (any value the user hasn't unlocked yet)?
- [ ] Renewal reminder email at day 50 with specific usage stats ("you saved $X / used Y reports")?
- [ ] Cancel flow: friction-appropriate (one offer to pause/downgrade) but not dark-pattern?
- [ ] Win-back sequence triggered after cancel?

**Score this flow 1–10.**

---

## Flow 8: Email deliverability spot-check

Before any traffic push, confirm:

- [ ] Send a test from prod to: Gmail, Outlook.com, Yahoo, ProtonMail, iCloud accounts you control
- [ ] All five land in **Primary inbox** (not Promotions, not Spam)?
- [ ] DKIM passes (check raw email header)
- [ ] SPF passes
- [ ] DMARC passes (and is set to at least p=quarantine, ideally p=reject)
- [ ] Reverse DNS / sender reputation clean (use mail-tester.com — score 9+/10)
- [ ] Resend dashboard shows complaint rate <0.1%, bounce rate <2% over last 30 days

**Anything failing here is an emergency before paid traffic.**

---

## Flow 9: Mobile UX gut check

Run flows 1, 2, and 5 again on actual iPhone Safari with one hand:

- [ ] Tap targets all comfortable thumb size (≥44pt)?
- [ ] No horizontal scroll anywhere?
- [ ] Forms autofill correctly (autocomplete attributes set)?
- [ ] Stripe checkout works in-app (no popup blockers)?
- [ ] PDFs open properly in mobile Safari (not "this file cannot be opened")?
- [ ] Page weight reasonable on 4G (use Chrome DevTools throttling)?

---

## Flow 10: GA4 conversion tracking sanity check

After running all the above purchases:

- [ ] Each `purchase` event fired in GA4 with correct `value` and `transaction_id`?
- [ ] `begin_checkout`, `add_payment_info`, `purchase` funnel populated?
- [ ] Currency set correctly?
- [ ] No duplicate events?
- [ ] Server-side fallback firing for ad-blocked users?
- [ ] Stripe → GA4 amounts match exactly?

**If GA4 isn't 100% trustworthy, every dollar of paid ads is wasted.**

---

## Prioritization framework after the audit

For each friction point captured:

| Severity | Definition | Action timeline |
|---|---|---|
| **Killer** | Customer can't complete the purchase OR leaves the funnel | Fix this week |
| **Leaky** | Customer completes but with measurable confusion / drop-off risk | Fix this month |
| **Polish** | Works fine but feels unprofessional | Fix this quarter |
| **Nice** | Future optimization | Backlog |

**Goal:** zero Killers, ≤5 Leakies before driving any paid traffic.

---

## After the audit

1. Compile findings into a single tracking doc with screenshots
2. Sort by severity
3. Estimate $ revenue impact per fix (even rough — 1/3/10/30K/yr buckets)
4. Tackle highest $/effort ratio first
5. Re-run the full audit quarterly forever
