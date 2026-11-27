// Homepage tool-bucket click report — admin-only.
//
// Source of truth: the `homepage_tool_clicks` Postgres table, which is
// mirrored from the `tool_bucket_click` GA4 event fired from
// client/src/pages/home.tsx (see /api/homepage-tool-clicks below). This
// makes the report work out-of-the-box (no GA4 setup needed) with
// sub-minute freshness.
//
// GA4 is still useful as a cross-check (different identity/dedup model)
// but is no longer required. If GA4_PROPERTY_ID + GA4_SERVICE_ACCOUNT_JSON
// are present we expose its totals alongside ours under `ga4`.

import type { Express, Request, Response } from "express";
import { google } from "googleapis";
import { JWT } from "google-auth-library";
import { gte, sql } from "drizzle-orm";
import { db } from "../db";
import { homepageToolClicks, insertHomepageToolClickSchema } from "@shared/schema";
import { requireAdmin, optionalAuth, getUserId } from "../services/unified-auth";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { z } from "zod";

const BUCKETS = [
  { id: "find_a_deal",         label: "Find a Deal" },
  { id: "fix_a_machine",       label: "Fix a Machine" },
  { id: "fund_a_project",      label: "Fund a Project" },
  { id: "community_resources", label: "Community Resources" },
] as const;

type BucketId = typeof BUCKETS[number]["id"];
const BUCKET_IDS = new Set<string>(BUCKETS.map(b => b.id));

interface ToolRow {
  label: string;
  clicks: number;
  // Subset of `clicks` made by signed-in users. Used as the denominator
  // for `signedInConversionRate` so anonymous clicks don't drag the
  // signed-in-only rate down.
  signedInClicks?: number;
  // Conversions credited to signed-in clicks ONLY. Numerator of
  // `signedInConversionRate`. Kept signed-in-only so the per-user
  // signal isn't polluted by anonymous email-match attributions.
  conversions?: number;
  // Conversions credited to anonymous clicks via email match (click row
  // had an email captured AND a leads row with that email landed within
  // 24h). Reported separately so it never inflates the signed-in metric.
  anonymousConversions?: number;
  // Blended rate: (signed-in conversions + anonymous conversions) / all
  // clicks. The only rate that includes anonymous attribution.
  conversionRate?: number;
  // Identity-aware rate: signed-in conversions / signed-in clicks. The
  // primary signal for "is this tool converting the people we can
  // identify?". Unchanged by the new anonymous branch.
  signedInConversionRate?: number;
}
interface IdentityBreakdown {
  signedIn: number;
  anonymous: number;
  // Per-tier breakdown of signed-in clicks. Only present when the join
  // with `users` succeeds. Keys mirror users.subscriptionTier values
  // (typically: free, pro, enterprise) plus 'unknown' for orphan rows.
  byTier?: Record<string, number>;
}
interface BucketReport {
  id: BucketId;
  label: string;
  totalClicks: number;
  topTools: ToolRow[];
  identity?: IdentityBreakdown;
}
interface AnonLeadFunnelSourceRow {
  source: string;
  leads: number;
  // Median (p50) seconds between first anonymous click and the
  // converting lead, computed across just the leads attributed to
  // this source. Lets admins see which capture surfaces convert
  // fast (on-page CTA) vs. slow (newsletter / re-engagement).
  // Always present when leads > 0; omitted otherwise.
  medianSeconds?: number;
  // 90th percentile seconds between first anonymous click and the
  // converting lead, scoped to this source. Surfaces long-tail capture
  // surfaces where median is fast but a meaningful slice drag for days.
  // Always present when leads > 0; omitted otherwise.
  p90Seconds?: number;
}
// Time-to-convert distribution: how long between a visitor's first
// anonymous homepage_tool_click and the first qualifying lead row, in
// seconds. Computed across the same first_lead_per_visitor set used
// for convertedLeads, so the bucket counts always sum to convertedLeads.
interface AnonLeadFunnelTimeToConvert {
  // Median (p50) seconds between first click and first lead.
  medianSeconds: number;
  // 90th percentile seconds between first click and first lead.
  p90Seconds: number;
  // Histogram: counts of converted visitors whose lead landed within
  // each time bucket. Sums to convertedLeads.
  buckets: {
    underHour: number;     // 0 ≤ delta < 1h
    oneToTwentyFourH: number; // 1h ≤ delta < 24h
    oneToSevenD: number;   // 24h ≤ delta < 7d
    overSevenD: number;    // delta ≥ 7d
  };
}
interface AnonLeadFunnel {
  // Distinct anonymous visitors (homepage_tool_clicks rows with
  // user_id IS NULL and a wbh_cid client_id) seen in the window.
  anonymousVisitors: number;
  // Distinct anonymous client_ids that ALSO submitted a lead form
  // within the window (matched on leads.client_id).
  convertedLeads: number;
  // convertedLeads / anonymousVisitors * 100, rounded to 1dp.
  conversionRate: number;
  // Per-source breakdown of converted leads (which form/page captured
  // the previously-anonymous visitor). Sorted desc by count.
  bySource: AnonLeadFunnelSourceRow[];
  // Time-to-convert distribution across converted visitors. Omitted
  // when convertedLeads === 0 (no deltas to compute).
  timeToConvert?: AnonLeadFunnelTimeToConvert;
  // True if the underlying SQL succeeded; false means the UI should
  // hide the funnel rather than show zeros.
  available: boolean;
  error?: string;
}
interface WindowReport {
  days: number;
  totalClicks: number;
  buckets: BucketReport[];
  identity?: IdentityBreakdown;
  conversionDef?: string;
  conversionsAvailable?: boolean;
  conversionError?: string;
  anonLeadFunnel?: AnonLeadFunnel;
}

