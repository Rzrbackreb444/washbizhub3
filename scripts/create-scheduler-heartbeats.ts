import { db } from "../server/db";
import { sql } from "drizzle-orm";
(async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS scheduler_heartbeats (
      name VARCHAR(64) PRIMARY KEY,
      last_run_at TIMESTAMP NOT NULL DEFAULT NOW(),
      last_success_at TIMESTAMP,
      last_error TEXT,
      run_count INTEGER NOT NULL DEFAULT 0,
      error_count INTEGER NOT NULL DEFAULT 0
    )
  `);
  const r = await db.execute(sql`SELECT to_regclass('scheduler_heartbeats')::text AS t`);
  console.log("scheduler_heartbeats:", JSON.stringify(r.rows));
  process.exit(0);
})().catch(e => { console.error("ERR:", e.message); process.exit(1); });
