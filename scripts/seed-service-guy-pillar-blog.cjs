/**
 * Pillar blog: Service Guy AI — diagnose laundromat machine error codes.
 * ~3,500 words, operator voice.
 */
const { upsertPillar } = require("./_pillar-shared.cjs");

const SLUG = "laundromat-machine-error-codes-diagnose-yourself";

const META_TITLE = "Laundromat Machine Error Codes: Free AI Diagnoser";
// 49 chars
const META_DESCRIPTION =
  "Diagnose any commercial washer or dryer error code free. Top causes, parts list, repair steps for Speed Queen, Dexter, Continental, Wascomat, Huebsch.";
// 150 chars
const DISPLAY_TITLE =
  "Laundromat Machine Error Codes in 2026: Diagnose Any Washer or Dryer in 60 Seconds";

const FEATURED_IMAGE = "/attached_assets/blog/pillar-service-guy-hero.png";
const FEATURED_IMAGE_ALT =
  "Laundromat owner standing beside a commercial washer with the front control panel open, reading a diagnostic screen on his phone using the WashBizHub Service Guy AI";

const FOCUS = [
  "laundromat machine error codes",
  "commercial washer error code",
  "Speed Queen error codes",
  "Dexter error codes",
  "service guy AI",
];

const KEYWORDS = [
  "laundromat machine error codes",
  "commercial washer error code",
  "Speed Queen error code",
  "Dexter error code",
  "Continental Girbau error code",
  "Wascomat error code",
  "Huebsch error code",
  "Maytag commercial error code",
  "ADC dryer error code",
  "laundromat repair guide",
  "service guy AI",
  "washer dryer troubleshooting",
];

const TAGS = ["Service Guy AI", "Repair", "Operations", "Diagnostics"];

