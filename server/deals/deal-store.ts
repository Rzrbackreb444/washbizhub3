import crypto from "crypto";
import { db } from "../db";
import { deals, type Deal, type InsertDeal } from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";

// Forward-only gauntlet stages. "passed" is expressed via status, not stage.
const STAGE_ORDER = ["scored", "simulated", "memo", "sba", "closing", "owned"] as const;
export type DealStage = (typeof STAGE_ORDER)[number];

export function stageRank(stage: string | null | undefined): number {
  const i = STAGE_ORDER.indexOf((stage ?? "scored") as DealStage);
  return i === -1 ? 0 : i;
}

// Returns the later of two stages so a deal never moves backward.
export function maxStage(current: string | null | undefined, next: string | null | undefined): string {
  return stageRank(next) > stageRank(current) ? (next as string) : (current ?? "scored");
}

export function normalizeAddressKey(address: string): string {
  return address.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 255);
}

// Lifecycle kind for a deal/project. Mirrors ConsultationKind in the advisor
// engine, but kept local so the data layer doesn't depend on the AI engine.
export type DealKind = "acquisition" | "new-build" | "retool" | "lease" | "operate" | "sell";

export function generateShareToken(): string {
  return crypto.randomBytes(16).toString("hex");
}

export interface UpsertDealInput {
  userId: string;
  address: string;
  kind?: DealKind;
  name?: string | null;
  lat?: number | null;
  lng?: number | null;
  stage?: string;
  cleanbiScore?: number | null;
  cleanbiGrade?: string | null;
  cleanbiData?: unknown;
  askingPrice?: number | null;
  monthlyRent?: number | null;
  annualRevenue?: number | null;
  // Tool linkage — set as a deal accrues each Gauntlet step.
  simulatorData?: unknown;
  memoId?: number | null;
  memoSlug?: string | null;
  memoStatus?: string | null;
  hasSbaPack?: boolean | null;
  sbaOrderId?: number | null;
  // The WashBizHub Consultation — advisory verdict for this project (any kind).
  consultationVerdict?: unknown;
  consultationData?: unknown;
  // Kind-specific tool bridges.
  planId?: number | null;
  planData?: unknown;
  retoolData?: unknown;
  leaseData?: unknown;
}

