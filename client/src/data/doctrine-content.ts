export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DoctrineChapterContent {
  id: string;
  number: number;
  part: string;
  partTitle: string;
  title: string;
  subtitle: string;
  epigraph?: string;
  estimatedMinutes: number;
  isFree: boolean;
  content: string;
  keyTakeaways: string[];
  actionItems: string[];
  quizQuestions: QuizQuestion[];
  relatedTemplates: string[];
  relatedTools: string[];
}

export const DOCTRINE_CHAPTERS: DoctrineChapterContent[] = [
  {
    id: "ch-1",
    number: 1,
    part: "I",
    partTitle: "Foundations of a Legacy",
    title: "The Three-Generation Blueprint",
    subtitle: "How the Kremers family built a laundromat legacy — and what you can learn from 50+ years of operation",
    epigraph: "You don't just build a laundromat. You architect one — every lease, machine, and inch of tile is a decision that either compounds or collapses.",
    estimatedMinutes: 25,
    isFree: true,
    content: `## The Kremers Family Story

The Kremers family didn't find the laundry business — it found them.

**Grandpa Jerry** ran Speed Queen routes through Arkansas long before "passive income" was a buzzword. He'd drive that old Ford pickup from store to store, hauling coin boxes that weighed more than a backpack. He taught us that clean clothes were just the surface — the real business was **dependability**.

**Dad (Guy Kremers)** carried the torch with Kremers Laundry Equipment Company. He sold, repaired, and designed laundromats back when everything was still quarters and keys. He rebuilt Maytag 5-light top loaders, installed Dexters, and designed self-service layouts that still stand today.

**Nick (Third Generation)** grew up in the back of a service truck. His first toolkit came before his first report card. He learned to lift machines before he learned to balance a checkbook.

> **The Stroke That Changed Everything**: That legacy didn't end when a stroke almost took Nick out at 35. What started as survival became a doctrine — structure, discipline, and accountability. That same mindset drives this entire course.

---

## The Three Pillars of the Kremers Way

| Pillar | Principle | Application |
|--------|-----------|-------------|
| 1. Foundation First | Location and lease determine 80% of success | Never compromise on site selection |
| 2. Systems Over Hustle | Design beats improvisation every time | Document everything, automate what you can |
| 3. Numbers Don't Lie | Track metrics religiously or fail slowly | Weekly reviews, monthly deep-dives |

---

## The Evolution of the Industry

| Era | Technology | Revenue Model | Key Challenge |
|-----|-----------|---------------|---------------|
| 1950s-1970s | Coin-op only | Quarters | Machine reliability |
| 1980s-1990s | Card readers emerge | Mixed payment | Customer education |
| 2000s-2010s | Digital payments | Cards + coins | Technology adoption |
| 2020s+ | App-based, IoT | Subscription + per-use | Integration complexity |

The business has changed. The fundamentals haven't.

---

## Workbook: Your Laundromat Vision

Complete this self-assessment before you buy or build:

- [ ] Why do you want to own a laundromat? (Passive income / Career change / Portfolio diversification / Family legacy)
- [ ] What's your experience level? (Beginner / Some business experience / Worked in a laundromat / Currently own one)
- [ ] What's your capital situation? (Under $50K / $50K-$150K / $150K-$300K / $300K+)
- [ ] What's your time commitment? (Fully hands-off / Part-time 10-20 hrs / Full-time 40+ hrs)
- [ ] What's your 5-year goal? (Single store / 2-3 store portfolio / 5+ store empire / Buy, optimize, flip)`,
    keyTakeaways: [
      "Location and lease determine 80% of your success — never compromise on site selection",
      "Systems over hustle — design beats improvisation every time",
      "Track metrics religiously or fail slowly — weekly reviews, monthly deep-dives",
      "The fundamentals haven't changed even as technology has evolved",
    ],
    actionItems: [
      "Complete the Laundromat Vision workbook above",
      "Define your capital situation honestly",
      "Set a clear 5-year goal before evaluating any deal",
    ],
    quizQuestions: [
      { id: "q1-1", question: "According to the Kremers Way, what determines 80% of a laundromat's success?", options: ["Equipment brand", "Location and lease", "Marketing strategy", "Staffing quality"], correctIndex: 1, explanation: "The first pillar — Foundation First — establishes that location and lease determine 80% of success." },
      { id: "q1-2", question: "What is the second pillar of the Kremers Way?", options: ["Numbers Don't Lie", "Foundation First", "Systems Over Hustle", "Cash is King"], correctIndex: 2, explanation: "Systems Over Hustle means design beats improvisation every time. Document everything, automate what you can." },
      { id: "q1-3", question: "In what era did app-based and IoT payment systems emerge?", options: ["1980s-1990s", "2000s-2010s", "2020s+", "1950s-1970s"], correctIndex: 2, explanation: "The 2020s+ era introduced app-based, IoT-enabled systems with subscription + per-use revenue models." },
    ],
    relatedTemplates: [],
    relatedTools: [],
  },
  {
    id: "ch-2",
    number: 2,
    part: "I",
    partTitle: "Foundations of a Legacy",
    title: "The Truth About This Business",
    subtitle: "Real numbers, real margins, real expectations — no Instagram fantasy",
    epigraph: "Laundromats are not easy money. They are relatively simple businesses with narrow margins for error.",
    estimatedMinutes: 30,
    isFree: true,
    content: `## The Real Economics

Let's be real: laundromats are **not** "easy money."

They are relatively simple businesses with narrow margins for error. Get the big things right — location, lease, equipment — and the math works. Get them wrong, and you'll bleed cash quietly until there's nothing left.

> **Kremers Tip**: "Anyone who tells you a laundromat is passive income from day one is either lying or selling you something. Even the best-run stores require active attention — especially in the first 18 months."

---

## Industry Reality Check

| Metric | Realistic Range | Red Flag |
|--------|----------------|----------|
| Revenue per sq ft/year | $40-$80 | Below $35 |
| EBITDA margin | 25-38% | Below 20% |
| Equipment useful life | 12-18 years | Requires replacement before ROI |
| Break-even timeline | 18-36 months | Over 48 months |
| Turns per day (avg) | 4-7 | Below 3 |
| Utility cost as % revenue | 18-25% | Over 30% |

---

## The Five Wealth Killers

These are the five things that destroy laundromat profitability faster than anything else:

1. **Bad Leases**: Assignment clauses that block your exit, rent escalators that eat your margins, demolition clauses that can end your business overnight
2. **Wrong Location**: Low foot traffic, wrong demographics, too much competition within a 1-mile radius
3. **Overpaying for Equipment**: Buying new when used would do, or choosing the wrong capacity mix for your market
4. **Ignoring Maintenance**: Reactive instead of preventive maintenance costs 3-5x more and cuts machine life in half
5. **No Systems**: Running on gut feel instead of data means you won't know you're failing until it's too late

---

## Revenue Model Breakdown

| Revenue Stream | % of Total | Notes |
|---------------|-----------|-------|
| Self-service wash/dry | 60-75% | Core business |
| Wash-dry-fold (WDF) | 15-30% | Higher margin, labor-intensive |
| Vending/ancillary | 3-8% | Soap, drinks, snacks |
| Commercial accounts | 5-15% | Restaurants, hotels, salons |

> **Larry Says**: "The operators who thrive have multiple revenue streams. Don't put all your eggs in the quarter basket."

---

## Workbook: Your Financial Reality Check

- [ ] What is your total available capital (cash + approved financing)?
- [ ] What is your minimum acceptable monthly income from the business?
- [ ] How many months can you operate at a loss before you're in trouble?
- [ ] Do you have a separate emergency fund (6 months personal expenses)?`,
    keyTakeaways: [
      "Realistic EBITDA margins are 25-38% — anything promised above 40% is likely inflated",
      "Five wealth killers: bad leases, wrong location, overpaying for equipment, ignoring maintenance, no systems",
      "Multiple revenue streams are essential — self-service alone isn't enough for maximum profitability",
      "Break-even typically takes 18-36 months — plan your cash reserves accordingly",
    ],
    actionItems: [
      "Complete the Financial Reality Check workbook",
      "Calculate your true total available capital",
      "Determine how many months you can operate at a loss",
    ],
    quizQuestions: [
      { id: "q2-1", question: "What is a realistic EBITDA margin range for a well-run laundromat?", options: ["40-55%", "25-38%", "10-15%", "50-65%"], correctIndex: 1, explanation: "Realistic EBITDA margins fall between 25-38%. Claims above 40% should be verified carefully." },
      { id: "q2-2", question: "What percentage of revenue should utility costs typically represent?", options: ["5-10%", "10-15%", "18-25%", "30-40%"], correctIndex: 2, explanation: "Utility costs typically run 18-25% of revenue. Over 30% is a red flag indicating inefficiency." },
      { id: "q2-3", question: "Which is NOT one of the Five Wealth Killers?", options: ["Bad leases", "Wrong location", "Too many employees", "Ignoring maintenance"], correctIndex: 2, explanation: "The Five Wealth Killers are bad leases, wrong location, overpaying for equipment, ignoring maintenance, and no systems." },
    ],
    relatedTemplates: ["financial-plan-template"],
    relatedTools: [],
  },
  {
    id: "ch-3",
    number: 3,
    part: "I",
    partTitle: "Foundations of a Legacy",
    title: "Location Is Law",
    subtitle: "The CLEANBI scoring system, demographic analysis, and why 80% of your success is decided before you sign a lease",
    epigraph: "Location isn't the most important thing. It's the only thing.",
    estimatedMinutes: 35,
    isFree: true,
    content: `## The CLEANBI Scoring System

Location selection is the single most impactful decision you'll make. The CLEANBI system evaluates locations across 17 weighted factors to produce an objective, data-driven score.

> **Kremers Tip**: "I've seen operators spend months debating equipment brands and 10 minutes picking a location. That's backwards. Get the location right and almost everything else becomes easier."

---

## The 17 CLEANBI Factors

| Category | Factor | Weight |
|----------|--------|--------|
| Demographics | Population density (1-mi) | High |
| Demographics | Median household income | High |
| Demographics | Renter percentage | High |
| Demographics | Household size | Medium |
| Competition | Competitors within 1 mile | High |
| Competition | Nearest competitor distance | Medium |
| Competition | Competitor quality/age | Medium |
| Accessibility | Walk score | High |
| Accessibility | Transit score | Medium |
| Accessibility | Parking availability | Medium |
| Traffic | Vehicle traffic count | Medium |
| Traffic | Foot traffic patterns | Medium |
| Economics | Commercial rent per sq ft | High |
| Economics | Area growth trend | Medium |
| Visibility | Street visibility | Medium |
| Visibility | Signage potential | Low |
| Infrastructure | Utility access/cost | Medium |

---

## Location Decision Framework

### The 5-Minute Drive Rule
Your primary market is everyone within a 5-minute drive. That's your universe. Here's what you need to know about them:

- **Population**: Minimum 20,000 people within a 3-mile radius
- **Renters**: At least 40% renter-occupied households (your core customer)
- **Income**: $25,000-$60,000 median household income (sweet spot for self-service)
- **Competition**: No more than 1 competitor per 10,000 people

### Red Flags in Location Selection
- [ ] Population declining year-over-year
- [ ] Major competitor within 0.5 miles with newer equipment
- [ ] Median income over $80K (customers own their own machines)
- [ ] No anchor tenants nearby (grocery, dollar store, etc.)
- [ ] Limited parking (fewer than 15 spaces)
- [ ] Poor street visibility from main road

---

## Workbook: Location Evaluation Scorecard

Rate each factor 1-10 for your target location:

- [ ] Population density (1-mi radius): ___/10
- [ ] Renter percentage: ___/10
- [ ] Median household income fit: ___/10
- [ ] Competitor distance & quality: ___/10
- [ ] Walk/transit score: ___/10
- [ ] Parking & accessibility: ___/10
- [ ] Street visibility: ___/10
- [ ] Anchor tenant proximity: ___/10

**Total: ___/80** — Above 60 = Strong site. 45-60 = Proceed with caution. Below 45 = Keep looking.`,
    keyTakeaways: [
      "CLEANBI evaluates 17 weighted factors across demographics, competition, accessibility, traffic, economics, visibility, and infrastructure",
      "Primary market = everyone within a 5-minute drive radius",
      "Sweet spot demographics: 40%+ renters, $25K-$60K median income, 20K+ population within 3 miles",
      "Competition rule of thumb: no more than 1 competitor per 10,000 people",
    ],
    actionItems: [
      "Run a CLEANBI analysis on your target location using the Explorer tool",
      "Complete the Location Evaluation Scorecard",
      "Check the 5-minute drive radius for competitors",
      "Verify demographic data matches the sweet spot ranges",
    ],
    quizQuestions: [
      { id: "q3-1", question: "What is the minimum renter-occupied household percentage for an ideal laundromat location?", options: ["20%", "30%", "40%", "60%"], correctIndex: 2, explanation: "At least 40% renter-occupied households is ideal — renters are your core self-service customer." },
      { id: "q3-2", question: "How many CLEANBI scoring factors are used to evaluate a location?", options: ["10", "13", "17", "20"], correctIndex: 2, explanation: "CLEANBI uses 17 weighted factors across 7 categories." },
      { id: "q3-3", question: "What is the competition rule of thumb?", options: ["No more than 1 per 5,000 people", "No more than 1 per 10,000 people", "No more than 2 per 10,000 people", "No more than 1 per 20,000 people"], correctIndex: 1, explanation: "The rule of thumb is no more than 1 competitor per 10,000 people in the trade area." },
    ],
    relatedTemplates: ["due-diligence-verifier"],
    relatedTools: ["CLEANBI Explorer", "Locator Map"],
  },
  {
    id: "ch-4",
    number: 4,
    part: "I",
    partTitle: "Foundations of a Legacy",
    title: "Lease Logic and Negotiation Survival",
    subtitle: "Larry Larsen's 50 lease traps, assignment clauses, rent escalation math, and scripts that save you thousands",
    epigraph: "Your lease is either your greatest asset or your tightest noose. There is no middle ground.",
    estimatedMinutes: 40,
    isFree: true,
    content: `## Why Leases Kill More Deals Than Bad Equipment

> **Larry Says**: "I've seen more operators lose their businesses to bad leases than to bad machines. A dryer you can replace. A lease clause that blocks your sale? That's a death sentence for your investment."

The lease is the foundation of your entire business. It determines:
- Whether you can sell the business
- How much your rent will increase
- Whether the landlord can demolish your location
- Who pays for what when things break

---

## The 5 Categories of Lease Traps

### Critical Traps (Can Kill Your Business)
1. **No Assignment Clause** — Without the right to assign your lease, you cannot sell your business
2. **Demolition Clause** — Landlord can terminate your lease to redevelop the property
3. **Exclusive Use Missing** — Nothing prevents landlord from renting adjacent space to a competitor
4. **Personal Guarantee with No Cap** — You're personally liable for the entire remaining lease
5. **No Option to Renew** — Your business has an expiration date

### Serious Traps (Cost You Thousands)
6. **Uncapped CAM Charges** — Common Area Maintenance can double without limits
7. **Percentage Rent Clause** — Landlord takes a cut of revenue above a threshold
8. **HVAC Responsibility** — Full HVAC replacement can cost $15,000-$40,000
9. **Unreasonable Rent Escalators** — Above 3% annual = your margins shrink every year
10. **No Right to Sublease** — Can't sublease unused space for additional income

---

## Rent Escalation Math

| Year | Base Rent | 3% Escalator | 5% Escalator | Difference |
|------|-----------|-------------|-------------|------------|
| 1 | $5,000/mo | $5,000 | $5,000 | $0 |
| 3 | $5,000/mo | $5,309 | $5,513 | -$204/mo |
| 5 | $5,000/mo | $5,627 | $6,077 | -$450/mo |
| 10 | $5,000/mo | $6,524 | $7,764 | -$1,240/mo |

> **Kremers Tip**: "Over a 10-year lease, the difference between a 3% and 5% escalator on $5,000/mo base rent is over $14,880 per year by year 10. That's not a rounding error — that's your profit margin."

---

## The Occupancy Cost Rule

**Your total occupancy cost (rent + CAM + insurance + property tax) should never exceed 20-25% of gross revenue.**

| Monthly Revenue | Max Occupancy Cost (25%) | Max Base Rent (est.) |
|----------------|------------------------|---------------------|
| $15,000 | $3,750 | $2,800 |
| $25,000 | $6,250 | $4,700 |
| $40,000 | $10,000 | $7,500 |
| $60,000 | $15,000 | $11,250 |

---

## Workbook: Lease Red Flag Checker

Score your lease (each item = 1 point if your lease PASSES):

- [ ] Assignment clause included and reasonable
- [ ] No demolition clause (or strong protections)
- [ ] Exclusive use clause for laundromat services
- [ ] Rent escalator capped at 3% or less
- [ ] CAM charges capped with audit rights
- [ ] At least two 5-year renewal options
- [ ] Landlord responsible for structural/roof/HVAC
- [ ] Right to sublease with reasonable consent
- [ ] 60+ days notice before any termination
- [ ] Personal guarantee limited to 1-2 years

**Score: ___/10** — 8+ = Strong lease. 5-7 = Negotiate hard. Below 5 = Walk away or get a real estate attorney.`,
    keyTakeaways: [
      "Your lease is either your greatest asset or your tightest noose — there is no middle ground",
      "No assignment clause = you cannot sell your business. This is non-negotiable.",
      "Total occupancy cost should never exceed 20-25% of gross revenue",
      "The difference between 3% and 5% rent escalators compounds dramatically over time",
    ],
    actionItems: [
      "Download and use the Lease Red Flag Checklist on any lease you're evaluating",
      "Calculate the total occupancy cost as a percentage of projected revenue",
      "Verify the assignment clause allows transfer with reasonable conditions",
      "Model rent escalation over the full lease term including renewals",
    ],
    quizQuestions: [
      { id: "q4-1", question: "What should your total occupancy cost never exceed as a percentage of gross revenue?", options: ["10-15%", "15-20%", "20-25%", "30-35%"], correctIndex: 2, explanation: "Total occupancy cost (rent + CAM + insurance + property tax) should never exceed 20-25% of gross revenue." },
      { id: "q4-2", question: "Why is an assignment clause critical in a laundromat lease?", options: ["It reduces your rent", "It allows you to sell your business", "It prevents rent increases", "It guarantees lease renewal"], correctIndex: 1, explanation: "Without assignment rights, you cannot transfer the lease to a buyer — effectively making your business unsellable." },
      { id: "q4-3", question: "What is a reasonable cap for annual rent escalation?", options: ["1%", "3%", "5%", "7%"], correctIndex: 1, explanation: "Rent escalators should be capped at 3% or less. Above that, your margins erode significantly over a 10-year term." },
    ],
    relatedTemplates: ["lease-red-flag-checklist"],
    relatedTools: ["Lease Red Flag Scorer"],
  },
  {
    id: "ch-5",
    number: 5,
    part: "II",
    partTitle: "Building the Machine",
    title: "Equipment Intelligence",
    subtitle: "Brand comparisons, capacity planning, cost-per-turn analysis, and the specs that actually matter",
    epigraph: "Equipment is an investment, not an expense. Choose wrong and you'll pay for it every single day for the next 15 years.",
    estimatedMinutes: 40,
    isFree: false,
    content: `## The Equipment Decision Framework

Equipment selection is the second most important decision after location. The right mix of machines determines your revenue ceiling, maintenance costs, and customer satisfaction.

> **Kremers Tip**: "Don't fall in love with a brand. Fall in love with the numbers. Cost per turn, water consumption, G-force — these metrics don't lie."

---

## Major Equipment Brands Comparison

| Brand | Strengths | Best For | Price Range (Washer) |
|-------|-----------|----------|---------------------|
| Dexter | Durability, parts availability, resale | High-volume stores | $4,000-$12,000 |
| Speed Queen | Reliability, brand recognition | Traditional stores | $3,500-$10,000 |
| Continental/Girbau | Water efficiency, technology | Modern builds | $4,500-$14,000 |
| Maytag (Alliance) | Value, familiarity | Budget-conscious | $3,000-$8,000 |
| Huebsch (Alliance) | Commercial-grade, parts | Multi-store ops | $3,500-$9,000 |
| LG Commercial | Technology, aesthetics | Boutique stores | $4,000-$11,000 |
| Electrolux | European engineering, eco | Premium brands | $5,000-$15,000 |
| IPSO | Industrial durability | High-capacity | $4,000-$12,000 |

---

## Capacity Mix Planning

The right capacity mix depends on your market. Here's the proven formula:

| Capacity | % of Machines | Primary Customer |
|----------|--------------|-----------------|
| 20 lb (small) | 25-30% | Singles, small loads |
| 40 lb (medium) | 35-40% | Families, regular loads |
| 60 lb (large) | 20-25% | Large families, bedding |
| 80+ lb (XL) | 10-15% | Comforters, commercial |

---

## Cost-Per-Turn Analysis

| Factor | Calculation | Target |
|--------|------------|--------|
| Water cost/turn | Gallons x water rate | < $0.40 |
| Electricity/turn | kWh x electricity rate | < $0.25 |
| Gas (dryer)/turn | Therms x gas rate | < $0.30 |
| Sewer cost/turn | Gallons x sewer rate | < $0.35 |
| **Total utility/turn** | **Sum of above** | **< $1.30** |
| Vend price | Market rate | $3.50-$8.00 |
| **Margin per turn** | **Vend price - utility** | **> 65%** |

---

## Workbook: Equipment Planning

- [ ] What capacity mix does your market need? (Use demographic data from Ch. 3)
- [ ] What is your local water rate per gallon?
- [ ] What is your electricity rate per kWh?
- [ ] Calculate cost-per-turn for your top 2 equipment choices
- [ ] Compare 5-year and 10-year total cost of ownership`,
    keyTakeaways: [
      "Choose equipment based on cost-per-turn, not brand loyalty",
      "The proven capacity mix: 25-30% small, 35-40% medium, 20-25% large, 10-15% XL",
      "Target total utility cost below $1.30 per turn with margins above 65%",
      "Compare total cost of ownership over 10-15 years, not just purchase price",
    ],
    actionItems: [
      "Calculate your local utility rates for water, electric, gas, and sewer",
      "Run cost-per-turn analysis on your top two equipment brands",
      "Plan your capacity mix based on local demographics",
    ],
    quizQuestions: [
      { id: "q5-1", question: "What should be the target total utility cost per turn?", options: ["Under $0.50", "Under $1.00", "Under $1.30", "Under $2.00"], correctIndex: 2, explanation: "Total utility cost per turn (water + electricity + gas + sewer) should be below $1.30." },
      { id: "q5-2", question: "What percentage of machines should be medium capacity (40 lb)?", options: ["15-20%", "25-30%", "35-40%", "50-60%"], correctIndex: 2, explanation: "Medium capacity (40 lb) should make up 35-40% of your mix — they serve the largest customer segment." },
      { id: "q5-3", question: "What margin per turn should you target?", options: ["Above 40%", "Above 50%", "Above 65%", "Above 80%"], correctIndex: 2, explanation: "You should target margins above 65% per turn after utility costs." },
    ],
    relatedTemplates: ["maintenance-log"],
    relatedTools: ["Equipment Spec Reference"],
  },
  {
    id: "ch-6",
    number: 6,
    part: "II",
    partTitle: "Building the Machine",
    title: "The Great Debate: Softmount vs. Hardmount",
    subtitle: "15-year TCO analysis, vibration engineering, floor requirements, and when each type wins",
    estimatedMinutes: 25,
    isFree: false,
    content: `## Understanding the Difference

This is the equipment debate that never dies. Both have their place — the key is knowing when each type wins.

| Factor | Softmount | Hardmount |
|--------|-----------|-----------|
| Floor requirement | Standard concrete | Reinforced concrete pad |
| Vibration | Self-contained (springs) | Transmitted to floor |
| Installation cost | Lower | Higher (concrete work) |
| Maintenance | More moving parts | Simpler mechanism |
| Spin speed (G-force) | 200-400 G | 75-200 G |
| Water extraction | Superior | Good |
| Dryer time needed | Less (drier clothes) | More |
| Noise level | Moderate | Higher during spin |
| Lifespan | 12-15 years | 15-20 years |

---

## 15-Year Total Cost of Ownership

| Cost Category | Softmount (60 lb) | Hardmount (60 lb) |
|--------------|-------------------|-------------------|
| Purchase price | $10,000-$14,000 | $7,000-$10,000 |
| Installation | $500-$1,000 | $2,000-$5,000 |
| Concrete pad | Not required | $1,500-$3,000 |
| Annual maintenance | $400-$800 | $200-$400 |
| Total 15-yr maintenance | $6,000-$12,000 | $3,000-$6,000 |
| Utility savings (dryer) | $2,000-$4,000 | — |
| **15-Year TCO** | **$14,500-$23,000** | **$13,500-$24,000** |

> **Kremers Tip**: "The TCO is surprisingly close. Your decision should come down to your floor situation and customer experience goals — not the sticker price."

---

## When Each Type Wins

**Choose Softmount when:**
- [ ] You're on an upper floor or don't want to pour new concrete
- [ ] Customer experience is a priority (shorter total wash+dry time)
- [ ] You're building a boutique/premium concept
- [ ] Energy efficiency is important to your brand

**Choose Hardmount when:**
- [ ] You have or can pour a proper concrete pad
- [ ] Budget is the primary constraint
- [ ] You're in a high-volume, price-sensitive market
- [ ] Simplicity of maintenance is important`,
    keyTakeaways: [
      "15-year TCO is surprisingly similar between softmount and hardmount",
      "Softmount offers superior water extraction (200-400 G vs. 75-200 G), reducing dryer time",
      "Hardmount requires reinforced concrete but has simpler maintenance",
      "Decision should be based on floor situation and customer experience goals, not sticker price",
    ],
    actionItems: [
      "Assess your floor situation — can you pour a concrete pad if needed?",
      "Calculate the total dryer energy savings from higher extraction",
      "Visit stores with both types to compare customer experience",
    ],
    quizQuestions: [
      { id: "q6-1", question: "What G-force range do softmount washers typically achieve?", options: ["50-100 G", "75-200 G", "200-400 G", "400-600 G"], correctIndex: 2, explanation: "Softmount washers achieve 200-400 G extraction, significantly more than hardmount (75-200 G)." },
      { id: "q6-2", question: "Which type requires a reinforced concrete pad?", options: ["Softmount", "Hardmount", "Both", "Neither"], correctIndex: 1, explanation: "Hardmount washers transmit vibration to the floor and require a reinforced concrete pad." },
    ],
    relatedTemplates: [],
    relatedTools: ["Equipment Spec Reference"],
  },
  {
    id: "ch-7",
    number: 7,
    part: "II",
    partTitle: "Building the Machine",
    title: "Top Loaders: Myths, Truths, and When They Make Sense",
    subtitle: "The case for and against top-loaders in modern stores",
    estimatedMinutes: 20,
    isFree: false,
    content: `## The Top Loader Question

Top loaders get dismissed too quickly. While front-loaders dominate modern builds, top-loaders still have a role in certain markets.

> **Larry Says**: "I've seen stores make good money with top-loaders for decades. Don't let the equipment snobs tell you they're obsolete. Know your market."

---

## Top Loader vs. Front Loader Comparison

| Factor | Top Loader | Front Loader |
|--------|-----------|--------------|
| Purchase price | $1,200-$3,000 | $3,500-$12,000 |
| Water usage/cycle | 25-40 gallons | 12-20 gallons |
| Cycle time | 25-35 minutes | 30-45 minutes |
| Capacity range | 8-25 lbs | 20-80+ lbs |
| Customer preference | Older demographics | Younger/urban |
| Maintenance cost | Lower parts cost | Higher parts cost |
| Revenue per sq ft | Lower | Higher |

---

## When Top Loaders Make Sense

- Price-sensitive, rural, or small-town markets
- Supplementing front-loader fleet for quick small loads
- Low-income demographics where vend price matters most
- Stores targeting older customer demographics
- Small footprint stores where large-capacity isn't needed

## When They Don't

- Urban/suburban markets expecting modern amenities
- Stores with high water/sewer costs
- Premium or boutique laundromat concepts
- Markets where revenue per square foot needs to be maximized`,
    keyTakeaways: [
      "Top-loaders aren't obsolete — they have a role in price-sensitive and rural markets",
      "Front-loaders use 40-50% less water per cycle but cost 3-4x more",
      "Know your market demographics before deciding on equipment type",
    ],
    actionItems: [
      "Analyze your local market demographics to determine if top-loaders fit",
      "Compare water cost savings of front-loaders vs. lower purchase price of top-loaders",
    ],
    quizQuestions: [
      { id: "q7-1", question: "How much more water do top loaders typically use per cycle compared to front loaders?", options: ["About the same", "2x more", "Nearly double", "5x more"], correctIndex: 2, explanation: "Top loaders use 25-40 gallons vs. 12-20 gallons for front loaders — nearly double the water consumption." },
    ],
    relatedTemplates: [],
    relatedTools: [],
  },
  {
    id: "ch-8",
    number: 8,
    part: "II",
    partTitle: "Building the Machine",
    title: "Design, Layout, and Customer Flow",
    subtitle: "Floor plans for every store size, traffic flow optimization, and the psychology of laundromat design",
    estimatedMinutes: 35,
    isFree: false,
    content: `## Design Principles

> **Kremers Tip**: "Form over function. Structure over emotion. Design over guesswork."

Your layout directly impacts revenue. A well-designed store guides customers naturally through the wash-dry-fold cycle while maximizing machine density and comfort.

---

## Layout by Store Size

| Store Size | Machines | Best Layout | Key Feature |
|-----------|----------|-------------|-------------|
| 800-1,200 sq ft | 15-25 | Linear | Efficiency focused |
| 1,200-2,000 sq ft | 25-40 | U-shape | Natural customer flow |
| 2,000-3,500 sq ft | 40-60 | Island + perimeter | WDF area possible |
| 3,500+ sq ft | 60+ | Zoned | Full-service capable |

---

## Customer Flow Design Rules

1. **Entry → Queue → Wash → Transfer → Dry → Fold → Exit** — This is the natural flow
2. **Washers near the entrance**, dryers toward the back — customers enter with dirty laundry
3. **Folding tables between dryers and exit** — natural stopping point
4. **Vending near seating area** — impulse purchases while waiting
5. **WDF counter visible from entrance** — promotes the service

---

## The Revenue-Per-Square-Foot Calculation

| Element | Square Footage | Revenue Generation |
|---------|---------------|-------------------|
| Machines | 50-60% of total | Primary revenue |
| Folding/tables | 10-15% | Customer satisfaction |
| Seating/waiting | 10-15% | Retention |
| WDF area | 10-15% | Secondary revenue |
| Utility/storage | 5-10% | Operations |

---

## Workbook: Your Store Layout Planner

- [ ] Total available square footage: ___
- [ ] Target number of washers: ___
- [ ] Target number of dryers: ___
- [ ] Will you offer WDF service? (Y/N)
- [ ] Planned seating capacity: ___
- [ ] Restroom included? (Y/N)`,
    keyTakeaways: [
      "Design the customer flow: Entry → Wash → Transfer → Dry → Fold → Exit",
      "Machines should occupy 50-60% of total floor space",
      "Washers near entrance, dryers toward back follows natural customer behavior",
      "WDF counter should be visible from entrance to promote the service",
    ],
    actionItems: [
      "Measure your available space and calculate maximum machine capacity",
      "Sketch a layout following the natural flow pattern",
      "Determine if your space supports a WDF operation",
    ],
    quizQuestions: [
      { id: "q8-1", question: "What percentage of store square footage should machines occupy?", options: ["30-40%", "50-60%", "70-80%", "40-50%"], correctIndex: 1, explanation: "Machines should occupy 50-60% of total floor space for optimal revenue density." },
      { id: "q8-2", question: "Where should washers be positioned in the store?", options: ["In the back", "Near the entrance", "In the center", "Along the sides only"], correctIndex: 1, explanation: "Washers go near the entrance because customers enter with dirty laundry — this follows natural flow." },
    ],
    relatedTemplates: [],
    relatedTools: [],
  },
  {
    id: "ch-9",
    number: 9,
    part: "II",
    partTitle: "Building the Machine",
    title: "Funding the Dream",
    subtitle: "SBA loans, seller financing, equipment leasing, and creative deal structures",
    estimatedMinutes: 30,
    isFree: false,
    content: `## Funding Options Overview

| Funding Source | Typical Terms | Best For | Difficulty |
|---------------|-------------|----------|-----------|
| SBA 7(a) Loan | 10-25 yr, 6-9% | Established businesses | Medium-High |
| SBA 504 Loan | 10-25 yr, 5-7% | Real estate + equipment | High |
| Equipment Financing | 5-7 yr, 7-12% | New equipment only | Medium |
| Seller Financing | 3-7 yr, 5-10% | Existing business purchase | Low-Medium |
| ROBS (401k rollover) | Self-funded | Experienced entrepreneurs | Medium |
| Private/Hard Money | 1-3 yr, 12-18% | Bridge financing | Low |
| Home Equity | 15-30 yr, 5-8% | Homeowners with equity | Medium |

---

## SBA Loan Requirements

To qualify for an SBA loan for a laundromat:

- **Down payment**: 10-20% minimum (SBA 7(a))
- **Credit score**: 680+ preferred, 650 minimum
- **Business plan**: Required with 3-year projections
- **Collateral**: Equipment and/or real estate
- **Industry experience**: Helpful but not required
- **Time to close**: 60-120 days typical

> **Larry Says**: "Seller financing is the best deal structure for buyers. You get better terms, the seller stays motivated to help with transition, and you skip the 90-day SBA process."

---

## The Seller Financing Advantage

| Factor | SBA Loan | Seller Financing |
|--------|---------|-----------------|
| Down payment | 10-20% | 10-30% (negotiable) |
| Interest rate | 6-9% | 5-10% (negotiable) |
| Closing time | 60-120 days | 2-4 weeks |
| Paperwork | Extensive | Moderate |
| Flexibility | Rigid terms | Highly negotiable |
| Seller involvement | None post-close | Often includes training |

---

## Workbook: Funding Strategy

- [ ] Total project cost estimate: $___
- [ ] Available cash for down payment: $___
- [ ] Down payment percentage: ___%
- [ ] Preferred funding source (rank 1-3): ___
- [ ] Current credit score range: ___
- [ ] Do you have a business plan? (Y/N)`,
    keyTakeaways: [
      "SBA loans require 10-20% down payment and take 60-120 days to close",
      "Seller financing offers better flexibility, faster closing, and often includes seller training",
      "Equipment financing can cover machines separately from the business acquisition",
      "Have multiple funding strategies prepared — don't rely on a single source",
    ],
    actionItems: [
      "Determine your total project cost and available cash",
      "Check your credit score and address any issues",
      "Explore seller financing as your first option for business purchases",
      "Connect with an SBA-preferred lender in your area",
    ],
    quizQuestions: [
      { id: "q9-1", question: "What is the typical closing time for an SBA loan?", options: ["1-2 weeks", "30-45 days", "60-120 days", "6-12 months"], correctIndex: 2, explanation: "SBA loans typically take 60-120 days to close due to extensive documentation and underwriting." },
      { id: "q9-2", question: "What is the minimum credit score typically needed for an SBA loan?", options: ["580", "620", "650", "720"], correctIndex: 2, explanation: "SBA lenders typically require 650 minimum, with 680+ preferred." },
    ],
    relatedTemplates: ["financial-plan-template"],
    relatedTools: [],
  },
  {
    id: "ch-10",
    number: 10,
    part: "III",
    partTitle: "Operations & Protection",
    title: "Clean Operations",
    subtitle: "KPI tracking, maintenance discipline, utility cost control — the metrics that separate 28% margins from 38%",
    epigraph: "You can't manage what you don't measure. And in this business, what you don't manage will eat you alive.",
    estimatedMinutes: 45,
    isFree: false,
    content: `## The Operations Dashboard

Every operator needs to track these KPIs weekly:

| KPI | Target | Red Flag | How to Track |
|-----|--------|----------|-------------|
| Revenue per sq ft/month | $5-$8 | Below $3.50 | POS/collection data |
| Turns per machine/day | 5-7 | Below 3 | Machine counters |
| Utility cost as % revenue | 18-25% | Above 30% | Utility bills / revenue |
| Maintenance cost/month | 2-5% of revenue | Above 8% | Maintenance log |
| Customer complaints/week | 0-2 | Above 5 | Log book |
| Machine downtime | < 5% | Above 10% | Service records |

---

## Daily Operations Checklist

### Opening Procedures
- [ ] Walk the floor — check every machine for out-of-order
- [ ] Empty lint traps on all dryers
- [ ] Check soap/chemical dispensers
- [ ] Verify payment systems are operational
- [ ] Clean restrooms
- [ ] Check parking lot for debris
- [ ] Review overnight camera footage
- [ ] Turn on signage and lighting

### Closing Procedures
- [ ] Final walkthrough — all machines empty and stopped
- [ ] Clean folding tables and seating areas
- [ ] Mop floors
- [ ] Secure cash collections
- [ ] Check all dryer vents for lint buildup
- [ ] Lock facility and set alarm
- [ ] Record daily revenue and machine counts
- [ ] Report any maintenance issues

---

## Maintenance Discipline

### The 3-Tier Maintenance System

| Tier | Frequency | Tasks | Time |
|------|-----------|-------|------|
| Tier 1: Daily | Every day | Lint traps, visual inspection, wipe-downs | 15-30 min |
| Tier 2: Weekly | Every week | Belt checks, drain cleaning, bearing inspection | 1-2 hours |
| Tier 3: Monthly | Every month | Deep clean, valve inspection, electrical check | 3-4 hours |

> **Larry Says**: "Preventive maintenance extends machine life by 30-40% and reduces emergency repairs by 60%. That's not opinion — that's fifty years of data."

---

## Utility Cost Control Strategies

1. **Water**: Install flow restrictors, fix leaks within 24 hours, consider water reclaim systems
2. **Gas**: Insulate gas lines, maintain dryer seals, clean heat exchangers quarterly
3. **Electric**: LED lighting, motion sensors in restrooms, high-efficiency motors
4. **Sewer**: Monitor water-to-sewer ratios (should be near 1:1)

---

## Workbook: Monthly Operations Review

- [ ] Total revenue this month: $___
- [ ] Total utility costs: $___
- [ ] Utility cost as % of revenue: ___%
- [ ] Number of machine breakdowns: ___
- [ ] Average downtime per breakdown: ___ hours
- [ ] Maintenance costs this month: $___
- [ ] Customer complaints received: ___`,
    keyTakeaways: [
      "Track 6 key KPIs weekly: revenue/sqft, turns/day, utility %, maintenance cost, complaints, downtime",
      "Preventive maintenance extends machine life 30-40% and reduces emergency repairs by 60%",
      "Use the 3-tier maintenance system: daily (15-30 min), weekly (1-2 hrs), monthly (3-4 hrs)",
      "Utility costs should be 18-25% of revenue — above 30% is a red flag",
    ],
    actionItems: [
      "Download and implement the Operations Checklist Bundle",
      "Set up a weekly KPI tracking spreadsheet",
      "Implement the 3-tier maintenance schedule",
      "Calculate your current utility cost as a percentage of revenue",
    ],
    quizQuestions: [
      { id: "q10-1", question: "What percentage of revenue should utility costs represent?", options: ["5-10%", "10-15%", "18-25%", "30-40%"], correctIndex: 2, explanation: "Utility costs should be 18-25% of revenue. Above 30% indicates inefficiency." },
      { id: "q10-2", question: "How much can preventive maintenance extend machine life?", options: ["10-15%", "20-25%", "30-40%", "50-60%"], correctIndex: 2, explanation: "Larry's data shows preventive maintenance extends machine life by 30-40%." },
      { id: "q10-3", question: "What is the target turns per machine per day?", options: ["2-3", "3-4", "5-7", "8-10"], correctIndex: 2, explanation: "Target 5-7 turns per machine per day. Below 3 is a red flag." },
    ],
    relatedTemplates: ["operations-checklist-bundle", "maintenance-log"],
    relatedTools: [],
  },
  {
    id: "ch-11",
    number: 11,
    part: "III",
    partTitle: "Operations & Protection",
    title: "Insurance & Liability Protection",
    subtitle: "Larry's complete insurance guide — coverage minimums, gap analysis, and how maintenance lowers premiums",
    estimatedMinutes: 30,
    isFree: false,
    content: `## Required Coverage Types

> **Larry Says**: "I've seen operators lose everything because they thought their landlord's policy covered them. It doesn't. Get your own coverage — and get enough of it."

| Coverage Type | Minimum Amount | Purpose |
|--------------|---------------|---------|
| General Liability | $1M per occurrence / $2M aggregate | Customer injuries, property damage |
| Property Insurance | Full replacement value | Fire, flood, theft, vandalism |
| Business Interruption | 12 months revenue | Income during forced closure |
| Workers' Compensation | State-mandated minimums | Employee injuries |
| Commercial Auto | $500K-$1M | If you offer pickup/delivery |
| Umbrella Policy | $1M-$5M | Additional liability protection |
| Equipment Breakdown | Full replacement | Mechanical/electrical failures |

---

## How Maintenance Lowers Premiums

Insurance companies assess risk. Documented maintenance reduces your risk profile:

- **Fire risk reduction**: Clean lint traps = fewer fire claims = lower premiums
- **Slip-and-fall prevention**: Regular floor maintenance = fewer liability claims
- **Equipment failure reduction**: PM schedules = fewer breakdown claims
- **Typical premium reduction**: 10-20% with documented PM program

---

## Common Coverage Gaps

- [ ] Business interruption coverage — most operators skip this
- [ ] Employee dishonesty coverage — theft happens
- [ ] Flood insurance — standard policies exclude water damage from flooding
- [ ] Cyber liability — if you accept electronic payments
- [ ] Equipment breakdown — different from property insurance`,
    keyTakeaways: [
      "Your landlord's policy does NOT cover your business — get your own insurance",
      "Business interruption insurance is critical — most operators skip it",
      "Documented maintenance programs can reduce premiums 10-20%",
      "Review coverage annually and after any significant equipment changes",
    ],
    actionItems: [
      "Review your current coverage against the minimum amounts table",
      "Get quotes from at least 3 insurers that specialize in laundromats",
      "Document your maintenance program and share with your insurer",
    ],
    quizQuestions: [
      { id: "q11-1", question: "What is the minimum recommended general liability coverage?", options: ["$500K/$1M", "$1M/$2M", "$2M/$5M", "$250K/$500K"], correctIndex: 1, explanation: "Minimum general liability should be $1M per occurrence and $2M aggregate." },
      { id: "q11-2", question: "How much can a documented maintenance program reduce insurance premiums?", options: ["1-5%", "5-10%", "10-20%", "25-30%"], correctIndex: 2, explanation: "Documented preventive maintenance programs can reduce premiums by 10-20%." },
    ],
    relatedTemplates: [],
    relatedTools: ["Insurance Gap Analyzer"],
  },
  {
    id: "ch-12",
    number: 12,
    part: "III",
    partTitle: "Operations & Protection",
    title: "Fire Prevention & Safety",
    subtitle: "Lint fire prevention, emergency protocols, inspection checklists, and the safety systems that protect your investment",
    estimatedMinutes: 25,
    isFree: false,
    content: `## The Lint Fire Reality

Lint fires are the #1 preventable disaster in laundromats.

> **Larry Says**: "Every dryer fire I've investigated came down to the same thing — deferred maintenance. Lint buildup in the exhaust system. It's the most preventable catastrophe in this business."

---

## Lint Accumulation Danger Zones

| Location | Inspection Frequency | Action Required |
|----------|---------------------|----------------|
| Lint trap screen | Every load (customer) / Daily (staff) | Clean completely |
| Lint trap housing | Weekly | Vacuum internal cavity |
| Transition duct | Monthly | Inspect and clean |
| Main exhaust duct | Quarterly | Professional cleaning |
| Roof vent cap | Quarterly | Clear obstructions |
| Behind/under dryer | Monthly | Vacuum lint accumulation |

---

## Fire Safety Equipment Requirements

| Equipment | Location | Inspection |
|-----------|----------|-----------|
| ABC fire extinguishers | Every 75 feet + near exits | Monthly visual / Annual professional |
| Smoke detectors | Every 30 feet | Monthly test / Annual battery |
| Sprinkler system | Throughout ceiling | Annual professional inspection |
| Emergency exits | Required by code | Unobstructed at all times |
| Emergency lighting | Near exits | Monthly test |
| Pull stations | Near exits | Annual test |

---

## Emergency Procedures Checklist

- [ ] Fire escape routes posted and visible
- [ ] Staff trained on fire extinguisher use (PASS method)
- [ ] Emergency contact numbers posted
- [ ] Automatic fire suppression system installed
- [ ] Gas shut-off valve location known and accessible
- [ ] Emergency protocol reviewed with staff quarterly`,
    keyTakeaways: [
      "Lint fires are the #1 preventable disaster — every one comes down to deferred maintenance",
      "Main exhaust ducts need professional cleaning quarterly",
      "ABC fire extinguishers every 75 feet plus near all exits",
      "Staff should know the PASS method and gas shut-off valve location",
    ],
    actionItems: [
      "Schedule a professional dryer vent inspection this month",
      "Verify fire extinguisher inspection dates and replace if expired",
      "Post emergency procedures and evacuation routes",
    ],
    quizQuestions: [
      { id: "q12-1", question: "How often should main exhaust ducts be professionally cleaned?", options: ["Monthly", "Quarterly", "Annually", "Every 2 years"], correctIndex: 1, explanation: "Main exhaust ducts should be professionally cleaned quarterly to prevent lint fire hazards." },
      { id: "q12-2", question: "What is the #1 preventable disaster in laundromats?", options: ["Flooding", "Electrical fire", "Lint fire", "Theft"], correctIndex: 2, explanation: "Lint fires are the #1 preventable disaster, and every investigation traces back to deferred maintenance." },
    ],
    relatedTemplates: [],
    relatedTools: [],
  },
  {
    id: "ch-13",
    number: 13,
    part: "III",
    partTitle: "Operations & Protection",
    title: "Staffing and Human Systems",
    subtitle: "Hiring, training, theft prevention, compensation structures, and opening/closing procedures",
    estimatedMinutes: 35,
    isFree: false,
    content: `## Staffing Models

| Model | Store Size | Staff Needed | Best For |
|-------|-----------|-------------|---------|
| Fully Unattended | Under 2,000 sq ft | 0 (coin-op only) | Simple self-service |
| Part-Time Attendant | 1,500-3,000 sq ft | 1-2 PT | Self-service + basic WDF |
| Full-Time Attended | 2,500-4,000 sq ft | 2-3 FT | WDF-focused operation |
| Full Service | 4,000+ sq ft | 4-6+ FT/PT | Multi-service operation |

---

## Compensation Structures

| Position | Hourly Range | Bonus Structure |
|----------|-------------|----------------|
| Attendant | $12-$16/hr | Cleanliness bonuses |
| Lead Attendant | $15-$20/hr | Revenue targets |
| WDF Processor | $13-$18/hr | Per-pound bonuses |
| Manager | $18-$25/hr or salary | P&L performance |

---

## Theft Prevention Systems

> **Kremers Tip**: "Trust but verify. Cameras, cash controls, and clear procedures aren't about distrust — they're about protecting everyone, including your employees."

**Cash Handling Procedures:**
1. Two-person count at shift change
2. Cash log signed by both parties
3. Cameras covering all cash handling areas
4. Bank deposits within 24 hours
5. Random cash audits monthly

---

## Training Checklist for New Hires

- [ ] Machine operation and troubleshooting
- [ ] Customer service standards
- [ ] Cash handling procedures
- [ ] Opening and closing checklists
- [ ] Emergency procedures and fire safety
- [ ] Cleaning standards and chemical handling
- [ ] WDF procedures (if applicable)
- [ ] Reporting maintenance issues`,
    keyTakeaways: [
      "Match your staffing model to your store size and service offerings",
      "Use structured compensation with performance bonuses to retain good staff",
      "Implement cash handling procedures — two-person counts, cameras, daily deposits",
      "Every new hire should complete the full training checklist before working independently",
    ],
    actionItems: [
      "Download the Employee Handbook template and customize for your store",
      "Set up cash handling procedures with dual-count and camera coverage",
      "Create a training checklist for all new hire positions",
    ],
    quizQuestions: [
      { id: "q13-1", question: "What is the recommended cash handling procedure at shift change?", options: ["Manager counts alone", "Two-person count signed by both", "Employee estimates total", "Cash stays in register overnight"], correctIndex: 1, explanation: "Two-person count at shift change with both parties signing the cash log is the standard." },
      { id: "q13-2", question: "How often should random cash audits be performed?", options: ["Daily", "Weekly", "Monthly", "Quarterly"], correctIndex: 2, explanation: "Random cash audits should be performed monthly to maintain accountability." },
    ],
    relatedTemplates: ["employee-handbook"],
    relatedTools: [],
  },
  {
    id: "ch-14",
    number: 14,
    part: "IV",
    partTitle: "Growth, Marketing & Exit",
    title: "Marketing That Works",
    subtitle: "Google Business Profile optimization, loyalty programs, what drives ROI vs. what wastes money",
    estimatedMinutes: 30,
    isFree: false,
    content: `## The 6 Rules of Laundromat Marketing

> **Kremers Tip**: "Marketing a laundromat is different from marketing anything else. Your customer doesn't browse — they need clean clothes TODAY. Be where they look when they need you."

1. **Google Business Profile is your #1 marketing tool** — optimize it obsessively
2. **Your store IS your marketing** — cleanliness, lighting, and curb appeal drive word-of-mouth
3. **Loyalty programs retain customers** — a 5% increase in retention = 25% profit increase
4. **Local partnerships beat paid ads** — apartment complexes, shelters, churches
5. **Reviews are currency** — ask every satisfied customer; respond to every review
6. **Track everything** — if you can't measure ROI, stop spending money on it

---

## Google Business Profile Optimization Checklist

- [ ] Accurate name, address, phone (NAP consistency)
- [ ] Business hours updated (including holidays)
- [ ] All categories selected (Laundromat, Self-Service Laundry, Dry Cleaner if applicable)
- [ ] 20+ photos: exterior, interior, machines, folding area, parking
- [ ] Services listed: self-service, WDF, commercial, pickup/delivery
- [ ] Pricing information included
- [ ] Posts published weekly (promotions, tips, updates)
- [ ] Q&A section pre-populated with common questions
- [ ] Review response within 24 hours for every review

---

## What Works vs. What Wastes Money

| Tactic | ROI | Verdict |
|--------|-----|---------|
| Google Business Profile | Very High | Essential — do this first |
| Loyalty cards/apps | High | 3-5x return on investment |
| Local partnerships | High | Free or low cost |
| Referral programs | High | Word-of-mouth amplifier |
| Facebook local ads | Medium | Targeted geo-fencing works |
| Door hangers (apartments) | Medium | Target renter-heavy complexes |
| Newspaper ads | Low | Demographics don't match |
| Radio ads | Low | Too broad, hard to measure |
| Billboard | Very Low | Expensive, wrong audience |

---

## Loyalty Program Structure

**The Wash Club Card (Proven Model):**

| Tier | Requirement | Reward |
|------|-----------|--------|
| Bronze | 10 wash visits | Free dry cycle |
| Silver | 25 wash visits | Free wash cycle |
| Gold | 50 wash visits | Free WDF (10 lbs) |
| VIP | 100 visits | 10% off everything + priority service |`,
    keyTakeaways: [
      "Google Business Profile is your #1 marketing tool — optimize it before spending money anywhere else",
      "Your store IS your marketing — cleanliness drives word-of-mouth better than any ad",
      "Loyalty programs deliver 3-5x return on investment",
      "Avoid newspapers, radio, and billboards — demographics don't match",
    ],
    actionItems: [
      "Complete the Google Business Profile optimization checklist",
      "Set up a simple loyalty program (punch card or app)",
      "Build 3 local partnerships with apartment complexes or community organizations",
    ],
    quizQuestions: [
      { id: "q14-1", question: "What is the #1 marketing tool for laundromats?", options: ["Facebook ads", "Google Business Profile", "Billboard advertising", "Direct mail"], correctIndex: 1, explanation: "Google Business Profile is the #1 marketing tool because customers search 'laundromat near me' when they need service." },
      { id: "q14-2", question: "What return on investment do loyalty programs typically deliver?", options: ["1-2x", "2-3x", "3-5x", "10x+"], correctIndex: 2, explanation: "Well-structured loyalty programs deliver 3-5x return on investment." },
    ],
    relatedTemplates: ["marketing-plan-template"],
    relatedTools: [],
  },
  {
    id: "ch-15",
    number: 15,
    part: "IV",
    partTitle: "Growth, Marketing & Exit",
    title: "The Laundromat Success Doctrine",
    subtitle: "The complete operational philosophy — systems, metrics, and mindset for lasting success",
    estimatedMinutes: 25,
    isFree: false,
    content: `## The Complete Doctrine

This is the culmination of everything — the operational philosophy distilled into actionable principles.

> "Apply this, wash away the BS, build wealth." — The Laundromat Doctrine

---

## The C.L.E.A.N. Framework

| Letter | Principle | Application |
|--------|-----------|-------------|
| **C** | Customers First | Retention strategies, LTV focus, service quality |
| **L** | Location Intelligence | CLEANBI scoring, demographic analysis, competition mapping |
| **E** | Efficiency Engineering | AI-powered operations, utility optimization, maintenance systems |
| **A** | Adapt & Innovate | Hybrid services, technology adoption, market trends |
| **N** | Numbers Mastery | KPI tracking, financial analysis, data-driven decisions |

---

## The W.A.S.H. Growth Strategy

| Letter | Principle | Application |
|--------|-----------|-------------|
| **W** | Work the Business | Hands-on management before scaling |
| **A** | Align with Market | Demographics targeting, service matching |
| **S** | Scale with Systems | SOPs, automation, delegation |
| **H** | Harness Trends | Eco-friendly, tech, hybrid models |

---

## The D.R.Y. Due Diligence Protocol

| Letter | Principle | Application |
|--------|-----------|-------------|
| **D** | Due Diligence | Larry's 37-point checklist, verify everything |
| **R** | Risk Management | Insurance, compliance, legal protection |
| **Y** | Your Eyes Open | Avoid turnkey traps, trust data over sales pitches |

---

## The Operator's Weekly Scorecard

| Day | Focus Area | Time Required |
|-----|-----------|---------------|
| Monday | Revenue review + KPI check | 30 minutes |
| Tuesday | Maintenance schedule review | 20 minutes |
| Wednesday | Customer feedback review | 15 minutes |
| Thursday | Staff performance check | 20 minutes |
| Friday | Financial reconciliation | 30 minutes |
| Saturday | Store condition walk-through | 45 minutes |
| Sunday | Weekly planning for next week | 30 minutes |`,
    keyTakeaways: [
      "CLEAN: Customers, Location, Efficiency, Adapt, Numbers — the five pillars of laundromat success",
      "WASH: Work the business, Align with market, Scale with systems, Harness trends",
      "DRY: Due diligence, Risk management, Your eyes open",
      "Use the Weekly Scorecard to systematize your management time",
    ],
    actionItems: [
      "Implement the Weekly Scorecard starting next Monday",
      "Rate yourself on each CLEAN principle — where are your gaps?",
      "Set up a 30-day sprint to improve your weakest area",
    ],
    quizQuestions: [
      { id: "q15-1", question: "What does the 'E' in CLEAN stand for?", options: ["Equipment", "Efficiency Engineering", "Exit Strategy", "Employee Management"], correctIndex: 1, explanation: "E stands for Efficiency Engineering — AI-powered operations, utility optimization, maintenance systems." },
      { id: "q15-2", question: "What does 'Y' stand for in the DRY protocol?", options: ["Yield Analysis", "Yearly Review", "Your Eyes Open", "Your Money"], correctIndex: 2, explanation: "Y stands for Your Eyes Open — avoid turnkey traps, trust data over sales pitches." },
    ],
    relatedTemplates: [],
    relatedTools: [],
  },
  {
    id: "ch-16",
    number: 16,
    part: "IV",
    partTitle: "Growth, Marketing & Exit",
    title: "Scaling Smart: The Multi-Store Mindset",
    subtitle: "When to expand, how to systematize, and the economics of multi-unit operation",
    estimatedMinutes: 30,
    isFree: false,
    content: `## When to Scale

> **Kremers Tip**: "Don't scale chaos. If your first store isn't running on systems, adding a second store just doubles the mess."

### Prerequisites for Store #2

- [ ] Store #1 running profitably for 12+ months
- [ ] Written SOPs for every recurring task
- [ ] Reliable manager or lead attendant in place
- [ ] Cash reserves covering 6+ months of both stores
- [ ] Systems in place: POS, maintenance tracking, financial reporting
- [ ] Time: You have 20+ hours/week available for store #2

---

## Multi-Store Economics

| Metric | 1 Store | 2 Stores | 3+ Stores |
|--------|---------|----------|-----------|
| Revenue potential | $200K-$400K | $400K-$800K | $600K-$1.5M+ |
| Shared costs savings | — | 10-15% | 15-25% |
| Management complexity | Low | Medium | High |
| Financing difficulty | Standard | Easier (track record) | Easiest |
| Vendor leverage | None | Some | Significant |

---

## The Systems That Must Be in Place

1. **Centralized financial reporting** — one dashboard for all stores
2. **Standardized SOPs** — same procedures at every location
3. **Remote monitoring** — cameras, IoT sensors, machine alerts
4. **Vendor relationships** — volume discounts on supplies and parts
5. **Scalable staffing** — training programs that replicate across locations`,
    keyTakeaways: [
      "Don't scale chaos — your first store must run on documented systems before expanding",
      "Multi-store operations can save 15-25% on shared costs with 3+ locations",
      "Centralized financial reporting across all stores is non-negotiable",
      "Remote monitoring and standardized SOPs are prerequisites for multi-unit success",
    ],
    actionItems: [
      "Complete the 'Prerequisites for Store #2' checklist honestly",
      "Document every recurring task as a written SOP",
      "Set up centralized financial reporting before acquiring store #2",
    ],
    quizQuestions: [
      { id: "q16-1", question: "What is the minimum time Store #1 should be running profitably before expanding?", options: ["3 months", "6 months", "12+ months", "24 months"], correctIndex: 2, explanation: "Store #1 should be running profitably for 12+ months with documented systems before scaling." },
      { id: "q16-2", question: "What shared cost savings can 3+ stores achieve?", options: ["5-10%", "10-15%", "15-25%", "30-40%"], correctIndex: 2, explanation: "Three or more stores can achieve 15-25% savings through vendor leverage and shared services." },
    ],
    relatedTemplates: [],
    relatedTools: [],
  },
  {
    id: "ch-17",
    number: 17,
    part: "IV",
    partTitle: "Growth, Marketing & Exit",
    title: "Selling or Passing the Torch",
    subtitle: "Valuation methods, deal preparation, and legacy planning for your laundromat empire",
    estimatedMinutes: 25,
    isFree: false,
    content: `## The 4 Valuation Methods

| Method | Formula | Best For | Typical Multiple |
|--------|---------|----------|-----------------|
| SDE Multiple | SDE x Multiple | Small single-owner stores | 2.5-4.0x SDE |
| EBITDA Multiple | EBITDA x Multiple | Multi-store operations | 3.0-5.0x EBITDA |
| Asset-Based | Equipment FMV + Inventory | Distressed or closing stores | 40-60% of replacement |
| Comparable Sales | Recent sale prices in area | Market-driven pricing | Varies by market |

---

## Preparing for Sale: 12-Month Checklist

**Months 1-3: Financial Cleanup**
- [ ] Get 3 years of clean P&L statements
- [ ] Separate personal from business expenses
- [ ] Document all add-backs for SDE calculation
- [ ] Get equipment appraised

**Months 4-6: Operations Optimization**
- [ ] Fix any deferred maintenance
- [ ] Update store appearance (paint, lighting, signage)
- [ ] Implement systems a buyer would inherit
- [ ] Document all vendor relationships

**Months 7-9: Deal Preparation**
- [ ] Engage a business broker experienced in laundromats
- [ ] Prepare confidential information memorandum (CIM)
- [ ] Verify lease terms allow assignment
- [ ] Set realistic asking price with broker

**Months 10-12: Marketing & Transition**
- [ ] List the business through appropriate channels
- [ ] Prepare for buyer due diligence
- [ ] Plan 30-60 day training period for buyer
- [ ] Begin transition documentation

> **Larry Says**: "The best time to prepare for selling is the day you buy. Keep clean books, maintain your equipment, and your store will always be sellable."`,
    keyTakeaways: [
      "Most small laundromats sell at 2.5-4.0x SDE; multi-store operations at 3.0-5.0x EBITDA",
      "Start preparing for sale 12 months before listing — clean financials take time",
      "Verify your lease allows assignment before you start the process",
      "The best sale preparation is daily operational excellence",
    ],
    actionItems: [
      "Calculate your current SDE and estimated business value",
      "Ensure you have 3 years of clean financial records",
      "Verify your lease assignment clause with an attorney",
    ],
    quizQuestions: [
      { id: "q17-1", question: "What is the typical SDE multiple range for small laundromats?", options: ["1.0-2.0x", "2.5-4.0x", "5.0-7.0x", "8.0-10.0x"], correctIndex: 1, explanation: "Small single-owner laundromats typically sell at 2.5-4.0x SDE." },
      { id: "q17-2", question: "How far in advance should you start preparing for a sale?", options: ["1-2 months", "3-6 months", "12 months", "24 months"], correctIndex: 2, explanation: "Start preparing 12 months before listing — cleaning financials and optimizing operations takes time." },
    ],
    relatedTemplates: ["loi-template"],
    relatedTools: [],
  },
  {
    id: "ch-18",
    number: 18,
    part: "Bonus",
    partTitle: "Future-Proofing Your Business",
    title: "The AI Revolution in Laundromats",
    subtitle: "IoT, predictive maintenance, smart pricing, and technology that pays for itself",
    estimatedMinutes: 20,
    isFree: false,
    content: `## Technology That's Already Here

The AI revolution in laundromats isn't coming — it's here. The question is whether you'll adopt it strategically or watch competitors outpace you.

---

## Technology Investment Priority

| Technology | Cost | ROI Timeline | Priority |
|-----------|------|-------------|----------|
| IoT machine monitoring | $100-300/machine | 6-12 months | High |
| App-based payment | $2,000-5,000 setup | 3-6 months | High |
| Smart pricing/demand | $200-500/month | 3-6 months | Medium |
| Predictive maintenance | $150-300/month | 6-12 months | Medium |
| Customer analytics | $100-200/month | 6-12 months | Medium |
| Automated attendant (kiosk) | $5,000-15,000 | 12-18 months | Low |

---

## How AI Helps Today

1. **Predictive Maintenance**: Sensors detect bearing wear, motor degradation, and heating element failures before they cause breakdowns
2. **Dynamic Pricing**: Adjust vend prices based on time of day, demand, and machine availability
3. **Customer Analytics**: Understand visit patterns, machine preferences, and churn risk
4. **Energy Optimization**: AI-controlled HVAC and lighting based on occupancy
5. **Remote Monitoring**: Get alerts for out-of-order machines, security events, and payment system issues`,
    keyTakeaways: [
      "IoT machine monitoring and app-based payment are the highest priority investments",
      "Predictive maintenance can detect failures before they cause expensive breakdowns",
      "Dynamic pricing based on demand can increase revenue 5-15%",
      "Start with high-ROI, low-cost technologies before investing in expensive systems",
    ],
    actionItems: [
      "Evaluate your current technology stack against the priority table",
      "Get quotes for IoT monitoring from at least two providers",
      "Consider app-based payment as your first technology upgrade",
    ],
    quizQuestions: [
      { id: "q18-1", question: "What is the highest priority technology investment?", options: ["Automated kiosk", "IoT machine monitoring", "Customer analytics", "Predictive maintenance"], correctIndex: 1, explanation: "IoT machine monitoring and app-based payment are the highest priority due to relatively low cost and 6-12 month ROI." },
    ],
    relatedTemplates: [],
    relatedTools: [],
  },
  {
    id: "ch-19",
    number: 19,
    part: "Bonus",
    partTitle: "Future-Proofing Your Business",
    title: "Sustainability and Green Operations",
    subtitle: "Water reclaim, energy efficiency, and the business case for going green",
    estimatedMinutes: 20,
    isFree: false,
    content: `## The Business Case for Green

Sustainability isn't just good ethics — it's good economics. Reducing resource consumption directly improves your bottom line.

---

## Green Investment ROI

| Investment | Cost | Annual Savings | Payback Period |
|-----------|------|---------------|----------------|
| Water reclaim system | $15,000-$30,000 | $5,000-$10,000 | 2-4 years |
| LED lighting conversion | $2,000-$5,000 | $1,000-$2,500 | 1-2 years |
| High-efficiency machines | $3,000-$5,000 premium | $500-$1,000/machine | 3-5 years |
| Solar panels | $20,000-$50,000 | $3,000-$8,000 | 5-10 years |
| Motion sensor lighting | $500-$1,000 | $300-$600 | 1-2 years |

---

## Water Reclaim Systems

A water reclaim system can recycle 60-80% of wash water for reuse, significantly reducing both water and sewer costs.

**ROI Calculator:**
- Current water cost: $___/month
- Current sewer cost: $___/month
- Estimated reclaim rate: 65%
- Monthly savings estimate: (water + sewer) x 0.65
- System cost: $___
- Payback: System cost / (monthly savings x 12)`,
    keyTakeaways: [
      "LED lighting conversion has the fastest payback at 1-2 years",
      "Water reclaim systems save 60-80% of water costs with 2-4 year payback",
      "Green investments improve margins AND attract eco-conscious customers",
      "Start with the cheapest, fastest-payback investments first",
    ],
    actionItems: [
      "Calculate your current water and sewer costs per month",
      "Get a quote for LED lighting conversion as your first green investment",
      "Evaluate water reclaim system feasibility for your location",
    ],
    quizQuestions: [
      { id: "q19-1", question: "What percentage of wash water can a reclaim system recycle?", options: ["20-30%", "40-50%", "60-80%", "90-100%"], correctIndex: 2, explanation: "Water reclaim systems can recycle 60-80% of wash water for reuse." },
    ],
    relatedTemplates: [],
    relatedTools: [],
  },
  {
    id: "ch-20",
    number: 20,
    part: "Bonus",
    partTitle: "Future-Proofing Your Business",
    title: "Hybrid Business Models and Delivery Services",
    subtitle: "Wash-dry-fold, pickup/delivery, commercial accounts, and revenue diversification",
    estimatedMinutes: 25,
    isFree: false,
    content: `## Revenue Diversification Strategies

The traditional self-service-only model leaves money on the table. Successful modern operators diversify their revenue streams.

---

## Hybrid Revenue Streams

| Service | Margin | Investment | Complexity |
|---------|--------|-----------|-----------|
| Self-Service (core) | 60-75% | Base equipment | Low |
| Wash-Dry-Fold | 40-55% | Labor + space | Medium |
| Pickup & Delivery | 35-50% | Vehicle + app | Medium-High |
| Commercial Accounts | 30-45% | Dedicated equipment | Medium |
| Dry Cleaning (partner) | 15-25% commission | Counter space only | Low |
| Alterations (partner) | 20-30% commission | Counter space only | Low |
| Vending | 40-60% | $3,000-$8,000 | Low |

---

## WDF (Wash-Dry-Fold) Economics

| Metric | Benchmark |
|--------|-----------|
| Price per pound | $1.25-$2.00 |
| Labor cost per pound | $0.35-$0.55 |
| Utility cost per pound | $0.15-$0.25 |
| Margin per pound | $0.50-$1.00 |
| Typical volume | 300-1,000 lbs/week |
| Break-even | 200-300 lbs/week |

---

## Pickup & Delivery Considerations

- Minimum market size: 50,000+ population
- Delivery radius: 5-10 miles
- Vehicle investment: $15,000-$30,000 (used van)
- App/scheduling system: $100-$300/month
- Target order value: $25+ per pickup
- Break-even: 30-50 orders per week`,
    keyTakeaways: [
      "Self-service alone leaves money on the table — diversify into WDF at minimum",
      "WDF margins are 40-55% and only require labor + existing equipment",
      "Commercial accounts provide consistent, predictable volume",
      "Start with low-investment additions (vending, dry cleaning partnerships) before delivery",
    ],
    actionItems: [
      "Evaluate your market demand for WDF service",
      "Calculate break-even volume for each potential revenue stream",
      "Contact local dry cleaners about a partnership arrangement",
    ],
    quizQuestions: [
      { id: "q20-1", question: "What is the typical WDF price per pound?", options: ["$0.50-$0.75", "$1.25-$2.00", "$2.50-$3.50", "$4.00-$5.00"], correctIndex: 1, explanation: "WDF typically prices at $1.25-$2.00 per pound, with margins of $0.50-$1.00 per pound." },
      { id: "q20-2", question: "What is the minimum market size recommended for pickup & delivery?", options: ["10,000 people", "25,000 people", "50,000+ people", "100,000+ people"], correctIndex: 2, explanation: "A minimum population of 50,000+ is recommended to generate enough demand for pickup & delivery service." },
    ],
    relatedTemplates: [],
    relatedTools: [],
  },
];

export function getChapterById(id: string): DoctrineChapterContent | undefined {
  return DOCTRINE_CHAPTERS.find(ch => ch.id === id);
}

export function getChaptersByPart(part: string): DoctrineChapterContent[] {
  return DOCTRINE_CHAPTERS.filter(ch => ch.part === part);
}

export function getAllChapterIds(): string[] {
  return DOCTRINE_CHAPTERS.map(ch => ch.id);
}

export function getNextChapter(currentId: string): DoctrineChapterContent | undefined {
  const idx = DOCTRINE_CHAPTERS.findIndex(ch => ch.id === currentId);
  return idx >= 0 && idx < DOCTRINE_CHAPTERS.length - 1 ? DOCTRINE_CHAPTERS[idx + 1] : undefined;
}

export function getPreviousChapter(currentId: string): DoctrineChapterContent | undefined {
  const idx = DOCTRINE_CHAPTERS.findIndex(ch => ch.id === currentId);
  return idx > 0 ? DOCTRINE_CHAPTERS[idx - 1] : undefined;
}
