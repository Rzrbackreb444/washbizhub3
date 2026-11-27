import Stripe from 'stripe';
const s = new Stripe(process.env.STRIPE_SECRET_KEY);

const ORPHAN_SUB = 'sub_1TXoCxGL1nWJiIGo2YJM6UNj';
const ORPHAN_CUST = 'cus_UWrwPhEWkiPPwa';
const KEEP_SUB = 'sub_1TXoGkGL1nWJiIGoHFv8MD2V';

// Pre-check
const orphan = await s.subscriptions.retrieve(ORPHAN_SUB);
const keep = await s.subscriptions.retrieve(KEEP_SUB);
console.log(`Orphan ${ORPHAN_SUB} status=${orphan.status} customer=${orphan.customer}`);
console.log(`Keep   ${KEEP_SUB} status=${keep.status} customer=${keep.customer}`);

if (orphan.status === 'canceled') {
  console.log('Orphan already canceled — nothing to do.');
  process.exit(0);
}
if (keep.status !== 'trialing' && keep.status !== 'active') {
  console.error('REFUSING — kept sub is not active/trialing. Aborting.');
  process.exit(1);
}

// Cancel immediately (no proration — both in free trial, $0 invoiced).
const canceled = await s.subscriptions.cancel(ORPHAN_SUB, {
  invoice_now: false,
  prorate: false,
});
console.log(`✅ Canceled orphan ${canceled.id} → status=${canceled.status} canceled_at=${new Date(canceled.canceled_at*1000).toISOString()}`);

// Detach payment methods on the orphan customer so they can't be re-billed.
const pms = await s.paymentMethods.list({ customer: ORPHAN_CUST, type: 'card' });
for (const pm of pms.data) {
  await s.paymentMethods.detach(pm.id);
  console.log(`✅ Detached payment method ${pm.id} from orphan customer ${ORPHAN_CUST}`);
}

// Note in customer metadata so future audits know what happened.
await s.customers.update(ORPHAN_CUST, {
  metadata: {
    orphaned_duplicate_of: KEEP_SUB,
    canceled_by: 'support_cleanup_2026_05_16',
    canceled_reason: 'duplicate_checkout_4min_apart',
  },
});
console.log(`✅ Annotated orphan customer ${ORPHAN_CUST} with audit metadata`);

console.log('\nDone. Anant will be charged on $149/mo only (single sub) when his trial ends 2026-05-30.');
