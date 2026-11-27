/**
 * Cart Abandonment Queue
 * ----------------------
 * BullMQ-backed delayed-email loop for Stripe Checkout sessions that the user
 * starts but doesn't complete.
 *
 * Strategy (per product decision):
 *   1) Schedule TWO delayed jobs at the moment a Checkout Session is created:
 *        - `1h`  → primary "did your browser crash?" recovery email
 *        - `24h` → backstop in case the webhook miss happens
 *   2) On `checkout.session.completed`, cancel both jobs so a fast finisher
 *      isn't nagged.
 *   3) When a job runs, the worker re-checks the live Stripe Session — if it
 *      has been paid (or expired and already handled), the worker exits
 *      without sending. This protects against any race between the webhook
 *      cancellation and the job being picked up.
 *
 * Graceful fallback: if REDIS_URL is not set, schedule/cancel/start are
 * no-ops, so dev environments without Redis stay functional.
 */
import { Queue, Worker, JobsOptions, type Job } from "bullmq";
import IORedis, { type Redis } from "ioredis";
import Stripe from "stripe";
import { sendCartAbandonmentEmail } from "../email/cart-abandonment";
import { processRecoveryJob } from "../lib/cart-abandonment-recovery";
import { isRedisQuotaBlocked } from "../redis-connection";

export const CART_ABANDONMENT_QUEUE = "cart-abandonment";
type Stage = "1h" | "24h";
// "recovery" stage is fired by the `checkout.session.expired` webhook —
// ~10 min delay then we send a single recovery email via the wrapEmail
// shell. The DB row at cart_abandonment_recoveries is the source of truth
// for what to send, so the job payload only needs the session id.
const RECOVERY_DELAY_MS = 10 * 60 * 1000;

const STAGE_DELAY_MS: Record<Stage, number> = {
  "1h": 60 * 60 * 1000,
  "24h": 24 * 60 * 60 * 1000,
};

export interface CartAbandonmentJobData {
  stripeSessionId: string;
  // "scheduled" → existing 1h/24h flow (full payload required)
  // "recovery"  → expired-session recovery (DB row holds the rest)
  mode?: "scheduled" | "recovery";
  email?: string;
  productName?: string;
  priceLabel?: string;
  checkoutUrl?: string;
  stage?: Stage;
}

let queue: Queue<CartAbandonmentJobData> | null = null;
let worker: Worker<CartAbandonmentJobData> | null = null;
let connection: Redis | null = null;
let stripeClient: Stripe | null = null;

function getStripe(): Stripe | null {
  if (stripeClient) return stripeClient;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  stripeClient = new Stripe(key, { apiVersion: "2024-11-20.acacia" as any });
  return stripeClient;
}

// Becomes true the first time Upstash returns "max requests limit exceeded".
// We then refuse to hand out connections for the rest of the process so
// idle BullMQ pollers don't burn requests against an empty budget.
let quotaBlocked = false;

function getConnection(): Redis | null {
  if (connection) return connection;
  const url = process.env.REDIS_URL;
  if (!url) return null;
  if (process.env.DISABLE_REDIS === '1' || process.env.DISABLE_REDIS === 'true') return null;
  if (quotaBlocked) return null;
  // Single choke point — every caller (worker boot, webhook handlers,
  // schedulers like scheduleCartAbandonment/cancelCartAbandonment/
  // enqueueRecoveryJob) flows through here, so checking the global guard
  // once here guarantees no consumer opens an ioredis socket against an
  // already-exhausted Upstash budget.
  if (isRedisQuotaBlocked()) {
    quotaBlocked = true;
    return null;
  }
  connection = new IORedis(url, {
    maxRetriesPerRequest: null, // required by BullMQ
    enableReadyCheck: false,
  });
  let quotaWarned = false;
  connection.on("error", (err) => {
    const msg = err?.message || String(err);
    if (/max requests limit exceeded/i.test(msg)) {
      if (!quotaWarned) {
        quotaWarned = true;
        console.warn("[cart-abandon-queue] Upstash quota exhausted — disabling queue for the rest of this process. Cart-abandonment emails are paused until the cap resets.");
      }
      quotaBlocked = true;
      // Snapshot refs, null them immediately so concurrent callers see a
      // dead queue, then await teardown in a fire-and-forget IIFE so we
      // don't block the event loop AND we actually catch async rejections.
      const conn = connection;
      const w = worker;
      const q = queue;
      connection = null;
      worker = null;
      queue = null;
      void (async () => {
        try { await w?.close(); } catch {}
        try { await q?.close(); } catch {}
        try { conn?.disconnect(); } catch {}
      })();
      return;
    }
    console.error("[cart-abandon-queue] redis error:", msg);
  });
  return connection;
}

