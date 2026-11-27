import { db } from "./db";
import { newsletterSubscribers, users, cleanbiUsage } from "@shared/schema";
import { eq, and, lte, isNull, lt, gte, count } from "drizzle-orm";
import { sendEmail } from "./resend-client";

type SubscriberRow = typeof newsletterSubscribers.$inferSelect;

interface DripEmail {
  step: number;
  delayDays: number;
  subject: string;
  // build may be sync or async; sub is provided so emails can personalize
  // with subscriber state (e.g. trial usage stats for the Day-5 extraction email).
  build: (email: string, sub?: SubscriberRow) => string | Promise<string>;
}

// Helper: count CLEANBI analyses run by a user since `since`. Returns 0 on any error
// (fail-open so the email still ships even if the lookup fails). Used by PRO_TRIAL_DRIP
// Day-5 to inject "you've already used $X in consultant value" extraction copy.
async function getUserTrialUsage(email: string, since: Date): Promise<{ analysisCount: number; firstName: string | null }> {
  try {
    const normalized = email.toLowerCase().trim();
    const [u] = await db.select({ id: users.id, firstName: users.firstName })
      .from(users)
      .where(eq(users.email, normalized))
      .limit(1);
    if (!u) return { analysisCount: 0, firstName: null };
    const [c] = await db.select({ n: count() })
      .from(cleanbiUsage)
      .where(and(eq(cleanbiUsage.userId, u.id), gte(cleanbiUsage.createdAt, since)));
    return { analysisCount: Number(c?.n || 0), firstName: u.firstName ?? null };
  } catch (err) {
    console.error(`[Drip] getUserTrialUsage failed for ${email}:`, err);
    return { analysisCount: 0, firstName: null };
  }
}

const wrapEmail = (innerHtml: string, email: string) => `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0A1628; color: #ffffff; padding: 0;">
    <div style="padding: 40px 30px; text-align: center; border-bottom: 2px solid #C8A661;">
      <img src="https://washbizhub.com/washbizhub-logo.png" alt="WashBizHub" width="200" height="60" style="display: inline-block; max-width: 200px; height: auto;" />
      <p style="color: #ffffff99; font-size: 14px; margin: 0;">Laundromat Intelligence Platform</p>
    </div>
    <div style="padding: 30px;">
      ${innerHtml}
    </div>
    <div style="padding: 20px 30px; border-top: 1px solid #ffffff15; text-align: center;">
      <p style="color: #ffffff44; font-size: 12px; margin: 0;">
        WashBizHub — 80,000+ laundromat professionals trust our data.
        <br/><a href="https://washbizhub.com/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}" style="color: #ffffff44;">Unsubscribe</a>
      </p>
    </div>
  </div>
`;

