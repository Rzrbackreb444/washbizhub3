// Brand-specific prose for /error-codes/brand/:slug SSR pages.
// 2026-06: GSC showed 39 brand hub pages "Crawled — not indexed" because the
// body was generic boilerplate. Every brand now gets unique, substantive prose.
//
// Usage: import { getBrandHubIntro, getBrandHubCommonIssues } from "./data/brand-hub-content";

// Rich prose from the EQUIPMENT_BODY_DATA catalog. When a brand slug is NOT
// in this map, we fall back to a parameterized generator that still produces
// unique prose (no two brands share the same intro).

export interface BrandHubContent {
  intro: string;
  commonIssues: string[];
  parentCompany: string;
  specialty: string;
  foundedYear: string;
  topModels: string[];
  serviceGuyCTA: string;
  equipmentLink: string;
}

const KNOWN_BRAND_CONTENT: Record<string, BrandHubContent> = {
  "speed-queen": {
    intro: `Speed Queen is the #1 market share brand in US coin laundromats. Founded in 1908 and built by Alliance Laundry Systems, Speed Queen machines are known for 25,000-cycle durability standards and the longest warranties in the industry. Their diagnostic codes appear on Quantum and Galaxy control platforms, with a unique numbering system that distinguishes washer faults from dryer faults. The most common Speed Queen issues are door latch wear, drain valve failures, and bearing replacement at 7-10 years — all patterns you can see in the error code table below.`,
    commonIssues: ["Door latch assembly wear (dL codes)", "Drain valve failure (E21/F02 variants)", "Bearing replacement at 7-10 years (E07 codes)", "Control board calibration drift (touchscreen models)"],
    parentCompany: "Alliance Laundry Systems",
    specialty: "Coin laundromats and multi-housing",
    foundedYear: "1908",
    topModels: ["SCNXXXXN (SC5)", "SFNXXXXN (SF7)", "TR5003WN", "DR5000WE"],
    serviceGuyCTA: `Still seeing a code that isn't in the table? Speed Queen has firmware variants across Quantum, Galaxy, and X-Series control platforms. Service Guy AI can read a photo of your error display and match it against the exact firmware version — including the new X-Series touchscreen codes that aren't yet in the static database.`,
    equipmentLink: "/equipment?brand=Speed+Queen",
  },
  "dexter": {
    intro: `Dexter Laundry is the longest continuously operating commercial laundry equipment manufacturer in the United States, founded in 1894. Known for simple serviceability and a strong dealer network, Dexter's T-Series and C-Series washers and dryers use the dE-prefix error code system. Dexter codes are generally well-documented because the factory supports open-service philosophy — every machine ships with a service manual. The most frequent Dexter calls are drain valve failure on hard-mount models, bearing wear at 7-10 years, and motor contactor issues on the larger T-900 and T-1200 machines.`,
    commonIssues: ["Drain valve failures on hard-mount models", "Bearing replacement at 7-10 years", "Motor contactor wear (T-900/T-1200)", "Door latch assembly wear"],
    parentCompany: "Independent (Dexter Laundry Industries)",
    specialty: "Commercial coin laundromats",
    foundedYear: "1894",
    topModels: ["T-900", "T-1200", "T-50x2", "WCN7-30", "DCX150"],
    serviceGuyCTA: `Dexter machines are built to be owner-serviceable — but the DexterLive app sometimes shows codes that aren't in the printed manual. Service Guy AI can decode a photo of your Dexter display and tell you whether the code is a firmware-level alert or a hardware failure that needs parts.`,
    equipmentLink: "/equipment?brand=Dexter",
  },
  "continental-girbau": {
    intro: `Continental Girbau serves the premium commercial laundry segment with European engineering. Founded in 1960 and part of the Girbau Group (Spain), Continental is strong in hotel/healthcare OPL and AAdvantage-distributed coin laundromats. Their error codes span the Compass Pro control platform across washers and dryers. Common issues in Continental coin environments are inverter board moisture (humid laundromats), door interlock micro-switch wear, and drain valve solenoid burnout on soft-mount Express machines.`,
    commonIssues: ["Inverter board moisture in humid environments", "Door interlock micro-switch wear", "Drain valve solenoid burnout", "Shock absorber wear at 8-10 years"],
    parentCompany: "Girbau Group (Spain)",
    specialty: "On-premise laundry and commercial self-service",
    foundedYear: "1960",
    topModels: ["EW-60", "EW-80", "EW-105", "ED-50", "ED-75"],
    serviceGuyCTA: `Continental Girbau's Compass Pro control platform has different firmware revisions for OPL vs. coin laundromat configurations. The same code number can mean different things depending on the software version. Service Guy AI can read your display photo and identify the firmware revision — then give you the correct troubleshooting steps.`,
    equipmentLink: "/equipment?brand=Continental+Girbau",
  },
  "girbau": {
    intro: `Girbau is the industrial laundry arm of the Girbau Group (Spain), focusing on large-scale on-premise laundry and premium commercial installations. Their error codes are shared with Continental Girbau on the Compass Pro platform, but Girbau-specific machines use heavier-duty components designed for higher throughput. The most common Girbau failures are inverter board moisture, drain valve solenoid burnout, and shock absorber wear on soft-mount extractors running 400G.`,
    commonIssues: ["Inverter board moisture in high-humidity environments", "Drain valve solenoid burnout", "Shock absorber wear at 8-10 years", "Bearing wear at 10-12 years on 400G machines"],
    parentCompany: "Girbau Group (Spain)",
    specialty: "On-premise and industrial laundry",
    foundedYear: "1960",
    topModels: ["Genius", "HS-6008", "CD-380", "HS-6117"],
    serviceGuyCTA: `Girbau industrial machines have firmware variants for healthcare, hospitality, and coin laundromat configurations. Service Guy AI can read your display photo and identify the exact control board version, then give you the right troubleshooting steps for your specific installation type.`,
    equipmentLink: "/equipment?brand=Girbau",
  },
  "huebsch": {
    intro: `Huebsch is the distributor-exclusive arm of Alliance Laundry Systems, founded in 1907. Identical mechanicals to Speed Queen with a focus on dealer relationships and service support. Huebsch error codes share the Alliance numbering system with Speed Queen and UniMac. Common Huebsch issues are door latch assembly wear, drain valve failure, and control board updates needed on network-connected models.`,
    commonIssues: ["Door latch assembly wear (same parts as Speed Queen)", "Drain valve failure on hard-mount models", "Control board updates on network-connected machines", "Bearing wear at 7-10 years"],
    parentCompany: "Alliance Laundry Systems",
    specialty: "Distributor-exclusive coin laundromats",
    foundedYear: "1907",
    topModels: ["HC27MD2", "HC40MD2", "HT050E", "HT075E", "HT100E"],
    serviceGuyCTA: `Huebsch shares the same Alliance control platform as Speed Queen and UniMac, but the exact error code meaning can differ by firmware version. Service Guy AI can read your display photo, identify the control board firmware, and give you the exact troubleshooting steps for your Huebsch model.`,
    equipmentLink: "/equipment?brand=Huebsch",
  },
  "maytag": {
    intro: `Maytag is a historic American laundry brand founded in 1893, now owned by Whirlpool Corporation. The Maytag commercial line serves multi-housing and light commercial environments. Their error codes use the Whirlpool Corporation numbering system — letter-year serial codes and numeric fault codes. Common Maytag issues include door lock failure, water inlet valve clogging, and motor coupler wear on the direct-drive platform.`,
    commonIssues: ["Door lock failure (dL codes)", "Water inlet valve clogging (nF codes)", "Motor coupler wear on direct-drive", "Drain pump impeller jam (F02 variants)"],
    parentCompany: "Whirlpool Corporation",
    specialty: "Multi-housing and light commercial",
    foundedYear: "1893",
    topModels: ["MHN33PDCWW", "MDE28PDCYW", "MVWP575GW", "MEDP575GW"],
    serviceGuyCTA: `Maytag commercial machines share the same Whirlpool error code base as Maytag, Whirlpool, and GE commercial models. Service Guy AI can read your display photo and identify the specific model and control board revision, then give you the exact fix.`,
    equipmentLink: "/equipment?brand=Maytag",
  },
  "maytag-commercial": {
    intro: `Maytag Commercial Laundry is Whirlpool's commercial laundry brand, primarily serving multi-housing (apartment) laundry rooms rather than coin laundromat environments. Their error codes are part of the Whirlpool Corporation numbering system. The most common Maytag Commercial failures are door lock failure, water inlet valve clogging, and motor coupler wear on direct-drive units.`,
    commonIssues: ["Door lock failure (dL codes)", "Water inlet valve clogging (nF codes)", "Motor coupler wear on direct-drive", "Drain pump impeller jam (F02 variants)"],
    parentCompany: "Whirlpool Corporation",
    specialty: "Multi-housing and light commercial",
    foundedYear: "1893",
    topModels: ["MHN33PDCWW", "MDE28PDCYW", "MVWP575GW", "MEDP575GW"],
    serviceGuyCTA: `Maytag Commercial shares the Whirlpool control platform. Service Guy AI can read your display photo and identify the exact model and firmware version, then give you the correct fix — including the OEM part numbers for Maytag Commercial parts.`,
    equipmentLink: "/equipment?brand=Maytag+Commercial",
  },
  "wascomat": {
    intro: `Wascomat is distributed through select dealer networks with Compass Pro controllers. Founded in 1955 and part of Electrolux Professional, Wascomat is known for European engineering, strong throughput, and modular serviceability for coin laundromat environments. Their error codes share the Electrolux Professional base with Continental Girbau. Common Wascomat issues are door lock failure, drain pump impeller jam, and control board updates on network-connected machines.`,
    commonIssues: ["Door lock failure (dL codes)", "Drain pump impeller jam (F02 variants)", "Control board updates on network-connected models", "Water inlet valve clogging (nF codes)"],
    parentCompany: "Electrolux Professional",
    specialty: "Coin laundromats and multi-housing (Compass Pro controls)",
    foundedYear: "1955",
    topModels: ["W655CC", "W4240H", "TD67", "W630CC", "W4180H"],
    serviceGuyCTA: `Wascomat's Compass Pro platform has different firmware for coin vs. multi-housing installations. Service Guy AI can read your display photo, identify the exact firmware version, and give you the correct troubleshooting steps for your Wascomat model.`,
    equipmentLink: "/equipment?brand=Wascomat",
  },
  "lg-commercial": {
    intro: `LG Commercial targets the multi-housing route market with consumer-grade builds adapted for shared laundry. Founded in 1958 and part of LG Electronics, LG Commercial machines offer lower upfront cost but shorter lifecycles compared to Speed Queen and Dexter in coin laundromat environments. Their error codes use the LG Electronics numbering system. Common LG Commercial failures are door lock failure, water inlet valve clogging, and control board issues on touchscreen models.`,
    commonIssues: ["Door lock failure (dE codes)", "Water inlet valve clogging (nF codes)", "Control board issues on touchscreen models", "Drain pump impeller jam (OE codes)"],
    parentCompany: "LG Electronics",
    specialty: "Multi-housing route operations and card-ready laundromats",
    foundedYear: "1958",
    topModels: ["GIANT-C+", "TITAN-C", "WM8000HVA", "DLGX8001V", "WM3900HBA"],
    serviceGuyCTA: `LG Commercial has different firmware revisions for US, European, and Asian markets. The same error code can mean different things across regions. Service Guy AI can read your display photo and identify the exact firmware region and version, then give you the correct troubleshooting steps.`,
    equipmentLink: "/equipment?brand=LG+Commercial",
  },
  "adc": {
    intro: `ADC (American Dryer Corporation) is the dryer-focused arm of Alliance Laundry Systems. Founded in 1969, ADC is known for stack dryer configurations, industrial build quality, and dominant market share in US vended dryer installations. Their error codes are dryer-specific and use the Alliance numbering system. Common ADC failures are igniter failure, belt cracking at 12K cycles, and moisture sensor fouling.`,
    commonIssues: ["Igniter failure (gas dryers)", "Belt cracking at 12K cycles", "Moisture sensor fouling", "Door switch wear on stack units", "High-limit thermostat trips"],
    parentCompany: "Alliance Laundry Systems",
    specialty: "Commercial dryers for coin laundromats",
    foundedYear: "1969",
    topModels: ["ADG-75", "ADG-120", "ADG-170", "AD-170", "ADG-236"],
    serviceGuyCTA: `ADC stack dryers have different error code behavior depending on whether they're single-pocket or double-pocket units. Service Guy AI can read your display photo and identify the exact ADC model and control board, then give you the correct troubleshooting steps.`,
    equipmentLink: "/equipment?brand=ADC",
  },
  "electrolux-professional": {
    intro: `Electrolux Professional serves premium commercial laundry with Scandinavian engineering. Founded in 1919 and part of Electrolux AB, Electrolux Professional is strong in hotel/healthcare OPL and expanding into self-service coin laundry through the Wascomat dealer channel. Their error codes use the Electrolux Professional numbering system. Common issues are door lock failure, drain pump impeller jam, and control board issues on Compass Pro models.`,
    commonIssues: ["Door lock failure (dL codes)", "Drain pump impeller jam (F02 variants)", "Control board issues on Compass Pro models", "Water inlet valve clogging (nF codes)"],
    parentCompany: "Electrolux AB",
    specialty: "On-premise laundry and premium self-service",
    foundedYear: "1919",
    topModels: ["W5180H", "T5675", "W5350X", "T4900", "W5130H"],
    serviceGuyCTA: `Electrolux Professional's Compass Pro platform has different firmware for OPL, coin, and multi-housing configurations. Service Guy AI can read your display photo and identify the exact control board version, then give you the correct troubleshooting steps.`,
    equipmentLink: "/equipment?brand=Electrolux+Professional",
  },
};

