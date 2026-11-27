/**
 * Vertical Expert Pack Registry
 *
 * Add a new vertical here once its pack file (server/expert-packs/{vertical}.ts)
 * is built. The /vertical-explorer page and /api/vertical-bi/score endpoint
 * surface every registered pack automatically.
 */
import type { UseCaseId } from "../sitescore-use-cases";
import type { VerticalExpertPack } from "./types";
import { COFFEE_PACK } from "./coffee";
import { LAUNDROMAT_PACK } from "./laundromat";
import { OPL_PACK } from "./opl";
import { RESTAURANT_PACK } from "./restaurant";
import { AUTO_REPAIR_PACK } from "./auto_repair";
import { BODY_SHOP_PACK } from "./body_shop";
import { HOTEL_PACK } from "./hotel";
import { GYM_PACK } from "./gym";
import { DRY_CLEANER_PACK } from "./dry_cleaner";
import { SALON_PACK } from "./salon";
import { CONVENIENCE_STORE_PACK } from "./convenience_store";

const PACKS: Partial<Record<UseCaseId, VerticalExpertPack>> = {
  coffee: COFFEE_PACK,
  laundromat: LAUNDROMAT_PACK,
  opl: OPL_PACK,
  restaurant: RESTAURANT_PACK,
  auto_repair: AUTO_REPAIR_PACK,
  body_shop: BODY_SHOP_PACK,
  hotel: HOTEL_PACK,
  gym: GYM_PACK,
  dry_cleaner: DRY_CLEANER_PACK,
  salon: SALON_PACK,
  convenience_store: CONVENIENCE_STORE_PACK,
};

export function getExpertPack(vertical: UseCaseId): VerticalExpertPack | null {
  return PACKS[vertical] ?? null;
}

export function listExpertPacks(): VerticalExpertPack[] {
  return Object.values(PACKS).filter((p): p is VerticalExpertPack => !!p);
}

export function listSupportedVerticals(): Array<{ id: UseCaseId; brandName: string; tagline: string }> {
  return listExpertPacks().map((p) => ({
    id: p.vertical,
    brandName: p.brandName,
    tagline: p.tagline,
  }));
}

export type { VerticalExpertPack, VerticalFactor, VerticalBIResult, VerticalInputs } from "./types";
