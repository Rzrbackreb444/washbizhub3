// ================================================================
// UPSTASH REDIS QUOTA CHECKER
// ================================================================
//
// Tracks Upstash Redis monthly request usage and alerts OPS before
// the monthly cap is exhausted.
//
// HOW THE METRIC WORKS
// --------------------
// Upstash bills on REST API requests. The Redis INFO field
// `total_commands_processed` is the best proxy available through the
// public REST API — it counts every Redis command the server handles,
// which maps 1-to-1 with REST requests for non-pipeline workloads and
// is the figure Upstash uses for free-tier caps.
//
// The counter is cumulative since the last Redis server restart (it
// resets on server restart, NOT on billing-month boundaries). To give
// a meaningful monthly figure we maintain a durable state record in
// `platform_settings`:
//
//   State per billing month
//   ─────────────────────
//   month           "YYYY-MM"
//   baselineTotal   total_commands_processed at the start of the
//                   current counter epoch
//   accumulatedUsage  sum of usage from all COMPLETED epochs within
//                   this billing month (so Redis restarts are not lost)
//   lastObservedTotal  the most recent total seen (used to detect
//                   counter rollbacks)
//   isPartialMonth  true when the first check occurred mid-month, so
//                   pre-existing usage is unknown and the percentage
//                   is a lower bound
//
//   monthlyUsage = accumulatedUsage + (currentTotal − baselineTotal)
//
// On counter rollback (currentTotal < lastObservedTotal):
//   epochUsage = lastObservedTotal − baselineTotal
//   accumulatedUsage += epochUsage
//   baselineTotal = currentTotal  (start new epoch)
//
// RECIPIENT PRIORITY
// ------------------
//   OPS_ALERT_EMAIL  →  ADMIN_ALERT_EMAIL  →  info@washbizhub.com
//
// ENVIRONMENT VARIABLES
// ---------------------
//   UPSTASH_REDIS_REST_URL    — database HTTP REST endpoint
//   UPSTASH_REDIS_REST_TOKEN  — Bearer token for the REST API
//   UPSTASH_MONTHLY_LIMIT     — monthly request cap for your plan
//                               (default 10 000 — Upstash free tier)
//   OPS_ALERT_EMAIL           — primary OPS alert recipient
//   ADMIN_ALERT_EMAIL         — fallback alert recipient
// ================================================================

import { db } from '../db';
import { platformSettings } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { isRedisQuotaBlocked } from '../redis-connection';
import { sendEmail } from '../resend-client';

// ----------------------------------------------------------------
// Config
// ----------------------------------------------------------------

const REST_URL   = process.env.UPSTASH_REDIS_REST_URL;
const REST_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

/** Monthly request cap. Set UPSTASH_MONTHLY_LIMIT to match your plan. */
export const MONTHLY_LIMIT = Number(process.env.UPSTASH_MONTHLY_LIMIT) || 10_000;

const ALERT_THRESHOLD = 0.80; // 80 %

const OPS_EMAIL =
  process.env.OPS_ALERT_EMAIL ||
  process.env.ADMIN_ALERT_EMAIL ||
  'info@washbizhub.com';

const BASELINE_KEY = 'redis_quota_monthly_baseline_v2';

// ----------------------------------------------------------------
// Types
// ----------------------------------------------------------------

