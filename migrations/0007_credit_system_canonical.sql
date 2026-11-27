-- Credit system canonical hardening (May 2026)
-- Adds the durable Stripe-webhook-event dedupe table and ensures the two
-- existing credit tables (api_credits, credit_transactions) are present.
-- These tables existed in shared/schema.ts but were never pushed via
-- drizzle-kit because the 22k-line schema file makes the kit hang locally.
-- This file is the on-disk migration so deployments stay reproducible.

CREATE TABLE IF NOT EXISTS api_credits (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id varchar NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  balance integer NOT NULL DEFAULT 0,
  lifetime_purchased integer DEFAULT 0,
  lifetime_used integer DEFAULT 0,
  monthly_allotment integer DEFAULT 0,
  monthly_used integer DEFAULT 0,
  monthly_reset_date timestamp,
  stripe_customer_id text,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Defensive dedupe: collapse any duplicate rows for a single user into one
-- row (sum of balances + lifetime totals) BEFORE the unique constraint is
-- enforced. Safe no-op when no duplicates exist.
WITH ranked AS (
  SELECT id, user_id, balance, lifetime_purchased, lifetime_used,
         ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at NULLS LAST, id) AS rn
  FROM api_credits
),
totals AS (
  SELECT user_id,
         SUM(balance)::int AS total_balance,
         SUM(COALESCE(lifetime_purchased, 0))::int AS total_purchased,
         SUM(COALESCE(lifetime_used, 0))::int AS total_used
  FROM ranked
  WHERE user_id IN (SELECT user_id FROM ranked WHERE rn > 1)
  GROUP BY user_id
)
UPDATE api_credits ac
SET balance = t.total_balance,
    lifetime_purchased = t.total_purchased,
    lifetime_used = t.total_used
FROM totals t, ranked r
WHERE ac.id = r.id AND r.rn = 1 AND ac.user_id = t.user_id;

DELETE FROM api_credits
WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at NULLS LAST, id) AS rn
    FROM api_credits
  ) d WHERE rn > 1
);

CREATE INDEX IF NOT EXISTS api_credits_user_id_idx ON api_credits(user_id);
-- Enforce one row per user. Required for spendAtomic/refund correctness:
-- without this, a parallel first-touch grant could insert a second row and
-- subsequent spends would operate on an arbitrary one.
DO $$ BEGIN
  ALTER TABLE api_credits ADD CONSTRAINT api_credits_user_id_unique UNIQUE (user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS credit_transactions (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id varchar NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL,
  amount integer NOT NULL,
  balance_after integer NOT NULL,
  description text,
  api_key_id varchar,
  stripe_payment_intent_id text,
  stripe_invoice_id text,
  amount_usd numeric(10, 2),
  metadata jsonb,
  created_at timestamp DEFAULT now()
);
CREATE INDEX IF NOT EXISTS credit_transactions_user_id_idx ON credit_transactions(user_id);
CREATE INDEX IF NOT EXISTS credit_transactions_type_idx ON credit_transactions(type);
-- DB-enforced refund idempotency: only one refund row may exist per original
-- spend transaction. Lets refund() rely on a transactional unique-violation
-- instead of a racy read-then-write check.
CREATE UNIQUE INDEX IF NOT EXISTS credit_transactions_refund_of_unique
  ON credit_transactions ((metadata->>'refundOf'))
  WHERE type = 'refund';

CREATE TABLE IF NOT EXISTS stripe_webhook_events (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL DEFAULT 'stripe',
  event_id text NOT NULL,
  event_type text,
  result_json jsonb,
  processed_at timestamp DEFAULT now(),
  CONSTRAINT stripe_webhook_events_provider_event_id_unique UNIQUE (provider, event_id)
);
CREATE INDEX IF NOT EXISTS stripe_webhook_events_event_id_idx ON stripe_webhook_events(event_id);
CREATE INDEX IF NOT EXISTS stripe_webhook_events_processed_at_idx ON stripe_webhook_events(processed_at);