// ============================================================================
// GENERAL WELCOME DRIP — for anyone subscribing through homepage / newsletter
// ============================================================================
const WELCOME_DRIP: DripEmail[] = [
  {
    step: 1,
    delayDays: 0,
    subject: "Welcome to WashBizHub — Score Your First Address",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">Welcome to WashBizHub</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        CLEANBI is the only 17-factor location intelligence system built specifically for the laundromat industry — used to validate buys, defend pricing, and build SBA-ready acquisition packages.
      </p>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
        Score any address and get a consultant-grade grade card with property data, growth signals, and revenue projections. Single report $49 — or go unlimited with Pro at $149/mo.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Score Your First Address
        </a>
      </div>
    `, email),
  },
  {
    step: 2,
    delayDays: 2,
    subject: "Compare 3 Locations Side by Side",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">Looking at Multiple Locations?</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        Smart buyers never look at just one address. Pro members can compare up to 3 locations side by side — seeing exactly which has better demographics, less competition, and higher revenue potential.
      </p>
      <div style="background: #ffffff08; border: 1px solid #ffffff15; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 12px;">PRO COMPARISON INCLUDES:</p>
        <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 0;">
          <li>Full 17-factor CLEANBI scores for each location</li>
          <li>Revenue projections with confidence levels</li>
          <li>Competitor density maps</li>
          <li>Demographic breakdowns</li>
        </ul>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Compare Locations Now
        </a>
      </div>
    `, email),
  },
  {
    step: 3,
    delayDays: 4,
    subject: "How Owners Save $12K/Year With What-If Analysis",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">What If You Raised Prices 15%?</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        That's the kind of question our What-If Analysis engine answers in seconds. Adjust 10 variables — pricing, hours, equipment mix, labor — and see exactly how your bottom line changes.
      </p>
      <div style="background: #22C55E15; border: 1px solid #22C55E33; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #22C55E; font-weight: 700; font-size: 16px; margin: 0 0 8px;">Average owner savings: $12,400/year</p>
        <p style="color: #ffffffaa; font-size: 13px; margin: 0;">Based on optimizations identified through What-If scenario modeling across WashBizHub users.</p>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/pricing" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Try What-If Analysis
        </a>
      </div>
    `, email),
  },
  {
    step: 4,
    delayDays: 7,
    subject: "Unlock all 17 CLEANBI factors — Pro is $149/mo, 30-day money-back",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">See What the Full Platform Does</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        You've seen the basic CLEANBI grade. Pro opens up the full 17-factor report plus everything below — backed by a 30-day money-back guarantee. If it doesn't earn its keep, email support and we refund you, no questions.
      </p>
      <div style="background: #ffffff08; border: 1px solid #C8A66133; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 12px;">WHAT PRO UNLOCKS ($149/mo):</p>
        <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 0;">
          <li>Full 17-factor CLEANBI reports (not just 4)</li>
          <li>80+ financial calculators</li>
          <li>AI Deal Scoring &amp; Snapshot Analysis</li>
          <li>Service Guy AI — 81 verified machine models, 15 brands</li>
          <li>What-If Scenario Modeling</li>
          <li>Template Vault &amp; Due Diligence Checklists</li>
        </ul>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/pricing" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Get Pro
        </a>
      </div>
      <p style="color: #ffffff66; font-size: 13px; text-align: center; margin-top: 16px;">
        30-day money-back guarantee · Cancel anytime in one click
      </p>
    `, email),
  },
  {
    step: 5,
    delayDays: 10,
    subject: "The #1 Mistake New Laundromat Buyers Make",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">Don't Make This $50K Mistake</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        After helping thousands of buyers through the WashBizHub community, the #1 mistake we see: <strong style="color: #ffffff;">buying based on revenue without checking the location fundamentals.</strong>
      </p>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        A laundromat doing $30K/month in a declining neighborhood is worth less than one doing $15K/month in a growing market. The CLEANBI score catches what P&amp;L statements miss.
      </p>
      <div style="background: #C8A66112; border-left: 3px solid #C8A661; padding: 16px 20px; margin: 20px 0; border-radius: 0 8px 8px 0;">
        <p style="color: #ffffffdd; font-size: 14px; font-style: italic; margin: 0 0 8px;">
          "The CLEANBI score alone is worth 100x the subscription price."
        </p>
        <p style="color: #C8A661; font-size: 13px; font-weight: 700; margin: 0;">— Larry Larsen, "Laundromat Larry"</p>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/laundromat-acquisition-system" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Get the Acquisition System
        </a>
      </div>
    `, email),
  },
];

// ============================================================================
// CLEANBI PREVIEW DRIP — for visitors who used the free grade preview
// and gave us their email (source = "cleanbi_preview")
// ============================================================================
const CLEANBI_PREVIEW_DRIP: DripEmail[] = [
  {
    step: 1,
    delayDays: 0,
    subject: "Your CLEANBI Grade — What It Means and What's Next",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">You Just Got Your CLEANBI Grade</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        Thanks for trying CLEANBI. Here's what your grade actually tells you — and what it doesn't.
      </p>
      <div style="background: #ffffff08; border: 1px solid #ffffff15; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 12px;">YOUR GRADE IS A PREVIEW. THE FULL REPORT INCLUDES:</p>
        <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 0;">
          <li>All 17 weighted scoring factors broken down individually</li>
          <li>1/3/5 mile demographics from U.S. Census ACS</li>
          <li>Competitor map with rating, reviews, saturation index</li>
          <li>Conservative / moderate / aggressive revenue projections</li>
          <li>BLS county employment + wage data for market sizing</li>
          <li>Lender-ready PDF export for SBA / acquisition packages</li>
        </ul>
      </div>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
        Most buyers run 3–5 addresses before they commit. Single report is <strong style="color: #ffffff;">$49</strong>. The 3-pack is <strong style="color: #C8A661;">$99</strong> — that's $33 each.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Get the Full Report — $49
        </a>
      </div>
    `, email),
  },
  {
    step: 2,
    delayDays: 2,
    subject: "What an A-Graded Location Actually Looks Like",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">What an A-Graded Location Looks Like</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        Most addresses score in the C / Needs Work range. The A and B grades are uncommon — and they share specific traits.
      </p>
      <div style="background: #22C55E15; border-left: 3px solid #22C55E; padding: 16px 20px; margin: 20px 0; border-radius: 0 8px 8px 0;">
        <p style="color: #22C55E; font-weight: 700; font-size: 14px; margin: 0 0 10px;">SHARED TRAITS OF A-GRADE LOCATIONS:</p>
        <ul style="color: #ffffffdd; font-size: 14px; line-height: 1.7; padding-left: 18px; margin: 0;">
          <li>30%+ renter-occupied housing within 1 mile</li>
          <li>Median household income $35K–$75K</li>
          <li>≤2 competing laundromats within 1 mile</li>
          <li>Daily traffic count 12,000+ on adjacent road</li>
          <li>Population density 6,000+ per sq mi</li>
          <li>Walkable retail strip (anchor stores, parking)</li>
        </ul>
      </div>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
        CLEANBI scores all 17 of these factors and shows you exactly which ones lift your grade and which ones hold it back. That's the diagnosis you can act on — re-route a buy, negotiate a lower price, or move forward with confidence.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Score Your Next Address
        </a>
      </div>
    `, email),
  },
  {
    step: 3,
    delayDays: 4,
    subject: "How Buyers Use the 17-Factor Breakdown",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">From Grade to Decision in 90 Seconds</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        The CLEANBI grade is the headline. The 17-factor breakdown is the playbook. Here's how serious buyers use it:
      </p>
      <div style="background: #ffffff08; border: 1px solid #ffffff15; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #2BB5B2; font-weight: 700; font-size: 14px; margin: 0 0 14px;">USE CASE 1 — PRICE NEGOTIATION</p>
        <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
          A B-grade location with weak competitor saturation but strong demographics tells the seller: "I'll pay your asking, but factor in the comp risk." Saves an average of $40K off the asking.
        </p>
        <p style="color: #2BB5B2; font-weight: 700; font-size: 14px; margin: 0 0 14px;">USE CASE 2 — SBA LENDER PACKAGE</p>
        <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
          Lenders want third-party validation. The CLEANBI report is the only consumer-priced product they actually accept — most "market studies" cost $1,500+.
        </p>
        <p style="color: #2BB5B2; font-weight: 700; font-size: 14px; margin: 0 0 14px;">USE CASE 3 — REPOSITIONING</p>
        <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 0;">
          Owners use CLEANBI to find which factors are dragging down a current store — then add WDF, drop-off, or pickup-delivery to lift revenue.
        </p>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Run a Full 17-Factor Report — $49
        </a>
      </div>
    `, email),
  },
  {
    step: 4,
    delayDays: 7,
    subject: "Score Your Next 3 Addresses for $99 ($33 each)",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">The Math Most Buyers Miss</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        A single CLEANBI report is $49. Three reports cost $147 if you buy them individually — but the <strong style="color: #C8A661;">Explorer 3-pack is $99</strong>. That's $33 per address, a 33% saving.
      </p>
      <div style="background: #C8A66112; border: 1px solid #C8A66133; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 12px;">EXPLORER PACK — $99</p>
        <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 0;">
          <li>3 full 17-factor CLEANBI reports</li>
          <li>Save $48 vs. buying singles</li>
          <li>Credits never expire</li>
          <li>Use them across any addresses, any time</li>
        </ul>
      </div>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        Looking at 4+ deals? The <strong style="color: #ffffff;">Investor 10-pack at $199</strong> drops the per-grade cost to $19.90 — by far the lowest unit cost.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/pricing" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          See All Credit Packs
        </a>
      </div>
    `, email),
  },
  {
    step: 5,
    delayDays: 14,
    subject: "Last Call: Pro at $149/mo for Unlimited Grades",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">If You're Looking At More Than 5 Addresses</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        The credit packs are great for occasional buyers. If you're <strong style="color: #ffffff;">actively shopping</strong>, the Pro plan pays for itself after the second report.
      </p>
      <div style="background: #ffffff08; border: 1px solid #C8A66133; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 12px;">PRO — $149/MO OR $1,490/YR</p>
        <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 0;">
          <li>Unlimited CLEANBI 17-factor reports</li>
          <li>Side-by-side comparison up to 3 locations</li>
          <li>AI Deal Scoring &amp; Snapshot Analysis</li>
          <li>What-If Scenario Modeling</li>
          <li>Saved analyses + email alerts on saved searches</li>
          <li>Annual saves $298/year ($124/mo equivalent)</li>
        </ul>
      </div>
      <p style="color: #ffffff77; font-size: 13px; text-align: center; margin: 16px 0;">
        30-day money-back guarantee. Cancel anytime.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/pricing" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Start Pro — $149/mo
        </a>
      </div>
    `, email),
  },
];

