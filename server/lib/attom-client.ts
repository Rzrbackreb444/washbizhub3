/**
 * ATTOM Data API client — real property records.
 *
 * Single-purpose: one HTTP call to ATTOM's `expandedprofile` endpoint
 * returns property + assessment + sale + AVM in one shot. That's the
 * trial-quota-efficient way to fetch everything we display on the
 * Acquisition Memo property dossier without burning four endpoints per
 * address.
 *
 * Auth: header `apikey: <ATTOM_API_KEY>`. Plan controls what fields are
 * returned — trial gives us property + assessment + sale; AVM may be
 * gated. We tolerate any subset and surface what we get.
 *
 * Caching: 30-day in-memory cache keyed by normalized address. Property
 * records change rarely; aggressive caching preserves the trial quota
 * across repeat memo generations of the same address.
 *
 * Failure model: returns null on any non-success path so the caller can
 * fall through to the Census-derived estimate. Never throws to the
 * caller — this is a cost-managed external dependency, not a hard
 * requirement for memo generation.
 *
 * Docs: https://api.developer.attomdata.com/docs
 */

export interface AttomDossierSale {
  saleDate: string | null;
  salePrice: number | null;
  saleType: string | null;
  buyer: string | null;
  seller: string | null;
}

export interface AttomDossierAssessment {
  assessedValueTotal: number | null;
  marketValueTotal: number | null;
  taxAmount: number | null;
  taxYear: number | null;
}

export interface AttomDossierBuilding {
  yearBuilt: number | null;
  buildingSqFt: number | null;
  lotSizeSqFt: number | null;
  stories: number | null;
  propertyType: string | null;
  propertyClass: string | null;
  zoning: string | null;
}

export interface AttomDossierOwner {
  ownerName: string | null;
  ownerOccupied: boolean | null;
  mailingAddress: string | null;
}

export interface AttomDossierAvm {
  estimatedValue: number | null;
  estimateLow: number | null;
  estimateHigh: number | null;
  confidenceScore: number | null;
}

export interface AttomDossier {
  attomId: number | null;
  building: AttomDossierBuilding;
  assessment: AttomDossierAssessment;
  owner: AttomDossierOwner;
  lastSale: AttomDossierSale;
  saleHistory: AttomDossierSale[];
  avm: AttomDossierAvm | null;
  fetchedAt: string;
}

const ATTOM_BASE = "https://api.gateway.attomdata.com/propertyapi/v1.0.0";
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const FETCH_TIMEOUT_MS = 8000;

const dossierCache = new Map<string, { data: AttomDossier | null; expires: number }>();

function normalizeAddressKey(address1: string, address2: string): string {
  return `${address1}::${address2}`.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Split a one-line postal address into ATTOM's required two-line shape:
 *   address1 = street ("123 Main St")
 *   address2 = locality + region + postal ("Brooklyn, NY 11221")
 *
 * Conservative split — if we can't reliably identify the boundary we
 * return the original string as address1 and an empty address2; ATTOM
 * tolerates this for many records.
 */
export function splitAddressForAttom(full: string): { address1: string; address2: string } {
  const cleaned = String(full || "").trim().replace(/\s+/g, " ");
  if (!cleaned) return { address1: "", address2: "" };
  // Most US addresses come back from Google as "street, city, ST zip"
  const parts = cleaned.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 3) {
    const address1 = parts[0];
    const address2 = parts.slice(1).join(", ").replace(/, USA$/i, "").trim();
    return { address1, address2 };
  }
  if (parts.length === 2) {
    return { address1: parts[0], address2: parts[1] };
  }
  return { address1: cleaned, address2: "" };
}

function num(v: any): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function str(v: any): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s.length === 0 ? null : s;
}

function pickSale(s: any): AttomDossierSale {
  return {
    saleDate: str(s?.saleTransDate || s?.saleSearchDate || s?.transactionDate),
    salePrice: num(s?.amount?.saleAmt || s?.saleAmt || s?.saleAmount),
    saleType: str(s?.saleAmountData?.saleAmtCurr || s?.saleType || s?.amount?.saleTransType),
    buyer: str(s?.buyerName || s?.salesTransaction?.buyerName),
    seller: str(s?.sellerName || s?.salesTransaction?.sellerName),
  };
}

/**
 * Fetch full property dossier for a single address. Returns null on
 * any error or 404 so the caller can fall back to the Census estimate.
 *
 * Cached negative results (null) for 24h instead of 30d so a transient
 * ATTOM outage doesn't lock us out of the address for a month.
 */
