import Stripe from 'stripe';
const s = new Stripe(process.env.STRIPE_SECRET_KEY);

const customers = await s.customers.search({ query: "name~'anant' OR email~'anant'", limit: 10 });
console.log('Stripe customers matching anant:', customers.data.length);
for (const c of customers.data) {
  console.log(`  ${c.id} | ${c.email} | ${c.name} | created=${new Date(c.created*1000).toISOString()}`);
  const subs = await s.subscriptions.list({ customer: c.id, limit: 5 });
  for (const sub of subs.data) {
    const item = sub.items.data[0];
    console.log(`    sub ${sub.id} status=${sub.status} price=${item?.price?.id} ($${item?.price?.unit_amount/100}/${item?.price?.recurring?.interval}) period_end=${sub.current_period_end ? new Date(sub.current_period_end*1000).toISOString() : 'n/a'} trial_end=${sub.trial_end ? new Date(sub.trial_end*1000).toISOString() : 'none'} cancel_at_period_end=${sub.cancel_at_period_end}`);
  }
  const sessions = await s.checkout.sessions.list({ customer: c.id, limit: 5 });
  for (const cs of sessions.data) {
    console.log(`    checkout ${cs.id} status=${cs.status} payment=${cs.payment_status} mode=${cs.mode} amount=$${(cs.amount_total||0)/100} email=${cs.customer_details?.email}`);
  }
}

console.log('\nAll subscriptions created in last 48h:');
const recent = await s.subscriptions.list({ limit: 20, created: { gte: Math.floor(Date.now()/1000) - 172800 } });
for (const sub of recent.data) {
  let cust = {};
  try { cust = await s.customers.retrieve(sub.customer); } catch {}
  const item = sub.items.data[0];
  console.log(`  ${sub.id} | ${cust.email || '?'} | ${cust.name || '?'} | ${item?.price?.id} | $${item?.price?.unit_amount/100}/${item?.price?.recurring?.interval} | status=${sub.status} | created=${new Date(sub.created*1000).toISOString()}`);
}