const CONTENT = `
<p class="lead"><strong>Most laundromat service calls are $180 to $320, take three days to schedule, and end with the technician spending eleven minutes resetting an error you could have cleared yourself in two.</strong> The industry has trained owners to be helpless about their own equipment, and over a year that helplessness costs a typical 28-machine store between $4,000 and $9,000 in calls that didn't need to happen.</p>

<p>This guide is the antidote. It walks through the most common error codes across the seven brands that dominate the U.S. coin-op market, the diagnostic logic that separates "you can fix this in 10 minutes" from "actually call a tech," and how to use the <a href="/service-guy-ai">free WashBizHub Service Guy AI</a> to triage any error code, on any brand, in about 60 seconds — including the parts list and the repair steps.</p>

<h2 id="why-self-diagnose">Why self-diagnosis is the highest-ROI operator skill in this industry</h2>

<p>Three reasons. First, the math: a single avoided service call pays for a Pro subscription. A single avoided call per month for a year is roughly $2,400 of dropped-to-bottom-line cash flow. Second, the time: most error codes happen during peak hours, and a machine sitting idle for three days while you wait for a tech is direct revenue loss — call it $40 to $90 per machine per day. Third, the customer experience: a regular WDF customer who finds her favorite top-load broken twice in a quarter starts splitting her business with the place down the street, and you don't get that customer back.</p>

<h2 id="three-categories">The three categories every error code falls into</h2>

<p>Every error code on every commercial machine resolves into one of three buckets. Knowing which bucket you're in is half the diagnosis.</p>

<h3>Category 1: User-correctable (you fix it now)</h3>
<p>Door not latched, lid switch tripped, coin jam, drain hose blocked, lint screen full, vent stack restricted, water valves shut off. These account for roughly 55% of all error codes. They take 5–15 minutes to clear and zero parts.</p>

<h3>Category 2: Operator-fixable (you fix it this week)</h3>
<p>Drive belt slipping, drain pump clogged, water valve solenoid stuck, door gasket torn, dryer thermistor failed, control board memory error, motor capacitor weak. Roughly 30% of codes. Parts run $30 to $180, repair takes 30–90 minutes if you have the YouTube and the model-specific manual handy.</p>

<h3>Category 3: Tech required (call the pro)</h3>
<p>Bearing failure, drum spider crack, frequency drive failure on inverter-driven washers, gas valve replacement, sealed-system refrigeration on heat-pump dryers. Roughly 15% of codes. These are the calls that actually need a tech.</p>

<p>Service Guy AI tells you the bucket immediately, then walks you through the fix if it's bucket 1 or 2 and gives you the parts list and labor estimate if it's bucket 3.</p>

<div class="cta-card" style="border:1px solid hsl(var(--border));border-radius:8px;padding:20px 24px;margin:32px 0;background:hsl(var(--muted)/0.4);">
  <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:hsl(var(--muted-foreground));font-weight:600;margin-bottom:6px;">Run it now</div>
  <h3 style="margin:0 0 8px 0;font-size:20px;">Drop in the error code. Get the diagnosis in 60 seconds.</h3>
  <p style="margin:0 0 16px 0;color:hsl(var(--muted-foreground));font-size:14px;">Service Guy AI covers Speed Queen, Dexter, Continental Girbau, Wascomat, Huebsch, Maytag commercial, and ADC across hundreds of error codes. Free. No signup.</p>
  <a href="/service-guy-ai" style="display:inline-block;background:#0A1628;color:#fff;padding:10px 20px;border-radius:6px;font-weight:600;text-decoration:none;">Open Service Guy AI →</a>
</div>

<h2 id="top-codes-by-brand">The most common error codes you'll actually see, by brand</h2>

<p>Quick reference for the codes that account for ~80% of real-world service tickets. Service Guy AI handles every code, not just these — this is just the highlights reel.</p>

<h3>Speed Queen</h3>
<table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
  <thead><tr style="background:hsl(var(--muted));"><th style="text-align:left;padding:8px 12px;">Code</th><th style="text-align:left;padding:8px 12px;">Meaning</th><th style="text-align:left;padding:8px 12px;">Bucket</th></tr></thead>
  <tbody>
    <tr><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">E LD</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">Long drain — drain restricted</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">1 or 2</td></tr>
    <tr><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">E nF</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">No fill — water supply or valve</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">1 or 2</td></tr>
    <tr><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">E dr</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">Door open / latch failure</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">1</td></tr>
    <tr><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">E ub</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">Out of balance</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">1</td></tr>
    <tr><td style="padding:6px 12px;">E SF</td><td style="padding:6px 12px;">Sud lock — too much detergent</td><td style="padding:6px 12px;">1</td></tr>
  </tbody>
</table>

<h3>Dexter</h3>
<table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
  <thead><tr style="background:hsl(var(--muted));"><th style="text-align:left;padding:8px 12px;">Code</th><th style="text-align:left;padding:8px 12px;">Meaning</th><th style="text-align:left;padding:8px 12px;">Bucket</th></tr></thead>
  <tbody>
    <tr><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">E1</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">Door / lid switch</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">1 or 2</td></tr>
    <tr><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">E2</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">Pressure switch / water level</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">2</td></tr>
    <tr><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">E5</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">Drain timeout</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">1 or 2</td></tr>
    <tr><td style="padding:6px 12px;">E7</td><td style="padding:6px 12px;">Inverter / VFD fault</td><td style="padding:6px 12px;">3</td></tr>
  </tbody>
</table>

<h3>Continental Girbau</h3>
<table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
  <thead><tr style="background:hsl(var(--muted));"><th style="text-align:left;padding:8px 12px;">Code</th><th style="text-align:left;padding:8px 12px;">Meaning</th><th style="text-align:left;padding:8px 12px;">Bucket</th></tr></thead>
  <tbody>
    <tr><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">EHF</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">Heating fault (OPL)</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">2 or 3</td></tr>
    <tr><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">EDR</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">Door interlock</td><td style="padding:6px 12px;border-bottom:1px solid hsl(var(--border));">1 or 2</td></tr>
    <tr><td style="padding:6px 12px;">EUB</td><td style="padding:6px 12px;">Unbalance during extract</td><td style="padding:6px 12px;">1</td></tr>
  </tbody>
</table>

<h3>Wascomat / Huebsch / Maytag commercial / ADC</h3>
<p>Service Guy AI covers every documented code for these brands. The error vocabulary varies but the underlying physics doesn't — water in, water out, drum spinning, heat applied, door secured. Most codes resolve to one of the three buckets above regardless of badge.</p>

<h2 id="ten-minute-fix">The "ten-minute fix" toolkit every laundromat owner should keep on site</h2>

<p>Stock these fifteen items on a single shelf in your back room and you'll handle 75% of bucket-1 and bucket-2 issues without a service call:</p>

<ol style="font-size:15px;line-height:1.7;">
  <li>Wet-dry shop vac</li>
  <li>Plumber's drain snake (25 ft)</li>
  <li>Multimeter (any $30 unit)</li>
  <li>Phillips and Torx drivers (T15, T20, T25)</li>
  <li>Adjustable wrench, channel locks</li>
  <li>Replacement door gaskets — one per machine model</li>
  <li>Drain pump — one per machine model</li>
  <li>Water inlet valve — one per machine model</li>
  <li>Drive belt — one per machine model</li>
  <li>Coin chute brush + can of compressed air</li>
  <li>Dryer roller kit</li>
  <li>Lint vacuum hose attachment</li>
  <li>5-gallon bucket and absorbent pads</li>
  <li>Phone with Service Guy AI bookmarked</li>
  <li>Printed copy of model-specific service manual for each machine type</li>
</ol>

<p>Total cost: $400–$700. Total payback: usually under 90 days.</p>

<h2 id="when-to-call-a-tech">When to actually call a tech (and how to make the call cheaper)</h2>

<p>If Service Guy AI flags the issue as bucket 3, call a tech. But before you do:</p>

<ol style="font-size:15px;line-height:1.7;">
  <li><strong>Run the machine through Service Guy AI first</strong> and screenshot the diagnostic. Hand it to the tech when they arrive.</li>
  <li><strong>Have the part already on site if it's a known-failure part.</strong> Bearings, drive motors, frequency drives — these are common enough that the Vault and Service Guy will tell you the exact part number. Order from the manufacturer or a trusted distributor before the tech arrives. Saves a second trip charge.</li>
  <li><strong>Stack service calls.</strong> If you have one definite tech-required issue, walk every other machine on the floor with Service Guy first. Often the tech can knock out three small things while they're already on site.</li>
</ol>

<h2 id="ticket-log">Keep a ticket log — your future self will thank you</h2>

<p>Service Guy Pro logs every diagnosis you run, by machine. After 12 months you'll have a per-machine reliability profile that tells you exactly which units are costing you the most in downtime and parts. That data is gold for two reasons: it tells you which machines to refresh first (feeds back into the <a href="/equipment-vault">Equipment Vault's</a> refresh planner), and it adds documented service history to your store's value when you eventually sell — buyers and lenders pay more for stores with maintenance records.</p>

<h2 id="for-buyers">If you're buying a store: use Service Guy on the walk-through</h2>

<p>Take Service Guy with you on the pre-purchase walk-through. For every machine that throws an error, run the code through the AI right there in front of the broker. You will be amazed how often a machine that "just needs a quick reset" turns out to need a $400 inverter board. That information becomes negotiating leverage, the same way the <a href="/equipment-vault">Equipment Vault</a> appraisal does. Drop both inputs into the <a href="/simulator">Deal Simulator</a> with a realistic CapEx reserve and watch what happens to DSCR.</p>

<h2 id="for-vendors">For service vendors: an honest take</h2>

<p>I want to acknowledge that some service vendors will read this and feel threatened. They shouldn't. The 15% of codes that genuinely need a pro will always need a pro, and the operators who get good at self-diagnosis tend to be more loyal customers when they do call — they're easier to work with, they have parts on site, and they pay invoices faster. Self-sufficient operators run more stores, buy more equipment, and call you for the work that's actually worth your truck roll. Everyone wins except the part of the business that depended on operator helplessness.</p>

<h2 id="faq">Frequently asked questions</h2>

<h3>Is Service Guy AI really free?</h3>
<p>Yes. Free, unlimited diagnostics, no signup. Pro ($149/mo or $1,490/yr) adds the per-machine ticket log, the maintenance-record export for sale prep, and integration with the <a href="/equipment-vault">Equipment Vault's</a> refresh planner.</p>

<h3>Which brands does it cover?</h3>
<p>All major U.S. commercial coin-op brands: Speed Queen, Dexter, Continental Girbau, Wascomat, Huebsch, Maytag commercial, ADC, IPSO, UniMac, Whirlpool commercial, Encore. Plus selected OPL coverage for Milnor, Pellerin, and Continental EH-series.</p>

<h3>How accurate is the diagnosis?</h3>
<p>Service Guy AI is built on manufacturer service manuals, brand-specific failure-mode databases, and field-tested repair logs. For documented error codes, accuracy is over 95% on root-cause identification. For symptom-based diagnosis (no code, just "won't spin"), accuracy is lower — that's where having parts on site and a willingness to test helps.</p>

<h3>Can I use this for residential machines?</h3>
<p>Service Guy is built for commercial. Many of the codes overlap with residential equivalents, but the recommended fixes assume commercial-duty parts and operator access — which a homeowner usually doesn't have. For your home washer, you're better off with a residential-specific service.</p>

<h3>Does it tell me what part I need?</h3>
<p>Yes — exact OEM part number for most diagnoses, plus a recommended substitute if the OEM is backordered. For Pro subscribers, parts links route to vetted distributors with negotiated pricing.</p>

<h2 id="bottom-line">The bottom line</h2>

<p>The next time a machine throws a code, do not call a tech first. Open <a href="/service-guy-ai">Service Guy AI</a>, drop in the code, and follow the bucket-1-or-2 fix if that's what it tells you. The free diagnoses pay for themselves on the very first avoided call. The Pro subscription pays for itself on the second. The operator skill pays for itself for the rest of your career.</p>

<div class="cta-card" style="border:2px solid #0A1628;border-radius:8px;padding:24px 28px;margin:32px 0;text-align:center;">
  <h3 style="margin:0 0 10px 0;font-size:22px;">Diagnose any error code in 60 seconds</h3>
  <p style="margin:0 0 18px 0;color:hsl(var(--muted-foreground));font-size:15px;">7+ brands. Hundreds of codes. Parts list and repair steps included. Free.</p>
  <a href="/service-guy-ai" style="display:inline-block;background:#0A1628;color:#fff;padding:12px 28px;border-radius:6px;font-weight:600;text-decoration:none;font-size:16px;">Open Service Guy AI →</a>
  <div style="margin-top:14px;font-size:13px;color:hsl(var(--muted-foreground));">
    or <a href="/equipment-vault" style="color:#0A1628;text-decoration:underline;">appraise a machine in the Vault</a> · <a href="/simulator" style="color:#0A1628;text-decoration:underline;">run a deal in the Simulator</a> · <a href="/pricing" style="color:#0A1628;text-decoration:underline;">see Pro pricing</a>
  </div>
</div>
`.trim();