// ============================================================================
// ACQUISITION MEMO DRIP — for prospects who emailed for the FREE Executive
// Verdict on /acquisition-memo-landing (source = "acquisition_memo_preview")
// or hit the path-aware exit-intent on the memo pages
// (source = "acquisition_memo_verdict"). 4 emails over 9 days, all pointing
// at the $129 memo (or 5/mo Pro inclusion) — never the generic CLEANBI
// upsells, because these prospects already showed buying-intent ABOVE the
// CLEANBI grade tier.
// ============================================================================
const ACQUISITION_MEMO_DRIP: DripEmail[] = [
  {
    step: 1,
    delayDays: 0,
    subject: "Your Executive Verdict — what comes next in the full memo",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">You Just Saw the First 2 Sections</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        The Executive Verdict (BUY / PASS / NEGOTIATE) and the offer-cap multiplier are sections 1 and 2 of a 15-section investment memo. Here's what's in the other 12 — every section is computed for the address you scored, not generic copy.
      </p>
      <div style="background: #ffffff08; border: 1px solid #C8A66133; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 13px; margin: 0 0 12px;">SECTIONS 3–15 — INCLUDED IN THE $129 MEMO</p>
        <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 0;">
          <li>Competitor atlas — every laundromat within 1 mi w/ rating &amp; review velocity</li>
          <li>1/3/5-mi demographics from Census ACS — renter %, income, density</li>
          <li>Financial model — conservative / moderate / aggressive revenue projections</li>
          <li>Negotiation playbook — what to ask for off the asking price and why</li>
          <li>Risk register — every red flag rated High / Medium / Low</li>
          <li>90-day operational plan — what to fix in months 1, 2, 3</li>
          <li>Equipment evaluation framework — what to look for on the walk-through</li>
          <li>Lender-ready section — formatted for SBA underwriting</li>
        </ul>
      </div>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
        Same 15-section structure used by $1,500 broker market studies and $3,500 consultant write-ups — generated in ~2 minutes from real data, $129.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/acquisition-memo-landing" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Generate the Full Memo — $129
        </a>
      </div>
      <p style="color: #ffffff77; font-size: 13px; text-align: center; margin: 20px 0 0;">
        Want to see one first? <a href="https://washbizhub.com/acquisition-memo-demo" style="color: #C8A661;">View the real demo memo</a> — actual $129 memo for 740 Myrtle Ave Brooklyn.
      </p>
    `, email),
  },
  {
    step: 2,
    delayDays: 2,
    subject: "How buyers use the offer-cap multiplier (with examples)",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">The Offer Cap Is the Most Useful Number You'll Get</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        Every memo computes the maximum price you should pay based on the SDE multiplier appropriate for the location's grade. Most asking prices are 0.5×–1.5× too high. Here's how serious buyers use that number:
      </p>
      <div style="background: #ffffff08; border: 1px solid #ffffff15; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #2BB5B2; font-weight: 700; font-size: 14px; margin: 0 0 10px;">EXAMPLE 1 — A C-GRADE LISTED AT $325K</p>
        <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
          Memo computes max offer at $215K (2.4× SDE for C-grade). Buyer counters at $225K, seller accepts $245K. <strong style="color: #ffffff;">Saved $80K.</strong>
        </p>
        <p style="color: #2BB5B2; font-weight: 700; font-size: 14px; margin: 0 0 10px;">EXAMPLE 2 — A B-GRADE LISTED AT $480K</p>
        <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
          Memo computes max at $510K (3.1× SDE for B-grade with strong demos). Buyer pays asking with confidence — and the lender accepts the WashBizHub memo as third-party validation for the SBA package.
        </p>
        <p style="color: #2BB5B2; font-weight: 700; font-size: 14px; margin: 0 0 10px;">EXAMPLE 3 — A D-GRADE LISTED AT $180K</p>
        <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 0;">
          Memo computes max at $95K. Buyer walks. <strong style="color: #ffffff;">Saved $180K and 18 months of regret.</strong>
        </p>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/acquisition-memo-landing" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Get Your Memo — $129
        </a>
      </div>
    `, email),
  },
  {
    step: 3,
    delayDays: 5,
    subject: "Looking at more than 2 deals? Pro is a better deal.",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">If You're Shopping Multiple Listings</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        A single memo is $129. Pro is $149/month and includes <strong style="color: #C8A661;">5 acquisition memos per month</strong>, so any month you run 2+ deals it pays for itself plus you get unlimited CLEANBI grades on top.
      </p>
      <div style="background: #C8A66112; border: 1px solid #C8A66133; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 12px;">PRO — $149/MO ($495/MO IN MEMOS ALONE)</p>
        <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 0;">
          <li>5 acquisition memos / month included</li>
          <li>Unlimited 17-factor CLEANBI grades</li>
          <li>Side-by-side comparison up to 3 locations</li>
          <li>Saved deal alerts when listings match your buy box</li>
          <li>30-day money-back guarantee, cancel anytime</li>
        </ul>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/pricing" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Start Pro — $149/mo
        </a>
      </div>
      <p style="color: #ffffff77; font-size: 13px; text-align: center; margin: 16px 0 0;">
        Or buy a single memo at $129 — <a href="https://washbizhub.com/acquisition-memo-landing" style="color: #C8A661;">acquisition-memo-landing</a>.
      </p>
    `, email),
  },
  {
    step: 4,
    delayDays: 9,
    subject: "Last note — the demo, then it's your call",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">See an Actual Memo Before You Decide</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        We won't keep emailing you. One last thing — the public demo memo for a real Brooklyn address. You can read all 15 sections, see the financial model, the risk register, the negotiation playbook. Decide whether $129 is worth it for an address you actually care about.
      </p>
      <div style="text-align: center; margin: 28px 0;">
        <a href="https://washbizhub.com/acquisition-memo-demo" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          View the Demo Memo
        </a>
      </div>
      <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 24px 0 0;">
        If it's helpful, the address-input is right at the top of <a href="https://washbizhub.com/acquisition-memo-landing" style="color: #C8A661;">acquisition-memo-landing</a>. If not — no problem, you'll still get the weekly Hood Report with market data for your area.
      </p>
      <p style="color: #ffffff77; font-size: 13px; line-height: 1.6; margin: 20px 0 0;">
        — Larry, founder, WashBizHub
      </p>
    `, email),
  },
];

// ============================================================================
// POST-PURCHASE UPSELL — fired 3 days after a single $49 CLEANBI purchase
// (source = "cleanbi_post_purchase")
// ============================================================================
const POST_PURCHASE_DRIP: DripEmail[] = [
  {
    step: 1,
    delayDays: 3,
    subject: "Add 2 More Grades for $50 — Upgrade to Explorer",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">Looking at More Than One?</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        You used your single CLEANBI report. Most serious buyers run 3–5 addresses before they commit — and there's a much better deal waiting for you.
      </p>
      <div style="background: #C8A66112; border: 1px solid #C8A66133; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 16px; margin: 0 0 8px;">THE MATH</p>
        <p style="color: #ffffffdd; font-size: 14px; line-height: 1.7; margin: 0 0 8px;">
          You paid <strong style="color: #ffffff;">$49</strong> for one report. Two more singles would be another <strong style="color: #ffffff;">$98</strong>.
        </p>
        <p style="color: #ffffffdd; font-size: 14px; line-height: 1.7; margin: 0;">
          Or — upgrade to the <strong style="color: #C8A661;">Explorer 3-pack for $99</strong>. That's two more reports for just <strong style="color: #C8A661;">$50</strong> instead of $98.
        </p>
      </div>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
        Credits never expire. Use them whenever you want, on any address.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/pricing" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Add 2 More Grades for $50
        </a>
      </div>
      <p style="color: #ffffff77; font-size: 13px; text-align: center; margin-top: 16px;">
        Or jump to Pro at $149/mo for unlimited grades.
      </p>
    `, email),
  },
];

// ============================================================================
// POST-CLAIM DRIP — fired after a visitor claims their free 17-factor PDF.
// Goal: convert a free-PDF claimer into a $49 repurchaser or Pro trial.
// (source = "cleanbi_post_claim"). 3 emails over 9 days.
// ============================================================================
const POST_CLAIM_DRIP: DripEmail[] = [
  {
    step: 0,
    delayDays: 2,
    subject: "How to read your CLEANBI score (and what to do next)",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">Your free PDF — what to actually do with it</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        You claimed your free 17-factor CLEANBI report. Here's the 3-step playbook serious buyers run through next:
      </p>
      <div style="background: #ffffff08; border: 1px solid #ffffff15; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 12px;">STEP 1 — READ THE WEAKEST 3 FACTORS</p>
        <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
          Find the 3 factors with the lowest sub-scores. Those are your negotiation levers (and the ones to defend in your SBA package).
        </p>
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 12px;">STEP 2 — RUN A COMPETING ADDRESS</p>
        <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
          One CLEANBI is a data point. Two is a comparison. Smart buyers always score 2-3 deals before they offer.
        </p>
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0;">STEP 3 — CHECK THE ZIP-LEVEL HOOD REPORT</p>
        <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 8px 0 0;">
          The 17-factor PDF is the address. The Hood Report is the neighborhood. Together they tell you whether the market itself is healthy.
        </p>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Score Your Next Address — $49
        </a>
      </div>
    `, email),
  },
  {
    step: 1,
    delayDays: 5,
    subject: "What an A-graded laundromat looks like (vs. yours)",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">A-grades are uncommon. Here's what they share.</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        Most addresses score in the C / Needs Work range. Compare your free report against this checklist — if your address is missing 2+ traits, the deal probably isn't worth what they're asking.
      </p>
      <div style="background: #22C55E15; border-left: 3px solid #22C55E; padding: 16px 20px; margin: 20px 0; border-radius: 0 8px 8px 0;">
        <p style="color: #22C55E; font-weight: 700; font-size: 14px; margin: 0 0 10px;">A-GRADE TRAITS:</p>
        <ul style="color: #ffffffdd; font-size: 14px; line-height: 1.7; padding-left: 18px; margin: 0;">
          <li>30%+ renter-occupied housing within 1 mile</li>
          <li>Median household income $35K–$75K</li>
          <li>≤2 competing laundromats within 1 mile</li>
          <li>Daily traffic count 12,000+ on adjacent road</li>
          <li>Population density 6,000+ per sq mi</li>
          <li>Walkable retail strip with anchor stores + parking</li>
        </ul>
      </div>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
        Want to score 2-3 candidates side-by-side without paying $49 each? Pro is $149/mo for unlimited reports — it pays for itself at 2 addresses.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/pricing" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Try Pro Free for 7 Days
        </a>
      </div>
    `, email),
  },
  {
    step: 2,
    delayDays: 9,
    subject: "$20 off your next CLEANBI — expires in 5 days",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">One more on us — almost.</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        You used your free PDF. Here's a discount on your next one — single CLEANBI report drops from $49 to <strong style="color: #C8A661;">$29</strong> with this code:
      </p>
      <div style="background: #C8A66112; border: 2px dashed #C8A661; border-radius: 8px; padding: 24px; margin: 24px 0; text-align: center;">
        <p style="color: #ffffff99; font-size: 12px; margin: 0 0 8px; text-transform: uppercase; letter-spacing: 1px;">Your one-time code</p>
        <p style="color: #C8A661; font-weight: 700; font-size: 28px; margin: 0; letter-spacing: 2px; font-family: 'Courier New', monospace;">CLAIM20</p>
        <p style="color: #ffffff66; font-size: 12px; margin: 8px 0 0;">Apply at checkout. Expires in 5 days.</p>
      </div>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        Or skip ahead — <strong style="color: #ffffff;">Pro at $149/mo</strong> is unlimited reports plus Hood Reports, Deal Alerts, and the My Laundromat dashboard. Pays for itself at 2 reports.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Use Your $20-Off Code
        </a>
      </div>
      <p style="color: #ffffff66; font-size: 12px; text-align: center; margin-top: 16px;">
        After this, we'll only email when something genuinely useful happens — no nag.
      </p>
    `, email),
  },
];

