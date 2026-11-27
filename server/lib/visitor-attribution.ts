// Visitor attribution helper — joins anonymous pre-signup activity
// (analytics_events + homepage_tool_clicks) to a captured lead by the
// stable wbh_cid client id that the lead surfaces now persist alongside
// every row they create (equipmentInquiries, emailSubscribers,
// hoodSubscriptions, businessListingInquiries, templateLeads,
// larryConsultations, partialLeadSaves, leads).
//
// Used by admin tooling / per-lead drill-down: given a lead's clientId,
// return the sequence of anonymous events the same visitor produced
// before they handed over an email. Bounded + ordered to keep the
// response cheap.

import { and, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "../db";
import { analyticsEvents, homepageToolClicks } from "@shared/schema";

export interface VisitorAnalyticsEvent {
  source: "analytics_events";
  id: number;
  event: string;
  category: string | null;
  page: string | null;
  meta: unknown;
  createdAt: Date;
}

export interface VisitorHomepageClick {
  source: "homepage_tool_clicks";
  id: number;
  bucket: string;
  label: string;
  email: string | null;
  createdAt: Date;
}

export type VisitorActivityRow = VisitorAnalyticsEvent | VisitorHomepageClick;

export interface VisitorActivityOptions {
  // Defaults to 200; capped at 1000 to keep the response bounded.
  limit?: number;
  // Only include activity at-or-after this instant (e.g. lead.createdAt - 30d).
  since?: Date;
  // Only include activity at-or-before this instant (e.g. lead.createdAt).
  until?: Date;
}

// Returns the visitor's pre-signup activity stream for a given clientId,
// merging analytics_events + homepage_tool_clicks and sorting newest-first.
// Both tables are queried with the same window; downstream code can
// trim further as needed.
export async function getVisitorActivityByClientId(
  clientId: string,
  opts: VisitorActivityOptions = {},
): Promise<VisitorActivityRow[]> {
  if (!clientId) return [];
  const limit = Math.min(Math.max(opts.limit ?? 200, 1), 1000);

  const eventConds = [eq(analyticsEvents.userId, clientId)] as any[];
  // analytics_events stores the wbh_cid in `userId` only when the visitor
  // is anonymous (no signed-in id) AND the producing route opted to log
  // it that way; we also try sessionId as a secondary match below since
  // some emitters used that field. Keep both branches separate so a row
  // with a real userId never accidentally matches.
  if (opts.since) eventConds.push(gte(analyticsEvents.createdAt, opts.since));
  if (opts.until) eventConds.push(lte(analyticsEvents.createdAt, opts.until));

  const sessionConds = [eq(analyticsEvents.sessionId, clientId)] as any[];
  if (opts.since) sessionConds.push(gte(analyticsEvents.createdAt, opts.since));
  if (opts.until) sessionConds.push(lte(analyticsEvents.createdAt, opts.until));

  const clickConds = [eq(homepageToolClicks.clientId, clientId)] as any[];
  if (opts.since) clickConds.push(gte(homepageToolClicks.createdAt, opts.since));
  if (opts.until) clickConds.push(lte(homepageToolClicks.createdAt, opts.until));

  const [eventsByUser, eventsBySession, clicks] = await Promise.all([
    db.select().from(analyticsEvents)
      .where(and(...eventConds))
      .orderBy(desc(analyticsEvents.createdAt))
      .limit(limit),
    db.select().from(analyticsEvents)
      .where(and(...sessionConds))
      .orderBy(desc(analyticsEvents.createdAt))
      .limit(limit),
    db.select().from(homepageToolClicks)
      .where(and(...clickConds))
      .orderBy(desc(homepageToolClicks.createdAt))
      .limit(limit),
  ]);

  // Dedupe analytics rows by id (a row could match both userId and sessionId).
  const eventMap = new Map<number, typeof eventsByUser[number]>();
  for (const row of eventsByUser) eventMap.set(row.id, row);
  for (const row of eventsBySession) eventMap.set(row.id, row);

  const merged: VisitorActivityRow[] = [
    ...Array.from(eventMap.values()).map((row) => ({
      source: "analytics_events" as const,
      id: row.id,
      event: row.event,
      category: row.category,
      page: row.page,
      meta: row.meta,
      createdAt: row.createdAt,
    })),
    ...clicks.map((row) => ({
      source: "homepage_tool_clicks" as const,
      id: row.id,
      bucket: row.bucket,
      label: row.label,
      email: row.email,
      createdAt: row.createdAt,
    })),
  ];

  merged.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return merged.slice(0, limit);
}

export interface VisitorActivitySummary {
  clientId: string;
  totalEvents: number;
  totalHomepageClicks: number;
  firstSeenAt: Date | null;
  lastSeenAt: Date | null;
  uniquePages: string[];
  buckets: Record<string, number>;
}

// Compact summary for list views (one row per lead). Cheaper than
// returning every event when you only need "this visitor clicked 3 times
// across these 2 buckets between X and Y".
export async function summarizeVisitorActivityByClientId(
  clientId: string,
): Promise<VisitorActivitySummary> {
  const rows = await getVisitorActivityByClientId(clientId, { limit: 1000 });
  const summary: VisitorActivitySummary = {
    clientId,
    totalEvents: 0,
    totalHomepageClicks: 0,
    firstSeenAt: null,
    lastSeenAt: null,
    uniquePages: [],
    buckets: {},
  };
  const pages = new Set<string>();
  for (const row of rows) {
    if (row.source === "analytics_events") {
      summary.totalEvents++;
      if (row.page) pages.add(row.page);
    } else {
      summary.totalHomepageClicks++;
      summary.buckets[row.bucket] = (summary.buckets[row.bucket] || 0) + 1;
    }
    if (!summary.firstSeenAt || row.createdAt < summary.firstSeenAt) {
      summary.firstSeenAt = row.createdAt;
    }
    if (!summary.lastSeenAt || row.createdAt > summary.lastSeenAt) {
      summary.lastSeenAt = row.createdAt;
    }
  }
  summary.uniquePages = Array.from(pages).slice(0, 50);
  return summary;
}