function getQueue(): Queue<CartAbandonmentJobData> | null {
  if (queue) return queue;
  const conn = getConnection();
  if (!conn) return null;
  queue = new Queue<CartAbandonmentJobData>(CART_ABANDONMENT_QUEUE, {
    connection: conn,
    defaultJobOptions: {
      removeOnComplete: { count: 1000, age: 60 * 60 * 24 * 7 }, // keep 7d
      removeOnFail: { count: 1000, age: 60 * 60 * 24 * 30 },
      attempts: 3,
      backoff: { type: "exponential", delay: 30_000 },
    },
  });
  return queue;
}

function jobIdFor(sessionId: string, stage: Stage): string {
  return `abandon:${sessionId}:${stage}`;
}

function recoveryJobIdFor(sessionId: string): string {
  return `recovery:${sessionId}`;
}

/**
 * Enqueue a "recovery" job for a Stripe Checkout Session that EXPIRED.
 * Caller (the webhook handler) must have already persisted a row via
 * `recordExpiredCheckout` so the worker has something to read. Idempotent
 * via BullMQ jobId — a Stripe webhook replay produces zero extra work.
 *
 * Never throws — webhook ack must not depend on Redis.
 */
export async function enqueueRecoveryJob(stripeSessionId: string): Promise<void> {
  try {
    const q = getQueue();
    if (!q) {
      console.log(
        `[cart-recovery] REDIS_URL not set — recovery for ${stripeSessionId} will not be sent`,
      );
      return;
    }
    await q.add(
      "recovery",
      { stripeSessionId, mode: "recovery" },
      {
        delay: RECOVERY_DELAY_MS,
        jobId: recoveryJobIdFor(stripeSessionId),
      },
    );
    console.log(
      `[cart-recovery] Enqueued recovery for ${stripeSessionId} (delay ${RECOVERY_DELAY_MS / 60000}m)`,
    );
  } catch (err: any) {
    console.error(
      "[cart-recovery] enqueue failed (non-blocking):",
      err?.message || err,
    );
  }
}

/**
 * Schedule the 1h + 24h cart-abandonment emails for a freshly-created Stripe
 * Checkout Session. Idempotent — calling twice with the same sessionId is a
 * no-op (BullMQ dedupes by jobId).
 *
 * Safe to call from request handlers — never throws, never blocks.
 */
export async function scheduleCartAbandonment(
  data: Omit<CartAbandonmentJobData, "stage">,
): Promise<void> {
  try {
    const q = getQueue();
    if (!q) return;
    if (!data.email || !data.checkoutUrl || !data.stripeSessionId) return;

    const stages: Stage[] = ["1h", "24h"];
    await Promise.all(
      stages.map((stage) => {
        const opts: JobsOptions = {
          delay: STAGE_DELAY_MS[stage],
          jobId: jobIdFor(data.stripeSessionId, stage),
        };
        return q.add(stage, { ...data, stage }, opts);
      }),
    );
    console.log(
      `[cart-abandon] Scheduled 1h+24h for ${data.stripeSessionId} → ${data.email} (${data.productName})`,
    );
  } catch (err: any) {
    // Never block checkout on a queue hiccup.
    console.error(
      `[cart-abandon] schedule failed (non-blocking):`,
      err?.message || err,
    );
  }
}

/**
 * Cancel any pending cart-abandonment jobs for a session — call from the
 * `checkout.session.completed` webhook so fast finishers aren't nagged.
 */
