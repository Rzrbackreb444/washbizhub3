import { db } from "./db";
import { savedSearches, savedSearchAlerts, listings, users, newsletterSubscribers } from "@shared/schema";
import { eq, and, gt, isNull, or, inArray, notInArray } from "drizzle-orm";
import { sendEmail } from "./resend-client";

interface SearchFilters {
  priceMin?: number;
  priceMax?: number;
  region?: string;
  state?: string;
  city?: string;
  businessType?: string;
  country?: string;
}

function listingMatchesFilters(listing: typeof listings.$inferSelect, filters: SearchFilters): boolean {
  if (filters.priceMin !== undefined && filters.priceMin > 0) {
    const price = parseFloat(listing.priceInUSD || listing.priceOriginal || "0");
    if (price < filters.priceMin) return false;
  }
  if (filters.priceMax !== undefined && filters.priceMax > 0) {
    const price = parseFloat(listing.priceInUSD || listing.priceOriginal || "0");
    if (price > filters.priceMax) return false;
  }
  const region = filters.region || filters.state;
  if (region) {
    const listingRegion = (listing.region || "").toLowerCase();
    if (!listingRegion.includes(region.toLowerCase())) return false;
  }
  if (filters.city) {
    const listingCity = (listing.city || "").toLowerCase();
    if (!listingCity.includes(filters.city.toLowerCase())) return false;
  }
  if (filters.businessType && filters.businessType !== "any") {
    if (listing.businessType !== filters.businessType) return false;
  }
  return true;
}

