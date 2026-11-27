/**
 * Deal Alerts scanner.
 *
 * Pulls active buy boxes (savedAlerts WHERE alert_type='deal_alert' AND active),
 * scans recently-active listings across marketplace_listings + equipment_listings,
 * runs the criteria matcher, persists new matches into deal_alert_matches
 * (deduped by unique index), and dispatches per-user digest emails for any
 * matches that haven't been notified yet.
 *
 * Modelled after server/property-watchlist.ts. Idempotent — safe to re-run.
 */

import { db } from "../db";
import { savedAlerts, dealAlertMatches, marketplaceListings, equipmentListings, users } from "@shared/schema";
import { eq, and, sql, isNull, gte, desc, inArray } from "drizzle-orm";
import { matches, type BuyBoxCriteria, type ListingShape } from "./criteria-matcher";
import { sendDealAlertDigestEmail, type DealAlertDigestPayload } from "../email/deal-alert-digest";

const SCAN_WINDOW_DAYS = 30; // only consider listings created in last 30d

interface ScanStats {
  buyBoxes: number;
  listingsScanned: number;
  newMatches: number;
  emailsSent: number;
  errors: number;
}

async function loadRecentListings(): Promise<ListingShape[]> {
  const cutoff = new Date(Date.now() - SCAN_WINDOW_DAYS * 24 * 3600 * 1000);

  const ml = await db
    .select({
      id: marketplaceListings.id,
      title: marketplaceListings.title,
      description: marketplaceListings.description,
      price: marketplaceListings.price,
      city: marketplaceListings.city,
      state: marketplaceListings.state,
      zipCode: marketplaceListings.zipCode,
      category: marketplaceListings.category,
      createdAt: marketplaceListings.createdAt,
      status: marketplaceListings.status,
    })
    .from(marketplaceListings)
    .where(and(gte(marketplaceListings.createdAt, cutoff)));

  const el = await db
    .select({
      id: equipmentListings.id,
      title: equipmentListings.title,
      description: equipmentListings.description,
      price: equipmentListings.price,
      city: equipmentListings.city,
      state: equipmentListings.state,
      zipCode: equipmentListings.zipCode,
      category: equipmentListings.category,
      createdAt: equipmentListings.createdAt,
      status: equipmentListings.status,
    })
    .from(equipmentListings)
    .where(and(gte(equipmentListings.createdAt, cutoff)));

  const out: ListingShape[] = [];
  for (const r of ml) {
    if (r.status && r.status !== "active" && r.status !== "approved" && r.status !== "published") continue;
    out.push({
      id: r.id,
      sourceTable: "marketplace_listings",
      title: r.title,
      description: r.description,
      price: r.price != null ? Number(r.price) : null,
      city: r.city,
      state: r.state,
      zipCode: r.zipCode,
      category: r.category,
      createdAt: r.createdAt,
    });
  }
  for (const r of el) {
    if (r.status && r.status !== "active" && r.status !== "available") continue;
    out.push({
      id: r.id,
      sourceTable: "equipment_listings",
      title: r.title,
      description: r.description,
      price: r.price != null ? Number(r.price) : null,
      city: r.city,
      state: r.state,
      zipCode: r.zipCode,
      category: r.category,
      createdAt: r.createdAt,
    });
  }
  return out;
}

