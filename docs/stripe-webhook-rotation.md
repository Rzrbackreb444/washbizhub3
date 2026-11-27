# Stripe Webhook Secret Rotation Runbook

When to rotate `STRIPE_WEBHOOK_SECRET`:
- Routine: every 90 days.
- Forced: secret leaked, employee with access leaves, suspected compromise.

The dangerous part is the cutover. Stripe signs each webhook with **one** secret at a time, but you receive 10–100s of webhook events per hour during business hours. A naive rotation drops every event in flight.

## Zero-downtime rotation procedure

### 1. Add the new endpoint in Stripe (parallel, not replacement)

In Stripe Dashboard → Developers → Webhooks:

1. Click **Add endpoint**.
2. URL: `https://washbizhub.com/api/stripe/webhook` (same as existing).
3. Select the same event types as your current endpoint.
4. Click **Add endpoint** → reveal the new signing secret. Save it as `STRIPE_WEBHOOK_SECRET_NEW`.

You now have two endpoints firing the same events. Both signatures will be received.

### 2. Deploy with both-secret verification

Temporarily update `server/index.ts` (and `server/cleanbi-reports-routes.ts`, `server/advertising-routes.ts` — all 3 webhook verifiers) to accept either secret:

```ts
const secrets = [process.env.STRIPE_WEBHOOK_SECRET, process.env.STRIPE_WEBHOOK_SECRET_NEW].filter(Boolean);
let event: Stripe.Event | null = null;
for (const s of secrets) {
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, s);
    break;
  } catch { /* try next secret */ }
}
if (!event) return res.status(400).send("invalid signature");
```

Add both `STRIPE_WEBHOOK_SECRET` (old) and `STRIPE_WEBHOOK_SECRET_NEW` to Replit Secrets. Deploy.

### 3. Wait 10 minutes

Stripe's webhook delivery retries can be in flight from before the deploy. 10 min covers all reasonable retry windows.

### 4. Disable the OLD endpoint in Stripe

In Stripe Dashboard → Webhooks → click the OLD endpoint → **Disable** (don't delete yet — disable retains history). Stripe stops sending events to the old URL/secret.

### 5. Promote the new secret

In Replit Secrets:
- Set `STRIPE_WEBHOOK_SECRET` = the value of `STRIPE_WEBHOOK_SECRET_NEW`.
- Delete `STRIPE_WEBHOOK_SECRET_NEW`.

Revert the dual-secret code change. Deploy.

### 6. Delete the OLD endpoint in Stripe

After 24h with no events delivered to the new endpoint failing, click the disabled OLD endpoint → **Delete**.

## Verification checklist

- [ ] `/api/stripe/webhook` returns 200 on a Stripe-sent test event from the NEW endpoint.
- [ ] `stripe_webhook_events` table shows new rows landing post-rotation.
- [ ] No 400 responses in the last hour of webhook logs (`grep "invalid signature" /tmp/logs/Start_application_*.log`).
- [ ] Stripe Dashboard → Webhooks → new endpoint shows 100% delivery success last hour.

## Emergency rollback

If the new secret somehow doesn't work:
1. Re-enable the OLD endpoint in Stripe Dashboard.
2. Set `STRIPE_WEBHOOK_SECRET` back to the old value in Replit Secrets.
3. Redeploy.

The dual-secret window in step 2–4 is your safety net — the event will be delivered to whichever endpoint is enabled.

## What NOT to do

- ❌ Don't just rotate the secret in Replit and redeploy. You'll drop every webhook delivered between the old secret being deleted and the new endpoint being created.
- ❌ Don't delete the old endpoint in Stripe before disabling it. Stripe stops sending events the moment the endpoint is disabled, but deletion is final.
- ❌ Don't skip the 10-min wait in step 3. Stripe retries failed deliveries with exponential backoff up to ~3 days; 10 min just covers the immediate-retry tier.

## Why all 3 verifier files

`STRIPE_WEBHOOK_SECRET` is consumed by 3 separate `constructEvent()` call sites — main webhook in `server/index.ts`, CLEANBI report webhook in `server/cleanbi-reports-routes.ts`, advertising webhook in `server/advertising-routes.ts`. All 3 must accept both secrets during the dual-secret window. (Long-term TODO: consolidate to one webhook router so rotation only touches one file.)
