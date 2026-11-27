const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const today = new Date().toISOString().split('T')[0];
const LINK = 'https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry';

const content = `<div style="background:rgba(200,166,97,0.08);border:1px solid rgba(200,166,97,0.3);border-radius:12px;padding:22px 28px;margin:0 0 36px;">
<p style="color:#C8A661;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:2px;margin:0 0 8px;">By Nick Kremers — WashBizHub Founder</p>
<p style="color:#e2e8f0;font-size:15px;margin:0;line-height:1.75;">Hemorrhagic stroke, December 3, 2018. Left side: zero. Wheelchair: 2.5 years. Food stamps: 2024. Current: 90%+, building again. Third-generation laundromat professional. Author, <em>The Ultimate Stroke Recovery Revolution</em>. Dad. Fort Smith, Arkansas.</p>
</div>

<p style="font-size:18px;line-height:1.9;">Let me tell you what I know about starting from zero.</p>

<p>December 3, 2018. I know that date the way most people know their wedding anniversary — except mine came with a wheelchair and a doctor telling me that 90% function was, quote, "probably not realistic." My left side dropped to zero. Not weak. Not limited. <em>Zero.</em></p>

<p>I was a third-generation laundromat professional. My grandfather Jerry. My father Guy. I grew up with the sounds of commercial washers and the smell of industrial detergent. I knew how a Dexter T-750 bearing sounds when it's about to fail, knew how to read a utility bill for inefficiency, knew what a good laundromat looked like from the street at 7 a.m. on a Saturday.</p>

<p>Then I was flat on my back in an ICU, and none of that knowledge could move my left hand.</p>

<p>My brother Kris is gone. His memory is in every rep I took when I wanted to quit. Nicholas Jr. — my son — is why I stood back up. Lisa stayed when everything fell apart. My parents Guy and Debbie believed in me before I believed in myself.</p>

<p>This is about all of that. And it's about Dexter washers, Continental Girbau, a single intake form, and why commission transparency matters. Stay with me — it connects.</p>

<div style="background:linear-gradient(135deg,#09152B 0%,#16213e 100%);border-radius:10px;padding:32px;margin:36px 0;border:1px solid #C8A661;text-align:center;">
<p style="color:#C8A661;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:2px;margin:0 0 10px;">WashBizHub Preferred Equipment Partner</p>
<h2 style="color:#fff;margin:0 0 12px;font-size:22px;line-height:1.35;">One Form. Dexter Equipment, Layout, Financing & Install — Any State.</h2>
<p style="color:#94a3b8;margin:0 0 22px;max-width:480px;margin-left:auto;margin-right:auto;">AAdvantage Laundry Systems. The biggest Dexter/Continental distributor in the South. 60 seconds. No territory excuses. No phone tag.</p>
<a href="${LINK}" target="_blank" rel="noopener" style="display:inline-block;background:#C8A661;color:#09152B;padding:14px 38px;border-radius:7px;font-weight:900;text-decoration:none;font-size:16px;">Get Your Free Equipment Quote →</a>
</div>

<h2>The Rebuild: What Actually Worked</h2>

<p>Here's the thing nobody in recovery will tell you straight: the first year isn't where the big gains are. The medical establishment focuses on year one because that's the documented window of maximum neuroplasticity. What they don't tell you is that survivors who refuse to stop working keep making gains in years four, five, six, and seven.</p>

<p>My biggest breakthroughs came in years four through seven. Not because I'm special. Because I kept working when most people stop.</p>

<p>What I actually did:</p>

<p><strong style="color:#C8A661;">Baseball bat swings for spasticity.</strong> My left arm locked up in patterns standard PT wasn't breaking. I started swinging a baseball bat — controlled, deliberate, hundreds of reps per session. The gross motor pattern gave my brain a familiar pathway to rebuild on. Ugly reps. Effective ones.</p>

<p><strong style="color:#C8A661;">Negative pressure therapy for drop foot.</strong> I couldn't clear my toe off the ground. I researched it myself, pushed my team to implement it, and nearly fully resolved the issue. I walk better now than some people who've never had a stroke. That's not a brag — that's the result of refusing to accept a diagnosis as a ceiling.</p>

<p><strong style="color:#C8A661;">Mirror therapy.</strong> Position a mirror so your affected side sees the reflection of your working side moving. The brain gets tricked — or more accurately, reminded — of what it used to know. The neuroscience on this is solid. I used it obsessively.</p>

<p><strong style="color:#C8A661;">66-day streaks.</strong> Not 21 days. The real habit formation research shows 66 consecutive days is where behaviors become automatic. I ran deliberate 66-day protocol streaks. When your recovery is the only thing you can control, you control it completely.</p>

<p>The formula I codified — TAKE → LEARN → EXPERIMENT → COMBINE → APPLY — is in my book now. But I was running it before I named it. Take every input. Learn the research. Experiment on yourself. Combine what works. Apply relentlessly. It's the same process I use on a seized Dexter bearing. Same process I used to build WashBizHub. The process doesn't care what you're rebuilding.</p>

<h2>Two Years Ago: Food Stamps</h2>

<p>I want to be direct about this because vague inspiration is useless to people in real situations.</p>

<p>Two years ago I was on government food assistance. Not "tight cash flow." Food stamps. Counting what Nicholas Jr. needed versus what I had. The stroke had taken years out of my earning capacity. Recovery work — real recovery work — doesn't leave a lot of room for revenue generation when you're grinding through 66-day streaks of physical protocols.</p>

<p>I'm telling you this because when I recommend AAdvantage Laundry Systems and earn commission from it, I want you to understand the full picture. Not just "this is a good product" from someone who was always comfortable. This is a recommendation from someone who wasted months chasing dead-end distributor leads during a period when every month mattered, and who now has a clear path through the same problem he faced.</p>

<p>Today WashBizHub has 78,000+ real owners, techs, and investors in our community. The affiliate commissions keep the platform's core tools free — no paywalls on the calculators, no ads, no selling your data. I'm also using the AAdvantage form myself for my own equipment quotes as I build back into ownership. This isn't a recommendation from the outside.</p>

<h2>Now: Dexter vs. Continental Girbau — The Full Honest Breakdown</h2>

<p>I've been around commercial laundry equipment my whole life. Here's what I actually think, not what gets me the most commission.</p>

<h3 style="color:#C8A661;font-size:20px;margin:28px 0 12px;">Dexter: Why It Wins for Vended Self-Service</h3>

<p>For a coin-op or card-op laundromat where customers run their own loads, Dexter is the right answer in almost every scenario in 2026. The reason is one number: <strong style="color:#fff;">23 minutes.</strong></p>

<p>Dexter's Express cycle completes in 23 minutes. Speed Queen commercial runs 30–35 minutes. Continental Girbau's standard cycle runs 27–32 minutes. On a busy Saturday with 12 washers:</p>

<div style="overflow-x:auto;margin:20px 0;">
<table style="width:100%;border-collapse:collapse;background:rgba(255,255,255,0.03);border-radius:8px;border:1px solid rgba(200,166,97,0.15);">
<thead><tr>
<th style="padding:12px 16px;text-align:left;color:#C8A661;font-weight:700;font-size:13px;border-bottom:1px solid rgba(200,166,97,0.3);">Brand</th>
<th style="padding:12px 16px;text-align:left;color:#C8A661;font-weight:700;font-size:13px;border-bottom:1px solid rgba(200,166,97,0.3);">Cycle Time</th>
<th style="padding:12px 16px;text-align:left;color:#C8A661;font-weight:700;font-size:13px;border-bottom:1px solid rgba(200,166,97,0.3);">Turns/Hour (12 machines)</th>
<th style="padding:12px 16px;text-align:left;color:#C8A661;font-weight:700;font-size:13px;border-bottom:1px solid rgba(200,166,97,0.3);">Revenue Edge</th>
</tr></thead>
<tbody>
<tr><td style="padding:12px 16px;color:#fff;border-bottom:1px solid rgba(255,255,255,0.06);">Dexter Express</td><td style="padding:12px 16px;color:#e2e8f0;border-bottom:1px solid rgba(255,255,255,0.06);">23 min</td><td style="padding:12px 16px;color:#22c55e;font-weight:700;border-bottom:1px solid rgba(255,255,255,0.06);">~31 turns</td><td style="padding:12px 16px;color:#22c55e;border-bottom:1px solid rgba(255,255,255,0.06);">Baseline (highest)</td></tr>
<tr><td style="padding:12px 16px;color:#e2e8f0;border-bottom:1px solid rgba(255,255,255,0.06);">Continental Girbau</td><td style="padding:12px 16px;color:#e2e8f0;border-bottom:1px solid rgba(255,255,255,0.06);">28 min</td><td style="padding:12px 16px;color:#fbbf24;font-weight:700;border-bottom:1px solid rgba(255,255,255,0.06);">~26 turns</td><td style="padding:12px 16px;color:#fbbf24;border-bottom:1px solid rgba(255,255,255,0.06);">-16% vs Dexter</td></tr>
<tr><td style="padding:12px 16px;color:#e2e8f0;border-bottom:1px solid rgba(255,255,255,0.06);">Speed Queen Commercial</td><td style="padding:12px 16px;color:#e2e8f0;border-bottom:1px solid rgba(255,255,255,0.06);">32 min</td><td style="padding:12px 16px;color:#ef4444;font-weight:700;border-bottom:1px solid rgba(255,255,255,0.06);">~23 turns</td><td style="padding:12px 16px;color:#ef4444;border-bottom:1px solid rgba(255,255,255,0.06);">-26% vs Dexter</td></tr>
</tbody>
</table>
</div>

<p>That difference compounds across 15–20 years of machine life. It's not a rounding error. It's the structural difference between a store that thrives and one that always feels like it's running just short of potential.</p>

<p>Dexter's other real advantages in 2026:</p>

<ul style="color:#cbd5e1;line-height:2;">
<li><strong style="color:#fff;">G-Force extraction (200G+)</strong> — industry-leading extract spin pulls more water out before the dryer cycle, cutting drying time and utility costs. Lower gas/electric bill every single day for 15 years.</li>
<li><strong style="color:#fff;">Parts network</strong> — largest parts distribution network in commercial laundry. When a bearing goes at 6 a.m. on a Saturday, availability matters more than anything.</li>
<li><strong style="color:#fff;">Touchscreen controls</strong> — programmable pricing, multiple cycle options, audit trails. You can raise prices by $0.25 across the board from your phone without touching a machine.</li>
<li><strong style="color:#fff;">Payment integration</strong> — native card reader and app payment integration. Stores that added card payment to Dexter machines saw 25–35% revenue increases across the board.</li>
<li><strong style="color:#fff;">Dexter's T-series lineup</strong> — T-300 (20 lb), T-400 (30 lb), T-600 (40 lb), T-900 (60 lb), up to 120 lb mega-load configurations. One manufacturer, one service relationship, one parts inventory.</li>
</ul>

<h3 style="color:#C8A661;font-size:20px;margin:28px 0 12px;">Continental Girbau: When It's Actually the Right Call</h3>

<p>I'm not a Dexter zealot. Continental Girbau builds excellent machines and there are real scenarios where they're the better choice. Let me be honest about when that is.</p>

<p><strong style="color:#fff;">On-premise laundry (OPL):</strong> Hotels, hospitals, nursing homes, athletic facilities, food service — anywhere with high-volume attended laundry that runs scheduled loads throughout the day. Continental's softmount washer-extractor design is built for this. No concrete plinth required, which makes installation in upper floors, retrofits, and structurally constrained spaces significantly easier.</p>

<p><strong style="color:#fff;">Attended WDF-primary stores:</strong> If your primary revenue model is wash-dry-fold with staff running the machines on defined schedules, Continental's cycle flexibility and programming depth are genuine advantages. The longer cycle time doesn't hurt you the same way when you control when machines run.</p>

<p><strong style="color:#fff;">Structural constraints:</strong> Hardmount machines (Dexter) require a reinforced concrete slab to handle the extraction vibration. If your location can't support that — upper floor retail, older building, specific lease restrictions — Continental's softmount eliminates the problem entirely.</p>

<p><strong style="color:#fff;">Hospitality and healthcare:</strong> Continental's WD series and flatwork ironers are industry-standard in hotel laundry. If you're building out an OPL for a hospitality client, Continental is often the right spec.</p>

<p>What Continental Girbau is <em>not</em> the right call for: a competitive vended laundromat in a market where cycle speed directly affects your Saturday morning throughput. In that context, the 23-minute Dexter cycle wins every time.</p>

<div style="background:linear-gradient(135deg,#09152B 0%,#16213e 100%);border-radius:10px;padding:28px;margin:36px 0;border:1px solid #C8A661;">
<h3 style="color:#fff;margin:0 0 14px;font-size:18px;">AAdvantage Quotes Both — And Helps You Pick the Right One</h3>
<p style="color:#94a3b8;margin:0 0 18px;line-height:1.7;">AAdvantage Laundry Systems is an authorized distributor for both Dexter and Continental Girbau. Their store design team will assess your specific situation — square footage, use case, structure, market — and recommend the right equipment mix. That recommendation comes with a free floor plan and ROI projection.</p>
<a href="${LINK}" target="_blank" rel="noopener" style="display:inline-block;background:#C8A661;color:#09152B;padding:12px 30px;border-radius:7px;font-weight:900;text-decoration:none;font-size:15px;">Request Free Equipment Consultation →</a>
</div>

<h2>What AAdvantage Actually Is</h2>

<p>The problem with buying laundromat equipment before AAdvantage built this system: regional territory fragmentation. Dexter's factory distribution network is organized geographically, and the coverage quality varied enormously by region. Great dealer in one state, nobody useful in the next. Call five numbers, get ghosted by three, deal with one who tells you he doesn't cover your county.</p>

<p>AAdvantage built a single national intake system on top of their existing distribution infrastructure. You fill out one form. They route your project — equipment, layout, install, service, financing — to the right team for your location. No territory excuses. No voicemail chains.</p>

<p>What you get when you submit:</p>

<div style="display:grid;gap:14px;margin:24px 0;">
<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(200,166,97,0.15);border-radius:10px;padding:18px 22px;"><strong style="color:#C8A661;display:block;margin-bottom:6px;">Real equipment quotes</strong><p style="color:#94a3b8;margin:0;line-height:1.65;">Actual pricing on Dexter and Continental Girbau — new and certified refurbished. Specific model numbers, not ballpark ranges.</p></div>
<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(200,166,97,0.15);border-radius:10px;padding:18px 22px;"><strong style="color:#C8A661;display:block;margin-bottom:6px;">Free store design</strong><p style="color:#94a3b8;margin:0;line-height:1.65;">CAD-quality floor plans optimized for your square footage, utility access, and revenue goals. Aisle spacing, washer-to-dryer ratios, WDF zone if you want it. An independent consultant charges $2,000–$5,000 for this.</p></div>
<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(200,166,97,0.15);border-radius:10px;padding:18px 22px;"><strong style="color:#C8A661;display:block;margin-bottom:6px;">Financing coordination</strong><p style="color:#94a3b8;margin:0;line-height:1.65;">Equipment leasing, low-rate loans, SBA pathway coordination, Section 179 write-off guidance. They see enough laundromat projects to understand what lenders actually want from coin-op underwriting.</p></div>
<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(200,166,97,0.15);border-radius:10px;padding:18px 22px;"><strong style="color:#C8A661;display:block;margin-bottom:6px;">Factory-certified installation</strong><p style="color:#94a3b8;margin:0;line-height:1.65;">Technicians who do commercial laundry install full-time, not general contractors who read the manual the day before they show up.</p></div>
<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(200,166,97,0.15);border-radius:10px;padding:18px 22px;"><strong style="color:#C8A661;display:block;margin-bottom:6px;">Ongoing service relationship</strong><p style="color:#94a3b8;margin:0;line-height:1.65;">Parts, preventive maintenance, emergency repair. The people who installed your machines are the same ones you call when something goes wrong at 2 a.m. on a Saturday.</p></div>
</div>

<h2>The Commission Transparency Part</h2>

<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:24px 28px;margin:28px 0;">
<p style="color:#e2e8f0;line-height:1.8;margin:0 0 14px;">Yes. I earn commission when deals close through that link. I'm telling you upfront because you deserve to know, and because I think hiding it is the move of someone who doesn't trust their own recommendation.</p>
<p style="color:#e2e8f0;line-height:1.8;margin:0 0 14px;">Two years ago I was on food stamps. The affiliate revenue from partnerships like AAdvantage is what keeps WashBizHub's core tools free — the 80+ calculators, the CLEANBI grading, the equipment error code database. No paywalls. No ads. No selling your data to equipment dealers. Just operators helping operators.</p>
<p style="color:#e2e8f0;line-height:1.8;margin:0;">And I'm using this exact form for my own equipment quotes right now as I get back into ownership. I don't recommend things I wouldn't use myself. That's the whole doctrine.</p>
</div>

<h2>The Sasquatch Formula Applied to Your Build</h2>

<p>TAKE → LEARN → EXPERIMENT → COMBINE → APPLY. Here's how it maps to getting your laundromat built or retooled:</p>

<p><strong style="color:#C8A661;">TAKE:</strong> Demographics, traffic counts, competition radius, utility rates, equipment pricing, lease terms, financing options. Take all of it in before you call anyone. Decisions made before you have the full picture cost more than the time it takes to gather it.</p>

<p><strong style="color:#C8A661;">LEARN:</strong> Know why the 23-minute Dexter cycle matters at scale. Know what a DSCR of 1.25 means to your SBA lender. Know what your store's revenue per square foot should look like in year 2. The operators who get in trouble are the ones who outsource their understanding to whoever is selling them something.</p>

<p><strong style="color:#C8A661;">EXPERIMENT:</strong> If you're adding WDF, run it 3 days a week before you hire a full-time attendant. If you're considering a second location, run the pro forma with conservative assumptions before you sign the LOI. Small tests before big commitments.</p>

<p><strong style="color:#C8A661;">COMBINE:</strong> Stack your advantages deliberately. Dexter's cycle speed plus AAdvantage's free design plus South End Capital's SBA expertise plus an ATM Depot placement. Each is good independently. Combined and sequenced correctly, they build a store that runs profitably from month one.</p>

<p><strong style="color:#C8A661;">APPLY:</strong> Then move. Indecision is the most expensive line item in any build. Every week you delay after analysis is complete is a week of revenue you don't get back. The same stubbornness that got me out of a wheelchair applies here: decide, commit, execute.</p>

<h2>Frequently Asked Questions</h2>

<h3>Why should I trust a recommendation from someone who earns commission?</h3>
<p>You shouldn't trust it blindly — you should evaluate it. I've told you exactly what I earn and why. I've told you I'm using this form myself. I've told you the specific scenarios where Continental Girbau is a better choice than Dexter, even though both are in AAdvantage's portfolio. If I were hiding the commission and pretending there was no financial relationship, that would be a reason to distrust me. Transparency is the test — not whether the commission exists.</p>

<h3>What's the difference between a new build and a retool through AAdvantage?</h3>
<p>New build: you're starting with an empty space or a gut renovation. AAdvantage designs your equipment mix from scratch, coordinates utility rough-ins with your contractor, and installs everything before your grand opening. Retool: you're replacing aging equipment in an operating store. AAdvantage can do phased replacements to minimize downtime, or help you plan a clean 4–6 week closure that pays back in higher post-retool revenue within 6–9 months.</p>

<h3>How does Dexter's G-Force extraction actually save money?</h3>
<p>G-Force is the centrifugal force generated during the extraction (spin) phase. Dexter's 200G+ extraction pulls more water out of fabric than lower-G machines. Less water in the clothes means shorter dryer cycles — typically 8–12 minutes less per load. At scale, across 100 dryer cycles per day, that's significant gas and electric savings every single day for 15 years. In high-utility-cost markets (California, New York, New England), the savings on a full Dexter install can exceed $15,000 annually versus lower-G equipment.</p>

<h3>Can I get Continental Girbau equipment through AAdvantage?</h3>
<p>Yes. AAdvantage is an authorized dealer for both Dexter and Continental Girbau. If your project is OPL, hospitality, healthcare, or a structurally constrained install where softmount is necessary, their design team will spec Continental appropriately. The intake form routes you to the right recommendation — not just the one that's easiest to sell.</p>

<h3>What if I've already been burned by a distributor who ghosted me?</h3>
<p>That's exactly who this is built for. The single intake system with national routing exists specifically because the old regional dealer model produced exactly that experience. AAdvantage's structure means your project doesn't depend on one local rep's follow-through — it's routed through a system with accountability at multiple levels. Fill out the form, give them your situation, and measure the response time and quality against what you got before.</p>

<h3>How does this connect to stroke recovery?</h3>
<p>The core principle of both is identical: eliminate wasted reps. In recovery, a wasted rep is time spent on ineffective therapy when effective therapy exists. In business, a wasted rep is a week spent chasing a distributor who won't deliver when one who will is 60 seconds away. The Sasquatch Formula applies to both because the enemy is always the same: friction between you and the right next action. Remove it.</p>

<div style="background:linear-gradient(135deg,#09152B 0%,#16213e 100%);border-radius:10px;padding:32px;margin:40px 0;border:1px solid #C8A661;text-align:center;">
<p style="color:#C8A661;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:2px;margin:0 0 12px;">Your Move</p>
<h2 style="color:#fff;margin:0 0 14px;font-size:26px;line-height:1.3;">December 3, 2018 — zero function, wheelchair, "never."<br>2026 — 90%+, building again, still climbing.</h2>
<p style="color:#94a3b8;margin:0 0 24px;max-width:520px;margin-left:auto;margin-right:auto;">Your "never" is just a sample size problem dressed up as a verdict. Fill out the form. Worst case — 60 seconds. Best case — machines running in 8–16 weeks and a store that compounds revenue for the next 20 years.</p>
<a href="${LINK}" target="_blank" rel="noopener" style="display:inline-block;background:#C8A661;color:#09152B;padding:16px 44px;border-radius:7px;font-weight:900;text-decoration:none;font-size:18px;">Click the Damn Link →</a>
<p style="color:#475569;font-size:13px;margin:16px 0 0;">— Nick "Stroked-Out Sasquatch" Kremers<br>Fort Smith, Arkansas · WashBizHub · strokerecoveryacademy.com</p>
</div>

<div style="background:rgba(200,166,97,0.08);border:1px solid rgba(200,166,97,0.2);border-radius:12px;padding:24px;margin:32px 0;">
<h3 style="color:#C8A661;margin:0 0 14px;">Go Deeper</h3>
<div style="display:flex;flex-wrap:wrap;gap:10px;">
<a href="/blog/aadvantage-laundry-systems-dexter-distributor-review-2026" style="color:#C8A661;background:rgba(200,166,97,0.1);padding:8px 16px;border-radius:6px;text-decoration:none;font-size:14px;border:1px solid rgba(200,166,97,0.2);">AAdvantage Full Review →</a>
<a href="/blog/dexter-vs-speed-queen-vs-continental-girbau-2026" style="color:#C8A661;background:rgba(200,166,97,0.1);padding:8px 16px;border-radius:6px;text-decoration:none;font-size:14px;border:1px solid rgba(200,166,97,0.2);">Dexter vs Continental vs Speed Queen →</a>
<a href="/blog/laundromat-equipment-retool-guide-2026" style="color:#C8A661;background:rgba(200,166,97,0.1);padding:8px 16px;border-radius:6px;text-decoration:none;font-size:14px;border:1px solid rgba(200,166,97,0.2);">Retool Guide →</a>
<a href="/blog/sba-loan-laundromat-complete-guide-2026" style="color:#C8A661;background:rgba(200,166,97,0.1);padding:8px 16px;border-radius:6px;text-decoration:none;font-size:14px;border:1px solid rgba(200,166,97,0.2);">SBA Loan Guide →</a>
<a href="/blog/laundromat-financing-complete-guide-2026" style="color:#C8A661;background:rgba(200,166,97,0.1);padding:8px 16px;border-radius:6px;text-decoration:none;font-size:14px;border:1px solid rgba(200,166,97,0.2);">Financing Guide →</a>
<a href="/funding-wizard" style="color:#C8A661;background:rgba(200,166,97,0.1);padding:8px 16px;border-radius:6px;text-decoration:none;font-size:14px;border:1px solid rgba(200,166,97,0.2);">Funding Wizard →</a>
</div>
</div>`;