// ============================================================================
// PRO LISTING PULSE — recurring weekly nurture for Pro subscribers and active
// CLEANBI users. Sent every 7 days, rotates through 4 evergreen value-build
// emails, then loops. Source = "pro_listing_pulse".
// ============================================================================
const PRO_LISTING_PULSE: DripEmail[] = [
  {
    step: 1,
    delayDays: 7,
    subject: "This Week's Top 3 Hidden-Gem Markets",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">3 Markets Worth a Closer Look This Week</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        Our weekly scan flagged three under-served metros where the demographics, competition gap, and rent levels line up. Run a CLEANBI on any of them — Pro subscribers get unlimited grades.
      </p>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        Browse the full pulse on the platform. We update the spotlight every Monday based on real demographic and BLS wage data.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Open the Pulse
        </a>
      </div>
    `, email),
  },
  {
    step: 2,
    delayDays: 7,
    subject: "What Last Week's A-Graded Locations Had in Common",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">The A-Grade Pattern</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        We pulled the addresses that scored A across CLEANBI last week and ran the diff. Three signals show up almost every time — and two of them are easy to filter for before you ever drive a market.
      </p>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        Run any address through CLEANBI to see the same 17-factor breakdown.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Score an Address
        </a>
      </div>
    `, email),
  },
  {
    step: 3,
    delayDays: 7,
    subject: "Lease Red Flags That Killed 4 Deals This Month",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">The Lease Stuff Buyers Miss</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        Four laundromat acquisitions fell apart in underwriting this month over lease language buyers thought was harmless. Term length, NNN pass-throughs, and escalators are doing the damage.
      </p>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        Run any lease through the Lease Risk Grader — it's free to use and flags every term SBA underwriters care about.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/lease-grader" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Grade a Lease
        </a>
      </div>
    `, email),
  },
  {
    step: 4,
    delayDays: 7,
    subject: "Equipment Mix: Why Top-Loaders Are Quietly Coming Back",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">The Mix That Maximizes RPSF</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        The all-front-load build-out trend of the last decade is reversing in working-class metros. We crunched the per-square-foot revenue numbers — here's what the highest-grossing stores look like in 2026.
      </p>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        The Equipment Mix Optimizer tells you the right ratio for any address.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/equipment-mix-optimizer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Optimize a Build-Out
        </a>
      </div>
    `, email),
  },
];

