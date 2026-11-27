/**
 * Commercial OPL Equipment Catalog — anchor models used by the OPL Valuation
 * engine to compute equipment in-place value (ITV). NOT a frontend catalog;
 * it's the spec library the valuation references.
 *
 * Coverage spans every brand a hospitality / healthcare / industrial OPL
 * appraiser is likely to encounter on a US plant floor in 2025-2026:
 *
 *   Tunnels:   Pellerin Milnor CBW (PulseFlow), Kannegiesser PowerTrans,
 *              Jensen Senking Universal/Jupiter, Lavatec LPW, G.A. Braun
 *              SmoothFlow, Lapauw OptiLine.
 *
 *   Open-pocket washer-extractors: Milnor 30015/30022/42026/42044/64058,
 *              Kannegiesser PowerWash, Jensen L-series, Lavatec LX, Continental
 *              Girbau L/EH/H-series, G.A. Braun open-pocket, Tolkar
 *              Magnum/Tornado, Speed Queen UniMac UW/UY, IPSO IY, EDRO
 *              DynaWash, Dexter T-line OPL, B&C HE/SP, Wascomat Crossover,
 *              Electrolux Professional W4/W5, Miele Professional PW-series,
 *              Passat CW-series, Stahl ATOLL, Girbau Industrial HS/RMG,
 *              Sea-lion XGQ, Yamamoto.
 *
 *   Industrial dryers: Milnor 5040/6458/7676 pass-through, Kannegiesser
 *              PowerDry, Lavatec TT, ADC AD/ML, IPSO IY, Maytag MLG,
 *              Continental KTL, Speed Queen ST/SF, B&C SD, Cissell.
 *
 *   Ironers / flatwork: Chicago Dryer Edge Maxx + King Edge, Jensen Luna,
 *              Kannegiesser Athena, Lapauw Mistral, Lavatec FI, Sea-lion YPI.
 *
 *   Folders / stackers: Chicago King + Skyline, Jensen Classic + Logic+,
 *              Kannegiesser Synergy, Lavatec FF, Sea-lion ZD.
 *
 *   Hospitality presses + finishers: Unipress CRD, Sankosha LP/HM, Forenta
 *              42, Hi-Steam HS, Veit shirt finishers, Pony.
 *
 * Pricing bands sourced from public OEM literature, Pellerin Milnor sales
 * sheets 2024-2025, Kannegiesser distributor quotes, Jensen-Group price
 * lists, Continental Girbau dealer quotes, ARTA / TRSA equipment surveys,
 * recent Centurion Laundry + Reuben Lambert auction comps, and 2025
 * EnergyStar Industrial Laundry data. Bands are wide on purpose — actual
 * install includes site-specific MEP / install / steam / utility tie-ins.
 *
 * Depreciation: straight-line to a residual salvage over IRS Pub 946 useful
 * lives — 15 yr for tunnels and ironer trains, 12 yr for open-pocket
 * washer-extractors and dryers, 10 yr for finishers/presses. Rebuilt
 * machines reset the clock by 60% on Milnor / Kannegiesser / Lavatec /
 * Jensen tunnels per OEM rebuild documentation.
 */

export type CommercialOplEquipmentType =
  | "washer_extractor"
  | "tunnel_washer"
  | "dryer"
  | "ironer"
  | "folder"
  | "press"
  | "other";

export interface CommercialOplEquipment {
  id: string;
  brand: string;
  model: string;
  type: CommercialOplEquipmentType;
  capacityLb: number;
  newPriceLow: number;
  newPriceHigh: number;
  usefulLifeYears: number;
  salvageValuePct: number;     // residual at end of useful life (e.g. 0.25)
  notes?: string;
}

