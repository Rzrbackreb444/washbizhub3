// ========================================
// DATABASE MIGRATION SYSTEM
// ========================================
//
// Ensures critical tables exist on server startup
// - Auto-creates missing tables using SQL
// - Idempotent (safe to run multiple times)
// - Graceful error handling
//
// Production Note: For complex migrations, use a migration tool
// This is for basic table existence checks only
//
// ========================================

import { db } from './db';
import { sql } from 'drizzle-orm';

/**
 * Ensure cleanbiUsage table exists
 * Creates with proper indexes for quota queries
 */
async function ensureCleanbiUsageTable(): Promise<boolean> {
  try {
    // Check if table exists
    const result = await db.execute(sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'cleanbi_usage'
      );
    `);
    
    const exists = result.rows[0]?.exists;
    
    if (exists) {
      console.log('✅ cleanbi_usage table exists');
      return true;
    }
    
    // Create table with indexes
    console.log('📦 Creating cleanbi_usage table...');
    
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS cleanbi_usage (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR NOT NULL,
        report_type VARCHAR NOT NULL,
        month VARCHAR NOT NULL,
        used_count INTEGER DEFAULT 0 NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        
        -- Composite index for fast quota queries
        CONSTRAINT cleanbi_usage_user_month_type_unique UNIQUE(user_id, month, report_type)
      );
      
      -- Indexes for performance
      CREATE INDEX IF NOT EXISTS idx_cleanbi_usage_user_month 
        ON cleanbi_usage(user_id, month);
      
      CREATE INDEX IF NOT EXISTS idx_cleanbi_usage_month 
        ON cleanbi_usage(month);
    `);
    
    console.log('✅ cleanbi_usage table created successfully');
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to ensure cleanbi_usage table: ${error.message}`);
    return false;
  }
}

async function ensureMachineScannerTables(): Promise<boolean> {
  try {
    const check = await db.execute(sql`
      SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'machine_scans') as exists
    `);
    if (check.rows?.[0]?.exists) {
      console.log('✅ Equipment Vault tables exist');
      return true;
    }

    console.log('📦 Creating Equipment Vault tables...');
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS machine_scans (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR,
        brand VARCHAR(100),
        model VARCHAR(200),
        serial_number VARCHAR(200),
        year_manufactured INTEGER,
        capacity VARCHAR(50),
        machine_type VARCHAR(50),
        specs JSONB,
        gemini_response JSONB,
        image_url TEXT,
        matched_catalog_id INTEGER,
        scan_method VARCHAR(20) DEFAULT 'photo',
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS machine_scans_user_idx ON machine_scans(user_id);
      CREATE INDEX IF NOT EXISTS machine_scans_brand_idx ON machine_scans(brand);
      CREATE INDEX IF NOT EXISTS machine_scans_serial_idx ON machine_scans(serial_number);
    `);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS machine_specs_catalog (
        id SERIAL PRIMARY KEY,
        brand VARCHAR(100) NOT NULL,
        model VARCHAR(200) NOT NULL,
        series VARCHAR(100),
        machine_type VARCHAR(50) NOT NULL,
        capacity_lbs INTEGER,
        g_force INTEGER,
        cylinder_size VARCHAR(100),
        motor_hp VARCHAR(50),
        electrical_requirements VARCHAR(200),
        water_connections VARCHAR(200),
        dimensions VARCHAR(200),
        weight VARCHAR(100),
        warranty_years INTEGER,
        avg_lifespan_years INTEGER,
        avg_new_price INTEGER,
        avg_used_price INTEGER,
        common_issues TEXT[],
        features TEXT[],
        specs JSONB,
        error_code_prefix VARCHAR(20),
        serial_pattern VARCHAR(200),
        serial_pattern_description TEXT,
        image_url TEXT,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS machine_specs_brand_model_idx ON machine_specs_catalog(brand, model);
      CREATE INDEX IF NOT EXISTS machine_specs_brand_idx ON machine_specs_catalog(brand);
      CREATE INDEX IF NOT EXISTS machine_specs_type_idx ON machine_specs_catalog(machine_type);
    `);
    console.log('✅ Equipment Vault tables created');
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to ensure Equipment Vault tables: ${error.message}`);
    return false;
  }
}