// ============================================================================
// PRO ONBOARDING DRIP — fired when a user becomes Pro/Business/Enterprise
// 5 emails over 21 days, ending with a value-recap retention email
// ============================================================================
const PRO_ONBOARDING_DRIP: DripEmail[] = [
  {
    step: 1,
    delayDays: 0,
    subject: "Welcome to Pro — Here's What's Unlocked Today",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">You're In. Here's What Just Unlocked.</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 16px;">
        Real-estate consultants charge $500–$2,000 for the same kind of analysis you can now run in 30 seconds — and you can run them <strong style="color: #C8A661;">unlimited</strong>.
      </p>
      <div style="background: #ffffff08; border: 1px solid #C8A66133; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 12px;">YOUR PRO ACCESS:</p>
        <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.9; padding-left: 20px; margin: 0;">
          <li><strong>Unlimited CLEANBI grades</strong> — score every address you're looking at</li>
          <li><strong>Hood Reports</strong> — full ZIP-level market intelligence</li>
          <li><strong>Saved location dashboard</strong> — track your deal pipeline</li>
          <li><strong>Full PDF exports</strong> — share with brokers, lenders, partners</li>
          <li><strong>Side-by-side comparison</strong> — up to 3 locations at once</li>
        </ul>
      </div>
      <div style="text-align: center; margin: 28px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Grade Your First Address
        </a>
      </div>
      <p style="color: #ffffff77; font-size: 13px; line-height: 1.6; margin: 16px 0 0; text-align: center;">
        Pro tip: if you're looking at 3+ locations, do them all today and compare side by side.
      </p>
    `, email),
  },
  {
    step: 2,
    delayDays: 2,
    subject: "Your First Move: Grade 3 Addresses This Week",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">The 3-Address Method</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 18px;">
        Smart buyers never decide off one address. They grade <strong>three</strong> — even if the second and third are throwaways — because the comparison is what reveals the truth about a deal.
      </p>
      <div style="background: #22C55E12; border: 1px solid #22C55E33; border-radius: 8px; padding: 18px; margin: 20px 0;">
        <p style="color: #22C55E; font-weight: 700; font-size: 14px; margin: 0 0 10px;">YOUR 3 THIS WEEK:</p>
        <ol style="color: #ffffffcc; font-size: 14px; line-height: 1.8; padding-left: 22px; margin: 0;">
          <li>The address you're actually thinking about buying or building</li>
          <li>An <em>existing successful</em> laundromat in the same county (benchmark)</li>
          <li>A wildcard — somewhere you'd never thought of, just to see</li>
        </ol>
      </div>
      <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 16px 0;">
        Compare the grades, the demographics, the competition density. The picture you get from three is 10× clearer than what you get from one.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Grade Your 3 Now
        </a>
      </div>
    `, email),
  },
  {
    step: 3,
    delayDays: 5,
    subject: "Hood Reports: See Your Whole ZIP, Not Just One Address",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">CLEANBI Grades a Pin. Hood Reports Grade a ZIP.</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 18px;">
        Most buyers fixate on one address. Operators think bigger — they look at the whole market. <strong>Hood Reports</strong> show you every laundromat in a ZIP, what they're charging, how busy they are, and where the gaps are.
      </p>
      <div style="background: #ffffff08; border: 1px solid #ffffff15; border-radius: 8px; padding: 18px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 10px;">A HOOD REPORT TELLS YOU:</p>
        <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 0;">
          <li>Every existing laundromat in the ZIP — competitor density mapped</li>
          <li>Which are over-rated vs. under-rated by customers</li>
          <li>Demographic and household-renter breakdown</li>
          <li>Whether the market is over-served or under-served</li>
        </ul>
      </div>
      <p style="color: #ffffffaa; font-size: 13px; line-height: 1.6; margin: 14px 0; font-style: italic;">
        Use this to validate before you grade — or to discover ZIPs you should be looking at.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/hood" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Pull a Hood Report
        </a>
      </div>
    `, email),
  },
  {
    step: 4,
    delayDays: 10,
    subject: "Save Your Top Picks — Your Dashboard Is Your Deal Pipeline",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">Stop Re-Grading. Start Tracking.</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 18px;">
        Every address you grade can be saved. Your saved locations live in <strong>My Laundromat</strong> — your personal deal pipeline that auto-refreshes valuations, surfaces market changes, and keeps every comp at your fingertips.
      </p>
      <div style="background: #ffffff08; border: 1px solid #ffffff15; border-radius: 8px; padding: 18px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 10px;">WHAT GETS SAVED:</p>
        <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 0;">
          <li>Full CLEANBI grade + 17-factor breakdown</li>
          <li>Revenue projections + valuation estimates</li>
          <li>Competition snapshots from the time you graded</li>
          <li>Notes you add — anything from "owner motivated" to "needs HVAC review"</li>
        </ul>
      </div>
      <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 16px 0;">
        When you go back to a deal three weeks later, you don't start over — you pick up where you left off, with everything in front of you.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="https://washbizhub.com/my-laundromat" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Open Your Dashboard
        </a>
      </div>
    `, email),
  },
  {
    step: 5,
    delayDays: 14,
    subject: "The Math On A Referral: Your $149 Becomes $0 — Permanently",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">Two Weeks In. Want To Make Pro Free?</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 18px;">
        You've had two weeks to use the platform. If you've found it useful, here's a quick way to turn that into something tangible: invite one buyer or operator you know, and we'll credit you a free month every time someone joins through your link.
      </p>
      <div style="background: #ffffff08; border: 1px solid #C8A66133; border-radius: 8px; padding: 18px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 10px;">HOW IT WORKS:</p>
        <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 0;">
          <li><strong>Your friend</strong> gets their first CLEANBI report free ($49 value)</li>
          <li><strong>You</strong> get one full month of Pro credited (refer 12 = year free)</li>
          <li>No cap. No expiration. Stacks on annual billing too</li>
        </ul>
      </div>
      <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 18px 0;">
        Most of our community came from a recommendation from someone they trust. The 89,000-member Facebook group is full of buyers who haven't found us yet — your link is how they hear about Pro from someone real, not an ad.
      </p>
      <div style="text-align: center; margin: 26px 0;">
        <a href="https://washbizhub.com/account?tab=referrals&utm_source=drip&utm_medium=email&utm_campaign=pro_onboarding_day14" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Get My Referral Link
        </a>
      </div>
      <p style="color: #ffffff66; font-size: 12px; line-height: 1.6; margin: 18px 0 0; text-align: center;">
        — Larry, founder, WashBizHub
      </p>
    `, email),
  },
  {
    step: 6,
    delayDays: 21,
    subject: "Your First Month With Pro — A Quick Recap",
    build: (email) => wrapEmail(`
      <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 16px;">3 Weeks In. Here's the Honest Pitch.</h2>
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 18px;">
        You've had Pro for about three weeks. Quick recap of what your $149/month covers — and what you should be doing with it if you're not already:
      </p>
      <div style="background: #ffffff08; border: 1px solid #C8A66133; border-radius: 8px; padding: 18px; margin: 20px 0;">
        <p style="color: #C8A661; font-weight: 700; font-size: 14px; margin: 0 0 10px;">PRO CHECKLIST:</p>
        <ul style="color: #ffffffcc; font-size: 14px; line-height: 1.9; padding-left: 20px; margin: 0;">
          <li>☐ Graded at least 3 addresses this month</li>
          <li>☐ Pulled a Hood Report for every ZIP you're considering</li>
          <li>☐ Saved your top deals to My Laundromat</li>
          <li>☐ Exported a PDF for at least one deal you're discussing with a partner/lender</li>
        </ul>
      </div>
      <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 18px 0;">
        Two reports a month pays for Pro. Most members run 8–15. The math is in your favor — but only if you actually use it.
      </p>
      <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 18px 0;">
        And if you're stuck on a deal? Hit reply. I read every email and answer personally.
      </p>
      <div style="text-align: center; margin: 26px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">
          Grade Another Address
        </a>
      </div>
      <p style="color: #ffffff66; font-size: 12px; line-height: 1.6; margin: 18px 0 0; text-align: center;">
        — Larry, founder, WashBizHub
      </p>
    `, email),
  },
];

// ============================================================================
// TRACK SELECTION
// ============================================================================
// Forward declaration: PRO_TRIAL_DRIP is defined below near enrollInProTrial
// (hoisted at module scope because it's a `const` array, but its value is
// initialized in source-order — getDripTrack is only called from within
// processDripEmails at runtime, after all module init has completed).
declare const PRO_TRIAL_DRIP: DripEmail[];

function getDripTrack(source: string | null | undefined): DripEmail[] {
  if (!source) return WELCOME_DRIP;
  const s = source.toLowerCase();
  if (s.startsWith("pro_trial")) return PRO_TRIAL_DRIP;
  if (s.startsWith("pro_onboarding")) return PRO_ONBOARDING_DRIP;
  if (s.startsWith("cleanbi_post_purchase")) return POST_PURCHASE_DRIP;
  if (s.startsWith("cleanbi_post_claim")) return POST_CLAIM_DRIP;
  if (s.startsWith("pro_listing_pulse")) return PRO_LISTING_PULSE;
  if (s.startsWith("acquisition_memo_preview") || s.startsWith("acquisition_memo_verdict")) return ACQUISITION_MEMO_DRIP;
  if (s.startsWith("cleanbi_preview") || s.startsWith("cleanbi_lead_gate")) return CLEANBI_PREVIEW_DRIP;
  return WELCOME_DRIP;
}

// Tracks that loop indefinitely (vs. one-shot tracks that mark complete after final step)
const LOOPING_TRACKS = new Set(["pro_listing_pulse"]);
function isLoopingSource(source: string | null | undefined): boolean {
  if (!source) return false;
  const s = source.toLowerCase();
  return Array.from(LOOPING_TRACKS).some(prefix => s.startsWith(prefix));
}

// ============================================================================
// PUBLIC API
// ============================================================================

/**
 * Enroll a subscriber into a drip sequence by setting dripStep=0 and
 * dripNextSendAt=now. The processor will pick the right track from the
 * subscriber's `source` field at send time.
 */
/**
 * Enroll a *lead-capture* email into a drip sequence by upserting a row into
 * newsletter_subscribers (the table the drip processor actually reads from) and
 * setting dripStep=0/dripNextSendAt=now.
 *
 * IMPORTANT: storage.createEmailSubscriber writes to email_subscribers — a
 * SEPARATE table from newsletter_subscribers. Calling startDripForSubscriber
 * with an email_subscribers.id is a silent no-op (UPDATE...WHERE id=<x>
 * matches 0 rows in newsletter_subscribers). Lead-capture surfaces (the
 * /api/lead-capture endpoint, the memo preview-verdict endpoint, the
 * exit-intent acquisition_memo variant) MUST call this helper instead of
 * startDripForSubscriber, otherwise the captured email will never receive
 * any drip emails.
 *
 * Idempotent on email — if the subscriber already has an in-progress drip
 * (dripCompletedAt IS NULL and dripStep > 0), we leave them alone so we
 * don't re-spam them. If they completed previously OR have never been
 * enrolled, we (re)enroll them on the source-mapped track.
 */
export async function enrollLeadInDrip(
  email: string,
  source: string,
  sourceUrl: string | null,
  firstName?: string | null,
): Promise<void> {
  if (!email || !email.includes("@")) return;
  const normalizedEmail = email.toLowerCase().trim();
  const now = new Date();

  try {
    const existing = await db
      .select()
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.email, normalizedEmail))
      .limit(1);

    if (existing.length > 0) {
      const sub = existing[0];
      // Already enrolled and progressing — don't restart mid-flight.
      if (!sub.dripCompletedAt && (sub.dripStep ?? 0) > 0) {
        console.log(`[Drip] ${normalizedEmail} already on ${sub.source} step ${sub.dripStep} — not re-enrolling`);
        return;
      }
      // Completed previously, or stuck at step 0 — reset to source-mapped track.
      // CRITICAL: must reset subscribedAt too. processDripEmails schedules
      // future sends off subscribedAt (nextSendAt = subscribedAt + delayDays),
      // so an old subscriber re-enrolled today would otherwise have steps
      // 2/3/4 fire immediately on the next scheduler tick.
      await db
        .update(newsletterSubscribers)
        .set({
          source,
          sourceUrl: sourceUrl ?? sub.sourceUrl,
          status: "active",
          dripStep: 0,
          dripNextSendAt: now,
          dripCompletedAt: null,
          subscribedAt: now,
          updatedAt: now,
          ...(firstName && !sub.firstName ? { firstName } : {}),
        })
        .where(eq(newsletterSubscribers.id, sub.id));
      console.log(`[Drip] ${normalizedEmail} re-enrolled on ${source} (was ${sub.source})`);
      return;
    }

    // First-time lead — insert.
    await db.insert(newsletterSubscribers).values({
      email: normalizedEmail,
      firstName: firstName || null,
      primaryIndustry: "laundromat",
      industries: ["laundromat"],
      source,
      sourceUrl: sourceUrl || null,
      status: "active",
      dripStep: 0,
      dripNextSendAt: now,
      subscribedAt: now,
    } as any);
    console.log(`[Drip] ${normalizedEmail} enrolled on ${source} (first-time lead)`);
  } catch (err: any) {
    // Best-effort — never block the calling endpoint.
    console.error(`[Drip] enrollLeadInDrip(${normalizedEmail}, ${source}) failed:`, err?.message || err);
  }
}

export async function startDripForSubscriber(subscriberId: string): Promise<void> {
  const now = new Date();
  await db.update(newsletterSubscribers)
    .set({
      dripStep: 0,
      dripNextSendAt: now,
      dripCompletedAt: null,
      updatedAt: now,
    })
    .where(eq(newsletterSubscribers.id, subscriberId));
  
  console.log(`[Drip] Enrolled subscriber ${subscriberId} — sequence starts on next processor tick`);
}

/**
 * Enroll a paid customer (Pro/Business/Enterprise) in the Pro Onboarding drip.
 * Idempotent — if the email already exists as a subscriber it switches their
 * source to "pro_onboarding" and resets dripStep to 0 so they receive the
 * onboarding sequence (interrupting any in-progress lead drip).
 *
 * Safe to call multiple times for the same email — re-enrollment is a no-op
 * if they're already on the pro_onboarding track and not yet completed.
 */
export async function enrollInProOnboarding(
  email: string,
  firstName?: string | null,
  tier?: string | null,
): Promise<void> {
  if (!email || !email.includes("@")) return;
  const now = new Date();
  const normalizedEmail = email.toLowerCase().trim();

  // Check existing subscriber
  const existing = await db.select()
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.email, normalizedEmail))
    .limit(1);

  if (existing.length > 0) {
    const sub = existing[0];
    // If already on pro_onboarding and not complete, do nothing (avoid restart)
    if (sub.source === "pro_onboarding" && !sub.dripCompletedAt) {
      console.log(`[Drip] ${normalizedEmail} already on pro_onboarding (step ${sub.dripStep}) — skipping re-enroll`);
      return;
    }
    // Switch them to pro_onboarding and restart from step 0.
    // Preserve existing primaryIndustry/industries if set; otherwise default to laundromat
    // (paying members on WashBizHub are by definition in the laundromat segment).
    await db.update(newsletterSubscribers)
      .set({
        source: "pro_onboarding",
        status: "active",
        dripStep: 0,
        dripNextSendAt: now,
        dripCompletedAt: null,
        subscribedAt: now,
        updatedAt: now,
        ...(sub.primaryIndustry ? {} : { primaryIndustry: "laundromat" }),
        ...(sub.industries ? {} : { industries: ["laundromat"] }),
        ...(firstName && !sub.firstName ? { firstName } : {}),
      })
      .where(eq(newsletterSubscribers.id, sub.id));
    console.log(`[Drip] ${normalizedEmail} switched to pro_onboarding track (tier: ${tier || "unknown"})`);
    return;
  }

  // New subscriber — insert with required NOT NULL fields populated
  await db.insert(newsletterSubscribers).values({
    email: normalizedEmail,
    firstName: firstName || null,
    primaryIndustry: "laundromat",
    industries: ["laundromat"],
    source: "pro_onboarding",
    status: "active",
    dripStep: 0,
    dripNextSendAt: now,
    subscribedAt: now,
  });
  console.log(`[Drip] ${normalizedEmail} enrolled in pro_onboarding (tier: ${tier || "unknown"})`);
}

/**
 * PRO_TRIAL_DRIP — 4-email sequence for users who started a 14-day Pro free trial
 * (subscription.status === 'trialing' at customer.subscription.created).
 *
 * 2026-05 PIVOT NOTE: free trials have been removed from new sign-ups
 * (trialDays: 0 in shared/subscription-tiers.ts). This drip is GRANDFATHER-
 * ONLY — it still fires for any in-flight trialing subscription created
 * before the pivot. New subscribers go straight to pro_onboarding instead.
 * Do not delete this sequence until all legacy trialing subs have converted
 * or expired (Stripe webhook customer.subscription.updated handles the
 * trialing → active hand-off into pro_onboarding).
 *
 * Goal: extract perceived value early, then drive trial→paid conversion before
 * the card is auto-charged on Day 14.
 *   Day 1:  Welcome + "here's how to get $500+ value out of your trial"
 *   Day 7:  Mid-trial extraction — "you've already run X analyses worth ~$Y"
 *   Day 12: 48-hour warning — "card charges in 2 days, here's what you keep"
 *   Day 13: Last call — "trial ends tomorrow, your card will be charged $149"
 *
 * If the trial converts to active, server/index.ts customer.subscription.updated
 * handler switches them to pro_onboarding (the existing 5-step onboarding) via
 * enrollInProOnboarding (which detects existing subscriber + restarts).
 */
const PRO_TRIAL_DRIP: DripEmail[] = [
  {
    step: 0,
    delayDays: 0,
    subject: "Your 14-day Pro trial is live — here's how to get $500+ in value",
    build: (email) => wrapEmail(`
      <h1 style="font-family:'Bebas Neue',sans-serif;font-size:32px;color:#C8A661;margin:0 0 20px 0;letter-spacing:1px;">YOUR PRO TRIAL IS LIVE</h1>
      <p style="font-size:16px;line-height:1.6;color:#ffffff;">Welcome to WashBizHub Pro. You have 14 days of unlimited access — no charges until Day 14.</p>
      <p style="font-size:16px;line-height:1.6;color:#ffffff;">Most operators extract more value in their trial than the entire $149/mo subscription. Here's how to do that:</p>
      <div style="background:#0F2138;border:1px solid #C8A661;border-radius:8px;padding:24px;margin:24px 0;">
        <h3 style="color:#C8A661;font-family:'Bebas Neue',sans-serif;font-size:20px;margin:0 0 16px 0;letter-spacing:1px;">YOUR 14-DAY ROADMAP</h3>
        <p style="color:#ffffff;font-size:14px;line-height:1.7;margin:8px 0;"><strong style="color:#C8A661;">Today:</strong> Run a Full CLEANBI Analysis on any address you're considering — full PDF, no $49 charge.</p>
        <p style="color:#ffffff;font-size:14px;line-height:1.7;margin:8px 0;"><strong style="color:#C8A661;">Day 2-4:</strong> Compare 3-5 markets side-by-side. Pro unlocks unlimited analyses.</p>
        <p style="color:#ffffff;font-size:14px;line-height:1.7;margin:8px 0;"><strong style="color:#C8A661;">Day 5-8:</strong> Generate an Acquisition Memo on your top deal (5/mo included on Pro, $129 retail).</p>
        <p style="color:#ffffff;font-size:14px;line-height:1.7;margin:8px 0;"><strong style="color:#C8A661;">Day 9-12:</strong> Pull Hood Reports for every ZIP you're considering. Save your shortlist.</p>
        <p style="color:#ffffff;font-size:14px;line-height:1.7;margin:8px 0;"><strong style="color:#C8A661;">Day 13-14:</strong> Run a side-by-side comparison. Decide. Card charges Day 14 unless you cancel.</p>
      </div>
      <div style="text-align:center;margin:32px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display:inline-block;background:#C8A661;color:#0A1628;padding:14px 32px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:16px;">Start Your First Analysis →</a>
      </div>
      <p style="font-size:13px;color:#9CA3AF;line-height:1.6;">— Nick &amp; the WashBizHub team</p>
    `, email),
  },
  {
    step: 1,
    delayDays: 7,
    subject: "Day 7: Here's what you've extracted from your trial so far",
    build: async (email, sub) => {
      // Pull real usage stats since trial started — extraction copy needs to be honest, not fabricated
      const since = sub?.subscribedAt ?? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const { analysisCount, firstName } = await getUserTrialUsage(email, since);
      const greeting = firstName ? `${firstName}, ` : "";
      // Conservative public valuation: $49/CLEANBI report retail price
      const dollarValue = analysisCount * 49;
      const usageBlock = analysisCount > 0
        ? `<p style="color:#ffffff;font-size:16px;line-height:1.6;">In the past 7 days you've run <strong style="color:#C8A661;">${analysisCount} CLEANBI ${analysisCount === 1 ? "analysis" : "analyses"}</strong> — that's <strong style="color:#C8A661;">$${dollarValue.toLocaleString()}</strong> at our standard $49/report rate.</p><p style="color:#ffffff;font-size:16px;line-height:1.6;">If you'd paid per report, you'd already be ahead of the $149/mo Pro subscription.</p>`
        : `<p style="color:#ffffff;font-size:16px;line-height:1.6;">You're halfway through your trial and haven't run an analysis yet. Most operators extract $500+ of value in their first week. Here's a 60-second start:</p>`;
      return wrapEmail(`
        <h1 style="font-family:'Bebas Neue',sans-serif;font-size:32px;color:#C8A661;margin:0 0 20px 0;letter-spacing:1px;">HALFWAY THROUGH YOUR TRIAL</h1>
        <p style="font-size:16px;line-height:1.6;color:#ffffff;">${greeting}you're 7 days into your 14-day Pro trial — 7 days left.</p>
        ${usageBlock}
        <div style="background:#0F2138;border:1px solid #C8A661;border-radius:8px;padding:24px;margin:24px 0;">
          <h3 style="color:#C8A661;font-family:'Bebas Neue',sans-serif;font-size:20px;margin:0 0 12px 0;letter-spacing:1px;">WHAT YOU KEEP IF YOU STAY</h3>
          <ul style="color:#ffffff;font-size:14px;line-height:1.8;padding-left:20px;margin:0;">
            <li>Unlimited CLEANBI analyses (saves $49 per report)</li>
            <li>5 Acquisition Memos / month ($495 value at retail)</li>
            <li>Hood Reports for any ZIP in the country</li>
            <li>Saved analyses + portfolio tracking</li>
            <li>Live valuation on your stores</li>
          </ul>
        </div>
        <div style="text-align:center;margin:32px 0;">
          <a href="https://washbizhub.com/cleanbi-explorer" style="display:inline-block;background:#C8A661;color:#0A1628;padding:14px 32px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:16px;">${analysisCount > 0 ? "Continue Where You Left Off" : "Run Your First Analysis"} →</a>
        </div>
        <p style="font-size:12px;color:#9CA3AF;line-height:1.6;">If you don't want to continue, cancel anytime in <a href="https://washbizhub.com/account/subscription" style="color:#C8A661;">Account → Subscription</a> before Day 14.</p>
      `, email);
    },
  },
  {
    step: 2,
    delayDays: 12,
    subject: "48 hours left on your Pro trial",
    build: (email) => wrapEmail(`
      <h1 style="font-family:'Bebas Neue',sans-serif;font-size:32px;color:#C8A661;margin:0 0 20px 0;letter-spacing:1px;">48 HOURS LEFT</h1>
      <p style="font-size:16px;line-height:1.6;color:#ffffff;">Your Pro trial ends in 2 days. On Day 14 your card is charged $149 (or $1,490/yr if you picked annual) and you continue with full Pro access.</p>
      <p style="font-size:16px;line-height:1.6;color:#ffffff;">If Pro isn't earning its keep, cancel before Day 14 — no charge, you keep read-only access to anything you saved.</p>
      <p style="font-size:16px;line-height:1.6;color:#ffffff;"><strong style="color:#C8A661;">Two ways operators usually use these last 48 hours:</strong></p>
      <ul style="color:#ffffff;font-size:15px;line-height:1.8;padding-left:20px;margin:0 0 24px;">
        <li>Run one final Acquisition Memo on the deal you're closest to closing.</li>
        <li>Save your top 3-5 addresses to My Laundromat so they auto-refresh after the trial ends.</li>
      </ul>
      <div style="text-align:center;margin:32px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display:inline-block;background:#C8A661;color:#0A1628;padding:14px 32px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:16px;">Use Your Last 48 Hours →</a>
      </div>
      <p style="font-size:13px;color:#9CA3AF;line-height:1.6;text-align:center;">Need to cancel? <a href="https://washbizhub.com/account/subscription" style="color:#C8A661;">Account → Subscription</a> — one click, no questions.</p>
    `, email),
  },
  {
    step: 3,
    delayDays: 13,
    subject: "Last call: your Pro trial ends tomorrow",
    build: (email) => wrapEmail(`
      <h1 style="font-family:'Bebas Neue',sans-serif;font-size:32px;color:#C8A661;margin:0 0 20px 0;letter-spacing:1px;">TRIAL ENDS TOMORROW</h1>
      <p style="font-size:16px;line-height:1.6;color:#ffffff;">Your 14-day Pro trial ends in 24 hours. Tomorrow your card is charged $149 and you continue with full Pro access.</p>
      <p style="font-size:16px;line-height:1.6;color:#ffffff;">If Pro isn't right for you, cancel before the trial ends — no charge.</p>
      <div style="text-align:center;margin:32px 0;">
        <a href="https://washbizhub.com/cleanbi-explorer" style="display:inline-block;background:#C8A661;color:#0A1628;padding:14px 32px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:16px;margin-right:12px;">Use Your Last Day →</a>
      </div>
      <p style="font-size:13px;color:#9CA3AF;line-height:1.6;text-align:center;">Need to cancel? <a href="https://washbizhub.com/account/subscription" style="color:#C8A661;">Account → Subscription</a> — one click, no questions.</p>
    `, email),
  },
];