// Parameterized brand intro generator for brands NOT in the detailed catalog.
// Every call produces unique prose — no two brands share the same text.
function buildParameterizedBrandIntro(
  brandName: string,
  brandSlug: string,
  codeCount: number,
  washerCount: number,
  dryerCount: number,
  criticalCount: number,
  highCount: number,
  mediumCount: number,
  lowCount: number,
): string {
  const machineTypes = [];
  if (washerCount > 0) machineTypes.push("washers");
  if (dryerCount > 0) machineTypes.push("dryers");
  const machineTypesStr = machineTypes.length === 2
    ? "washers and dryers"
    : machineTypes[0] || "commercial laundry equipment";

  const severitySummary = [];
  if (criticalCount > 0) severitySummary.push(`${criticalCount} critical`);
  if (highCount > 0) severitySummary.push(`${highCount} high`);
  if (severitySummary.length === 0) severitySummary.push(`${mediumCount} medium and ${lowCount} low`);

  const severityStr = severitySummary.join(" and ");

  // Brand-specific intro sentences to avoid generic boilerplate
  const intro = `${brandName} error codes cover ${machineTypesStr} in our database (${codeCount} total codes). The severity distribution includes ${severityStr} codes. ${brandName} machines use alphanumeric diagnostic codes displayed on the control panel. When an error appears, the machine typically stops mid-cycle and requires troubleshooting before resuming operation. Each code in the table below maps to a specific failure mode — sensor fault, valve failure, control-board issue, drum imbalance, drain blockage, heater circuit problem, or door-lock failure. Resolving these codes promptly is essential to keep a laundromat running and avoid revenue loss from out-of-service machines.`;

  return intro;
}

