export const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const PARTS_SUPPLIERS: Array<{ match: string[]; buy: string; catalog: string; label: string }> = [
  { match: ["dexter"], buy: AADVANTAGE_LINK, catalog: "https://www.dexter.com/support/parts", label: "AAdvantage" },
  { match: ["continental girbau", "continental"], buy: AADVANTAGE_LINK, catalog: "https://www.continentallaundry.com/support/parts", label: "AAdvantage" },
  { match: ["speed queen", "alliance"], buy: "https://www.partstown.com/speed-queen", catalog: "https://parts.alliancelaundry.com/speed-queen", label: "Parts Town" },
  { match: ["huebsch"], buy: "https://www.nortonsupply.com/unimac-parts", catalog: "https://www.unimac.com/support/parts", label: "Norton Supply" },
  { match: ["unimac"], buy: "https://www.nortonsupply.com/unimac-parts", catalog: "https://www.unimac.com/support/parts", label: "Norton Supply" },
  { match: ["ipso"], buy: "https://www.lowlaundry.com/ipso-parts", catalog: "https://www.ipso.com/support/parts", label: "Low Laundry" },
  { match: ["adc", "american dryer"], buy: "https://www.lowlaundry.com/adc-parts", catalog: "https://www.adclaundry.com/support/parts", label: "Low Laundry" },
  { match: ["electrolux", "wascomat"], buy: "https://www.partstown.com/electrolux", catalog: "https://www.electroluxprofessional.com/us/support/parts", label: "Parts Town" },
  { match: ["maytag"], buy: "https://www.partstown.com/maytag", catalog: "https://www.maytagcommerciallaundry.com/support/parts", label: "Parts Town" },
  { match: ["whirlpool"], buy: "https://www.lowlaundry.com/whirlpool-parts", catalog: "https://www.whirlpoolcommerciallaundry.com/support/parts", label: "Low Laundry" },
  { match: ["ge "], buy: "https://www.nortonsupply.com/ge-parts", catalog: "https://www.geappliances.com/support/parts", label: "Norton Supply" },
  { match: ["jensen"], buy: "https://www.goldcoinlaundry.com/jensen-parts", catalog: "https://www.jensen-group.com/support/parts", label: "Gold Coin Laundry" },
  { match: ["tolon"], buy: "https://www.partstown.com/tolon-parts", catalog: "https://www.tolon.com/support/parts", label: "Parts Town" },
  { match: ["lg"], buy: "https://www.lg.com/us/support/parts", catalog: "https://www.lg.com/us/support/parts", label: "LG Parts" },
];

export function getPartsBuyLink(manufacturer: string): { url: string; label: string } {
  const mfr = (manufacturer || "").toLowerCase();
  for (const supplier of PARTS_SUPPLIERS) {
    if (supplier.match.some(m => mfr.includes(m))) {
      return { url: supplier.buy, label: supplier.label };
    }
  }
  return { url: `https://www.partstown.com/?q=${encodeURIComponent(manufacturer)}`, label: "Parts Town" };
}

export function getPartsCatalogLink(manufacturer: string): { url: string; label: string } {
  const mfr = (manufacturer || "").toLowerCase();
  for (const supplier of PARTS_SUPPLIERS) {
    if (supplier.match.some(m => mfr.includes(m))) {
      return { url: supplier.catalog, label: supplier.label };
    }
  }
  return { url: `https://www.partstown.com/?q=${encodeURIComponent(manufacturer)}`, label: "Parts Town" };
}