// Create or non-destructively merge a deal keyed on (userId, normalized address).
// Never downgrades stage; only fills provided fields.
export async function upsertDealByAddress(input: UpsertDealInput): Promise<Deal> {
  const addressKey = normalizeAddressKey(input.address);
  const now = new Date();
  const existing = await db
    .select()
    .from(deals)
    .where(and(eq(deals.userId, input.userId), eq(deals.addressKey, addressKey)));

  if (existing[0]) {
    const cur = existing[0];
    const patch: Record<string, unknown> = { updatedAt: now };
    if (input.stage) patch.stage = maxStage(cur.stage, input.stage);
    if (input.name != null) patch.name = input.name;
    if (input.lat != null) patch.lat = input.lat;
    if (input.lng != null) patch.lng = input.lng;
    if (input.cleanbiScore != null) {
      patch.cleanbiScore = input.cleanbiScore;
      patch.scoredAt = now;
    }
    if (input.cleanbiGrade != null) patch.cleanbiGrade = input.cleanbiGrade;
    if (input.cleanbiData != null) patch.cleanbiData = input.cleanbiData;
    if (input.askingPrice != null) patch.askingPrice = input.askingPrice;
    if (input.monthlyRent != null) patch.monthlyRent = input.monthlyRent;
    if (input.annualRevenue != null) patch.annualRevenue = input.annualRevenue;
    if (input.simulatorData != null) {
      patch.simulatorData = input.simulatorData;
      patch.simulatedAt = now;
    }
    if (input.memoId != null) patch.memoId = input.memoId;
    if (input.memoSlug != null) patch.memoSlug = input.memoSlug;
    if (input.memoStatus != null) patch.memoStatus = input.memoStatus;
    if (input.hasSbaPack != null) patch.hasSbaPack = input.hasSbaPack;
    if (input.sbaOrderId != null) patch.sbaOrderId = input.sbaOrderId;
    // Kind only advances on explicit set (never silently reverts to acquisition).
    if (input.kind != null) patch.kind = input.kind;
    if (input.consultationVerdict != null) {
      patch.consultationVerdict = input.consultationVerdict;
      patch.consultationData = input.consultationData ?? cur.consultationData;
      patch.consultedAt = now;
    }
    if (input.planId != null) patch.planId = input.planId;
    if (input.planData != null) {
      patch.planData = input.planData;
      patch.plannedAt = now;
    }
    if (input.retoolData != null) {
      patch.retoolData = input.retoolData;
      patch.retooledAt = now;
    }
    if (input.leaseData != null) {
      patch.leaseData = input.leaseData;
      patch.leaseGradedAt = now;
    }
    const [updated] = await db.update(deals).set(patch).where(eq(deals.id, cur.id)).returning();
    return updated;
  }

  try {
    const [created] = await db
      .insert(deals)
      .values({
        userId: input.userId,
        address: input.address,
        addressKey,
        kind: input.kind ?? "acquisition",
        name: input.name ?? null,
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        stage: input.stage ?? "scored",
        cleanbiScore: input.cleanbiScore ?? null,
        cleanbiGrade: input.cleanbiGrade ?? null,
        cleanbiData: (input.cleanbiData as InsertDeal["cleanbiData"]) ?? null,
        scoredAt: input.cleanbiScore != null ? now : null,
        askingPrice: input.askingPrice ?? null,
        monthlyRent: input.monthlyRent ?? null,
        annualRevenue: input.annualRevenue ?? null,
        simulatorData: (input.simulatorData as InsertDeal["simulatorData"]) ?? null,
        simulatedAt: input.simulatorData != null ? now : null,
        memoId: input.memoId ?? null,
        memoSlug: input.memoSlug ?? null,
        memoStatus: input.memoStatus ?? null,
        hasSbaPack: input.hasSbaPack ?? false,
        sbaOrderId: input.sbaOrderId ?? null,
        // Consultation + kind-specific tool bridges (persist on first create too).
        consultationVerdict: (input.consultationVerdict as InsertDeal["consultationVerdict"]) ?? null,
        consultationData: (input.consultationData as InsertDeal["consultationData"]) ?? null,
        consultedAt: input.consultationVerdict != null ? now : null,
        planId: input.planId ?? null,
        planData: (input.planData as InsertDeal["planData"]) ?? null,
        plannedAt: input.planData != null ? now : null,
        retoolData: (input.retoolData as InsertDeal["retoolData"]) ?? null,
        retooledAt: input.retoolData != null ? now : null,
        leaseData: (input.leaseData as InsertDeal["leaseData"]) ?? null,
        leaseGradedAt: input.leaseData != null ? now : null,
      })
      .returning();
    return created;
  } catch (err) {
    // Lost a race on the unique (userId, addressKey) index — merge instead.
    const retry = await db
      .select()
      .from(deals)
      .where(and(eq(deals.userId, input.userId), eq(deals.addressKey, addressKey)));
    if (retry[0]) {
      return upsertDealByAddress(input);
    }
    throw err;
  }
}

export async function getDeal(id: number, userId: string): Promise<Deal | undefined> {
  const r = await db.select().from(deals).where(and(eq(deals.id, id), eq(deals.userId, userId)));
  return r[0];
}

export async function getUserDeals(userId: string): Promise<Deal[]> {
  return db.select().from(deals).where(eq(deals.userId, userId)).orderBy(desc(deals.updatedAt));
}

export async function updateDeal(
  id: number,
  userId: string,
  patch: Partial<InsertDeal>,
): Promise<Deal | undefined> {
  let nextPatch: Record<string, unknown> = { ...patch };
  if (patch.stage) {
    const cur = await getDeal(id, userId);
    if (!cur) return undefined;
    nextPatch.stage = maxStage(cur.stage, patch.stage);
  }
  const [updated] = await db
    .update(deals)
    .set({ ...nextPatch, updatedAt: new Date() })
    .where(and(eq(deals.id, id), eq(deals.userId, userId)))
    .returning();
  return updated;
}

export async function getDealByShareToken(token: string): Promise<Deal | undefined> {
  const r = await db.select().from(deals).where(eq(deals.shareToken, token));
  return r[0];
}

export async function getShowcaseDeal(): Promise<Deal | undefined> {
  const r = await db
    .select()
    .from(deals)
    .where(eq(deals.isShowcase, true))
    .orderBy(desc(deals.updatedAt))
    .limit(1);
  return r[0];
}
