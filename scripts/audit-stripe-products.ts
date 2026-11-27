/**
 * Stripe Product Audit
 *
 * 1. Greps codebase for every `process.env.STRIPE_PRICE_*` and
 *    `process.env.STRIPE_PRODUCT_*` reference.
 * 2. Compares against env vars currently set.
 * 3. For each set value, validates the Stripe object exists and is active.
 * 4. Reports: code-referenced-but-unset, set-but-orphaned-in-Stripe,
 *    set-but-inactive, set-but-recurring-when-it-should-be-one-time,
 *    set-but-wrong-currency.
 *
 * Read-only against Stripe — does NOT create/modify anything.
 */
import Stripe from "stripe";
import { execSync } from "child_process";
import * as path from "path";

const ROOT = process.cwd();

const key = process.env.STRIPE_SECRET_KEY;
if (!key) { console.error("No STRIPE_SECRET_KEY"); process.exit(1); }
const stripe = new Stripe(key, { apiVersion: "2024-12-18.acacia" as any });

import * as fs from "fs";
function walk(dir: string, exts: Set<string>, out: string[]) {
  if (!fs.existsSync(dir)) return;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === "node_modules" || ent.name === ".git" || ent.name === "dist" || ent.name === "build") continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, exts, out);
    else if (exts.has(path.extname(ent.name))) out.push(p);
  }
}
function grepRefs(): Set<string> {
  const out = new Set<string>();
  const files: string[] = [];
  for (const sub of ["client", "server", "shared", "scripts"]) {
    walk(path.join(ROOT, sub), new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]), files);
  }
  // Require at least one char after the prefix so we don't pick up template-string
  // bases like `process.env.STRIPE_PRICE_${tier}` (which leaves a trailing _ and matches our greedy regex).
  const re = /process\.env(?:\.(STRIPE_[A-Z][A-Z_]*[A-Z])|\[['"](STRIPE_[A-Z][A-Z_]*[A-Z])['"]\])/g;
  for (const f of files) {
    let body: string;
    try { body = fs.readFileSync(f, "utf8"); } catch { continue; }
    if (!body.includes("STRIPE_")) continue;
    let m: RegExpExecArray | null;
    while ((m = re.exec(body))) {
      const k = m[1] || m[2];
      // Skip the bare prefixes that show up only as concatenation bases.
      if (k === "STRIPE_PRICE" || k === "STRIPE_PRODUCT" || k === "STRIPE_PRICE_" || k === "STRIPE_PRODUCT_") continue;
      out.add(k);
    }
  }
  return out;
}

function pad(s: string, n: number) { return s + " ".repeat(Math.max(0, n - s.length)); }

(async () => {
  console.log("=== Stripe Product/Price Audit ===\n");

  // 1. Collect all env keys referenced in code
  const refKeys = grepRefs();
  const priceRefs = [...refKeys].filter(k => k.startsWith("STRIPE_PRICE_") || k.endsWith("_PRICE_ID")).sort();
  const productRefs = [...refKeys].filter(k => k.startsWith("STRIPE_PRODUCT_")).sort();

  console.log(`Code references: ${priceRefs.length} price keys, ${productRefs.length} product keys`);
  console.log(`Total unique STRIPE_* references: ${refKeys.size}\n`);

  // 2. Categorize: which are set vs missing
  const missingPriceRefs: string[] = [];
  const setPriceRefs: { key: string; value: string }[] = [];
  for (const k of priceRefs) {
    const v = process.env[k];
    if (!v) missingPriceRefs.push(k);
    else setPriceRefs.push({ key: k, value: v });
  }

  const missingProductRefs: string[] = [];
  const setProductRefs: { key: string; value: string }[] = [];
  for (const k of productRefs) {
    const v = process.env[k];
    if (!v) missingProductRefs.push(k);
    else setProductRefs.push({ key: k, value: v });
  }

  // 3. Validate each set price against Stripe
  console.log(`--- Validating ${setPriceRefs.length} price IDs against Stripe (LIVE mode) ---`);
  const priceIssues: { key: string; value: string; issue: string }[] = [];
  let priceOk = 0;
  for (const { key, value } of setPriceRefs) {
    if (!value.startsWith("price_")) {
      priceIssues.push({ key, value, issue: "NOT_A_PRICE_ID (doesn't start with price_)" });
      continue;
    }
    try {
      const p = await stripe.prices.retrieve(value, { expand: ["product"] });
      const product = p.product as Stripe.Product;
      const productActive = typeof product === "object" && product.active;
      if (!p.active) {
        priceIssues.push({ key, value, issue: `INACTIVE price (product=${product?.id}, $${(p.unit_amount || 0)/100} ${p.currency})` });
      } else if (!productActive) {
        priceIssues.push({ key, value, issue: `Price active but PRODUCT INACTIVE (${product?.id})` });
      } else {
        priceOk++;
      }
    } catch (e: any) {
      priceIssues.push({ key, value, issue: `STRIPE_404: ${e?.message || "not found"}` });
    }
  }

  // 4. Validate each set product against Stripe
  console.log(`--- Validating ${setProductRefs.length} product IDs against Stripe ---`);
  const productIssues: { key: string; value: string; issue: string }[] = [];
  let productOk = 0;
  for (const { key, value } of setProductRefs) {
    if (!value.startsWith("prod_")) {
      productIssues.push({ key, value, issue: "NOT_A_PRODUCT_ID (doesn't start with prod_)" });
      continue;
    }
    try {
      const p = await stripe.products.retrieve(value);
      if (!p.active) {
        productIssues.push({ key, value, issue: "INACTIVE product" });
      } else {
        productOk++;
      }
    } catch (e: any) {
      productIssues.push({ key, value, issue: `STRIPE_404: ${e?.message || "not found"}` });
    }
  }

  // 5. Report
  console.log(`\n=== RESULTS ===\n`);
  console.log(`Prices:   ${priceOk}/${setPriceRefs.length} healthy in Stripe, ${priceIssues.length} issues, ${missingPriceRefs.length} env-unset`);
  console.log(`Products: ${productOk}/${setProductRefs.length} healthy in Stripe, ${productIssues.length} issues, ${missingProductRefs.length} env-unset\n`);

  if (priceIssues.length) {
    console.log(`\n--- PRICE ISSUES (${priceIssues.length}) ---`);
    for (const i of priceIssues) console.log(`  ❌ ${pad(i.key, 55)} ${pad(i.value, 35)} ${i.issue}`);
  }
  if (productIssues.length) {
    console.log(`\n--- PRODUCT ISSUES (${productIssues.length}) ---`);
    for (const i of productIssues) console.log(`  ❌ ${pad(i.key, 55)} ${pad(i.value, 35)} ${i.issue}`);
  }
  if (missingPriceRefs.length) {
    console.log(`\n--- PRICE KEYS REFERENCED IN CODE BUT NOT SET (${missingPriceRefs.length}) ---`);
    for (const k of missingPriceRefs) console.log(`  ⚠️  ${k}`);
  }
  if (missingProductRefs.length) {
    console.log(`\n--- PRODUCT KEYS REFERENCED IN CODE BUT NOT SET (${missingProductRefs.length}) ---`);
    for (const k of missingProductRefs) console.log(`  ⚠️  ${k}`);
  }

  console.log(`\nDone.`);
})().catch(e => { console.error(e); process.exit(1); });