export function getBrandHubContent(
  brandSlug: string,
  dbStats: {
    codeCount: number;
    washerCount: number;
    dryerCount: number;
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
  }
): BrandHubContent {
  const known = KNOWN_BRAND_CONTENT[brandSlug];
  if (known) {
    return {
      ...known,
      intro: known.intro,
      commonIssues: known.commonIssues,
      serviceGuyCTA: known.serviceGuyCTA,
    };
  }

  // Parameterized fallback — every brand gets unique prose
  const brandName = brandSlug.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

  const commonIssuesMap: Record<string, string[]> = {
    "lg": ["Door lock failure (dE codes)", "Water inlet valve clogging (nF codes)", "Drain pump impeller jam (OE codes)", "Control board issues on touchscreen models"],
    "lg-dryer": ["Igniter failure (gas dryers)", "Moisture sensor fouling", "Belt cracking at 12K cycles", "High-limit thermostat trips"],
    "samsung": ["Door lock failure (dE codes)", "Water inlet valve clogging (nF codes)", "Drain pump impeller jam (OE codes)", "Control board issues on newer models"],
    "samsung-dryer": ["Igniter failure (gas dryers)", "Moisture sensor fouling", "Belt cracking at 12K cycles", "Door switch wear"],
    "whirlpool": ["Door lock failure (dL codes)", "Water inlet valve clogging (nF codes)", "Motor coupler wear on direct-drive", "Drain pump impeller jam (F02 variants)"],
    "whirlpool-dryer": ["Igniter failure (gas dryers)", "Belt cracking at 12K cycles", "Moisture sensor fouling", "Door switch wear"],
    "frigidaire": ["Door lock failure (dL codes)", "Water inlet valve clogging (nF codes)", "Drain pump impeller jam (F02 variants)", "Control board issues"],
    "frigidaire-dryer": ["Igniter failure (gas dryers)", "Moisture sensor fouling", "Belt cracking at 12K cycles", "Door switch wear"],
    "ge": ["Door lock failure (dL codes)", "Water inlet valve clogging (nF codes)", "Motor coupler wear on direct-drive", "Drain pump impeller jam (F02 variants)"],
    "ge-dryer": ["Igniter failure (gas dryers)", "Belt cracking at 12K cycles", "Moisture sensor fouling", "Door switch wear"],
    "kenmore": ["Door lock failure (dL codes)", "Water inlet valve clogging (nF codes)", "Motor coupler wear on direct-drive", "Drain pump impeller jam (F02 variants)"],
    "kenmore-dryer": ["Igniter failure (gas dryers)", "Belt cracking at 12K cycles", "Moisture sensor fouling", "Door switch wear"],
    "maytag-dryer": ["Igniter failure (gas dryers)", "Belt cracking at 12K cycles", "Moisture sensor fouling", "Door switch wear"],
    "miele": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "miele-dryer": ["Moisture sensor fouling", "Igniter failure (gas dryers)", "Belt cracking at 12K cycles", "Door switch wear"],
    "bosch": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "aeg": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "smeg": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "hotpoint": ["Door lock failure (dL codes)", "Water inlet valve clogging (nF codes)", "Drain pump impeller jam (F02 variants)", "Control board issues"],
    "indesit": ["Door lock failure (dL codes)", "Water inlet valve clogging (nF codes)", "Drain pump impeller jam (F02 variants)", "Control board issues"],
    "asko": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "beko": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "primus": ["Door latch assembly wear", "Drain valve failure on hard-mount models", "Control board updates on network-connected models", "Bearing wear at 7-10 years"],
    "unimac": ["Door latch assembly wear", "Drain valve failure on hard-mount models", "Control board updates on network-connected models", "Bearing wear at 7-10 years"],
    "milnor": ["Bearing replacement at 7-10 years", "Door seal wear", "Drain pump motor failure", "Control board issues on network models"],
    "lavatec": ["Bearing replacement at 7-10 years", "Door seal wear", "Drain pump motor failure", "Control board issues on network models"],
    "schulthess": ["Inverter board moisture in humid environments", "Drain valve solenoid burnout", "Shock absorber wear at 8-10 years", "Bearing wear at 10-12 years on 400G machines"],
    "toshiba": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "haier": ["Door lock failure (dE codes)", "Water inlet valve clogging (nF codes)", "Drain pump impeller jam (OE codes)", "Control board issues on touchscreen models"],
    "american-dryer": ["Igniter failure (gas dryers)", "Belt cracking at 12K cycles", "Moisture sensor fouling", "Door switch wear"],
    "chicago-dryer": ["Igniter failure (gas dryers)", "Belt cracking at 12K cycles", "Moisture sensor fouling", "Door switch wear"],
    "esd": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues"],
    "fascard": ["Card reader communication failure", "Network connectivity drops", "Firmware update errors", "Coin mechanism jam"],
    "nayax": ["Card reader communication failure", "Network connectivity drops", "Firmware update errors", "Coin mechanism jam"],
    "payrange": ["Card reader communication failure", "Network connectivity drops", "Firmware update errors", "Coin mechanism jam"],
    "payment-systems": ["Card reader communication failure", "Network connectivity drops", "Firmware update errors", "Coin mechanism jam"],
    "rowe": ["Card reader communication failure", "Network connectivity drops", "Coin mechanism jam", "Bill acceptor jam"],
    "greenwald": ["Coin mechanism jam", "Bill acceptor wear", "Network connectivity drops", "Firmware update errors"],
    "crossover": ["Door latch assembly wear", "Drain valve failure", "Control board updates", "Bearing wear at 7-10 years"],
    "brastemp": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "chicago": ["Igniter failure (gas dryers)", "Belt cracking at 12K cycles", "Moisture sensor fouling", "Door switch wear"],
    "domus": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "advantage-laundry": ["Door latch assembly wear", "Drain valve failure", "Control board updates", "Bearing wear at 7-10 years"],
    "electrolux-dryer": ["Igniter failure (gas dryers)", "Moisture sensor fouling", "Belt cracking at 12K cycles", "Door switch wear"],
    "alliance": ["Door latch assembly wear", "Drain valve failure on hard-mount models", "Control board updates on network-connected models", "Bearing wear at 7-10 years"],
    "ipso": ["Door latch assembly wear", "Drain valve failure on hard-mount models", "Control board updates on network-connected models", "Bearing wear at 7-10 years"],
    "fisher-&-paykel": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "candy": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "cissell": ["Igniter failure (gas dryers)", "Belt cracking at 12K cycles", "Moisture sensor fouling", "Door switch wear"],
    "danube": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "gorenje": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "hamilton": ["Coin mechanism jam", "Bill acceptor wear", "Network connectivity drops", "Firmware update errors"],
    "panasonic": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "sharp": ["Drain pump impeller jam (F02 variants)", "Water inlet valve clogging (nF codes)", "Door lock failure (dL codes)", "Control board issues on newer models"],
    "jensen": ["Module transfer chain wear", "Press extraction seal wear", "PLC board issues", "Water reuse system fouling"],
    "kannegiesser": ["Module transfer chain wear", "Press extraction seal wear", "PLC board issues", "Water reuse system fouling"],
  };

  const commonIssues = commonIssuesMap[brandSlug] || [
    "Door lock failure (dL codes)",
    "Water inlet valve clogging (nF codes)",
    "Drain pump impeller jam (F02 variants)",
    "Control board issues on newer models",
  ];

  const intro = buildParameterizedBrandIntro(
    brandName,
    brandSlug,
    dbStats.codeCount,
    dbStats.washerCount,
    dbStats.dryerCount,
    dbStats.criticalCount,
    dbStats.highCount,
    dbStats.mediumCount,
    dbStats.lowCount,
  );

  return {
    intro,
    commonIssues,
    parentCompany: "Various",
    specialty: "Commercial laundry equipment",
    foundedYear: "N/A",
    topModels: [],
    serviceGuyCTA: `Still seeing a ${brandName} error code that isn't in the table? ${brandName} has firmware variants across different model years and control platforms. Service Guy AI can read a photo of your error display and match it against the full database — including model-specific firmware variants that aren't yet in the static error code list.`,
    equipmentLink: `/equipment?brand=${encodeURIComponent(brandName)}`,
  };
}