/**
 * P4.4 — email_log table for Resend deliverability tracking. Inserted by
 * sendEmail on send, updated by the Resend webhook on delivered/bounced/
 * complained/opened. Created via raw SQL because drizzle-kit push is currently
 * blocked on an unrelated interactive column-rename prompt.
 */
async function ensureEmailLogTable(): Promise<boolean> {
  try {
    const check = await db.execute(sql`
      SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'email_log') as exists
    `);
    if ((check.rows[0] as any)?.exists) {
      console.log('✅ email_log table exists');
      return true;
    }
    console.log('📦 Creating email_log table...');
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS email_log (
        id SERIAL PRIMARY KEY,
        message_id VARCHAR(128) UNIQUE,
        to_address VARCHAR(320) NOT NULL,
        subject VARCHAR(500),
        source VARCHAR(64),
        status VARCHAR(32) DEFAULT 'sent' NOT NULL,
        error_message TEXT,
        last_event_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS email_log_status_idx ON email_log(status);
      CREATE INDEX IF NOT EXISTS email_log_source_idx ON email_log(source);
      CREATE INDEX IF NOT EXISTS email_log_created_idx ON email_log(created_at);
    `);
    console.log('✅ email_log table created');
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to ensure email_log table: ${error.message}`);
    return false;
  }
}

/**
 * Run all database migrations/checks
 * Called on server startup
 */
/**
 * Watchlist Digest — `property_score_history` for week-over-week deltas, and
 * `users.watchlist_digest_enabled` opt-out. Raw SQL because drizzle-kit push
 * is blocked on an unrelated rename prompt.
 */
async function ensureWatchlistTables(): Promise<boolean> {
  try {
    const check = await db.execute(sql`
      SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'property_score_history') as exists
    `);
    if (!(check.rows[0] as any)?.exists) {
      console.log('📦 Creating property_score_history table...');
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS property_score_history (
          id SERIAL PRIMARY KEY,
          property_id INTEGER NOT NULL,
          user_id TEXT NOT NULL,
          score INTEGER,
          grade TEXT,
          competitor_count INTEGER,
          captured_at TIMESTAMP DEFAULT NOW() NOT NULL
        );
        CREATE INDEX IF NOT EXISTS property_score_history_property_idx
          ON property_score_history(property_id, captured_at);
        CREATE INDEX IF NOT EXISTS property_score_history_user_idx
          ON property_score_history(user_id, captured_at);
      `);
      console.log('✅ property_score_history table created');
    } else {
      console.log('✅ property_score_history table exists');
    }

    // Opt-out column on users (defaults to TRUE — owners with saved properties
    // are the most engaged users; opting in by default lifts retention without
    // spam risk because every email has a one-click unsubscribe).
    await db.execute(sql`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS watchlist_digest_enabled BOOLEAN DEFAULT TRUE NOT NULL
    `);
    console.log('✅ users.watchlist_digest_enabled column ensured');
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to ensure watchlist tables: ${error.message}`);
    return false;
  }
}

/**
 * Homepage-click → Pro-upgrade attribution requires a reliable timestamp
 * for "user transitioned to a paid tier". Stamped by
 * updateUserSubscriptionState() ONLY on real tier transitions. Added via
 * raw SQL because drizzle-kit push is interactive in this environment.
 */
async function ensureSubscriptionUpdatedAtColumn(): Promise<boolean> {
  try {
    await db.execute(sql`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS subscription_updated_at TIMESTAMP
    `);
    console.log('✅ users.subscription_updated_at column ensured');
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to ensure users.subscription_updated_at: ${error.message}`);
    return false;
  }
}

/**
 * Concurrent webhook + reconcile-cron callers can race to insert the same
 * report_purchases row when fulfilling a Stripe Checkout Session. The shared
 * helper in server/fulfillment/report-purchase.ts uses
 * `ON CONFLICT (stripe_checkout_session_id) DO NOTHING RETURNING` to give the
 * loser a deterministic empty result, so it knows not to re-send the receipt.
 * That requires a non-partial unique index on the session-id column.
 * (Partial indexes can't satisfy ON CONFLICT (col) — Postgres requires the
 * target to match a non-partial constraint, or for the INSERT to repeat the
 * partial WHERE clause inline.) Postgres treats NULL values as distinct in a
 * regular unique index by default, so legacy admin/manual rows with NULL
 * session_id are not blocked. The Drizzle schema already declares `.unique()`
 * but historical prod DBs were created before that decoration existed —
 * backfill it idempotently here.
 */
async function ensureReportPurchasesSessionUnique(): Promise<boolean> {
  try {
    await db.execute(sql`
      CREATE UNIQUE INDEX IF NOT EXISTS report_purchases_stripe_session_unique
      ON report_purchases(stripe_checkout_session_id)
    `);
    console.log('✅ report_purchases.stripe_checkout_session_id unique index ensured');
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to ensure report_purchases unique index: ${error.message}`);
    return false;
  }
}

