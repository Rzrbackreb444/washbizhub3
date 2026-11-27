// ============================================================================
// SCHEDULER HEARTBEAT — independent liveness signal for setInterval crons.
// Each scheduler writes one row per tick (success OR failure) so the queue-
// health endpoint can detect a stalled timer regardless of business volume.
//
// Usage:
//   import { wrapScheduler } from "./lib/scheduler-heartbeat";
//   setInterval(wrapScheduler("stripe_reconcile", runStripeReconcile), MS);
//
// Or manually:
//   await recordHeartbeat("name", { success: true });
// ============================================================================
import { sql } from "drizzle-orm";
import { db } from "../db";
import { schedulerHeartbeats } from "@shared/schema";

export async function recordHeartbeat(
  name: string,
  opts: { success: boolean; error?: string } = { success: true },
): Promise<void> {
  try {
    const now = new Date();
    await db
      .insert(schedulerHeartbeats)
      .values({
        name,
        lastRunAt: now,
        lastSuccessAt: opts.success ? now : null,
        lastError: opts.error ?? null,
        runCount: 1,
        errorCount: opts.success ? 0 : 1,
      })
      .onConflictDoUpdate({
        target: schedulerHeartbeats.name,
        set: {
          lastRunAt: now,
          lastSuccessAt: opts.success ? now : sql`${schedulerHeartbeats.lastSuccessAt}`,
          lastError: opts.success ? null : (opts.error ?? "unknown"),
          runCount: sql`${schedulerHeartbeats.runCount} + 1`,
          errorCount: opts.success
            ? sql`${schedulerHeartbeats.errorCount}`
            : sql`${schedulerHeartbeats.errorCount} + 1`,
        },
      });
  } catch (err) {
    // Heartbeat write itself failed — log but don't crash the scheduler.
    console.error(`[heartbeat:${name}] write failed:`, (err as Error)?.message);
  }
}

// Wrap an async scheduler callback so each invocation records a heartbeat
// (success or error) without changing the callback's own error handling.
export function wrapScheduler<T>(name: string, fn: () => Promise<T>): () => Promise<void> {
  return async () => {
    try {
      await fn();
      await recordHeartbeat(name, { success: true });
    } catch (err) {
      await recordHeartbeat(name, { success: false, error: (err as Error)?.message ?? String(err) });
      throw err; // preserve original error semantics for the caller's .catch()
    }
  };
}