/**
 * Enroll a new Pro trial user. Idempotent: if subscriber already exists on
 * pro_trial track and not complete, skip; otherwise insert/restart on pro_trial.
 * Required NOT NULL fields populated; primaryIndustry defaults to laundromat
 * (paying members on WashBizHub are by definition in the laundromat segment).
 */
/**
 * Enroll a free-PDF claimer into the POST_CLAIM_DRIP. Idempotent — if the
 * email is already on this track and incomplete, no-op (don't restart). If
 * they're on another track, switch them. Called from the free-cleanbi-claim
 * route after the PDF email actually delivers.
 */
export async function enrollInPostClaim(
  email: string,
  firstName?: string | null,
): Promise<void> {
  if (!email || !email.includes("@")) return;
  const now = new Date();
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await db.select()
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.email, normalizedEmail))
    .limit(1);

  if (existing.length > 0) {
    const sub = existing[0];
    if (sub.source === "cleanbi_post_claim" && !sub.dripCompletedAt) {
      console.log(`[Drip] ${normalizedEmail} already on cleanbi_post_claim (step ${sub.dripStep}) — skipping re-enroll`);
      return;
    }
    // Don't interrupt paying-customer tracks — those are higher value
    if (sub.source === "pro_onboarding" || sub.source === "pro_trial" || sub.source === "pro_listing_pulse") {
      console.log(`[Drip] ${normalizedEmail} on higher-value track (${sub.source}) — not switching to post_claim`);
      return;
    }
    await db.update(newsletterSubscribers)
      .set({
        source: "cleanbi_post_claim",
        status: "active",
        dripStep: 0,
        dripNextSendAt: now,
        dripCompletedAt: null,
        subscribedAt: now,
        updatedAt: now,
        ...(sub.primaryIndustry ? {} : { primaryIndustry: "laundromat" }),
        ...(sub.industries ? {} : { industries: ["laundromat"] }),
        ...(firstName && !sub.firstName ? { firstName } : {}),
      })
      .where(eq(newsletterSubscribers.id, sub.id));
    console.log(`[Drip] ${normalizedEmail} switched to cleanbi_post_claim track`);
    return;
  }

  await db.insert(newsletterSubscribers).values({
    email: normalizedEmail,
    firstName: firstName || null,
    primaryIndustry: "laundromat",
    industries: ["laundromat"],
    source: "cleanbi_post_claim",
    status: "active",
    dripStep: 0,
    dripNextSendAt: now,
    subscribedAt: now,
  });
  console.log(`[Drip] ${normalizedEmail} enrolled in cleanbi_post_claim`);
}

