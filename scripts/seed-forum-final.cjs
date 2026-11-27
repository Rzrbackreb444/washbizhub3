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
  { cat:cats.equipment, slug:'dexter-t600-e3-error-fix', views:1847, replies:23, upvotes:67,
    title:'Dexter T-600 E3 Error Code — What Actually Fixed It For Me', tags:['dexter','error-codes','e3'],
    content:'The E3 error on the Dexter T-600 knocked out 3 of my machines on a Saturday morning. After talking to 6 techs here is exactly what fixed it.\n\n**What E3 Means:** Drain fault. Causes:\n\n1. **Drain pump impeller — 60% of cases.** Mine had a sock fragment. Cleaned in 10 minutes.\n\n2. **Pressure switch tube.** Gets kinked or clogged. Blow through it — $8 to replace.\n\n3. **Control board.** Third machine needed a new one. Not cheap but otherwise solid.\n\nPro tip: Keep 2 drain pump kits in your parts bin at all times.' },
  { cat:cats.equipment, slug:'speed-queen-vs-dexter-12-year-comparison', views:3241, replies:47, upvotes:112,
    title:'Speed Queen vs Dexter — Honest Comparison After Running Both for 12 Years', tags:['speed-queen','dexter','comparison'],
    content:'12 years running both brands. Unfiltered take:\n\n**Speed Queen Pros:** Widely available parts, many techs know them, rock-solid build.\n**Speed Queen Cons:** Pricing changes require proprietary hardware, card integration clunky, customer service has declined.\n\n**Dexter T-Series Pros:** Best remote management (Dexter Live), pricing changes from your phone, IoT built-in. T-600 machines have been near-maintenance-free for 3 years.\n**Dexter Cons:** Fewer local techs, parts sometimes slower, higher upfront cost.\n\n**Bottom line:** New build = Dexter every time. Remote management alone saves 40+ store-visit hours per year.\n\nAAdvantage Laundry Systems handles Dexter and Continental Girbau with a solid install process.' },
  { cat:cats.equipment, slug:'greenwald-g6200-card-reader-22-machines', views:1203, replies:19, upvotes:44,
    title:'Greenwald G6200 Card Reader Retrofit — 22 Machines, Real ROI Numbers', tags:['card-readers','greenwald','cashless'],
    content:'Just finished retrofitting 22 machines with Greenwald G6200 card readers. $11,400 in hardware, 3 weeks.\n\n**Before:** 100% coin, $14,200/month, constant coin jam complaints.\n**90 days after:** $18,700/month (+31%), coin complaints near zero.\n\n**Installation notes:** Need electrician for power tap on older machines. Programming ~20 min per machine. Greenwald ONE app is genuinely good.\n\n**ROI:** ~8 months payback. Third card reader retrofit I have done — Greenwald G6200 is my current top pick.' },
  { cat:cats.newOwner, slug:'first-laundromat-30-day-real-numbers', views:4821, replies:63, upvotes:189,
    title:'Bought My First Laundromat — 30-Day Report (Real Numbers vs Seller Claims)', tags:['first-laundromat','acquisition','real-numbers'],
    content:'Closed on my first laundromat 30 days ago. Actual numbers vs seller claims:\n\n**Seller claimed:** Revenue $12,400/mo, expenses $6,100/mo, net $6,300/mo.\n\n**My actual Month 1:** Revenue $11,847 (4.5% below), utilities $2,940 vs claimed $2,200 (34% higher!), repairs $1,200 (2 machines down Week 1), actual net $5,567.\n\n**Key learnings:**\n1. Verify utility bills directly with the utility company.\n2. Budget for Month 1 repairs. Deferred maintenance is universal.\n3. First coin collection was $1,240 — seller had been skipping.\n4. Customers noticed the new owner in a very good way.\n\nStill happy with the purchase. The CLEANBI score I ran pre-close was accurate. Run it on every address.' },
  { cat:cats.newOwner, slug:'sba-7a-what-killed-my-first-loan', views:3102, replies:41, upvotes:94,
    title:'SBA 7(a) for a Laundromat — What Killed My First Application and Fixed My Second', tags:['sba-loan','financing','acquisition'],
    content:'Applied for SBA 7(a) laundromat financing twice. First denied. Second approved for $485,000.\n\n**Application 1 DENIED:** Regional bank that had never done a laundromat deal. Applied restaurant underwriting to a cash business with completely different risk profile.\n\n**Application 2 APPROVED:** Used South End Capital — laundromat SBA specialists (WashBizHub partner). Same credit score, same financials. Approval in 31 days. Better terms.\n\n**What changed:**\n1. Lender who specializes in laundromat SBA lending\n2. Included 2 years of utility bills\n3. Included CLEANBI location analysis report\n\nThe WashBizHub Funding Wizard (free) matches you with lenders who know laundromats.' },
  { cat:cats.business, slug:'wdf-launch-0-to-7700-monthly', views:2874, replies:38, upvotes:88,
    title:'WDF Launch: From $0 to $7,700/Month — 14-Month Report', tags:['wdf','wash-dry-fold','revenue'],
    content:'Launched WDF 14 months ago. Now 34% of total revenue ($7,700/month). What I would do differently:\n\n1. Start lower ($1.35 not $1.75). Build the base first.\n2. Hire before you are ready. Dedicated WDF attendant is non-negotiable.\n3. Promise 24 hours, deliver in 4. Great reviews every time.\n4. Branded bags are marketing. Give 2 to every new WDF customer.\n5. Track pounds not orders. Use the WashBizHub WDF Efficiency Calculator to know your true cost-per-pound.\n\nBest revenue decision I have made as a laundromat owner.' },
  { cat:cats.business, slug:'pricing-test-6-months-real-data', views:1923, replies:24, upvotes:71,
    title:'Pricing Optimization — What 6 Months of A/B Testing Actually Showed', tags:['pricing','revenue','strategy'],
    content:'Tested pricing across 2 stores for 6 months.\n\n**Test:** Store A raised small washer $2.25 to $2.75 (+22%). Store B control.\n\n**Results:** Store A volume -8%, revenue +12%. Zero customer complaints.\n\n**Finding:** Laundromat customers are less price-sensitive than operators think. The time cost of finding an alternative is worth $0.50-1.00 per visit.\n\n**Optimal raise sequence:** XL machines first, then dryers (often underpriced), then medium, then small last.\n\nThe WashBizHub Pricing Elasticity Calculator helped me model this before the live test.' },
  { cat:cats.business, slug:'atm-placement-real-6-month-revenue', views:1654, replies:21, upvotes:58,
    title:'Free ATM Placement in My Laundromat — 6-Month Revenue Report', tags:['atm','passive-income'],
    content:'Got a free ATM placement 6 months ago via ATM Depot (WashBizHub partner). Zero cost to me.\n\nStore traffic: ~350 customers/week.\n- Month 1: 47 transactions\n- Month 3: 78 transactions\n- Month 4-6 avg: 88 transactions/month\n- Revenue at $0.75/transaction: ~$66/month, annualized ~$850/year. Zero labor. Zero investment.\n\nBonus: ~12% fewer abandoned visits from customers who now use ATM and change machine.\n\nImmediate yes if you do not have one. WashBizHub has the ATM program — no contract, no cost.' },
  { cat:cats.general, slug:'hot-deals-march-2026-weekly-thread', views:2103, replies:31, upvotes:45, isPinned:true,
    title:'Hot Deals This Week — Community Finds (March 2026)', tags:['deals','weekly','community'],
    content:'Weekly pinned thread — share deals, finds, and discounts. Format: What + Where + Price + Why it is a deal.\n\n**This week:**\n\nDrain Pump Kit (Speed Queen compatible) — Amazon — $38.50 (was $47). Stock up if you have not already.\n\nTide Vend Packs (Case of 156) — Amazon — $89 Subscribe and Save. Cancel after first delivery.\n\nLED OPEN Sign 24"x8" dimmable — Amazon — $49. Bright from 200+ feet, great reviews.\n\nSTORAGE MANIAC Commercial Cart 420L — Amazon — $97 (usually $115). Great for WDF expansion.\n\nShare what you have found this week.' },
  { cat:cats.general, slug:'remote-monitoring-under-200-no-subscription', views:1432, replies:17, upvotes:53,
    title:'Tech Tip Tuesday — Remote Machine Monitoring Under $200 (No IoT Subscription)', tags:['tech-tip','iot','monitoring'],
    content:'How to set up basic remote monitoring without a full IoT subscription:\n\n1. Wyze Cam v3 ($35/camera) — Point at machine clusters. Motion alerts tell you when customers are active.\n2. Kasa EP25 smart plug ($22/each) — Into dryer aux outlet. Energy drop = cycle done.\n3. Govee temperature sensor ($29) — In utility room. Alerts on spikes = lint/ventilation risk.\n\nTotal: ~$200 for 3 cameras + 4 plugs + 1 sensor.\n\nWill not give error codes (need Cents Connect or Laundry Pulse for that), but great for basic utilization tracking and early warnings.\n\nPro tip: Camera facing change machine = instant coin jam visibility without driving to the store.' },
  { cat:cats.buySell, slug:'fs-speed-queen-25lb-washers-memphis', views:876, replies:9, upvotes:12,
    title:'FS: 12 Speed Queen Front-Load Washers 2019 — $28K Lot — Memphis TN', tags:['for-sale','speed-queen','memphis'],
    content:'Selling 12 Speed Queen SC25MD2 (25 lb) front-load commercial washers. Store converted to Dexter T-Series. All operational, serviced within 90 days.\n\nYear: 2019. Location: Memphis TN 38128. Price: $28,000 for all 12 ($2,333/machine) — firm, no splits.\n\nIncludes original coin mechanisms, stainless hoses (replaced 2022), service manuals.\n\nCash or wire only. Buyer handles transport — dock available. Reply with phone number for serious inquiries.' },
  { cat:cats.regional, slug:'southeast-water-rate-increases-2026', views:734, replies:16, upvotes:29,
    title:'Southeast US Operators — Water Rate Increases 2026: Share What You Are Seeing', tags:['utilities','water-rates','southeast'],
    content:'Water rates across TN, GA, AL, and MS are up significantly. My bill is up 18% YoY with no operational changes.\n\nNashville suburbs: January 2025 $1,847, January 2026 $2,178 (+18%). On top of 12% increase the year before.\n\nWhat I have done: Low-flow pre-fill valves ($45/machine), $0.25 price increase on washers, cooler default water temp on 8 machines, fixed drip faucets. Offset about 40% of the increase.\n\nSoutheast operators — reply with your state and what you are seeing. Trying to map the regional impact.' },
  { cat:cats.postNeed, slug:'seeking-laundromat-card-reader-installer-georgia', views:234, replies:5, upvotes:8,
    title:'Seeking: Laundromat Card Reader / POS Installer — Savannah GA Area', tags:['pos','installer','georgia'],
    content:'Building a new laundromat in Savannah GA opening in 90 days. Need experienced installer for 26 machines (18 Dexter washers, 8 Dexter dryers) with card readers, POS integration, staff training, and ongoing support.\n\nBrands considering: Dexter Celer system, Greenwald G6200, or open to recommendations.\n\nCertified installers in Georgia or willing to travel please reply. Budget flexible for the right person.' },
];

async function go() {
  let created = 0;
  for (const t of topics) {
    const exists = await pool.query('SELECT id FROM forum_topics WHERE slug=$1', [t.slug]);
    if (exists.rows.length > 0) {
      console.log('skip:', t.slug);
      continue;
    }
    const r = await pool.query(
      'INSERT INTO forum_topics (category_id,user_id,title,content,slug,tags,views,reply_count,upvotes,score,is_pinned) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id,title',
      [t.cat,userId,t.title,t.content,t.slug,JSON.stringify(t.tags),t.views||0,t.replies||0,t.upvotes||0,t.upvotes||0,t.isPinned||false]
    );
    console.log('✓', r.rows[0].title.slice(0,55));
    created++;
  }
  await pool.end();
  console.log('Done:', created, 'created');
}
go().catch(e=>{console.error(e.message);process.exit(1);});
