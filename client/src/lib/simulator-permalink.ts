/**
 * Deal Simulator permalinks.
 *
 * Two encoding modes share one URL:
 *
 *   1) Compact prefill — human-readable query params (address, price, rent,
 *      revenue, sqft, cleanbi, sample, ownerOp). This is what CLEANBI → Sim
 *      handoff uses and what 95% of users paste into chat.
 *
 *   2) Full snapshot — a base64url-encoded JSON blob of the entire
 *      SimulationInput, in the `?s=` param. Reproduces the run exactly,
 *      including the machine layout and sensitivity adjustments. Used by
 *      the "Copy share link" button after the user has tweaked sliders.
 *
 * On simulator mount, full snapshots win over compact prefill if both are
 * present.
 */
import type { SimulationInput } from "@shared/simulator-types";

export interface CompactPrefill {
  address?: string;
  sqft?: number;
  price?: number;       // totalInvestment
  rent?: number;        // rentPerSqFtAnnual
  revenue?: number;     // listing's stated annual revenue (informational)
  cleanbi?: number;
  vend?: number;        // avgVendPrice
  debt?: number;        // annualDebtService
  ownerOp?: boolean;
  sample?: string;      // brooklyn-3000 | vegas-1800 | etc.
}

/** Base64url-encode a string (no padding). */
function b64urlEncode(s: string): string {
  if (typeof window === "undefined") {
    return Buffer.from(s, "utf8").toString("base64")
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  return btoa(unescape(encodeURIComponent(s)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(s: string): string {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const std = s.replace(/-/g, "+").replace(/_/g, "/") + pad;
  if (typeof window === "undefined") {
    return Buffer.from(std, "base64").toString("utf8");
  }
  try {
    return decodeURIComponent(escape(atob(std)));
  } catch {
    return "";
  }
}

/**
 * Build the canonical share URL for a full simulator run. Returns a
 * relative path so the caller can prepend the origin themselves (lets
 * the same util work in SSR and client contexts).
 */
export function buildFullShareUrl(input: SimulationInput, basePath = "/simulator"): string {
  const json = JSON.stringify(input);
  const encoded = b64urlEncode(json);
  return `${basePath}?s=${encoded}`;
}

/**
 * Build a compact prefill URL. Used by CLEANBI handoff and the lightweight
 * "share this listing" flow that doesn't need to carry the full machine
 * layout.
 */
export function buildPrefillUrl(p: CompactPrefill, basePath = "/simulator"): string {
  const qs = new URLSearchParams();
  if (p.address) qs.set("address", p.address);
  if (p.sqft != null) qs.set("sqft", String(Math.round(p.sqft)));
  if (p.price != null) qs.set("price", String(Math.round(p.price)));
  if (p.rent != null) qs.set("rent", String(p.rent));
  if (p.revenue != null) qs.set("revenue", String(Math.round(p.revenue)));
  if (p.cleanbi != null) qs.set("cleanbi", String(Math.round(p.cleanbi)));
  if (p.vend != null) qs.set("vend", String(p.vend));
  if (p.debt != null) qs.set("debt", String(Math.round(p.debt)));
  if (p.ownerOp) qs.set("ownerOp", "1");
  if (p.sample) qs.set("sample", p.sample);
  const s = qs.toString();
  return s ? `${basePath}?${s}` : basePath;
}

/** Parse a `?s=` snapshot. Returns null if missing / malformed. */
export function parseFullSnapshot(search: string): SimulationInput | null {
  const params = new URLSearchParams(search);
  const s = params.get("s");
  if (!s) return null;
  const json = b64urlDecode(s);
  if (!json) return null;
  try {
    const parsed = JSON.parse(json);
    // Minimum-viable shape check — engine will validate the rest.
    if (parsed && typeof parsed === "object" && "addressLabel" in parsed
        && "machines" in parsed && Array.isArray(parsed.machines)) {
      return parsed as SimulationInput;
    }
    return null;
  } catch {
    return null;
  }
}

/** Parse compact prefill params. All fields optional. */
export function parseCompactPrefill(search: string): CompactPrefill {
  const params = new URLSearchParams(search);
  const num = (k: string): number | undefined => {
    const v = params.get(k);
    if (v == null) return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };
  return {
    address: params.get("address") ?? undefined,
    sqft: num("sqft"),
    price: num("price"),
    rent: num("rent"),
    revenue: num("revenue"),
    cleanbi: num("cleanbi"),
    vend: num("vend"),
    debt: num("debt"),
    ownerOp: params.get("ownerOp") === "1",
    sample: params.get("sample") ?? undefined,
  };
}