export interface UpstashQuotaInfo {
  /** True when quota-exhaustion has been detected. */
  quotaBlocked: boolean;
  /** Whether the Upstash REST API was reachable. */
  reachable: boolean;
  /** Raw cumulative counter from Redis INFO (epoch-scoped, resets on restart). */
  totalCommandsProcessed: number | null;
  /**
   * Estimated requests used in the current billing month.
   * Accumulates across Redis server restarts via the DB state record.
   * When isPartialMonth is true this is a lower bound (pre-tracking usage
   * is unknown).
   */
  monthlyUsage: number | null;
  /** Configured monthly cap (UPSTASH_MONTHLY_LIMIT). */
  monthlyLimit: number;
  /** monthlyUsage / monthlyLimit (0–1+). Null when monthlyUsage is null. */
  percentUsed: number | null;
  /** True when percentUsed ≥ 80 %. */
  aboveThreshold: boolean;
  /** Billing month covered, "YYYY-MM". */
  billingMonth: string;
  /**
   * True when the first tracking check happened mid-month, so
   * monthlyUsage is a lower bound (pre-existing usage was not captured).
   */
  isPartialMonth: boolean;
  /** Memory usage string from Redis INFO ("1.23M"). */
  usedMemoryHuman: string | null;
  /** Connected clients at check time. */
  connectedClients: number | null;
  /** Redis server uptime in seconds. */
  uptimeSeconds: number | null;
  /** Error message, if any. */
  error: string | null;
  /** ISO timestamp of this check. */
  checkedAt: string;
}

// ----------------------------------------------------------------
// DB state record
// ----------------------------------------------------------------

interface BaselineState {
  month: string;
  /** total_commands_processed at the start of the current epoch. */
  baselineTotal: number;
  /** Commands accumulated from all completed epochs this billing month. */
  accumulatedUsage: number;
  /** Most recent total seen — used to detect counter rollbacks. */
  lastObservedTotal: number;
  /** True when tracking started mid-month. */
  isPartialMonth: boolean;
  updatedAt: string;
}

async function loadState(): Promise<BaselineState | null> {
  try {
    const rows = await db
      .select({ value: platformSettings.value })
      .from(platformSettings)
      .where(eq(platformSettings.key, BASELINE_KEY))
      .limit(1);
    if (!rows.length) return null;
    const v = rows[0].value as BaselineState;
    if (
      typeof v.month !== 'string' ||
      typeof v.baselineTotal !== 'number' ||
      typeof v.accumulatedUsage !== 'number' ||
      typeof v.lastObservedTotal !== 'number'
    ) return null;
    return v;
  } catch (err: any) {
    console.error('[REDIS QUOTA] loadState failed (non-fatal):', err?.message || err);
    return null;
  }
}

async function saveState(state: BaselineState): Promise<void> {
  try {
    await db
      .insert(platformSettings)
      .values({
        key: BASELINE_KEY,
        value: state as any,
        category: 'monitoring',
        dataType: 'json',
        label: 'Redis quota monthly tracking state',
        description:
          'Auto-managed by the Redis quota monitor. Stores per-epoch baselines ' +
          'and accumulated usage so monthly totals survive Redis server restarts.',
        isPublic: false,
      })
      .onConflictDoUpdate({
        target: platformSettings.key,
        set: { value: state as any, updatedAt: new Date() },
      });
  } catch (err: any) {
    console.error('[REDIS QUOTA] saveState failed (non-fatal):', err?.message || err);
  }
}

// ----------------------------------------------------------------
// REST API helpers
// ----------------------------------------------------------------

/** Parse the Redis INFO string into a key:value map. */
export function parseRedisInfo(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const colon = line.indexOf(':');
    if (colon > 0) {
      out[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
    }
  }
  return out;
}