export async function scanAndMatchDealAlerts(): Promise<ScanStats> {
  const stats: ScanStats = { buyBoxes: 0, listingsScanned: 0, newMatches: 0, emailsSent: 0, errors: 0 };

  const boxes = await db
    .select()
    .from(savedAlerts)
    .where(and(eq(savedAlerts.alertType, "deal_alert"), eq(savedAlerts.active, true)));

  if (boxes.length === 0) return stats;
  stats.buyBoxes = boxes.length;

  const listings = await loadRecentListings();
  stats.listingsScanned = listings.length;
  if (listings.length === 0) return stats;

  // Group new matches per user for digest email.
  type PendingMatch = {
    listing: ListingShape;
    score: number;
    reasons: string[];
    buyBoxId: number;
    buyBoxName: string;
  };
  const pendingByUser = new Map<string, { email: string; firstName: string | null; userId: string; matches: PendingMatch[] }>();

  for (const box of boxes) {
    try {
      const criteria = (box.criteria || {}) as BuyBoxCriteria;
      const buyBoxName = (criteria as any).name || `Buy Box #${box.id}`;

      for (const listing of listings) {
        const result = matches(listing, criteria);
        if (!result.match) continue;

        // Insert dedup'd via unique index — onConflictDoNothing.
        const inserted = await db
          .insert(dealAlertMatches)
          .values({
            buyBoxId: box.id,
            listingId: listing.id,
            sourceTable: listing.sourceTable,
            matchScore: result.score,
            matchReasons: result.reasons,
          })
          .onConflictDoNothing()
          .returning();

        if (inserted.length === 0) continue; // already matched previously
        stats.newMatches++;

        // Skip emailing if user opted out (no email on box and no user)
        if (!box.userId && !box.email) continue;

        let email = box.email;
        let firstName: string | null = null;
        const ownerKey = box.userId || `email:${box.email}`;

        if (box.userId) {
          const cached = pendingByUser.get(ownerKey);
          if (cached) {
            email = cached.email;
            firstName = cached.firstName;
          } else {
            const [u] = await db.select().from(users).where(eq(users.id, box.userId)).limit(1);
            if (u?.email) {
              email = u.email;
              firstName = u.firstName ?? null;
            }
          }
        }
        if (!email) continue;

        const bucket = pendingByUser.get(ownerKey) || {
          email,
          firstName,
          userId: box.userId || "",
          matches: [] as PendingMatch[],
        };
        bucket.matches.push({
          listing,
          score: result.score,
          reasons: result.reasons,
          buyBoxId: box.id,
          buyBoxName,
        });
        pendingByUser.set(ownerKey, bucket);
      }
    } catch (err: any) {
      stats.errors++;
      console.error(`[Deal Alerts] Box ${box.id} scan failed:`, err.message);
    }
  }

  // Dispatch one digest email per user covering all their new matches.
  for (const bucket of Array.from(pendingByUser.values())) {
    if (bucket.matches.length === 0) continue;
    const payload: DealAlertDigestPayload = {
      to: bucket.email,
      firstName: bucket.firstName,
      userId: bucket.userId,
      matches: bucket.matches.map(m => ({
        listingId: m.listing.id,
        sourceTable: m.listing.sourceTable,
        title: m.listing.title || "Untitled listing",
        city: m.listing.city,
        state: m.listing.state,
        price: m.listing.price,
        score: m.score,
        reasons: m.reasons,
        buyBoxName: m.buyBoxName,
      })),
    };
    const ok = await sendDealAlertDigestEmail(payload);
    if (ok) {
      stats.emailsSent++;
      // Companion SMS digest — short notice, opted-in users only.
      // Email remains the canonical channel; SMS is a "tap to open" nudge.
      try {
        const { sendDealAlertSms } = await import("../services/sms-notifications");
        const top = payload.matches[0];
        await sendDealAlertSms({
          userId: bucket.userId || null,
          email: bucket.email || null,
          matchCount: payload.matches.length,
          topMatchTitle: top?.title ?? null,
        });
      } catch (smsErr: any) {
        console.error("[Deal Alerts] SMS send failed:", smsErr?.message || smsErr);
      }
      // Mark notified
      const ids = bucket.matches.map(m => m.listing.id);
      await db
        .update(dealAlertMatches)
        .set({ notifiedAt: new Date() })
        .where(and(
          inArray(dealAlertMatches.buyBoxId, bucket.matches.map(m => m.buyBoxId)),
          inArray(dealAlertMatches.listingId, ids),
          isNull(dealAlertMatches.notifiedAt),
        ));
    }
  }

  return stats;
}

export async function runDealAlertScan(): Promise<void> {
  console.log("[Deal Alerts] Scanning new listings against active buy boxes…");
  try {
    const stats = await scanAndMatchDealAlerts();
    console.log(
      `[Deal Alerts] Done — boxes=${stats.buyBoxes} listings=${stats.listingsScanned} new=${stats.newMatches} emails=${stats.emailsSent} errors=${stats.errors}`,
    );
  } catch (err: any) {
    console.error("[Deal Alerts] Scan failed:", err.message);
  }
}