interface ServiceAccountKey {
  client_email?: string;
  private_key?: string;
}

function getCreds(): { propertyId: string; jwt: JWT } | null {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const raw = process.env.GA4_SERVICE_ACCOUNT_JSON;
  if (!propertyId || !raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const creds = parsed as ServiceAccountKey;
  if (!creds.client_email || !creds.private_key) return null;
  const jwt = new JWT({
    email: creds.client_email,
    key: creds.private_key,
    scopes: ["https://www.googleapis.com/auth/analytics.readonly"],
  });
  return { propertyId, jwt };
}

function extractGaErrorMessage(err: unknown): string {
  if (err && typeof err === "object") {
    const e = err as { response?: { data?: { error?: { message?: unknown } } }; message?: unknown };
    const apiMsg = e.response?.data?.error?.message;
    if (typeof apiMsg === "string" && apiMsg) return apiMsg;
    if (typeof e.message === "string" && e.message) return e.message;
  }
  if (typeof err === "string") return err;
  return "Unknown error";
}

// Conversion definition surfaced to the admin UI. A click counts as
// "converted" if the click had a signed-in userId AND that same user
// completed any of these downstream events:
//   • report_purchases  status='paid'   within 7 days of the click
//   • acquisition_memos status='ready'  within 7 days of the click
//   • leads row inserted                within 24h of the click
//     (joined via users.email — anonymous lead emails can't be matched)
//   • Pro trial started — users.subscription_updated_at landing in the
//     7-day window after the click AND users.trial_end_date IS NOT NULL.
//     Anchored on the actual trial-start timestamp (stamped by every tier
//     write, including status='trialing') instead of the old fuzzy
//     trial_end_date ± 21d proxy.
//   • Pro/Business/Enterprise upgrade — users.subscription_updated_at landing
//     in the 7-day window after the click AND tier is now paid. This is the
//     highest-LTV outcome and was previously missing from the conversion def.
// Anonymous clicks (userId IS NULL) can now also convert when the click row
// captured an email (from a cookie set after a prior lead capture, or a
// same-card lead modal) AND a leads row with the same email was inserted
// within 24h of the click. This catches the common pattern where someone
// clicks a tool card and fills out a lead form 30 seconds later without
// ever signing in. They still count as anonymous in the identity breakdown
// (so they don't pollute the signed-in conversion-rate denominator) but DO
// credit toward the blended (all-click) conversion rate.
const CONVERSION_DEF =
  "Two attribution paths feed two separate metrics. SIGNED-IN: a click " +
  "converts if the signed-in clicker did any of these within their window: " +
  "paid a report (7d), generated an acquisition memo (7d), submitted a lead " +
  "form (24h), started a Pro trial (7d, anchored on subscription_updated_at " +
  "for users with trial_end_date set), or " +
  "upgraded to a paid Pro/Business/Enterprise plan (7d, anchored on " +
  "subscription_updated_at). The signed-in % uses signed-in clicks as the " +
  "denominator and signed-in conversions ONLY as the numerator — anonymous " +
  "attribution can never inflate it. ANONYMOUS: an anonymous click also " +
  "converts via either of two paths within 24h. Path A (email match): the " +
  "click row captured an email (live from a wbh_lead_email cookie or a " +
  "same-card lead modal, OR back-filled when the same visitor submits a " +
  "lead form within 24h — matched by either the wbh_cid client_id cookie " +
  "or the email itself) AND a leads row with that email landed within 24h. " +
  "Path B (client_id match): both the click row AND a later leads row " +
  "carry the same wbh_cid anonymous client_id — catches true first-time " +
  "visitors who had no email cookie when they clicked the card. Anonymous " +
  "conversions feed the BLENDED rate " +
  "only — (signed-in + anonymous conversions) ÷ all clicks — shown as the " +
  "smaller secondary value. Attribution is click-level: one downstream " +
  "event by a user can credit every qualifying click that user made within " +
  "the window.";

// Use the same NULL/empty normalization in both queries so a tool with an
// empty-string label (shouldn't happen — schema says NOT NULL — but defend
// anyway) doesn't silently report 0% conversion due to a key mismatch.
const LABEL_KEY_SQL = sql`COALESCE(NULLIF(htc.label, ''), '(unlabeled)')`;

interface ConversionRow {
  bucket: string;
  label_key: string;
  signed_in_conversions: number | string | null;
  anonymous_conversions: number | string | null;
  signed_in_clicks: number | string | null;
}

function isConversionRow(v: unknown): v is ConversionRow {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  return typeof r.bucket === "string" && typeof r.label_key === "string";
}

async function runLocalReport(days: number): Promise<WindowReport> {
  // Try the joined query first; fall back to clicks-only on any error
  // (e.g. cold DB, missing dependent table) so the page never breaks.
  let conversionsAvailable = false;
  let conversionError: string | undefined;
  const conversionByKey = new Map<string, number>();
  const anonConversionByKey = new Map<string, number>();
  const signedInClicksByKey = new Map<string, number>();

  try {
    // Each EXISTS branch references a different table. If any of them blow
    // up (missing table/column), the whole conversion query falls back to
    // the catch and the UI degrades gracefully — clicks still render.
    const convResult = await db.execute(sql`
      SELECT
        htc.bucket AS bucket,
        ${LABEL_KEY_SQL} AS label_key,
        -- Signed-in conversions: numerator of the per-user signed-in
        -- conversion rate. Kept signed-in-only so anonymous attribution
        -- (added below) can never inflate or pollute this metric.
        COUNT(*) FILTER (
          WHERE htc.user_id IS NOT NULL AND (
            EXISTS (
              SELECT 1 FROM report_purchases rp
              WHERE rp.user_id = htc.user_id
                AND rp.status = 'paid'
                AND COALESCE(rp.purchased_at, rp.created_at)
                    BETWEEN htc.created_at AND htc.created_at + interval '7 days'
            )
            OR EXISTS (
              SELECT 1 FROM acquisition_memos am
              WHERE am.user_id = htc.user_id
                AND am.status = 'ready'
                AND am.created_at
                    BETWEEN htc.created_at AND htc.created_at + interval '7 days'
            )
            OR EXISTS (
              SELECT 1 FROM leads l
              JOIN users u ON lower(u.email) = lower(l.email)
              WHERE u.id = htc.user_id
                AND l.created_at
                    BETWEEN htc.created_at AND htc.created_at + interval '24 hours'
            )
            OR EXISTS (
              -- "Pro trial started" credit. Anchored on the real trial-start
              -- timestamp (users.subscription_updated_at, stamped by every
              -- updateUserSubscriptionState() call including status='trialing')
              -- within 7 days of the click. The users table on this schema
              -- has NO subscription_status column (see shared/schema.ts:22-117);
              -- trial_end_date IS NOT NULL is the canonical "is or was trialing"
              -- indicator, and it supersets the "currently in trialing status"
              -- subset (currently-trialing rows always have trial_end_date set).
              SELECT 1 FROM users u
              WHERE u.id = htc.user_id
                AND u.trial_end_date IS NOT NULL
                AND u.subscription_updated_at IS NOT NULL
                AND u.subscription_updated_at
                    BETWEEN htc.created_at AND htc.created_at + interval '7 days'
            )
            OR EXISTS (
              SELECT 1 FROM users u
              WHERE u.id = htc.user_id
                AND u.subscription_tier IN ('pro', 'business', 'enterprise')
                AND u.subscription_updated_at IS NOT NULL
                AND u.subscription_updated_at
                    BETWEEN htc.created_at AND htc.created_at + interval '7 days'
            )
          )
        )::int AS signed_in_conversions,
        -- Anonymous conversions: anonymous click whose row carried an
        -- email (cookie or same-card lead modal, OR back-filled when the
        -- visitor submitted a lead within 24h after the click) AND a
        -- leads row with that email landed within 24h. Reported as a
        -- separate column so the signed-in rate above stays pure.
        COUNT(*) FILTER (
          WHERE htc.user_id IS NULL AND (
            -- Path A: click row carried an email (cookie or same-card lead
            -- modal, OR back-filled by a later lead capture) AND a leads
            -- row with the same email landed within 24h.
            (htc.email IS NOT NULL AND EXISTS (
              SELECT 1 FROM leads l
              WHERE lower(l.email) = htc.email
                AND l.created_at
                    BETWEEN htc.created_at AND htc.created_at + interval '24 hours'
            ))
            -- Path B: anonymous wbh_cid client_id present on both the
            -- click row AND a leads row created within 24h. Catches the
            -- true first-time visitor who never had an email cookie when
            -- they clicked the card.
            OR (htc.client_id IS NOT NULL AND EXISTS (
              SELECT 1 FROM leads l
              WHERE l.client_id = htc.client_id
                AND l.created_at
                    BETWEEN htc.created_at AND htc.created_at + interval '24 hours'
            ))
          )
        )::int AS anonymous_conversions,
        COUNT(*) FILTER (WHERE htc.user_id IS NOT NULL)::int AS signed_in_clicks
      FROM homepage_tool_clicks htc
      WHERE htc.created_at > NOW() - (${days} || ' days')::interval
      GROUP BY htc.bucket, label_key
    `);

    const rawRows: unknown[] = Array.isArray(convResult)
      ? convResult
      : Array.isArray((convResult as { rows?: unknown[] }).rows)
      ? (convResult as { rows: unknown[] }).rows
      : [];

    for (const raw of rawRows) {
      if (!isConversionRow(raw)) continue;
      const key = `${raw.bucket}::${raw.label_key}`;
      conversionByKey.set(key, Number(raw.signed_in_conversions ?? 0));
      anonConversionByKey.set(key, Number(raw.anonymous_conversions ?? 0));
      signedInClicksByKey.set(key, Number(raw.signed_in_clicks ?? 0));
    }
    conversionsAvailable = true;
  } catch (err) {
    conversionError = err instanceof Error ? err.message : String(err);
    console.error("[homepage-analytics] conversion join failed:", conversionError);
  }

  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      bucket: homepageToolClicks.bucket,
      label: sql<string>`COALESCE(NULLIF(${homepageToolClicks.label}, ''), '(unlabeled)')`,
      clicks: sql<number>`count(*)::int`,
    })
    .from(homepageToolClicks)
    .where(gte(homepageToolClicks.createdAt, since))
    .groupBy(homepageToolClicks.bucket, sql`COALESCE(NULLIF(${homepageToolClicks.label}, ''), '(unlabeled)')`);

  // Identity breakdown: signed-in vs anonymous, plus per-tier split for
  // signed-in clicks. The LEFT JOIN keeps signed-in clicks visible even
  // when the user row was deleted (bucketed under 'unknown').
  // If this query blows up (e.g. users table missing/renamed) we just
  // omit the identity field — the rest of the report still renders.
  const identityByBucket = new Map<string, IdentityBreakdown>();
  let identityAvailable = false;
  let tierBreakdownAvailable = false;
  try {
    const identityResult = await db.execute(sql`
      SELECT
        htc.bucket AS bucket,
        (htc.user_id IS NOT NULL) AS signed_in,
        COALESCE(u.subscription_tier, 'unknown') AS tier,
        COUNT(*)::int AS clicks
      FROM homepage_tool_clicks htc
      LEFT JOIN users u ON u.id = htc.user_id
      WHERE htc.created_at > NOW() - (${days} || ' days')::interval
      GROUP BY htc.bucket, signed_in, tier
    `);
    const idRows: unknown[] = Array.isArray(identityResult)
      ? identityResult
      : Array.isArray((identityResult as { rows?: unknown[] }).rows)
      ? (identityResult as { rows: unknown[] }).rows
      : [];
    for (const raw of idRows) {
      if (!raw || typeof raw !== "object") continue;
      const r = raw as Record<string, unknown>;
      const bucket = typeof r.bucket === "string" ? r.bucket : "";
      if (!BUCKET_IDS.has(bucket)) continue;
      const signedIn = r.signed_in === true || r.signed_in === "t" || r.signed_in === 1;
      const tier = typeof r.tier === "string" ? r.tier : "unknown";
      const clicks = Number(r.clicks ?? 0);
      if (!identityByBucket.has(bucket)) {
        identityByBucket.set(bucket, { signedIn: 0, anonymous: 0, byTier: {} });
      }
      const ident = identityByBucket.get(bucket)!;
      if (signedIn) {
        ident.signedIn += clicks;
        ident.byTier![tier] = (ident.byTier![tier] ?? 0) + clicks;
      } else {
        ident.anonymous += clicks;
      }
    }
    identityAvailable = true;
    tierBreakdownAvailable = true;
  } catch (err) {
    console.error("[homepage-analytics] identity join failed:", err instanceof Error ? err.message : err);
    // Last-ditch fallback: signed-in vs anonymous without the tier join.
    try {
      const fallbackResult = await db.execute(sql`
        SELECT
          htc.bucket AS bucket,
          (htc.user_id IS NOT NULL) AS signed_in,
          COUNT(*)::int AS clicks
        FROM homepage_tool_clicks htc
        WHERE htc.created_at > NOW() - (${days} || ' days')::interval
        GROUP BY htc.bucket, signed_in
      `);
      const fbRows: unknown[] = Array.isArray(fallbackResult)
        ? fallbackResult
        : Array.isArray((fallbackResult as { rows?: unknown[] }).rows)
        ? (fallbackResult as { rows: unknown[] }).rows
        : [];
      for (const raw of fbRows) {
        if (!raw || typeof raw !== "object") continue;
        const r = raw as Record<string, unknown>;
        const bucket = typeof r.bucket === "string" ? r.bucket : "";
        if (!BUCKET_IDS.has(bucket)) continue;
        const signedIn = r.signed_in === true || r.signed_in === "t" || r.signed_in === 1;
        const clicks = Number(r.clicks ?? 0);
        if (!identityByBucket.has(bucket)) {
          identityByBucket.set(bucket, { signedIn: 0, anonymous: 0 });
        }
        const ident = identityByBucket.get(bucket)!;
        if (signedIn) ident.signedIn += clicks;
        else ident.anonymous += clicks;
      }
      identityAvailable = true;
    } catch (err2) {
      console.error("[homepage-analytics] identity fallback failed:", err2 instanceof Error ? err2.message : err2);
    }
  }

  const byBucket = new Map<string, Map<string, number>>();
  for (const r of rows) {
    if (!BUCKET_IDS.has(r.bucket)) continue;
    if (!byBucket.has(r.bucket)) byBucket.set(r.bucket, new Map());
    const tools = byBucket.get(r.bucket)!;
    const label = r.label || "(unlabeled)";
    tools.set(label, (tools.get(label) ?? 0) + Number(r.clicks ?? 0));
  }

  const buckets: BucketReport[] = BUCKETS.map(b => {
    const tools = byBucket.get(b.id) ?? new Map<string, number>();
    const topTools: ToolRow[] = Array.from(tools.entries())
      .map(([label, clicks]) => {
        const row: ToolRow = { label, clicks };
        if (conversionsAvailable) {
          const key = `${b.id}::${label}`;
          const signedInConv = conversionByKey.get(key) ?? 0;
          const anonConv = anonConversionByKey.get(key) ?? 0;
          const signedInClicks = signedInClicksByKey.get(key) ?? 0;
          row.conversions = signedInConv;
          row.anonymousConversions = anonConv;
          row.signedInClicks = signedInClicks;
          // Blended numerator includes anonymous email-matched conversions.
          // Signed-in numerator deliberately does not.
          row.conversionRate = clicks > 0
            ? Math.round(((signedInConv + anonConv) / clicks) * 1000) / 10
            : 0;
          row.signedInConversionRate = signedInClicks > 0
            ? Math.round((signedInConv / signedInClicks) * 1000) / 10
            : 0;
        }
        return row;
      })
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 5);
    const totalClicks = Array.from(tools.values()).reduce((s, n) => s + n, 0);
    const bucketReport: BucketReport = { id: b.id, label: b.label, totalClicks, topTools };
    if (identityAvailable) {
      const ident = identityByBucket.get(b.id) ?? { signedIn: 0, anonymous: 0, byTier: tierBreakdownAvailable ? {} : undefined };
      if (!tierBreakdownAvailable) delete ident.byTier;
      bucketReport.identity = ident;
    }
    return bucketReport;
  });

  const totalClicks = buckets.reduce((s, b) => s + b.totalClicks, 0);
  let windowIdentity: IdentityBreakdown | undefined;
  if (identityAvailable) {
    windowIdentity = { signedIn: 0, anonymous: 0 };
    if (tierBreakdownAvailable) windowIdentity.byTier = {};
    for (const ident of identityByBucket.values()) {
      windowIdentity.signedIn += ident.signedIn;
      windowIdentity.anonymous += ident.anonymous;
      if (windowIdentity.byTier && ident.byTier) {
        for (const [tier, n] of Object.entries(ident.byTier)) {
          windowIdentity.byTier[tier] = (windowIdentity.byTier[tier] ?? 0) + n;
        }
      }
    }
  }
  // Anonymous → identified-lead funnel. Distinct visitors (by wbh_cid
  // client_id) on anonymous homepage_tool_clicks rows in the window vs.
  // distinct client_ids that ALSO landed in the leads table within the
  // same window. The leads table started capturing client_id once Task
  // #28+#30 wired the cookie into every form/newsletter/inquiry — this
  // funnel is the dashboard surface for that work.
  let anonLeadFunnel: AnonLeadFunnel | undefined;
  try {
    // Funnel semantics — enforce temporal ordering so a lead that
    // landed BEFORE the visitor's first anonymous click in the window
    // can never count as a "conversion of that click":
    //   1. anon_first_click   : per client_id, the FIRST anonymous
    //                           homepage_tool_click in the window.
    //   2. qualifying_leads   : leads.client_id matches AND
    //                           leads.created_at >= that first click
    //                           AND leads.created_at within the window.
    //   3. first_lead_per_visitor : first-touch attribution — pick the
    //                           earliest qualifying lead per client_id.
    //                           Guarantees SUM(bySource) == convertedLeads
    //                           so the by-source breakdown reconciles.
    const funnelResult = await db.execute(sql`
      WITH anon_first_click AS (
        SELECT client_id, MIN(created_at) AS first_click_at
        FROM homepage_tool_clicks
        WHERE user_id IS NULL
          AND client_id IS NOT NULL
          AND created_at > NOW() - (${days} || ' days')::interval
        GROUP BY client_id
      ),
      qualifying_leads AS (
        SELECT
          afc.client_id,
          afc.first_click_at,
          l.created_at AS lead_at,
          COALESCE(NULLIF(l.source, ''), 'unknown') AS source,
          ROW_NUMBER() OVER (
            PARTITION BY afc.client_id
            ORDER BY l.created_at ASC, l.id ASC
          ) AS rn
        FROM anon_first_click afc
        JOIN leads l
          ON l.client_id = afc.client_id
         AND l.created_at >= afc.first_click_at
         AND l.created_at > NOW() - (${days} || ' days')::interval
      ),
      first_lead_per_visitor AS (
        SELECT
          client_id,
          source,
          EXTRACT(EPOCH FROM (lead_at - first_click_at))::float8 AS delta_seconds
        FROM qualifying_leads WHERE rn = 1
      )
      SELECT
        (SELECT COUNT(*)::int FROM anon_first_click) AS anonymous_visitors,
        (SELECT COUNT(*)::int FROM first_lead_per_visitor) AS converted_leads,
        COALESCE(
          (
            SELECT json_agg(row_to_json(s) ORDER BY s.leads DESC)
            FROM (
              SELECT
                source,
                COUNT(*)::int AS leads,
                -- Per-source median time-to-convert, computed from the
                -- same first_lead_per_visitor set used for the per-source
                -- counts above so leads and median always reconcile.
                PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY delta_seconds)
                  AS median_seconds,
                -- Per-source p90 from the same set, so admins can spot
                -- capture surfaces with a long tail (median fast, p90 slow).
                PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY delta_seconds)
                  AS p90_seconds
              FROM first_lead_per_visitor
              GROUP BY source
            ) s
          ),
          '[]'::json
        ) AS by_source,
        (
          SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY delta_seconds)
          FROM first_lead_per_visitor
        ) AS median_seconds,
        (
          SELECT PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY delta_seconds)
          FROM first_lead_per_visitor
        ) AS p90_seconds,
        (SELECT COUNT(*)::int FROM first_lead_per_visitor WHERE delta_seconds < 3600) AS bucket_under_hour,
        (SELECT COUNT(*)::int FROM first_lead_per_visitor WHERE delta_seconds >= 3600 AND delta_seconds < 86400) AS bucket_1_24h,
        (SELECT COUNT(*)::int FROM first_lead_per_visitor WHERE delta_seconds >= 86400 AND delta_seconds < 604800) AS bucket_1_7d,
        (SELECT COUNT(*)::int FROM first_lead_per_visitor WHERE delta_seconds >= 604800) AS bucket_over_7d
    `);
    const fnRows: unknown[] = Array.isArray(funnelResult)
      ? funnelResult
      : Array.isArray((funnelResult as { rows?: unknown[] }).rows)
      ? (funnelResult as { rows: unknown[] }).rows
      : [];
    const r = (fnRows[0] ?? {}) as Record<string, unknown>;
    const visitors = Number(r.anonymous_visitors ?? 0);
    const converted = Number(r.converted_leads ?? 0);
    const rawBySource = Array.isArray(r.by_source) ? (r.by_source as unknown[]) : [];
    const bySource: AnonLeadFunnelSourceRow[] = rawBySource
      .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
      .map(x => {
        const leads = Number(x.leads ?? 0);
        const row: AnonLeadFunnelSourceRow = {
          source: typeof x.source === "string" ? x.source : "unknown",
          leads,
        };
        if (leads > 0 && x.median_seconds != null) {
          const m = Number(x.median_seconds);
          if (Number.isFinite(m)) row.medianSeconds = Math.max(0, Math.round(m));
        }
        if (leads > 0 && x.p90_seconds != null) {
          const p = Number(x.p90_seconds);
          if (Number.isFinite(p)) row.p90Seconds = Math.max(0, Math.round(p));
        }
        return row;
      })
      .filter(s => s.leads > 0);
    let timeToConvert: AnonLeadFunnelTimeToConvert | undefined;
    if (converted > 0) {
      const median = r.median_seconds == null ? 0 : Number(r.median_seconds);
      const p90 = r.p90_seconds == null ? 0 : Number(r.p90_seconds);
      timeToConvert = {
        medianSeconds: Number.isFinite(median) ? Math.max(0, Math.round(median)) : 0,
        p90Seconds: Number.isFinite(p90) ? Math.max(0, Math.round(p90)) : 0,
        buckets: {
          underHour: Number(r.bucket_under_hour ?? 0),
          oneToTwentyFourH: Number(r.bucket_1_24h ?? 0),
          oneToSevenD: Number(r.bucket_1_7d ?? 0),
          overSevenD: Number(r.bucket_over_7d ?? 0),
        },
      };
    }
    anonLeadFunnel = {
      anonymousVisitors: visitors,
      convertedLeads: converted,
      conversionRate: visitors > 0
        ? Math.round((converted / visitors) * 1000) / 10
        : 0,
      bySource,
      timeToConvert,
      available: true,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[homepage-analytics] anon-lead funnel failed:", msg);
    anonLeadFunnel = {
      anonymousVisitors: 0,
      convertedLeads: 0,
      conversionRate: 0,
      bySource: [],
      available: false,
      error: msg,
    };
  }

  return {
    days,
    totalClicks,
    buckets,
    identity: windowIdentity,
    conversionDef: CONVERSION_DEF,
    conversionsAvailable,
    conversionError,
    anonLeadFunnel,
  };
}