/**
 * Unified CLEANBI analyses view. Analyses are scattered across 5 tables
 * (cleanbi_usage, cleanbi_analysis_cache, cleanbi_outcomes, cleanbi_reports,
 * cleanbi_public_shares). Admin/profile widgets that read just one table
 * (e.g. cleanbi_reports = 0 rows) look like data loss. This view UNIONs the
 * canonical sources so a single SELECT shows every analysis ever performed.
 *
 * Sources unioned:
 *  - cleanbi_usage     — every CLEANBI hit (most authoritative for "ran it")
 *  - cleanbi_outcomes  — analyses with score/grade reported back
 *  - cleanbi_reports   — full PDF reports (paid)
 *
 * Idempotent: CREATE OR REPLACE VIEW. Safe to re-run on every boot.
 */
async function ensureCleanbiAnalysesView(): Promise<boolean> {
  try {
    await db.execute(sql`
      CREATE OR REPLACE VIEW cleanbi_all_analyses AS
        SELECT
          'usage:'    || u.id::text                         AS id,
          u.user_id                                          AS user_id,
          NULL::text                                         AS email,
          u.address_scored                                   AS address,
          NULL::integer                                      AS score,
          NULL::text                                         AS grade,
          u.report_type                                      AS report_type,
          'usage'::text                                      AS source,
          NULL::text                                         AS pdf_url,
          NULL::text                                         AS status,
          COALESCE(u.created_at, u."timestamp")              AS created_at
        FROM cleanbi_usage u
        UNION ALL
        SELECT
          'outcome:'  || o.id::text                          AS id,
          o.user_id                                          AS user_id,
          o.email                                            AS email,
          o.address                                          AS address,
          o.score                                            AS score,
          o.grade                                            AS grade,
          NULL::text                                         AS report_type,
          'outcome'::text                                    AS source,
          NULL::text                                         AS pdf_url,
          o.status                                           AS status,
          o.created_at                                       AS created_at
        FROM cleanbi_outcomes o
        UNION ALL
        SELECT
          'report:'   || r.id::text                          AS id,
          r.user_id                                          AS user_id,
          NULL::text                                         AS email,
          r.address                                          AS address,
          r.cleanbi_score                                    AS score,
          r.cleanbi_grade                                    AS grade,
          r.report_type                                      AS report_type,
          'report'::text                                     AS source,
          r.pdf_url                                          AS pdf_url,
          r.status                                           AS status,
          r.created_at                                       AS created_at
        FROM cleanbi_reports r;
    `);
    console.log('✅ cleanbi_all_analyses view ensured');
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to create cleanbi_all_analyses view: ${error.message}`);
    return false;
  }
}

/**
 * Cart Abandonment Recoveries — Stripe checkout.session.expired recovery
 * pipeline. Raw SQL because drizzle-kit push is blocked on an unrelated
 * rename prompt in non-TTY contexts. Idempotent.
 */
async function ensureCartAbandonmentRecoveriesTable(): Promise<boolean> {
  try {
    const check = await db.execute(sql`
      SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'cart_abandonment_recoveries') as exists
    `);
    if ((check.rows[0] as any)?.exists) {
      console.log('✅ cart_abandonment_recoveries table exists');
      return true;
    }
    console.log('📦 Creating cart_abandonment_recoveries table...');
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS cart_abandonment_recoveries (
        id SERIAL PRIMARY KEY,
        stripe_session_id VARCHAR(255) NOT NULL UNIQUE,
        recovery_token VARCHAR(64) NOT NULL UNIQUE,
        email VARCHAR(320) NOT NULL,
        product_key VARCHAR(64) NOT NULL,
        price_cents INTEGER NOT NULL,
        metadata_snapshot JSONB,
        status VARCHAR(32) NOT NULL DEFAULT 'queued',
        suppression_reason VARCHAR(64),
        email_message_id VARCHAR(128),
        recovery_clicked_at TIMESTAMP,
        recovered_purchase_session_id VARCHAR(255),
        error_message TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        sent_at TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS car_status_idx ON cart_abandonment_recoveries(status);
      CREATE INDEX IF NOT EXISTS car_email_idx ON cart_abandonment_recoveries(email);
      CREATE INDEX IF NOT EXISTS car_created_idx ON cart_abandonment_recoveries(created_at);
    `);
    console.log('✅ cart_abandonment_recoveries table created');
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to ensure cart_abandonment_recoveries table: ${error.message}`);
    return false;
  }
}

/**
 * Idempotency guard for api-credit clawbacks written by
 * server/lib/revoke-one-time-purchase.ts on refund/dispute. Each clawback row
 * carries metadata.clawbackOf = the original grant transaction id. Without a
 * DB-level unique constraint, two concurrent webhook deliveries (Stripe can
 * redeliver charge.refunded) could both pass the app-level pre-check and
 * insert duplicate clawback rows, double-debiting the user's balance.
 *
 * Partial unique expression index ensures one clawback per original grant.
 * The insert path catches the resulting unique-violation as a no-op.
 */
async function ensureCreditTransactionsClawbackUnique(): Promise<boolean> {
  try {
    await db.execute(sql`
      CREATE UNIQUE INDEX IF NOT EXISTS credit_transactions_clawback_unique
      ON credit_transactions ((metadata->>'clawbackOf'))
      WHERE type = 'clawback' AND metadata->>'clawbackOf' IS NOT NULL
    `);
    console.log('✅ credit_transactions clawback unique index ensured');
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to ensure credit_transactions clawback index: ${error.message}`);
    return false;
  }
}