function buildAlertEmail(
  searchName: string,
  matchedListings: (typeof listings.$inferSelect)[],
  userEmail: string
): string {
  const listingCards = matchedListings.slice(0, 5).map(listing => {
    const price = listing.priceOriginal
      ? `$${Number(listing.priceOriginal).toLocaleString()}`
      : "Price on Request";
    const location = [listing.city, listing.region].filter(Boolean).join(", ");
    return `
      <div style="background: #0d1f38; border: 1px solid #C8A661/30; border-radius: 8px; padding: 16px; margin-bottom: 12px;">
        <h3 style="color: #C8A661; font-size: 16px; margin: 0 0 6px;">${listing.title}</h3>
        <p style="color: #ffffff99; font-size: 13px; margin: 0 0 4px;">${location}</p>
        <p style="color: #ffffff; font-size: 18px; font-weight: 700; margin: 0 0 10px;">${price}</p>
        <a href="https://washbizhub.com/listings/${listing.id}" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 8px 18px; border-radius: 5px; text-decoration: none; font-weight: 700; font-size: 13px;">
          View Listing
        </a>
      </div>
    `;
  }).join("");

  const moreCount = matchedListings.length > 5 ? matchedListings.length - 5 : 0;

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0A1628; color: #ffffff; padding: 0;">
      <div style="padding: 32px 28px; text-align: center; border-bottom: 2px solid #C8A661;">
        <h1 style="color: #C8A661; font-size: 24px; margin: 0 0 6px;">WashBizHub</h1>
        <p style="color: #ffffff66; font-size: 13px; margin: 0;">Listing Alert</p>
      </div>
      <div style="padding: 28px;">
        <h2 style="color: #ffffff; font-size: 20px; margin: 0 0 8px;">New Matches for "${searchName}"</h2>
        <p style="color: #ffffffcc; font-size: 14px; line-height: 1.6; margin: 0 0 20px;">
          ${matchedListings.length} new listing${matchedListings.length !== 1 ? "s" : ""} match${matchedListings.length === 1 ? "es" : ""} your saved search.
        </p>
        ${listingCards}
        ${moreCount > 0 ? `
          <div style="text-align: center; margin: 16px 0;">
            <a href="https://washbizhub.com/marketplace" style="color: #C8A661; font-size: 14px; text-decoration: underline;">
              + ${moreCount} more listings — View all matches
            </a>
          </div>
        ` : ""}
        <div style="text-align: center; margin: 24px 0;">
          <a href="https://washbizhub.com/marketplace" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 12px 28px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 14px;">
            Browse All Listings
          </a>
        </div>
      </div>
      <div style="padding: 16px 28px; border-top: 1px solid #ffffff15; text-align: center;">
        <p style="color: #ffffff44; font-size: 11px; margin: 0;">
          You're receiving this because you saved a search on WashBizHub.<br/>
          <a href="https://washbizhub.com/settings" style="color: #ffffff44;">Manage saved searches</a> · 
          <a href="https://washbizhub.com/api/newsletter/unsubscribe?email=${encodeURIComponent(userEmail)}" style="color: #ffffff44;">Unsubscribe</a>
        </p>
      </div>
    </div>
  `;
}

async function getUserEmail(userId: string): Promise<string | null> {
  try {
    const [user] = await db.select({ email: users.email }).from(users).where(eq(users.id, userId)).limit(1);
    return user?.email || null;
  } catch {
    return null;
  }
}

export async function processListingAlerts(): Promise<{ processed: number; sent: number; dryRun?: boolean }> {
  const now = new Date();
  let sent = 0;
  let processed = 0;

  const activeSavedSearches = await db.select().from(savedSearches)
    .where(and(
      eq(savedSearches.isActive, true),
      or(
        eq(savedSearches.alertFrequency, "instant"),
        eq(savedSearches.alertFrequency, "daily"),
        eq(savedSearches.alertFrequency, "weekly"),
      )
    ));

  const cutoffHours: Record<string, number> = {
    instant: 1,
    daily: 24,
    weekly: 168,
  };

  for (const search of activeSavedSearches) {
    processed++;
    const freq = search.alertFrequency as string;
    const hours = cutoffHours[freq] || 24;
    const cutoff = new Date(now.getTime() - hours * 60 * 60 * 1000);

    const sinceDate = search.lastNotifiedAt && search.lastNotifiedAt > cutoff
      ? search.lastNotifiedAt
      : cutoff;

    const recentListings = await db.select().from(listings)
      .where(and(
        eq(listings.status, "active"),
        gt(listings.createdAt, sinceDate)
      ));

    if (recentListings.length === 0) continue;

    const filters = (search.filters || {}) as SearchFilters;
    const matchedListings = recentListings.filter(l => listingMatchesFilters(l, filters));

    if (matchedListings.length === 0) continue;

    const existingAlerts = await db.select({ listingId: savedSearchAlerts.listingId })
      .from(savedSearchAlerts)
      .where(and(
        eq(savedSearchAlerts.savedSearchId, search.id),
        inArray(savedSearchAlerts.listingId, matchedListings.map(l => l.id))
      ));

    const alreadyNotified = new Set(existingAlerts.map(a => a.listingId));
    const newMatches = matchedListings.filter(l => !alreadyNotified.has(l.id));

    if (newMatches.length === 0) continue;

    const userEmail = await getUserEmail(search.userId);
    if (!userEmail) continue;

    try {
      await sendEmail({
        to: userEmail,
        subject: `${newMatches.length} New Match${newMatches.length !== 1 ? "es" : ""} for "${search.name}"`,
        html: buildAlertEmail(search.name, newMatches, userEmail),
      });

      await db.insert(savedSearchAlerts).values(
        newMatches.map(l => ({ savedSearchId: search.id, listingId: l.id }))
      ).onConflictDoNothing();

      await db.update(savedSearches)
        .set({ lastNotifiedAt: now, lastMatchCount: newMatches.length, updatedAt: now })
        .where(eq(savedSearches.id, search.id));

      sent++;
    } catch (err) {
      console.error(`[listing-alerts] Failed to send alert for search ${search.id}:`, err);
    }
  }

  return { processed, sent };
}

export async function dryRunListingAlerts(): Promise<{ processed: number; wouldSend: number; matches: { searchName: string; matchCount: number }[] }> {
  const now = new Date();
  let processed = 0;
  let wouldSend = 0;
  const matches: { searchName: string; matchCount: number }[] = [];

  const activeSavedSearches = await db.select().from(savedSearches)
    .where(and(
      eq(savedSearches.isActive, true),
      or(
        eq(savedSearches.alertFrequency, "instant"),
        eq(savedSearches.alertFrequency, "daily"),
        eq(savedSearches.alertFrequency, "weekly"),
      )
    ));

  for (const search of activeSavedSearches) {
    processed++;
    const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const sinceDate = search.lastNotifiedAt || cutoff;

    const recentListings = await db.select().from(listings)
      .where(and(eq(listings.status, "active"), gt(listings.createdAt, sinceDate)));

    const filters = (search.filters || {}) as SearchFilters;
    const matchedListings = recentListings.filter(l => listingMatchesFilters(l, filters));

    if (matchedListings.length > 0) {
      wouldSend++;
      matches.push({ searchName: search.name, matchCount: matchedListings.length });
    }
  }

  return { processed, wouldSend, matches };
}