async function runGa4Report(days: number): Promise<WindowReport | null> {
  const creds = getCreds();
  if (!creds) return null;
  const analyticsdata = google.analyticsdata({ version: "v1beta", auth: creds.jwt });

  const resp = await analyticsdata.properties.runReport({
    property: `properties/${creds.propertyId}`,
    requestBody: {
      dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
      dimensions: [
        { name: "customEvent:event_category" },
        { name: "customEvent:event_label" },
      ],
      metrics: [{ name: "eventCount" }],
      dimensionFilter: {
        filter: {
          fieldName: "eventName",
          stringFilter: { value: "tool_bucket_click", matchType: "EXACT" },
        },
      },
      limit: "10000",
    },
  });

  const rows = resp.data.rows ?? [];
  const byBucket = new Map<string, Map<string, number>>();
  for (const r of rows) {
    const category = r.dimensionValues?.[0]?.value || "";
    const label = r.dimensionValues?.[1]?.value || "";
    const count = Number(r.metricValues?.[0]?.value ?? 0);
    if (!category || !count) continue;
    if (!byBucket.has(category)) byBucket.set(category, new Map());
    const tools = byBucket.get(category)!;
    tools.set(label || "(unlabeled)", (tools.get(label || "(unlabeled)") ?? 0) + count);
  }

  const buckets: BucketReport[] = BUCKETS.map(b => {
    const tools = byBucket.get(b.id) ?? new Map<string, number>();
    const topTools: ToolRow[] = Array.from(tools.entries())
      .map(([label, clicks]) => ({ label, clicks }))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 5);
    const totalClicks = Array.from(tools.values()).reduce((s, n) => s + n, 0);
    return { id: b.id, label: b.label, totalClicks, topTools };
  });

  const totalClicks = buckets.reduce((s, b) => s + b.totalClicks, 0);
  return { days, totalClicks, buckets };
}

