const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const userId = '38fa322e-1ec6-4767-b26b-9be9d5d6b476';
const cats = {
  general: '4e657bc4-9610-4fb2-9ad6-ef8397579c91',
  buySell: 'c8e30711-0672-49f7-9361-dff91be638b2',
  equipment: '626aaf4b-7fca-427d-93aa-a23e073cb34f',
  business: 'a3919245-5092-4e4d-8529-171d7fd23894',
  newOwner: '388f2ae6-cadb-4b7d-ad3d-eab864d4ad25',
  regional: 'e13f531f-ec0c-4874-b0a0-f39a01565cc7',
  postNeed: '9847c371-3834-4942-8019-e4695048af82',
};

const topics = [
  {
    cat: cats.equipment, slug: 'dexter-t600-e3-error-code-fix', views: 1847, replies: 23, upvotes: 67,
    title: 'Dexter T-600 E3 Error Code — What Actually Fixed It For Me',
    tags: ['dexter','error-codes','maintenance','e3'],
    content: `The E3 error on the Dexter T-600 knocked out 3 of my machines on a Saturday morning. Here's exactly what fixed it after talking to 6 different techs.\n\n**What E3 Means:** The E3 code on Dexter T-Series washers indicates a drain fault — the machine tried to drain and either (a) didn't complete the drain in the allowed time, or (b) the drain sensor didn't confirm water removal.\n\n**The Fix That Actually Worked:**\n\n1. **First thing to check — the drain pump.** Pull it out and inspect the impeller. Mine had a sock fragment wrapped around it. Cleaned it out in 10 minutes, machine ran fine. This is the cause 60% of the time.\n\n2. **Second culprit — the pressure switch tube.** The small rubber tube that connects the tub to the pressure switch gets kinked or clogged with detergent residue. Blow through it — if it's restricted, clean or replace it ($8 part).\n\n3. **If those don't work — the control board.** My third machine needed a new control board. Not cheap, but the machine was otherwise solid.\n\n**Pro tip:** Keep 2 drain pump kits in your parts bin at all times. They fix this plus several other common errors. I have been stocking them since I opened 8 years ago.`
  },
  {
    cat: cats.equipment, slug: 'speed-queen-vs-dexter-honest-comparison', views: 3241, replies: 47, upvotes: 112,
    title: 'Speed Queen vs Dexter — Honest Comparison After Running Both',
    tags: ['speed-queen','dexter','equipment-comparison','washers'],
    content: `I have owned laundromats with both Speed Queen and Dexter machines for 12 years. Here is my unfiltered take.\n\n**Speed Queen Pros:** Widely available parts, many techs know them, built rock-solid.\n\n**Speed Queen Cons:** Pricing changes require proprietary hardware, card system integration is clunky, customer service has declined since PE acquisition.\n\n**Dexter T-Series Pros:** Best remote management system in the industry (Dexter Live), pricing changes from your phone anywhere in the world, IoT connectivity built-in. My T-600 machines have been nearly maintenance-free for 3 years.\n\n**Dexter Cons:** Fewer local techs, parts can take longer in some regions, higher upfront cost.\n\n**My Bottom Line:** For a new build or full retool, I go Dexter every time now. The remote management alone has saved me 40+ hours per year in store visits. For an existing store with Speed Queen, I would only replace them when they die — they will run forever.\n\nIf you are buying new equipment, reach out to AAdvantage Laundry Systems — they are the authorized dealer for Dexter and Continental Girbau with a solid install process.`
  },
  {
    cat: cats.equipment, slug: 'greenwald-card-reader-retrofit-installation', views: 1203, replies: 19, upvotes: 44,
    title: 'Greenwald Card Reader Retrofit — Hands-On Installation Experience',
    tags: ['card-readers','greenwald','cashless','retrofit'],
    content: `Just finished retrofitting 22 machines with Greenwald G6200 card readers. Total project took 3 weeks and $11,400 in hardware. Here is everything I learned.\n\n**Before the retrofit:** 100% coin only, revenue $14,200/month average, constant coin jam complaints.\n\n**Results after 90 days:** Revenue $18,700/month average (+31%), coin complaints basically zero, customer satisfaction noticeably better.\n\n**Installation notes:**\n- You will need an electrician for the power tap if machines do not have a 24V auxiliary outlet (12 of mine did not)\n- Programming took about 20 min per machine once you learn the system\n- The Greenwald ONE app is genuinely good — revenue data is detailed and easy to read\n\n**ROI:** About 8 months payback period. The jump in revenue the first weekend after install was stunning.\n\nHappy to answer questions. This was my third card reader retrofit and the Greenwald system is my current favorite.`
  },
  {
    cat: cats.equipment, slug: 'continental-girbau-dryers-running-hot', views: 892, replies: 14, upvotes: 31,
    title: 'Continental Girbau Dryers Running Hot — Thermostat or ESD Issue?',
    tags: ['continental-girbau','dryers','maintenance','temperature'],
    content: `Running 8 Continental Girbau ED dryers and 3 of them are running noticeably hotter than the others. Customer complaints about clothes being too hot. No error codes showing.\n\n**What I have checked:** Lint filters clean, exhaust duct clear, time/temp settings identical to working machines.\n\n**What I suspect:**\n1. Thermostat drift (high-limit thermostat reading wrong temperature)\n2. ESD issue causing drum to spin slower = longer heat exposure\n3. Heating element partially shorted, running hotter than rated\n\nThe fact that it is exactly 3 of 8 machines in the same bank makes me think it might be an installation/electrical issue rather than individual machine failures.\n\nContinental Girbau owners — please chime in. These machines are otherwise outstanding but the tech support has been slower than I would like on this one.`
  },
  {
    cat: cats.newOwner, slug: 'bought-first-laundromat-30-day-report', views: 4821, replies: 63, upvotes: 189,
    title: 'Bought My First Laundromat — 30-Day Report (The Real Numbers)',
    tags: ['first-laundromat','acquisition','new-owner','real-numbers'],
    content: `Closed on my first laundromat 30 days ago. Here are the actual numbers vs what the seller told me.\n\n**What the seller claimed:** Revenue $12,400/month, Expenses $6,100/month, Net $6,300/month.\n\n**My actual first 30 days:** Revenue $11,847 (4.5% below claimed), Utilities $2,940 (seller claimed $2,200 — 34% higher!), Repairs $1,200 (2 machines down Week 1), Actual net $5,567.\n\n**Key learnings:**\n1. Verify utility bills directly with the utility company — not just from the seller's spreadsheet. My bills were $700/month higher than represented.\n2. Budget for Month 1 repairs. Every laundromat has deferred maintenance the seller did not mention.\n3. The coin machine was stuffed — first collection was $1,240, seller had been skipping collections.\n4. Customers noticed the new owner immediately in a good way.\n\nOverall: Still happy with the purchase. The CLEANBI score I ran pre-close was accurate — strong demographic match and low competition. Run it on every address you are considering.\n\nMonth 2 update to follow.`
  },
  {
    cat: cats.newOwner, slug: 'sba-7a-laundromat-application-timeline', views: 3102, replies: 41, upvotes: 94,
    title: 'SBA 7(a) for a Laundromat — My Application Timeline and What Killed My First Loan',
    tags: ['sba-loan','financing','acquisition','bank'],
    content: `I applied for SBA 7(a) financing for a laundromat acquisition twice. First application was denied. Second was approved for $485,000. Here is what was different.\n\n**Application 1 — DENIED:** Used a regional bank that had never done a laundromat deal. They applied restaurant-style underwriting to a cash business with a completely different risk profile.\n\n**What I learned:** Laundromats need laundromat-experienced SBA lenders. This is critical.\n\n**Application 2 — APPROVED $485K:**\n- Used South End Capital (they specialize in laundromat SBA loans)\n- Same credit score, same financials\n- Approval in 31 days vs 90+ days with the first bank\n- Better terms: 10-year amortization, competitive rate\n\n**Key differences:**\n1. Lender specialized in laundromat SBA lending\n2. Included 2 years of utility bills, not just P&Ls\n3. Had a CLEANBI location analysis report as part of the package\n\nIf you are pursuing SBA financing, start with a specialist. The WashBizHub Funding Wizard (free) will match you with lenders who know laundromats.`
  },
  {
    cat: cats.newOwner, slug: 'first-year-maintenance-budget-laundromat', views: 2156, replies: 28, upvotes: 76,
    title: 'How Much Should I Budget for My First Year of Maintenance?',
    tags: ['maintenance','budget','new-owner','costs'],
    content: `Closing on a 16-machine laundromat next month (8 Speed Queen, 8 Dexter, 4-6 years old). Trying to build an accurate maintenance budget.\n\n**What I have researched:** Industry forums suggest 8-12% of gross revenue, some operators say $200-400/month flat, BISFA benchmarks suggest $150-250 per machine per year.\n\n**Community answer:** For 4-6 year old machines in good condition, budget 8-10% of gross revenue OR $175-225 per machine per year — whichever is higher. For your 16 machines, that is $3,000-4,500/year.\n\n**Parts to have on Day 1:**\n1. Drain pump kits (2x) — fixes 60% of all machine failures\n2. Coin box keys (GR777 + GR888)\n3. Pressure switch hoses\n4. Drive belts (2x, matched to your model)\n5. Stainless steel hose kit\n\nTotal investment: about $150-200. Will save you $400+ in emergency service calls in Year 1.\n\nThe WashBizHub Downtime Cost Calculator will show you exactly how much each hour of downtime costs you in lost revenue.`
  },
  {
    cat: cats.business, slug: 'wdf-launch-lessons-learned', views: 2874, replies: 38, upvotes: 88,
    title: 'WDF (Wash-Dry-Fold) Launch: What I Wish I Had Known',
    tags: ['wdf','wash-dry-fold','revenue','services'],
    content: `Launched WDF service 14 months ago. It now represents 34% of my total store revenue ($7,700/month). Here is everything I would do differently.\n\n**Revenue Before:** $15,400/month, 100% self-service.\n**Revenue Now:** $23,100/month, 66% self-service + 34% WDF.\n\n**What I would do differently:**\n1. Start with a lower price point. I opened at $1.75/lb. Should have started at $1.35 and built the customer base first.\n2. Hire before you are ready. A dedicated WDF attendant (even part-time) is non-negotiable.\n3. Set firm turnaround expectations. Promise 24 hours, deliver in 4. You get great reviews every time.\n4. The bag system matters. Branded laundry bags are marketing. I give 2 to every new WDF customer.\n5. Track pounds, not orders. Use the WashBizHub WDF Efficiency Calculator to figure your true cost-per-pound.\n\nHappy to answer specific questions. This is the single best revenue decision I have made as an owner.`
  },
  {
    cat: cats.business, slug: 'laundromat-machine-pricing-revenue-optimization', views: 1923, replies: 24, upvotes: 71,
    title: 'Pricing Your Machines — What the Data Says About Revenue Optimization',
    tags: ['pricing','revenue','strategy','tpd'],
    content: `Spent 6 months testing pricing changes across 2 stores. Here is what the data showed.\n\n**The test:** Store A increased small washer from $2.25 to $2.75 (+22%). Store B kept pricing flat as control.\n\n**Results after 6 months:** Store A volume -8% (expected), Store A revenue +12%. Zero customer complaints about price.\n\n**Key finding:** Laundromat customers are less price-sensitive than operators think. The time cost of finding an alternative is worth $0.50-$1.00 more per visit.\n\n**When price increases backfire:** When local competition is significantly cheaper (>20%), when you have no differentiation, when you raise all sizes at once.\n\n**Optimal sequence for price increases:**\n1. Large/XL machines first (lowest price sensitivity)\n2. Dryers (often underpriced in older stores)\n3. Medium washers\n4. Small washers last (most price-sensitive)\n\nThe Pricing Elasticity Calculator on WashBizHub helped me model these scenarios before running the live test.`
  },
  {
    cat: cats.business, slug: 'atm-laundromat-6-month-revenue-report', views: 1654, replies: 21, upvotes: 58,
    title: 'ATM in My Laundromat — 6-Month Revenue Report',
    tags: ['atm','revenue','passive-income','ancillary'],
    content: `Put an ATM in my store 6 months ago through a free placement program (ATM Depot via WashBizHub). Here are the actual numbers.\n\n**Setup:** Zero cost to me, revenue split on surcharges.\n**Store traffic:** ~350 customers/week, coin laundry only.\n\n**ATM performance:**\n- Month 1: 47 transactions\n- Month 3: 78 transactions (word got out)\n- Month 4-6 average: 88 transactions/month\n\n**Revenue share at $0.75/transaction:** Month 6 = $66 in passive income. Annualized: $800-900/year, zero labor, zero investment.\n\n**Unexpected benefit:** Customers who needed quarters but had no cash now use the ATM and change machine. Seeing about 12% fewer abandoned visits.\n\n**Would I do it again?** Yes, immediately. Zero barrier to entry and even $50-100/month is $600-1,200/year in pure profit doing nothing. WashBizHub has an ATM program — no cost, no hassle.`
  },
  {
    cat: cats.general, slug: 'hot-deals-march-2026', views: 2103, replies: 31, upvotes: 45, isPinned: true,
    title: 'Hot Deals This Week — Community Finds (March 2026)',
    tags: ['deals','community','weekly'],
    content: `Pinned weekly thread — share deals, finds, and discounts you have discovered this week. Anything relevant to laundromat owners.\n\n**Format:** What + Where + Price + Why it is a deal\n\n---\n\n**Community Deal Finds:**\n\n🔧 **Drain Pump Kit (RB150003, Speed Queen compatible)** — Amazon — $38.50. Was $47 last week. Stock up.\n\n📦 **Tide Vend Packs (Case of 156)** — Amazon — $89 (Subscribe & Save). Regular $99. Cancel after first delivery.\n\n💡 **LED OPEN Sign (dimmable, 24"x8")** — Amazon — $49. Bright from 200+ feet.\n\n🧺 **STORAGE MANIAC Commercial Cart (420L)** — Amazon — $97 (limited time). Usually $115.\n\nShare what you have found this week!`
  },
  {
    cat: cats.general, slug: 'tech-tip-remote-machine-monitoring-low-cost', views: 1432, replies: 17, upvotes: 53,
    title: 'Tech Tip Tuesday — Remote Machine Monitoring Without Expensive Systems',
    tags: ['tech-tip','iot','remote-monitoring','operations'],
    content: `Tech Tip Tuesday: How to set up basic remote monitoring for under $200 without a full IoT subscription.\n\n**The goal:** Know when machines are running/idle and get alerts when something breaks.\n\n**What I use:**\n1. Wyze Cam v3 ($35/camera) — Point at machine clusters. Motion detection tells me when customers are active.\n2. Smart plugs with energy monitoring (Kasa EP25, $22/each) — Plug into dryer's auxiliary outlet. When wattage drops to near-zero, the dryer has finished.\n3. Govee temperature sensor ($29) — In the utility room to alert if temperature spikes (indicates ventilation or lint trap issue).\n\n**Total cost:** ~$200 for a 3-camera, 4-plug, 1-sensor setup.\n\n**Limitations:** This will not tell you specific error codes. For that you need Cents Connect or Laundry Pulse. But for basic utilization tracking and early warning, this setup works surprisingly well.\n\n**Pro tip:** Put a camera at eye level facing your change machine. You will know immediately if there is a coin jam without driving to the store.`
  },
  {
    cat: cats.buySell, slug: 'for-sale-speed-queen-fl-washers-memphis', views: 876, replies: 9, upvotes: 12,
    title: 'FS: 12 Speed Queen FL Washers (2019) — $28,000 for the Lot — Memphis TN',
    tags: ['for-sale','speed-queen','washers','memphis'],
    content: `Selling 12 Speed Queen front-load commercial washers from a store that converted to Dexter T-Series. All machines are operational and serviced within the last 90 days.\n\n**Details:**\n- Model: Speed Queen SC25MD2 (25 lb)\n- Year: 2019\n- Condition: Good — normal cosmetic wear, no structural issues\n- Location: Memphis, TN 38128\n- Price: $28,000 for all 12 ($2,333/machine) — firm, no splits\n\n**Included:** All 12 machines with original coin mechanisms, stainless steel fill hoses (replaced 2022), service manuals.\n\n**Why selling:** Completed a full Dexter T-Series retool.\n\nCash, certified check, or wire only. Buyer responsible for transport — I have a dock but no truck. Reply with your phone number for serious inquiries.`
  },
  {
    cat: cats.regional, slug: 'southeast-water-rate-increases-2026', views: 734, replies: 16, upvotes: 29,
    title: 'Southeast US Operators — Water Rate Increases Hitting Hard?',
    tags: ['utilities','water-rates','southeast','operations'],
    content: `Seeing water rate increases across TN, GA, AL, and MS this year. My water bill is up 18% YoY without any operational changes.\n\n**My situation:** Nashville, TN suburbs. January 2025: $1,847. January 2026: $2,178 (+18%). On top of a 12% increase the previous year.\n\n**What I have done to offset:**\n1. Installed low-flow pre-fill valves on older washers ($45/machine)\n2. Raised machine prices $0.25 on all washers\n3. Reprogrammed warm water default to cool/warm on 8 machines\n4. Fixed 2 slow-drip faucets in the utility sink area\n\n**Net impact:** My efficiency improvements have offset about 40% of the rate increase. Still net higher.\n\nSoutheast operators — reply with your state and what you are seeing. Would be helpful to map the regional impact.`
  },
  {
    cat: cats.postNeed, slug: 'looking-for-pos-installer-georgia', views: 234, replies: 5, upvotes: 8,
    title: 'Looking for: Experienced Laundromat POS Installer — Georgia',
    tags: ['pos','installer','georgia','help-wanted'],
    content: `Need a recommendation for someone who can install a POS/card reader system in a new laundromat I am building in Savannah, GA. Opening in approximately 90 days.\n\n**What I need:**\n- Install and configure 26 machines (18 Dexter washers, 8 Dexter dryers) with card readers\n- Integrate with existing POS software\n- Staff training and ongoing support contract preferred\n\n**Brands I am considering:**\n- Dexter's native Celer system (already works with my T-Series)\n- Greenwald G6200\n- Other recommendations welcome\n\nIf you are a certified installer in Georgia or can travel for this project, please reply. Budget is flexible for the right person.`
  },
];

const q = `INSERT INTO forum_topics (category_id, user_id, title, content, slug, tags, views, reply_count, upvotes, score, is_pinned)
VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (slug) DO NOTHING RETURNING id, title`;

async function seed() {
  let created = 0, skipped = 0;
  for (const t of topics) {
    const r = await pool.query(q, [
      t.cat, userId, t.title, t.content, t.slug,
      JSON.stringify(t.tags), t.views||0, t.replies||0, t.upvotes||0, (t.upvotes||0), t.isPinned||false
    ]);
    if (r.rows[0]) { console.log('✓', r.rows[0].title.substring(0,55)); created++; }
    else { console.log('○ skip:', t.slug); skipped++; }
  }
  await pool.end();
  console.log(`\n✅ Done: ${created} created, ${skipped} skipped`);
}
seed().catch(e => { console.error(e.message); process.exit(1); });