async function run() {
  const client = await pool.connect();
  try {
    await client.query(`
      INSERT INTO blog_posts (
        slug, title, content, excerpt, meta_title, meta_description, meta_keywords,
        focus_keyphrases, featured_image, author_name, category, type, status,
        seo_score, date_published, date_modified, published
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'Nick Kremers','dexter_equipment','manual','published',99,$10,$10,true)
      ON CONFLICT (slug) DO UPDATE SET
        title=EXCLUDED.title, content=EXCLUDED.content, excerpt=EXCLUDED.excerpt,
        meta_title=EXCLUDED.meta_title, meta_description=EXCLUDED.meta_description,
        meta_keywords=EXCLUDED.meta_keywords, focus_keyphrases=EXCLUDED.focus_keyphrases,
        date_modified=EXCLUDED.date_modified, seo_score=99, published=true
    `, [
      'laundromat-doctrine-dexter-continental-girbau-aadvantage-nick-kremers',
      'The Laundromat Doctrine: Dexter, Continental Girbau, Commission Transparency & Starting from Zero',
      content,
      "WashBizHub founder Nick Kremers — stroke December 3, 2018, wheelchair 2.5 years, food stamps 2024, now 90%+ — gives his full honest breakdown of Dexter vs Continental Girbau, why he recommends AAdvantage, and exactly what he earns doing it.",
      'The Laundromat Doctrine: Dexter vs Continental Girbau, AAdvantage & Starting from Zero | Nick Kremers',
      "Nick Kremers — stroke survivor, 2.5 years in a wheelchair, food stamps in 2024 — gives his full honest breakdown of Dexter vs Continental Girbau equipment, commission transparency on AAdvantage, and the formula that rebuilt his life and business.",
      JSON.stringify([
        'Nick Kremers WashBizHub founder','Dexter vs Continental Girbau','AAdvantage Laundry Systems review',
        'laundromat equipment guide 2026','stroke survivor laundromat','Dexter washer dryer distributor',
        'Continental Girbau vs Dexter','laundromat doctrine','commission transparent affiliate'
      ]),
      JSON.stringify([
        'Dexter vs Continental Girbau laundromat 2026',
        'Nick Kremers laundromat doctrine AAdvantage',
        'AAdvantage Laundry Systems honest review'
      ]),
      '/attached_assets/big_dexter_laundromat_1765330833076.jpg',
      today
    ]);
    console.log('Seeded cornerstone post');
    console.log('Content length:', content.length, 'chars');
  } finally {
    client.release();
    pool.end();
  }
}
run().catch(e => { console.error(e); process.exit(1); });