// Cookie name produced by client/src/lib/analytics.ts. Reading it here
// (rather than relying on the client to pass it on every lead form) lets
// us back-fill anonymous clicks even when the lead-form caller hasn't
// been updated to forward the client id explicitly.
const CLIENT_ID_COOKIE = "wbh_cid";

export function readClientIdFromRequest(req: Request): string | null {
  const cookieHeader = req.headers.cookie;
  if (typeof cookieHeader !== "string" || !cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const raw of parts) {
    const trimmed = raw.trim();
    if (!trimmed.startsWith(CLIENT_ID_COOKIE + "=")) continue;
    const value = trimmed.slice(CLIENT_ID_COOKIE.length + 1);
    if (!value) return null;
    try {
      const decoded = decodeURIComponent(value).slice(0, 64);
      return decoded || null;
    } catch {
      return value.slice(0, 64) || null;
    }
  }
  return null;
}

/**
 * Stamp a recently captured email onto any anonymous homepage_tool_clicks
 * rows that almost certainly belong to the same visitor. Lets the
 * conversion query attribute the click → lead sequence (the common case:
 * visitor clicks a tool card, fills out a lead form 30 seconds later,
 * never signs in).
 *
 * Match strategy (24h lookback, anonymous & still-unstamped only):
 *   wbh_cid client-id cookie matches htc.client_id. We deliberately
 *   skip IP-based matching to avoid over-attributing on shared NATs.
 *
 * Best-effort and fire-and-forget — never blocks the lead response and
 * silently no-ops on schema/connectivity errors.
 */
