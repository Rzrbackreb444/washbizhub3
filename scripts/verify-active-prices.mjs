import Stripe from 'stripe';
const s = new Stripe(process.env.STRIPE_SECRET_KEY);

const EXPECTED = {
  STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID:     { dollars: 149,  interval: 'month' },
  STRIPE_MEMBERSHIP_PRO_ANNUAL_PRICE_ID:      { dollars: 1490, interval: 'year'  },
  STRIPE_MEMBERSHIP_BUSINESS_MONTHLY_PRICE_ID:{ dollars: 299,  interval: 'month' },
  STRIPE_MEMBERSHIP_BUSINESS_ANNUAL_PRICE_ID: { dollars: 2990, interval: 'year'  },
  STRIPE_ACQUISITION_MEMO_PRICE_ID:           { dollars: 129,  interval: null    },
  STRIPE_SBA_LENDER_PACK_PRICE_ID:            { dollars: 179,  interval: null    },
  STRIPE_DOCTRINE_ACADEMY_PRICE_ID:           { dollars: 499,  interval: null    },
};

const rows = [];
for (const [envName, exp] of Object.entries(EXPECTED)) {
  const id = process.env[envName];
  if (!id) { rows.push({ envName, status: 'UNSET', exp, actual: null }); continue; }
  try {
    const p = await s.prices.retrieve(id);
    const actualDollars = (p.unit_amount ?? 0) / 100;
    const actualInterval = p.recurring?.interval || null;
    const match = actualDollars === exp.dollars && actualInterval === exp.interval && p.active;
    rows.push({
      envName,
      status: match ? 'OK' : 'DRIFT',
      exp,
      actual: { dollars: actualDollars, interval: actualInterval, active: p.active, productId: p.product },
    });
  } catch (e) {
    rows.push({ envName, status: 'NOT_FOUND', exp, actual: null, err: e.message });
  }
}

console.log(JSON.stringify(rows, null, 2));
const drift = rows.filter(r => r.status !== 'OK');
console.log(`\n${drift.length === 0 ? '✅ ALL PRICES MATCH SOURCE-OF-TRUTH' : `❌ ${drift.length} drift(s) found`}`);