/** Fetch Redis INFO via the Upstash HTTP REST API. */
async function fetchUpstashInfo(): Promise<Record<string, string>> {
  const url = `${REST_URL!.replace(/\/$/, '')}/info`;
  const resp = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${REST_TOKEN}` },
    signal: AbortSignal.timeout(8_000),
  });
  const body: { result?: string; error?: string } = await resp.json();
  if (body.error) throw new Error(body.error);
  return parseRedisInfo(body.result ?? '');
}

// ----------------------------------------------------------------
// Billing month
// ----------------------------------------------------------------

export function currentBillingMonth(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

// ----------------------------------------------------------------
// Monthly usage calculation (exported for unit testing)
// ----------------------------------------------------------------

export interface MonthlyUsageResult {
  monthlyUsage: number;
  isPartialMonth: boolean;
  /**
   * The updated state to persist after this calculation.
   * Save this back to the DB via saveState().
   */
  newState: BaselineState;
}

/**
 * Pure function — compute monthly usage given the current counter value
 * and the previously stored state. Returns updated state ready to persist.
 *
 * Rules:
 *  - No stored state or new billing month → start fresh (isPartialMonth=true,
 *    usage=0, new epoch started at currentTotal).
 *  - Counter increased normally → usage = accumulated + (current − epochBaseline).
 *  - Counter went backwards (Redis restart) → capture completed epoch usage,
 *    start new epoch at currentTotal; accumulated usage is preserved.
 */
export function computeMonthlyUsage(
  currentTotal: number,
  stored: BaselineState | null,
  billingMonth: string,
): MonthlyUsageResult {
  const now = new Date().toISOString();

  // ── New month or first run ────────────────────────────────────────────────
  if (!stored || stored.month !== billingMonth) {
    const newState: BaselineState = {
      month: billingMonth,
      baselineTotal: currentTotal,
      accumulatedUsage: 0,
      lastObservedTotal: currentTotal,
      isPartialMonth: true,
      updatedAt: now,
    };
    return { monthlyUsage: 0, isPartialMonth: true, newState };
  }

  // ── Normal counter increase ───────────────────────────────────────────────
  if (currentTotal >= stored.lastObservedTotal) {
    const monthlyUsage = stored.accumulatedUsage + (currentTotal - stored.baselineTotal);
    const newState: BaselineState = {
      ...stored,
      lastObservedTotal: currentTotal,
      updatedAt: now,
    };
    return { monthlyUsage, isPartialMonth: stored.isPartialMonth, newState };
  }

  // ── Counter rollback (Redis server restarted) ─────────────────────────────
  // Capture commands from the just-completed epoch before it's gone.
  const epochUsage = stored.lastObservedTotal - stored.baselineTotal;
  const newAccumulated = stored.accumulatedUsage + epochUsage;
  const newState: BaselineState = {
    month: billingMonth,
    baselineTotal: currentTotal,      // new epoch starts here
    accumulatedUsage: newAccumulated, // preserve all prior epoch usage
    lastObservedTotal: currentTotal,
    isPartialMonth: stored.isPartialMonth,
    updatedAt: now,
  };
  return { monthlyUsage: newAccumulated, isPartialMonth: stored.isPartialMonth, newState };
}

// ----------------------------------------------------------------
// Core quota check
// ----------------------------------------------------------------

/**
 * Fetch live quota information.
 *
 * Uses a DB-persisted state record to accurately accumulate monthly
 * usage across Redis server restarts. When the first check happens
 * mid-month, isPartialMonth=true signals that the percentage is a
 * lower bound (usage before tracking started is unknown).
 *
 * Never throws.
 */
export async function checkUpstashQuota(): Promise<UpstashQuotaInfo> {
  const checkedAt = new Date().toISOString();
  const billingMonth = currentBillingMonth();

  // Fast path: process already hit quota-exhaustion
  if (isRedisQuotaBlocked()) {
    return {
      quotaBlocked: true,
      reachable: false,
      totalCommandsProcessed: null,
      monthlyUsage: null,
      monthlyLimit: MONTHLY_LIMIT,
      percentUsed: null,
      aboveThreshold: true,
      billingMonth,
      isPartialMonth: false,
      usedMemoryHuman: null,
      connectedClients: null,
      uptimeSeconds: null,
      error: 'Quota already blocked in this process (max requests limit exceeded)',
      checkedAt,
    };
  }

  if (!REST_URL || !REST_TOKEN) {
    return {
      quotaBlocked: false,
      reachable: false,
      totalCommandsProcessed: null,
      monthlyUsage: null,
      monthlyLimit: MONTHLY_LIMIT,
      percentUsed: null,
      aboveThreshold: false,
      billingMonth,
      isPartialMonth: false,
      usedMemoryHuman: null,
      connectedClients: null,
      uptimeSeconds: null,
      error: 'UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN not configured',
      checkedAt,
    };
  }

  try {
    const info = await fetchUpstashInfo();

    const totalCmds = info.total_commands_processed
      ? parseInt(info.total_commands_processed, 10)
      : null;

    let monthlyUsage: number | null = null;
    let isPartialMonth = false;

    if (totalCmds !== null) {
      const stored = await loadState();
      const result = computeMonthlyUsage(totalCmds, stored, billingMonth);
      monthlyUsage = result.monthlyUsage;
      isPartialMonth = result.isPartialMonth;
      // Only persist when state actually changed (avoid unnecessary writes)
      const stateChanged =
        !stored ||
        stored.month !== billingMonth ||
        stored.lastObservedTotal !== result.newState.lastObservedTotal ||
        stored.accumulatedUsage !== result.newState.accumulatedUsage;
      if (stateChanged) {
        await saveState(result.newState);
      }
    }

    const percentUsed = monthlyUsage !== null ? monthlyUsage / MONTHLY_LIMIT : null;
    const aboveThreshold = percentUsed !== null && percentUsed >= ALERT_THRESHOLD;

    return {
      quotaBlocked: false,
      reachable: true,
      totalCommandsProcessed: totalCmds,
      monthlyUsage,
      monthlyLimit: MONTHLY_LIMIT,
      percentUsed,
      aboveThreshold,
      billingMonth,
      isPartialMonth,
      usedMemoryHuman: info.used_memory_human ?? null,
      connectedClients: info.connected_clients ? parseInt(info.connected_clients, 10) : null,
      uptimeSeconds: info.uptime_in_seconds ? parseInt(info.uptime_in_seconds, 10) : null,
      error: null,
      checkedAt,
    };
  } catch (err: any) {
    const msg = err?.message || String(err);
    const isQuota = /max requests limit exceeded/i.test(msg);
    return {
      quotaBlocked: isQuota,
      reachable: false,
      totalCommandsProcessed: null,
      monthlyUsage: null,
      monthlyLimit: MONTHLY_LIMIT,
      percentUsed: null,
      aboveThreshold: isQuota,
      billingMonth,
      isPartialMonth: false,
      usedMemoryHuman: null,
      connectedClients: null,
      uptimeSeconds: null,
      error: msg,
      checkedAt,
    };
  }
}

// ----------------------------------------------------------------
// Alert email
// ----------------------------------------------------------------

async function sendAlertEmail(info: UpstashQuotaInfo): Promise<void> {
  const pct = info.percentUsed !== null ? `${(info.percentUsed * 100).toFixed(1)}%` : null;
  const subject = info.quotaBlocked
    ? '🚨 Redis quota EXHAUSTED — deploys will fail until cap resets'
    : `⚠️ Redis quota above ${Math.round(ALERT_THRESHOLD * 100)}% — cap approaching`;

  const usageLine = info.monthlyUsage !== null
    ? `${info.monthlyUsage.toLocaleString()} requests this month`
      + (info.isPartialMonth ? ' (lower bound — tracking started mid-month)' : '')
    : 'Unknown (quota blocked before tracking could start)';

  const pctLine = pct
    ? `<strong>${pct}</strong> of the ${info.monthlyLimit.toLocaleString()}-request cap for ${info.billingMonth}`
      + (info.isPartialMonth ? ' <em>(lower bound)</em>' : '')
    : '(percentage unavailable)';

  const html = `
<p>This is an automated OPS alert from the WashBizHub server.</p>

<h2 style="color:${info.quotaBlocked ? '#dc2626' : '#d97706'}">
  ${info.quotaBlocked ? '🚨 Upstash Redis quota EXHAUSTED' : '⚠️ Upstash Redis quota approaching limit'}
</h2>

<table style="border-collapse:collapse;font-family:monospace;font-size:13px">
  <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Status</td>
      <td><strong>${info.quotaBlocked ? 'EXHAUSTED — in-memory fallback active' : 'Above 80% threshold'}</strong></td></tr>
  <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Usage (${info.billingMonth})</td>
      <td>${pctLine}</td></tr>
  <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Monthly usage</td>
      <td>${usageLine}</td></tr>
  <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Monthly limit</td>
      <td>${info.monthlyLimit.toLocaleString()} (UPSTASH_MONTHLY_LIMIT)</td></tr>
  <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Memory</td>
      <td>${info.usedMemoryHuman ?? 'n/a'}</td></tr>
  <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Checked at</td>
      <td>${info.checkedAt}</td></tr>
</table>

${info.quotaBlocked ? `
<p style="color:#dc2626"><strong>Action required:</strong> Redis is fully disabled for this process.
Rate-limits and session caches are in-memory only and will be lost on restart.
The monthly cap resets at the start of next month.
Consider upgrading the Upstash plan or waiting for the reset.</p>
` : `
<p style="color:#d97706"><strong>Action recommended:</strong> Usage is above 80% of the configured
monthly limit. Monitor at <a href="https://console.upstash.com">console.upstash.com</a>
and consider upgrading before the cap is reached.</p>
`}

<p style="color:#6b7280;font-size:12px">
  Set <code>OPS_ALERT_EMAIL</code> and <code>UPSTASH_MONTHLY_LIMIT</code> in your environment
  to match your actual plan.<br/>
  Admin dashboard: /admin-dashboard → Redis Quota panel.<br/>
  This alert deduplicates to at most once every 4 hours.
</p>
`;

  await sendEmail({
    to: OPS_EMAIL,
    subject,
    html,
    source: 'ops-redis-quota-alert',
    dedupeWindowMinutes: 240,
  });
}

// ----------------------------------------------------------------
// Monitor tick (boot + recurring scheduler)
// ----------------------------------------------------------------

/**
 * One monitoring tick: check quota, log result, send alert when needed.
 * Called at boot and every 6 hours by the scheduler in server/index.ts.
 * Never throws.
 */
export async function runQuotaMonitorTick(): Promise<void> {
  try {
    const info = await checkUpstashQuota();

    if (info.quotaBlocked) {
      console.error(
        '🚨 [REDIS QUOTA] Monthly cap EXHAUSTED — Redis is in in-memory fallback mode.' +
        ' Rate-limits and caches are not durable across restarts.' +
        ' Cap resets at the start of the next billing month.'
      );
    } else if (!info.reachable) {
      console.warn(`⚠️  [REDIS QUOTA] Upstash REST API unreachable: ${info.error}`);
    } else {
      const pct = info.percentUsed !== null
        ? `${(info.percentUsed * 100).toFixed(1)}%`
        : 'unknown%';
      const suffix = info.isPartialMonth ? ' (lower bound — tracking started mid-month)' : '';
      const emoji = info.aboveThreshold ? '⚠️ ' : '✅';
      console.log(
        `${emoji} [REDIS QUOTA] ${info.billingMonth}: ` +
        `monthly=${info.monthlyUsage?.toLocaleString() ?? 'n/a'}/${info.monthlyLimit.toLocaleString()} (${pct}${suffix})` +
        ` | total_epoch=${info.totalCommandsProcessed?.toLocaleString() ?? 'n/a'}` +
        ` | memory=${info.usedMemoryHuman ?? 'n/a'}` +
        ` | clients=${info.connectedClients ?? 'n/a'}`
      );
    }

    if (info.quotaBlocked || info.aboveThreshold) {
      await sendAlertEmail(info);
      console.log(`[REDIS QUOTA] Alert email dispatched to ${OPS_EMAIL}`);
    }
  } catch (err: any) {
    console.error('[REDIS QUOTA] Monitor tick failed (non-fatal):', err?.message || err);
  }
}

/** Alias for the boot-time call in server/index.ts. */
export const runBootQuotaCheck = runQuotaMonitorTick;