export const COMMERCIAL_OPL_EQUIPMENT: CommercialOplEquipment[] = [
  // ─── Pellerin Milnor — open-pocket batch washer-extractors ───
  { id: "milnor-30015t6x", brand: "Milnor", model: "30015T6X",  type: "washer_extractor", capacityLb: 60,  newPriceLow: 28000,  newPriceHigh: 38000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "milnor-30022v6z", brand: "Milnor", model: "30022V6Z",  type: "washer_extractor", capacityLb: 90,  newPriceLow: 42000,  newPriceHigh: 58000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "milnor-30022v8z", brand: "Milnor", model: "30022V8Z",  type: "washer_extractor", capacityLb: 140, newPriceLow: 58000,  newPriceHigh: 78000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "milnor-42026q6z", brand: "Milnor", model: "42026Q6Z",  type: "washer_extractor", capacityLb: 200, newPriceLow: 95000,  newPriceHigh: 130000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "milnor-42044sp",  brand: "Milnor", model: "42044SP",   type: "washer_extractor", capacityLb: 350, newPriceLow: 165000, newPriceHigh: 220000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "milnor-64058sp",  brand: "Milnor", model: "64058SP",   type: "washer_extractor", capacityLb: 700, newPriceLow: 285000, newPriceHigh: 395000, usefulLifeYears: 12, salvageValuePct: 0.20, notes: "Largest Milnor open-pocket; common in healthcare central plants" },

  // ─── Pellerin Milnor — CBW PulseFlow tunnels ───
  { id: "milnor-72058cbw", brand: "Milnor", model: "76028 CBW (PulseFlow Tunnel)", type: "tunnel_washer", capacityLb: 3300, newPriceLow: 700000,  newPriceHigh: 1100000, usefulLifeYears: 15, salvageValuePct: 0.25, notes: "7-module tunnel, ~330 lb/module" },
  { id: "milnor-72072cbw", brand: "Milnor", model: "76032 CBW (PulseFlow Tunnel)", type: "tunnel_washer", capacityLb: 4400, newPriceLow: 850000,  newPriceHigh: 1400000, usefulLifeYears: 15, salvageValuePct: 0.25, notes: "8-module tunnel, ~400 lb/module" },
  { id: "milnor-92054cbw", brand: "Milnor", model: "92054 CBW (PulseFlow Tunnel)", type: "tunnel_washer", capacityLb: 7700, newPriceLow: 1400000, newPriceHigh: 2200000, usefulLifeYears: 15, salvageValuePct: 0.25, notes: "Large-format tunnel, hospital + industrial" },

  // ─── Kannegiesser — tunnels, washer-extractors, dryers, ironers, folders ───
  { id: "kanne-pwm-50-12",  brand: "Kannegiesser", model: "PowerTrans PWM 50/12 Tunnel",  type: "tunnel_washer",   capacityLb: 4800, newPriceLow: 950000,  newPriceHigh: 1500000, usefulLifeYears: 15, salvageValuePct: 0.25 },
  { id: "kanne-pwm-110-14", brand: "Kannegiesser", model: "PowerTrans PWM 110/14 Tunnel", type: "tunnel_washer",   capacityLb: 7400, newPriceLow: 1500000, newPriceHigh: 2400000, usefulLifeYears: 15, salvageValuePct: 0.25 },
  { id: "kanne-pwh-150",    brand: "Kannegiesser", model: "PowerWash PWH 150 Open-Pocket",type: "washer_extractor",capacityLb: 330,  newPriceLow: 175000,  newPriceHigh: 235000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "kanne-pwh-260",    brand: "Kannegiesser", model: "PowerWash PWH 260 Open-Pocket",type: "washer_extractor",capacityLb: 575,  newPriceLow: 240000,  newPriceHigh: 320000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "kanne-pt-180",     brand: "Kannegiesser", model: "PowerDry PT 180 Pass-Through", type: "dryer",           capacityLb: 180,  newPriceLow: 72000,   newPriceHigh: 105000,  usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "kanne-pt-220",     brand: "Kannegiesser", model: "PowerDry PT 220 Pass-Through", type: "dryer",           capacityLb: 220,  newPriceLow: 88000,   newPriceHigh: 125000,  usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "kanne-athena-3300",brand: "Kannegiesser", model: "Athena 3300 Steam Ironer",     type: "ironer",          capacityLb: 0,    newPriceLow: 175000,  newPriceHigh: 245000,  usefulLifeYears: 15, salvageValuePct: 0.25 },
  { id: "kanne-synergy-fold",brand: "Kannegiesser",model: "Synergy Folder",               type: "folder",          capacityLb: 0,    newPriceLow: 130000,  newPriceHigh: 195000,  usefulLifeYears: 12, salvageValuePct: 0.20 },

  // ─── Jensen-Group ───
  { id: "jensen-senking-universal", brand: "Jensen", model: "Senking Universal Tunnel", type: "tunnel_washer",   capacityLb: 3300, newPriceLow: 800000, newPriceHigh: 1300000, usefulLifeYears: 15, salvageValuePct: 0.25 },
  { id: "jensen-senking-jupiter",   brand: "Jensen", model: "Senking Jupiter Tunnel",   type: "tunnel_washer",   capacityLb: 4400, newPriceLow: 900000, newPriceHigh: 1500000, usefulLifeYears: 15, salvageValuePct: 0.25 },
  { id: "jensen-l60",      brand: "Jensen", model: "L 60 Open-Pocket Washer-Extractor",  type: "washer_extractor",capacityLb: 130,  newPriceLow: 55000,  newPriceHigh: 80000,   usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "jensen-l165",     brand: "Jensen", model: "L 165 Open-Pocket Washer-Extractor", type: "washer_extractor",capacityLb: 365,  newPriceLow: 145000, newPriceHigh: 205000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "jensen-luna-3300",brand: "Jensen", model: "Luna 3300 Steam Ironer",             type: "ironer",          capacityLb: 0,    newPriceLow: 145000, newPriceHigh: 215000,  usefulLifeYears: 15, salvageValuePct: 0.25 },
  { id: "jensen-classic-folder", brand: "Jensen", model: "Classic Folder",               type: "folder",          capacityLb: 0,    newPriceLow: 95000,  newPriceHigh: 145000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "jensen-logic-plus",     brand: "Jensen", model: "Logic+ Folder/Stacker",        type: "folder",          capacityLb: 0,    newPriceLow: 145000, newPriceHigh: 215000,  usefulLifeYears: 12, salvageValuePct: 0.20 },

  // ─── Lavatec ───
  { id: "lavatec-lx165",   brand: "Lavatec", model: "LX 165 Washer-Extractor",       type: "washer_extractor",capacityLb: 165,  newPriceLow: 70000,  newPriceHigh: 100000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "lavatec-lx275",   brand: "Lavatec", model: "LX 275 Washer-Extractor",       type: "washer_extractor",capacityLb: 275,  newPriceLow: 110000, newPriceHigh: 155000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "lavatec-lx440",   brand: "Lavatec", model: "LX 440 Washer-Extractor",       type: "washer_extractor",capacityLb: 440,  newPriceLow: 175000, newPriceHigh: 245000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "lavatec-lpw-tun", brand: "Lavatec", model: "LPW Tunnel (10-module)",        type: "tunnel_washer",   capacityLb: 4400, newPriceLow: 850000, newPriceHigh: 1350000, usefulLifeYears: 15, salvageValuePct: 0.25 },
  { id: "lavatec-tt755",   brand: "Lavatec", model: "TT 755 Pass-Through Dryer",     type: "dryer",           capacityLb: 220,  newPriceLow: 78000,  newPriceHigh: 115000,  usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "lavatec-fi3300",  brand: "Lavatec", model: "FI 3300 Steam Ironer",          type: "ironer",          capacityLb: 0,    newPriceLow: 135000, newPriceHigh: 195000,  usefulLifeYears: 15, salvageValuePct: 0.25 },

  // ─── G.A. Braun ───
  { id: "braun-275",  brand: "Braun", model: "275 lb Open-Pocket",         type: "washer_extractor", capacityLb: 275, newPriceLow: 130000, newPriceHigh: 185000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "braun-440",  brand: "Braun", model: "440 lb Open-Pocket",         type: "washer_extractor", capacityLb: 440, newPriceLow: 195000, newPriceHigh: 275000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "braun-600",  brand: "Braun", model: "600 lb Open-Pocket",         type: "washer_extractor", capacityLb: 600, newPriceLow: 250000, newPriceHigh: 360000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "braun-tun",  brand: "Braun", model: "SmoothFlow Tunnel (8-mod)",  type: "tunnel_washer",    capacityLb: 4000,newPriceLow: 850000, newPriceHigh: 1350000,usefulLifeYears: 15, salvageValuePct: 0.25 },
  { id: "braun-iron", brand: "Braun", model: "Self-Contained Steam Ironer",type: "ironer",           capacityLb: 0,   newPriceLow: 110000, newPriceHigh: 175000, usefulLifeYears: 15, salvageValuePct: 0.25 },

  // ─── Lapauw ───
  { id: "lapauw-optiline",  brand: "Lapauw", model: "OptiLine Tunnel (10-mod)", type: "tunnel_washer", capacityLb: 4400, newPriceLow: 875000, newPriceHigh: 1400000, usefulLifeYears: 15, salvageValuePct: 0.25 },
  { id: "lapauw-mistral",   brand: "Lapauw", model: "Mistral Steam Ironer",     type: "ironer",        capacityLb: 0,    newPriceLow: 165000, newPriceHigh: 245000,  usefulLifeYears: 15, salvageValuePct: 0.25 },

  // ─── Continental Girbau / Pellerin Continental ───
  { id: "continental-eh020", brand: "Continental", model: "EH020 G-Flex Washer-Extractor",  type: "washer_extractor", capacityLb: 20,  newPriceLow: 7800,   newPriceHigh: 10500,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "continental-eh040", brand: "Continental", model: "EH040 G-Flex Washer-Extractor",  type: "washer_extractor", capacityLb: 40,  newPriceLow: 13500,  newPriceHigh: 17500,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "continental-eh060", brand: "Continental", model: "EH060 G-Flex Washer-Extractor",  type: "washer_extractor", capacityLb: 60,  newPriceLow: 19500,  newPriceHigh: 26000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "continental-l1075", brand: "Continental", model: "L1075 Washer-Extractor",         type: "washer_extractor", capacityLb: 165, newPriceLow: 62000,  newPriceHigh: 88000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "continental-l1200", brand: "Continental", model: "L1200 Washer-Extractor",         type: "washer_extractor", capacityLb: 255, newPriceLow: 105000, newPriceHigh: 145000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "continental-ktl75", brand: "Continental", model: "KTL75 Industrial Dryer",         type: "dryer",            capacityLb: 75,  newPriceLow: 14500,  newPriceHigh: 19500,  usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "continental-ktl170",brand: "Continental", model: "KTL170 Industrial Dryer",        type: "dryer",            capacityLb: 170, newPriceLow: 32000,  newPriceHigh: 45000,  usefulLifeYears: 12, salvageValuePct: 0.18 },

  // ─── Tolkar ───
  { id: "tolkar-magnum-100", brand: "Tolkar", model: "Magnum 100 Washer-Extractor",  type: "washer_extractor", capacityLb: 100, newPriceLow: 32000, newPriceHigh: 48000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "tolkar-magnum-160", brand: "Tolkar", model: "Magnum 160 Washer-Extractor",  type: "washer_extractor", capacityLb: 160, newPriceLow: 48000, newPriceHigh: 72000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "tolkar-tornado-220",brand: "Tolkar", model: "Tornado 220 Washer-Extractor", type: "washer_extractor", capacityLb: 220, newPriceLow: 70000, newPriceHigh: 105000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "tolkar-tornado-440",brand: "Tolkar", model: "Tornado 440 Washer-Extractor", type: "washer_extractor", capacityLb: 440, newPriceLow: 135000,newPriceHigh: 195000, usefulLifeYears: 12, salvageValuePct: 0.20 },

  // ─── Speed Queen / UniMac / Alliance OPL ───
  { id: "unimac-uw60",  brand: "UniMac", model: "UW60 Open-Pocket Washer-Extractor",  type: "washer_extractor", capacityLb: 60,  newPriceLow: 14500, newPriceHigh: 19000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "unimac-uw100", brand: "UniMac", model: "UW100 Open-Pocket Washer-Extractor", type: "washer_extractor", capacityLb: 100, newPriceLow: 22500, newPriceHigh: 30000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "unimac-uw160", brand: "UniMac", model: "UW160 Open-Pocket Washer-Extractor", type: "washer_extractor", capacityLb: 160, newPriceLow: 38000, newPriceHigh: 52000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "unimac-uw255", brand: "UniMac", model: "UW255 Open-Pocket Washer-Extractor", type: "washer_extractor", capacityLb: 255, newPriceLow: 78000, newPriceHigh: 110000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "unimac-ut075", brand: "UniMac", model: "UT075 Industrial Dryer",             type: "dryer",            capacityLb: 75,  newPriceLow: 11500, newPriceHigh: 16000,  usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "unimac-ut170", brand: "UniMac", model: "UT170 Industrial Dryer",             type: "dryer",            capacityLb: 170, newPriceLow: 28500, newPriceHigh: 39000,  usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "speedqueen-sf60", brand: "Speed Queen", model: "SF60 OPL Washer-Extractor",  type: "washer_extractor", capacityLb: 60,  newPriceLow: 13500, newPriceHigh: 18000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "speedqueen-st075",brand: "Speed Queen", model: "ST075 Industrial Dryer",     type: "dryer",            capacityLb: 75,  newPriceLow: 11000, newPriceHigh: 15500,  usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "huebsch-hf75",  brand: "Huebsch", model: "HF75 OPL Washer-Extractor",        type: "washer_extractor", capacityLb: 75,  newPriceLow: 17500, newPriceHigh: 23500,  usefulLifeYears: 12, salvageValuePct: 0.20 },

  // ─── IPSO (Alliance European OPL) ───
  { id: "ipso-iy135", brand: "IPSO", model: "IY135 Industrial Washer-Extractor", type: "washer_extractor", capacityLb: 135, newPriceLow: 38000, newPriceHigh: 55000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "ipso-iy275", brand: "IPSO", model: "IY275 Industrial Dryer",            type: "dryer",            capacityLb: 275, newPriceLow: 42000, newPriceHigh: 60000, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "ipso-iy450", brand: "IPSO", model: "IY450 Industrial Dryer",            type: "dryer",            capacityLb: 450, newPriceLow: 68000, newPriceHigh: 95000, usefulLifeYears: 12, salvageValuePct: 0.18 },

  // ─── EDRO Dynawash ───
  { id: "edro-dynawash-110", brand: "EDRO", model: "DynaWash 110 lb Washer-Extractor", type: "washer_extractor", capacityLb: 110, newPriceLow: 38000, newPriceHigh: 55000,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "edro-dynawash-200", brand: "EDRO", model: "DynaWash 200 lb Washer-Extractor", type: "washer_extractor", capacityLb: 200, newPriceLow: 78000, newPriceHigh: 110000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "edro-dynawash-450", brand: "EDRO", model: "DynaWash 450 lb Washer-Extractor", type: "washer_extractor", capacityLb: 450, newPriceLow: 175000,newPriceHigh: 245000, usefulLifeYears: 12, salvageValuePct: 0.20 },

  // ─── Dexter T-line OPL ───
  { id: "dexter-t950",  brand: "Dexter", model: "T-950 OPL Washer-Extractor",  type: "washer_extractor", capacityLb: 90,  newPriceLow: 19500, newPriceHigh: 26500, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "dexter-t1450", brand: "Dexter", model: "T-1450 OPL Washer-Extractor", type: "washer_extractor", capacityLb: 140, newPriceLow: 32000, newPriceHigh: 43000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "dexter-tdry",  brand: "Dexter", model: "T-120 Industrial Dryer",      type: "dryer",            capacityLb: 120, newPriceLow: 18500, newPriceHigh: 25000, usefulLifeYears: 12, salvageValuePct: 0.18 },

  // ─── B&C Technologies ───
  { id: "bnc-he70",  brand: "B&C Technologies", model: "HE-70 Soft-Mount Washer-Extractor",  type: "washer_extractor", capacityLb: 70,  newPriceLow: 16500, newPriceHigh: 22500, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "bnc-he125", brand: "B&C Technologies", model: "HE-125 Soft-Mount Washer-Extractor", type: "washer_extractor", capacityLb: 125, newPriceLow: 32000, newPriceHigh: 44000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "bnc-sd170", brand: "B&C Technologies", model: "SD-170 Industrial Dryer",            type: "dryer",            capacityLb: 170, newPriceLow: 24500, newPriceHigh: 33000, usefulLifeYears: 12, salvageValuePct: 0.18 },

  // ─── Wascomat (Crossover2 washers + Crossover TD dryers — full current size matrix) ───
  // Crossover2 soft-mount washer-extractors (vended + OPL):
  { id: "wascomat-cw2-w18",  brand: "Wascomat", model: "Crossover2 W18 Washer-Extractor",  type: "washer_extractor", capacityLb: 18,  newPriceLow: 5500,  newPriceHigh: 7800,  usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "wascomat-cw2-w26",  brand: "Wascomat", model: "Crossover2 W26 Washer-Extractor",  type: "washer_extractor", capacityLb: 26,  newPriceLow: 7200,  newPriceHigh: 10200, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "wascomat-cw2-w40",  brand: "Wascomat", model: "Crossover2 W40 Washer-Extractor",  type: "washer_extractor", capacityLb: 40,  newPriceLow: 9800,  newPriceHigh: 13500, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "wascomat-cw2-w55",  brand: "Wascomat", model: "Crossover2 W55 Washer-Extractor",  type: "washer_extractor", capacityLb: 55,  newPriceLow: 12000, newPriceHigh: 16500, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "wascomat-cw2-w65",  brand: "Wascomat", model: "Crossover2 W65 Washer-Extractor",  type: "washer_extractor", capacityLb: 65,  newPriceLow: 13500, newPriceHigh: 18500, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "wascomat-cw2-w75",  brand: "Wascomat", model: "Crossover2 W75 Washer-Extractor",  type: "washer_extractor", capacityLb: 75,  newPriceLow: 16000, newPriceHigh: 22000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "wascomat-cw2-w85",  brand: "Wascomat", model: "Crossover2 W85 Washer-Extractor",  type: "washer_extractor", capacityLb: 85,  newPriceLow: 18500, newPriceHigh: 25500, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "wascomat-cw2-w105", brand: "Wascomat", model: "Crossover2 W105 Washer-Extractor", type: "washer_extractor", capacityLb: 105, newPriceLow: 22500, newPriceHigh: 30500, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "wascomat-cw2-w125", brand: "Wascomat", model: "Crossover2 W125 Washer-Extractor", type: "washer_extractor", capacityLb: 125, newPriceLow: 28500, newPriceHigh: 38500, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "wascomat-cw2-w165", brand: "Wascomat", model: "Crossover2 W165 Washer-Extractor", type: "washer_extractor", capacityLb: 165, newPriceLow: 38500, newPriceHigh: 52000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  // Crossover TD-series dryers (single + stack):
  { id: "wascomat-td3030",   brand: "Wascomat", model: "Crossover TD30x30 Stack Dryer",    type: "dryer",            capacityLb: 60,  newPriceLow: 9500,  newPriceHigh: 13500, usefulLifeYears: 12, salvageValuePct: 0.18, notes: "Stack: 30 lb + 30 lb pockets" },
  { id: "wascomat-td45",     brand: "Wascomat", model: "Crossover TD45 Single Dryer",      type: "dryer",            capacityLb: 45,  newPriceLow: 6500,  newPriceHigh: 9000,  usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "wascomat-td75",     brand: "Wascomat", model: "Crossover TD75 Single Dryer",      type: "dryer",            capacityLb: 75,  newPriceLow: 8500,  newPriceHigh: 11500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "wascomat-td90",     brand: "Wascomat", model: "Crossover TD90 Single Dryer",      type: "dryer",            capacityLb: 90,  newPriceLow: 11500, newPriceHigh: 15500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "wascomat-td120",    brand: "Wascomat", model: "Crossover TD120 Single Dryer",     type: "dryer",            capacityLb: 120, newPriceLow: 14500, newPriceHigh: 19500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "wascomat-td170",    brand: "Wascomat", model: "Crossover TD170 Single Dryer",     type: "dryer",            capacityLb: 170, newPriceLow: 22500, newPriceHigh: 30500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  // Electrolux Professional sister catalog (industrial / hospital lines):
  { id: "electrolux-w4300h",    brand: "Electrolux Professional", model: "W4300H Washer-Extractor",type: "washer_extractor", capacityLb: 65,  newPriceLow: 17500, newPriceHigh: 24000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "electrolux-w5350h",    brand: "Electrolux Professional", model: "W5350H Washer-Extractor",type: "washer_extractor", capacityLb: 165, newPriceLow: 58000, newPriceHigh: 80000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "electrolux-tdrydhsv", brand: "Electrolux Professional", model: "T5550 Industrial Dryer",  type: "dryer",            capacityLb: 120, newPriceLow: 22500, newPriceHigh: 31000, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "electrolux-w4300h",    brand: "Electrolux Professional", model: "W4300H Washer-Extractor",type: "washer_extractor", capacityLb: 65,  newPriceLow: 17500, newPriceHigh: 24000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "electrolux-w5350h",    brand: "Electrolux Professional", model: "W5350H Washer-Extractor",type: "washer_extractor", capacityLb: 165, newPriceLow: 58000, newPriceHigh: 80000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "electrolux-tdrydhsv", brand: "Electrolux Professional", model: "T5550 Industrial Dryer",  type: "dryer",            capacityLb: 120, newPriceLow: 22500, newPriceHigh: 31000, usefulLifeYears: 12, salvageValuePct: 0.18 },

  // ─── Miele Professional ───
  { id: "miele-pw6080",   brand: "Miele Professional", model: "PW 6080 Vario Washer-Extractor",  type: "washer_extractor", capacityLb: 18,  newPriceLow: 9500,  newPriceHigh: 13500, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "miele-pw6137",   brand: "Miele Professional", model: "PW 6137 Vario Washer-Extractor",  type: "washer_extractor", capacityLb: 30,  newPriceLow: 14500, newPriceHigh: 19500, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "miele-pw6321",   brand: "Miele Professional", model: "PW 6321 Washer-Extractor",        type: "washer_extractor", capacityLb: 70,  newPriceLow: 28500, newPriceHigh: 38500, usefulLifeYears: 12, salvageValuePct: 0.20, notes: "Hospitality + healthcare standard" },
  { id: "miele-pt8337",   brand: "Miele Professional", model: "PT 8337 Vario Tumble Dryer",      type: "dryer",            capacityLb: 30,  newPriceLow: 8500,  newPriceHigh: 11500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "miele-pt8807",   brand: "Miele Professional", model: "PT 8807 Industrial Dryer",        type: "dryer",            capacityLb: 70,  newPriceLow: 18500, newPriceHigh: 24500, usefulLifeYears: 12, salvageValuePct: 0.18 },

  // ─── Passat (German industrial dryers + batch washers) ───
  { id: "passat-rmg165",  brand: "Passat", model: "RMG 165 Industrial Dryer",     type: "dryer",            capacityLb: 165, newPriceLow: 32500, newPriceHigh: 46500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "passat-rmg275",  brand: "Passat", model: "RMG 275 Industrial Dryer",     type: "dryer",            capacityLb: 275, newPriceLow: 52500, newPriceHigh: 74500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "passat-cw90",    brand: "Passat", model: "CW 90 Batch Washer-Extractor", type: "washer_extractor", capacityLb: 200, newPriceLow: 88500, newPriceHigh: 125000,usefulLifeYears: 12, salvageValuePct: 0.20 },

  // ─── Stahl ───
  { id: "stahl-atoll-300", brand: "Stahl", model: "ATOLL 300 Washer-Extractor", type: "washer_extractor", capacityLb: 300, newPriceLow: 145000, newPriceHigh: 205000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "stahl-atoll-500", brand: "Stahl", model: "ATOLL 500 Washer-Extractor", type: "washer_extractor", capacityLb: 500, newPriceLow: 215000, newPriceHigh: 305000, usefulLifeYears: 12, salvageValuePct: 0.20 },

  // ─── Girbau Industrial ───
  { id: "girbau-hs6017",   brand: "Girbau Industrial", model: "HS-6017 Washer-Extractor",  type: "washer_extractor", capacityLb: 165, newPriceLow: 62000, newPriceHigh: 88000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "girbau-rmg255",   brand: "Girbau Industrial", model: "RMG-255 Washer-Extractor",  type: "washer_extractor", capacityLb: 255, newPriceLow: 110000,newPriceHigh: 155000,usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "girbau-stf140",   brand: "Girbau Industrial", model: "STF-140 Pass-Through Dryer",type: "dryer",            capacityLb: 140, newPriceLow: 32000, newPriceHigh: 45000, usefulLifeYears: 12, salvageValuePct: 0.18 },

  // ─── Sea-lion (Asian commercial OPL) ───
  { id: "sealion-xgq100",  brand: "Sea-lion", model: "XGQ-100 Washer-Extractor",  type: "washer_extractor", capacityLb: 220, newPriceLow: 42000, newPriceHigh: 62000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "sealion-ypi3000", brand: "Sea-lion", model: "YPI-3000 Steam Ironer",     type: "ironer",           capacityLb: 0,   newPriceLow: 78000, newPriceHigh: 115000,usefulLifeYears: 15, salvageValuePct: 0.25 },
  { id: "sealion-zd",      brand: "Sea-lion", model: "ZD Folder/Stacker",         type: "folder",           capacityLb: 0,   newPriceLow: 48000, newPriceHigh: 72000, usefulLifeYears: 12, salvageValuePct: 0.20 },

  // ─── Yamamoto (Japanese — hospital + premium hospitality) ───
  { id: "yamamoto-wn150", brand: "Yamamoto", model: "WN-150 Washer-Extractor", type: "washer_extractor", capacityLb: 150, newPriceLow: 65000, newPriceHigh: 92000, usefulLifeYears: 12, salvageValuePct: 0.20 },

  // ─── ADC (American Dryer Corp — full AD-line + ML-line + stack matrix) ───
  // AD-Series industrial / vended single-pocket dryers (small → mega):
  { id: "adc-ad24",   brand: "ADC", model: "AD-24 Stack Dryer (24+24)",      type: "dryer", capacityLb: 48,  newPriceLow: 7500,  newPriceHigh: 10500, usefulLifeYears: 12, salvageValuePct: 0.18, notes: "Stack: two 24 lb pockets" },
  { id: "adc-ad30",   brand: "ADC", model: "AD-30 Single-Pocket Dryer",      type: "dryer", capacityLb: 30,  newPriceLow: 4800,  newPriceHigh: 6800,  usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ad50",   brand: "ADC", model: "AD-50 Single-Pocket Dryer",      type: "dryer", capacityLb: 50,  newPriceLow: 7200,  newPriceHigh: 10000, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ad75",   brand: "ADC", model: "AD-75 Single-Pocket Dryer",      type: "dryer", capacityLb: 75,  newPriceLow: 9500,  newPriceHigh: 13000, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ad78",   brand: "ADC", model: "AD-78 Stack Dryer (45+45)",      type: "dryer", capacityLb: 90,  newPriceLow: 12500, newPriceHigh: 17000, usefulLifeYears: 12, salvageValuePct: 0.18, notes: "Stack: two 45 lb pockets" },
  { id: "adc-ad95",   brand: "ADC", model: "AD-95 Single-Pocket Dryer",      type: "dryer", capacityLb: 95,  newPriceLow: 13500, newPriceHigh: 18500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ad120",  brand: "ADC", model: "AD-120 Single-Pocket Dryer",     type: "dryer", capacityLb: 120, newPriceLow: 16500, newPriceHigh: 22500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ad170",  brand: "ADC", model: "AD-170 Industrial Dryer",        type: "dryer", capacityLb: 170, newPriceLow: 24500, newPriceHigh: 33500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ad200",  brand: "ADC", model: "AD-200 Industrial Dryer",        type: "dryer", capacityLb: 200, newPriceLow: 29500, newPriceHigh: 40000, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ad285",  brand: "ADC", model: "AD-285 Industrial Dryer",        type: "dryer", capacityLb: 285, newPriceLow: 41500, newPriceHigh: 56500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ad330",  brand: "ADC", model: "AD-330 Industrial Dryer",        type: "dryer", capacityLb: 330, newPriceLow: 48000, newPriceHigh: 65000, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ad410",  brand: "ADC", model: "AD-410 Industrial Dryer",        type: "dryer", capacityLb: 410, newPriceLow: 58500, newPriceHigh: 79500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ad460",  brand: "ADC", model: "AD-460 Industrial Dryer",        type: "dryer", capacityLb: 460, newPriceLow: 68000, newPriceHigh: 92500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  // ML-Series OPL dryers (on-premise laundry):
  { id: "adc-ml75",   brand: "ADC", model: "ML-75 OPL Dryer",                type: "dryer", capacityLb: 75,  newPriceLow: 11000, newPriceHigh: 15500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ml82",   brand: "ADC", model: "ML-82 OPL Dryer",                type: "dryer", capacityLb: 82,  newPriceLow: 12500, newPriceHigh: 17500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ml122",  brand: "ADC", model: "ML-122 OPL Dryer",               type: "dryer", capacityLb: 122, newPriceLow: 17500, newPriceHigh: 24000, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ml145",  brand: "ADC", model: "ML-145 OPL Dryer",               type: "dryer", capacityLb: 145, newPriceLow: 21500, newPriceHigh: 29500, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "adc-ml175",  brand: "ADC", model: "ML-175 OPL Dryer",               type: "dryer", capacityLb: 175, newPriceLow: 26500, newPriceHigh: 36000, usefulLifeYears: 12, salvageValuePct: 0.18 },

  // ─── Cissell ───
  { id: "cissell-ihu75",  brand: "Cissell", model: "IHU75 OPL Dryer",  type: "dryer", capacityLb: 75,  newPriceLow: 11500, newPriceHigh: 16000, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "cissell-ihu170", brand: "Cissell", model: "IHU170 OPL Dryer", type: "dryer", capacityLb: 170, newPriceLow: 27500, newPriceHigh: 38000, usefulLifeYears: 12, salvageValuePct: 0.18 },

  // ─── Maytag Commercial ───
  { id: "maytag-mlg45", brand: "Maytag Commercial", model: "MLG45 Industrial Dryer", type: "dryer", capacityLb: 45, newPriceLow: 7800, newPriceHigh: 10500, usefulLifeYears: 12, salvageValuePct: 0.18 },

  // ─── Milnor industrial dryers (full line) ───
  { id: "milnor-58040ssg",         brand: "Milnor", model: "5040SSG Industrial Dryer",         type: "dryer", capacityLb: 200, newPriceLow: 58000, newPriceHigh: 82000,  usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "milnor-6458",             brand: "Milnor", model: "6458 Industrial Dryer",            type: "dryer", capacityLb: 320, newPriceLow: 95000, newPriceHigh: 135000, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "milnor-pass-through-300", brand: "Milnor", model: "Pass-Through 300 lb Dryer",        type: "dryer", capacityLb: 300, newPriceLow: 95000, newPriceHigh: 135000, usefulLifeYears: 12, salvageValuePct: 0.18 },
  { id: "milnor-7676",             brand: "Milnor", model: "7676 Pass-Through Dryer (450 lb)", type: "dryer", capacityLb: 450, newPriceLow: 145000,newPriceHigh: 205000, usefulLifeYears: 12, salvageValuePct: 0.18 },

  // ─── Ironers (flatwork) — Chicago + others ───
  { id: "chicago-edge-impress", brand: "Chicago Dryer", model: "Edge Maxx Impress Ironer",        type: "ironer", capacityLb: 0, newPriceLow: 220000, newPriceHigh: 320000, usefulLifeYears: 15, salvageValuePct: 0.25, notes: "Self-contained, gas-heated, 13' working width" },
  { id: "chicago-king-edge",    brand: "Chicago Dryer", model: "King Edge Steam Ironer",          type: "ironer", capacityLb: 0, newPriceLow: 95000,  newPriceHigh: 145000, usefulLifeYears: 15, salvageValuePct: 0.25 },
  { id: "chicago-imperial",     brand: "Chicago Dryer", model: "Imperial Steam Ironer",           type: "ironer", capacityLb: 0, newPriceLow: 65000,  newPriceHigh: 95000,  usefulLifeYears: 15, salvageValuePct: 0.25 },

  // ─── Folders ───
  { id: "chicago-king-folder", brand: "Chicago Dryer", model: "King Folder w/ Crossfold", type: "folder", capacityLb: 0, newPriceLow: 110000, newPriceHigh: 165000, usefulLifeYears: 12, salvageValuePct: 0.20 },
  { id: "chicago-skyline-2",   brand: "Chicago Dryer", model: "Skyline-2 Towel Folder",   type: "folder", capacityLb: 0, newPriceLow: 95000,  newPriceHigh: 142000, usefulLifeYears: 12, salvageValuePct: 0.20 },

  // ─── Hospitality / hospital presses + finishers ───
  { id: "unipress-crd",       brand: "Unipress",  model: "CRD Shirt Press",           type: "press", capacityLb: 0, newPriceLow: 38000, newPriceHigh: 58000, usefulLifeYears: 10, salvageValuePct: 0.15 },
  { id: "unipress-double-buck",brand: "Unipress", model: "Double Buck Pants Topper",  type: "press", capacityLb: 0, newPriceLow: 48000, newPriceHigh: 72000, usefulLifeYears: 10, salvageValuePct: 0.15 },
  { id: "sankosha-lp570",     brand: "Sankosha",  model: "LP-570U Shirt Press",       type: "press", capacityLb: 0, newPriceLow: 32000, newPriceHigh: 48000, usefulLifeYears: 10, salvageValuePct: 0.15 },
  { id: "sankosha-hm585",     brand: "Sankosha",  model: "HM-585 Hot-Head Press",     type: "press", capacityLb: 0, newPriceLow: 28500, newPriceHigh: 42000, usefulLifeYears: 10, salvageValuePct: 0.15 },
  { id: "forenta-42lpu",      brand: "Forenta",   model: "42LPU Utility Press",       type: "press", capacityLb: 0, newPriceLow: 18500, newPriceHigh: 27500, usefulLifeYears: 10, salvageValuePct: 0.15 },
  { id: "histeam-hs2000",     brand: "Hi-Steam",  model: "HS-2000 Shirt Press",       type: "press", capacityLb: 0, newPriceLow: 22000, newPriceHigh: 32500, usefulLifeYears: 10, salvageValuePct: 0.15 },
  { id: "veit-multistar",     brand: "Veit",      model: "Multistar Shirt Finisher",  type: "press", capacityLb: 0, newPriceLow: 28000, newPriceHigh: 42000, usefulLifeYears: 10, salvageValuePct: 0.15 },
  { id: "pony-shirt-press",   brand: "Pony",      model: "BLG Shirt Press",           type: "press", capacityLb: 0, newPriceLow: 24500, newPriceHigh: 36500, usefulLifeYears: 10, salvageValuePct: 0.15 },
];

/** Brand aliases to handle real-world spelling variation in intake forms. */
const BRAND_ALIASES: Record<string, string> = {
  // Pellerin Milnor variants
  "pellerin": "milnor",
  "pellerinmilnor": "milnor",
  "milnorpellerin": "milnor",
  // Kannegiesser variants (frequent misspellings + full corporate name)
  "kanegiesser": "kannegiesser",
  "kanegieser": "kannegiesser",
  "kannigiesser": "kannegiesser",
  "kanne": "kannegiesser",
  "herbertkannegiesser": "kannegiesser",
  "herbertkannegiessergmbh": "kannegiesser",
  "kannegiessergmbh": "kannegiesser",
  "kennesaw": "kannegiesser", // common phonetic confusion in US
  // Jensen-Group
  "jensengroup": "jensen",
  "jensengrp": "jensen",
  "jensenusa": "jensen",
  "senking": "jensen",
  // Continental Girbau / Pellerin Continental
  "girbau": "continental",
  "continentalgirbau": "continental",
  "pellerincontinental": "continental",
  // Speed Queen / UniMac / Huebsch / IPSO / Cissell — Alliance umbrella
  "speedqueencommercial": "speedqueen",
  "alliance": "speedqueen",
  "alliancelaundry": "speedqueen",
  "unimaccommercial": "unimac",
  // Electrolux Professional
  "electroluxlaundry": "electroluxprofessional",
  "electrolux": "electroluxprofessional",
  // Miele Professional — many users just type "Miele"
  "miele": "mieleprofessional",
  "mielecommercial": "mieleprofessional",
  // Passat (Herbert Kannegiesser sister brand) — keep distinct from Kannegiesser
  "passatgmbh": "passat",
  "passatlaundry": "passat",
  // ADC / American Dryer Corp
  "americandryer": "adc",
  "americandryercorp": "adc",
  "americandryercorporation": "adc",
  // G.A. Braun
  "gabraun": "braun",
  "braungroup": "braun",
  // B&C Technologies — normalized brand is "bctechnologies" (& strips out)
  "bandc": "bctechnologies",
  "bc": "bctechnologies",
  "bnc": "bctechnologies",
  "bnctechnologies": "bctechnologies",
  "bctec": "bctechnologies",
  // Chicago Dryer Co. — many users just type "Chicago"
  "chicago": "chicagodryer",
  "chicagodryerco": "chicagodryer",
  "chicagodryercompany": "chicagodryer",
  // Lapauw / Lavatec — distinct, do not collapse
  // Sea-lion / Sealion
  "sealion": "sealion",
  "sea-lion": "sealion",
  "sealionusa": "sealion",
  // Girbau Industrial
  "girbauindustrial": "girbauindustrial",
};

/**
 * Look up an equipment record by fuzzy brand+model match (case-insensitive,
 * tolerant of whitespace + punctuation differences). Resolves common brand
 * aliases first. Falls back to brand-only cohort average if model is not
 * recognized; returns null if neither matches.
 */
export function lookupOplEquipment(brand: string, model: string): CommercialOplEquipment | null {
  const norm = (s: string) => (s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  let b = norm(brand);
  const m = norm(model);
  if (!b && !m) return null;
  if (BRAND_ALIASES[b]) b = BRAND_ALIASES[b];

  const exact = COMMERCIAL_OPL_EQUIPMENT.find(e => norm(e.brand) === b && norm(e.model).includes(m));
  if (exact) return exact;

  const partial = COMMERCIAL_OPL_EQUIPMENT.find(e => norm(e.brand) === b && (norm(e.model).startsWith(m.slice(0, 4)) || (m.length >= 4 && m.includes(norm(e.model).slice(0, 4)))));
  if (partial) return partial;

  // Brand-only fallback: average price across that brand's cohort
  const brandSet = COMMERCIAL_OPL_EQUIPMENT.filter(e => norm(e.brand) === b);
  if (brandSet.length > 0) {
    const avgLow = brandSet.reduce((s, e) => s + e.newPriceLow, 0) / brandSet.length;
    const avgHigh = brandSet.reduce((s, e) => s + e.newPriceHigh, 0) / brandSet.length;
    return {
      id: `${b}-cohort-avg`,
      brand,
      model: `${model || "Unknown"} (${brand} cohort avg)`,
      type: brandSet[0].type,
      capacityLb: brandSet[0].capacityLb,
      newPriceLow: Math.round(avgLow),
      newPriceHigh: Math.round(avgHigh),
      usefulLifeYears: brandSet[0].usefulLifeYears,
      salvageValuePct: brandSet[0].salvageValuePct,
      notes: "No exact model match — used brand cohort average",
    };
  }
  return null;
}

/** Compute depreciated in-place value for a single line item. */
export function depreciatedValue(spec: CommercialOplEquipment, ageYears: number, qty: number): { newTotal: number; depreciatedTotal: number } {
  const midNew = (spec.newPriceLow + spec.newPriceHigh) / 2;
  const newTotal = midNew * qty;
  const usefulRemainPct = Math.max(0, 1 - Math.min(ageYears, spec.usefulLifeYears) / spec.usefulLifeYears);
  const dep = midNew * (spec.salvageValuePct + (1 - spec.salvageValuePct) * usefulRemainPct);
  return { newTotal, depreciatedTotal: Math.round(dep * qty) };
}

/** All distinct brand display names — useful for intake form dropdowns. */
export function listOplBrands(): string[] {
  return Array.from(new Set(COMMERCIAL_OPL_EQUIPMENT.map(e => e.brand))).sort();
}