export async function cancelCartAbandonment(
  stripeSessionId: string,
): Promise<void> {
  try {
    const q = getQueue();
    if (!q) return;
    const stages: Stage[] = ["1h", "24h"];
    await Promise.all(
      stages.map(async (stage) => {
        const job = await q.getJob(jobIdFor(stripeSessionId, stage));
        if (job) await job.remove();
      }),
    );
  } catch (err: any) {
    console.error(
      `[cart-abandon] cancel failed (non-blocking):`,
      err?.message || err,
    );
  }
}

/**
 * Live-check Stripe to confirm the session truly is unpaid before we send.
 * Returns true if we should send the abandonment email.
 */
async function shouldStillSend(stripeSessionId: string): Promise<boolean> {
  const stripe = getStripe();
  // Fail-CLOSED when we can't verify — better to skip a recovery email than
  // to nag a user who already paid (or to send a dead "Resume" link).
  if (!stripe) {
    console.warn(
      `[cart-abandon] STRIPE_SECRET_KEY missing — skipping ${stripeSessionId} (fail-closed)`,
    );
    return false;
  }
  try {
    const s = await stripe.checkout.sessions.retrieve(stripeSessionId);
    if (s.payment_status === "paid" || s.payment_status === "no_payment_required") {
      return false;
    }
    if (s.status === "complete") return false;
    // Expired sessions have a dead checkout URL — sending "Resume Checkout"
    // would land the user on Stripe's "session expired" page. The legacy
    // expired-webhook handler already covers this with a fresh recovery
    // link, so this worker just exits.
    if (s.status === "expired") return false;
    return true;
  } catch (err: any) {
    console.error(
      `[cart-abandon] Stripe lookup failed for ${stripeSessionId}:`,
      err?.message || err,
    );
    return false; // fail-closed on Stripe lookup error to avoid spam
  }
}

async function processJob(job: Job<CartAbandonmentJobData>): Promise<void> {
  const { stripeSessionId, mode } = job.data;

  // Recovery jobs (expired-session flow) skip the live Stripe re-check —
  // the row already proves the session expired, and the helper performs
  // its own idempotent suppression + send. The helper throws on Resend
  // errors so BullMQ retries with backoff.
  if (mode === "recovery") {
    await processRecoveryJob(stripeSessionId, {
      attemptsMade: job.attemptsMade ?? 0,
      maxAttempts: job.opts.attempts ?? 3,
    });
    return;
  }

  // Default: scheduled 1h/24h nudge — must re-check Stripe in case the
  // user finished checkout between schedule and run.
  const { email, productName, priceLabel, checkoutUrl, stage } = job.data;
  if (!email || !productName || !checkoutUrl || !stage) {
    console.warn(`[cart-abandon] Malformed scheduled job ${job.id} — skipping`);
    return;
  }

  if (!(await shouldStillSend(stripeSessionId))) {
    console.log(
      `[cart-abandon] Skip ${stage} for ${stripeSessionId} → already paid/complete`,
    );
    return;
  }

  await sendCartAbandonmentEmail({
    to: email,
    productName,
    priceLabel,
    checkoutUrl,
    source: `cart_abandonment_${stage}`,
  });
}

/**
 * Boot the worker. Call once from server/index.ts AFTER Redis init.
 * No-op if REDIS_URL isn't configured.
 */