export async function fetchAttomDossier(fullAddress: string): Promise<AttomDossier | null> {
  const apiKey = process.env.ATTOM_API_KEY;
  if (!apiKey) return null;

  const { address1, address2 } = splitAddressForAttom(fullAddress);
  if (!address1) return null;

  const key = normalizeAddressKey(address1, address2);
  const cached = dossierCache.get(key);
  if (cached && cached.expires > Date.now()) return cached.data;

  const url = `${ATTOM_BASE}/property/expandedprofile?address1=${encodeURIComponent(address1)}&address2=${encodeURIComponent(address2)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      headers: {
        apikey: apiKey,
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      // 404 = address not in ATTOM's index. Cache negative for 24h.
      const negativeTtl = res.status === 404 ? 24 * 60 * 60 * 1000 : 60 * 60 * 1000;
      dossierCache.set(key, { data: null, expires: Date.now() + negativeTtl });
      console.warn(`[attom] HTTP ${res.status} for ${address1}, ${address2}`);
      return null;
    }

    const data: any = await res.json();
    const property = data?.property?.[0];
    if (!property) {
      dossierCache.set(key, { data: null, expires: Date.now() + 24 * 60 * 60 * 1000 });
      return null;
    }

    const summary = property.summary || {};
    const building = property.building || {};
    const buildingSize = building.size || {};
    const buildingSummary = building.summary || {};
    const lot = property.lot || {};
    const assessment = property.assessment || {};
    const assessed = assessment.assessed || {};
    const market = assessment.market || {};
    const tax = assessment.tax || {};
    const owner = assessment.owner || property.owner || {};
    const ownerMailing = owner?.mailingAddressOneLine || owner?.mailingAddress?.oneLine;
    const sale = property.sale || {};
    const avm = property.avm || data?.avm?.[0];

    // Owner naming: ATTOM exposes either an individual (firstNameAndMi + lastName)
    // or a corporate entity (lastName holds the entity name, with corporateindicator='Y').
    // Try the explicit fullName first, then a personal-name composition, then fall
    // back to the lastName field as the catch-all (which holds entity names too).
    const composedPersonal = [owner?.owner1?.firstNameAndMi, owner?.owner1?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();
    const ownerName =
      str(owner?.owner1?.fullName) ||
      str(composedPersonal) ||
      str(owner?.owner1?.lastName) ||
      null;

    // ATTOM exposes ownership history as `salestransactionhistory` on some
    // plans. Tolerate either single-sale-only or full history responses.
    const historyRaw: any[] = Array.isArray(property.salestransactionhistory)
      ? property.salestransactionhistory
      : Array.isArray(data?.salestransactionhistory)
      ? data.salestransactionhistory
      : [];
    const saleHistory = historyRaw.slice(0, 5).map(pickSale).filter((s) => s.saleDate || s.salePrice);

    const dossier: AttomDossier = {
      attomId: num(property.identifier?.attomId),
      building: {
        yearBuilt: num(buildingSummary.yearbuilt || building.yearbuilt),
        buildingSqFt: num(buildingSize.bldgsize || buildingSize.universalsize || buildingSize.livingsize),
        lotSizeSqFt: num(lot.lotsize2 || (lot.lotsize1 ? Number(lot.lotsize1) * 43560 : null)),
        stories: num(buildingSummary.levels || building.summary?.storyCount),
        propertyType: str(summary.proptype || summary.propertyType || buildingSummary.proptype),
        propertyClass: str(summary.propclass || summary.propertyClass),
        zoning: str(lot.zoningType || summary.legal1 || lot.siteZoningIdent),
      },
      assessment: {
        assessedValueTotal: num(assessed.assdttlvalue),
        marketValueTotal: num(market.mktttlvalue),
        taxAmount: num(tax.taxamt),
        taxYear: num(tax.taxyear),
      },
      owner: {
        ownerName,
        ownerOccupied: owner?.absenteeownerstatus === "O" ? true
          : owner?.absenteeownerstatus === "A" ? false
          : null,
        mailingAddress: str(ownerMailing),
      },
      lastSale: pickSale(sale),
      saleHistory,
      avm: avm ? {
        estimatedValue: num(avm.amount?.value),
        estimateLow: num(avm.amount?.low),
        estimateHigh: num(avm.amount?.high),
        confidenceScore: num(avm.amount?.confidenceScore || avm.eventDate?.confidence),
      } : null,
      fetchedAt: new Date().toISOString(),
    };

    dossierCache.set(key, { data: dossier, expires: Date.now() + CACHE_TTL_MS });
    console.log(
      `🏛️  ATTOM dossier: ${address1} → built ${dossier.building.yearBuilt ?? "?"}, ` +
      `${dossier.building.buildingSqFt?.toLocaleString() ?? "?"} sqft, ` +
      `last sale ${dossier.lastSale.salePrice ? "$" + dossier.lastSale.salePrice.toLocaleString() : "—"} ` +
      `(${dossier.lastSale.saleDate ?? "—"})`,
    );
    return dossier;
  } catch (err: any) {
    if (err?.name === "AbortError") {
      console.warn(`[attom] timeout for ${address1}, ${address2}`);
    } else {
      console.warn(`[attom] error:`, err?.message || err);
    }
    dossierCache.set(key, { data: null, expires: Date.now() + 60 * 60 * 1000 });
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Test-only: inspect the cache. Not exported in the public surface used
 * by routes, but available for monitoring endpoints.
 */
export function getAttomCacheStats(): { entries: number; hits: number } {
  return { entries: dossierCache.size, hits: 0 };
}
