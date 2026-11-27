import { db } from "../db";
import { sql } from "drizzle-orm";

function rows<T = any>(r: any): T[] {
  return (r?.rows ?? r ?? []) as T[];
}

let tableEnsured = false;
async function ensureTable() {
  if (tableEnsured) return;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS sent_lifecycle_emails (
      id SERIAL PRIMARY KEY,
      kind VARCHAR(64) NOT NULL,
      key TEXT NOT NULL,
      sent_at TIMESTAMP NOT NULL DEFAULT NOW(),
      UNIQUE(kind, key)
    )
  `);
  tableEnsured = true;
}

export async function alreadySent(kind: string, key: string): Promise<boolean> {
  await ensureTable();
  const r = rows<any>(await db.execute(sql`
    SELECT 1 FROM sent_lifecycle_emails WHERE kind = ${kind} AND key = ${key} LIMIT 1
  `));
  return r.length > 0;
}

export async function markSent(kind: string, key: string): Promise<void> {
  await ensureTable();
  await db.execute(sql`
    INSERT INTO sent_lifecycle_emails (kind, key) VALUES (${kind}, ${key})
    ON CONFLICT (kind, key) DO NOTHING
  `);
}

/**
 * Atomic one-shot claim. Returns true iff this call inserted the row
 * (i.e. won the race). Use when the dedupe slot itself is the gate for an
 * irreversible side effect (e.g. mutating Stripe), so callers can release
 * the claim on downstream failure via `releaseClaim`.
 */
export async function claimOnce(kind: string, key: string): Promise<boolean> {
  await ensureTable();
  const r: any = await db.execute(sql`
    INSERT INTO sent_lifecycle_emails (kind, key) VALUES (${kind}, ${key})
    ON CONFLICT (kind, key) DO NOTHING
    RETURNING id
  `);
  return (((r?.rows ?? r) as any[]) || []).length > 0;
}

export async function releaseClaim(kind: string, key: string): Promise<void> {
  await db.execute(sql`
    DELETE FROM sent_lifecycle_emails WHERE kind = ${kind} AND key = ${key}
  `);
}
