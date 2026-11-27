/**
 * Wizard → PlanInput normalization.
 *
 * The /laundromat-planner wizard collects equipment as `{type, capacity, quantity, unitCost, brand}`
 * but the server's PlanInput contract (server/laundromat-plan/types.ts) requires the richer
 * `{type, category, capacity, capacityLb, quantity, costEach, brand, heat?}` shape.
 *
 * This is the SINGLE source of truth for that translation. Both the client (before POSTing to
 * /api/laundromat-plan/generate or /checkout) and any future imports must use this helper.
 */

export type WizardMachineType =
  | "front_load_washer"
  | "top_load_washer"
  | "washer_extractor"
  | "tumble_dryer"
  | "stack_dryer"
  | "stack_washer_dryer";

export interface WizardEquipmentItem {
  id?: string;
  type: string;             // wizard machine-type string
  capacity: string;         // "20lb" | "30lb" | "40lb" | etc.
  quantity: number;
  unitCost?: number;
  brand?: string;
}

export interface WizardPlanPayload {
  address: string;
  lat?: number | null;
  lng?: number | null;
  state?: string | null;
  sqFt: number;
  propertyType: "lease" | "own";
  purchasePrice?: number;
  marketTier: "budget" | "value" | "standard" | "premium" | "luxury";
  avgVendPrice: number;
  equipment: WizardEquipmentItem[];
  buildOutPerSqFt: number;
  permits: number;
  signage: number;
  securityDeposit: number;
  plumbingElectrical: number;
  monthlyOpex: number;
  workingCapitalMonths: number;
  includeWdf?: boolean;
  wdfLbsPerDay?: number;
  wdfPricePerLb?: number;
  /** Optional dryer fuel preference for the whole project (defaults to gas) */
  dryerHeat?: "gas" | "electric";
}

function deriveCategory(type: string): "washer" | "dryer" | "combo" {
  const t = type.toLowerCase();
  if (t.includes("stack_washer_dryer") || t === "combo") return "combo";
  if (t.includes("dryer")) return "dryer";
  return "washer";
}

function parseCapacityLb(capacity: string): number {
  const m = String(capacity || "").match(/(\d+(?:\.\d+)?)/);
  if (!m) return 30; // sensible default — typical commercial size
  return parseFloat(m[1]);
}

export function normalizeWizardPayload(raw: WizardPlanPayload) {
  const dryerHeat: "gas" | "electric" = raw.dryerHeat || "gas";
  return {
    address: raw.address,
    lat: raw.lat ?? null,
    lng: raw.lng ?? null,
    state: raw.state ?? null,
    sqFt: raw.sqFt,
    propertyType: raw.propertyType,
    purchasePrice: raw.purchasePrice,
    marketTier: raw.marketTier,
    avgVendPrice: raw.avgVendPrice,
    equipment: (raw.equipment || []).map((e) => {
      const category = deriveCategory(e.type);
      return {
        type: e.type,
        category,
        capacity: e.capacity,
        capacityLb: parseCapacityLb(e.capacity),
        quantity: e.quantity,
        brand: e.brand,
        costEach: e.unitCost,
        ...(category === "dryer" || category === "combo" ? { heat: dryerHeat } : {}),
      };
    }),
    buildOutPerSqFt: raw.buildOutPerSqFt,
    permits: raw.permits,
    signage: raw.signage,
    securityDeposit: raw.securityDeposit,
    plumbingElectrical: raw.plumbingElectrical,
    monthlyOpex: raw.monthlyOpex,
    workingCapitalMonths: raw.workingCapitalMonths,
    includeWdf: raw.includeWdf,
    wdfLbsPerDay: raw.wdfLbsPerDay,
    wdfPricePerLb: raw.wdfPricePerLb,
  };
}
