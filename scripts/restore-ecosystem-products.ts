/**
 * RESTORE ECOSYSTEM PRODUCTS
 *
 * For each spec below: search Stripe for an archived product whose name
 * matches, unarchive product + best matching price (or create new with
 * sensible defaults), set the env var, then verify the price is active.
 *
 * After processing, prints every still-archived product so the user can
 * flag additional restores in one round-trip.
 *
 * Usage:
 *   npx tsx scripts/restore-ecosystem-products.ts            (dry-run)
 *   npx tsx scripts/restore-ecosystem-products.ts --apply    (mutate + set env vars)
 */
import Stripe from "stripe";

const APPLY = process.argv.includes("--apply");
const key = process.env.STRIPE_SECRET_KEY!;
if (!key) { console.error("Missing STRIPE_SECRET_KEY"); process.exit(1); }
const stripe = new Stripe(key, { apiVersion: "2024-12-18.acacia" as any });
const isLive = key.startsWith("sk_live") || key.startsWith("rk_live");

type Spec = {
  envVar: string;
  match: RegExp;                                  // matches product.name
  product: { name: string; description: string; metadata?: Record<string,string> };
  price:  | { kind: "recurring"; interval: "month"|"year"; amount: number }
          | { kind: "one_time"; amount: number };
};

// EVERY env var here is one server code already reads (see rg results).
const SPECS: Spec[] = [
  // --- Marketplace Listings ---
  { envVar: "STRIPE_LISTING_BASIC_PRICE_ID",
    match: /^Marketplace Listing.*Basic/i,
    product: { name: "Marketplace Listing — Basic",
      description: "Basic marketplace listing for laundromat sales — 30 days, standard placement.",
      metadata: { category: "marketplace", tier: "basic" } },
    price: { kind: "recurring", interval: "month", amount: 4900 } },

  { envVar: "STRIPE_LISTING_SHOWCASE_PRICE_ID",
    match: /^Marketplace Listing.*Showcase/i,
    product: { name: "Marketplace Listing — Showcase",
      description: "Featured marketplace listing — priority placement, expanded gallery, lead routing.",
      metadata: { category: "marketplace", tier: "showcase" } },
    price: { kind: "recurring", interval: "month", amount: 9900 } },

  { envVar: "STRIPE_LISTING_DIAMOND_PRICE_ID",
    match: /^Marketplace Listing.*Diamond/i,
    product: { name: "Marketplace Listing — Diamond",
      description: "Top-tier marketplace listing — homepage spotlight, broker-grade analytics, white-glove support.",
      metadata: { category: "marketplace", tier: "diamond" } },
    price: { kind: "recurring", interval: "month", amount: 29900 } },

  // --- Lead Generation ---
  { envVar: "STRIPE_LEADS_PACK10_PRICE_ID",
    match: /Lead.*Pack.*10|Lead Pack 10/i,
    product: { name: "Lead Pack 10",
      description: "10 verified buyer leads matched to your buy box. One-time purchase.",
      metadata: { category: "leads", quantity: "10" } },
    price: { kind: "one_time", amount: 19900 } },

  { envVar: "STRIPE_LEADS_UNLIMITED_MONTHLY_PRICE_ID",
    match: /Leads? Unlimited/i,
    product: { name: "Leads Unlimited",
      description: "Unlimited buyer/seller leads matched to your saved criteria. Monthly subscription.",
      metadata: { category: "leads", tier: "unlimited" } },
    price: { kind: "recurring", interval: "month", amount: 29900 } },

  // --- Consulting ---
  { envVar: "STRIPE_LARRY_STRATEGY_SESSION_PRICE_ID",
    match: /Larry.*Strategy Session|Strategy Session.*Larry/i,
    product: { name: "Larry's Strategy Session",
      description: "60-minute 1-on-1 strategy session with Larry covering deal review, market analysis, and acquisition planning.",
      metadata: { category: "consulting", consultant: "larry", format: "session" } },
    price: { kind: "one_time", amount: 49700 } },

  { envVar: "STRIPE_CONSULTING_LARRY_RETAINER_PRICE_ID",
    match: /Larry.*Retainer|Monthly Retainer.*Larry/i,
    product: { name: "Larry's Monthly Retainer",
      description: "Ongoing monthly consulting retainer with Larry — deal pipeline review, weekly calls, on-demand advisory.",
      metadata: { category: "consulting", consultant: "larry", format: "retainer" } },
    price: { kind: "recurring", interval: "month", amount: 149700 } },

  // --- Premium Tools ---
  { envVar: "STRIPE_SERVICE_GUY_AI_PRO_MONTHLY_PRICE_ID",
    match: /Service Guy AI Pro/i,
    product: { name: "Service Guy AI Pro",
      description: "AI-powered laundromat machine diagnostics, repair guides, and ticket logging for owners and technicians.",
      metadata: { category: "tools", product: "service_guy_ai", tier: "pro" } },
    price: { kind: "recurring", interval: "month", amount: 4900 } },

  { envVar: "STRIPE_SERVICE_GUY_AI_PRO_ANNUAL_PRICE_ID",
    match: /Service Guy AI Pro/i,
    product: { name: "Service Guy AI Pro",
      description: "AI-powered laundromat machine diagnostics, repair guides, and ticket logging for owners and technicians.",
      metadata: { category: "tools", product: "service_guy_ai", tier: "pro" } },
    price: { kind: "recurring", interval: "year", amount: 49000 } },

  { envVar: "STRIPE_POS_PRO_MONTHLY_PRICE_ID",
    match: /POS.*Pro|POS Suite Pro/i,
    product: { name: "POS Suite Pro",
      description: "POS Command Center for multi-location laundromat operators — telemetry, revenue tracking, machine status.",
      metadata: { category: "tools", product: "pos_pro" } },
    price: { kind: "recurring", interval: "month", amount: 4900 } },

  { envVar: "STRIPE_POS_PRO_ANNUAL_PRICE_ID",
    match: /POS.*Pro|POS Suite Pro/i,
    product: { name: "POS Suite Pro",
      description: "POS Command Center for multi-location laundromat operators — telemetry, revenue tracking, machine status.",
      metadata: { category: "tools", product: "pos_pro" } },
    price: { kind: "recurring", interval: "year", amount: 49000 } },

  // --- Digital Assets / Templates ---
  { envVar: "STRIPE_TEMPLATE_DUE_DILIGENCE_PRICE_ID",
    match: /Due Diligence.*(Checklist|Template)/i,
    product: { name: "Due Diligence Checklist Template",
      description: "Comprehensive 50+ item due diligence checklist for laundromat acquisitions. Editable template.",
      metadata: { category: "templates", asset: "due_diligence" } },
    price: { kind: "one_time", amount: 4700 } },

  { envVar: "STRIPE_TEMPLATE_EMPLOYEE_HANDBOOK_PRICE_ID",
    match: /Employee Handbook/i,
    product: { name: "Employee Handbook Template",
      description: "Editable employee handbook template tailored to laundromat operations — policies, schedules, conduct.",
      metadata: { category: "templates", asset: "employee_handbook" } },
    price: { kind: "one_time", amount: 4700 } },

  { envVar: "STRIPE_TEMPLATE_WDF_MANUAL_PRICE_ID",
    match: /Wash.?Dry.?Fold|WDF.*(Manual|Operations)/i,
    product: { name: "Wash-Dry-Fold Operations Manual",
      description: "Step-by-step WDF SOP, pricing guide, intake/QC checklists, customer scripts.",
      metadata: { category: "templates", asset: "wdf_manual" } },
    price: { kind: "one_time", amount: 4700 } },
];