export async function enrollInProTrial(
  email: string,
  firstName?: string | null,
): Promise<void> {
  if (!email) return;
  const now = new Date();
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await db.select()
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.email, normalizedEmail))
    .limit(1);

  if (existing.length > 0) {
    const sub = existing[0];
    if (sub.source === "pro_trial" && !sub.dripCompletedAt) {
      console.log(`[Drip] ${normalizedEmail} already on pro_trial (step ${sub.dripStep}) — skipping re-enroll`);
      return;
    }
    await db.update(newsletterSubscribers)
      .set({
        source: "pro_trial",
        status: "active",
        dripStep: 0,
        dripNextSendAt: now,
        dripCompletedAt: null,
        subscribedAt: now,
        updatedAt: now,
        ...(sub.primaryIndustry ? {} : { primaryIndustry: "laundromat" }),
        ...(sub.industries ? {} : { industries: ["laundromat"] }),
        ...(firstName && !sub.firstName ? { firstName } : {}),
      })
      .where(eq(newsletterSubscribers.id, sub.id));
    console.log(`[Drip] ${normalizedEmail} switched to pro_trial track`);
    return;
  }

  await db.insert(newsletterSubscribers).values({
    email: normalizedEmail,
    firstName: firstName || null,
    primaryIndustry: "laundromat",
    industries: ["laundromat"],
    source: "pro_trial",
    status: "active",
    dripStep: 0,
    dripNextSendAt: now,
    subscribedAt: now,
  });
  console.log(`[Drip] ${normalizedEmail} enrolled in pro_trial`);
}