export async function backfillHomepageClicksForLeadEmail(
  req: Request,
  emailRaw: string,
): Promise<void> {
  const email = (emailRaw || "").trim().toLowerCase();
  if (!email || email.length > 255 || !email.includes("@")) return;
  const clientId = readClientIdFromRequest(req);
  // Without a client id we can't safely back-fill (matching by IP alone
  // would over-attribute on shared NATs). Skip — the live email path
  // (cookie / same-card modal) still handles forward attribution.
  if (!clientId) return;
  try {
    await db.execute(sql`
      UPDATE homepage_tool_clicks
      SET email = ${email}
      WHERE user_id IS NULL
        AND email IS NULL
        AND client_id = ${clientId}
        AND created_at > NOW() - interval '24 hours'
    `);
  } catch (err) {
    // Analytics back-fill must never break a lead capture.
    console.warn(
      "[homepage-tool-clicks] backfill failed:",
      err instanceof Error ? err.message : err,
    );
  }
}

// Public POST schema — keep payload tiny and validated. `email` and
// `clientId` are optional opportunistic attribution hints sent from the
// browser (see client/src/lib/analytics.ts). They unlock anonymous→lead
// conversion attribution via email match in the conversion query above.
const clickPayloadSchema = z.object({
  bucket: z.enum(["find_a_deal", "fix_a_machine", "fund_a_project", "community_resources"]),
  label: z.string().trim().min(1).max(128),
  email: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim().toLowerCase() : undefined),
    z.string().email().max(255).optional(),
  ),
  clientId: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 64) : undefined),
    z.string().min(1).max(64).optional(),
  ),
});