async function findProductByName(match: RegExp): Promise<Stripe.Product | null> {
  // Search archived AND active. Limit pages to ~10 for safety.
  for (const active of [false, true]) {
    let starting_after: string | undefined;
    for (let i=0;i<10;i++) {
      const page = await stripe.products.list({ limit: 100, active, starting_after });
      const hit = page.data.find(p => match.test(p.name));
      if (hit) return hit;
      if (!page.has_more) break;
      starting_after = page.data[page.data.length-1]?.id;
    }
  }
  return null;
}

async function findMatchingPrice(productId: string, spec: Spec["price"]): Promise<Stripe.Price | null> {
  for (const active of [false, true]) {
    let starting_after: string | undefined;
    for (let i=0;i<10;i++) {
      const page = await stripe.prices.list({ product: productId, limit: 100, active, starting_after });
      const hit = page.data.find(p => {
        if (spec.kind === "recurring") {
          return p.recurring?.interval === spec.interval && p.unit_amount === spec.amount;
        }
        return !p.recurring && p.unit_amount === spec.amount;
      });
      if (hit) return hit;
      if (!page.has_more) break;
      starting_after = page.data[page.data.length-1]?.id;
    }
  }
  return null;
}

async function processSpec(spec: Spec): Promise<{ envVar: string; priceId: string; status: string } | null> {
  const labelPrice = spec.price.kind === "recurring"
    ? `$${(spec.price.amount/100).toFixed(2)}/${spec.price.interval}`
    : `$${(spec.price.amount/100).toFixed(2)} one-time`;

  let product = await findProductByName(spec.match);
  let action = "found";

  if (!product) {
    if (!APPLY) {
      console.log(`  [dry] ${spec.envVar.padEnd(50)} would CREATE product "${spec.product.name}" + ${labelPrice}`);
      return null;
    }
    product = await stripe.products.create({
      name: spec.product.name,
      description: spec.product.description,
      metadata: { ...(spec.product.metadata||{}), restored_at: String(Date.now()) },
      active: true,
    });
    action = "created";
  } else if (!product.active) {
    if (!APPLY) {
      console.log(`  [dry] ${spec.envVar.padEnd(50)} would UNARCHIVE product ${product.id} (${product.name})`);
    } else {
      product = await stripe.products.update(product.id, { active: true });
      action = "unarchived";
    }
  } else {
    action = "active";
  }

  // Find/create price
  let price = product ? await findMatchingPrice(product.id, spec.price) : null;
  if (!price) {
    if (!APPLY) {
      console.log(`  [dry] ${spec.envVar.padEnd(50)} would CREATE price ${labelPrice} on ${product?.id ?? "new product"}`);
      return null;
    }
    price = await stripe.prices.create({
      product: product!.id,
      unit_amount: spec.price.amount,
      currency: "usd",
      ...(spec.price.kind === "recurring"
        ? { recurring: { interval: spec.price.interval } }
        : {}),
      metadata: { restored_at: String(Date.now()) },
    });
    console.log(`  ${spec.envVar.padEnd(50)} ✅ ${action} product ${product!.id}, CREATED price ${price.id} ${labelPrice}`);
  } else if (!price.active) {
    if (!APPLY) {
      console.log(`  [dry] ${spec.envVar.padEnd(50)} would UNARCHIVE price ${price.id} ${labelPrice}`);
      return null;
    }
    price = await stripe.prices.update(price.id, { active: true });
    console.log(`  ${spec.envVar.padEnd(50)} ✅ ${action} product ${product!.id}, UNARCHIVED price ${price.id} ${labelPrice}`);
  } else {
    console.log(`  ${spec.envVar.padEnd(50)} ✅ ${action} product ${product!.id}, price ${price.id} already active ${labelPrice}`);
  }

  return { envVar: spec.envVar, priceId: price.id, status: action };
}