export async function startCartAbandonmentWorker(): Promise<void> {
  if (worker) return;
  if (process.env.DISABLE_REDIS === '1' || process.env.DISABLE_REDIS === 'true') {
    console.log("[cart-abandon] DISABLE_REDIS=1 — worker disabled");
    return;
  }
  if (quotaBlocked) {
    console.log("[cart-abandon] Upstash quota already exhausted — worker disabled");
    return;
  }
  // The global quota guard is also consulted inside getConnection(), but
  // we check here too so the log line is explicit (worker disabled vs.
  // generic "no connection").
  if (isRedisQuotaBlocked()) {
    quotaBlocked = true;
    console.log("[cart-abandon] Global Redis quota guard tripped — worker disabled (cart-abandonment emails paused until cap resets).");
    return;
  }
  const conn = getConnection();
  if (!conn) {
    console.log(
      "[cart-abandon] REDIS_URL not set — cart-abandonment worker disabled",
    );
    return;
  }
  // Tuned to fit inside Upstash free quota (500K cmds/day).
  // Cart-abandonment runs ~dozens of jobs/day, so we don't need 5 parallel
  // pollers — each one issues its own moveToActive evalsha loop. Concurrency
  // 1 + a 30s drainDelay (idle BRPOPLPUSH wait) + a 60s stalled-check cuts
  // idle Redis traffic from ~13 cmds/sec to <1 cmd/sec.
  // Long-term plan: migrate this queue to a Postgres-backed delayed-jobs
  // table so we stop renting Redis cycles for a workload that doesn't need
  // sub-second latency.
  worker = new Worker<CartAbandonmentJobData>(
    CART_ABANDONMENT_QUEUE,
    processJob,
    {
      connection: conn,
      concurrency: 1,
      drainDelay: 30,
      stalledInterval: 60_000,
      maxStalledCount: 1,
    },
  );
  worker.on("failed", (job, err) => {
    console.error(
      `[cart-abandon] job ${job?.id} failed (will retry):`,
      err?.message || err,
    );
  });
  worker.on("completed", (job) => {
    console.log(`[cart-abandon] job ${job.id} completed`);
  });
  // Circuit breaker: when Upstash returns "max requests limit exceeded",
  // pause the worker for 1 hour so we stop spamming the log with one
  // ReplyError per poll. Upstash's daily counter resets at 00:00 UTC, so
  // a 1h pause + auto-resume will recover on its own.
  let circuitOpenUntil = 0;
  worker.on("error", async (err: any) => {
    const msg = String(err?.message || err);
    if (msg.includes("max requests limit exceeded")) {
      const now = Date.now();
      if (now < circuitOpenUntil) return;
      circuitOpenUntil = now + 60 * 60 * 1000;
      console.warn(
        "[cart-abandon] Upstash quota exceeded — pausing worker for 1h (auto-resumes after Upstash daily reset at 00:00 UTC)",
      );
      try {
        await worker?.pause();
      } catch {}
      setTimeout(() => {
        try {
          worker?.resume();
          circuitOpenUntil = 0;
          console.log("[cart-abandon] Worker auto-resumed after quota cooldown");
        } catch {}
      }, 60 * 60 * 1000).unref();
      return;
    }
    console.error("[cart-abandon] worker error:", msg);
  });
  console.log("[cart-abandon] Worker started (concurrency=1, drainDelay=30s)");
}

/**
 * Lightweight health snapshot for the admin red-dot indicator.
 * Returns failed/stalled job counts plus a `healthy` flag. Never throws —
 * a queue that can't be reached returns `available: false` so the caller
 * can decide whether "no Redis" is itself a problem.
 */
export async function getQueueHealth(): Promise<{
  available: boolean;
  failed: number;
  delayed: number;
  active: number;
  waiting: number;
  healthy: boolean;
}> {
  try {
    const q = getQueue();
    if (!q) {
      return { available: false, failed: 0, delayed: 0, active: 0, waiting: 0, healthy: true };
    }
    const counts = await q.getJobCounts("failed", "delayed", "active", "waiting");
    const failed = Number(counts.failed || 0);
    return {
      available: true,
      failed,
      delayed: Number(counts.delayed || 0),
      active: Number(counts.active || 0),
      waiting: Number(counts.waiting || 0),
      healthy: failed === 0,
    };
  } catch (err: any) {
    console.error("[cart-abandon] health check failed:", err?.message || err);
    return { available: false, failed: 0, delayed: 0, active: 0, waiting: 0, healthy: true };
  }
}

export async function stopCartAbandonmentWorker(): Promise<void> {
  try {
    if (worker) await worker.close();
    if (queue) await queue.close();
    if (connection) await connection.quit();
  } catch (err: any) {
    console.error("[cart-abandon] shutdown error:", err?.message || err);
  } finally {
    worker = null;
    queue = null;
    connection = null;
  }
}