export async function runDatabaseMigrations(): Promise<void> {
  console.log('🔄 Running database migrations...');
  
  try {
    await ensureCleanbiUsageTable();
    await ensureMachineScannerTables();
    await ensureEmailLogTable();
    await ensureWatchlistTables();
    await ensureSubscriptionUpdatedAtColumn();
    await ensureReportPurchasesSessionUnique();
    await ensureCleanbiAnalysesView();
    await ensureCartAbandonmentRecoveriesTable();
    await ensureCreditTransactionsClawbackUnique();
    
    console.log('✅ Database migrations complete');
  } catch (error: any) {
    console.error(`❌ Database migration failed: ${error.message}`);
    // Don't throw - allow server to start even if migrations fail
    // Individual features will handle missing tables gracefully
  }
}

/**
 * Health check for critical tables
 */
export async function checkDatabaseHealth(): Promise<{
  healthy: boolean;
  tables: Record<string, boolean>;
  errors: string[];
}> {
  const tables: Record<string, boolean> = {};
  const errors: string[] = [];
  
  try {
    // Check users table (critical)
    const usersCheck = await db.execute(sql`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'users');`);
    tables.users = (usersCheck.rows[0] as any)?.exists ?? false;
    
    // Check cleanbiUsage table
    const cleanbiCheck = await db.execute(sql`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'cleanbi_usage');`);
    tables.cleanbi_usage = (cleanbiCheck.rows[0] as any)?.exists ?? false;
    
    // Check cleanbiScores table
    const scoresCheck = await db.execute(sql`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'cleanbi_scores');`);
    tables.cleanbi_scores = (scoresCheck.rows[0] as any)?.exists ?? false;
    
    const allHealthy = Object.values(tables).every(exists => exists);
    
    if (!allHealthy) {
      errors.push('Some critical tables are missing');
    }
    
    return {
      healthy: allHealthy,
      tables,
      errors
    };
  } catch (error: any) {
    return {
      healthy: false,
      tables,
      errors: [error.message]
    };
  }
}