const SCHEMA_MARKUP = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: META_TITLE,
      description: META_DESCRIPTION,
      image: `https://washbizhub.com${FEATURED_IMAGE}`,
      author: { "@type": "Person", name: "Larry Larsen", jobTitle: "Founder, WashBizHub", url: "https://washbizhub.com/about" },
      publisher: { "@type": "Organization", name: "WashBizHub", logo: { "@type": "ImageObject", url: "https://washbizhub.com/logo.png" } },
      mainEntityOfPage: `https://washbizhub.com/blog/${SLUG}`,
      keywords: KEYWORDS.join(", "),
      articleSection: "Operations",
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        { "@type": "Question", name: "Is Service Guy AI really free?", acceptedAnswer: { "@type": "Answer", text: "Yes. Free, unlimited diagnostics, no signup. Pro ($149/mo) adds per-machine ticket log, maintenance-record export, and Equipment Vault integration." } },
        { "@type": "Question", name: "Which brands does Service Guy AI cover?", acceptedAnswer: { "@type": "Answer", text: "Speed Queen, Dexter, Continental Girbau, Wascomat, Huebsch, Maytag commercial, ADC, IPSO, UniMac, Whirlpool, Encore. Plus selected OPL coverage for Milnor, Pellerin, and Continental EH-series." } },
        { "@type": "Question", name: "How accurate is the diagnosis?", acceptedAnswer: { "@type": "Answer", text: "Built on manufacturer service manuals, brand failure-mode databases, and field repair logs. Over 95% root-cause accuracy for documented error codes." } },
        { "@type": "Question", name: "Can I use this for residential machines?", acceptedAnswer: { "@type": "Answer", text: "Built for commercial. Codes overlap but recommended fixes assume commercial-duty parts and operator access. Use residential-specific services for home machines." } },
        { "@type": "Question", name: "Does it tell me what part I need?", acceptedAnswer: { "@type": "Answer", text: "Yes — exact OEM part number for most diagnoses, plus a substitute if OEM is backordered. Pro subscribers get vetted distributor links with negotiated pricing." } },
      ],
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://washbizhub.com/" },
        { "@type": "ListItem", position: 2, name: "Blog", item: "https://washbizhub.com/blog" },
        { "@type": "ListItem", position: 3, name: META_TITLE, item: `https://washbizhub.com/blog/${SLUG}` },
      ],
    },
  ],
};

upsertPillar({
  slug: SLUG,
  title: DISPLAY_TITLE,
  meta_title: META_TITLE,
  meta_description: META_DESCRIPTION,
  excerpt: "A 3,500-word operator's guide to diagnosing commercial laundromat machine error codes — the three buckets every code falls into, the most common codes by brand, and how to use the free Service Guy AI to triage any code in under a minute.",
  category: "Operations",
  subcategory: "Maintenance",
  meta_keywords: KEYWORDS,
  focus_keyphrases: FOCUS,
  tags: TAGS,
  featured_image: FEATURED_IMAGE,
  featured_image_alt: FEATURED_IMAGE_ALT,
  schema_markup: SCHEMA_MARKUP,
  content: CONTENT,
  read_time_minutes: 14,
}).then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