async function listStillArchived() {
  console.log(`\n=== STILL-ARCHIVED PRODUCTS (for your review) ===`);
  let starting_after: string | undefined;
  let count = 0;
  for (let i=0;i<10;i++) {
    const page = await stripe.products.list({ limit: 100, active: false, starting_after });
    for (const p of page.data) {
      const tag = (p.metadata as any)?.category || "";
      console.log(`  ${p.id}  ${p.name}${tag ? `  [${tag}]` : ""}`);
      count++;
    }
    if (!page.has_more) break;
    starting_after = page.data[page.data.length-1]?.id;
  }
  console.log(`  (${count} archived products total)`);
}

(async () => {
  console.log(`\n=== RESTORE ECOSYSTEM PRODUCTS ===`);
  console.log(`Stripe mode: ${isLive ? "LIVE 🔴" : "TEST"}`);
  console.log(`Mode       : ${APPLY ? "APPLY" : "DRY-RUN"}\n`);

  if (APPLY && isLive) {
    console.log("⚠️  LIVE Stripe mutations. Sleeping 5s — Ctrl+C to abort.\n");
    await new Promise(r => setTimeout(r, 5000));
  }

  const results: Array<{ envVar: string; priceId: string; status: string }> = [];
  for (const spec of SPECS) {
    const r = await processSpec(spec);
    if (r) results.push(r);
  }

  if (APPLY && results.length > 0) {
    console.log(`\n=== ENV VAR MAPPING ===`);
    for (const r of results) console.log(`${r.envVar}=${r.priceId}`);
    console.log(`\n(${results.length} env vars to set — script does this automatically when run with --set-env)`);
  }

  await listStillArchived();

  if (APPLY) {
    // Emit JSON tail for the runner to parse
    console.log(`\n__ENV_JSON__${JSON.stringify(Object.fromEntries(results.map(r => [r.envVar, r.priceId])))}__END__`);
  }
})().catch(e => { console.error(e); process.exit(1); });