export function registerHomepageAnalyticsRoutes(app: Express) {
  // Public mirror endpoint — fired alongside the GA4 `tool_bucket_click`
  // event from client/src/pages/home.tsx. Rate-limited per-IP. userId is
  // captured opportunistically via optionalAuth (no PII beyond that).
  app.post(
    "/api/homepage-tool-clicks",
    rateLimitMiddleware(60, 60_000, "homepage-tool-clicks"),
    optionalAuth,
    async (req: Request, res: Response) => {
      const parsed = clickPayloadSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "invalid_payload" });
      }
      const userId = getUserId(req);
      try {
        // Don't store an email if we already know the signed-in user — the
        // userId column is the better identifier and we don't need PII on
        // anonymous-attribution columns for signed-in clicks.
        const email = userId ? null : parsed.data.email ?? null;
        const clientId = parsed.data.clientId ?? null;
        const row = insertHomepageToolClickSchema.parse({
          bucket: parsed.data.bucket,
          label: parsed.data.label,
          userId: userId ?? null,
          email,
          clientId,
        });
        await db.insert(homepageToolClicks).values(row);
        res.status(204).end();
      } catch (err) {
        // Swallow + log — analytics writes must never break the click.
        console.error("[homepage-tool-clicks] insert failed:", err);
        res.status(204).end();
      }
    },
  );

  app.get("/api/admin/homepage-analytics", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const [d7, d30] = await Promise.all([runLocalReport(7), runLocalReport(30)]);

      // GA4 is optional now — if configured, surface its totals alongside.
      let ga4: { configured: boolean; d7?: WindowReport; d30?: WindowReport; error?: string; hint?: string } = {
        configured: false,
      };
      if (getCreds()) {
        try {
          const [g7, g30] = await Promise.all([runGa4Report(7), runGa4Report(30)]);
          ga4 = { configured: true, d7: g7 ?? undefined, d30: g30 ?? undefined };
        } catch (err) {
          const msg = extractGaErrorMessage(err);
          console.error("[homepage-analytics] GA4 error:", msg);
          const hint = /custom.*dimension|customEvent/i.test(msg)
            ? "GA4 returned a custom-dimension error. In GA4 Admin → Custom definitions, register two event-scope custom dimensions with parameter names `event_category` and `event_label`. Data may take ~24h to appear after registration."
            : /permission|403/i.test(msg)
            ? "Service account lacks access. In GA4 Admin → Property access management, grant the service account email Viewer on this property."
            : undefined;
          ga4 = { configured: true, error: msg, hint };
        }
      }

      res.json({
        configured: true,
        source: "local",
        d7,
        d30,
        ga4,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[homepage-analytics] local query failed:", msg);
      res.status(500).json({
        configured: true,
        source: "local",
        error: msg,
        generatedAt: new Date().toISOString(),
      });
    }
  });
}
