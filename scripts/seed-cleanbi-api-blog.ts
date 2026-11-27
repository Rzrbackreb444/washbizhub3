import { db } from "../server/db";
import { blogPosts } from "../shared/schema";
import { eq } from "drizzle-orm";

const SLUG = "laundromat-location-intelligence-api-cleanbi-public-api";

const HTML = `
<p>If you're building a tool, dashboard, or underwriting workflow that needs to know how good a laundromat location <em>actually is</em> — programmatically, at scale, without a human eyeballing Google Street View — this is what the CLEANBI Public API exists to do.</p>

<h2>What the CLEANBI API does</h2>
<p>Four REST endpoints, all running the same 17-factor model we use on the consumer-facing CLEANBI Explorer:</p>
<ul>
  <li><code>POST /api/v1/cleanbi/score</code> — pass an address, get back the A/B/C grade, the 17 factor sub-scores, and a 0–100 composite. ~1 credit per call.</li>
  <li><code>POST /api/v1/cleanbi/analyze</code> — full deep analysis including revenue estimate, breakeven, and competitor pressure. ~3 credits per call.</li>
  <li><code>POST /api/v1/cleanbi/competitors</code> — named competitor list within radius (default 1mi), with their estimated revenue and machine mix.</li>
  <li><code>POST /api/v1/cleanbi/demographics</code> — census tract income, renter %, household size, laundromat-relevant slice.</li>
</ul>

<h2>Who actually buys this</h2>
<ul>
  <li><strong>SBA lenders and credit unions</strong> — bulk-scoring loan applicants' addresses before sending an appraiser.</li>
  <li><strong>Brokers and broker aggregators</strong> — surfacing a CLEANBI grade on every listing detail page automatically.</li>
  <li><strong>Multi-unit operators and PE-backed roll-ups</strong> — screening 200+ candidate addresses for an expansion plan in a weekend.</li>
  <li><strong>Equipment distributors</strong> — recommending machine mix per location based on demographics + competitor analysis.</li>
  <li><strong>Real estate tools</strong> — adding a "laundromat suitability" overlay to a commercial brokerage product.</li>
</ul>

<h2>Pricing — two ways to buy</h2>
<p><strong>Monthly subscriptions</strong> (predictable usage):</p>
<ul>
  <li>API Basic — $99/mo for 1,000 calls. Prototypes, small portfolio tools.</li>
  <li>API Pro — $299/mo for 5,000 calls. Production broker dashboards.</li>
  <li>API Enterprise — $499/mo for 25,000 calls. White-label, SLA, priority support.</li>
</ul>
<p>Annual: 2 months free on every monthly tier.</p>

<p><strong>Credit packs</strong> (pay-as-you-go, never expire):</p>
<ul>
  <li>100 credits — $49</li>
  <li>500 credits — $199</li>
  <li>2,500 credits — $799</li>
</ul>
<p>Use the pack model when usage is bursty — a one-time underwriting project, a quarterly portfolio review, a feasibility study for a single client.</p>

<h2>How it's different from screen-scraping or building your own</h2>
<p>The CLEANBI score isn't a black-box average of Google reviews. It's a weighted model trained on actual laundromat performance data from 35,000+ US locations, factoring in things you cannot easily get from any single public API: walkable foot traffic during peak laundry hours, renter density vs. owner density inside a 0.25mi ring, competitor machine-mix saturation, route-overlap with delivery WDF services, and 13 more factors. Replicating it would take 6+ months of data engineering and a license to a half-dozen demographic datasets.</p>

<h2>Get started</h2>
<p>Full docs, code samples (curl / Node / Python), and signup at <a href="/developer-portal">/developer-portal</a>. Your API key arrives by email immediately after checkout — store it once, we hash it on our end.</p>
`.trim();

async function main() {
  const existing = await db.select().from(blogPosts).where(eq(blogPosts.slug, SLUG)).limit(1);
  if (existing.length > 0) {
    await db
      .update(blogPosts)
      .set({
        content: HTML,
        status: "published",
        published: true,
        dateModified: new Date(),
      })
      .where(eq(blogPosts.slug, SLUG));
    console.log(`🔄 Updated existing CLEANBI API blog post`);
    return;
  }

  await db.insert(blogPosts).values({
    title: "Laundromat Location Intelligence API — The CLEANBI Public API",
    content: HTML,
    excerpt:
      "Programmatic access to the 17-factor CLEANBI location model. Score addresses, pull competitors, get demographics. $99/mo or pay-as-you-go credit packs.",
    slug: SLUG,
    metaTitle: "Laundromat Location API — CLEANBI Public API | WashBizHub",
    metaDescription:
      "REST API for laundromat location scoring. 4 endpoints, 17-factor model, $99/mo or pay-as-you-go. For lenders, brokers, multi-unit operators.",
    focusKeyphrases: ["laundromat API", "location intelligence API", "CLEANBI API", "laundromat scoring API"],
    metaKeywords: ["laundromat api", "location api", "site selection api", "demographic api laundromat"],
    type: "manual",
    category: "business_buying",
    market: "us",
    language: "en",
    status: "published",
    published: true,
    linkToCleanbi: true,
    cleanbiAnchorText: "Try the live CLEANBI Explorer",
    tags: ["api", "developer", "cleanbi", "lenders", "brokers"],
  });
  console.log(`✅ Created CLEANBI API blog post → /blog/${SLUG}`);
}

main().then(() => process.exit(0)).catch((e) => {
  console.error(e);
  process.exit(1);
});