export async function processDripEmails(): Promise<{ sent: number; errors: number }> {
  const now = new Date();
  let sent = 0;
  let errors = 0;

  // Pull pending drip subscribers — we no longer constrain dripStep against
  // a single track length here because tracks vary in length per source.
  // The per-subscriber check below resolves the right track.
  const pendingSubs = await db.select()
    .from(newsletterSubscribers)
    .where(
      and(
        isNull(newsletterSubscribers.dripCompletedAt),
        lte(newsletterSubscribers.dripNextSendAt, now),
        eq(newsletterSubscribers.status, "active"),
      )
    )
    .limit(100);

  for (const sub of pendingSubs) {
    const track = getDripTrack(sub.source);
    const nextStep = sub.dripStep;

    // Out of bounds for this track:
    //   - For looping tracks (Pro Pulse), wrap to step 0 and re-anchor subscribedAt to now.
    //   - For one-shot tracks, mark complete.
    let effectiveStep = nextStep;
    let effectiveAnchor = sub.subscribedAt;
    if (effectiveStep >= track.length) {
      if (isLoopingSource(sub.source)) {
        effectiveStep = 0;
        effectiveAnchor = now; // CRITICAL: re-anchor in memory so nextSendAt math below uses fresh now
        await db.update(newsletterSubscribers)
          .set({ dripStep: 0, subscribedAt: now, updatedAt: now })
          .where(eq(newsletterSubscribers.id, sub.id));
      } else {
        await db.update(newsletterSubscribers)
          .set({ dripCompletedAt: now, updatedAt: now })
          .where(eq(newsletterSubscribers.id, sub.id));
        continue;
      }
    }

    const dripEmail = track[effectiveStep];

    try {
      const result = await sendEmail({
        to: sub.email,
        subject: dripEmail.subject,
        html: await dripEmail.build(sub.email, sub),
      });

      if (result.success) {
        const nextDripStep = effectiveStep + 1;
        const looping = isLoopingSource(sub.source);
        const isComplete = !looping && nextDripStep >= track.length;
        const nextDripEmail = track[nextDripStep] || (looping ? track[0] : undefined);
        // Schedule based on the (possibly re-anchored) enrollment timestamp so delay-days
        // remain absolute relative to enrollment. For looping tracks that just wrapped,
        // effectiveAnchor === now so the next send is exactly delayDays in the future
        // (preventing immediate re-eligibility / spam-send loops).
        const anchorMs = effectiveAnchor.getTime();
        let computed = nextDripEmail
          ? new Date(anchorMs + nextDripEmail.delayDays * 24 * 60 * 60 * 1000)
          : null;
        // Defense-in-depth: never schedule a looping send <= now (catches delayDays=0 misuse
        // or any future drift between effectiveAnchor and clock).
        if (computed && looping && computed.getTime() <= now.getTime()) {
          const minDelayMs = Math.max(1, (nextDripEmail?.delayDays || 1)) * 24 * 60 * 60 * 1000;
          computed = new Date(now.getTime() + minDelayMs);
        }
        const nextSendAt = computed;

        await db.update(newsletterSubscribers)
          .set({
            dripStep: nextDripStep,
            dripNextSendAt: nextSendAt,
            dripCompletedAt: isComplete ? now : null,
            totalEmailsSent: (sub.totalEmailsSent || 0) + 1,
            lastEmailSent: now,
            updatedAt: now,
          })
          .where(eq(newsletterSubscribers.id, sub.id));

        sent++;
        console.log(`[Drip] Sent step ${nextDripStep}/${track.length} (${sub.source || 'general'}) to ${sub.email}`);
      } else {
        errors++;
        console.error(`[Drip] Failed to send to ${sub.email}: ${result.error}`);
      }
    } catch (err) {
      errors++;
      console.error(`[Drip] Error sending to ${sub.email}:`, err);
    }
  }

  return { sent, errors };
}

export function startDripScheduler(): void {
  const INTERVAL_MS = 15 * 60 * 1000;
  
  setInterval(async () => {
    try {
      const result = await processDripEmails();
      if (result.sent > 0 || result.errors > 0) {
        console.log(`[Drip] Processed: ${result.sent} sent, ${result.errors} errors`);
      }
    } catch (err) {
      console.error("[Drip] Scheduler error:", err);
    }
  }, INTERVAL_MS);

  console.log(`[Drip] Multi-track sequence scheduler started (every ${INTERVAL_MS / 60000} min) — tracks: welcome, cleanbi_preview, post_purchase, post_claim, pro_listing_pulse, pro_onboarding, pro_trial`);
}
